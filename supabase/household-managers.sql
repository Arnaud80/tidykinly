-- Household managers are separate from the singleton site administrator.
-- A household creator remains role=owner; connected adults can additionally be
-- designated as household managers with can_manage. The legacy can_admin flag
-- is retired so it can never grant household administration privileges.

alter table private.memberships add column if not exists can_manage boolean not null default false;
alter table private.memberships add column if not exists can_admin boolean not null default false;
update private.memberships set can_admin=false;

-- Site administration is server-only: clients cannot write this table and
-- editable user metadata is ignored. The migration above pins its singleton
-- row to the verified Arnaud Auth account; household ownership is irrelevant.
create or replace function private.is_site_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(
  select 1 from private.site_administrators a
  where a.user_id=auth.uid()
 );
$$;
revoke all on function private.is_site_admin() from public,anon,authenticated;

-- Keep the hosted administrator list singleton and pinned to the confirmed
-- owner account. This is a data migration; it is never applied by the app.
delete from private.site_administrators a
where not exists(
 select 1 from auth.users u
 where u.id=a.user_id and lower(u.email)='admin@tidykinly.invalid'
);
insert into private.site_administrators(user_id)
select id from auth.users where lower(email)='admin@tidykinly.invalid'
on conflict(user_id) do nothing;

