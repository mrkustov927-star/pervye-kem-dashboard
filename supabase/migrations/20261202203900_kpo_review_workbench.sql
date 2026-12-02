set lock_timeout = '5s';

alter table public.kpo_specialist_records
  add column curator_action text not null default '' check (char_length(curator_action) <= 500),
  add column curator_share boolean not null default false;

create table public.kpo_specialist_history (
  id bigint generated always as identity primary key,
  record_id uuid not null,
  changed_at timestamptz not null default now(),
  actor uuid,
  change_kind text not null check (change_kind in ('insert','update','delete')),
  before_state jsonb,
  after_state jsonb
);
create index kpo_specialist_history_record_idx on public.kpo_specialist_history(record_id, id desc);
alter table public.kpo_specialist_history enable row level security;
revoke all on public.kpo_specialist_history from public, anon, authenticated;
grant select on public.kpo_specialist_history to authenticated;
create policy specialist_read_history on public.kpo_specialist_history for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'kpo_role') = 'municipal_specialist');

-- A separate projection: no source titles, post URLs, service notes, reasons, or scores.
create table public.kpo_curator_actions (
  record_id uuid primary key references public.kpo_specialist_records(id) on delete cascade,
  team_id uuid not null references public.kpo_specialist_teams(id) on delete cascade,
  task_number integer not null,
  action_text text not null check (char_length(action_text) between 1 and 500),
  updated_at timestamptz not null default now()
);
create index kpo_curator_actions_team_idx on public.kpo_curator_actions(team_id, updated_at desc);
alter table public.kpo_curator_actions enable row level security;
revoke all on public.kpo_curator_actions from public, anon, authenticated;
grant select on public.kpo_curator_actions to authenticated;
create policy assigned_curator_read_actions on public.kpo_curator_actions for select to authenticated
  using (
    (select auth.jwt()->'app_metadata'->>'kpo_role') = 'curator'
    and team_id::text = (select auth.jwt()->'app_metadata'->>'kpo_team_id')
  );

create schema if not exists kpo_internal;
revoke all on schema kpo_internal from public, anon, authenticated;

create function kpo_internal.protect_curator_action() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (old.team_id, old.task_number, old.category)
      is distinct from (new.team_id, new.task_number, new.category) then
    new.curator_share := false;
  end if;
  if new.status in ('excluded','support') or btrim(new.curator_action) = '' then
    new.curator_share := false;
  end if;
  return new;
end;
$$;
revoke all on function kpo_internal.protect_curator_action() from public, anon, authenticated;

create function kpo_internal.specialist_state(r public.kpo_specialist_records) returns jsonb
language sql immutable security invoker set search_path = ''
as $$
  select jsonb_build_object('status', r.status, 'team_id', r.team_id,
   'task_number', r.task_number, 'category', r.category, 'score', r.score,
   'reason', nullif(r.disposition_reason, ''));
$$;
revoke all on function kpo_internal.specialist_state(public.kpo_specialist_records) from public, anon, authenticated;

-- Writes only the internal audit trail and the explicitly published projection.
-- This trigger is not callable through the Data API and accepts no external arguments.
create function kpo_internal.after_specialist_review() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare previous jsonb; next_state jsonb;
begin
  if tg_op <> 'INSERT' then previous := kpo_internal.specialist_state(old); end if;
  if tg_op <> 'DELETE' then next_state := kpo_internal.specialist_state(new); end if;
  if previous is distinct from next_state then
    insert into public.kpo_specialist_history
      (record_id,actor,change_kind,before_state,after_state)
    values (coalesce(new.id,old.id),auth.uid(),lower(tg_op),previous,next_state);
  end if;
  if tg_op = 'DELETE' then return old; end if;

  if new.curator_share then
    insert into public.kpo_curator_actions(record_id,team_id,task_number,action_text,updated_at)
    values (new.id,new.team_id,new.task_number,btrim(new.curator_action),now())
    on conflict (record_id) do update set team_id=excluded.team_id,
      task_number=excluded.task_number,action_text=excluded.action_text,updated_at=excluded.updated_at
    where (kpo_curator_actions.team_id,kpo_curator_actions.task_number,kpo_curator_actions.action_text)
      is distinct from (excluded.team_id,excluded.task_number,excluded.action_text);
  else
    delete from public.kpo_curator_actions where record_id=new.id;
  end if;
  return new;
end;
$$;
revoke all on function kpo_internal.after_specialist_review() from public, anon, authenticated;

create trigger kpo_protect_curator_action
before insert or update on public.kpo_specialist_records
for each row execute function kpo_internal.protect_curator_action();

create trigger kpo_after_specialist_review
after insert or update or delete on public.kpo_specialist_records
for each row execute function kpo_internal.after_specialist_review();
