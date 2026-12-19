-- Household onboarding. All authority comes from stored membership rows.
create table private.household_invites (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references private.households(id) on delete cascade,
 kind text not null check(kind in ('code','email')),
 token_hash bytea not null unique,
 email text,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now() + interval '7 days',
 revoked_at timestamptz,
 accepted_by uuid references auth.users(id) on delete set null,
 accepted_at timestamptz,
 check ((kind='email' and email is not null) or (kind='code' and email is null))
);
create index household_invites_household_idx on private.household_invites(household_id,created_at);
alter table private.household_invites enable row level security;
create table private.join_limits (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_start timestamptz not null default now(),
 attempts integer not null default 0
);
alter table private.join_limits enable row level security;

create or replace function private.invitation_action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m private.memberships; inv private.household_invites; s jsonb; token text;
 mid uuid; address text; attempts integer;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select * into m from private.active_membership();
 if action='join' then
  -- Multi-household memberships are allowed: an account may keep its own
  -- household and join others. The joined household becomes the active one.
  if coalesce(length(trim(payload->>'memberName')),0) not between 1 and 60 then raise exception 'invalid_name'; end if;
  select lower(email) into address from auth.users where id=auth.uid() and email_confirmed_at is not null;
  if address is null then raise exception 'email_unconfirmed'; end if;
  insert into private.join_limits(user_id,attempts) values(auth.uid(),1)
  on conflict(user_id) do update set
   attempts=case when private.join_limits.window_start < now()-interval '15 minutes' then 1 else private.join_limits.attempts+1 end,
   window_start=case when private.join_limits.window_start < now()-interval '15 minutes' then now() else private.join_limits.window_start end
  returning private.join_limits.attempts into attempts;
  -- Return errors rather than raising: failed attempts must commit their rate limit.
  if attempts>10 then return jsonb_build_object('error','rate_limited'); end if;
  token=lower(regexp_replace(coalesce(payload->>'token',''),'[\s-]','','g'));
  select * into inv from private.household_invites where token_hash=sha256(convert_to(token,'UTF8'));
  if inv.id is null then return jsonb_build_object('error','invalid_invitation'); end if;
  -- Always lock the household before its invitation, matching owner operations.
  select state into s from private.households where id=inv.household_id for update;
  select * into inv from private.household_invites where id=inv.id for update;
  if inv.kind<>'email' or inv.revoked_at is not null or inv.expires_at<=now() or inv.accepted_at is not null or
     (inv.kind='email' and inv.email<>address) then return jsonb_build_object('error','invalid_invitation'); end if;
  mid=gen_random_uuid();
  insert into private.memberships(id,household_id,user_id,role) values(mid,inv.household_id,auth.uid(),'adult');
  insert into private.user_settings(user_id,active_household_id) values(auth.uid(),inv.household_id)
   on conflict(user_id) do update set active_household_id=excluded.active_household_id;
  s=jsonb_set(s,'{members}',(s->'members')||jsonb_build_array(jsonb_build_object('id',mid,'name',trim(payload->>'memberName'),'role','adult','canValidate',false,'canAdmin',false,'accountLinked',true,'avatar',upper(left(trim(payload->>'memberName'),1)))));
  update private.households set state=s where id=inv.household_id;
  if inv.kind='email' then update private.household_invites set accepted_by=auth.uid(),accepted_at=now() where id=inv.id; end if;
  return s||jsonb_build_object('households',private.my_households(),'currentMemberId',mid,'canConfigureTasks',false);
 end if;
 if m.id is null or m.role<>'owner' then raise exception 'forbidden'; end if;
 select state into s from private.households where id=m.household_id for update;
 if action='list' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'email',email,'expiresAt',expires_at,'revoked',revoked_at is not null,'accepted',accepted_at is not null) order by created_at desc) from private.household_invites where household_id=m.household_id and kind='email'),'[]');
 elsif action='revoke' then
  update private.household_invites set revoked_at=now() where id=(payload->>'id')::uuid and household_id=m.household_id;
  return '{}'::jsonb;
 end if;
 raise exception 'invalid_action';
