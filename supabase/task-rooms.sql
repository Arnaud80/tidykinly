-- Task/room v2. Shared templates are private; only checked RPCs expose them.
create table if not exists private.site_administrators (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table private.site_administrators enable row level security;
create table if not exists private.task_templates (
 id text primary key,
 definition jsonb not null,
 updated_at timestamptz not null default now()
);
alter table private.task_templates enable row level security;
revoke all on private.site_administrators, private.task_templates from public, anon, authenticated;

create or replace function private.room_types() returns jsonb
language sql immutable set search_path='' as $$ select '[
 {"type":"bedroom","name":{"fr":"Chambre","en":"Bedroom"},"icon":"🛏️"},
 {"type":"kitchen","name":{"fr":"Cuisine","en":"Kitchen"},"icon":"🍲"},
 {"type":"bathroom","name":{"fr":"Salle de bain","en":"Bathroom"},"icon":"🛁"},
 {"type":"toilet","name":{"fr":"Toilettes","en":"Toilet"},"icon":"🚽"},
 {"type":"living","name":{"fr":"Salon","en":"Living room"},"icon":"🛋️"},
 {"type":"garage","name":{"fr":"Garage","en":"Garage"},"icon":"🚗"},
 {"type":"garden","name":{"fr":"Jardin","en":"Garden"},"icon":"🌱"},
 {"type":"cellar","name":{"fr":"Cave","en":"Cellar"},"icon":"📦"},
 {"type":"pantry","name":{"fr":"Cellier","en":"Pantry"},"icon":"🥫"},
 {"type":"laundry","name":{"fr":"Laverie","en":"Laundry room"},"icon":"🧺"},
 {"type":"custom","name":{"fr":"Pièce personnalisée","en":"Custom room"},"icon":"🏠"}
]'::jsonb $$;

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

