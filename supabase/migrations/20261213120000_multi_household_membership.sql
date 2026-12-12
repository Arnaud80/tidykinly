-- One account may manage its own household and take part in others.
-- Memberships lose their per-user uniqueness; every household-scoped function
-- resolves the active household through private.active_membership(). The
-- function bodies are rewritten in place so hosts keep their installed chain
-- (schema base, task/room, room-type and image wrappers) with the new lookup.

alter table private.memberships drop constraint if exists memberships_user_id_key;
alter table private.memberships add column if not exists created_at timestamptz not null default now();

create table if not exists private.user_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 active_household_id uuid references private.households(id) on delete cascade
);
alter table private.user_settings enable row level security;

create or replace function private.active_membership() returns private.memberships
language sql stable security definer set search_path='' as $$
 select m.* from private.memberships m
 left join private.user_settings u on u.user_id=auth.uid()
 where m.user_id=auth.uid()
 order by case
   when m.household_id=u.active_household_id then 0
   when m.role='owner' then 1 else 2 end, m.created_at, m.id
 limit 1
$$;

create or replace function private.my_households() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'householdId',mm.household_id,'name',h.state->>'name','role',mm.role,'currentMemberId',mm.id)
   order by case when mm.role='owner' then 0 else 1 end,mm.created_at,mm.id),'[]')
 from private.memberships mm join private.households h on h.id=mm.household_id
 where mm.user_id=auth.uid()
$$;

create or replace function private.switch_household(hid uuid) returns jsonb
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
create or replace function public.household_switch(hid uuid) returns jsonb
language sql security invoker set search_path='' as $$ select private.switch_household(hid) $$;
revoke all on function public.household_switch(hid uuid) from public,anon;
grant execute on function public.household_switch(hid uuid) to authenticated;

-- Rewrite every installed function that still resolves one membership per user,
-- plus the create/join guards and the snapshot households list.
do $body$
declare fn record; definition text;
begin
 for fn in
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
   and position('from private.memberships where user_id=auth.uid()' in pg_get_functiondef(p.oid))>0
 loop
  definition=pg_get_functiondef(fn.oid);
  definition=replace(definition,
   'select * into m from private.memberships where user_id=auth.uid();',
   'select * into m from private.active_membership();');
  definition=replace(definition,
   'select household_id into hid from private.memberships where user_id=auth.uid();',
   'select household_id into hid from private.active_membership();');
  if fn.proname in ('action_v1','action_rooms_base') then
   definition=replace(definition,
    'if m.id is not null then raise exception ''already_member''; end if;',
    'if exists(select 1 from private.memberships where user_id=auth.uid() and role=''owner'') then raise exception ''already_owner''; end if;');
   definition=replace(definition,
    'insert into private.memberships(id,household_id,user_id,role,can_validate) values(mid,hid,auth.uid(),''owner'',true);',
    'insert into private.memberships(id,household_id,user_id,role,can_validate) values(mid,hid,auth.uid(),''owner'',true);'
    || chr(10) || '  insert into private.user_settings(user_id,active_household_id) values(auth.uid(),hid)'
    || chr(10) || '   on conflict(user_id) do update set active_household_id=excluded.active_household_id;');
  end if;
  if fn.proname='invitation_action' then
   definition=replace(definition,
    'if m.id is not null then raise exception ''already_member''; end if;', '');
   definition=replace(definition,
    'insert into private.memberships(id,household_id,user_id,role) values(mid,inv.household_id,auth.uid(),''adult'');',
    'insert into private.memberships(id,household_id,user_id,role) values(mid,inv.household_id,auth.uid(),''adult'');'
    || chr(10) || '  insert into private.user_settings(user_id,active_household_id) values(auth.uid(),inv.household_id)'
    || chr(10) || '   on conflict(user_id) do update set active_household_id=excluded.active_household_id;');
   definition=replace(definition,
    'return s||jsonb_build_object(''currentMemberId'',mid,''canConfigureTasks'',false);',
    'return s||jsonb_build_object(''households'',private.my_households(),''currentMemberId'',mid,''canConfigureTasks'',false);');
  end if;
  if fn.proname='snapshot_v1' then
   definition=replace(definition,
    'return s || jsonb_build_object(''currentMemberId'',m.id,''canConfigureTasks'',',
    'return s || jsonb_build_object(''households'',private.my_households(),''currentMemberId'',m.id,''canConfigureTasks'',');
  end if;
  execute definition;
 end loop;
 for fn in
  select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
   and position('from private.memberships where user_id=owner_id;' in pg_get_functiondef(p.oid))>0
 loop
  definition=pg_get_functiondef(fn.oid);
  definition=replace(definition,
   'select * into m from private.memberships where user_id=owner_id;',
   'select * into m from private.memberships where user_id=owner_id and role=''owner'';');
  execute definition;
 end loop;
end
$body$;
