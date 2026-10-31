\set ON_ERROR_STOP on
\i /workspace/operations.sql

update public.challenges set status = 'active'
where id = '10000000-0000-0000-0000-000000000001';

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $$
declare
  payload jsonb := '{
    "name": "DST challenge",
    "description": "Test",
    "objective": "Read",
    "category": "mind",
    "start_date": "2024-03-08",
    "duration_days": 9,
    "timezone": "America/New_York",
    "goals": [{"name": "Books", "target_value": 2, "unit": "books"}],
    "milestones": [{"name": "Halfway", "milestone_date": "2024-03-12"}],
    "routines": [{
      "name": "Read", "category": "mind", "estimated_minutes": 30,
      "required": true, "start_date": "2024-03-08", "end_date": "2024-03-16",
      "frequency": "weekly", "weekdays": [0, 2], "notes": "A note"
    }]
  }'::jsonb;
  v_challenge_id uuid;
  routine_id uuid;
  v_task_id uuid;
  v_status_event public.challenge_status_events%rowtype;
  first_event public.challenge_task_events%rowtype;
  retry_event public.challenge_task_events%rowtype;
  previous_count integer;
begin
  v_challenge_id := public.create_challenge('60000000-0000-0000-0000-000000000001', payload);
  if v_challenge_id <> public.create_challenge('60000000-0000-0000-0000-000000000001', payload) then
    raise exception 'Challenge retry changed the ID';
  end if;
  if (select count(*) from public.challenge_goals where challenge_goals.challenge_id = v_challenge_id) <> 1
     or (select count(*) from public.challenge_milestones where challenge_milestones.challenge_id = v_challenge_id) <> 1
     or (select count(*) from public.challenge_routines where challenge_routines.challenge_id = v_challenge_id) <> 1 then
    raise exception 'Challenge children were not created atomically';
  end if;
  begin
    perform public.create_challenge('60000000-0000-0000-0000-000000000001', payload || '{"name":"different"}');
    raise exception 'Changed create payload reused a key';
  exception when invalid_parameter_value then null;
  end;
  select count(*) into previous_count from public.challenges;
  begin
    perform public.create_challenge(
      '60000000-0000-0000-0000-000000000002',
      jsonb_set(payload, '{milestones,0,milestone_date}', '"2025-01-01"')
    );
    raise exception 'Out-of-range milestone was accepted';
  exception when invalid_parameter_value then null;
  end;
  if (select count(*) from public.challenges) <> previous_count then
    raise exception 'Invalid challenge left partial rows';
  end if;
  begin
    perform public.create_challenge(
      '60000000-0000-0000-0000-000000000003',
      payload || '{"timezone":"invalid/timezone"}'
    );
    raise exception 'Invalid time zone was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.create_challenge(
      '60000000-0000-0000-0000-000000000004',
      jsonb_set(payload, '{routines,0,weekdays}', '[0,0]')
    );
    raise exception 'Duplicate weekdays were accepted';
  exception when invalid_parameter_value then null;
  end;

  select id into routine_id from public.challenge_routines
    where challenge_routines.challenge_id = v_challenge_id;
  if public.generate_challenge_tasks(routine_id, '2024-03-08', '2024-03-16') <> 2
     or public.generate_challenge_tasks(routine_id, '2024-03-09', '2024-03-14') <> 0 then
    raise exception 'Generation was not idempotent';
  end if;
  if (select array_agg(occurrence_date order by occurrence_date) from public.challenge_tasks
      where challenge_tasks.challenge_id = v_challenge_id) <> array['2024-03-10'::date, '2024-03-12'::date] then
    raise exception 'Unexpected recurrence dates across DST';
  end if;
  select id into v_task_id from public.challenge_tasks
    where challenge_tasks.challenge_id = v_challenge_id and occurrence_date = '2024-03-10';
  begin
    perform public.record_challenge_task(v_task_id, '70000000-0000-0000-0000-000000000009',
      'completed', '2024-03-10', 30);
    raise exception 'Draft task update was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.set_challenge_status(v_challenge_id, '90000000-0000-0000-0000-000000000001', 'completed');
    raise exception 'Invalid draft-to-completed transition was accepted';
  exception when invalid_parameter_value then null;
  end;
  v_status_event := public.set_challenge_status(
    v_challenge_id, '90000000-0000-0000-0000-000000000002', 'active'
  );
  if v_status_event.previous_status <> 'draft'
     or v_status_event.id <> (public.set_challenge_status(
       v_challenge_id, '90000000-0000-0000-0000-000000000002', 'active'
     )).id then
    raise exception 'Challenge start or retry failed';
  end if;
  perform public.record_challenge_task(v_task_id, '70000000-0000-0000-0000-000000000010',
    'completed', '2024-03-10', 30);
  perform public.set_challenge_status(v_challenge_id, '90000000-0000-0000-0000-000000000003', 'completed');
  perform public.set_challenge_status(v_challenge_id, '90000000-0000-0000-0000-000000000004', 'archived');
  perform public.set_challenge_status(v_challenge_id, '90000000-0000-0000-0000-000000000005', 'active');
  if (select status from public.challenges where id = v_challenge_id) <> 'active'
     or (select status from public.challenge_tasks where id = v_task_id) <> 'completed'
     or (select count(*) from public.challenge_status_events where challenge_status_events.challenge_id = v_challenge_id) <> 4 then
    raise exception 'Reopening did not preserve challenge history';
  end if;
  begin
    perform public.set_challenge_status(v_challenge_id, '90000000-0000-0000-0000-000000000002', 'paused');
    raise exception 'Changed status payload reused a key';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.generate_challenge_tasks(routine_id, '2024-01-01', '2025-01-01');
    raise exception 'Oversized generation window was accepted';
  exception when invalid_parameter_value then null;
  end;

  first_event := public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001', 'completed', '2026-03-08', 25
  );
  retry_event := public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001', 'completed', '2026-03-08', 25
  );
  if first_event.id <> retry_event.id
     or (select count(*) from public.challenge_task_events
         where task_id = '30000000-0000-0000-0000-000000000001') <> 2 then
    raise exception 'Task retry created a duplicate event';
  end if;
  begin
    perform public.record_challenge_task(
      '30000000-0000-0000-0000-000000000001',
      '70000000-0000-0000-0000-000000000001', 'completed', '2026-03-08', 26
    );
    raise exception 'Changed task payload reused a key';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.record_challenge_task(
      '30000000-0000-0000-0000-000000000001',
      '70000000-0000-0000-0000-000000000002', 'rescheduled', '2026-04-07', null
    );
    raise exception 'Out-of-range reschedule was accepted';
  exception when invalid_parameter_value then null;
  end;
  perform public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000003', 'rescheduled', '2026-03-09', 25
  );
  perform public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000004', 'partial', '2026-03-09', 20
  );
  retry_event := public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001', 'completed', '2026-03-08', 25
  );
  if retry_event.id <> first_event.id
     or (select status from public.challenge_tasks where id = first_event.task_id) <> 'partial'
     or (select occurrence_date from public.challenge_tasks where id = first_event.task_id) <> date '2026-03-08'
     or (select assigned_date from public.challenge_tasks where id = first_event.task_id) <> date '2026-03-09'
     or (select status from public.challenge_task_events where id = first_event.id) <> 'completed' then
    raise exception 'Correction, reschedule, or historical replay failed';
  end if;
  if public.generate_challenge_tasks('20000000-0000-0000-0000-000000000001', '2026-03-08', '2026-03-08') <> 0
     or (select status from public.challenge_tasks where id = first_event.task_id) <> 'partial'
     or (select assigned_date from public.challenge_tasks where id = first_event.task_id) <> date '2026-03-09' then
    raise exception 'Regeneration changed an existing task snapshot';
  end if;
