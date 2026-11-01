-- Trusted generation finalization and a single source for the UTC daily limit.
-- Apply only after the AI mentor foundation and non-production verification.

alter table public.ai_mentor_turns
  drop constraint ai_mentor_turns_status_check,
  add constraint ai_mentor_turns_status_check
    check (status in ('pending', 'completed', 'failed', 'cancelled')),
  add column latency_ms integer check (latency_ms >= 0),
  add column estimated_cost_usd numeric(12, 8) check (estimated_cost_usd >= 0);

create function public.ai_mentor_daily_limit()
returns integer
language sql immutable set search_path = pg_catalog
as $$ select 20 $$;

revoke all on function public.ai_mentor_daily_limit() from public, anon, authenticated;

create function public.get_ai_mentor_quota()
returns table (daily_limit integer, used integer, remaining integer, resets_at timestamptz)
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  v_used integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  select count(*) into v_used from public.ai_mentor_turns
    where user_id = v_user_id and created_at >= v_start and created_at < v_start + interval '1 day';
  return query select public.ai_mentor_daily_limit(), v_used,
    greatest(0, public.ai_mentor_daily_limit() - v_used), v_start + interval '1 day';
end $$;

-- Preserve the existing reservation contract while sharing the quota value.
create or replace function public.begin_ai_mentor_turn(p_conversation_id uuid, p_turn_id uuid, p_message text)
returns boolean
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.ai_mentor_turns%rowtype;
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_conversation_id is null or p_turn_id is null or p_message is null
      or char_length(btrim(p_message)) not between 1 and 8000 then
    raise exception 'A conversation, request ID and message of up to 8000 characters are required' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentor-user:' || v_user_id::text, 0));
  if not exists (select 1 from public.ai_mentor_consents where user_id = v_user_id) then
    raise exception 'AI provider consent is required' using errcode = '42501';
  end if;
  perform 1 from public.ai_mentor_conversations
    where id = p_conversation_id and user_id = v_user_id for update;
  if not found then
    raise exception 'Conversation not found' using errcode = '42501';
  end if;
  select * into v_existing from public.ai_mentor_turns where user_id = v_user_id and id = p_turn_id;
  if found then
    if v_existing.conversation_id <> p_conversation_id or not exists (
      select 1 from public.ai_mentor_messages
      where user_id = v_user_id and turn_id = p_turn_id and role = 'user' and content = btrim(p_message)
    ) then
      raise exception 'Request ID is already in use' using errcode = '22023';
    end if;
    return false;
  end if;
  select count(*) into v_count from public.ai_mentor_turns
    where user_id = v_user_id
      and created_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC')
      and created_at < (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') + interval '1 day';
  if v_count >= public.ai_mentor_daily_limit() then
    raise exception 'Daily mentor request limit reached' using errcode = 'P0001';
  end if;
  insert into public.ai_mentor_turns (user_id, id, conversation_id)
    values (v_user_id, p_turn_id, p_conversation_id);
  insert into public.ai_mentor_messages (conversation_id, user_id, turn_id, role, content)
    values (p_conversation_id, v_user_id, p_turn_id, 'user', btrim(p_message));
  update public.ai_mentor_conversations set updated_at = now()
    where id = p_conversation_id and user_id = v_user_id;
  return true;
end $$;

-- Only the trusted server may record an assistant response or usage.
create function public.finish_ai_mentor_turn(
  p_user_id uuid, p_turn_id uuid, p_status text, p_content text,
  p_model text, p_input_tokens integer, p_output_tokens integer,
  p_latency_ms integer, p_estimated_cost_usd numeric
)
returns text
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_turn public.ai_mentor_turns%rowtype;
  v_conversation_exists boolean;
begin
  if p_user_id is null or p_turn_id is null or p_status is null
      or p_status not in ('completed', 'failed', 'cancelled')
      or (p_status = 'completed' and (p_content is null or char_length(btrim(p_content)) not between 1 and 32000))
      or (p_status <> 'completed' and p_content is not null)
      or p_model is null or char_length(p_model) not between 1 and 100
      or p_input_tokens < 0 or p_output_tokens < 0 or p_latency_ms is null or p_latency_ms < 0
      or p_estimated_cost_usd < 0 then
    raise exception 'Invalid generation result' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentor-user:' || p_user_id::text, 0));
  select * into v_turn from public.ai_mentor_turns
    where user_id = p_user_id and id = p_turn_id for update;
  if not found then
    raise exception 'Generation not found' using errcode = '42501';
  end if;
  if v_turn.status <> 'pending' then
    return v_turn.status;
  end if;
  perform 1 from public.ai_mentor_conversations
    where id = v_turn.conversation_id and user_id = p_user_id for update;
  v_conversation_exists := found;
  if p_status = 'completed' and not v_conversation_exists then
    p_status := 'failed';
    p_content := null;
  end if;
  if p_status = 'completed' then
    insert into public.ai_mentor_messages (conversation_id, user_id, turn_id, role, content)
      values (v_turn.conversation_id, p_user_id, p_turn_id, 'assistant', btrim(p_content));
    update public.ai_mentor_conversations set updated_at = now()
      where id = v_turn.conversation_id and user_id = p_user_id;
  end if;
  update public.ai_mentor_turns
    set status = p_status, model = p_model, input_tokens = p_input_tokens,
      output_tokens = p_output_tokens, latency_ms = p_latency_ms,
      estimated_cost_usd = p_estimated_cost_usd, finished_at = now()
    where user_id = p_user_id and id = p_turn_id;
  return p_status;
end $$;

revoke all on function public.get_ai_mentor_quota() from public, anon, authenticated;
grant execute on function public.get_ai_mentor_quota() to authenticated;
revoke all on function public.finish_ai_mentor_turn(uuid, uuid, text, text, text, integer, integer, integer, numeric)
  from public, anon, authenticated;
grant execute on function public.finish_ai_mentor_turn(uuid, uuid, text, text, text, integer, integer, integer, numeric)
  to service_role;
