-- Applied through the managed Supabase migration history.
set lock_timeout='5s';
-- This schema must not be included in the PostgREST exposed schemas.
create schema if not exists kpo_winter_read;
revoke all on schema kpo_winter_read from public, anon, authenticated;
grant usage on schema kpo_winter_read to anon, authenticated;

-- The only privileged read returns names and a boolean; no booking owner,
-- booking IDs, dates, user data or contacts are included.
create or replace function kpo_winter_read.choices() returns jsonb
language sql stable security definer set search_path='' as $$
select jsonb_build_object(
 'places',coalesce((select jsonb_agg(jsonb_build_object('name',p.name,'occupied',exists(select 1 from public.kpo_winter_bookings b where b.place_id=p.id)) order by p.name) from public.kpo_winter_places p where not p.is_demo),'[]'::jsonb),
 'teams',coalesce((select jsonb_agg(t.name order by t.name) from public.kpo_specialist_teams t),'[]'::jsonb),
 'my_team',case when auth.uid() is not null and auth.jwt()->'app_metadata'->>'kpo_role'='curator' then (select t.name from public.kpo_specialist_teams t where t.id::text = auth.jwt()->'app_metadata'->>'kpo_team_id') end
);
$$;
revoke all on function kpo_winter_read.choices() from public, anon, authenticated;
grant execute on function kpo_winter_read.choices() to anon, authenticated;
create or replace function public.kpo_winter_choices() returns jsonb
language sql stable security invoker set search_path='' as $$
 select kpo_winter_read.choices();
$$;
revoke all on function public.kpo_winter_choices() from public, anon, authenticated;
grant execute on function public.kpo_winter_choices() to anon, authenticated;
notify pgrst, 'reload schema';
