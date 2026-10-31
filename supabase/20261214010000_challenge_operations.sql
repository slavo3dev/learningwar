-- Authenticated mutations are restricted to these transactional operations.
-- Direct table writes remain revoked.

create table public.challenge_create_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key uuid not null,
  payload jsonb not null,
  challenge_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, idempotency_key),
  foreign key (challenge_id, user_id)
    references public.challenges (id, user_id) on delete cascade
);
alter table public.challenge_create_requests enable row level security;
revoke all on public.challenge_create_requests from public, anon, authenticated;

create table public.challenge_status_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge_id uuid not null,
  idempotency_key uuid not null,
  previous_status text not null check (previous_status in ('draft', 'scheduled', 'active', 'paused', 'completed', 'archived')),
  status text not null check (status in ('draft', 'scheduled', 'active', 'paused', 'completed', 'archived')),
  recorded_at timestamptz not null default now(),
  unique (user_id, idempotency_key),
  foreign key (challenge_id, user_id)
    references public.challenges (id, user_id) on delete cascade
);
alter table public.challenge_status_events enable row level security;
create policy challenge_status_events_read_own on public.challenge_status_events
  for select to authenticated using (auth.uid() = user_id);
create index challenge_status_event_user_idx
  on public.challenge_status_events (user_id, challenge_id, recorded_at);
revoke all on public.challenge_status_events from public, anon, authenticated;
grant select on public.challenge_status_events to authenticated;

