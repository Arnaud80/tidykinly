-- Task configuration security: strict keys, safe archived state and icon validation.
-- Legitimate nested keys are minutes, difficulty, factor, frequencyDays,
-- frequencyMode and frequencyCount. Icons are accepted only through the
-- existing top-level manager-only payload path, never through configs/presets.
-- The migration also repairs existing JSON state and is safe to replay.
-- Apply this file in one transaction, as Supabase migration runners and the
-- local preprod script do. Keep API writes from racing the read/repair/write
-- sequence; these maintenance locks also cover newly created rows.
lock table private.households,private.task_templates,private.room_type_catalog in access exclusive mode;

create or replace function private.archived_flag(value jsonb) returns boolean
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(value)='boolean' then (value #>> '{}')::boolean else false end
$$;

create or replace function private.task_config_fields(c jsonb) returns jsonb
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(c)='object' then coalesce((
  select jsonb_object_agg(key,value) from jsonb_each(c)
  where key in ('minutes','difficulty','factor','frequencyDays','frequencyMode','frequencyCount')
 ),'{}'::jsonb) else '{}'::jsonb end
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

create or replace function private.valid_task_cadence(c jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare mode text; n numeric; expected numeric;
begin
 if jsonb_typeof(c) is distinct from 'object' then return false; end if;
 if not (c ? 'frequencyMode') then
  if not (c ? 'frequencyCount') then return true; end if;
  if jsonb_typeof(c->'frequencyCount') is distinct from 'number' or (c->>'frequencyCount') !~ '^[0-9]+$' then return false; end if;
  n=(c->>'frequencyCount')::numeric;
  return n between 1 and 3650;
 end if;
 if jsonb_typeof(c->'frequencyMode') is distinct from 'string' then return false; end if;
 mode=c->>'frequencyMode';
 if mode not in ('one-off','daily','weekly','monthly','yearly','other') then return false; end if;
 if mode='one-off' then
  return c->'frequencyDays' is not distinct from 'null'::jsonb and not (c ? 'frequencyCount');
 end if;
 if not (c ? 'frequencyCount') or jsonb_typeof(c->'frequencyDays') is distinct from 'number' then return false; end if;
 if jsonb_typeof(c->'frequencyCount') is distinct from 'number' or (c->>'frequencyCount') !~ '^[0-9]+$' then return false; end if;
 n=(c->>'frequencyCount')::numeric;
 if n<1 or n>3650 then return false; end if;
 expected=case mode
  when 'daily' then 1/n
  when 'weekly' then 7/n
  when 'monthly' then 30/n
  when 'yearly' then 365/n
  else n
 end;
 return abs((c->>'frequencyDays')::numeric-expected)<=0.000001;
end $$;

create or replace function private.valid_task_config(c jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare k text; n numeric;
begin
 if jsonb_typeof(c) is distinct from 'object' then return false; end if;
 if exists(select 1 from jsonb_object_keys(c) key_name where key_name not in ('minutes','difficulty','factor','frequencyDays','frequencyMode','frequencyCount')) then return false; end if;
 foreach k in array array['minutes','difficulty','factor'] loop
  if jsonb_typeof(c->k) is distinct from 'number' or (c->>k) !~ '^[0-9]+$' then return false; end if;
  n=(c->>k)::numeric;
  if n<0 or n>(case when k='minutes' then 1440 when k='difficulty' then 3 when k='factor' then 5 end) then return false; end if;
 end loop;
 if (c->>'minutes')::numeric<1 or (c->>'difficulty')::numeric<1 then return false; end if;
 if not (c ? 'frequencyDays') then return false; end if;
 if c->'frequencyDays'<>'null'::jsonb then
  if jsonb_typeof(c->'frequencyDays') is distinct from 'number' then return false; end if;
  n=(c->>'frequencyDays')::numeric;
  if n<=0 or n>3650 then return false; end if;
 end if;
 return private.valid_task_cadence(c);
end $$;

create or replace function private.normalize_task_config(c jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare clean jsonb;
begin
 if jsonb_typeof(c) is distinct from 'object' then return c; end if;
 select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into clean
 from jsonb_each(c)
 where key in ('minutes','difficulty','factor','frequencyDays','frequencyMode','frequencyCount');
 -- Preserve the canonical frequencyDays value but discard inconsistent optional
 -- cadence metadata during repair. New writes are rejected instead.
 if not private.valid_task_cadence(clean) then clean=clean-'frequencyMode'-'frequencyCount'; end if;
 return clean;
end $$;

create or replace function private.read_task_config(c jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare k text; n numeric; clean jsonb;
begin
 -- Reads are deliberately separate from the strict write validator. Only the
 -- six known fields are interpreted; unknown keys are never promoted or cast.
 if jsonb_typeof(c) is distinct from 'object' then return null; end if;
 clean=private.task_config_fields(c);
 foreach k in array array['minutes','difficulty','factor'] loop
  if jsonb_typeof(clean->k)='string' then
   if octet_length(clean->>k)<=32 then
    if clean->>k ~ '^[0-9]+$' then
     clean=jsonb_set(clean,array[k],to_jsonb((clean->>k)::numeric));
    end if;
   end if;
  end if;
  if jsonb_typeof(clean->k) is distinct from 'number' or clean->>k !~ '^[0-9]+$' then return null; end if;
  n=(clean->>k)::numeric;
  if n<0 or n>(case when k='minutes' then 1440 when k='difficulty' then 5 else 5 end) then return null; end if;
 end loop;
 if (clean->>'minutes')::numeric<1 or (clean->>'difficulty')::numeric<1 then return null; end if;
 if not (clean ? 'frequencyDays') then return null; end if;
 if clean->'frequencyDays'<>'null'::jsonb then
  if jsonb_typeof(clean->'frequencyDays')='string' then
   if octet_length(clean->>'frequencyDays')<=64 then
    if clean->>'frequencyDays' ~ '^[0-9]+([.][0-9]+)?$' then
     clean=jsonb_set(clean,'{frequencyDays}',to_jsonb((clean->>'frequencyDays')::numeric));
    end if;
   end if;
  end if;
  if jsonb_typeof(clean->'frequencyDays') is distinct from 'number' then return null; end if;
  n=(clean->>'frequencyDays')::numeric;
  if n<=0 or n>3650 then return null; end if;
 end if;
 -- Optional cadence metadata must not make an otherwise readable legacy
 -- configuration fail. frequencyDays remains the canonical value.
 if not private.valid_task_cadence(clean) then clean=clean-'frequencyMode'-'frequencyCount'; end if;
 -- The effort migration used (difficulty+1)/2 for the retired 1..5 scale.
 -- Apply that same conversion only to this read copy, never to stored history.
 if (clean->>'difficulty')::numeric>3 then
  clean=jsonb_set(clean,'{difficulty}',to_jsonb(((clean->>'difficulty')::int+1)/2));
 end if;
 return clean;
end $$;

create or replace function private.repair_task_security_state(s jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare tasks jsonb='[]'; rooms jsonb='[]'; t jsonb; r jsonb; cfg jsonb; clean jsonb; presets jsonb;
 rid text; changed boolean; security boolean; default_room jsonb;
begin
 if jsonb_typeof(s->'tasks')='array' then
  for t in select value from jsonb_array_elements(s->'tasks') loop
   -- A scalar task has no safe object in which to put a review marker. Keep
   -- it untouched rather than inventing task metadata during a security repair.
   if jsonb_typeof(t) is distinct from 'object' then
    tasks=tasks||jsonb_build_array(t);
    continue;
   end if;
   changed=false;
   security=false;
   -- The current task contract is explicit. In particular, roomId, points and
   -- arbitrary keys promoted by the old cfg|| merge are not task metadata.
   select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into clean
   from jsonb_each(t)
   where key in ('id','name','configs','roomIds','minutes','difficulty','factor',
    'frequencyDays','frequencyMode','frequencyCount','icon','originTemplateId',
    'suggestedPresets','sourceLanguage','revision','archived','needsReview','adhoc','securityReview');
   if clean is distinct from t then
    t=clean;
    changed=true;
    security=true;
   end if;
   if t ? 'securityReview' then
    if jsonb_typeof(t->'securityReview') is distinct from 'boolean' then
     t=jsonb_set(t,'{securityReview}','true'::jsonb);
     changed=true;
     security=true;
    elsif t->'securityReview'='true'::jsonb then
     security=true;
    end if;
   end if;
   -- Repair only values that are invalid on their own. A nested key is not
   -- proof that a valid top-level icon, archive state or import metadata was
   -- injected; ambiguous coexistence is marked for review below instead.
   if t ? 'archived' and jsonb_typeof(t->'archived') is distinct from 'boolean' then
    t=jsonb_set(t,'{archived}','false'::jsonb);
    changed=true;
   end if;
   if t ? 'icon' then
    if private.valid_icon_value(t->'icon') then
     clean=to_jsonb(trim((t->'icon') #>> '{}'));
     if clean is distinct from t->'icon' then
      t=jsonb_set(t,'{icon}',clean);
      changed=true;
     end if;
    else
     t=t-'icon';
     changed=true;
    end if;
   end if;
   if t ? 'originTemplateId' and jsonb_typeof(t->'originTemplateId') is distinct from 'string' then
    t=t-'originTemplateId';
    changed=true;
   end if;
   if t ? 'suggestedPresets' and jsonb_typeof(t->'suggestedPresets') is distinct from 'object' then
    t=t-'suggestedPresets';
    changed=true;
    security=true;
   end if;
   if t ? 'adhoc' and jsonb_typeof(t->'adhoc') is distinct from 'boolean' then
    t=t-'adhoc';
    changed=true;
   end if;
   if t ? 'needsReview' and jsonb_typeof(t->'needsReview') is distinct from 'boolean' then
    t=jsonb_set(t,'{needsReview}','true'::jsonb);
    changed=true;
   end if;
   if jsonb_typeof(t->'configs')='object' then
    for rid,cfg in select * from jsonb_each(t->'configs') loop
     if jsonb_typeof(cfg) is distinct from 'object' then
      -- Do not replace an unreadable configuration with defaults: that could
      -- change future points. Flag it for an explicit owner edit instead.
      changed=true;
      continue;
     end if;
     if exists(select 1 from jsonb_object_keys(cfg) k
      where k not in ('minutes','difficulty','factor','frequencyDays','frequencyMode','frequencyCount')) then
      changed=true;
      security=true;
     end if;
     clean=private.normalize_task_config(cfg);
     if clean is distinct from cfg then
      t=jsonb_set(t,array['configs',rid],clean);
      changed=true;
     end if;
     if not private.valid_task_config(clean) then changed=true; end if;
    end loop;
   elsif t ? 'configs' then
    changed=true;
   end if;
   if jsonb_typeof(t->'suggestedPresets')='object' then
    presets='{}';
    for rid,cfg in select * from jsonb_each(t->'suggestedPresets') loop
     if jsonb_typeof(cfg) is distinct from 'object' then
      security=true;
     elsif exists(select 1 from jsonb_object_keys(cfg) k
      where k not in ('minutes','difficulty','factor','frequencyDays','frequencyMode','frequencyCount')) then
      security=true;
     end if;
     clean=private.normalize_task_config(cfg);
     presets=presets||jsonb_build_object(rid,clean);
     if clean is distinct from cfg or not private.valid_task_config(clean) then changed=true; end if;
    end loop;
    if presets is distinct from t->'suggestedPresets' then
     t=jsonb_set(t,'{suggestedPresets}',presets);
     changed=true;
    end if;
   end if;
   -- Adhoc is a legitimate top-level field for one-off unlisted tasks. Remove
   -- it only when the stored task is demonstrably recurring or template-based;
   -- otherwise preserve it and let needsReview expose the ambiguity.
   if t->'adhoc'='true'::jsonb then
    if t ? 'originTemplateId' then
     t=t-'adhoc';
     changed=true;
    elsif jsonb_typeof(t->'configs')='object' then
     if exists(
      select 1 from jsonb_each(t->'configs') c
      where c.value->'frequencyDays' is not null and c.value->'frequencyDays'<>'null'::jsonb
     ) then
      t=t-'adhoc';
      changed=true;
     end if;
    end if;
   end if;
   if security then
    t=jsonb_set(t,'{securityReview}','true'::jsonb);
    changed=true;
   end if;
   if changed then t=jsonb_set(t,'{needsReview}','true'::jsonb); end if;
   tasks=tasks||jsonb_build_array(t);
  end loop;
  s=jsonb_set(s,'{tasks}',tasks);
 end if;
 if jsonb_typeof(s->'rooms')='array' then
  for r in select value from jsonb_array_elements(s->'rooms') loop
   if jsonb_typeof(r) is distinct from 'object' then
    rooms=rooms||jsonb_build_array(r);
    continue;
   end if;
   if r ? 'archived' and jsonb_typeof(r->'archived') is distinct from 'boolean' then
    r=jsonb_set(r,'{archived}','false'::jsonb);
   end if;
   if r ? 'icon' then
    if private.valid_icon_value(r->'icon') then
     clean=to_jsonb(trim((r->'icon') #>> '{}'));
     if clean is distinct from r->'icon' then r=jsonb_set(r,'{icon}',clean); end if;
    else
     select value into default_room from jsonb_array_elements(private.room_types()) x
      where x->>'type'=coalesce(r->>'type',r->>'id','custom') limit 1;
     r=jsonb_set(r,'{icon}',coalesce(default_room->'icon','"🏠"'::jsonb));
    end if;
   end if;
   rooms=rooms||jsonb_build_array(r);
  end loop;
  s=jsonb_set(s,'{rooms}',rooms);
 end if;
 return s;
end $$;

-- Replace every legacy icon check, whether the previous 1..16 or the later
-- strip-and-length validation is installed. Storage still uses the trimmed
-- original value, which is exactly what valid_icon_value checks.
do $migration$
declare definition text; original text; fn record;
begin
 for fn in
  select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
 loop
  definition=pg_get_functiondef(fn.oid);
  original=definition;
  definition=replace(definition,
   $old$jsonb_typeof(payload->'icon') is distinct from 'string' or length(trim(payload->>'icon')) not between 1 and 16$old$,
   $new$not private.valid_icon_value(payload->'icon')$new$);
  definition=replace(definition,
   $old$length(regexp_replace(trim(payload->>'icon'), '[' || chr(65039) || chr(8205) || chr(8419) || chr(127995) || '-' || chr(127999) || ']', '', 'g')) <> 1$old$,
   $new$not private.valid_icon_value(payload->'icon')$new$);
  -- JSONB text casts accept only a narrow set of strings and raise on objects,
  -- arrays and malformed values. Read only actual JSON booleans instead.
  definition=replace(definition,'(x->>''archived'')::boolean','private.archived_flag(x->''archived'')');
  definition=replace(definition,'(r->>''archived'')::boolean','private.archived_flag(r->''archived'')');
  definition=replace(definition,'(definition->>''archived'')::boolean','private.archived_flag(definition->''archived'')');
  -- Keep the legacy top-level task fields, but never promote arbitrary nested
  -- configuration keys into authorization or lifecycle metadata.
  definition=replace(definition,'t=cfg||entry||jsonb_build_object','t=private.task_config_fields(cfg)||entry||jsonb_build_object');
  definition=replace(definition,'t=(cfg||entry||jsonb_build_object','t=(private.task_config_fields(cfg)||entry||jsonb_build_object');
  definition=replace(definition,'t=cfg||jsonb_build_object','t=private.task_config_fields(cfg)||jsonb_build_object');
  -- A server-set review marker makes ambiguous promoted metadata inert for
  -- import duplicate checks and clears it on an explicit valid task save.
  definition=replace(definition,'if old ? ''originTemplateId'' then t=t||jsonb_build_object','if old ? ''originTemplateId'' and old->''securityReview'' is distinct from ''true''::jsonb then t=t||jsonb_build_object');
  definition=replace(definition,'elsif old is not null and old ? ''icon'' then t=jsonb_set','elsif old is not null and old ? ''icon'' and old->''securityReview'' is distinct from ''true''::jsonb then t=jsonb_set');
  definition=replace(definition,'elsif existing is not null and existing ? ''icon'' then task=jsonb_set','elsif existing is not null and existing ? ''icon'' and existing->''securityReview'' is distinct from ''true''::jsonb then task=jsonb_set');
  definition=replace(definition,'where x->>''originTemplateId''=template->>''id'' and not coalesce(','where x->>''originTemplateId''=template->>''id'' and x->''securityReview'' is distinct from ''true''::jsonb and not coalesce(');
  -- Declaration/completion reads use a defensive compatibility copy. Write
  -- paths retain private.valid_task_config and reject every extra key.
  definition=replace(definition,'cfg=t->''configs''->rid','cfg=private.read_task_config(t->''configs''->rid)');
  definition=replace(definition,'if not private.valid_task_config(cfg) or not exists','if cfg is null or not exists');
  definition=replace(definition,'if cfg is null or not exists','if cfg is null then raise exception ''invalid_task_settings''; end if;
   if not exists');
  if definition is distinct from original then execute definition; end if;
 end loop;
 -- Fail closed if an installed variant was not recognized. Historical migration
 -- files remain untouched; this checks the bodies actually installed.
 for fn in
  select p.oid,p.proname,pg_get_functiondef(p.oid) as definition
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
 loop
  definition=fn.definition;
  if position('->>''archived'')::boolean' in definition)>0
   or position('t=cfg||' in definition)>0
   or position('t=(cfg||' in definition)>0
   or position('length(trim(payload->>''icon'')) not between 1 and 16' in definition)>0
   or position('length(regexp_replace(trim(payload->>''icon''))' in definition)>0
   or position('cfg=t->''configs''->rid' in definition)>0
   or position('private.valid_task_config(cfg) or not exists' in definition)>0
   or position('if old ? ''originTemplateId'' then t=t||' in definition)>0
   or position('elsif old is not null and old ? ''icon'' then t=jsonb_set' in definition)>0
   or position('elsif existing is not null and existing ? ''icon'' then task=jsonb_set' in definition)>0
   or position('where x->>''originTemplateId''=template->>''id'' and not coalesce(' in definition)>0 then
   raise exception 'Unexpected task security function schema for %',fn.proname;
  end if;
 end loop;
end
$migration$;

-- Sanitize catalog defaults before using room_types() to repair household rooms.
alter table private.room_type_catalog drop constraint if exists room_type_catalog_icon_check;
update private.room_type_catalog set icon=trim(icon)
 where private.valid_icon_value(to_jsonb(icon)) and icon<>trim(icon);
update private.room_type_catalog set icon='🏠' where not private.valid_icon_value(to_jsonb(icon));
alter table private.room_type_catalog add constraint room_type_catalog_icon_check
 check (private.valid_icon_value(to_jsonb(icon)) and icon=trim(icon));

-- Repair existing household JSON before strict validation is used by reads.
-- The CTE avoids writing identical state on every replay (and its row locks).
with repaired as materialized (
 select id,private.repair_task_security_state(state) as state
 from private.households
 where jsonb_typeof(state->'tasks')='array' or jsonb_typeof(state->'rooms')='array'
 order by id
 for update
)
update private.households h set state=r.state
from repaired r
where h.id=r.id and h.state is distinct from r.state;

-- Repair shared template metadata and presets without changing them on replay.
do $repair$
declare h record; def jsonb; presets jsonb; cfg jsonb; clean jsonb; preset_key text; changed boolean; rev integer;
begin
 for h in select id,definition from private.task_templates for update loop
  def=h.definition;
  changed=false;
  if def ? 'archived' and jsonb_typeof(def->'archived') is distinct from 'boolean' then
   def=jsonb_set(def,'{archived}','false'::jsonb);
   changed=true;
  end if;
  if def ? 'icon' then
   if private.valid_icon_value(def->'icon') then
    clean=to_jsonb(trim((def->'icon') #>> '{}'));
    if clean is distinct from def->'icon' then
     def=jsonb_set(def,'{icon}',clean);
     changed=true;
    end if;
   else
    def=def-'icon';
    changed=true;
   end if;
  end if;
  if jsonb_typeof(def->'presets')='object' then
   presets='{}';
   for preset_key,cfg in select * from jsonb_each(def->'presets') loop
    presets=presets||jsonb_build_object(preset_key,private.normalize_task_config(cfg));
   end loop;
   if presets is distinct from def->'presets' then
    def=jsonb_set(def,'{presets}',presets);
    changed=true;
   end if;
  end if;
  if changed then
   rev=case when def->>'revision' ~ '^[0-9]{1,9}$' then (def->>'revision')::integer else 0 end;
   def=jsonb_set(def,'{revision}',to_jsonb(rev+1));
   update private.task_templates set definition=def,updated_at=now() where id=h.id;
  end if;
 end loop;
end
$repair$;

revoke all on function private.archived_flag(jsonb),private.task_config_fields(jsonb),private.valid_icon_value(jsonb),private.valid_task_cadence(jsonb),private.valid_task_config(jsonb),private.normalize_task_config(jsonb),private.read_task_config(jsonb),private.repair_task_security_state(jsonb) from public,anon,authenticated;
