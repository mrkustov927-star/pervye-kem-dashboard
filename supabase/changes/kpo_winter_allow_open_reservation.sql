-- Applied through the managed Supabase migration history.
set lock_timeout='5s';

-- Public creation only; the legacy tables still deny anonymous reads and writes.
create or replace function kpo_winter_read.reserve(venue_name text, branch_name text, chosen_date date) returns text
language plpgsql volatile security definer set search_path='' as $$
declare venue_id uuid; branch_id uuid;
begin
 if venue_name is null or branch_name is null or length(venue_name)>140 or length(branch_name)>180
    or chosen_date is null or chosen_date not between date '2026-12-01' and date '2027-01-14' then
   return 'invalid';
 end if;
 select p.id into venue_id from public.kpo_winter_places p where p.name=venue_name and not p.is_demo;
 select t.id into branch_id from public.kpo_specialist_teams t where t.name=branch_name;
 if venue_id is null or branch_id is null then return 'invalid'; end if;
 insert into public.kpo_winter_bookings(place_id,team_id,visit_on,status)
 values(venue_id,branch_id,chosen_date,'reserved') on conflict(place_id) do nothing;
 if found then return 'reserved'; else return 'occupied'; end if;
end $$;
revoke all on function kpo_winter_read.reserve(text,text,date) from public, anon, authenticated;
grant execute on function kpo_winter_read.reserve(text,text,date) to anon, authenticated;
create or replace function public.kpo_winter_reserve(venue_name text, branch_name text, chosen_date date) returns text
language sql volatile security invoker set search_path='' as $$
 select kpo_winter_read.reserve(venue_name,branch_name,chosen_date);
$$;
revoke all on function public.kpo_winter_reserve(text,text,date) from public, anon, authenticated;
grant execute on function public.kpo_winter_reserve(text,text,date) to anon, authenticated;
notify pgrst, 'reload schema';
