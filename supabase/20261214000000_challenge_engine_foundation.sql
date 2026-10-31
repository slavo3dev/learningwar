-- Phase 01 foundation only. Writes remain disabled until authorized,
-- transactional challenge operations are implemented and tested.

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 5000),
  objective text not null check (char_length(btrim(objective)) between 1 and 1000),
  category text not null check (category in ('mind', 'discipline', 'body', 'hybrid')),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'active', 'paused', 'completed', 'archived')),
  start_date date not null check (start_date between date '0001-01-01' and date '9999-12-31'),
  duration_days integer not null check (duration_days > 0),
  timezone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (duration_days::bigint <= (date '9999-12-31' - start_date)::bigint + 1)
);

create table public.challenge_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  target_value numeric not null,
  unit text not null check (char_length(btrim(unit)) between 1 and 100),
  created_at timestamptz not null default now(),
  foreign key (challenge_id, user_id)
    references public.challenges (id, user_id) on delete cascade
);

create table public.challenge_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  milestone_date date not null,
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  foreign key (challenge_id, user_id)
    references public.challenges (id, user_id) on delete cascade
);

-- A routine revision has its own ID. Existing occurrences retain the revision
-- and snapshots they were created with when a future schedule is edited.
create table public.challenge_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge_id uuid not null,
  lineage_id uuid not null default gen_random_uuid(),
  revision integer not null default 1 check (revision > 0),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  category text not null check (category in ('mind', 'discipline', 'body', 'hybrid')),
  estimated_minutes integer not null check (estimated_minutes >= 0),
  required boolean not null default true,
  start_date date not null,
  end_date date not null,
  frequency text not null check (frequency in ('daily', 'weekly')),
  weekdays smallint[] not null default '{}',
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  unique (id, user_id, challenge_id, lineage_id),
  unique (user_id, challenge_id, lineage_id, revision),
  foreign key (challenge_id, user_id)
    references public.challenges (id, user_id) on delete cascade,
  check (start_date <= end_date),
  check (array_position(weekdays, null) is null),
  check (
    (frequency = 'daily' and cardinality(weekdays) = 0)
    or (frequency = 'weekly' and cardinality(weekdays) between 1 and 7
        and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[])
  )
);

create table public.challenge_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge_id uuid not null,
  routine_id uuid not null,
  lineage_id uuid not null,
  occurrence_date date not null,
  assigned_date date not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  category text not null check (category in ('mind', 'discipline', 'body', 'hybrid')),
  estimated_minutes integer not null check (estimated_minutes >= 0),
  required boolean not null,
  notes text not null default '' check (char_length(notes) <= 5000),
  status text not null default 'pending' check (status in ('pending', 'completed', 'partial', 'skipped', 'rescheduled', 'planned_rest')),
  actual_minutes integer check (actual_minutes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (challenge_id, lineage_id, occurrence_date),
  foreign key (routine_id, user_id, challenge_id, lineage_id)
    references public.challenge_routines (id, user_id, challenge_id, lineage_id) on delete cascade
);

create table public.challenge_task_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  task_id uuid not null,
  idempotency_key uuid not null,
  status text not null check (status in ('pending', 'completed', 'partial', 'skipped', 'rescheduled', 'planned_rest')),
  assigned_date date not null,
  actual_minutes integer check (actual_minutes >= 0),
  recorded_at timestamptz not null default now(),
  unique (user_id, idempotency_key),
  foreign key (task_id, user_id)
    references public.challenge_tasks (id, user_id) on delete cascade
);

create index challenge_user_dates_idx on public.challenges (user_id, start_date);
create index challenge_goal_user_idx on public.challenge_goals (user_id, challenge_id);
create index challenge_milestone_user_date_idx on public.challenge_milestones (user_id, milestone_date);
create index challenge_routine_user_idx on public.challenge_routines (user_id, challenge_id);
create index challenge_task_user_date_idx on public.challenge_tasks (user_id, assigned_date);
create index challenge_task_event_user_idx on public.challenge_task_events (user_id, task_id, recorded_at);

alter table public.challenges enable row level security;
alter table public.challenge_goals enable row level security;
alter table public.challenge_milestones enable row level security;
alter table public.challenge_routines enable row level security;
alter table public.challenge_tasks enable row level security;
alter table public.challenge_task_events enable row level security;

create policy challenges_read_own on public.challenges for select to authenticated using (auth.uid() = user_id);
create policy challenge_goals_read_own on public.challenge_goals for select to authenticated using (auth.uid() = user_id);
create policy challenge_milestones_read_own on public.challenge_milestones for select to authenticated using (auth.uid() = user_id);
create policy challenge_routines_read_own on public.challenge_routines for select to authenticated using (auth.uid() = user_id);
create policy challenge_tasks_read_own on public.challenge_tasks for select to authenticated using (auth.uid() = user_id);
create policy challenge_task_events_read_own on public.challenge_task_events for select to authenticated using (auth.uid() = user_id);

revoke all on public.challenges, public.challenge_goals, public.challenge_milestones,
  public.challenge_routines, public.challenge_tasks, public.challenge_task_events
  from public, anon, authenticated;
grant select on public.challenges, public.challenge_goals, public.challenge_milestones,
  public.challenge_routines, public.challenge_tasks, public.challenge_task_events
  to authenticated;