-- Idempotent upgrade also handles legacy local fixtures inserted after migration.
create or replace function private.upgrade_task_rooms(s jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare r jsonb; t jsonb; rooms jsonb='[]'; tasks jsonb='[]'; configs jsonb; typ jsonb;
 rid text; i int; n int; duration int;
begin
 if s->>'taskRoomVersion'='2' then return s; end if;
 for r in select value from jsonb_array_elements(s->'rooms') loop
  select value into typ from jsonb_array_elements(private.room_types()) x
   where x->>'type'=r->>'id' or x->'name'->>'fr'=r->'name'->>'fr' or x->'name'->>'en'=r->'name'->>'en' limit 1;
  rooms=rooms||jsonb_build_array(r||jsonb_build_object('type',coalesce(typ->>'type','custom')));
 end loop;
 for t in select value from jsonb_array_elements(s->'tasks') loop
  if not t ? 'configs' then
   configs='{}'; n=jsonb_array_length(t->'roomIds'); i=0;
   duration=greatest(coalesce((t->>'minutes')::int,1),n);
   for rid in select jsonb_array_elements_text(t->'roomIds') loop
    configs=configs||jsonb_build_object(rid,jsonb_build_object('minutes',duration/n+case when i<duration%n then 1 else 0 end,
     'difficulty',(t->>'difficulty')::int,'factor',(t->>'factor')::int,'frequencyDays',t->'frequencyDays'));
    i=i+1;
   end loop;
   t=t||jsonb_build_object('configs',configs,'needsReview',true);
  end if;
  tasks=tasks||jsonb_build_array(t);
 end loop;
 return s||jsonb_build_object('rooms',rooms,'tasks',tasks,'taskRoomVersion',2);
end $$;

insert into private.task_templates(id,definition)
select id, jsonb_build_object('id',id,'name',name,'presets',presets,'published',true,'isDefault',is_default,'archived',false,'revision',1)
from (values
 ('vacuum','{"fr":"Passer l’aspirateur","en":"Vacuum the floor"}'::jsonb,
 '{"bedroom":{"minutes":10,"difficulty":3,"factor":3,"frequencyDays":7},"living":{"minutes":10,"difficulty":3,"factor":3,"frequencyDays":7},"kitchen":{"minutes":10,"difficulty":3,"factor":3,"frequencyDays":7}}'::jsonb,true),
 ('counter','{"fr":"Nettoyer le plan de travail","en":"Clean the kitchen counter"}'::jsonb,
 '{"kitchen":{"minutes":10,"difficulty":2,"factor":4,"frequencyDays":1}}'::jsonb,true),
 ('bath','{"fr":"Nettoyer les sanitaires","en":"Clean bathroom fixtures"}'::jsonb,
 '{"bathroom":{"minutes":20,"difficulty":3,"factor":4,"frequencyDays":7},"toilet":{"minutes":10,"difficulty":3,"factor":4,"frequencyDays":7}}'::jsonb,true),
 ('mow','{"fr":"Tondre la pelouse","en":"Mow the lawn"}'::jsonb,
 '{"garden":{"minutes":30,"difficulty":3,"factor":2,"frequencyDays":14}}'::jsonb,false),
 ('windows','{"fr":"Nettoyer les vitres","en":"Clean the windows"}'::jsonb,
 '{"bedroom":{"minutes":12,"difficulty":3,"factor":2,"frequencyDays":30},"living":{"minutes":15,"difficulty":3,"factor":2,"frequencyDays":30},"kitchen":{"minutes":10,"difficulty":3,"factor":2,"frequencyDays":30}}'::jsonb,false)
) seed(id,name,presets,is_default) on conflict(id) do nothing;

create or replace function private.catalog_action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare admin boolean; def jsonb; existing jsonb; tid text; p record; lang text;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 admin=exists(select 1 from private.site_administrators where user_id=auth.uid());
 if action='list' then
  return jsonb_build_object('isAdmin',admin,'templates',coalesce((select jsonb_agg(definition order by id) from private.task_templates where not coalesce(private.archived_flag(definition->'archived'),false) and (admin or (definition->>'published')::boolean)),'[]'));
 end if;
 if not admin then raise exception 'forbidden'; end if;
 tid=coalesce(nullif(payload->>'id',''),gen_random_uuid()::text);
 select definition into existing from private.task_templates where id=tid for update;
 if payload ? 'id' and existing is null then raise exception 'template_not_found'; end if;
 if action='archive' then
  update private.task_templates set definition=definition||'{"archived":true}',updated_at=now() where id=tid;
 elsif action='save' then
  if jsonb_typeof(payload->'name') is distinct from 'object' or jsonb_typeof(payload->'presets') is distinct from 'object' or
   jsonb_typeof(payload->'published') is distinct from 'boolean' or jsonb_typeof(payload->'isDefault') is distinct from 'boolean' then raise exception 'invalid_template'; end if;
  if payload ? 'icon' and (not private.valid_icon_value(payload->'icon')) then raise exception 'invalid_template'; end if;
  foreach lang in array array['fr','en'] loop
   if jsonb_typeof(payload->'name'->lang) is distinct from 'string' or length(trim(payload->'name'->>lang))>120 or
    ((payload->>'published')::boolean and length(trim(payload->'name'->>lang))=0) then raise exception 'invalid_template'; end if;
  end loop;
  for p in select * from jsonb_each(payload->'presets') loop
   if not exists(select 1 from jsonb_array_elements(private.room_types()) x where x->>'type'=p.key) or not private.valid_task_config(p.value) then raise exception 'invalid_task_settings'; end if;
  end loop;
  def=jsonb_build_object('id',tid,'name',jsonb_build_object('fr',trim(payload->'name'->>'fr'),'en',trim(payload->'name'->>'en')),
   'presets',payload->'presets','published',payload->'published','isDefault',payload->'isDefault','archived',false,'revision',coalesce((existing->>'revision')::int,0)+1);
  if payload ? 'icon' then def=jsonb_set(def,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif existing is not null and existing ? 'icon' then def=jsonb_set(def,'{icon}',existing->'icon'); end if;
  insert into private.task_templates(id,definition) values(tid,def) on conflict(id) do update set definition=excluded.definition,updated_at=now();
 else raise exception 'unknown_action'; end if;
 return private.catalog_action('list','{}');
end $$;

-- Preserve the existing authorization/lifecycle implementation for unrelated actions.
do $$ begin
 if to_regprocedure('private.action_v1(text,jsonb)') is null then alter function private.action(text,jsonb) rename to action_v1; end if;
 if to_regprocedure('private.snapshot_v1()') is null then alter function private.snapshot() rename to snapshot_v1; end if;
end $$;

create or replace function private.snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare hid uuid; s jsonb;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select household_id into hid from private.active_membership();
 if hid is null then return null; end if;
 select state into s from private.households where id=hid for update;
 s=private.upgrade_task_rooms(s);
 update private.households set state=s where id=hid;
 return private.snapshot_v1();
end $$;

create or replace function private.action(action text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m private.memberships; s jsonb; r jsonb; t jsonb; old jsonb; template jsonb; cfg jsonb; configs jsonb; entry jsonb; details jsonb;
 rid text; tid text; lang text; hid uuid; selected jsonb; performed timestamptz; performer uuid; mins int; earned int; can_configure boolean; editing boolean;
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
  for template in select definition from private.task_templates where (definition->>'published')::boolean and (definition->>'isDefault')::boolean and not private.archived_flag(definition->'archived') order by id loop
   configs='{}';
   for r in select value from jsonb_array_elements(selected) loop
    if template->'presets' ? (r->>'type') then configs=configs||jsonb_build_object(r->>'id',template->'presets'->(r->>'type')); end if;
   end loop;
   if configs='{}' then continue; end if;
   select value into cfg from jsonb_each(configs) limit 1;
   t=private.task_config_fields(cfg)||jsonb_build_object('id',template->>'id','name',template->'name','configs',configs,'roomIds',(select jsonb_agg(key order by key) from jsonb_each(configs)),
    'originTemplateId',template->>'id','suggestedPresets',template->'presets','sourceLanguage','fr','revision',1);
   if template ? 'icon' then t=jsonb_set(t,'{icon}',template->'icon'); end if;
   s=jsonb_set(s,'{tasks}',(s->'tasks')||jsonb_build_array(t));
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
  if payload ? 'icon' then
   if not (m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false)) then raise exception 'forbidden'; end if;
   if not private.valid_icon_value(payload->'icon') then raise exception 'invalid_icon'; end if;
  end if;
  select value into r from jsonb_array_elements(private.room_types()) x where x->>'type'=payload->>'type';
  if r is null or jsonb_typeof(payload->'customName') is distinct from 'string' or length(trim(payload->>'customName'))>80 or
   (payload->>'type'='custom' and length(trim(payload->>'customName'))=0) then raise exception 'invalid_room'; end if;
  rid=coalesce(nullif(payload->>'id',''),gen_random_uuid()::text);
  select value into old from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false);
  if payload ? 'id' and old is null then raise exception 'invalid_room'; end if;
  if old is null and (select count(*) from jsonb_array_elements(s->'rooms') x where not coalesce(private.archived_flag(x->'archived'),false))>=20 then raise exception 'room_limit'; end if;
  r=r||jsonb_build_object('id',rid,'customName',trim(payload->>'customName'));
  if payload ? 'icon' then r=jsonb_set(r,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif old is not null and old ? 'icon' then r=jsonb_set(r,'{icon}',old->'icon'); end if;
  if length(trim(payload->>'customName'))>0 then r=jsonb_set(r,'{name}',jsonb_build_object('fr',trim(payload->>'customName'),'en',trim(payload->>'customName'))); end if;
  if old is null then s=jsonb_set(s,'{rooms}',s->'rooms'||jsonb_build_array(r));
  else s=jsonb_set(s,'{rooms}',(select jsonb_agg(case when x->>'id'=rid then r else x end) from jsonb_array_elements(s->'rooms') x)); end if;
 elsif action='room-archive' then
  rid=payload->>'id';
  if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false)) then raise exception 'invalid_room'; end if;
  if (select count(*) from jsonb_array_elements(s->'rooms') x where not coalesce(private.archived_flag(x->'archived'),false))<=1 then raise exception 'last_room'; end if;
  s=jsonb_set(s,'{rooms}',(select jsonb_agg(case when x->>'id'=rid then x||'{"archived":true}' else x end) from jsonb_array_elements(s->'rooms') x));
 elsif action='room-assign' then
  rid=payload->>'roomId';
  select value into r from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false);
  if r is null or jsonb_typeof(payload->'taskIds') is distinct from 'array' then raise exception 'invalid_selection'; end if;
  for tid in select jsonb_array_elements_text(payload->'taskIds') loop
   select value into t from jsonb_array_elements(s->'tasks') x where x->>'id'=tid and not coalesce(private.archived_flag(x->'archived'),false);
   cfg=t->'suggestedPresets'->(r->>'type');
   if t is null or not private.valid_task_config(cfg) then raise exception 'invalid_selection'; end if;
   -- Never silently replace an existing customized association.
   if t->'configs' ? rid then continue; end if;
   t=t||jsonb_build_object('configs',t->'configs'||jsonb_build_object(rid,cfg),'roomIds',t->'roomIds'||jsonb_build_array(rid));
   s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then t else x end) from jsonb_array_elements(s->'tasks') x));
  end loop;
 elsif action in ('task-save','task-import') then
  if payload ? 'icon' then
   if not (m.role='owner' or coalesce((to_jsonb(m)->>'can_manage')::boolean,false)) then raise exception 'forbidden'; end if;
   if not private.valid_icon_value(payload->'icon') then raise exception 'invalid_icon'; end if;
  end if;
  if action='task-import' then
   select definition into template from private.task_templates where id=payload->>'templateId' and (definition->>'published')::boolean and not private.archived_flag(definition->'archived');
   if template is null then raise exception 'template_not_found'; end if;
   if exists(select 1 from jsonb_array_elements(s->'tasks') x where x->>'originTemplateId'=template->>'id' and x->'securityReview' is distinct from 'true'::jsonb and not coalesce(private.archived_flag(x->'archived'),false)) then raise exception 'already_imported'; end if;
  end if;
  lang=payload->>'language'; configs=payload->'configs';
  if coalesce(lang,'') not in ('fr','en') or jsonb_typeof(payload->'name') is distinct from 'string' or length(trim(payload->>'name')) not between 1 and 120 then raise exception 'invalid_task_name'; end if;
  if jsonb_typeof(configs) is distinct from 'object' then raise exception 'invalid_task_settings'; end if;
  selected='[]';
  for rid,cfg in select * from jsonb_each(configs) order by key loop
   if not private.valid_task_config(cfg) then raise exception 'invalid_task_settings'; end if;
   if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false)) then raise exception 'invalid_rooms'; end if;
   selected=selected||jsonb_build_array(rid);
  end loop;
  tid=coalesce(nullif(payload->>'id',''),gen_random_uuid()::text);
  select value into old from jsonb_array_elements(s->'tasks') x where x->>'id'=tid and not coalesce(private.archived_flag(x->'archived'),false);
  if payload ? 'id' and (old is null or action='task-import') then raise exception 'task_not_found'; end if;
  if old is null or old->'name'->>lang is distinct from trim(payload->>'name') then
   entry=jsonb_build_object('name',case when action='task-import' and template->'name'->>lang=trim(payload->>'name') then template->'name' else jsonb_build_object(lang,trim(payload->>'name')) end,
    'sourceLanguage',lang,'revision',coalesce((old->>'revision')::int,0)+1);
  else entry=jsonb_build_object('name',old->'name','sourceLanguage',old->>'sourceLanguage','revision',old->'revision'); end if;
  select value into cfg from jsonb_each(configs) order by key limit 1;
  cfg=coalesce(cfg,'{"minutes":15,"difficulty":2,"factor":3,"frequencyDays":7}');
  t=private.task_config_fields(cfg)||entry||jsonb_build_object('id',tid,'configs',configs,'roomIds',selected,'needsReview',false);
  if old ? 'originTemplateId' and old->'securityReview' is distinct from 'true'::jsonb then t=t||jsonb_build_object('originTemplateId',old->>'originTemplateId','suggestedPresets',old->'suggestedPresets'); end if;
  if action='task-import' then t=t||jsonb_build_object('originTemplateId',template->>'id','suggestedPresets',template->'presets'); end if;
  if payload ? 'icon' then t=jsonb_set(t,'{icon}',to_jsonb(trim(payload->>'icon')));
  elsif old is not null and old ? 'icon' and old->'securityReview' is distinct from 'true'::jsonb then t=jsonb_set(t,'{icon}',old->'icon');
  elsif action='task-import' and coalesce(template ? 'icon',false) then t=jsonb_set(t,'{icon}',template->'icon'); end if;
  if old is null then s=jsonb_set(s,'{tasks}',s->'tasks'||jsonb_build_array(t));
  else s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when x->>'id'=tid then t else x end) from jsonb_array_elements(s->'tasks') x)); end if;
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
  select value into t from jsonb_array_elements(s->'tasks') x where x->>'id'=payload->>'taskId' and not coalesce(private.archived_flag(x->'archived'),false);
  performer=(payload->>'performerId')::uuid;
  if t is null or not exists(select 1 from private.memberships where household_id=m.household_id and id=performer) then raise exception 'invalid_selection'; end if;
  selected=payload->'roomIds';
  if jsonb_typeof(selected) is distinct from 'array' then raise exception 'invalid_rooms'; end if;
  if jsonb_array_length(selected)=0 or (select count(distinct x) from jsonb_array_elements(selected) x)<>jsonb_array_length(selected) then raise exception 'invalid_rooms'; end if;
  if payload ? 'roomMinutes' and jsonb_typeof(payload->'roomMinutes') is distinct from 'object' then raise exception 'invalid_duration'; end if;
  if payload ? 'roomMinutes' and exists(select 1 from jsonb_object_keys(payload->'roomMinutes') k where not exists(select 1 from jsonb_array_elements_text(selected) x where x=k)) then raise exception 'invalid_rooms'; end if;
  mins=0; earned=0; details='[]';
  for rid in select jsonb_array_elements_text(selected) loop
   cfg=private.read_task_config(t->'configs'->rid);
   if cfg is null then raise exception 'invalid_task_settings'; end if;
   if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false)) then raise exception 'invalid_rooms'; end if;
   -- A validating member may correct the time spent per room.
   if payload->'roomMinutes' ? rid then
    if coalesce(payload->'roomMinutes'->>rid,'') !~ '^[0-9]+$' or (payload->'roomMinutes'->>rid)::numeric not between 1 and 1440 then raise exception 'invalid_duration'; end if;
    cfg=jsonb_set(cfg,'{minutes}',to_jsonb((payload->'roomMinutes'->>rid)::int));
   end if;
   mins=mins+(cfg->>'minutes')::int; earned=earned+(cfg->>'minutes')::int*(cfg->>'difficulty')::int;
   details=details||jsonb_build_array(cfg||jsonb_build_object('roomId',rid,'points',(cfg->>'minutes')::int*(cfg->>'difficulty')::int));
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
   'minutes',mins,'points',earned,'roomDetails',details,
   'status',case when editing then old->>'status' else (case when performer=m.id then 'provisional' else 'validated' end) end);
  if editing then s=jsonb_set(s,'{completions}',(select jsonb_agg(case when x->>'id'=old->>'id' then entry else x end) from jsonb_array_elements(s->'completions') x));
  else s=jsonb_set(s,'{completions}',s->'completions'||jsonb_build_array(entry)); end if;
 elsif action='initialize' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;
  rid=payload->>'roomId';
  if not exists(select 1 from jsonb_array_elements(s->'rooms') x where x->>'id'=rid and not coalesce(private.archived_flag(x->'archived'),false)) then raise exception 'invalid_room'; end if;
  for t in select value from jsonb_array_elements(s->'tasks') x where not coalesce(private.archived_flag(x->'archived'),false) loop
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

