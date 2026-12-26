-- Single-character icons: one user-perceived character (grapheme cluster).
-- Variation selectors (U+FE0F), joiners (U+200D), keycap marks (U+20E3) and
-- skin-tone modifiers (U+1F3FB..U+1F3FF) never count as extra characters, so
-- existing emoji such as 🛏️ or 🛋️ stay valid while multi-character text is
-- refused. Idempotent: re-running finds no remaining 1..16 icon validation.
do $migration$
declare definition text; fn record;
begin
 for fn in
  select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prokind='f'
   and position('length(trim(payload->>''icon'')) not between 1 and 16' in pg_get_functiondef(p.oid))>0
 loop
  definition=pg_get_functiondef(fn.oid);
  definition=replace(definition,
   $old$length(trim(payload->>'icon')) not between 1 and 16$old$,
   $new$length(regexp_replace(trim(payload->>'icon'), '[' || chr(65039) || chr(8205) || chr(8419) || chr(127995) || '-' || chr(127999) || ']', '', 'g')) <> 1$new$);
  execute definition;
 end loop;
end
$migration$;

alter table private.room_type_catalog drop constraint if exists room_type_catalog_icon_check;
alter table private.room_type_catalog add constraint room_type_catalog_icon_check
 check (length(regexp_replace(icon, '[' || chr(65039) || chr(8205) || chr(8419) || chr(127995) || '-' || chr(127999) || ']', '', 'g')) = 1);
