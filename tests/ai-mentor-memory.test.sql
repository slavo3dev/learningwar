\set ON_ERROR_STOP on

\i /workspace/memory.sql

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000005'),
  ('00000000-0000-0000-0000-000000000006');
insert into public.challenges (id, user_id, name, objective, status, start_date, duration_days, timezone) values
  ('50000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000005',
   'My challenge', 'Learn SQL', 'active', current_date, 30, 'UTC');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', false);
select public.create_ai_mentor_conversation('10000000-0000-0000-0000-000000000005', 'Memory source');

do $$
declare v_result jsonb;
begin
  v_result := public.manage_ai_mentor_data(
    '60000000-0000-0000-0000-000000000001', 'memory_create',
    '{"id":"70000000-0000-0000-0000-000000000001","category":"learning_method","content":"Prefers project-based learning","source_conversation_id":"10000000-0000-0000-0000-000000000005"}'
  );
  if v_result->>'id' <> '70000000-0000-0000-0000-000000000001' then
    raise exception 'memory create returned the wrong ID';
  end if;
  if public.manage_ai_mentor_data(
    '60000000-0000-0000-0000-000000000001', 'memory_create',
    '{"id":"70000000-0000-0000-0000-000000000001","category":"learning_method","content":"Prefers project-based learning","source_conversation_id":"10000000-0000-0000-0000-000000000005"}'
  ) <> v_result then
    raise exception 'memory retry was not idempotent';
  end if;
  begin
    perform public.manage_ai_mentor_data(
      '60000000-0000-0000-0000-000000000001', 'memory_create',
      '{"id":"70000000-0000-0000-0000-000000000001","category":"learning_method","content":"Changed payload","source_conversation_id":"10000000-0000-0000-0000-000000000005"}'
    );
    raise exception 'changed payload reused an idempotency key';
  exception when invalid_parameter_value then null;
  end;
  perform public.manage_ai_mentor_data(
    '60000000-0000-0000-0000-000000000002', 'profile_save',
    '{"primary_objective":"Learn SQL","experience_level":"beginner","learning_interests":["databases"],"preferred_methods":["projects"],"daily_available_minutes":30,"preferred_session_minutes":24,"professional_ambitions":"Become a database engineer","knowledge_gaps":"Indexes","preferred_formats":["practice"],"learning_constraints":"","desired_curriculum_duration_days":90,"memory_context_enabled":true,"memory_proposals_enabled":false}'
  );
  perform public.manage_ai_mentor_data(
    '60000000-0000-0000-0000-000000000002', 'profile_save',
    '{"primary_objective":"Learn SQL","experience_level":"beginner","learning_interests":["databases"],"preferred_methods":["projects"],"daily_available_minutes":30,"preferred_session_minutes":24,"professional_ambitions":"Become a database engineer","knowledge_gaps":"Indexes","preferred_formats":["practice"],"learning_constraints":"","desired_curriculum_duration_days":90,"memory_context_enabled":true,"memory_proposals_enabled":false}'
  );
  if (select preferred_session_minutes from public.ai_mentor_learning_profiles) <> 24
      or (select memory_proposals_enabled from public.ai_mentor_learning_profiles) then
    raise exception 'learning profile preferences were not saved';
  end if;
  perform public.manage_ai_mentor_data(
    '60000000-0000-0000-0000-000000000003', 'thought_create',
    '{"id":"80000000-0000-0000-0000-000000000001","title":"SQL question","category":"question","content":"How do indexes work?","tags":["sql"],"source_conversation_id":"10000000-0000-0000-0000-000000000005","challenge_id":"50000000-0000-0000-0000-000000000005","allow_context":false}'
  );
  perform public.manage_ai_mentor_data(
    '60000000-0000-0000-0000-000000000008', 'memory_create',
    '{"id":"70000000-0000-0000-0000-000000000002","category":"preference","content":"Prefers concise explanations","source_conversation_id":null}'
  );
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', false);
  begin
    perform public.manage_ai_mentor_data(
      '60000000-0000-0000-0000-000000000004', 'thought_create',
      '{"id":"80000000-0000-0000-0000-000000000002","title":"Private","category":"thought","content":"Not yours","tags":[],"source_conversation_id":null,"challenge_id":"50000000-0000-0000-0000-000000000005","allow_context":false}'
    );
    raise exception 'cross-owner challenge link was accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', false);
  begin
    insert into public.ai_mentor_memories (id, user_id, category, content)
      values ('70000000-0000-0000-0000-000000000009', auth.uid(), 'preference', 'Direct write');
    raise exception 'direct memory write was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.ai_mentor_learning_profiles (user_id)
      values (auth.uid());
    raise exception 'direct profile write was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.ai_mentor_thoughts (id, user_id, title, category, content)
      values ('80000000-0000-0000-0000-000000000009', auth.uid(), 'Direct', 'thought', 'Direct write');
    raise exception 'direct notebook write was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', false);
do $$
begin
  if exists (select 1 from public.ai_mentor_memories)
      or exists (select 1 from public.ai_mentor_learning_profiles)
      or exists (select 1 from public.ai_mentor_thoughts) then
    raise exception 'another user can read private mentor data';
  end if;
  begin
    perform public.manage_ai_mentor_data(
      '60000000-0000-0000-0000-000000000005', 'memory_update',
      '{"id":"70000000-0000-0000-0000-000000000001","category":"preference","content":"Unauthorized change","source_conversation_id":null}'
    );
    raise exception 'another user updated a private memory';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', false);
select public.manage_ai_mentor_data(
  '60000000-0000-0000-0000-000000000006', 'memory_delete',
  '{"id":"70000000-0000-0000-0000-000000000001"}'
);
select public.manage_ai_mentor_data(
  '60000000-0000-0000-0000-000000000007', 'memory_clear', '{}'
);
select public.manage_ai_mentor_data(
  '60000000-0000-0000-0000-000000000009', 'thought_delete',
  '{"id":"80000000-0000-0000-0000-000000000001"}'
);
do $$
begin
  if exists (select 1 from public.ai_mentor_memories where user_id = auth.uid()) then
    raise exception 'deleted memory remained retrievable';
  end if;
  if (select used from public.get_ai_mentor_quota()) <> 0 then
    raise exception 'memory operations consumed provider quota';
  end if;
  if exists (select 1 from public.ai_mentor_thoughts where user_id = auth.uid()) then
    raise exception 'deleted notebook entry remained retrievable';
  end if;
end $$;
reset role;
do $$
begin
  if exists (select 1 from public.ai_mentor_write_requests
      where payload_hash like '%Prefers project-based learning%') then
    raise exception 'idempotency log retained private content';
  end if;
end $$;

\echo 'AI mentor memory authorization, idempotency, profile and private-note checks passed.'
