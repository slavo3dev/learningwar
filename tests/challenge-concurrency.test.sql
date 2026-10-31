\set ON_ERROR_STOP on

create extension dblink;
select dblink_connect('worker_one', 'dbname=postgres application_name=challenge_worker_one');
select dblink_connect('worker_two', 'dbname=postgres application_name=challenge_worker_two');
select dblink_exec('worker_one', 'set role authenticated');
select dblink_exec('worker_two', 'set role authenticated');
select dblink_exec('worker_one', $$set "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000001'$$);
select dblink_exec('worker_two', $$set "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000001'$$);
create temporary table concurrent_results (operation text, result text);

-- Hold the idempotency lock until both requests are waiting, so the test
-- exercises concurrent retries rather than merely two sequential requests.
select pg_advisory_lock(hashtextextended(
  '00000000-0000-0000-0000-000000000001:create:80000000-0000-0000-0000-000000000001', 0));
select dblink_send_query('worker_one', $q$
  select public.create_challenge(
    '80000000-0000-0000-0000-000000000001',
    '{"name":"Concurrent","objective":"Learn","category":"mind","start_date":"2026-03-08","duration_days":3,"timezone":"UTC"}'
  )::text
$q$);
select dblink_send_query('worker_two', $q$
  select public.create_challenge(
    '80000000-0000-0000-0000-000000000001',
    '{"name":"Concurrent","objective":"Learn","category":"mind","start_date":"2026-03-08","duration_days":3,"timezone":"UTC"}'
  )::text
$q$);
do $$
declare attempt integer;
begin
  for attempt in 1..50 loop
    exit when (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') = 2;
    perform pg_sleep(0.1);
  end loop;
  if (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') <> 2 then
    raise exception 'Create requests did not overlap at the lock';
  end if;
end $$;
select pg_advisory_unlock(hashtextextended(
  '00000000-0000-0000-0000-000000000001:create:80000000-0000-0000-0000-000000000001', 0));
insert into concurrent_results select 'create', result from dblink_get_result('worker_one') as t(result text);
insert into concurrent_results select 'create', result from dblink_get_result('worker_two') as t(result text);
do $$
begin
  if (select count(*) from concurrent_results where operation = 'create') <> 2
     or (select count(distinct result) from concurrent_results where operation = 'create') <> 1
     or (select count(*) from public.challenges where name = 'Concurrent'
         and user_id = '00000000-0000-0000-0000-000000000001') <> 1 then
    raise exception 'Concurrent create was not idempotent';
  end if;
end $$;

-- Consume the final empty result before reusing asynchronous dblink sessions.
select * from dblink_get_result('worker_one') as t(result text);
select * from dblink_get_result('worker_two') as t(result text);

select pg_advisory_lock(hashtextextended(
  '00000000-0000-0000-0000-000000000001:status:80000000-0000-0000-0000-000000000003', 0));
select dblink_send_query('worker_one', $q$
  select (public.set_challenge_status(
    '10000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000003', 'paused'
  )).id::text
$q$);
select dblink_send_query('worker_two', $q$
  select (public.set_challenge_status(
    '10000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000003', 'paused'
  )).id::text
$q$);
do $$
declare attempt integer;
begin
  for attempt in 1..50 loop
    exit when (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') = 2;
    perform pg_sleep(0.1);
  end loop;
  if (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') <> 2 then
    raise exception 'Status requests did not overlap at the lock';
  end if;
end $$;
select pg_advisory_unlock(hashtextextended(
  '00000000-0000-0000-0000-000000000001:status:80000000-0000-0000-0000-000000000003', 0));
insert into concurrent_results select 'status', result from dblink_get_result('worker_one') as t(result text);
insert into concurrent_results select 'status', result from dblink_get_result('worker_two') as t(result text);
do $$
begin
  if (select count(*) from concurrent_results where operation = 'status') <> 2
     or (select count(distinct result) from concurrent_results where operation = 'status') <> 1
     or (select count(*) from public.challenge_status_events
         where idempotency_key = '80000000-0000-0000-0000-000000000003') <> 1 then
    raise exception 'Concurrent status update was not idempotent';
  end if;
end $$;
select * from dblink_get_result('worker_one') as t(result text);
select * from dblink_get_result('worker_two') as t(result text);

select pg_advisory_lock(hashtextextended(
  '00000000-0000-0000-0000-000000000001:task:80000000-0000-0000-0000-000000000002', 0));
select dblink_send_query('worker_one', $q$
  select (public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000002', 'completed', '2026-03-09', 42
  )).id::text
$q$);
select dblink_send_query('worker_two', $q$
  select (public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000002', 'completed', '2026-03-09', 42
  )).id::text
$q$);
do $$
declare attempt integer;
begin
  for attempt in 1..50 loop
    exit when (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') = 2;
    perform pg_sleep(0.1);
  end loop;
  if (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') <> 2 then
    raise exception 'Task requests did not overlap at the lock';
  end if;
end $$;
select pg_advisory_unlock(hashtextextended(
  '00000000-0000-0000-0000-000000000001:task:80000000-0000-0000-0000-000000000002', 0));
insert into concurrent_results select 'task', result from dblink_get_result('worker_one') as t(result text);
insert into concurrent_results select 'task', result from dblink_get_result('worker_two') as t(result text);
do $$
begin
  if (select count(*) from concurrent_results where operation = 'task') <> 2
     or (select count(distinct result) from concurrent_results where operation = 'task') <> 1
     or (select count(*) from public.challenge_task_events
         where idempotency_key = '80000000-0000-0000-0000-000000000002') <> 1 then
    raise exception 'Concurrent task completion was not idempotent';
  end if;
end $$;
select * from dblink_get_result('worker_one') as t(result text);
select * from dblink_get_result('worker_two') as t(result text);

-- Both workers must wait for the same challenge row before generating.
begin;
select id from public.challenges
where id = '10000000-0000-0000-0000-000000000001' for update;
select dblink_send_query('worker_one', $q$
  select public.generate_challenge_tasks(
    '20000000-0000-0000-0000-000000000001', '2026-03-09', '2026-03-11'
  )::text
$q$);
select dblink_send_query('worker_two', $q$
  select public.generate_challenge_tasks(
    '20000000-0000-0000-0000-000000000001', '2026-03-09', '2026-03-11'
  )::text
$q$);
do $$
declare attempt integer;
begin
  for attempt in 1..50 loop
    exit when (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') = 2;
    perform pg_sleep(0.1);
  end loop;
  if (select count(*) from pg_stat_activity
      where application_name in ('challenge_worker_one', 'challenge_worker_two')
        and wait_event_type = 'Lock') <> 2 then
    raise exception 'Generation requests did not overlap at the lock';
  end if;
end $$;
commit;
insert into concurrent_results select 'generate', result from dblink_get_result('worker_one') as t(result text);
insert into concurrent_results select 'generate', result from dblink_get_result('worker_two') as t(result text);
do $$
begin
  if (select count(*) from concurrent_results where operation = 'generate') <> 2
     or (select sum(result::integer) from concurrent_results where operation = 'generate') <> 3
     or (select count(*) from public.challenge_tasks
         where lineage_id = '40000000-0000-0000-0000-000000000001'
           and occurrence_date between '2026-03-09' and '2026-03-11') <> 3 then
    raise exception 'Concurrent generation was not idempotent';
  end if;
end $$;
select dblink_disconnect('worker_one');
select dblink_disconnect('worker_two');
\echo 'Challenge concurrency checks passed.'
