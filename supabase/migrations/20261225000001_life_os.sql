-- Life OS foundations: areas of life, daily check-in metrics and reviews.
--
--   1. life_areas      — the ongoing parts of a life (Health, Money, Work...).
--                        Projects, goals, habits, tasks and notes can belong to one.
--   2. metrics         — what the daily check-in records (mood, energy, sleep...).
--      metric_entries  — one value per metric per day.
--   3. reviews         — weekly / monthly / quarterly reviews with a 1-10 score
--                        per area and the decisions that came out of them.
--   4. seed_life_defaults(ws) — creates the default areas and metrics once.
--
-- Everything is workspace-scoped and guarded by is_workspace_member(), like the
-- rest of the schema.

-- ============================================================
-- LIFE AREAS
-- ============================================================

create table public.life_areas (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 60),
  icon          text not null default 'circle',
  color         text,
  description   text,
  position      integer not null default 0,
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, name)
);

create index life_areas_workspace_idx on public.life_areas (workspace_id, position);

alter table public.projects add column if not exists area_id uuid references public.life_areas (id) on delete set null;
alter table public.goals    add column if not exists area_id uuid references public.life_areas (id) on delete set null;
alter table public.habits   add column if not exists area_id uuid references public.life_areas (id) on delete set null;
alter table public.tasks    add column if not exists area_id uuid references public.life_areas (id) on delete set null;
alter table public.notes    add column if not exists area_id uuid references public.life_areas (id) on delete set null;

create index if not exists projects_area_idx on public.projects (area_id) where area_id is not null;
create index if not exists goals_area_idx    on public.goals (area_id)    where area_id is not null;
create index if not exists habits_area_idx   on public.habits (area_id)   where area_id is not null;
create index if not exists tasks_area_idx    on public.tasks (area_id)    where area_id is not null;
create index if not exists notes_area_idx    on public.notes (area_id)    where area_id is not null;

-- An item may only point at an area of its own workspace.
create or replace function public.check_area_workspace()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.area_id is not null and not exists (
    select 1 from public.life_areas a
    where a.id = new.area_id and a.workspace_id = new.workspace_id
  ) then
    raise exception 'area belongs to another workspace' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger projects_check_area before insert or update of area_id on public.projects
  for each row execute procedure public.check_area_workspace();
create trigger goals_check_area before insert or update of area_id on public.goals
  for each row execute procedure public.check_area_workspace();
create trigger habits_check_area before insert or update of area_id on public.habits
  for each row execute procedure public.check_area_workspace();
create trigger tasks_check_area before insert or update of area_id on public.tasks
  for each row execute procedure public.check_area_workspace();
create trigger notes_check_area before insert or update of area_id on public.notes
  for each row execute procedure public.check_area_workspace();

-- ============================================================
-- METRICS (daily check-in)
-- ============================================================

create type public.metric_kind as enum ('scale', 'number', 'duration', 'boolean');

create table public.metrics (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  key           text not null check (key ~ '^[a-z][a-z0-9_]{0,39}$'),
  label         text not null,
  kind          public.metric_kind not null default 'number',
  unit          text,
  min_value     numeric,
  max_value     numeric,
  area_id       uuid references public.life_areas (id) on delete set null,
  position      integer not null default 0,
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  unique (workspace_id, key)
);

create table public.metric_entries (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  metric_id     uuid not null references public.metrics (id) on delete cascade,
  date          date not null,
  value         numeric not null,
  note          text,
  created_by    uuid references public.users (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (metric_id, date)
);

create index metric_entries_ws_date_idx on public.metric_entries (workspace_id, date desc);

-- ============================================================
-- REVIEWS
-- ============================================================

create type public.review_period as enum ('week', 'month', 'quarter');

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  period        public.review_period not null,
  period_start  date not null,
  -- { "<area_id>": { "score": 1-10, "note": "..." } }
  area_scores   jsonb not null default '{}'::jsonb,
  -- { "went_well": "...", "didnt": "...", "change": "..." }
  answers       jsonb not null default '{}'::jsonb,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, period, period_start)
);

-- ============================================================
-- RLS + GRANTS
-- ============================================================

alter table public.life_areas     enable row level security;
alter table public.metrics        enable row level security;
alter table public.metric_entries enable row level security;
alter table public.reviews        enable row level security;

create policy "members manage life areas" on public.life_areas for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "members manage metrics" on public.metrics for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "members manage metric entries" on public.metric_entries for all
  using (public.is_workspace_member(workspace_id))
  with check (
    public.is_workspace_member(workspace_id)
    and exists (
      select 1 from public.metrics m
      where m.id = metric_id and m.workspace_id = metric_entries.workspace_id
    )
  );

create policy "members manage reviews" on public.reviews for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

grant select, insert, update, delete on public.life_areas, public.metrics,
  public.metric_entries, public.reviews to authenticated;

-- ============================================================
-- DEFAULTS
-- ============================================================

-- Create the starter areas and check-in metrics for a workspace. Idempotent,
-- and runs as the caller so RLS still applies.
create or replace function public.seed_life_defaults(ws uuid)
returns void
language plpgsql
security invoker set search_path = public
as $$
begin
  if not public.is_workspace_member(ws) then
    raise exception 'not a member of this workspace' using errcode = '42501';
  end if;

  if not exists (select 1 from public.life_areas where workspace_id = ws) then
    insert into public.life_areas (workspace_id, name, icon, color, position, description) values
      (ws, 'Health',        'heart-pulse',  '#ef4444', 0, 'Body, sleep, movement, food'),
      (ws, 'Mind',          'brain',        '#8b5cf6', 1, 'Mood, stress, focus, reflection'),
      (ws, 'Work',          'briefcase',    '#3b82f6', 2, 'Career and the things you ship'),
      (ws, 'Money',         'wallet',       '#22c55e', 3, 'Income, spending, saving'),
      (ws, 'Relationships', 'users',        '#ec4899', 4, 'Family, friends, partner'),
      (ws, 'Learning',      'graduation-cap','#eab308', 5, 'Skills, books, courses'),
      (ws, 'Home',          'home',         '#f97316', 6, 'Chores, admin, errands'),
      (ws, 'Fun & rest',    'sun',          '#06b6d4', 7, 'Hobbies, play, recovery')
    on conflict (workspace_id, name) do nothing;
  end if;

  insert into public.metrics (workspace_id, key, label, kind, unit, min_value, max_value, position) values
    (ws, 'mood',     'Mood',     'scale',    null,    1, 9,   0),
    (ws, 'energy',   'Energy',   'scale',    null,    1, 9,   1),
    (ws, 'sleep',    'Sleep',    'duration', 'h',     0, 16,  2),
    (ws, 'exercise', 'Exercise', 'duration', 'min',   0, 600, 3)
  on conflict (workspace_id, key) do nothing;
end;
$$;

grant execute on function public.seed_life_defaults(uuid) to authenticated;

notify pgrst, 'reload schema';
