-- Applied to the existing KPO database through its managed migration history.
set lock_timeout = '5s';

create table public.kpo_winter_places (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 140),
  is_demo boolean not null default false
);
create unique index kpo_winter_places_name_key on public.kpo_winter_places (lower(btrim(name)));

create table public.kpo_winter_bookings (
  place_id uuid primary key references public.kpo_winter_places(id) on delete restrict,
  team_id uuid not null default (nullif(auth.jwt()->'app_metadata'->>'kpo_team_id','')::uuid) references public.kpo_specialist_teams(id) on delete restrict,
  team_name text not null,
  visit_on date not null check (visit_on between date '2026-12-01' and date '2027-01-14'),
  status text not null default 'reserved' check (status in ('reserved','agreed','done')),
  post_url text,
  constraint kpo_winter_post_status check (
    (status = 'done' and post_url is not null and char_length(post_url) <= 250
     and post_url ~ '^https://(vk[.]ru|vk[.]com)/(wall-?[0-9]+_[0-9]+|[^/?#]+[?]w=wall-?[0-9]+_[0-9]+)$')
    or (status <> 'done' and post_url is null)
  )
);

alter table public.kpo_winter_places enable row level security;
alter table public.kpo_winter_bookings enable row level security;
revoke all on public.kpo_winter_places, public.kpo_winter_bookings from public, anon, authenticated;
grant select on public.kpo_winter_places, public.kpo_winter_bookings to authenticated;
grant insert (name) on public.kpo_winter_places to authenticated;
grant update (name) on public.kpo_winter_places to authenticated;
grant insert (place_id, team_id, visit_on, status, post_url) on public.kpo_winter_bookings to authenticated;
grant update (team_id, visit_on, status, post_url) on public.kpo_winter_bookings to authenticated;
grant delete on public.kpo_winter_bookings to authenticated;

create policy winter_read_places on public.kpo_winter_places for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist'
 or ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
 and (select auth.jwt()->'app_metadata'->>'kpo_team_id') is not null));
create policy winter_add_places on public.kpo_winter_places for insert to authenticated
with check ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist');
create policy winter_edit_places on public.kpo_winter_places for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist')
with check ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist');

create policy winter_read_bookings on public.kpo_winter_bookings for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist'
 or ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
 and (select auth.jwt()->'app_metadata'->>'kpo_team_id') is not null));
create policy winter_add_bookings on public.kpo_winter_bookings for insert to authenticated
with check ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist'
 or ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
 and team_id::text = (select auth.jwt()->'app_metadata'->>'kpo_team_id')));
create policy winter_edit_bookings on public.kpo_winter_bookings for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist'
 or ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
 and team_id::text = (select auth.jwt()->'app_metadata'->>'kpo_team_id')))
with check ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist'
 or ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
 and team_id::text = (select auth.jwt()->'app_metadata'->>'kpo_team_id')));
create policy winter_release_bookings on public.kpo_winter_bookings for delete to authenticated
using ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist'
 or ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
 and team_id::text = (select auth.jwt()->'app_metadata'->>'kpo_team_id')));

-- Derive the shared primary-branch name from the restricted team registry.
-- This trigger is not exposed as an API and cannot be called by client roles.
create function kpo_internal.winter_team_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 select t.name into new.team_name from public.kpo_specialist_teams t where t.id = new.team_id;
 return new;
end $$;
revoke all on function kpo_internal.winter_team_name() from public, anon, authenticated;
create trigger winter_team_name before insert or update on public.kpo_winter_bookings
for each row execute function kpo_internal.winter_team_name();

insert into public.kpo_winter_places(name,is_demo)
values ('Учебная площадка: приёмная',true), ('Учебная площадка: дежурная служба',true);
