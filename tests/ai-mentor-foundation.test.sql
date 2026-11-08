\set ON_ERROR_STOP on

create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;

create table public.challenges (
  id uuid primary key,
  user_id uuid not null,
  name text not null,
  objective text not null,
  status text not null,
  start_date date not null,
  duration_days integer not null,
  timezone text not null,
  unique (id, user_id)
);

\i /workspace/migration.sql

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select public.create_ai_mentor_conversation('10000000-0000-0000-0000-000000000001', 'My learning');
select public.create_ai_mentor_conversation('10000000-0000-0000-0000-000000000001', 'My learning');
do $$
begin
  begin
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001', 'Hello');
    raise exception 'turn without consent was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.ai_mentor_messages (conversation_id, user_id, turn_id, role, content)
      values ('10000000-0000-0000-0000-000000000001', auth.uid(),
        '20000000-0000-0000-0000-000000000001', 'assistant', 'Forged');
    raise exception 'direct message write was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
select public.accept_ai_mentor_consent();
select public.accept_ai_mentor_consent();
do $$
begin
  if not public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001', 'Hello') then
    raise exception 'first turn was not reserved';
  end if;
  if public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001', 'Hello') then
    raise exception 'retry reserved a second turn';
  end if;
  begin
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001', 'Different');
    raise exception 'changed payload reused a turn ID';
  exception when invalid_parameter_value then null;
  end;
  if (select count(*) from public.ai_mentor_messages) <> 1
      or (select count(*) from public.ai_mentor_turns) <> 1 then
    raise exception 'retry changed stored messages or usage';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
begin
  if exists (select 1 from public.ai_mentor_conversations)
      or exists (select 1 from public.ai_mentor_messages)
      or exists (select 1 from public.ai_mentor_consents)
      or exists (select 1 from public.ai_mentor_turns) then
    raise exception 'another user can read mentor records';
  end if;
  perform public.accept_ai_mentor_consent();
  begin
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000002', 'Other user');
    raise exception 'another user can add a message';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.rename_ai_mentor_conversation('10000000-0000-0000-0000-000000000001', 'Other');
    raise exception 'another user can rename a conversation';
  exception when insufficient_privilege then null;
  end;
  if public.delete_ai_mentor_conversation('10000000-0000-0000-0000-000000000001') then
    raise exception 'another user can delete a conversation';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select public.rename_ai_mentor_conversation('10000000-0000-0000-0000-000000000001', 'Renamed');
do $$
declare v_updated_at timestamptz;
begin
  select updated_at into v_updated_at from public.ai_mentor_conversations
    where id = '10000000-0000-0000-0000-000000000001';
  perform public.rename_ai_mentor_conversation('10000000-0000-0000-0000-000000000001', 'Renamed');
  if (select updated_at from public.ai_mentor_conversations
      where id = '10000000-0000-0000-0000-000000000001') <> v_updated_at then
    raise exception 'retrying rename changed the conversation';
  end if;
end $$;
select public.revoke_ai_mentor_consent();
do $$
begin
  begin
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000003', 'After revocation');
    raise exception 'turn after consent revocation was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
select public.accept_ai_mentor_consent();
do $$
declare i integer;
begin
  for i in 1..19 loop
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      gen_random_uuid(), 'Another attempt');
  end loop;
  begin
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000001',
      gen_random_uuid(), 'Over the limit');
    raise exception 'daily request limit did not apply' using errcode = '22000';
  exception when raise_exception then
    if sqlerrm <> 'Daily mentor request limit reached' then raise; end if;
  end;
  if not public.delete_ai_mentor_conversation('10000000-0000-0000-0000-000000000001') then
    raise exception 'owner could not delete conversation';
  end if;
  if exists (select 1 from public.ai_mentor_messages) then
    raise exception 'deleted conversation retained messages';
  end if;
  perform public.create_ai_mentor_conversation('10000000-0000-0000-0000-000000000003', 'Another');
  begin
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000003',
      gen_random_uuid(), 'After deleting history');
    raise exception 'deleting history reset daily quota' using errcode = '22000';
  exception when raise_exception then
    if sqlerrm <> 'Daily mentor request limit reached' then raise; end if;
  end;