end $$;

reset role;
update public.challenges set status = 'paused'
where id = '10000000-0000-0000-0000-000000000001';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $$
begin
  perform public.record_challenge_task(
    '30000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000007', 'skipped', '2026-03-09', null
  );
  if (select status from public.challenge_tasks
      where id = '30000000-0000-0000-0000-000000000001') <> 'skipped' then
    raise exception 'Paused challenge task was not actionable';
  end if;
end $$;
reset role;
update public.challenges set status = 'completed'
where id = '10000000-0000-0000-0000-000000000001';
set role authenticated;
do $$
begin
  begin
    perform public.record_challenge_task(
      '30000000-0000-0000-0000-000000000001',
      '70000000-0000-0000-0000-000000000008', 'completed', '2026-03-09', 1
    );
    raise exception 'Completed challenge task was updated';
  exception when invalid_parameter_value then null;
  end;
end $$;
reset role;
update public.challenges set status = 'active'
where id = '10000000-0000-0000-0000-000000000001';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
begin
  begin
    perform public.record_challenge_task(
      '30000000-0000-0000-0000-000000000001',
      '70000000-0000-0000-0000-000000000005', 'completed', '2026-03-08', 1
    );
    raise exception 'Cross-user task update was accepted';
  exception when no_data_found then null;
  end;
  begin
    perform public.generate_challenge_tasks(
      '20000000-0000-0000-0000-000000000001', '2026-03-08', '2026-03-10'
    );
    raise exception 'Cross-user generation was accepted';
  exception when no_data_found then null;
  end;
  begin
    perform public.set_challenge_status(
      '10000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000006', 'archived'
    );
    raise exception 'Cross-user status update was accepted';
  exception when no_data_found then null;
  end;
  if exists (select 1 from public.challenge_status_events) then
    raise exception 'Cross-user status events were visible';
  end if;
  begin
    insert into public.challenge_task_events (user_id, task_id, idempotency_key, status, assigned_date)
    values ('00000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001',
      '70000000-0000-0000-0000-000000000006', 'completed', '2026-03-08');
    raise exception 'Direct event insert was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.challenge_create_requests;
    raise exception 'Direct idempotency request read was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claim.sub', '', false);
do $$
begin
  begin
    perform public.generate_challenge_tasks(
      '20000000-0000-0000-0000-000000000001', '2026-03-08', '2026-03-10'
    );
    raise exception 'Missing identity was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set role anon;
do $$
begin
  begin
    perform public.create_challenge('60000000-0000-0000-0000-000000000005', '{}'::jsonb);
    raise exception 'Anonymous challenge creation was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

\echo 'Challenge operation checks passed.'
