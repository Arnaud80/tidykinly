-- Keep Auth metadata as the fallback when no language was explicitly chosen.
-- The preceding migration backfilled existing rows. Do not rewrite those values
-- here: a stored "fr" can be an explicit choice and must survive a replay.
alter table private.user_settings
 alter column language drop default,
 alter column language drop not null;

-- One resolver is shared by the UI, candidate generation and delivery claiming.
-- An explicit account choice wins, then a generated/stored delivery language is
-- preserved. Auth metadata is used only when neither value is available.
create or replace function private.notification_effective_language(
 p_user_id uuid,
 p_stored_language text,
 p_fallback text default null
) returns text
language sql stable security definer set search_path='' as $$
 select case
  when p_stored_language is not null then
   case when p_stored_language='en' then 'en' else 'fr' end
  when p_fallback is not null then
   case when p_fallback='en' then 'en' else 'fr' end
  else coalesce((
   select case when to_jsonb(u)->'raw_user_meta_data'->>'language'='en' then 'en' else 'fr' end
   from auth.users u where u.id=p_user_id
  ),'fr')
 end;
$$;

revoke all on function private.notification_effective_language(uuid,text,text) from public,anon,authenticated;

-- Patch the installed bodies without copying them into this incremental
-- migration. This keeps the original migration as the canonical schema source
-- and avoids introducing a second duplicated copy of the worker functions.
do $patch$
declare
 fn record;
 definition text;
 original text;
begin
 for fn in
  select p.oid,p.proname
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private'
   and p.proname in ('notification_preferences_get','worker_due_candidates','worker_save_generated','worker_claim_deliveries')
 loop
  definition=pg_get_functiondef(fn.oid);
  original=definition;
  definition=replace(definition,
   $old$coalesce(us.language,case when to_jsonb(u)->'raw_user_meta_data'->>'language'='en' then 'en' else 'fr' end)$old$,
   $new$private.notification_effective_language(u.id,us.language,null)$new$);
  if fn.proname='worker_save_generated' then
   definition=replace(definition,
    $old$case when coalesce(us.language,item->>'language','fr')='en' then 'en' else 'fr' end$old$,
    $new$private.notification_effective_language(u.id,us.language,item->>'language')$new$);
  elsif fn.proname='worker_claim_deliveries' then
   definition=replace(definition,
    $old$case when coalesce(delivery.current_language,delivery.language)='en' then 'en' else 'fr' end$old$,
    $new$private.notification_effective_language(delivery.user_id,delivery.current_language,delivery.language)$new$);
  end if;
  if definition is distinct from original then execute definition; end if;
 end loop;

 -- Fail closed rather than silently leaving an unrecognized function variant.
 if exists(
  select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private'
   and p.proname in ('notification_preferences_get','worker_due_candidates','worker_save_generated','worker_claim_deliveries')
   and position('private.notification_effective_language' in pg_get_functiondef(p.oid))=0
 ) then
  raise exception 'notification_language_patch_unrecognized';
 end if;
end $patch$;
