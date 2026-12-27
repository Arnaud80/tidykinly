-- Site-managed room suggestions. Existing household rooms are independent copies.
create table if not exists private.room_type_catalog (
 type text primary key,
 name jsonb not null check (
  jsonb_typeof(name->'fr') is not distinct from 'string' and length(trim(name->>'fr')) between 1 and 80 and
  jsonb_typeof(name->'en') is not distinct from 'string' and length(trim(name->>'en')) between 1 and 80
 ),
 icon text not null check(private.valid_icon_value(to_jsonb(icon)) and icon=trim(icon)),
 active boolean not null default true
);
alter table private.room_type_catalog enable row level security;
revoke all on private.room_type_catalog from public,anon,authenticated;
create unique index if not exists room_type_name_fr_unique on private.room_type_catalog(lower(trim(name->>'fr')));
create unique index if not exists room_type_name_en_unique on private.room_type_catalog(lower(trim(name->>'en')));
insert into private.room_type_catalog(type,name,icon)
 select x->>'type',x->'name',x->>'icon' from jsonb_array_elements(private.room_types()) x
 on conflict(type) do nothing;

alter table private.room_type_catalog drop constraint if exists room_type_catalog_icon_check;
update private.room_type_catalog set icon=trim(icon)
 where private.valid_icon_value(to_jsonb(icon)) and icon<>trim(icon);
update private.room_type_catalog set icon='🏠' where not private.valid_icon_value(to_jsonb(icon));
alter table private.room_type_catalog add constraint room_type_catalog_icon_check
 check (private.valid_icon_value(to_jsonb(icon)) and icon=trim(icon));

-- The base API consumes definitions without catalog status. Initial rooms remain
-- available to household creation even when hidden from optional room choices.
create or replace function private.room_types() returns jsonb
language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('type',type,'name',name,'icon',icon) order by (type='custom'),coalesce(array_position(array['bedroom','kitchen','bathroom','toilet','living','garage','garden','cellar','pantry','laundry'],type),1000),type),'[]') from private.room_type_catalog
$$;

alter function private.upgrade_task_rooms(jsonb) stable;

-- Capture the current base implementations when the local snapshots are replayed.
-- Reapplying this file alone must never capture its own wrapper recursively.
do $$ begin
 if position('room-type-catalog wrapper' in (select prosrc from pg_proc where oid='private.catalog_action(text,jsonb)'::regprocedure))=0 then
  execute replace(pg_get_functiondef('private.catalog_action(text,jsonb)'::regprocedure),'FUNCTION private.catalog_action(', 'FUNCTION private.catalog_action_rooms_base(');
 end if;
 if position('room-type-catalog wrapper' in (select prosrc from pg_proc where oid='private.action(text,jsonb)'::regprocedure))=0 then
  execute replace(pg_get_functiondef('private.action(text,jsonb)'::regprocedure),'FUNCTION private.action(', 'FUNCTION private.action_rooms_base(');
 end if;
end $$;

create or replace function private.catalog_action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
-- room-type-catalog wrapper
 declare result jsonb; admin boolean; rid text; existing private.room_type_catalog; lang text; key text; old_template jsonb;
 begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  admin=exists(select 1 from private.site_administrators where user_id=auth.uid());
  if action='list' then
   result=private.catalog_action_rooms_base(action,payload);
   return result||jsonb_build_object('roomTypes',coalesce((select jsonb_agg(jsonb_build_object('type',type,'name',name,'icon',icon,'active',active) order by (type='custom'),coalesce(array_position(array['bedroom','kitchen','bathroom','toilet','living','garage','garden','cellar','pantry','laundry'],type),1000),type) from private.room_type_catalog),'[]'));
  end if;
  if not admin then raise exception 'forbidden'; end if;
  if action in ('room-type-save','room-type-hide','room-type-restore') then
   rid=coalesce(nullif(payload->>'type',''),'room_'||replace(gen_random_uuid()::text,'-',''));
   select * into existing from private.room_type_catalog where type=rid for update;
   if payload ? 'type' and existing.type is null then raise exception 'invalid_room_type'; end if;
   if action='room-type-save' then
    foreach lang in array array['fr','en'] loop
     if jsonb_typeof(payload->'name'->lang) is distinct from 'string' or length(trim(payload->'name'->>lang)) not between 1 and 80 then raise exception 'invalid_room_type'; end if;
    end loop;
    if not private.valid_icon_value(payload->'icon') then raise exception 'invalid_room_type'; end if;
    insert into private.room_type_catalog(type,name,icon) values(rid,jsonb_build_object('fr',trim(payload->'name'->>'fr'),'en',trim(payload->'name'->>'en')),trim(payload->>'icon'))
     on conflict(type) do update set name=excluded.name,icon=excluded.icon;
   else
    if existing.type is null then raise exception 'invalid_room_type'; end if;
    if rid='custom' and action='room-type-hide' then raise exception 'custom_room_required'; end if;
    update private.room_type_catalog set active=action='room-type-restore' where type=rid;
   end if;
   return private.catalog_action('list','{}');
  end if;
  if action='save' then
   select definition into old_template from private.task_templates where id=payload->>'id';
   if jsonb_typeof(payload->'presets')='object' then
    for key in select jsonb_object_keys(payload->'presets') loop
     if exists(select 1 from private.room_type_catalog where type=key and not active) and not coalesce(old_template->'presets' ? key,false) then raise exception 'inactive_room_type'; end if;
    end loop;
   end if;
  end if;
  return private.catalog_action_rooms_base(action,payload);
 end $$;

create or replace function private.action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
-- room-type-catalog wrapper
 declare m private.memberships; old_room jsonb;
 begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if action='room-save' then
   select * into m from private.active_membership();
   if m.id is null then raise exception 'not_member'; end if;
   if not (m.role='owner' or (m.role='adult' and m.can_configure)) then raise exception 'forbidden'; end if;
   -- Match the base action's lock order so concurrent hiding/adding has a clear
   -- serialization point, and no household can edit another household's room.
   perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
   perform 1 from private.households where id=m.household_id for update;
   select r into old_room from private.households h, jsonb_array_elements(h.state->'rooms') r
    where h.id=m.household_id and r->>'id'=payload->>'id' and not coalesce(private.archived_flag(r->'archived'),false);
   perform 1 from private.room_type_catalog where type=payload->>'type' and (active or old_room->>'type'=type) for share;
   if not found then raise exception 'inactive_room_type'; end if;
  end if;
  return private.action_rooms_base(action,payload);
 end $$;
revoke all on function private.catalog_action_rooms_base(text,jsonb),private.action_rooms_base(text,jsonb),private.room_types() from public,anon,authenticated;
revoke all on function private.archived_flag(jsonb),private.task_config_fields(jsonb),private.valid_icon_value(jsonb),private.valid_task_cadence(jsonb),private.valid_task_config(jsonb),private.normalize_task_config(jsonb),private.read_task_config(jsonb),private.repair_task_security_state(jsonb) from public,anon,authenticated;
revoke all on function private.catalog_action(text,jsonb),private.action(text,jsonb) from public,anon;
grant execute on function private.catalog_action(text,jsonb),private.action(text,jsonb) to authenticated;
create or replace function public.task_catalog(action text default 'list',payload jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$ select private.catalog_action(action,payload) $$;
create or replace function public.household_action(action text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select private.action(action,payload) $$;
revoke all on function public.task_catalog(text,jsonb),public.household_action(text,jsonb) from public,anon;
grant execute on function public.task_catalog(text,jsonb),public.household_action(text,jsonb) to authenticated;
