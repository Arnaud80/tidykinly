-- Household administrators and completion deletion.
-- The installed action chain keeps its wrappers: new actions fall through to
-- action_v1, while snapshots derive account/admin metadata from memberships.

alter table private.memberships add column if not exists can_admin boolean not null default false;

do $migration$
declare definition text;
begin
 if to_regprocedure('private.snapshot_v1()') is not null then
  definition=pg_get_functiondef('private.snapshot_v1()'::regprocedure);
  if position('canAdmin' in definition)=0 then
   definition=replace(definition,
    $old$ return s || jsonb_build_object($old$,
    $new$ s=jsonb_set(s,'{members}',coalesce((select jsonb_agg(case when mm.id is not null then jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb(mm.role='owner' or mm.can_admin)),'{accountLinked}',to_jsonb(mm.user_id is not null)) else x end) from jsonb_array_elements(s->'members') x left join private.memberships mm on mm.id=(x->>'id')::uuid and mm.household_id=m.household_id),'[]'));
 return s || jsonb_build_object($new$);
   definition=replace(definition,
    $old$'currentMemberId',m.id,'canConfigureTasks'$old$,
    $new$'currentMemberId',m.id,'canAdmin',m.role='owner' or m.can_admin,'canConfigureTasks'$new$);
   execute definition;
  end if;
 end if;
 if to_regprocedure('private.action_v1(text,jsonb)') is not null then
  definition=pg_get_functiondef('private.action_v1(text,jsonb)'::regprocedure);
  if position('completion-delete' in definition)=0 then
   definition=replace(definition,
    $old$ elsif action='status' then$old$,
    $new$ elsif action in ('room-icon-save','task-icon-save') then
  if m.role<>'owner' and not m.can_admin then raise exception 'forbidden'; end if;
  if jsonb_typeof(payload->'icon') is distinct from 'string' or length(trim(payload->>'icon')) not between 1 and 16 then raise exception 'invalid_icon'; end if;
  if action='room-icon-save' then
   rid=payload->>'id';
   select x into existing from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce((x->>'archived')::boolean,false);
   if existing is null then raise exception 'invalid_room'; end if;
   existing=jsonb_set(existing,'{icon}',to_jsonb(trim(payload->>'icon')));
   s=jsonb_set(s,'{rooms}',(select jsonb_agg(case when x->>'id'=rid then existing else x end) from jsonb_array_elements(s->'rooms') x));
  else
   tid=payload->>'id';
   select x into task from jsonb_array_elements(s->'tasks') x where x->>'id'=tid and not coalesce((x->>'archived')::boolean,false);
   if task is null then raise exception 'task_not_found'; end if;
   task=jsonb_set(task,'{icon}',to_jsonb(trim(payload->>'icon')));
   s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then task else x end) from jsonb_array_elements(s->'tasks') x));
  end if;
 elsif action='admin-save' then
  if m.role<>'owner' and not m.can_admin then raise exception 'forbidden'; end if;
  if payload->>'memberId' is null or jsonb_typeof(payload->'canAdmin') is distinct from 'boolean' then raise exception 'invalid_admin'; end if;
  mid=(payload->>'memberId')::uuid;
  if not exists(select 1 from private.memberships where id=mid and household_id=m.household_id and role='adult' and user_id is not null) then raise exception 'invalid_admin'; end if;
  update private.memberships set can_admin=(payload->>'canAdmin')::boolean where id=mid and household_id=m.household_id;
  s=jsonb_set(s,'{members}',(select jsonb_agg(case when x->>'id'=mid::text then jsonb_set(jsonb_set(x,'{canAdmin}',to_jsonb((payload->>'canAdmin')::boolean)),'{accountLinked}',to_jsonb(true)) else x end) from jsonb_array_elements(s->'members') x));
 elsif action='completion-delete' then
  select c into entry from jsonb_array_elements(s->'completions') c where c->>'id'=payload->>'id';
  if entry is null then raise exception 'invalid_completion'; end if;
  if entry->>'authorId'<>m.id::text and not (m.role='owner' or m.can_admin) then raise exception 'forbidden'; end if;
  s=jsonb_set(s,'{completions}',coalesce((select jsonb_agg(c) from jsonb_array_elements(s->'completions') c where c->>'id'<>entry->>'id'),'[]'));
 elsif action='status' then$new$);
   execute definition;
  end if;
 end if;
end
$migration$;
