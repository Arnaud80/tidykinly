-- Own-profile edits and owner-only household renaming never accept target member IDs.
create or replace function private.account_profile(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m private.memberships; s jsonb; first_name text; household_name text;
begin
 if auth.uid() is null then raise exception 'unauthenticated'; end if;
 select * into m from private.memberships where user_id=auth.uid();
 if not found then raise exception 'not_member'; end if;
 if jsonb_typeof(payload->'firstName') is distinct from 'string' then raise exception 'invalid_name'; end if;
 first_name=trim(payload->>'firstName');
 if length(first_name) not between 1 and 60 then raise exception 'invalid_name'; end if;
 if payload ? 'householdName' then
  if m.role<>'owner' then raise exception 'forbidden'; end if;
  if jsonb_typeof(payload->'householdName') is distinct from 'string' then raise exception 'invalid_name'; end if;
  household_name=trim(payload->>'householdName');
  if length(household_name) not between 1 and 80 then raise exception 'invalid_name'; end if;
 end if;
 select state into s from private.households where id=m.household_id for update;
 s=jsonb_set(s,'{members}',(select jsonb_agg(case when x->>'id'=m.id::text then x||jsonb_build_object('name',first_name,'avatar',upper(left(first_name,1))) else x end order by ordinal)
  from jsonb_array_elements(s->'members') with ordinality as members(x,ordinal)));
 if household_name is not null then s=jsonb_set(s,'{name}',to_jsonb(household_name)); end if;
 update private.households set state=s where id=m.household_id;
 return private.snapshot()-'theme'-'customHouseImageId';
end $$;
revoke all on function private.account_profile(jsonb) from public,anon;
grant execute on function private.account_profile(jsonb) to authenticated;
create or replace function public.account_profile(payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select private.account_profile(payload) $$;
revoke all on function public.account_profile(jsonb) from public,anon;
grant execute on function public.account_profile(jsonb) to authenticated;
