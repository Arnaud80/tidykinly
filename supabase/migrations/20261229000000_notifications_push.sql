-- Web Push subscriptions and push deliveries mirroring the in-app channel.
-- New objects only: the canonical notification functions installed by
-- 20261227190000_notifications_recap.sql and patched by
-- 20261227223000_notification_language_default.sql are left untouched.
-- Opt-in model: subscribing a browser stores a row in push_subscriptions;
-- the presence of at least one row is the opt-in. Push deliveries are
-- generated together with the in-app notification they mirror and remain
-- gated by the same per-membership app preferences (daily_app/ranking_app),
-- re-checked at save time and at claim time like the email channel.

create table if not exists private.push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique,
 p256dh text not null,
 auth text not null,
 created_at timestamptz not null default now(),
 last_seen_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on private.push_subscriptions(user_id);

create table if not exists private.push_deliveries (
 id uuid primary key default gen_random_uuid(),
 membership_id uuid not null references private.memberships(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 household_id uuid not null references private.households(id) on delete cascade,
 kind text not null check(kind in ('daily','ranking')),
 period_key text not null,
 notification_id uuid references private.notifications(id) on delete set null,
 language text not null default 'fr' check(language in ('fr','en')),
 payload jsonb not null,
 status text not null default 'pending' check(status in ('pending','sending','sent','failed','suppressed')),
 attempts integer not null default 0 check(attempts between 0 and 5),
 idempotency_key text not null unique,
 locked_until timestamptz,
 last_error text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(membership_id,kind,period_key)
);
create index if not exists push_deliveries_worker_idx on private.push_deliveries(status,locked_until,created_at);
create index if not exists push_deliveries_user_idx on private.push_deliveries(user_id,status,created_at desc);

alter table private.push_subscriptions enable row level security;
alter table private.push_deliveries enable row level security;
-- No policies: like the other private notification tables, these tables are
-- reachable only through the security definer functions below.
revoke all on private.push_subscriptions from public,anon,authenticated;
revoke all on private.push_deliveries from public,anon,authenticated;

-- Browser-facing functions. Each one re-checks auth.uid() and never touches
-- another user's rows: an endpoint already owned by someone else is refused
-- instead of being reassigned.
create or replace function private.push_subscription_save(p_endpoint text,p_p256dh text,p_auth text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 if p_endpoint is null or p_endpoint not like 'https://%' or length(p_endpoint) not between 1 and 2048 or
    p_p256dh is null or length(p_p256dh) not between 1 and 512 or
    p_auth is null or length(p_auth) not between 1 and 512 then
  raise exception 'invalid_subscription';
 end if;
 if exists(select 1 from private.push_subscriptions s where s.endpoint=p_endpoint and s.user_id<>auth.uid()) then
  raise exception 'subscription_conflict';
 end if;
 insert into private.push_subscriptions(user_id,endpoint,p256dh,auth,last_seen_at)
 values(auth.uid(),p_endpoint,p_p256dh,p_auth,now())
 on conflict(endpoint) do update set p256dh=excluded.p256dh,auth=excluded.auth,last_seen_at=now();
 return true;
end $$;

create or replace function private.push_subscription_remove(p_endpoint text) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 delete from private.push_subscriptions where endpoint=p_endpoint and user_id=auth.uid();
 get diagnostics v_count=row_count;
 return v_count>0;
end $$;

create or replace function private.push_subscriptions_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_count integer; v_last timestamptz;
begin
 if auth.uid() is null then return null; end if;
 select count(*),max(s.last_seen_at) into v_count,v_last from private.push_subscriptions s where s.user_id=auth.uid();
 return jsonb_build_object('count',v_count,'lastSeenAt',v_last);
end $$;

revoke all on function private.push_subscription_save(text,text,text) from public,anon;
revoke all on function private.push_subscription_remove(text) from public,anon;
revoke all on function private.push_subscriptions_status() from public,anon;
grant execute on function private.push_subscription_save(text,text,text) to authenticated;
grant execute on function private.push_subscription_remove(text) to authenticated;
grant execute on function private.push_subscriptions_status() to authenticated;

-- Worker functions, reserved to service_role like the email channel ones.
create or replace function private.worker_save_push_generated(p_items jsonb default '[]'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item jsonb; v_mid uuid; v_count integer; v_push integer=0;
begin
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'invalid_items'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  begin v_mid=(item->>'membershipId')::uuid; exception when others then raise exception 'invalid_membership'; end;
  if coalesce(item->>'kind','') not in ('daily','ranking') or coalesce(length(item->>'periodKey'),0) not between 1 and 40 or
     jsonb_typeof(item->'payload') is distinct from 'object' or private.notification_int(item->'payload'->'version') is distinct from 1 then
   raise exception 'invalid_push_delivery';
  end if;
  insert into private.push_deliveries(membership_id,user_id,household_id,kind,period_key,notification_id,language,payload,idempotency_key)
  select m.id,m.user_id,m.household_id,item->>'kind',item->>'periodKey',
   (select n.id from private.notifications n where n.membership_id=m.id and n.kind=item->>'kind' and n.period_key=item->>'periodKey'),
   private.notification_effective_language(u.id,us.language,item->>'language'),
   private.notification_redact(item->'payload',m.role='owner' or coalesce(m.can_manage,false)),
   ('tidykinly/push/'||m.id||'/'||(item->>'kind')||'/'||(item->>'periodKey'))
  from private.memberships m join auth.users u on u.id=m.user_id
  left join private.user_settings us on us.user_id=u.id
  left join private.notification_preferences np on np.membership_id=m.id
  where m.id=v_mid and m.user_id is not null
   and item->'payload'->>'householdId'=m.household_id::text
   and exists(select 1 from private.push_subscriptions ps where ps.user_id=m.user_id)
   and case item->>'kind'
    when 'daily' then coalesce(np.daily_app,true)
    when 'ranking' then coalesce(np.ranking_app,true)
    else false end
  on conflict do nothing;
  get diagnostics v_count=row_count; v_push=v_push+v_count;
 end loop;
 return jsonb_build_object('push',v_push);
end $$;

create or replace function private.worker_claim_push_deliveries(p_limit integer default 20) returns jsonb
language plpgsql security definer set search_path='' as $$
declare delivery record; v_items jsonb='[]'::jsonb; v_enabled boolean; v_can_manage boolean; v_has_subscription boolean;
begin
 perform pg_advisory_xact_lock(hashtextextended('tidykinly_notification_dispatch',0));
 for delivery in
  select d.*,m.role as membership_role,m.can_manage as membership_can_manage,us.language as current_language,
   coalesce(np.daily_app,true) as daily_app,coalesce(np.ranking_app,true) as ranking_app
  from private.push_deliveries d
  join private.memberships m on m.id=d.membership_id
  left join private.user_settings us on us.user_id=d.user_id
  left join private.notification_preferences np on np.membership_id=m.id
  where ((d.status='pending' and (d.locked_until is null or d.locked_until<=now())) or
         (d.status='sending' and d.locked_until<=now())) and d.attempts<5
  order by d.created_at,d.id limit least(greatest(p_limit,1),50)
  for update of d skip locked
 loop
  select exists(select 1 from private.push_subscriptions ps where ps.user_id=delivery.user_id) into v_has_subscription;
  v_can_manage=delivery.membership_role='owner' or coalesce(delivery.membership_can_manage,false);
  v_enabled=case delivery.kind when 'daily' then delivery.daily_app when 'ranking' then delivery.ranking_app else false end;
  if not v_has_subscription or not v_enabled then
   update private.push_deliveries set status='suppressed',locked_until=null,updated_at=now() where id=delivery.id;
   continue;
  end if;
  update private.push_deliveries set status='sending',attempts=attempts+1,locked_until=now()+interval '10 minutes',
   language=private.notification_effective_language(delivery.user_id,delivery.current_language,delivery.language),
   payload=private.notification_redact(delivery.payload,v_can_manage),updated_at=now()
  where id=delivery.id returning * into delivery;
  v_items=v_items||jsonb_build_array(to_jsonb(delivery));
 end loop;
 return v_items;
end $$;

create or replace function private.worker_push_subscriptions(p_user_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth) order by s.created_at,s.id),'[]'::jsonb)
 from private.push_subscriptions s where s.user_id=p_user_id;
$$;

create or replace function private.worker_push_subscription_remove(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
 delete from private.push_subscriptions where id=p_id;
 get diagnostics v_count=row_count;
 return v_count>0;
end $$;

create or replace function private.worker_push_subscription_touch(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
 update private.push_subscriptions set last_seen_at=now() where id=p_id;
 get diagnostics v_count=row_count;
 return v_count>0;
end $$;

create or replace function private.worker_finish_push_delivery(p_id uuid,p_success boolean,p_error text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare d private.push_deliveries; v_count integer;
begin
 select * into d from private.push_deliveries where id=p_id for update;
 if not found or d.status<>'sending' then return false; end if;
 if p_success then
  update private.push_deliveries set status='sent',sent_at=now(),locked_until=null,last_error=null,updated_at=now() where id=p_id;
 else
  update private.push_deliveries set status=case when attempts>=5 then 'failed' else 'pending' end,
   locked_until=case when attempts>=5 then null else now()+least(attempts,15)*interval '1 minute' end,
   last_error=left(coalesce(nullif(p_error,''),'push_failed'),500),updated_at=now() where id=p_id;
 end if;
 get diagnostics v_count=row_count;
 return v_count>0;
end $$;

revoke all on function private.worker_save_push_generated(jsonb) from public,anon,authenticated;
revoke all on function private.worker_claim_push_deliveries(integer) from public,anon,authenticated;
revoke all on function private.worker_push_subscriptions(uuid) from public,anon,authenticated;
revoke all on function private.worker_push_subscription_remove(uuid) from public,anon,authenticated;
revoke all on function private.worker_push_subscription_touch(uuid) from public,anon,authenticated;
revoke all on function private.worker_finish_push_delivery(uuid,boolean,text) from public,anon,authenticated;
grant execute on function private.worker_save_push_generated(jsonb) to service_role;
grant execute on function private.worker_claim_push_deliveries(integer) to service_role;
grant execute on function private.worker_push_subscriptions(uuid) to service_role;
grant execute on function private.worker_push_subscription_remove(uuid) to service_role;
grant execute on function private.worker_push_subscription_touch(uuid) to service_role;
grant execute on function private.worker_finish_push_delivery(uuid,boolean,text) to service_role;

-- Public security-invoker wrappers, same exposure rules as the existing ones.
create or replace function public.push_subscription_save(endpoint text,p256dh text,auth text) returns boolean language sql security invoker set search_path='' as $$ select private.push_subscription_save(endpoint,p256dh,auth) $$;
create or replace function public.push_subscription_remove(endpoint text) returns boolean language sql security invoker set search_path='' as $$ select private.push_subscription_remove(endpoint) $$;
create or replace function public.push_subscriptions_status() returns jsonb language sql security invoker set search_path='' as $$ select private.push_subscriptions_status() $$;
create or replace function public.worker_save_push_generated(p_items jsonb default '[]'::jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.worker_save_push_generated(p_items) $$;
create or replace function public.worker_claim_push_deliveries(p_limit integer default 20) returns jsonb language sql security invoker set search_path='' as $$ select private.worker_claim_push_deliveries(p_limit) $$;
create or replace function public.worker_push_subscriptions(p_user_id uuid) returns jsonb language sql security invoker set search_path='' as $$ select private.worker_push_subscriptions(p_user_id) $$;
create or replace function public.worker_push_subscription_remove(p_id uuid) returns boolean language sql security invoker set search_path='' as $$ select private.worker_push_subscription_remove(p_id) $$;
create or replace function public.worker_push_subscription_touch(p_id uuid) returns boolean language sql security invoker set search_path='' as $$ select private.worker_push_subscription_touch(p_id) $$;
create or replace function public.worker_finish_push_delivery(p_id uuid,p_success boolean,p_error text default null) returns boolean language sql security invoker set search_path='' as $$ select private.worker_finish_push_delivery(p_id,p_success,p_error) $$;
revoke all on function public.push_subscription_save(text,text,text) from public,anon;
revoke all on function public.push_subscription_remove(text) from public,anon;
revoke all on function public.push_subscriptions_status() from public,anon;
revoke all on function public.worker_save_push_generated(jsonb) from public,anon,authenticated;
revoke all on function public.worker_claim_push_deliveries(integer) from public,anon,authenticated;
revoke all on function public.worker_push_subscriptions(uuid) from public,anon,authenticated;
revoke all on function public.worker_push_subscription_remove(uuid) from public,anon,authenticated;
revoke all on function public.worker_push_subscription_touch(uuid) from public,anon,authenticated;
revoke all on function public.worker_finish_push_delivery(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.push_subscription_save(text,text,text) to authenticated;
grant execute on function public.push_subscription_remove(text) to authenticated;
grant execute on function public.push_subscriptions_status() to authenticated;
grant execute on function public.worker_save_push_generated(jsonb) to service_role;
grant execute on function public.worker_claim_push_deliveries(integer) to service_role;
grant execute on function public.worker_push_subscriptions(uuid) to service_role;
grant execute on function public.worker_push_subscription_remove(uuid) to service_role;
grant execute on function public.worker_push_subscription_touch(uuid) to service_role;
grant execute on function public.worker_finish_push_delivery(uuid,boolean,text) to service_role;
