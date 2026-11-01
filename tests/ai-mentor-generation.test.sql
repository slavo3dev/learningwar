\set ON_ERROR_STOP on

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000003'),
  ('00000000-0000-0000-0000-000000000004');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
select public.accept_ai_mentor_consent();
select public.create_ai_mentor_conversation('10000000-0000-0000-0000-000000000013', 'Generation');
select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000013',
  '20000000-0000-0000-0000-000000000010', 'Synthetic prompt');
do $$
begin
  if (select remaining from public.get_ai_mentor_quota()) <> 19 then
    raise exception 'quota did not include reserved request';
  end if;
  begin
    perform public.finish_ai_mentor_turn(auth.uid(), '20000000-0000-0000-0000-000000000010',
      'completed', 'Forged', 'model', 2, 1, 100, null);
    raise exception 'authenticated user could finalize a turn';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set role service_role;
select public.finish_ai_mentor_turn('00000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000010', 'completed', 'Synthetic answer', 'model', 2, 3, 100, null);
select public.finish_ai_mentor_turn('00000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000010', 'completed', 'Different answer', 'model', 2, 3, 100, null);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $$
begin
  if (select count(*) from public.ai_mentor_messages where role = 'assistant') <> 1
      or (select content from public.ai_mentor_messages where role = 'assistant') <> 'Synthetic answer' then
    raise exception 'trusted finalization was not idempotent';
  end if;
  if (select status from public.ai_mentor_turns where id = '20000000-0000-0000-0000-000000000010') <> 'completed' then
    raise exception 'successful generation was not finalized';
  end if;
end $$;
select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000013',
  '20000000-0000-0000-0000-000000000011', 'Cancelled prompt');
reset role;
set role service_role;
select public.finish_ai_mentor_turn('00000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000011', 'cancelled', null, 'model', null, null, 25, null);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $$
begin
  if (select remaining from public.get_ai_mentor_quota()) <> 18
      or exists (select 1 from public.ai_mentor_messages
        where turn_id = '20000000-0000-0000-0000-000000000011' and role = 'assistant') then
    raise exception 'cancellation did not retain the quota or created an assistant message';
  end if;
end $$;
select public.begin_ai_mentor_turn('10000000-0000-0000-0000-000000000013',
  '20000000-0000-0000-0000-000000000012', 'Deleted prompt');
select public.delete_ai_mentor_conversation('10000000-0000-0000-0000-000000000013');
reset role;
set role service_role;
do $$
begin
  if public.finish_ai_mentor_turn('00000000-0000-0000-0000-000000000003',
      '20000000-0000-0000-0000-000000000012', 'completed', 'Late answer', 'model', 1, 1, 25, null) <> 'failed' then
    raise exception 'deleted conversation accepted an assistant message';
  end if;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', false);
do $$
begin
  if (select used from public.get_ai_mentor_quota()) <> 0 or exists (select 1 from public.ai_mentor_turns) then
    raise exception 'usage was visible to another account';
  end if;
end $$;
reset role;
\echo 'AI mentor trusted finalization and quota checks passed.'
