-- Retire executable image features without deleting private images or audit rows.
-- This snapshot is idempotent and runs last on fresh and existing local stacks.
drop function if exists public.house_image_action(text,jsonb);
drop function if exists public.house_image_worker(text,jsonb);
drop function if exists private.house_image_action(text,jsonb);
drop function if exists private.house_image_worker(text,jsonb);

-- Prevent direct legacy SQL callers as well as the public Data API from changing
-- themes. Keep the underlying household JSON intact for a reviewed retention plan.
do $retire$
declare signature text; definition text;
begin
 foreach signature in array array['private.action_v1(text,jsonb)','private.action(text,jsonb)'] loop
  if to_regprocedure(signature) is not null then
   definition=replace(pg_get_functiondef(to_regprocedure(signature)), '"theme":"warm",', '');
   if position('feature_retired' in definition)=0 then
    definition=replace(definition, E'begin\n', E'begin\n if action=''theme'' then raise exception ''feature_retired''; end if;\n');
   end if;
   execute definition;
  end if;
 end loop;
end $retire$;

create or replace function public.household_action(action text,payload jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
begin
 if action='theme' then raise exception 'feature_retired'; end if;
 return private.action(action,payload)-'theme'-'customHouseImageId';
end $$;
create or replace function public.household_snapshot() returns jsonb
language sql security invoker set search_path='' as $$
 select private.snapshot()-'theme'-'customHouseImageId'
$$;
revoke all on function public.household_action(text,jsonb),public.household_snapshot() from public,anon;
grant execute on function public.household_action(text,jsonb),public.household_snapshot() to authenticated;
