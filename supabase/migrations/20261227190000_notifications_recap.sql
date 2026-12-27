-- Persistent notifications, preferences, recap deliveries and completion journaling.
-- Apply after the household/manager schema chain. Safe to replay: existing RPC
-- contracts and household JSONB snapshots are preserved.

do $language$
begin
 if not exists(select 1 from information_schema.columns where table_schema='private' and table_name='user_settings' and column_name='language') then
  alter table private.user_settings add column language text not null default 'fr';
  update private.user_settings us set language=case when to_jsonb(u)->'raw_user_meta_data'->>'language'='en' then 'en' else 'fr' end
   from auth.users u where u.id=us.user_id;
 end if;
 if not exists(select 1 from pg_constraint where conname='user_settings_language_check') then
  alter table private.user_settings add constraint user_settings_language_check check(language in ('fr','en'));
 end if;
end $language$;

create table if not exists private.notification_preferences (
 membership_id uuid primary key references private.memberships(id) on delete cascade,
 daily_app boolean not null default true,
 daily_email boolean not null default true,
 ranking_app boolean not null default true,
 weekly_email boolean not null default true,
 monthly_email boolean not null default true,
 yearly_email boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists private.household_notification_settings (
 household_id uuid primary key references private.households(id) on delete cascade,
 daily_hour integer not null default 18 check(daily_hour between 0 and 23),
 daily_minute integer not null default 0 check(daily_minute between 0 and 59),
 weekly_weekday integer not null default 1 check(weekly_weekday between 1 and 7),
 weekly_hour integer not null default 9 check(weekly_hour between 0 and 23),
 weekly_minute integer not null default 0 check(weekly_minute between 0 and 59),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists private.completion_events (
 event_id bigserial primary key,
 household_id uuid not null references private.households(id) on delete cascade,
 completion_id text not null,
 event_type text not null default 'created' check(event_type='created'),
 author_id text,
 performed_at timestamptz,
 created_at timestamptz,
 status text,
 payload jsonb not null,
 recorded_at timestamptz not null default now()
);
create unique index if not exists completion_events_created_unique on private.completion_events(household_id,completion_id) where event_type='created';
create index if not exists completion_events_daily_idx on private.completion_events(household_id,author_id,created_at) where event_type='created';
create index if not exists completion_events_history_idx on private.completion_events(household_id,completion_id,event_id);

create table if not exists private.notifications (
 id uuid primary key default gen_random_uuid(),
 membership_id uuid not null references private.memberships(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 household_id uuid not null references private.households(id) on delete cascade,
 kind text not null check(kind in ('daily','ranking')),
 period_key text not null,
 payload jsonb not null,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 unique(membership_id,kind,period_key)
);
create index if not exists notifications_user_idx on private.notifications(user_id,read_at,created_at desc);

create table if not exists private.email_deliveries (
 id uuid primary key default gen_random_uuid(),
 membership_id uuid not null references private.memberships(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 household_id uuid not null references private.households(id) on delete cascade,
 kind text not null check(kind in ('daily','weekly','monthly','yearly')),
 period_key text not null,
 recipient_email text not null,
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
create index if not exists email_deliveries_worker_idx on private.email_deliveries(status,locked_until,created_at);
create index if not exists email_deliveries_user_idx on private.email_deliveries(user_id,status,created_at desc);

alter table private.notification_preferences enable row level security;
alter table private.household_notification_settings enable row level security;
alter table private.completion_events enable row level security;
alter table private.notifications enable row level security;
alter table private.email_deliveries enable row level security;

create or replace function private.notification_timestamp(value jsonb) returns timestamptz
language plpgsql immutable set search_path='' as $$
begin
 if value is null or jsonb_typeof(value) is distinct from 'string' or trim(value #>> '{}')='' then return null; end if;
 return (value #>> '{}')::timestamptz;
 exception when others then return null;
end $$;

create or replace function private.notification_int(value jsonb) returns integer
language plpgsql immutable set search_path='' as $$
begin
 if value is null or jsonb_typeof(value) is distinct from 'number' then return null; end if;
 if (value::numeric)<>trunc(value::numeric) then return null; end if;
 return value::integer;
 exception when others then return null;
end $$;

create or replace function private.notification_bool(value jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
begin
 if value is null or jsonb_typeof(value) is distinct from 'boolean' then return null; end if;
 return value::boolean;
 exception when others then return null;
end $$;

create or replace function private.notification_redact(payload jsonb,can_manage boolean) returns jsonb
language sql immutable set search_path='' as $$
 select case when coalesce(can_manage,false) or not (payload ? 'unlinkedMembers') then payload
  else jsonb_set(payload,'{unlinkedMembers}','[]'::jsonb) end;
$$;

create or replace function private.journal_completion_changes() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 old_completions jsonb; new_completions jsonb; item jsonb;
begin
 if TG_OP='INSERT' then
  old_completions='[]'::jsonb;
 else
  old_completions=coalesce(OLD.state->'completions','[]'::jsonb);
 end if;
 new_completions=coalesce(NEW.state->'completions','[]'::jsonb);
 insert into private.household_notification_settings(household_id) values(NEW.id) on conflict do nothing;
 if TG_OP='UPDATE' and old_completions=new_completions then return NEW; end if;

 -- Only creation facts are journaled. Status corrections and lazy validation
 -- must not create synthetic history or duplicate the original creation event.
 for item in select value from jsonb_array_elements(new_completions) loop
  if not exists(select 1 from jsonb_array_elements(old_completions) prior where prior->>'id'=item->>'id') then
   insert into private.completion_events(household_id,completion_id,event_type,author_id,performed_at,created_at,status,payload)
   values(NEW.id,item->>'id','created',item->>'authorId',private.notification_timestamp(item->'performedAt'),private.notification_timestamp(item->'createdAt'),item->>'status',item)
   on conflict do nothing;
  end if;
 end loop;
 return NEW;
end $$;

drop trigger if exists household_completion_journal on private.households;
create trigger household_completion_journal
after insert or update on private.households
for each row execute function private.journal_completion_changes();

insert into private.household_notification_settings(household_id)
select id from private.households on conflict do nothing;

insert into private.completion_events(household_id,completion_id,event_type,author_id,performed_at,created_at,status,payload)
select h.id,item->>'id','created',item->>'authorId',private.notification_timestamp(item->'performedAt'),private.notification_timestamp(item->'createdAt'),item->>'status',item
from private.households h cross join jsonb_array_elements(coalesce(h.state->'completions','[]'::jsonb)) item
on conflict do nothing;

revoke all on function private.journal_completion_changes() from public,anon,authenticated,service_role;
revoke all on function private.notification_timestamp(jsonb) from public,anon,authenticated;
revoke all on function private.notification_int(jsonb) from public,anon,authenticated;
revoke all on function private.notification_bool(jsonb) from public,anon,authenticated;
revoke all on function private.notification_redact(jsonb,boolean) from public,anon,authenticated;

create or replace function private.notification_preferences_get() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
 m private.memberships; np private.notification_preferences; hs private.household_notification_settings;
 v_language text; v_timezone text; v_name text;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select * into m from private.active_membership();
 if not found then return null; end if;
 select * into np from private.notification_preferences where membership_id=m.id;
 select * into hs from private.household_notification_settings where household_id=m.household_id;
 select coalesce(us.language,case when to_jsonb(u)->'raw_user_meta_data'->>'language'='en' then 'en' else 'fr' end),coalesce(nullif(h.state->>'timezone',''),'Europe/Paris'),h.state->>'name'
 into v_language,v_timezone,v_name
 from private.households h join auth.users u on u.id=auth.uid()
 left join private.user_settings us on us.user_id=u.id where h.id=m.household_id;
 return jsonb_build_object(
  'householdId',m.household_id,'householdName',v_name,'timezone',v_timezone,'language',v_language,
  'canManage',m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false),
  'dailyApp',coalesce(np.daily_app,true),'dailyEmail',coalesce(np.daily_email,true),
  'rankingApp',coalesce(np.ranking_app,true),'weeklyEmail',coalesce(np.weekly_email,true),
  'monthlyEmail',coalesce(np.monthly_email,true),'yearlyEmail',coalesce(np.yearly_email,true),
  'schedule',jsonb_build_object('dailyHour',coalesce(hs.daily_hour,18),'dailyMinute',coalesce(hs.daily_minute,0),
   'weeklyWeekday',coalesce(hs.weekly_weekday,1),'weeklyHour',coalesce(hs.weekly_hour,9),'weeklyMinute',coalesce(hs.weekly_minute,0))
 );
end $$;

create or replace function private.notification_preferences_save(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 m private.memberships; v_daily_app boolean; v_daily_email boolean; v_ranking_app boolean;
 v_weekly_email boolean; v_monthly_email boolean; v_yearly_email boolean; v_language text;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select * into m from private.active_membership();
 if not found then raise exception 'not_member'; end if;
 if jsonb_typeof(payload) is distinct from 'object' then raise exception 'invalid_preferences'; end if;
 v_daily_app=private.notification_bool(payload->'dailyApp');
 v_daily_email=private.notification_bool(payload->'dailyEmail');
 v_ranking_app=private.notification_bool(payload->'rankingApp');
 v_weekly_email=private.notification_bool(payload->'weeklyEmail');
 v_monthly_email=private.notification_bool(payload->'monthlyEmail');
 v_yearly_email=private.notification_bool(payload->'yearlyEmail');
 if v_daily_app is null or v_daily_email is null or v_ranking_app is null or v_weekly_email is null or v_monthly_email is null or v_yearly_email is null then
  raise exception 'invalid_preferences';
 end if;
 if payload ? 'language' then
  v_language=payload->>'language';
  if v_language is null or v_language not in ('fr','en') then raise exception 'invalid_language'; end if;
  insert into private.user_settings(user_id,language) values(auth.uid(),v_language)
  on conflict(user_id) do update set language=excluded.language;
 end if;
 insert into private.notification_preferences(membership_id,daily_app,daily_email,ranking_app,weekly_email,monthly_email,yearly_email,updated_at)
 values(m.id,v_daily_app,v_daily_email,v_ranking_app,v_weekly_email,v_monthly_email,v_yearly_email,now())
 on conflict(membership_id) do update set daily_app=excluded.daily_app,daily_email=excluded.daily_email,
  ranking_app=excluded.ranking_app,weekly_email=excluded.weekly_email,monthly_email=excluded.monthly_email,
  yearly_email=excluded.yearly_email,updated_at=now();
 return private.notification_preferences_get();
end $$;

create or replace function private.notification_language_save(v_language text) returns text
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 if v_language is null or v_language not in ('fr','en') then raise exception 'invalid_language'; end if;
 insert into private.user_settings(user_id,language) values(auth.uid(),v_language)
 on conflict(user_id) do update set language=excluded.language;
 return v_language;
end $$;

create or replace function private.notification_schedule_save(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 m private.memberships; v_daily_hour integer; v_daily_minute integer; v_weekday integer; v_weekly_hour integer; v_weekly_minute integer;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select * into m from private.active_membership();
 if not found then raise exception 'not_member'; end if;
 if m.role<>'owner' and not coalesce((to_jsonb(m)->>'can_manage')::boolean,false) then raise exception 'forbidden'; end if;
 v_daily_hour=private.notification_int(payload->'dailyHour');
 v_daily_minute=private.notification_int(payload->'dailyMinute');
 v_weekday=private.notification_int(payload->'weeklyWeekday');
 v_weekly_hour=private.notification_int(payload->'weeklyHour');
 v_weekly_minute=private.notification_int(payload->'weeklyMinute');
 if v_daily_hour is null or v_daily_minute is null or v_weekday is null or v_weekly_hour is null or v_weekly_minute is null or
    v_daily_hour not between 0 and 23 or v_daily_minute not between 0 and 59 or
    v_weekday not between 1 and 7 or v_weekly_hour not between 0 and 23 or v_weekly_minute not between 0 and 59 then
  raise exception 'invalid_schedule';
 end if;
 insert into private.household_notification_settings(household_id,daily_hour,daily_minute,weekly_weekday,weekly_hour,weekly_minute,updated_at)
 values(m.household_id,v_daily_hour,v_daily_minute,v_weekday,v_weekly_hour,v_weekly_minute,now())
 on conflict(household_id) do update set daily_hour=excluded.daily_hour,daily_minute=excluded.daily_minute,
  weekly_weekday=excluded.weekly_weekday,weekly_hour=excluded.weekly_hour,weekly_minute=excluded.weekly_minute,updated_at=now();
 return private.notification_preferences_get();
end $$;

create or replace function private.notifications_list() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
  'id',n.id,'kind',n.kind,'periodKey',n.period_key,'payload',private.notification_redact(n.payload,m.role='owner' or coalesce(m.can_manage,false)),'createdAt',n.created_at,'readAt',n.read_at
 ) order by n.created_at desc,n.id),'[]'::jsonb)
 from private.notifications n join private.memberships m on m.id=n.membership_id and m.user_id=auth.uid()
 where n.user_id=auth.uid();
$$;

create or replace function private.notification_set_read(p_id uuid,p_read boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 update private.notifications n set read_at=case when p_read then now() else null end
 where n.id=p_id and n.user_id=auth.uid() and exists(select 1 from private.memberships m where m.id=n.membership_id and m.user_id=auth.uid());
 get diagnostics v_count=row_count;
 return v_count>0;
end $$;

create or replace function private.notifications_mark_all(p_read boolean default true) returns integer
language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 update private.notifications n set read_at=case when p_read then now() else null end
 where n.user_id=auth.uid() and exists(select 1 from private.memberships m where m.id=n.membership_id and m.user_id=auth.uid());
 get diagnostics v_count=row_count;
 return v_count;
end $$;

create or replace function private.notification_snapshot(p_source text,p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_row record;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 if p_source='app' then
  select n.kind,n.period_key,private.notification_redact(n.payload,m.role='owner' or coalesce(m.can_manage,false)) as payload,n.household_id into v_row from private.notifications n
  join private.memberships m on m.id=n.membership_id and m.user_id=auth.uid()
  where n.id=p_id and n.user_id=auth.uid();
 elsif p_source='email' then
  select d.kind,d.period_key,private.notification_redact(d.payload,m.role='owner' or coalesce(m.can_manage,false)) as payload,d.household_id into v_row from private.email_deliveries d
  join private.memberships m on m.id=d.membership_id and m.user_id=auth.uid()
  where d.id=p_id and d.user_id=auth.uid() and d.status='sent';
 else
  raise exception 'invalid_snapshot';
 end if;
 if not found then return null; end if;
 return jsonb_build_object('source',p_source,'id',p_id,'kind',v_row.kind,'periodKey',v_row.period_key,
  'householdId',v_row.household_id,'payload',v_row.payload);
end $$;

revoke all on function private.notification_preferences_get() from public,anon;
revoke all on function private.notification_preferences_save(jsonb) from public,anon;
revoke all on function private.notification_language_save(text) from public,anon;
revoke all on function private.notification_schedule_save(jsonb) from public,anon;
revoke all on function private.notifications_list() from public,anon;
revoke all on function private.notification_set_read(uuid,boolean) from public,anon;
revoke all on function private.notifications_mark_all(boolean) from public,anon;
revoke all on function private.notification_snapshot(text,uuid) from public,anon;
grant execute on function private.notification_preferences_get() to authenticated;
grant execute on function private.notification_preferences_save(jsonb) to authenticated;
grant execute on function private.notification_language_save(text) to authenticated;
grant execute on function private.notification_schedule_save(jsonb) to authenticated;
grant execute on function private.notifications_list() to authenticated;
grant execute on function private.notification_set_read(uuid,boolean) to authenticated;
grant execute on function private.notifications_mark_all(boolean) to authenticated;
grant execute on function private.notification_snapshot(text,uuid) to authenticated;

create or replace function public.notification_preferences() returns jsonb language sql security invoker set search_path='' as $$ select private.notification_preferences_get() $$;
create or replace function public.notification_preferences_save(payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.notification_preferences_save(payload) $$;
create or replace function public.notification_language_save(language text) returns text language sql security invoker set search_path='' as $$ select private.notification_language_save(language) $$;
create or replace function public.notification_schedule_save(payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.notification_schedule_save(payload) $$;
create or replace function public.notifications_list() returns jsonb language sql security invoker set search_path='' as $$ select private.notifications_list() $$;
create or replace function public.notification_set_read(id uuid,read boolean) returns boolean language sql security invoker set search_path='' as $$ select private.notification_set_read(id,read) $$;
create or replace function public.notifications_mark_all(read boolean default true) returns integer language sql security invoker set search_path='' as $$ select private.notifications_mark_all(read) $$;
create or replace function public.notification_snapshot(source text,id uuid) returns jsonb language sql security invoker set search_path='' as $$ select private.notification_snapshot(source,id) $$;
revoke all on function public.notification_preferences() from public,anon;
revoke all on function public.notification_preferences_save(jsonb) from public,anon;
revoke all on function public.notification_language_save(text) from public,anon;
revoke all on function public.notification_schedule_save(jsonb) from public,anon;
revoke all on function public.notifications_list() from public,anon;
revoke all on function public.notification_set_read(uuid,boolean) from public,anon;
revoke all on function public.notifications_mark_all(boolean) from public,anon;
revoke all on function public.notification_snapshot(text,uuid) from public,anon;
grant execute on function public.notification_preferences() to authenticated;
grant execute on function public.notification_preferences_save(jsonb) to authenticated;
grant execute on function public.notification_language_save(text) to authenticated;
grant execute on function public.notification_schedule_save(jsonb) to authenticated;
grant execute on function public.notifications_list() to authenticated;
grant execute on function public.notification_set_read(uuid,boolean) to authenticated;
grant execute on function public.notifications_mark_all(boolean) to authenticated;
grant execute on function public.notification_snapshot(text,uuid) to authenticated;

-- Due candidates are computed in each household's timezone. A candidate is
-- returned only when at least one enabled channel lacks its durable record.
create or replace function private.worker_due_candidates(p_now timestamptz) returns jsonb
language sql stable security definer set search_path='' as $$
 with expanded as (
  select m.id as membership_id,m.user_id,m.household_id,m.role,m.can_manage,
   jsonb_set(h.state,'{members}',coalesce((
    select jsonb_agg(jsonb_set(member,'{accountLinked}',to_jsonb(exists(
     select 1 from private.memberships linked
     where linked.id::text=member->>'id' and linked.user_id is not null
    ))) order by position)
    from jsonb_array_elements(coalesce(h.state->'members','[]'::jsonb)) with ordinality as members(member,position)
   ),'[]'::jsonb)) as state,
   u.email,u.email_confirmed_at,
   coalesce(us.language,case when to_jsonb(u)->'raw_user_meta_data'->>'language'='en' then 'en' else 'fr' end) as language,
   coalesce(np.daily_app,true) as daily_app,coalesce(np.daily_email,true) as daily_email,
   coalesce(np.ranking_app,true) as ranking_app,coalesce(np.weekly_email,true) as weekly_email,
   coalesce(np.monthly_email,true) as monthly_email,coalesce(np.yearly_email,true) as yearly_email,
   coalesce(hs.daily_hour,18) as daily_hour,coalesce(hs.daily_minute,0) as daily_minute,
   coalesce(hs.weekly_weekday,1) as weekly_weekday,coalesce(hs.weekly_hour,9) as weekly_hour,coalesce(hs.weekly_minute,0) as weekly_minute,
   coalesce(nullif(h.state->>'timezone',''),'Europe/Paris') as timezone,
   p_now at time zone coalesce(nullif(h.state->>'timezone',''),'Europe/Paris') as local_at
  from private.memberships m
  join private.households h on h.id=m.household_id
  join auth.users u on u.id=m.user_id
  left join private.user_settings us on us.user_id=u.id
  left join private.notification_preferences np on np.membership_id=m.id
  left join private.household_notification_settings hs on hs.household_id=m.household_id
  where m.user_id is not null
 ), scheduled as (
  select e.*,'daily'::text as kind,e.local_at::date::text as period_key from expanded e
  where e.local_at::time>=make_time(e.daily_hour,e.daily_minute,0)
  union all
  select e.*,'weekly'::text,(date_trunc('week',e.local_at::date)-interval '7 days')::date::text from expanded e
  where extract(isodow from e.local_at)=e.weekly_weekday and e.local_at::time>=make_time(e.weekly_hour,e.weekly_minute,0)
  union all
  select e.*,'monthly'::text,to_char(date_trunc('month',e.local_at::date)-interval '1 month','YYYY-MM') from expanded e
  where extract(day from e.local_at)=1 and e.local_at::time>=time '09:00'
  union all
  select e.*,'yearly'::text,to_char(date_trunc('year',e.local_at::date)-interval '1 year','YYYY') from expanded e
  where extract(month from e.local_at)=1 and extract(day from e.local_at)=1 and e.local_at::time>=time '09:00'
 ), candidates as (
  select s.* from scheduled s where
   (s.kind='daily' and not exists(
     select 1 from private.completion_events a where a.household_id=s.household_id and a.author_id=s.membership_id::text
      and a.event_type='created' and (a.created_at at time zone s.timezone)::date=s.local_at::date
    ) and (
     (s.daily_app and not exists(select 1 from private.notifications n where n.membership_id=s.membership_id and n.kind='daily' and n.period_key=s.period_key)) or
     (s.daily_email and s.email_confirmed_at is not null and s.email is not null and not exists(select 1 from private.email_deliveries d where d.membership_id=s.membership_id and d.kind='daily' and d.period_key=s.period_key))
    )) or
   (s.kind='weekly' and (
     (s.ranking_app and not exists(select 1 from private.notifications n where n.membership_id=s.membership_id and n.kind='ranking' and n.period_key=s.period_key)) or
     (s.weekly_email and s.email_confirmed_at is not null and s.email is not null and not exists(select 1 from private.email_deliveries d where d.membership_id=s.membership_id and d.kind='weekly' and d.period_key=s.period_key))
   )) or
   (s.kind='monthly' and s.monthly_email and s.email_confirmed_at is not null and s.email is not null and not exists(select 1 from private.email_deliveries d where d.membership_id=s.membership_id and d.kind='monthly' and d.period_key=s.period_key)) or
   (s.kind='yearly' and s.yearly_email and s.email_confirmed_at is not null and s.email is not null and not exists(select 1 from private.email_deliveries d where d.membership_id=s.membership_id and d.kind='yearly' and d.period_key=s.period_key))
 )
 select coalesce(jsonb_agg(jsonb_build_object(
  'kind',c.kind,'periodKey',c.period_key,'membershipId',c.membership_id,'userId',c.user_id,'householdId',c.household_id,
  'householdName',c.state->>'name','timezone',c.timezone,'email',c.email,'emailConfirmed',c.email_confirmed_at is not null,
  'language',c.language,'role',c.role,'canManage',c.role='owner' or c.can_manage,
  'preferences',jsonb_build_object('dailyApp',c.daily_app,'dailyEmail',c.daily_email,'rankingApp',c.ranking_app,
   'weeklyEmail',c.weekly_email,'monthlyEmail',c.monthly_email,'yearlyEmail',c.yearly_email),
  'state',c.state
 ) order by c.household_id,c.membership_id,c.kind),'[]'::jsonb)
 from (select * from candidates order by household_id,membership_id,kind limit 200) c;
$$;

create or replace function private.worker_save_generated(p_notifications jsonb default '[]'::jsonb,p_deliveries jsonb default '[]'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item jsonb; v_mid uuid; v_count integer; v_notifications integer=0; v_deliveries integer=0;
begin
 if jsonb_typeof(p_notifications) is distinct from 'array' or jsonb_typeof(p_deliveries) is distinct from 'array' then raise exception 'invalid_items'; end if;
 for item in select value from jsonb_array_elements(p_notifications) loop
  begin v_mid=(item->>'membershipId')::uuid; exception when others then raise exception 'invalid_membership'; end;
  if coalesce(item->>'kind','') not in ('daily','ranking') or coalesce(length(item->>'periodKey'),0) not between 1 and 40 or
     jsonb_typeof(item->'payload') is distinct from 'object' or private.notification_int(item->'payload'->'version') is distinct from 1 then raise exception 'invalid_notification'; end if;
  insert into private.notifications(membership_id,user_id,household_id,kind,period_key,payload)
  select m.id,m.user_id,m.household_id,item->>'kind',item->>'periodKey',private.notification_redact(item->'payload',m.role='owner' or coalesce(m.can_manage,false))
  from private.memberships m where m.id=v_mid and m.user_id is not null
   and item->'payload'->>'householdId'=m.household_id::text
   and ((item->>'kind'='daily' and coalesce((select np.daily_app from private.notification_preferences np where np.membership_id=m.id),true)) or
        (item->>'kind'='ranking' and coalesce((select np.ranking_app from private.notification_preferences np where np.membership_id=m.id),true)))
  on conflict do nothing;
  get diagnostics v_count=row_count; v_notifications=v_notifications+v_count;
 end loop;
 for item in select value from jsonb_array_elements(p_deliveries) loop
  begin v_mid=(item->>'membershipId')::uuid; exception when others then raise exception 'invalid_membership'; end;
  if coalesce(item->>'kind','') not in ('daily','weekly','monthly','yearly') or coalesce(length(item->>'periodKey'),0) not between 1 and 40 or
     jsonb_typeof(item->'payload') is distinct from 'object' or private.notification_int(item->'payload'->'version') is distinct from 1 then raise exception 'invalid_delivery'; end if;
  insert into private.email_deliveries(membership_id,user_id,household_id,kind,period_key,recipient_email,language,payload,idempotency_key)
  select m.id,m.user_id,m.household_id,item->>'kind',item->>'periodKey',u.email,
   case when coalesce(us.language,item->>'language','fr')='en' then 'en' else 'fr' end,private.notification_redact(item->'payload',m.role='owner' or coalesce(m.can_manage,false)),
   ('tidykinly/'||m.id||'/'||(item->>'kind')||'/'||(item->>'periodKey'))
  from private.memberships m join auth.users u on u.id=m.user_id
  left join private.user_settings us on us.user_id=u.id
  left join private.notification_preferences np on np.membership_id=m.id
  where m.id=v_mid and u.email_confirmed_at is not null and u.email is not null
   and item->'payload'->>'householdId'=m.household_id::text
   and case item->>'kind'
    when 'daily' then coalesce(np.daily_email,true)
    when 'weekly' then coalesce(np.weekly_email,true)
    when 'monthly' then coalesce(np.monthly_email,true)
    when 'yearly' then coalesce(np.yearly_email,true)
    else false end
  on conflict do nothing;
  get diagnostics v_count=row_count; v_deliveries=v_deliveries+v_count;
 end loop;
 return jsonb_build_object('notifications',v_notifications,'deliveries',v_deliveries);
end $$;

create or replace function private.worker_claim_deliveries(p_limit integer default 20) returns jsonb
language plpgsql security definer set search_path='' as $$
declare delivery record; v_items jsonb='[]'::jsonb; v_enabled boolean; v_can_manage boolean;
begin
 perform pg_advisory_xact_lock(hashtextextended('tidykinly_notification_dispatch',0));
 for delivery in
  select d.*,m.role as membership_role,m.can_manage as membership_can_manage,u.email as current_email,u.email_confirmed_at,us.language as current_language,
   coalesce(np.daily_email,true) as daily_email,coalesce(np.weekly_email,true) as weekly_email,
   coalesce(np.monthly_email,true) as monthly_email,coalesce(np.yearly_email,true) as yearly_email
  from private.email_deliveries d
  join private.memberships m on m.id=d.membership_id
  join auth.users u on u.id=d.user_id
  left join private.user_settings us on us.user_id=u.id
  left join private.notification_preferences np on np.membership_id=m.id
  where ((d.status='pending' and (d.locked_until is null or d.locked_until<=now())) or
         (d.status='sending' and d.locked_until<=now())) and d.attempts<5
  order by d.created_at,d.id limit least(greatest(p_limit,1),50)
  for update of d skip locked
 loop
  v_can_manage=delivery.membership_role='owner' or coalesce(delivery.membership_can_manage,false);
  v_enabled=case delivery.kind when 'daily' then delivery.daily_email when 'weekly' then delivery.weekly_email
   when 'monthly' then delivery.monthly_email when 'yearly' then delivery.yearly_email else false end;
  if delivery.email_confirmed_at is null or delivery.current_email is null or not v_enabled then
   update private.email_deliveries set status='suppressed',locked_until=null,updated_at=now() where id=delivery.id;
   continue;
  end if;
  update private.email_deliveries set status='sending',attempts=attempts+1,locked_until=now()+interval '10 minutes',
   recipient_email=delivery.current_email,language=case when coalesce(delivery.current_language,delivery.language)='en' then 'en' else 'fr' end,
   payload=private.notification_redact(delivery.payload,v_can_manage),updated_at=now()
  where id=delivery.id returning * into delivery;
  v_items=v_items||jsonb_build_array(to_jsonb(delivery));
 end loop;
 return v_items;
end $$;

create or replace function private.worker_finish_delivery(p_id uuid,p_success boolean,p_error text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare d private.email_deliveries; v_count integer;
begin
 select * into d from private.email_deliveries where id=p_id for update;
 if not found or d.status<>'sending' then return false; end if;
 if p_success then
  update private.email_deliveries set status='sent',sent_at=now(),locked_until=null,last_error=null,updated_at=now() where id=p_id;
 else
  update private.email_deliveries set status=case when attempts>=5 then 'failed' else 'pending' end,
   locked_until=case when attempts>=5 then null else now()+least(attempts,15)*interval '1 minute' end,
   last_error=left(coalesce(nullif(p_error,''),'mail_failed'),500),updated_at=now() where id=p_id;
 end if;
 get diagnostics v_count=row_count;
 return v_count>0;
end $$;

revoke all on function private.worker_due_candidates(timestamptz) from public,anon,authenticated;
revoke all on function private.worker_save_generated(jsonb,jsonb) from public,anon,authenticated;
revoke all on function private.worker_claim_deliveries(integer) from public,anon,authenticated;
revoke all on function private.worker_finish_delivery(uuid,boolean,text) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function private.worker_due_candidates(timestamptz) to service_role;
grant execute on function private.worker_save_generated(jsonb,jsonb) to service_role;
grant execute on function private.worker_claim_deliveries(integer) to service_role;
grant execute on function private.worker_finish_delivery(uuid,boolean,text) to service_role;

create or replace function public.worker_due_candidates(p_now timestamptz default now()) returns jsonb language sql security invoker set search_path='' as $$ select private.worker_due_candidates(p_now) $$;
create or replace function public.worker_save_generated(p_notifications jsonb default '[]'::jsonb,p_deliveries jsonb default '[]'::jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.worker_save_generated(p_notifications,p_deliveries) $$;
create or replace function public.worker_claim_deliveries(p_limit integer default 20) returns jsonb language sql security invoker set search_path='' as $$ select private.worker_claim_deliveries(p_limit) $$;
create or replace function public.worker_finish_delivery(p_id uuid,p_success boolean,p_error text default null) returns boolean language sql security invoker set search_path='' as $$ select private.worker_finish_delivery(p_id,p_success,p_error) $$;
revoke all on function public.worker_due_candidates(timestamptz) from public,anon,authenticated;
revoke all on function public.worker_save_generated(jsonb,jsonb) from public,anon,authenticated;
revoke all on function public.worker_claim_deliveries(integer) from public,anon,authenticated;
revoke all on function public.worker_finish_delivery(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.worker_due_candidates(timestamptz) to service_role;
grant execute on function public.worker_save_generated(jsonb,jsonb) to service_role;
grant execute on function public.worker_claim_deliveries(integer) to service_role;
grant execute on function public.worker_finish_delivery(uuid,boolean,text) to service_role;
