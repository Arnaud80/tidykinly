-- Initial schema candidate. Apply to a dedicated Tidykinly project only.
-- Private writes are reachable only through authenticated, authorization-checked RPCs.
create schema if not exists private;
revoke all on schema private from public;
create table private.households (
 id uuid primary key default gen_random_uuid(),
 state jsonb not null,
 created_at timestamptz not null default now()
);
create table private.memberships (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references private.households(id) on delete cascade,
 user_id uuid references auth.users(id) on delete restrict,
 role text not null check (role in ('owner','adult','child')),
 can_validate boolean not null default false,
 can_configure boolean not null default false,
 can_admin boolean not null default false,
 -- One account may hold several household memberships; actions resolve the
 -- active household through private.active_membership(), not a single row.
 created_at timestamptz not null default now(),
 unique(household_id,id)
);
create index memberships_household_idx on private.memberships(household_id);
alter table private.households enable row level security;
alter table private.memberships enable row level security;
-- Server-side active household per account. No direct table grants: only the
-- definer functions below read or move this selection.
create table private.user_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 active_household_id uuid references private.households(id) on delete cascade
);
alter table private.user_settings enable row level security;
-- The active membership wins, then the owned household, then the oldest row.
create function private.active_membership() returns private.memberships
language sql stable security definer set search_path='' as $$
 select m.* from private.memberships m
 left join private.user_settings u on u.user_id=auth.uid()
 where m.user_id=auth.uid()
 order by case
   when m.household_id=u.active_household_id then 0
   when m.role='owner' then 1 else 2 end, m.created_at, m.id
 limit 1
$$;
-- Every snapshot lists the account's households so the interface can offer a switcher.
create function private.my_households() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'householdId',mm.household_id,'name',h.state->>'name','role',mm.role,'currentMemberId',mm.id)
   order by case when mm.role='owner' then 0 else 1 end,mm.created_at,mm.id),'[]')
 from private.memberships mm join private.households h on h.id=mm.household_id
 where mm.user_id=auth.uid()
$$;
-- No direct table grants or permissive policies. Definer functions below authenticate
-- against membership rows; JSON data and user-editable JWT metadata grant no rights.
create function private.snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare m private.memberships; s jsonb;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select * into m from private.active_membership();
 if not found then return null; end if;
 select state into s from private.households where id=m.household_id for update;
 s=jsonb_set(s,'{completions}',coalesce((select jsonb_agg(case when c->>'status'='provisional' and (c->>'createdAt')::timestamptz+interval '72 hours'<=now() then jsonb_set(c,'{status}','"validated"') else c end) from jsonb_array_elements(s->'completions') c),'[]'));
 update private.households set state=s where id=m.household_id;
 -- Keep account and household-admin metadata derived from trusted memberships,
 -- including rows created before the admin flag was introduced.
 s=jsonb_set(s,'{members}',coalesce((select jsonb_agg(case when mm.id is not null then jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb(mm.role='owner' or mm.can_admin)),'{accountLinked}',to_jsonb(mm.user_id is not null)) else x end) from jsonb_array_elements(s->'members') x left join private.memberships mm on mm.id=(x->>'id')::uuid and mm.household_id=m.household_id),'[]'));
 return s || jsonb_build_object('households',private.my_households(),'currentMemberId',m.id,'canAdmin',m.role='owner' or m.can_admin,'canConfigureTasks',m.role='owner' or (m.role='adult' and m.can_configure));
