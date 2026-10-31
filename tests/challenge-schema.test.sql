\set ON_ERROR_STOP on

create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;

\i /workspace/migration.sql

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');
insert into public.challenges (id, user_id, name, objective, category, start_date, duration_days, timezone)
values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'One', 'Learn', 'mind', '2026-03-08', 30, 'America/New_York'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002',
   'Two', 'Practice', 'body', '2026-03-08', 30, 'UTC');
insert into public.challenge_routines
  (id, user_id, challenge_id, lineage_id, name, category, estimated_minutes, start_date, end_date, frequency)
values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001',
   'Read', 'mind', 30, '2026-03-08', '2026-04-06', 'daily');
insert into public.challenge_tasks
  (id, user_id, challenge_id, routine_id, lineage_id, occurrence_date, assigned_date, name, category, estimated_minutes, required)
values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
   '40000000-0000-0000-0000-000000000001',
   '2026-03-08', '2026-03-08', 'Read', 'mind', 30, true);
insert into public.challenge_goals (user_id, challenge_id, name, target_value, unit)
values ('00000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001', 'Read', 1, 'book');
insert into public.challenge_milestones (user_id, challenge_id, name, milestone_date)
values ('00000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001', 'First chapter', '2026-03-10');
insert into public.challenge_task_events (user_id, task_id, idempotency_key, status, assigned_date)
values ('00000000-0000-0000-0000-000000000001',
  '30000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001', 'pending', '2026-03-08');
insert into public.challenge_routines
  (id, user_id, challenge_id, lineage_id, revision, name, category, estimated_minutes, start_date, end_date, frequency)
values
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001',
   2, 'Read revised', 'mind', 30, '2026-03-08', '2026-04-06', 'daily');

do $$
begin
  begin
    insert into public.challenge_tasks
      (user_id, challenge_id, routine_id, lineage_id, occurrence_date, assigned_date, name, category, estimated_minutes, required)
    values
      ('00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
       '20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001',
       '2026-03-08', '2026-03-09', 'Duplicate', 'mind', 30, true);
    raise exception 'duplicate occurrence was accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into public.challenge_tasks
      (user_id, challenge_id, routine_id, lineage_id, occurrence_date, assigned_date, name, category, estimated_minutes, required)
    values
      ('00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
       '20000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001',
       '2026-03-08', '2026-03-08', 'Duplicate revision', 'mind', 30, true);
    raise exception 'duplicate occurrence across revisions was accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into public.challenge_task_events (user_id, task_id, idempotency_key, status, assigned_date)
    values ('00000000-0000-0000-0000-000000000001',
      '30000000-0000-0000-0000-000000000001',
      '50000000-0000-0000-0000-000000000001', 'completed', '2026-03-08');
    raise exception 'duplicate event key was accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into public.challenge_goals (user_id, challenge_id, name, target_value, unit)
    values ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
      'Cross-owner', 1, 'item');
    raise exception 'cross-owner child was accepted';
  exception when foreign_key_violation then null;
  end;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
begin
  if (select count(*) from public.challenges) <> 1 then
    raise exception 'challenge RLS failed';
  end if;
  if exists (select 1 from public.challenge_tasks) then
    raise exception 'task RLS failed';
  end if;
  if exists (select 1 from public.challenge_goals)
    or exists (select 1 from public.challenge_milestones)
    or exists (select 1 from public.challenge_routines)
    or exists (select 1 from public.challenge_task_events) then
    raise exception 'child record RLS failed';
  end if;
  begin
    insert into public.challenges (user_id, name, objective, category, start_date, duration_days, timezone)
    values ('00000000-0000-0000-0000-000000000002', 'Denied', 'No write yet', 'mind', '2026-03-08', 3, 'UTC');
    raise exception 'direct insert was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.challenge_tasks set status = 'completed';
    raise exception 'direct update was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

\echo 'Challenge schema isolation checks passed.'