-- No caller may bypass the v2 checks by calling legacy functions or helpers.
revoke all on function private.action_v1(text,jsonb),private.snapshot_v1(),private.room_types(),private.valid_task_config(jsonb),private.upgrade_task_rooms(jsonb) from public,anon,authenticated;
revoke all on function private.archived_flag(jsonb),private.task_config_fields(jsonb),private.valid_icon_value(jsonb),private.valid_task_cadence(jsonb),private.normalize_task_config(jsonb),private.read_task_config(jsonb),private.repair_task_security_state(jsonb) from public,anon,authenticated;
revoke all on function private.action(text,jsonb),private.snapshot(),private.catalog_action(text,jsonb) from public,anon;
grant execute on function private.action(text,jsonb),private.snapshot(),private.catalog_action(text,jsonb) to authenticated;
create or replace function public.household_action(action text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.action(action,payload) $$;
create or replace function public.household_snapshot() returns jsonb language sql security invoker set search_path='' as $$ select private.snapshot() $$;
create or replace function public.task_catalog(action text default 'list',payload jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$ select private.catalog_action(action,payload) $$;
revoke all on function public.task_catalog(text,jsonb) from public,anon;
grant execute on function public.task_catalog(text,jsonb) to authenticated;
update private.households set state=private.upgrade_task_rooms(state) where state->>'taskRoomVersion' is distinct from '2';
