-- Atomic icon editing for household tasks/rooms and shared task templates.
-- The replacements deliberately target the previous function bodies: replaying
-- this migration, or applying it to the updated snapshots, is a no-op.

alter table private.memberships add column if not exists can_manage boolean not null default false;

do $migration$
declare definition text; fn record;
begin
 for fn in
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
   and p.proname in ('action','action_v1','action_rooms_base')
 loop
  definition=pg_get_functiondef(fn.oid);
  -- Updated snapshots already contain the complete icon implementation.
  if position('payload ? ''icon''' in definition)=0 then
   -- Legacy task-save implementations, including action_v1.
   definition=replace(definition,
    $old$elsif action='task-save' then
$old$,
    $new$elsif action='task-save' then
  if payload ? 'icon' then
   if not (m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false)) then raise exception 'forbidden'; end if;
   if jsonb_typeof(payload->'icon') is distinct from 'string' or length(trim(payload->>'icon')) not between 1 and 16 then raise exception 'invalid_icon'; end if;
  end if;
$new$);
   definition=replace(definition,
    $old$  -- Update definitions only. Historical points, completions, and initial dates stay intact.$old$,
    $new$  if payload ? 'icon' then task=jsonb_set(task,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif existing is not null and existing ? 'icon' then task=jsonb_set(task,'{icon}',existing->'icon'); end if;
  -- Update definitions only. Historical points, completions, and initial dates stay intact.$new$);

   -- Current task/room implementation.
   definition=replace(definition,
    $old$ if action='room-save' then
  select value into r from jsonb_array_elements(private.room_types()) x where x->>'type'=payload->>'type';$old$,
    $new$ if action='room-save' then
  if payload ? 'icon' then
   if not (m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false)) then raise exception 'forbidden'; end if;
   if jsonb_typeof(payload->'icon') is distinct from 'string' or length(trim(payload->>'icon')) not between 1 and 16 then raise exception 'invalid_icon'; end if;
  end if;
  select value into r from jsonb_array_elements(private.room_types()) x where x->>'type'=payload->>'type';$new$);
   definition=replace(definition,
    $old$  r=r||jsonb_build_object('id',rid,'customName',trim(payload->>'customName'));
  if length(trim(payload->>'customName'))>0 then r=jsonb_set(r,'{name}',jsonb_build_object('fr',trim(payload->>'customName'),'en',trim(payload->>'customName'))); end if;$old$,
    $new$  r=r||jsonb_build_object('id',rid,'customName',trim(payload->>'customName'));
  if payload ? 'icon' then r=jsonb_set(r,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif old is not null and old ? 'icon' then r=jsonb_set(r,'{icon}',old->'icon'); end if;
  if length(trim(payload->>'customName'))>0 then r=jsonb_set(r,'{name}',jsonb_build_object('fr',trim(payload->>'customName'),'en',trim(payload->>'customName'))); end if;$new$);
   definition=replace(definition,
    $old$elsif action in ('task-save','task-import') then
  if action='task-import' then$old$,
    $new$elsif action in ('task-save','task-import') then
  if payload ? 'icon' then
   if not (m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false)) then raise exception 'forbidden'; end if;
   if jsonb_typeof(payload->'icon') is distinct from 'string' or length(trim(payload->>'icon')) not between 1 and 16 then raise exception 'invalid_icon'; end if;
  end if;
  if action='task-import' then$new$);
   definition=replace(definition,
    $old$  if old ? 'originTemplateId' then t=t||jsonb_build_object('originTemplateId',old->>'originTemplateId','suggestedPresets',old->'suggestedPresets'); end if;
  if action='task-import' then t=t||jsonb_build_object('originTemplateId',template->>'id','suggestedPresets',template->'presets'); end if;
  if old is null then s=jsonb_set(s,'{tasks}',s->'tasks'||jsonb_build_array(t));$old$,
    $new$  if old ? 'originTemplateId' then t=t||jsonb_build_object('originTemplateId',old->>'originTemplateId','suggestedPresets',old->'suggestedPresets'); end if;
  if action='task-import' then t=t||jsonb_build_object('originTemplateId',template->>'id','suggestedPresets',template->'presets'); end if;
  if payload ? 'icon' then t=jsonb_set(t,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif old is not null and old ? 'icon' then t=jsonb_set(t,'{icon}',old->'icon');
  elsif action='task-import' and coalesce(template ? 'icon',false) then t=jsonb_set(t,'{icon}',template->'icon'); end if;
  if old is null then s=jsonb_set(s,'{tasks}',s->'tasks'||jsonb_build_array(t));$new$);
   definition=replace(definition,
    $old$   t=cfg||jsonb_build_object('id',template->>'id','name',template->'name','configs',configs,'roomIds',(select jsonb_agg(key order by key) from jsonb_each(configs)),
    'originTemplateId',template->>'id','suggestedPresets',template->'presets','sourceLanguage','fr','revision',1);
   s=jsonb_set(s,'{tasks}',(s->'tasks')||jsonb_build_array(t));$old$,
    $new$   t=cfg||jsonb_build_object('id',template->>'id','name',template->'name','configs',configs,'roomIds',(select jsonb_agg(key order by key) from jsonb_each(configs)),
    'originTemplateId',template->>'id','suggestedPresets',template->'presets','sourceLanguage','fr','revision',1);
   if template ? 'icon' then t=jsonb_set(t,'{icon}',template->'icon'); end if;
   s=jsonb_set(s,'{tasks}',(s->'tasks')||jsonb_build_array(t));$new$);
   execute definition;
  end if;
 end loop;

 for fn in
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
   and p.proname in ('catalog_action','catalog_action_rooms_base')
 loop
  definition=pg_get_functiondef(fn.oid);
  if position('payload ? ''icon''' in definition)=0 then
   definition=replace(definition,
    $old$  if jsonb_typeof(payload->'name') is distinct from 'object' or jsonb_typeof(payload->'presets') is distinct from 'object' or
   jsonb_typeof(payload->'published') is distinct from 'boolean' or jsonb_typeof(payload->'isDefault') is distinct from 'boolean' then raise exception 'invalid_template'; end if;
  foreach lang in array array['fr','en'] loop$old$,
    $new$  if jsonb_typeof(payload->'name') is distinct from 'object' or jsonb_typeof(payload->'presets') is distinct from 'object' or
   jsonb_typeof(payload->'published') is distinct from 'boolean' or jsonb_typeof(payload->'isDefault') is distinct from 'boolean' then raise exception 'invalid_template'; end if;
  if payload ? 'icon' and (jsonb_typeof(payload->'icon') is distinct from 'string' or length(trim(payload->>'icon')) not between 1 and 16) then raise exception 'invalid_template'; end if;
  foreach lang in array array['fr','en'] loop$new$);
   definition=replace(definition,
    $old$  def=jsonb_build_object('id',tid,'name',jsonb_build_object('fr',trim(payload->'name'->>'fr'),'en',trim(payload->'name'->>'en')),
   'presets',payload->'presets','published',payload->'published','isDefault',payload->'isDefault','archived',false,'revision',coalesce((existing->>'revision')::int,0)+1);
  insert into private.task_templates(id,definition) values(tid,def) on conflict(id) do update set definition=excluded.definition,updated_at=now();$old$,
    $new$  def=jsonb_build_object('id',tid,'name',jsonb_build_object('fr',trim(payload->'name'->>'fr'),'en',trim(payload->'name'->>'en')),
   'presets',payload->'presets','published',payload->'published','isDefault',payload->'isDefault','archived',false,'revision',coalesce((existing->>'revision')::int,0)+1);
  if payload ? 'icon' then def=jsonb_set(def,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif existing is not null and existing ? 'icon' then def=jsonb_set(def,'{icon}',existing->'icon'); end if;
  insert into private.task_templates(id,definition) values(tid,def) on conflict(id) do update set definition=excluded.definition,updated_at=now();$new$);
   execute definition;
  end if;
 end loop;
end
$migration$;