-- Patch the installed function chain in place. The guards make replay safe and
-- prevent a future schema change from silently retaining the old privilege.
do $migration$
declare definition text; fn record;
begin
 if to_regprocedure('private.snapshot_v1()') is not null then
  definition=pg_get_functiondef('private.snapshot_v1()'::regprocedure);
  definition=replace(definition,
   $old$jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb(mm.role='owner' or mm.can_admin)),'{accountLinked}',to_jsonb(mm.user_id is not null))$old$,
   $new$jsonb_set(jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb(false)),'{canManage}',to_jsonb(mm.role='owner' or mm.can_manage)),'{accountLinked}',to_jsonb(mm.user_id is not null))$new$);
  definition=replace(definition,
   $old$'canAdmin',m.role='owner' or m.can_admin,'canConfigureTasks',m.role='owner' or (m.role='adult' and m.can_configure)$old$,
   $new$'canAdmin',false,'canManage',m.role='owner' or m.can_manage,'canConfigureTasks',m.role='owner' or m.can_manage or (m.role='adult' and m.can_configure)$new$);
  if position('canManage' in definition)=0 then
   raise exception 'Unexpected household snapshot schema';
  end if;
  execute definition;
 end if;

 if to_regprocedure('private.action_v1(text,jsonb)') is not null then
  definition=pg_get_functiondef('private.action_v1(text,jsonb)'::regprocedure);
  -- Replace the old household-admin action before touching the remaining
  -- can_admin references. Only connected adults can become household managers.
  -- Older installed chains omitted this comment, so normalize it first.
  definition=replace(definition,
   $old$  -- Household admins are connected adult members; ownership cannot be delegated.
$old$, '');
  definition=replace(definition,
   $old$elsif action='admin-save' then
  if m.role<>'owner' and not m.can_admin then raise exception 'forbidden'; end if;
  if payload->>'memberId' is null or jsonb_typeof(payload->'canAdmin') is distinct from 'boolean' then raise exception 'invalid_admin'; end if;
  mid=(payload->>'memberId')::uuid;
  if not exists(select 1 from private.memberships where id=mid and household_id=m.household_id and role='adult' and user_id is not null) then raise exception 'invalid_admin'; end if;
  update private.memberships set can_admin=(payload->>'canAdmin')::boolean where id=mid and household_id=m.household_id;
  s=jsonb_set(s,'{members}',(select jsonb_agg(case when x->>'id'=mid::text then jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb((payload->>'canAdmin')::boolean)),'{accountLinked}',to_jsonb(true)) else x end) from jsonb_array_elements(s->'members') x));$old$,
   $new$elsif action='manager-save' then
  -- Household managers are connected adult members; site administration is separate.
  if m.role<>'owner' and not m.can_manage then raise exception 'forbidden'; end if;
  if payload->>'memberId' is null or jsonb_typeof(payload->'canManage') is distinct from 'boolean' then raise exception 'invalid_manager'; end if;
  mid=(payload->>'memberId')::uuid;
  if not exists(select 1 from private.memberships where id=mid and household_id=m.household_id and role='adult' and user_id is not null) then raise exception 'invalid_manager'; end if;
  update private.memberships set can_manage=(payload->>'canManage')::boolean where id=mid and household_id=m.household_id;
  s=jsonb_set(s,'{members}',(select jsonb_agg(case when x->>'id'=mid::text then jsonb_set(jsonb_set(jsonb_set(x,'{canManage}',to_jsonb((payload->>'canManage')::boolean)),'{canAdmin}',to_jsonb(false)),'{accountLinked}',to_jsonb(true)) else x end) from jsonb_array_elements(s->'members') x));$new$);
  if position('admin-save' in definition)>0 then
   raise exception 'Unexpected household admin action';
  end if;
  definition=replace(definition,'m.can_admin','m.can_manage');
  definition=replace(definition,
   $old$if m.role<>'owner' and not m.can_validate then raise exception 'forbidden'; end if;$old$,
   $new$if m.role<>'owner' and not m.can_manage and not m.can_validate then raise exception 'forbidden'; end if;$new$);
  definition=replace(definition,
   $old$'role','owner','canValidate',true,'canAdmin',true,'accountLinked'$old$,
   $new$'role','owner','canValidate',true,'canAdmin',false,'canManage',true,'accountLinked'$new$);
  definition=replace(definition,
   $old$'canAdmin',m.role='owner' or m.can_manage,'canConfigureTasks',m.role='owner' or (m.role='adult' and m.can_configure)$old$,
   $new$'canAdmin',false,'canManage',m.role='owner' or m.can_manage,'canConfigureTasks',m.role='owner' or m.can_manage or (m.role='adult' and m.can_configure)$new$);
  if position('canManage' in definition)=0 then
   raise exception 'Unexpected household action schema';
  end if;
  execute definition;
 end if;

 if to_regprocedure('private.action_rooms_base(text,jsonb)') is not null then
  definition=pg_get_functiondef('private.action_rooms_base(text,jsonb)'::regprocedure);
  definition=replace(definition,
   $old$can_configure=m.role='owner' or (m.role='adult' and m.can_configure);$old$,
   $new$can_configure=m.role='owner' or m.can_manage or (m.role='adult' and m.can_configure);$new$);
  definition=replace(definition,
   $old$not (m.role='owner' or m.can_validate)$old$,
   $new$not (m.role='owner' or m.can_manage or m.can_validate)$new$);
  definition=replace(definition,
   $old$elsif action='initialize' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;$old$,
   $new$elsif action='initialize' then
  if m.role<>'owner' and not m.can_manage then raise exception 'forbidden'; end if;$new$);
  if position('can_manage' in definition)=0 then
   raise exception 'Unexpected household room action schema';
  end if;
  execute definition;
 end if;

 if to_regprocedure('private.action(text,jsonb)') is not null then
  definition=pg_get_functiondef('private.action(text,jsonb)'::regprocedure);
  definition=replace(definition,
   $old$if not (m.role='owner' or (m.role='adult' and m.can_configure)) then raise exception 'forbidden'; end if;$old$,
   $new$if not (m.role='owner' or m.can_manage or (m.role='adult' and m.can_configure)) then raise exception 'forbidden'; end if;$new$);
  if position('can_manage' in definition)=0 then
   raise exception 'Unexpected household room wrapper schema';
  end if;
  execute definition;
 end if;

 -- Both the base catalog function and its room-type wrapper carry the same
 -- administrator check. Use the verified singleton site-admin helper everywhere.
 for fn in
  select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
 loop
  definition=pg_get_functiondef(fn.oid);
  if position('admin=exists(select 1 from private.site_administrators where user_id=auth.uid());' in definition)>0 then
   definition=replace(definition,
    'admin=exists(select 1 from private.site_administrators where user_id=auth.uid());',
    'admin=private.is_site_admin();');
   execute definition;
  end if;
 end loop;
end
$migration$;
