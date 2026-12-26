-- Household managers must be able to save household tasks through every
-- installed action chain. The 0.21.0 migration patched action_rooms_base and
-- the room-type wrapper, but legacy installations can still route task-save
-- through action_v1 or the original action function with the old owner-only
-- guard. Patch those guards without changing ordinary adult permissions.

alter table private.memberships add column if not exists can_manage boolean not null default false;

do $migration$
declare definition text; fn record;
begin
 for fn in
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
   and p.proname in ('action','action_v1','action_rooms_base','snapshot','snapshot_v1')
 loop
  definition=pg_get_functiondef(fn.oid);
  if fn.proname in ('action','action_v1') and position('task-save' in definition)>0 then
   definition=replace(definition,
    $old$elsif action='task-save' then
  if m.role<>'owner' and not (m.role='adult' and m.can_configure) then raise exception 'forbidden'; end if;$old$,
    $new$elsif action='task-save' then
  if m.role<>'owner' and not m.can_manage and not (m.role='adult' and m.can_configure) then raise exception 'forbidden'; end if;$new$);
  end if;
  definition=replace(definition,
   $old$can_configure=m.role='owner' or (m.role='adult' and m.can_configure);$old$,
   $new$can_configure=m.role='owner' or m.can_manage or (m.role='adult' and m.can_configure);$new$);
  -- Keep snapshot and action response metadata consistent with the server
  -- guard, including installations whose legacy functions predate canManage.
  definition=replace(definition,
   $old$m.role='owner' or (m.role='adult' and m.can_configure)$old$,
   $new$m.role='owner' or m.can_manage or (m.role='adult' and m.can_configure)$new$);
  if position('task-save' in definition)>0 and position('m.can_manage' in definition)=0 then
   raise exception 'Unexpected household task action schema for %', fn.proname;
  end if;
  execute definition;
 end loop;
end
$migration$;