create function public.create_challenge(
  p_idempotency_key uuid,
  p_payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.challenge_create_requests%rowtype;
  v_challenge_id uuid;
  v_start date;
  v_end date;
  v_duration integer;
  v_timezone text;
  v_goals jsonb;
  v_milestones jsonb;
  v_routines jsonb;
  v_item jsonb;
  v_routine_start date;
  v_routine_end date;
  v_weekdays smallint[];
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_idempotency_key is null or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'An idempotency key and challenge object are required' using errcode = '22023';
  end if;
  if pg_column_size(p_payload) > 131072 then
    raise exception 'Challenge payload is too large' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':create:' || p_idempotency_key::text, 0));
  select * into v_existing from public.challenge_create_requests
    where user_id = v_user_id and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.payload is distinct from p_payload then
      raise exception 'Idempotency key already used with a different payload' using errcode = '22023';
    end if;
    return v_existing.challenge_id;
  end if;

  if coalesce(p_payload->>'start_date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or jsonb_typeof(p_payload->'duration_days') is distinct from 'number'
     or coalesce(p_payload->>'duration_days', '') !~ '^[0-9]+$' then
    raise exception 'A valid start date and positive whole-day duration are required' using errcode = '22023';
  end if;
  v_start := (p_payload->>'start_date')::date;
  v_duration := (p_payload->>'duration_days')::integer;
  if v_start < date '0001-01-01' or v_start > date '9999-12-31'
     or v_duration < 1 or v_duration::bigint > (date '9999-12-31' - v_start)::bigint + 1 then
    raise exception 'Challenge dates are outside the supported range' using errcode = '22023';
  end if;
  v_end := v_start + (v_duration - 1);
  v_timezone := p_payload->>'timezone';
  if v_timezone is null
     or (v_timezone <> 'UTC' and position('/' in v_timezone) = 0)
     or not exists (select 1 from pg_catalog.pg_timezone_names where name = v_timezone) then
    raise exception 'A valid IANA time zone is required' using errcode = '22023';
  end if;

  v_goals := coalesce(p_payload->'goals', '[]'::jsonb);
  v_milestones := coalesce(p_payload->'milestones', '[]'::jsonb);
  v_routines := coalesce(p_payload->'routines', '[]'::jsonb);
  if jsonb_typeof(v_goals) is distinct from 'array'
     or jsonb_typeof(v_milestones) is distinct from 'array'
     or jsonb_typeof(v_routines) is distinct from 'array' then
    raise exception 'Goals, milestones, and routines must be arrays' using errcode = '22023';
  end if;
  if jsonb_array_length(v_goals) > 100 or jsonb_array_length(v_milestones) > 100
     or jsonb_array_length(v_routines) > 100 then
    raise exception 'At most 100 goals, milestones, or routines are allowed per request' using errcode = '22023';
  end if;

  insert into public.challenges (user_id, name, description, objective, category, start_date, duration_days, timezone)
  values (v_user_id, p_payload->>'name', coalesce(p_payload->>'description', ''),
    p_payload->>'objective', p_payload->>'category', v_start, v_duration, v_timezone)
  returning id into v_challenge_id;

  for v_item in select value from jsonb_array_elements(v_goals) loop
    if jsonb_typeof(v_item) is distinct from 'object'
       or jsonb_typeof(v_item->'target_value') is distinct from 'number' then
      raise exception 'Each goal needs a numeric target' using errcode = '22023';
    end if;
    insert into public.challenge_goals (user_id, challenge_id, name, target_value, unit)
    values (v_user_id, v_challenge_id, v_item->>'name', (v_item->>'target_value')::numeric, v_item->>'unit');
  end loop;

  for v_item in select value from jsonb_array_elements(v_milestones) loop
    if jsonb_typeof(v_item) is distinct from 'object'
       or coalesce(v_item->>'milestone_date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      raise exception 'Each milestone needs a valid date' using errcode = '22023';
    end if;
    if (v_item->>'milestone_date')::date not between v_start and v_end then
      raise exception 'Milestone date must be within the challenge' using errcode = '22023';
    end if;
    insert into public.challenge_milestones (user_id, challenge_id, name, milestone_date, notes)
    values (v_user_id, v_challenge_id, v_item->>'name', (v_item->>'milestone_date')::date,
      coalesce(v_item->>'notes', ''));
  end loop;

  for v_item in select value from jsonb_array_elements(v_routines) loop
    if jsonb_typeof(v_item) is distinct from 'object'
       or coalesce(v_item->>'start_date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       or coalesce(v_item->>'end_date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       or jsonb_typeof(v_item->'estimated_minutes') is distinct from 'number'
       or coalesce(v_item->>'estimated_minutes', '') !~ '^[0-9]+$'
       or jsonb_typeof(v_item->'required') is distinct from 'boolean'
       or jsonb_typeof(v_item->'weekdays') is distinct from 'array' then
      raise exception 'Routine dates, minutes, required flag, and weekdays are required' using errcode = '22023';
    end if;
    v_routine_start := (v_item->>'start_date')::date;
    v_routine_end := (v_item->>'end_date')::date;
    if v_routine_start < v_start or v_routine_end > v_end or v_routine_start > v_routine_end then
      raise exception 'Routine dates must be within the challenge' using errcode = '22023';
    end if;
    if exists (
      select 1 from jsonb_array_elements(v_item->'weekdays') as d(value)
      where jsonb_typeof(d.value) is distinct from 'number'
         or d.value::text !~ '^[0-6]$'
    ) then
      raise exception 'Weekdays must be integers from 0 to 6' using errcode = '22023';
    end if;
    select coalesce(array_agg(value::smallint order by value::smallint), '{}'::smallint[])
      into v_weekdays from jsonb_array_elements_text(v_item->'weekdays');
    if cardinality(v_weekdays) <> (select count(distinct d) from unnest(v_weekdays) as d) then
      raise exception 'Weekdays must be unique' using errcode = '22023';
    end if;
    insert into public.challenge_routines
      (user_id, challenge_id, name, category, estimated_minutes, required,
       start_date, end_date, frequency, weekdays, notes)
    values (v_user_id, v_challenge_id, v_item->>'name', v_item->>'category',
      (v_item->>'estimated_minutes')::integer, (v_item->>'required')::boolean,
      v_routine_start, v_routine_end, v_item->>'frequency', v_weekdays,
      coalesce(v_item->>'notes', ''));
  end loop;

  insert into public.challenge_create_requests (user_id, idempotency_key, payload, challenge_id)
  values (v_user_id, p_idempotency_key, p_payload, v_challenge_id);
  return v_challenge_id;
end;
$$;

create function public.set_challenge_status(
  p_challenge_id uuid,
  p_idempotency_key uuid,
  p_status text
)
returns public.challenge_status_events
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_challenge public.challenges%rowtype;
  v_event public.challenge_status_events%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_challenge_id is null or p_idempotency_key is null or p_status is null
     or p_status not in ('draft', 'scheduled', 'active', 'paused', 'completed', 'archived') then
    raise exception 'Invalid challenge status update' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':status:' || p_idempotency_key::text, 0));
  select * into v_event from public.challenge_status_events
    where user_id = v_user_id and idempotency_key = p_idempotency_key;
  if found then
    if v_event.challenge_id is distinct from p_challenge_id or v_event.status is distinct from p_status then
      raise exception 'Idempotency key already used with a different payload' using errcode = '22023';
    end if;
    return v_event;
  end if;
  select * into v_challenge from public.challenges
    where id = p_challenge_id and user_id = v_user_id for update;
  if not found then
    raise exception 'Challenge not found' using errcode = 'P0002';
  end if;
  if not (
    (v_challenge.status = 'draft' and p_status in ('scheduled', 'active', 'archived'))
    or (v_challenge.status = 'scheduled' and p_status in ('draft', 'active', 'paused', 'archived'))
    or (v_challenge.status = 'active' and p_status in ('paused', 'completed', 'archived'))
    or (v_challenge.status = 'paused' and p_status in ('scheduled', 'active', 'completed', 'archived'))
    or (v_challenge.status = 'completed' and p_status in ('active', 'archived'))
    or (v_challenge.status = 'archived' and p_status in ('draft', 'scheduled', 'active', 'paused', 'completed'))
  ) then
    raise exception 'Challenge status transition is not allowed' using errcode = '22023';
  end if;

  update public.challenges set status = p_status, updated_at = clock_timestamp()
    where id = v_challenge.id and user_id = v_user_id;
  insert into public.challenge_status_events
    (user_id, challenge_id, idempotency_key, previous_status, status, recorded_at)
  values (v_user_id, v_challenge.id, p_idempotency_key, v_challenge.status, p_status, clock_timestamp())
  returning * into v_event;
  return v_event;
end;
$$;

create function public.generate_challenge_tasks(
  p_routine_id uuid,
  p_start_date date,
  p_end_date date
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_routine public.challenge_routines%rowtype;
  v_challenge public.challenges%rowtype;
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_routine_id is null or p_start_date is null or p_end_date is null
     or not isfinite(p_start_date) or not isfinite(p_end_date)
     or p_start_date < date '0001-01-01' or p_end_date > date '9999-12-31'
     or p_end_date < p_start_date or p_end_date - p_start_date > 365 then
    raise exception 'Generation window must be between 1 and 366 valid days' using errcode = '22023';
  end if;
  select c.* into v_challenge
    from public.challenges c
    join public.challenge_routines r on r.challenge_id = c.id and r.user_id = c.user_id
    where r.id = p_routine_id and c.user_id = v_user_id
    for update of c;
  if not found then
    raise exception 'Routine not found' using errcode = 'P0002';
  end if;
  if v_challenge.status in ('completed', 'archived') then
    raise exception 'Cannot generate tasks for a completed or archived challenge' using errcode = '22023';
  end if;
  select * into v_routine from public.challenge_routines
    where id = p_routine_id and user_id = v_user_id;

  insert into public.challenge_tasks
    (user_id, challenge_id, routine_id, lineage_id, occurrence_date, assigned_date,
     name, category, estimated_minutes, required, notes)
  select v_user_id, v_challenge.id, v_routine.id, v_routine.lineage_id, d.day, d.day,
    v_routine.name, v_routine.category, v_routine.estimated_minutes, v_routine.required, v_routine.notes
  from (
    select p_start_date + n as day from generate_series(0, p_end_date - p_start_date) as n
  ) d
  where d.day between v_routine.start_date and v_routine.end_date
    and d.day between v_challenge.start_date and v_challenge.start_date + (v_challenge.duration_days - 1)
    and (v_routine.frequency = 'daily' or extract(dow from d.day)::smallint = any(v_routine.weekdays))
  on conflict (challenge_id, lineage_id, occurrence_date) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

create function public.record_challenge_task(
  p_task_id uuid,
  p_idempotency_key uuid,
  p_status text,
  p_assigned_date date,
  p_actual_minutes integer
)
returns public.challenge_task_events
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_event public.challenge_task_events%rowtype;
  v_task public.challenge_tasks%rowtype;
  v_challenge public.challenges%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_task_id is null or p_idempotency_key is null or p_status is null
     or p_status not in ('pending', 'completed', 'partial', 'skipped', 'rescheduled', 'planned_rest')
     or p_assigned_date is null or not isfinite(p_assigned_date)
     or (p_actual_minutes is not null and p_actual_minutes < 0) then
    raise exception 'Invalid task update' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':task:' || p_idempotency_key::text, 0));
  select * into v_event from public.challenge_task_events
    where user_id = v_user_id and idempotency_key = p_idempotency_key;
  if found then
    if v_event.task_id is distinct from p_task_id or v_event.status is distinct from p_status
       or v_event.assigned_date is distinct from p_assigned_date
       or v_event.actual_minutes is distinct from p_actual_minutes then
      raise exception 'Idempotency key already used with a different payload' using errcode = '22023';
    end if;
    return v_event;
  end if;

  select c.* into v_challenge
    from public.challenges c
    join public.challenge_tasks t on t.challenge_id = c.id and t.user_id = c.user_id
    where t.id = p_task_id and c.user_id = v_user_id
    for update of c;
  if not found then
    raise exception 'Task not found' using errcode = 'P0002';
  end if;
  if v_challenge.status not in ('scheduled', 'active', 'paused') then
    raise exception 'Task updates require a scheduled, active, or paused challenge' using errcode = '22023';
  end if;
  select * into v_task from public.challenge_tasks
    where id = p_task_id and user_id = v_user_id for update;
  if not found then
    raise exception 'Task not found' using errcode = 'P0002';
  end if;
  if p_assigned_date not between v_challenge.start_date and v_challenge.start_date + (v_challenge.duration_days - 1) then
    raise exception 'Task date must be within the challenge' using errcode = '22023';
  end if;
  if p_status = 'rescheduled' and p_assigned_date = v_task.assigned_date then
    raise exception 'Rescheduling requires a different date' using errcode = '22023';
  end if;
  if p_status <> 'rescheduled' and p_assigned_date <> v_task.assigned_date then
    raise exception 'Use rescheduled status to change the task date' using errcode = '22023';
  end if;

  update public.challenge_tasks
    set status = p_status, assigned_date = p_assigned_date,
        actual_minutes = p_actual_minutes, updated_at = clock_timestamp()
    where id = v_task.id and user_id = v_user_id;
  insert into public.challenge_task_events
    (user_id, task_id, idempotency_key, status, assigned_date, actual_minutes, recorded_at)
  values (v_user_id, v_task.id, p_idempotency_key, p_status, p_assigned_date, p_actual_minutes, clock_timestamp())
  returning * into v_event;
  return v_event;
end;
$$;

revoke all on function public.create_challenge(uuid, jsonb) from public, anon;
revoke all on function public.set_challenge_status(uuid, uuid, text) from public, anon;
revoke all on function public.generate_challenge_tasks(uuid, date, date) from public, anon;
revoke all on function public.record_challenge_task(uuid, uuid, text, date, integer) from public, anon;
grant execute on function public.create_challenge(uuid, jsonb) to authenticated;
grant execute on function public.set_challenge_status(uuid, uuid, text) to authenticated;
grant execute on function public.generate_challenge_tasks(uuid, date, date) to authenticated;
grant execute on function public.record_challenge_task(uuid, uuid, text, date, integer) to authenticated;