end $$;
reset role;

create extension dblink;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select public.create_ai_mentor_conversation('10000000-0000-0000-0000-000000000002', 'Concurrency');
reset role;
select dblink_connect('mentor_one', 'dbname=postgres application_name=mentor_one');
select dblink_connect('mentor_two', 'dbname=postgres application_name=mentor_two');
select dblink_exec('mentor_one', 'set role authenticated');
select dblink_exec('mentor_two', 'set role authenticated');
select dblink_exec('mentor_one', $$set "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000002'$$);
select dblink_exec('mentor_two', $$set "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000002'$$);
create temporary table mentor_concurrent_results (result boolean);

select pg_advisory_lock(hashtextextended('mentor-user:00000000-0000-0000-0000-000000000002', 0));
select dblink_send_query('mentor_one', $q$
  select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000004', 'Concurrent retry')
$q$);
select dblink_send_query('mentor_two', $q$
  select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000004', 'Concurrent retry')
$q$);
do $$
declare attempt integer;
begin
  for attempt in 1..50 loop
    exit when (select count(*) from pg_stat_activity
      where application_name in ('mentor_one', 'mentor_two') and wait_event_type = 'Lock') = 2;
    perform pg_sleep(0.1);
  end loop;
  if (select count(*) from pg_stat_activity
      where application_name in ('mentor_one', 'mentor_two') and wait_event_type = 'Lock') <> 2 then
    raise exception 'concurrent retries did not overlap';
  end if;
end $$;
select pg_advisory_unlock(hashtextextended('mentor-user:00000000-0000-0000-0000-000000000002', 0));
insert into mentor_concurrent_results select result from dblink_get_result('mentor_one') as t(result boolean);
insert into mentor_concurrent_results select result from dblink_get_result('mentor_two') as t(result boolean);
do $$
begin
  if (select count(*) from mentor_concurrent_results where result) <> 1
      or (select count(*) from mentor_concurrent_results where not result) <> 1 then
    raise exception 'concurrent retry was not idempotent';
  end if;
end $$;
select * from dblink_get_result('mentor_one') as t(result boolean);
select * from dblink_get_result('mentor_two') as t(result boolean);

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
declare i integer;
begin
  for i in 1..18 loop
    perform public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000002',
      gen_random_uuid(), 'Fill quota');
  end loop;
end $$;
reset role;
truncate mentor_concurrent_results;
select pg_advisory_lock(hashtextextended('mentor-user:00000000-0000-0000-0000-000000000002', 0));
select dblink_send_query('mentor_one', $q$
  select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000005', 'Last slot one')
$q$);
select dblink_send_query('mentor_two', $q$
  select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000006', 'Last slot two')
$q$);
do $$
declare attempt integer;
begin
  for attempt in 1..50 loop
    exit when (select count(*) from pg_stat_activity
      where application_name in ('mentor_one', 'mentor_two') and wait_event_type = 'Lock') = 2;
    perform pg_sleep(0.1);
  end loop;
  if (select count(*) from pg_stat_activity
      where application_name in ('mentor_one', 'mentor_two') and wait_event_type = 'Lock') <> 2 then
    raise exception 'concurrent quota attempts did not overlap';
  end if;
end $$;
select pg_advisory_unlock(hashtextextended('mentor-user:00000000-0000-0000-0000-000000000002', 0));
insert into mentor_concurrent_results select result from dblink_get_result('mentor_one', false) as t(result boolean);
insert into mentor_concurrent_results select result from dblink_get_result('mentor_two', false) as t(result boolean);
do $$
begin
  if (select count(*) from mentor_concurrent_results where result) <> 1
      or (select count(*) from public.ai_mentor_turns
          where user_id = '00000000-0000-0000-0000-000000000002') <> 20 then
    raise exception 'concurrent attempts bypassed the daily quota';
  end if;
end $$;
select dblink_disconnect('mentor_one');
select dblink_disconnect('mentor_two');

\echo 'AI mentor foundation authorization, consent, idempotency, and quota checks passed.'