end $$;
create or replace function private.archived_flag(value jsonb) returns boolean
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(value)='boolean' then (value #>> '{}')::boolean else false end
$$;

create or replace function private.valid_icon_value(value jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare v text; ext text; base text; pict text; ri text; zwj text; pattern text;
begin
 if jsonb_typeof(value) is distinct from 'string' then return false; end if;
 v=trim(value #>> '{}');
 if v='' or octet_length(v)>128 then return false; end if;
 ext := '[' || chr(768) || '-' || chr(879) || chr(6832) || '-' || chr(6911) || chr(7616) || '-' || chr(7679) || chr(8400) || '-' || chr(8447) || chr(65056) || '-' || chr(65071) || chr(65024) || '-' || chr(65039) || chr(917760) || '-' || chr(917999) || chr(127995) || '-' || chr(127999) || chr(917536) || '-' || chr(917631) || chr(8204) || ']';
 base := '[^' || chr(768) || '-' || chr(879) || chr(6832) || '-' || chr(6911) || chr(7616) || '-' || chr(7679) || chr(8400) || '-' || chr(8447) || chr(65056) || '-' || chr(65071) || chr(65024) || '-' || chr(65039) || chr(917760) || '-' || chr(917999) || chr(127995) || '-' || chr(127999) || chr(917536) || '-' || chr(917631) || chr(8204) || chr(8205) || chr(127462) || '-' || chr(127487) || chr(1) || '-' || chr(32) || chr(127) || '-' || chr(159) || chr(8203) || '-' || chr(8207) || chr(8232) || '-' || chr(8238) || chr(8288) || '-' || chr(8292) || chr(8294) || '-' || chr(8303) || chr(65279) || ']';
 pict := '[' || chr(169) || chr(174) || chr(8252) || chr(8265) || chr(8482) || chr(8505) || chr(8596) || '-' || chr(8618) || chr(8986) || '-' || chr(8987) || chr(9000) || chr(9167) || '-' || chr(9210) || chr(9410) || chr(9642) || '-' || chr(9726) || chr(9728) || '-' || chr(10175) || chr(11008) || '-' || chr(11263) || chr(126976) || '-' || chr(129791) || ']';
 ri := '[' || chr(127462) || '-' || chr(127487) || ']';
 zwj := chr(8205);
 pattern := '^(' || ri || '{1,2}' || ext || '*|' || pict || ext || '*(' || zwj || pict || ext || '*)*|' || base || ext || '*)$';
 -- Extend markers cannot start a cluster. ZWJ sequences are limited to
 -- pictographs, and regional indicators are limited to one flag (one or two RI).
 if left(v,1) ~ ext then return false; end if;
 return v ~ pattern;
end $$;

create function private.action(action text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 m private.memberships; s jsonb; seed jsonb; hid uuid; mid uuid; tid text; task jsonb;
 entry jsonb; existing jsonb; rid text; performer uuid; selected jsonb; mins int;
 performed timestamptz; difficulty int; new_status text; target_status text;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 -- Serializes creation and all actions for this identity; row locking serializes household actions.
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select * into m from private.active_membership();
 if action='create' then
  -- A second household is refused only to an account that already owns one;
  -- joining other households stays possible at any time.
  if exists(select 1 from private.memberships where user_id=auth.uid() and role='owner') then raise exception 'already_owner'; end if;
  if length(trim(payload->>'name')) not between 1 and 80 or length(trim(payload->>'memberName')) not between 1 and 60 or payload->>'name' is null or payload->>'memberName' is null then raise exception 'invalid_name'; end if;
  hid=gen_random_uuid(); mid=gen_random_uuid();
  -- Start with a configurable catalog, without initial points or clean dates.
  seed='{"timezone":"Europe/Paris","initial":{},"completions":[],"rooms":[{"id":"living","name":{"fr":"Salon","en":"Living room"},"icon":"🛋️"},{"id":"bedroom","name":{"fr":"Chambre","en":"Bedroom"},"icon":"🛏️"},{"id":"kitchen","name":{"fr":"Cuisine","en":"Kitchen"},"icon":"🍲"},{"id":"bathroom","name":{"fr":"Salle de bain","en":"Bathroom"},"icon":"🛁"}],"tasks":[{"id":"vacuum","name":{"fr":"Passer l’aspirateur","en":"Vacuum the floor"},"roomIds":["living","bedroom"],"difficulty":3,"minutes":20,"frequencyDays":7,"factor":3},{"id":"counter","name":{"fr":"Nettoyer le plan de travail","en":"Clean the kitchen counter"},"roomIds":["kitchen"],"difficulty":2,"minutes":10,"frequencyDays":1,"factor":4},{"id":"bath","name":{"fr":"Nettoyer la salle de bain","en":"Clean the bathroom"},"roomIds":["bathroom"],"difficulty":3,"minutes":25,"frequencyDays":7,"factor":4}]}'::jsonb;
  s=seed||jsonb_build_object('householdId',hid,'name',trim(payload->>'name'),'currentMemberId',mid,'members',jsonb_build_array(jsonb_build_object('id',mid,'name',trim(payload->>'memberName'),'role','owner','canValidate',true,'canAdmin',true,'accountLinked',true,'avatar',upper(left(trim(payload->>'memberName'),1)))));
  insert into private.households(id,state) values(hid,s);
  insert into private.memberships(id,household_id,user_id,role,can_validate) values(mid,hid,auth.uid(),'owner',true);
  insert into private.user_settings(user_id,active_household_id) values(auth.uid(),hid)
   on conflict(user_id) do update set active_household_id=excluded.active_household_id;
  return s||jsonb_build_object('households',private.my_households(),'currentMemberId',mid,'canAdmin',true);
 end if;
 if m.id is null then raise exception 'not_member'; end if;
 select state into s from private.households where id=m.household_id for update;
 -- Bring provisional records up to date before any status or duplicate check.
 s=jsonb_set(s,'{completions}',coalesce((select jsonb_agg(case when c->>'status'='provisional' and (c->>'createdAt')::timestamptz+interval '72 hours'<=now() then jsonb_set(c,'{status}','"validated"') else c end) from jsonb_array_elements(s->'completions') c),'[]'));
 if action='theme' then raise exception 'feature_retired';
 elsif action='task-save' then
  if m.role<>'owner' and not (m.role='adult' and m.can_configure) then raise exception 'forbidden'; end if;
  if payload ? 'icon' then
   if not (m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false)) then raise exception 'forbidden'; end if;
   if not private.valid_icon_value(payload->'icon') then raise exception 'invalid_icon'; end if;
  end if;
  if coalesce(payload->>'language','') not in ('fr','en') or
     jsonb_typeof(payload->'name') is distinct from 'string' or
     length(trim(payload->>'name')) not between 1 and 120 then raise exception 'invalid_task_name'; end if;
  foreach rid in array array['difficulty','minutes','factor'] loop
   if jsonb_typeof(payload->rid) is distinct from 'number' or (payload->>rid) !~ '^[0-9]+$' then raise exception 'invalid_task_settings'; end if;
  end loop;
  if (payload->>'difficulty')::numeric not between 1 and 5 or
     (payload->>'minutes')::numeric not between 1 and 1440 or
     (payload->>'factor')::numeric not between 1 and 5 then raise exception 'invalid_task_settings'; end if;
  if not (payload ? 'frequencyDays') then raise exception 'invalid_task_settings'; end if;
  if payload->'frequencyDays'<>'null'::jsonb then
   if jsonb_typeof(payload->'frequencyDays') is distinct from 'number' or (payload->>'frequencyDays') !~ '^[0-9]+$' then raise exception 'invalid_task_settings'; end if;
   if (payload->>'frequencyDays')::numeric not between 1 and 3650 then raise exception 'invalid_task_settings'; end if;
  end if;
  selected=payload->'roomIds';
  if jsonb_typeof(selected) is distinct from 'array' then raise exception 'invalid_rooms'; end if;
  if jsonb_array_length(selected)=0 or (select count(distinct r) from jsonb_array_elements(selected) r)<>jsonb_array_length(selected) or
     exists(select 1 from jsonb_array_elements(selected) r where jsonb_typeof(r)<>'string' or not exists(select 1 from jsonb_array_elements(s->'rooms') room where room->>'id'=r#>>'{}')) then raise exception 'invalid_rooms'; end if;
  if payload ? 'id' then
   tid=payload->>'id';
   if tid is null or not exists(select 1 from jsonb_array_elements(s->'tasks') t where t->>'id'=tid) then raise exception 'task_not_found'; end if;
  else tid=gen_random_uuid()::text; end if;
  select t into existing from jsonb_array_elements(s->'tasks') t where t->>'id'=tid;
  if existing is null or existing->'name'->>(payload->>'language') is distinct from trim(payload->>'name') then
   entry=jsonb_build_object('name',jsonb_build_object(payload->>'language',trim(payload->>'name')),'sourceLanguage',payload->>'language','revision',coalesce((existing->>'revision')::int,0)+1);
  else entry=jsonb_build_object('name',existing->'name','sourceLanguage',coalesce(existing->>'sourceLanguage','fr'),'revision',coalesce((existing->>'revision')::int,1)); end if;
  task=jsonb_build_object('id',tid,'roomIds',selected,'difficulty',(payload->>'difficulty')::int,'minutes',(payload->>'minutes')::int,'factor',(payload->>'factor')::int,'frequencyDays',payload->'frequencyDays') || entry;
  if payload ? 'icon' then task=jsonb_set(task,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif existing is not null and existing ? 'icon' and existing->'securityReview' is distinct from 'true'::jsonb then task=jsonb_set(task,'{icon}',existing->'icon'); end if;
  -- Update definitions only. Historical points, completions, and initial dates stay intact.
  if payload ? 'id' then
   s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when t->>'id'=tid then task else t end) from jsonb_array_elements(s->'tasks') t));
  else s=jsonb_set(s,'{tasks}',(s->'tasks')||jsonb_build_array(task)); end if;
 elsif action='garden' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;
  if not exists(select 1 from jsonb_array_elements(s->'rooms') r where r->>'id'='garden') then
   s=jsonb_set(s,'{rooms}',(s->'rooms')||'[{"id":"garden","name":{"fr":"Jardin","en":"Garden"},"icon":"🌱"}]'::jsonb);
   s=jsonb_set(s,'{tasks}',(s->'tasks')||'[{"id":"garden-task","name":{"fr":"Entretenir le jardin","en":"Tend the garden"},"roomIds":["garden"],"difficulty":2,"minutes":30,"frequencyDays":14,"factor":3}]'::jsonb);
  end if;
 elsif action='member' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;
  if length(trim(payload->>'name')) not between 1 and 60 or payload->>'name' is null or coalesce(payload->>'role','') not in ('adult','child') then raise exception 'invalid_member'; end if;
  mid=gen_random_uuid();
  insert into private.memberships(id,household_id,role) values(mid,m.household_id,payload->>'role');
  s=jsonb_set(s,'{members}',(s->'members')||jsonb_build_array(jsonb_build_object('id',mid,'name',trim(payload->>'name'),'role',payload->>'role','canValidate',false,'canAdmin',false,'accountLinked',false,'avatar',upper(left(trim(payload->>'name'),1)))));
 elsif action='initialize' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;
  rid=payload->>'roomId';
  if not exists(select 1 from jsonb_array_elements(s->'rooms') r where r->>'id'=rid) then raise exception 'invalid_room'; end if;
  for task in select t from jsonb_array_elements(s->'tasks') t where t->'roomIds' ? rid and t->>'frequencyDays' is not null loop
   s=jsonb_set(s,array['initial',task->>'id'||':'||rid],to_jsonb(to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
  end loop;
 elsif action='declare' then
  if coalesce(payload->>'requestId','')='' then raise exception 'invalid_request'; end if;
  select c into existing from jsonb_array_elements(s->'completions') c where c->>'requestId'=payload->>'requestId';
  if existing is not null then return s||jsonb_build_object('households',private.my_households(),'currentMemberId',m.id,'canAdmin',m.role='owner' or m.can_admin,'canConfigureTasks',m.role='owner' or (m.role='adult' and m.can_configure)); end if;
  tid=payload->>'taskId';
  select t into task from jsonb_array_elements(s->'tasks') t where t->>'id'=tid;
  performer=(payload->>'performerId')::uuid;
  if task is null or not exists(select 1 from private.memberships where id=performer and household_id=m.household_id) then raise exception 'invalid_selection'; end if;
  selected=payload->'roomIds';
  if selected is null or jsonb_typeof(selected)<>'array' then raise exception 'invalid_rooms'; end if;
  if jsonb_array_length(selected)=0 or (select count(distinct r) from jsonb_array_elements_text(selected) r)<>jsonb_array_length(selected) or not (task->'roomIds' @> selected) then raise exception 'invalid_rooms'; end if;
  if coalesce(payload->>'minutes','') !~ '^[0-9]+$' then raise exception 'invalid_duration'; end if;
  mins=(payload->>'minutes')::int;
  if mins not between 1 and 1440 then raise exception 'invalid_duration'; end if;
  difficulty=(task->>'difficulty')::int;
  performed=(payload->>'performedAt')::timestamptz;
  if performed is null or not isfinite(performed) or performed>now() then raise exception 'invalid_date'; end if;
  if not coalesce((payload->>'confirmDuplicate')::boolean,false) and exists(select 1 from jsonb_array_elements(s->'completions') c where c->>'taskId'=tid and c->>'status' in ('provisional','validated') and date_trunc('minute',(c->>'performedAt')::timestamptz)=date_trunc('minute',performed) and exists(select 1 from jsonb_array_elements_text(selected) r where c->'roomIds' ? r)) then raise exception 'duplicate'; end if;
  new_status=case when performer=m.id then 'provisional' else 'validated' end;
  entry=jsonb_build_object('id',gen_random_uuid(),'requestId',payload->>'requestId','taskId',tid,'performerId',performer,'authorId',m.id,'roomIds',selected,'performedAt',to_char(performed at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'createdAt',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'minutes',mins,'points',difficulty*mins,'status',new_status);
  s=jsonb_set(s,'{completions}',(s->'completions')||jsonb_build_array(entry));
 elsif action in ('room-icon-save','task-icon-save') then
  if m.role<>'owner' and not m.can_admin then raise exception 'forbidden'; end if;
  if not private.valid_icon_value(payload->'icon') then raise exception 'invalid_icon'; end if;
  if action='room-icon-save' then
   rid=payload->>'id';
   select x into existing from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false);
   if existing is null then raise exception 'invalid_room'; end if;
   existing=jsonb_set(existing,'{icon}',to_jsonb(trim(payload->>'icon')));
   s=jsonb_set(s,'{rooms}',(select jsonb_agg(case when x->>'id'=rid then existing else x end) from jsonb_array_elements(s->'rooms') x));
  else
   tid=payload->>'id';
   select x into task from jsonb_array_elements(s->'tasks') x where x->>'id'=tid and not coalesce(private.archived_flag(x->'archived'),false);
   if task is null then raise exception 'task_not_found'; end if;
   task=jsonb_set(task,'{icon}',to_jsonb(trim(payload->>'icon')));
   s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then task else x end) from jsonb_array_elements(s->'tasks') x));
  end if;
 elsif action='admin-save' then
  -- Household admins are connected adult members; ownership cannot be delegated.
  if m.role<>'owner' and not m.can_admin then raise exception 'forbidden'; end if;
  if payload->>'memberId' is null or jsonb_typeof(payload->'canAdmin') is distinct from 'boolean' then raise exception 'invalid_admin'; end if;
  mid=(payload->>'memberId')::uuid;
  if not exists(select 1 from private.memberships where id=mid and household_id=m.household_id and role='adult' and user_id is not null) then raise exception 'invalid_admin'; end if;
  update private.memberships set can_admin=(payload->>'canAdmin')::boolean where id=mid and household_id=m.household_id;
  s=jsonb_set(s,'{members}',(select jsonb_agg(case when x->>'id'=mid::text then jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb((payload->>'canAdmin')::boolean)),'{accountLinked}',to_jsonb(true)) else x end) from jsonb_array_elements(s->'members') x));
 elsif action='completion-delete' then
  -- Authors may delete their own entries; household admins may delete any entry.
  select c into entry from jsonb_array_elements(s->'completions') c where c->>'id'=payload->>'id';
  if entry is null then raise exception 'invalid_completion'; end if;
  if entry->>'authorId'<>m.id::text and not (m.role='owner' or m.can_admin) then raise exception 'forbidden'; end if;
  s=jsonb_set(s,'{completions}',coalesce((select jsonb_agg(c) from jsonb_array_elements(s->'completions') c where c->>'id'<>entry->>'id'),'[]'));
 elsif action='status' then
  if m.role<>'owner' and not m.can_validate then raise exception 'forbidden'; end if;
  select c into entry from jsonb_array_elements(s->'completions') c where c->>'id'=payload->>'id';
  target_status=payload->>'status';
  if entry is null or coalesce(target_status,'') not in ('validated','rejected','cancelled') then raise exception 'invalid_status'; end if;
  if entry->>'status'='provisional' then
   if entry->>'authorId'=m.id::text or target_status not in ('validated','rejected') then raise exception 'forbidden'; end if;
  elsif entry->>'status'='validated' then
   if target_status<>'cancelled' then raise exception 'forbidden'; end if;
  else raise exception 'invalid_status'; end if;
  if target_status='rejected' then
   -- The refusal reason is optional; when present it is stored for the author.
   if (payload ? 'reason' and jsonb_typeof(payload->'reason') is distinct from 'string')
    or ((payload->>'reason') is not null and length(trim(payload->>'reason'))>280) then raise exception 'invalid_reason'; end if;
   s=jsonb_set(s,'{completions}',(select jsonb_agg(case when c->>'id'=entry->>'id' then c||jsonb_build_object('status',target_status,'rejectedReason',nullif(trim(payload->>'reason'),''),'rejectedAt',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'rejectedById',m.id::text) else c end) from jsonb_array_elements(s->'completions') c));
  else
   s=jsonb_set(s,'{completions}',(select jsonb_agg(case when c->>'id'=entry->>'id' then jsonb_set(c,'{status}',to_jsonb(target_status)) else c end) from jsonb_array_elements(s->'completions') c));
  end if;
 elsif action='reject-seen' then
  -- The author acknowledges refused declarations; the member timestamp hides
  -- the in-app refusal notices until a newer refusal arrives.
  s=jsonb_set(s,'{members}',(select jsonb_agg(case when x->>'id'=m.id::text then jsonb_set(x,'{rejectedSeenAt}',to_jsonb(to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))) else x end) from jsonb_array_elements(s->'members') x));
 else raise exception 'unknown_action'; end if;
 update private.households set state=s where id=m.household_id;
 return s||jsonb_build_object('households',private.my_households(),'currentMemberId',m.id,'canAdmin',m.role='owner' or m.can_admin,'canConfigureTasks',m.role='owner' or (m.role='adult' and m.can_configure));
