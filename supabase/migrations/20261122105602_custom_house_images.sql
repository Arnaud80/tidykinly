-- Private image jobs and conservative, shared monthly spend reservations.
create table private.house_image_jobs (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references private.households(id) on delete cascade,
 request_id uuid not null,
 status text not null default 'pending' check(status in ('pending','ready','failed')),
 created_at timestamptz not null default now(),
 finished_at timestamptz,
 object_path text,
 unique(household_id,request_id)
);
create index house_image_jobs_household_idx on private.house_image_jobs(household_id,created_at desc);
alter table private.house_image_jobs enable row level security;
create table private.house_image_budget (
 month date primary key,
 reserved_cents integer not null default 0 check(reserved_cents>=0)
);
alter table private.house_image_budget enable row level security;

create function private.house_image_action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m private.memberships; j private.house_image_jobs; s jsonb; candidate jsonb; next_at timestamptz;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select * into m from private.memberships where user_id=auth.uid();
 if m.id is null then raise exception 'forbidden'; end if;
 select state into s from private.households where id=m.household_id for update;
 if action='status' then
  if m.role='owner' then
   select jsonb_build_object('id',id,'status',case when status='pending' and created_at<now()-interval '5 minutes' then 'failed' else status end) into candidate
    from private.house_image_jobs where household_id=m.household_id order by created_at desc limit 1;
   select max(finished_at)+interval '30 days' into next_at from private.house_image_jobs where household_id=m.household_id and status='ready';
  end if;
  return jsonb_build_object('householdId',m.household_id,'owner',m.role='owner','activeId',s->>'customHouseImageId','candidate',candidate,'nextAt',next_at);
 end if;
 if m.role<>'owner' then raise exception 'forbidden'; end if;
 if action='apply' then
  select * into j from private.house_image_jobs where id=(payload->>'id')::uuid and household_id=m.household_id and status='ready';
  if j.id is null then raise exception 'invalid_image'; end if;
  update private.households set state=jsonb_set(s,'{customHouseImageId}',to_jsonb(j.id::text)) where id=m.household_id;
 elsif action='builtin' then
  if coalesce(payload->>'theme','') not in ('warm','modern','modest') then raise exception 'invalid_theme'; end if;
  update private.households set state=jsonb_set(s-'customHouseImageId','{theme}',payload->'theme') where id=m.household_id;
 else raise exception 'invalid_action'; end if;
 return private.snapshot();
end $$;
revoke all on function private.house_image_action(text,jsonb) from public,anon;
grant execute on function private.house_image_action(text,jsonb) to authenticated;
create function public.house_image_action(action text,payload jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$ select private.house_image_action(action,payload) $$;
revoke all on function public.house_image_action(text,jsonb) from public,anon;
grant execute on function public.house_image_action(text,jsonb) to authenticated;

-- Only the server can reserve budget, finish jobs or resolve storage paths.
create function private.house_image_worker(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m private.memberships; j private.house_image_jobs; last_ready timestamptz; budget_limit integer;
 month_key date=(date_trunc('month',now() at time zone 'UTC'))::date; total integer;
begin
 if action='reserve' then
  select * into m from private.memberships where user_id=(payload->>'userId')::uuid;
  if m.id is null or m.role<>'owner' then raise exception 'forbidden'; end if;
  perform 1 from private.households where id=m.household_id for update;
  select * into j from private.house_image_jobs where household_id=m.household_id and request_id=(payload->>'requestId')::uuid;
  if j.id is not null then return jsonb_build_object('id',j.id,'householdId',m.household_id,'status',j.status,'existing',true); end if;
  if exists(select 1 from private.house_image_jobs where household_id=m.household_id and status='pending' and created_at>now()-interval '5 minutes') then raise exception 'generation_pending'; end if;
  select max(finished_at) into last_ready from private.house_image_jobs where household_id=m.household_id and status='ready';
  if last_ready+interval '30 days'>now() then raise exception 'generation_cooldown'; end if;
  if (select count(*) from private.house_image_jobs where household_id=m.household_id and created_at>now()-interval '24 hours')>=3 then raise exception 'generation_rate_limited'; end if;
  budget_limit=(payload->>'budgetCents')::integer;
  if budget_limit is null or budget_limit<7 or budget_limit>100000 then raise exception 'generation_unavailable'; end if;
  insert into private.house_image_budget(month) values(month_key) on conflict do nothing;
  select reserved_cents into total from private.house_image_budget where month=month_key for update;
  if total+7>budget_limit then raise exception 'generation_budget'; end if;
  update private.house_image_budget set reserved_cents=reserved_cents+7 where month=month_key;
  insert into private.house_image_jobs(household_id,request_id) values(m.household_id,(payload->>'requestId')::uuid) returning * into j;
  return jsonb_build_object('id',j.id,'householdId',m.household_id,'status',j.status,'existing',false);
 elsif action='finish' then
  select * into j from private.house_image_jobs where id=(payload->>'id')::uuid for update;
  if j.id is null then raise exception 'invalid_image'; end if;
  if j.status<>'pending' then return '{}'::jsonb; end if;
  if coalesce(payload->>'success','false')='true' then
   if payload->>'path' is distinct from (j.household_id::text||'/'||j.id::text||'.png') then raise exception 'invalid_image'; end if;
   update private.house_image_jobs set status='ready',object_path=payload->>'path',finished_at=now() where id=j.id;
  else update private.house_image_jobs set status='failed',finished_at=now() where id=j.id; end if;
  return '{}'::jsonb;
 elsif action='resolve' then
  select * into m from private.memberships where user_id=(payload->>'userId')::uuid;
  select * into j from private.house_image_jobs where id=(payload->>'id')::uuid and household_id=m.household_id and status='ready';
  if j.id is null then raise exception 'forbidden'; end if;
  if m.role<>'owner' and not exists(select 1 from private.households where id=m.household_id and state->>'customHouseImageId'=j.id::text) then raise exception 'forbidden'; end if;
  return jsonb_build_object('path',j.object_path);
 end if;
 raise exception 'invalid_action';
end $$;
revoke all on function private.house_image_worker(text,jsonb) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function private.house_image_worker(text,jsonb) to service_role;
create function public.house_image_worker(action text,payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select private.house_image_worker(action,payload) $$;
revoke all on function public.house_image_worker(text,jsonb) from public,anon,authenticated;
grant execute on function public.house_image_worker(text,jsonb) to service_role;
-- No client object policies: all reads are short-lived server-authorized signed URLs.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('house-images','house-images',false,2097152,array['image/png'])
on conflict(id) do update set public=false,file_size_limit=2097152,allowed_mime_types=array['image/png'];
