-- Declaration comfort iteration. Four server changes:
-- 1. Automatic baseline: creating or first assigning a recurring task to a room
--    records it as last done at that moment, so rooms no longer stay
--    "À renseigner" because of a missing date. Existing households are
--    backfilled with the migration timestamp for pairs without any date.
-- 2. Frequency becomes selectable (several times per day, daily, weekly,
--    monthly, yearly): frequencyDays stays the wire key but accepts fractional
--    day values (e.g. 1/3 for three times a day).
-- 3. The cleanliness impact scale starts at 0 (no impact).
-- 4. Any member may declare an unlisted ("ad hoc") task; the owner saves it
--    into the household catalog through the ordinary task editor, which clears
--    the ad hoc flag.

create or replace function private.valid_task_config(c jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare k text; n numeric;
begin
 if jsonb_typeof(c) is distinct from 'object' then return false; end if;
 foreach k in array array['minutes','difficulty','factor'] loop
  if jsonb_typeof(c->k) is distinct from 'number' or (c->>k) !~ '^[0-9]+$' then return false; end if;
  n=(c->>k)::numeric;
  if n<0 or n>(case when k='minutes' then 1440 when k='difficulty' then 3 when k='factor' then 5 end) then return false; end if;
 end loop;
 if (c->>'minutes')::numeric<1 or (c->>'difficulty')::numeric<1 then return false; end if;
 if not c ? 'frequencyDays' then return false; end if;
 if c->'frequencyDays'<>'null'::jsonb then
  if jsonb_typeof(c->'frequencyDays') is distinct from 'number' then return false; end if;
  n=(c->>'frequencyDays')::numeric;
  if n<=0 or n>3650 then return false; end if;
 end if;
 return true;
end $$;

create or replace function private.action_rooms_base(action text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m private.memberships; s jsonb; r jsonb; t jsonb; old jsonb; template jsonb; cfg jsonb; configs jsonb; entry jsonb; details jsonb;
 rid text; tid text; lang text; hid uuid; selected jsonb; performed timestamptz; performer uuid; mins int; earned numeric; can_configure boolean; editing boolean; adhoc jsonb; name_key text;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if action='create' then
  s=private.action_v1(action,payload); hid=(s->>'householdId')::uuid;
  selected='[]';
  for r in select value from jsonb_array_elements(private.room_types()) x where x->>'type' in ('bedroom','kitchen','bathroom','toilet') loop
   selected=selected||jsonb_build_array(r||jsonb_build_object('id',r->>'type'));
  end loop;
  s=s||jsonb_build_object('rooms',selected,'tasks','[]'::jsonb,'taskRoomVersion',2);
  for template in select definition from private.task_templates where (definition->>'published')::boolean and (definition->>'isDefault')::boolean and not (definition->>'archived')::boolean order by id loop
   configs='{}';
   for r in select value from jsonb_array_elements(selected) loop
    if template->'presets' ? (r->>'type') then configs=configs||jsonb_build_object(r->>'id',template->'presets'->(r->>'type')); end if;
   end loop;
   if configs='{}' then continue; end if;
   select value into cfg from jsonb_each(configs) limit 1;
   t=cfg||jsonb_build_object('id',template->>'id','name',template->'name','configs',configs,'roomIds',(select jsonb_agg(key order by key) from jsonb_each(configs)),
    'originTemplateId',template->>'id','suggestedPresets',template->'presets','sourceLanguage','fr','revision',1);
   s=jsonb_set(s,'{tasks}',(s->'tasks')||jsonb_build_array(t));
  end loop;
  -- Starting baseline: every default recurring task counts as done today, so
  -- no room opens as "À renseigner" for lack of a date.
  for t in select value from jsonb_array_elements(s->'tasks') loop
   for rid in select jsonb_object_keys(t->'configs') loop
    if t->'configs'->rid->>'frequencyDays' is not null then
     s=jsonb_set(s,array['initial',t->>'id'||':'||rid],to_jsonb(to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
    end if;
   end loop;
  end loop;
  update private.households set state=s where id=hid;
  return private.snapshot();
 end if;
 select * into m from private.active_membership();
 if m.id is null then raise exception 'not_member'; end if;
 select state into s from private.households where id=m.household_id for update;
 s=private.upgrade_task_rooms(s);
 -- Keep expiry semantics identical for declarations, edits and status changes.
 s=jsonb_set(s,'{completions}',coalesce((select jsonb_agg(case when c->>'status'='provisional' and (c->>'createdAt')::timestamptz+interval '72 hours'<=now() then jsonb_set(c,'{status}','"validated"') else c end) from jsonb_array_elements(s->'completions') c),'[]'));
 can_configure=m.role='owner' or (m.role='adult' and m.can_configure);
 if action in ('room-save','room-archive','task-save','task-import','task-archive','room-assign') and not can_configure then raise exception 'forbidden'; end if;
 if action='room-save' then
  select value into r from jsonb_array_elements(private.room_types()) x where x->>'type'=payload->>'type';
  if r is null or jsonb_typeof(payload->'customName') is distinct from 'string' or length(trim(payload->>'customName'))>80 or
   (payload->>'type'='custom' and length(trim(payload->>'customName'))=0) then raise exception 'invalid_room'; end if;
  rid=coalesce(nullif(payload->>'id',''),gen_random_uuid()::text);
  select value into old from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false);
  if payload ? 'id' and old is null then raise exception 'invalid_room'; end if;
  if old is null and (select count(*) from jsonb_array_elements(s->'rooms') x where not coalesce((x->>'archived')::boolean,false))>=20 then raise exception 'room_limit'; end if;
  r=r||jsonb_build_object('id',rid,'customName',trim(payload->>'customName'));
  if length(trim(payload->>'customName'))>0 then r=jsonb_set(r,'{name}',jsonb_build_object('fr',trim(payload->>'customName'),'en',trim(payload->>'customName'))); end if;
  if old is null then s=jsonb_set(s,'{rooms}',s->'rooms'||jsonb_build_array(r));
  else s=jsonb_set(s,'{rooms}',(select jsonb_agg(case when x->>'id'=rid then r else x end) from jsonb_array_elements(s->'rooms') x)); end if;
 elsif action='room-archive' then
  rid=payload->>'id';
  if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false)) then raise exception 'invalid_room'; end if;
  if (select count(*) from jsonb_array_elements(s->'rooms') x where not coalesce((x->>'archived')::boolean,false))<=1 then raise exception 'last_room'; end if;
  s=jsonb_set(s,'{rooms}',(select jsonb_agg(case when x->>'id'=rid then x||'{"archived":true}' else x end) from jsonb_array_elements(s->'rooms') x));
 elsif action='room-assign' then
  rid=payload->>'roomId';
  select value into r from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false);
  if r is null or jsonb_typeof(payload->'taskIds') is distinct from 'array' then raise exception 'invalid_selection'; end if;
  for tid in select jsonb_array_elements_text(payload->'taskIds') loop
   select value into t from jsonb_array_elements(s->'tasks') x where x->>'id'=tid and not coalesce((x->>'archived')::boolean,false);
   cfg=t->'suggestedPresets'->(r->>'type');
   if t is null or not private.valid_task_config(cfg) then raise exception 'invalid_selection'; end if;
   -- Never silently replace an existing customized association.
   if t->'configs' ? rid then continue; end if;
   t=t||jsonb_build_object('configs',t->'configs'||jsonb_build_object(rid,cfg),'roomIds',t->'roomIds'||jsonb_build_array(rid));
   s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then t else x end) from jsonb_array_elements(s->'tasks') x));
   -- First assignment counts as done now when the preset recurs.
   if cfg->>'frequencyDays' is not null then
    s=jsonb_set(s,array['initial',tid||':'||rid],to_jsonb(to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
   end if;
  end loop;
 elsif action in ('task-save','task-import') then
  if action='task-import' then
   select definition into template from private.task_templates where id=payload->>'templateId' and (definition->>'published')::boolean and not (definition->>'archived')::boolean;
   if template is null then raise exception 'template_not_found'; end if;
   if exists(select 1 from jsonb_array_elements(s->'tasks') x where x->>'originTemplateId'=template->>'id' and not coalesce((x->>'archived')::boolean,false)) then raise exception 'already_imported'; end if;
  end if;
  lang=payload->>'language'; configs=payload->'configs';
  if coalesce(lang,'') not in ('fr','en') or jsonb_typeof(payload->'name') is distinct from 'string' or length(trim(payload->>'name')) not between 1 and 120 then raise exception 'invalid_task_name'; end if;
  if jsonb_typeof(configs) is distinct from 'object' then raise exception 'invalid_task_settings'; end if;
  selected='[]';
  for rid,cfg in select * from jsonb_each(configs) order by key loop
   if not private.valid_task_config(cfg) then raise exception 'invalid_task_settings'; end if;
   if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false)) then raise exception 'invalid_rooms'; end if;
   selected=selected||jsonb_build_array(rid);
  end loop;
  tid=coalesce(nullif(payload->>'id',''),gen_random_uuid()::text);
  select value into old from jsonb_array_elements(s->'tasks') x where x->>'id'=tid and not coalesce((x->>'archived')::boolean,false);
  if payload ? 'id' and (old is null or action='task-import') then raise exception 'task_not_found'; end if;
  if old is null or old->'name'->>lang is distinct from trim(payload->>'name') then
   entry=jsonb_build_object('name',case when action='task-import' and template->'name'->>lang=trim(payload->>'name') then template->'name' else jsonb_build_object(lang,trim(payload->>'name')) end,
    'sourceLanguage',lang,'revision',coalesce((old->>'revision')::int,0)+1);
  else entry=jsonb_build_object('name',old->'name','sourceLanguage',old->>'sourceLanguage','revision',old->'revision'); end if;
  select value into cfg from jsonb_each(configs) order by key limit 1;
  cfg=coalesce(cfg,'{"minutes":15,"difficulty":2,"factor":3,"frequencyDays":7}');
  -- Saving through the editor lists the task in the household catalog: a
  -- previously unlisted (ad hoc) task becomes a regular one.
  t=(cfg||entry||jsonb_build_object('id',tid,'configs',configs,'roomIds',selected,'needsReview',false))-'adhoc';
  if old ? 'originTemplateId' then t=t||jsonb_build_object('originTemplateId',old->>'originTemplateId','suggestedPresets',old->'suggestedPresets'); end if;
  if action='task-import' then t=t||jsonb_build_object('originTemplateId',template->>'id','suggestedPresets',template->'presets'); end if;
  if old is null then s=jsonb_set(s,'{tasks}',s->'tasks'||jsonb_build_array(t));
  else s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then t else x end) from jsonb_array_elements(s->'tasks') x)); end if;
  -- New recurring assignments (fresh task, imported copy, or rooms added to an
  -- existing task) count as done now so the room score never waits for a date.
  for rid in select jsonb_object_keys(configs) loop
   if configs->rid->>'frequencyDays' is not null
    and coalesce(s->'initial'->>(tid||':'||rid),'')=''
    and not exists(select 1 from jsonb_array_elements(s->'completions') c where c->>'taskId'=tid and c->>'status' in ('provisional','validated') and c->'roomIds' ? rid) then
    s=jsonb_set(s,array['initial',tid||':'||rid],to_jsonb(to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
   end if;
  end loop;
 elsif action='task-archive' then
  tid=payload->>'id';
  if not exists(select 1 from jsonb_array_elements(s->'tasks') x where x->>'id'=tid) then raise exception 'task_not_found'; end if;
  s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then x||'{"archived":true}' else x end) from jsonb_array_elements(s->'tasks') x));
 elsif action in ('declare','completion-edit') then
  editing=action='completion-edit';
  if editing then
   select value into old from jsonb_array_elements(s->'completions') x where x->>'id'=payload->>'id';
   if old is null or old->>'status'<>'provisional' then raise exception 'forbidden'; end if;
   -- The author may correct a provisional declaration; the owner and members
   -- allowed to validate may also correct someone else's pending declaration.
   if old->>'authorId'<>m.id::text and not (m.role='owner' or m.can_validate) then raise exception 'forbidden'; end if;
  else
   if coalesce(payload->>'requestId','')='' then raise exception 'invalid_request'; end if;
   if exists(select 1 from jsonb_array_elements(s->'completions') x where x->>'requestId'=payload->>'requestId') then
    update private.households set state=s where id=m.household_id; return private.snapshot();
   end if;
  end if;
  -- An unlisted task may be declared directly: it is created as one-off for
  -- the selected rooms and stays out of the catalog until saved by the owner.
  if not editing and payload ? 'adhocTask' then
   adhoc=payload->'adhocTask';
   if jsonb_typeof(adhoc) is distinct from 'object' or jsonb_typeof(adhoc->'name') is distinct from 'string'
    or length(trim(adhoc->>'name')) not between 1 and 120 then raise exception 'invalid_task_name'; end if;
   lang=coalesce(payload->>'language','fr');
   if lang not in ('fr','en') then raise exception 'invalid_task_name'; end if;
   if adhoc ? 'minutes' and (adhoc->>'minutes') !~ '^[0-9]+$' then raise exception 'invalid_duration'; end if;
   selected=payload->'roomIds';
   if jsonb_typeof(selected) is distinct from 'array' or jsonb_array_length(selected)=0
    or (select count(distinct x) from jsonb_array_elements(selected) x)<>jsonb_array_length(selected) then raise exception 'invalid_rooms'; end if;
   configs='{}';
   for rid in select jsonb_array_elements_text(selected) loop
    if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false)) then raise exception 'invalid_rooms'; end if;
    configs=configs||jsonb_build_object(rid,jsonb_build_object('minutes',coalesce((adhoc->>'minutes')::int,15),'difficulty',2,'factor',3,'frequencyDays','null'::jsonb));
   end loop;
   tid=gen_random_uuid()::text;
   t=jsonb_build_object('id',tid,'name',jsonb_build_object(lang,trim(adhoc->>'name')),'sourceLanguage',lang,'revision',1,
    'configs',configs,'roomIds',selected,'difficulty',2,'minutes',coalesce((adhoc->>'minutes')::int,15),'factor',3,'frequencyDays','null'::jsonb,'adhoc',to_jsonb(true),'needsReview',false);
   s=jsonb_set(s,'{tasks}',s->'tasks'||jsonb_build_array(t));
   payload=payload||jsonb_build_object('taskId',tid);
  end if;
  select value into t from jsonb_array_elements(s->'tasks') x where x->>'id'=payload->>'taskId' and not coalesce((x->>'archived')::boolean,false);
  performer=(payload->>'performerId')::uuid;
  if t is null or not exists(select 1 from private.memberships where household_id=m.household_id and id=performer) then raise exception 'invalid_selection'; end if;
  selected=payload->'roomIds';
  if jsonb_typeof(selected) is distinct from 'array' then raise exception 'invalid_rooms'; end if;
  if jsonb_array_length(selected)=0 or (select count(distinct x) from jsonb_array_elements(selected) x)<>jsonb_array_length(selected) then raise exception 'invalid_rooms'; end if;
  if payload ? 'roomMinutes' and jsonb_typeof(payload->'roomMinutes') is distinct from 'object' then raise exception 'invalid_duration'; end if;
  if payload ? 'roomMinutes' and exists(select 1 from jsonb_object_keys(payload->'roomMinutes') k where not exists(select 1 from jsonb_array_elements_text(selected) x where x=k)) then raise exception 'invalid_rooms'; end if;
  mins=0; earned=0; details='[]';
  for rid in select jsonb_array_elements_text(selected) loop
   cfg=t->'configs'->rid;
   if not private.valid_task_config(cfg) or not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false)) then raise exception 'invalid_rooms'; end if;
   -- The declaring member may correct the time spent per room; validating
   -- members may also do so when correcting someone else's declaration.
   if payload->'roomMinutes' ? rid then
    if coalesce(payload->'roomMinutes'->>rid,'') !~ '^[0-9]+$' or (payload->'roomMinutes'->>rid)::numeric not between 1 and 1440 then raise exception 'invalid_duration'; end if;
    cfg=jsonb_set(cfg,'{minutes}',to_jsonb((payload->'roomMinutes'->>rid)::int));
   end if;
   mins=mins+(cfg->>'minutes')::int; earned=earned+private.effort_points(cfg);
   details=details||jsonb_build_array(cfg||jsonb_build_object('roomId',rid,'points',private.effort_points(cfg)));
  end loop;
  performed=(payload->>'performedAt')::timestamptz;
  if performed is null or not isfinite(performed) or performed>now() then raise exception 'invalid_date'; end if;
  if not coalesce((payload->>'confirmDuplicate')::boolean,false) and exists(select 1 from jsonb_array_elements(s->'completions') c
   where c->>'taskId'=t->>'id' and c->>'status' in ('provisional','validated') and (not editing or c->>'id'<>old->>'id') and
   date_trunc('minute',(c->>'performedAt')::timestamptz)=date_trunc('minute',performed) and exists(select 1 from jsonb_array_elements_text(selected) x where c->'roomIds' ? x)) then raise exception 'duplicate'; end if;
  entry=jsonb_build_object('id',case when editing then old->>'id' else gen_random_uuid()::text end,
   'requestId',case when editing then old->>'requestId' else payload->>'requestId' end,'taskId',t->>'id','performerId',performer,'authorId',case when editing then old->>'authorId' else m.id::text end,
   'correctedById',case when editing and old->>'authorId'<>m.id::text then m.id::text else null end,'roomIds',selected,
   'performedAt',to_char(performed at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
   'createdAt',case when editing then old->>'createdAt' else to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end,
   'minutes',mins,'points',round(earned),'roomDetails',details,
   'status',case when editing then old->>'status' else (case when performer=m.id then 'provisional' else 'validated' end) end);
  if editing then s=jsonb_set(s,'{completions}',(select jsonb_agg(case when x->>'id'=old->>'id' then entry else x end) from jsonb_array_elements(s->'completions') x));
  else s=jsonb_set(s,'{completions}',s->'completions'||jsonb_build_array(entry)); end if;
 elsif action='initialize' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;
  rid=payload->>'roomId';
  if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false)) then raise exception 'invalid_room'; end if;
  for t in select value from jsonb_array_elements(s->'tasks') x where not coalesce((x->>'archived')::boolean,false) loop
   if t->'configs'->rid->>'frequencyDays' is not null then s=jsonb_set(s,array['initial',t->>'id'||':'||rid],to_jsonb(to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))); end if;
  end loop;
 elsif action='garden' then raise exception 'unknown_action';
 else
  update private.households set state=s where id=m.household_id;
  perform private.action_v1(action,payload);
  return private.snapshot();
 end if;
 update private.households set state=s where id=m.household_id;
 return private.snapshot();
end $$;

-- Backfill: recurring task/room pairs without any recorded date count as done
-- at migration time, so existing rooms leave the "À renseigner" state.
do $$
declare h record; t jsonb; rid text; stamp text;
begin
 stamp=to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
 for h in select id,state from private.households for update loop
  for t in select value from jsonb_array_elements(h.state->'tasks') x where not coalesce((x->>'archived')::boolean,false) loop
   if t ? 'configs' then
    for rid in select jsonb_object_keys(t->'configs') loop
     if t->'configs'->rid->>'frequencyDays' is not null
      and coalesce(h.state->'initial'->>(t->>'id'||':'||rid),'')=''
      and not exists(select 1 from jsonb_array_elements(h.state->'completions') c where c->>'taskId'=t->>'id' and c->>'status' in ('provisional','validated') and c->'roomIds' ? rid) then
      update private.households set state=jsonb_set(state,array['initial',t->>'id'||':'||rid],to_jsonb(stamp)) where id=h.id;
     end if;
    end loop;
   end if;
  end loop;
 end loop;
end $$;
