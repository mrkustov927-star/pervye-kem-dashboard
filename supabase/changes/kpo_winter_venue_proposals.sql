-- Applied through the managed Supabase migration history.
set lock_timeout='5s';

create table public.kpo_winter_proposals(
 id uuid primary key default gen_random_uuid(),
 venue_name text not null check (char_length(venue_name) between 3 and 88),
 place_area text not null check (char_length(place_area) between 2 and 48),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 submitted_at timestamptz not null default now()
);
create unique index kpo_winter_proposals_pending_key
 on public.kpo_winter_proposals (lower(venue_name),lower(place_area)) where status='pending';
alter table public.kpo_winter_proposals enable row level security;
revoke all on public.kpo_winter_proposals from public, anon, authenticated;
grant select, update(status) on public.kpo_winter_proposals to authenticated;
create policy winter_specialist_read_proposals on public.kpo_winter_proposals for select to authenticated
 using ((select auth.jwt()->'app_metadata'->>'kpo_role')='municipal_specialist');
create policy winter_specialist_review_proposals on public.kpo_winter_proposals for update to authenticated
 using ((select auth.jwt()->'app_metadata'->>'kpo_role')='municipal_specialist' and status='pending')
 with check ((select auth.jwt()->'app_metadata'->>'kpo_role')='municipal_specialist' and status in ('approved','rejected'));

create function kpo_winter_read.propose(org_name text, locality text) returns text
language plpgsql volatile security definer set search_path='' as $$
declare
 org text:=btrim(regexp_replace(coalesce(org_name,''),'[[:space:]]+',' ','g'));
 area text:=btrim(regexp_replace(coalesce(locality,''),'[[:space:]]+',' ','g'));
begin
 if char_length(org) not between 3 and 88 or char_length(area) not between 2 and 48
  or org !~ '^[[:alnum:]А-Яа-яЁё .,/()№«»"–—&+''-]+$'
  or area !~ '^[[:alpha:]А-Яа-яЁё .–—-]+$' or org !~ '[[:alpha:]А-Яа-яЁё]'
  or org ~ '[0-9]{7,}' then return 'invalid'; end if;
 if exists(select 1 from public.kpo_winter_places p where lower(btrim(p.name))=lower(org||' ('||area||')')) then return 'listed'; end if;
 insert into public.kpo_winter_proposals(venue_name,place_area)
 values(org,area) on conflict (lower(venue_name),lower(place_area)) where status='pending' do nothing;
 if found then return 'submitted'; else return 'pending'; end if;
end $$;
revoke all on function kpo_winter_read.propose(text,text) from public, anon, authenticated;
grant execute on function kpo_winter_read.propose(text,text) to anon, authenticated;
create function public.kpo_winter_propose(org_name text, locality text) returns text
language sql volatile security invoker set search_path='' as $$
 select kpo_winter_read.propose(org_name,locality);
$$;
revoke all on function public.kpo_winter_propose(text,text) from public, anon, authenticated;
grant execute on function public.kpo_winter_propose(text,text) to anon, authenticated;

create function public.kpo_winter_review_proposal(proposal_id uuid, decision text) returns text
language plpgsql volatile security invoker set search_path='' as $$
declare org text; area text;
begin
 if auth.uid() is null or (auth.jwt()->'app_metadata'->>'kpo_role') is distinct from 'municipal_specialist'
  or decision is null or decision not in ('approved','rejected') then return 'denied'; end if;
 update public.kpo_winter_proposals set status=decision where id=proposal_id and status='pending'
 returning venue_name,place_area into org,area;
 if not found then return 'gone'; end if;
 if decision='approved' then
  insert into public.kpo_winter_places(name) values(org||' ('||area||')')
  on conflict (lower(btrim(name))) do nothing;
 end if;
 return decision;
end $$;
revoke all on function public.kpo_winter_review_proposal(uuid,text) from public, anon, authenticated;
grant execute on function public.kpo_winter_review_proposal(uuid,text) to authenticated;
notify pgrst,'reload schema';
