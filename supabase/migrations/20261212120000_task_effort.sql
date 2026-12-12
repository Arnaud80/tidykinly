-- Keep the existing wire key. Only live definitions change, never completion snapshots.
create or replace function private.effort_levels(c jsonb) returns jsonb
language sql immutable strict set search_path='' as $$
 select case when c ? 'difficulty' then
   jsonb_set(c,'{difficulty}',to_jsonb(((c->>'difficulty')::int+1)/2))
 else c end
$$;
revoke all on function private.effort_levels(jsonb) from public,anon,authenticated;

-- Local bootstrap replays schema files. Convert data only on first installation.
do $$
declare
 definition text;
 original text := $expr$(cfg->>'minutes')::int*(cfg->>'difficulty')::int$expr$;
begin
 if to_regprocedure('private.effort_points(jsonb)') is null then
  update private.task_templates set definition=jsonb_set(task_templates.definition,'{presets}',
   (select coalesce(jsonb_object_agg(key,private.effort_levels(value)),'{}') from jsonb_each(task_templates.definition->'presets')));
  update private.households set state=jsonb_set(state,'{tasks}',(
   select coalesce(jsonb_agg(private.effort_levels(t) ||
    case when t ? 'configs' then jsonb_build_object('configs',(
     select coalesce(jsonb_object_agg(key,private.effort_levels(value)),'{}') from jsonb_each(t->'configs')))
    else '{}'::jsonb end order by ordinal),'[]')
   from jsonb_array_elements(state->'tasks') with ordinality as tasks(t,ordinal)))
   where state ? 'tasks';
 end if;
 -- Preserve all installed authorization and room-limit changes.
 definition=pg_get_functiondef('private.action_rooms_base(text,jsonb)'::regprocedure);
 if position(original in definition)>0 then
  definition=replace(definition,original,'private.effort_points(cfg)');
  definition=replace(definition,'earned int;','earned numeric;');
  definition=replace(definition,'''points'',earned,','''points'',round(earned),');
  if position('earned numeric;' in definition)=0 or position('round(earned)' in definition)=0 then
   raise exception 'Unexpected task score accumulator';
  end if;
  execute definition;
 elsif position('private.effort_points(cfg)' in definition)=0 then
  raise exception 'Unexpected task scoring function';
 end if;
end $$;

create or replace function private.effort_points(cfg jsonb) returns numeric
language sql immutable strict set search_path='' as $$
 select (cfg->>'minutes')::int * case (cfg->>'difficulty')::int when 1 then 0.8 when 2 then 1 when 3 then 1.5 end
$$;
revoke all on function private.effort_points(jsonb) from public,anon,authenticated;
create or replace function private.valid_task_config(c jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare k text; n numeric;
begin
 if jsonb_typeof(c) is distinct from 'object' then return false; end if;
 foreach k in array array['minutes','difficulty','factor'] loop
  if jsonb_typeof(c->k) is distinct from 'number' or (c->>k) !~ '^[0-9]+$' then return false; end if;
  n=(c->>k)::numeric;
  if n<1 or n>(case when k='minutes' then 1440 when k='difficulty' then 3 else 5 end) then return false; end if;
 end loop;
 if not c ? 'frequencyDays' then return false; end if;
 if c->'frequencyDays'<>'null'::jsonb then
  if jsonb_typeof(c->'frequencyDays') is distinct from 'number' or (c->>'frequencyDays') !~ '^[0-9]+$' then return false; end if;
  if (c->>'frequencyDays')::numeric not between 1 and 3650 then return false; end if;
 end if;
 return true;
end $$;
