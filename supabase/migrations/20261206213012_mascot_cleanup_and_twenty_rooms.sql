-- Approved cleanup of retired illustration data; keep accounts and useful household data.
drop table if exists private.house_image_jobs;
drop table if exists private.house_image_budget;
update private.households set state=state-'theme'-'customHouseImageId'
where state ? 'theme' or state ? 'customHouseImageId';

-- Upgrade the existing room-action implementation without changing its row locks.
do $limit$
declare signature text; definition text;
begin
 foreach signature in array array['private.action_rooms_base(text,jsonb)','private.action(text,jsonb)'] loop
  if to_regprocedure(signature) is not null then
   definition=pg_get_functiondef(to_regprocedure(signature));
   definition=replace(definition, '))>=10 then raise exception ''room_limit''', '))>=20 then raise exception ''room_limit''');
   execute definition;
  end if;
 end loop;
end $limit$;