end $$;
-- Explicit household switch: membership is checked, then the selection persists.
create function private.switch_household(hid uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if not exists(select 1 from private.memberships where user_id=auth.uid() and memberships.household_id=hid) then
  raise exception 'not_member';
 end if;
 insert into private.user_settings(user_id,active_household_id) values(auth.uid(),hid)
  on conflict(user_id) do update set active_household_id=excluded.active_household_id;
 return private.snapshot();
end $$;
revoke all on function private.switch_household(uuid) from public,anon;
grant execute on function private.switch_household(uuid) to authenticated;
revoke all on function private.archived_flag(jsonb),private.valid_icon_value(jsonb) from public,anon,authenticated;
revoke all on function private.snapshot() from public;
revoke all on function private.action(text,jsonb) from public;
grant usage on schema private to authenticated;
grant execute on function private.snapshot() to authenticated;
grant execute on function private.action(text,jsonb) to authenticated;
create function public.household_snapshot() returns jsonb language sql security invoker set search_path='' as $$ select private.snapshot() $$;
create function public.household_action(action text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.action(action,payload) $$;
create function public.household_switch(hid uuid) returns jsonb language sql security invoker set search_path='' as $$ select private.switch_household(hid) $$;
revoke all on function public.household_snapshot() from public,anon;
revoke all on function public.household_action(text,jsonb) from public,anon;
revoke all on function public.household_switch(hid uuid) from public,anon;
grant execute on function public.household_snapshot() to authenticated;
grant execute on function public.household_action(text,jsonb) to authenticated;
grant execute on function public.household_switch(hid uuid) to authenticated;