end $$;
revoke all on function private.invitation_action(text,jsonb) from public,anon;
grant execute on function private.invitation_action(text,jsonb) to authenticated;
create function public.household_invitation(action text,payload jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$ select private.invitation_action(action,payload) $$;
revoke all on function public.household_invitation(text,jsonb) from public,anon;
grant execute on function public.household_invitation(text,jsonb) to authenticated;

alter table private.household_invites add column if not exists proof_eligible boolean not null default false;

-- A valid 128-bit invitation token is a capability to view its recipient only.
-- No household data, IDs, statuses or token hashes are disclosed anonymously.
create or replace function private.invitation_recipient(token text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('email', email, 'canConfirm', proof_eligible) from private.household_invites
 where token ~ '^[a-f0-9]{32}$'
 and token_hash=sha256(convert_to(token,'UTF8')) and kind='email'
 and revoked_at is null and accepted_at is null and expires_at>now()
$$;
revoke all on function private.invitation_recipient(text) from public;
grant execute on function private.invitation_recipient(text) to anon,authenticated;
create or replace function public.household_invitation_recipient(token text) returns jsonb
language sql stable security invoker set search_path='' as $$ select private.invitation_recipient(token) $$;
revoke all on function public.household_invitation_recipient(text) from public;
grant usage on schema private to anon;
grant execute on function public.household_invitation_recipient(text) to anon,authenticated;
-- Bound administrative signup attempts to five per invitation, including failures.
alter table private.household_invites add column if not exists signup_attempts integer not null default 0;
create or replace function private.invitation_signup_claim(token text, address text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare inv private.household_invites;
begin
 if token !~ '^[a-f0-9]{32}$' then return null; end if;
 select * into inv from private.household_invites
 where token_hash=sha256(convert_to(token,'UTF8')) for update;
 if inv.id is null or not inv.proof_eligible or inv.kind<>'email' or inv.revoked_at is not null
 or inv.accepted_at is not null or inv.expires_at<=now()
 or inv.email<>lower(trim(address)) or inv.signup_attempts>=5 then return null; end if;
 update private.household_invites set signup_attempts=signup_attempts+1 where id=inv.id;
 return jsonb_build_object('email',inv.email);
end $$;
revoke all on function private.invitation_signup_claim(text,text) from public,anon,authenticated;
grant execute on function private.invitation_signup_claim(text,text) to service_role;
create or replace function public.household_invitation_signup_claim(token text,address text) returns jsonb
language sql security invoker set search_path='' as $$ select private.invitation_signup_claim(token,address) $$;
revoke all on function public.household_invitation_signup_claim(text,text) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function public.household_invitation_signup_claim(text,text) to service_role;

-- Only the mail server receives fresh tokens. Owners cannot mint email proofs.
create or replace function private.invitation_issue(owner_id uuid,address text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m private.memberships; s jsonb; inv private.household_invites; token text;
begin
 -- Owner operations always target the account's owned household (at most one).
 select * into m from private.memberships where user_id=owner_id and role='owner';
 if m.id is null then raise exception 'forbidden'; end if;
 select state into s from private.households where id=m.household_id for update;
 address=lower(trim(address));
 if address is null or length(address)>254 or address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'invalid_email'; end if;
 if (select count(*) from private.household_invites where household_id=m.household_id and created_at>now()-interval '1 hour')>=20 then raise exception 'rate_limited'; end if;
 update private.household_invites set revoked_at=now() where household_id=m.household_id and kind='email' and revoked_at is null and accepted_at is null and email=address;
 token=replace(gen_random_uuid()::text,'-','');
 insert into private.household_invites(household_id,kind,token_hash,email,proof_eligible)
 values(m.household_id,'email',sha256(convert_to(token,'UTF8')),address,true) returning * into inv;
 return jsonb_build_object('id',inv.id,'token',token,'email',address,'householdName',s->>'name','expiresAt',inv.expires_at);
end $$;
revoke all on function private.invitation_issue(uuid,text) from public,anon,authenticated;
grant execute on function private.invitation_issue(uuid,text) to service_role;
create or replace function public.household_invitation_issue(owner_id uuid,address text) returns jsonb
language sql security invoker set search_path='' as $$ select private.invitation_issue(owner_id,address) $$;
revoke all on function public.household_invitation_issue(uuid,text) from public,anon,authenticated;
grant execute on function public.household_invitation_issue(uuid,text) to service_role;
