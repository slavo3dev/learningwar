-- Phase 03B: user-confirmed mentor memory, learning profile and private thoughts.
-- Apply only after the AI Mentor and Challenge Engine schemas have been reviewed
-- and this additive migration has been tested on a representative non-production copy.

do $$
begin
  if to_regclass('public.ai_mentor_conversations') is null
      or to_regclass('public.challenges') is null then
    raise exception 'AI Mentor and Challenge Engine schemas must exist before Phase 03B';
  end if;
end $$;

create table public.ai_mentor_learning_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  primary_objective text check (primary_objective is null or char_length(primary_objective) <= 1000),
  experience_level text check (experience_level is null or experience_level in ('beginner', 'intermediate', 'advanced')),
  learning_interests text[] not null default '{}',
  preferred_methods text[] not null default '{}',
  daily_available_minutes integer check (daily_available_minutes between 0 and 1440),
  preferred_session_minutes integer check (preferred_session_minutes between 1 and 1440),
  professional_ambitions text check (professional_ambitions is null or char_length(professional_ambitions) <= 2000),
  knowledge_gaps text check (knowledge_gaps is null or char_length(knowledge_gaps) <= 2000),
  preferred_formats text[] not null default '{}',
  learning_constraints text check (learning_constraints is null or char_length(learning_constraints) <= 2000),
  desired_curriculum_duration_days integer check (desired_curriculum_duration_days between 1 and 3650),
  memory_context_enabled boolean not null default false,
  memory_proposals_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  check (cardinality(learning_interests) <= 20 and array_position(learning_interests, null) is null),
  check (cardinality(preferred_methods) <= 20 and array_position(preferred_methods, null) is null),
  check (cardinality(preferred_formats) <= 20 and array_position(preferred_formats, null) is null)
);

create table public.ai_mentor_memories (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in (
    'personal_objective', 'professional_objective', 'learning_interest', 'existing_knowledge',
    'experience_level', 'learning_method', 'availability', 'learning_constraint',
    'important_decision', 'knowledge_gap', 'long_term_ambition', 'preference'
  )),
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  source_conversation_id uuid references public.ai_mentor_conversations(id) on delete set null,
  confirmation_status text not null default 'confirmed' check (confirmation_status = 'confirmed'),
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index ai_mentor_memories_user_category_idx
  on public.ai_mentor_memories (user_id, category, updated_at desc);

create table public.ai_mentor_thoughts (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  category text not null check (category in (
    'thought', 'question', 'idea', 'discovery', 'learning_interest',
    'knowledge_gap', 'project_idea', 'reflection', 'future_topic', 'other'
  )),
  content text not null check (char_length(btrim(content)) between 1 and 10000),
  tags text[] not null default '{}',
  source_conversation_id uuid references public.ai_mentor_conversations(id) on delete set null,
  challenge_id uuid references public.challenges(id) on delete set null,
  allow_context boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(tags) <= 10 and array_position(tags, null) is null)
);

create index ai_mentor_thoughts_user_updated_idx
  on public.ai_mentor_thoughts (user_id, updated_at desc);
create index ai_mentor_thoughts_context_idx
  on public.ai_mentor_thoughts (user_id, created_at desc) where allow_context;

-- This log retains only operation IDs, action names, payload hashes and small results.
-- It never retains memory or notebook text after a record is deleted.
create table public.ai_mentor_write_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  action text not null,
  payload_hash text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

alter table public.ai_mentor_learning_profiles enable row level security;
alter table public.ai_mentor_memories enable row level security;
alter table public.ai_mentor_thoughts enable row level security;
alter table public.ai_mentor_write_requests enable row level security;

create policy ai_mentor_learning_profiles_read_own on public.ai_mentor_learning_profiles
  for select to authenticated using (auth.uid() = user_id);
create policy ai_mentor_memories_read_own on public.ai_mentor_memories
  for select to authenticated using (auth.uid() = user_id);
create policy ai_mentor_thoughts_read_own on public.ai_mentor_thoughts
  for select to authenticated using (auth.uid() = user_id);

revoke all on public.ai_mentor_learning_profiles, public.ai_mentor_memories,
  public.ai_mentor_thoughts, public.ai_mentor_write_requests from public, anon, authenticated;
grant select on public.ai_mentor_learning_profiles, public.ai_mentor_memories,
  public.ai_mentor_thoughts to authenticated;

create function public.manage_ai_mentor_data(
  p_request_id uuid,
  p_action text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_payload_hash text;
  v_existing public.ai_mentor_write_requests%rowtype;
  v_result jsonb;
  v_id uuid;
  v_source_conversation_id uuid;
  v_challenge_id uuid;
  v_title text;
  v_category text;
  v_content text;
  v_tags text[];
  v_allow_context boolean;
  v_profile record;
  v_deleted integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_request_id is null or p_action is null or p_action not in (
      'memory_create', 'memory_update', 'memory_delete', 'memory_clear',
      'profile_save', 'thought_create', 'thought_update', 'thought_delete'
  ) or p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Invalid mentor data operation' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('mentor-data:' || v_user_id::text, 0));
  v_payload_hash := md5(p_action || ':' || p_payload::text);
  select * into v_existing from public.ai_mentor_write_requests
    where user_id = v_user_id and request_id = p_request_id;
  if found then
    if v_existing.action <> p_action or v_existing.payload_hash <> v_payload_hash then
      raise exception 'Request ID is already in use' using errcode = '22023';
    end if;
    return v_existing.result;
  end if;

  if p_action in ('memory_create', 'memory_update', 'memory_delete') then
    v_id := (p_payload->>'id')::uuid;
    if p_action in ('memory_create', 'memory_update') then
      v_category := p_payload->>'category';
      v_content := btrim(p_payload->>'content');
      if v_category not in (
        'personal_objective', 'professional_objective', 'learning_interest', 'existing_knowledge',
        'experience_level', 'learning_method', 'availability', 'learning_constraint',
        'important_decision', 'knowledge_gap', 'long_term_ambition', 'preference'
      ) or char_length(v_content) not between 1 and 1000 then
        raise exception 'Invalid mentor memory' using errcode = '22023';
      end if;
      if p_payload->>'source_conversation_id' is not null then
        v_source_conversation_id := (p_payload->>'source_conversation_id')::uuid;
        if not exists (select 1 from public.ai_mentor_conversations
            where id = v_source_conversation_id and user_id = v_user_id) then
          raise exception 'Source conversation not found' using errcode = '42501';
        end if;
      end if;
    end if;
    if p_action = 'memory_create' then
      insert into public.ai_mentor_memories (id, user_id, category, content, source_conversation_id)
        values (v_id, v_user_id, v_category, v_content, v_source_conversation_id);
      v_result := jsonb_build_object('id', v_id);
    elsif p_action = 'memory_update' then
      update public.ai_mentor_memories set category = v_category, content = v_content,
        source_conversation_id = v_source_conversation_id, updated_at = now()
        where id = v_id and user_id = v_user_id;
      if not found then
        raise exception 'Memory not found' using errcode = '42501';
      end if;
      v_result := jsonb_build_object('id', v_id);
    else
      delete from public.ai_mentor_memories where id = v_id and user_id = v_user_id;
      v_result := jsonb_build_object('deleted', found);
    end if;
  elsif p_action = 'memory_clear' then
    delete from public.ai_mentor_memories where user_id = v_user_id;
    get diagnostics v_deleted = row_count;
    v_result := jsonb_build_object('deleted', v_deleted);
  elsif p_action = 'profile_save' then
    select * into v_profile from jsonb_to_record(p_payload) as profile(
      primary_objective text,
      experience_level text,
      learning_interests text[],
      preferred_methods text[],
      daily_available_minutes integer,
      preferred_session_minutes integer,
      professional_ambitions text,
      knowledge_gaps text,
      preferred_formats text[],
      learning_constraints text,
      desired_curriculum_duration_days integer,
      memory_context_enabled boolean,
      memory_proposals_enabled boolean
    );
    if v_profile.experience_level is not null and v_profile.experience_level not in ('beginner', 'intermediate', 'advanced')
        or v_profile.daily_available_minutes is not null and v_profile.daily_available_minutes not between 0 and 1440
        or v_profile.preferred_session_minutes is not null and v_profile.preferred_session_minutes not between 1 and 1440
        or v_profile.desired_curriculum_duration_days is not null and v_profile.desired_curriculum_duration_days not between 1 and 3650
        or cardinality(coalesce(v_profile.learning_interests, '{}')) > 20
        or cardinality(coalesce(v_profile.preferred_methods, '{}')) > 20
        or cardinality(coalesce(v_profile.preferred_formats, '{}')) > 20
        or exists (select 1 from unnest(coalesce(v_profile.learning_interests, '{}')) as item
          where char_length(btrim(item)) not between 1 and 100)
        or exists (select 1 from unnest(coalesce(v_profile.preferred_methods, '{}')) as item
          where char_length(btrim(item)) not between 1 and 100)
        or exists (select 1 from unnest(coalesce(v_profile.preferred_formats, '{}')) as item
          where char_length(btrim(item)) not between 1 and 100)
        or char_length(coalesce(v_profile.primary_objective, '')) > 1000
        or char_length(coalesce(v_profile.professional_ambitions, '')) > 2000
        or char_length(coalesce(v_profile.knowledge_gaps, '')) > 2000
        or char_length(coalesce(v_profile.learning_constraints, '')) > 2000 then
      raise exception 'Invalid learning profile' using errcode = '22023';
    end if;
    insert into public.ai_mentor_learning_profiles (
      user_id, primary_objective, experience_level, learning_interests, preferred_methods,
      daily_available_minutes, preferred_session_minutes, professional_ambitions, knowledge_gaps,
      preferred_formats, learning_constraints, desired_curriculum_duration_days,
      memory_context_enabled, memory_proposals_enabled, updated_at
    ) values (
      v_user_id, nullif(btrim(v_profile.primary_objective), ''), v_profile.experience_level,
      coalesce(v_profile.learning_interests, '{}'), coalesce(v_profile.preferred_methods, '{}'),
      v_profile.daily_available_minutes, v_profile.preferred_session_minutes,
      nullif(btrim(v_profile.professional_ambitions), ''), nullif(btrim(v_profile.knowledge_gaps), ''),
      coalesce(v_profile.preferred_formats, '{}'), nullif(btrim(v_profile.learning_constraints), ''),
      v_profile.desired_curriculum_duration_days, coalesce(v_profile.memory_context_enabled, false),
      coalesce(v_profile.memory_proposals_enabled, true), now()
    )
    on conflict (user_id) do update set
      primary_objective = excluded.primary_objective,
      experience_level = excluded.experience_level,
      learning_interests = excluded.learning_interests,
      preferred_methods = excluded.preferred_methods,
      daily_available_minutes = excluded.daily_available_minutes,
      preferred_session_minutes = excluded.preferred_session_minutes,
      professional_ambitions = excluded.professional_ambitions,
      knowledge_gaps = excluded.knowledge_gaps,
      preferred_formats = excluded.preferred_formats,
      learning_constraints = excluded.learning_constraints,
      desired_curriculum_duration_days = excluded.desired_curriculum_duration_days,
      memory_context_enabled = excluded.memory_context_enabled,
      memory_proposals_enabled = excluded.memory_proposals_enabled,
      updated_at = excluded.updated_at;
    v_result := jsonb_build_object('saved', true);
  elsif p_action in ('thought_create', 'thought_update', 'thought_delete') then
    v_id := (p_payload->>'id')::uuid;
    if p_action in ('thought_create', 'thought_update') then
      v_title := btrim(p_payload->>'title');
      v_category := p_payload->>'category';
      v_content := btrim(p_payload->>'content');
      v_tags := coalesce(array(select jsonb_array_elements_text(coalesce(p_payload->'tags', '[]'::jsonb))), '{}');
      v_allow_context := coalesce((p_payload->>'allow_context')::boolean, false);
      if char_length(v_title) not between 1 and 160
          or char_length(v_content) not between 1 and 10000
          or v_category not in (
            'thought', 'question', 'idea', 'discovery', 'learning_interest',
            'knowledge_gap', 'project_idea', 'reflection', 'future_topic', 'other'
          )
          or cardinality(v_tags) > 10
          or exists (select 1 from unnest(v_tags) as tag where char_length(btrim(tag)) not between 1 and 40) then
        raise exception 'Invalid private thought' using errcode = '22023';
      end if;
      if p_payload->>'source_conversation_id' is not null then
        v_source_conversation_id := (p_payload->>'source_conversation_id')::uuid;
        if not exists (select 1 from public.ai_mentor_conversations
            where id = v_source_conversation_id and user_id = v_user_id) then
          raise exception 'Source conversation not found' using errcode = '42501';
        end if;
      else
        v_source_conversation_id := null;
      end if;
      if p_payload->>'challenge_id' is not null then
        v_challenge_id := (p_payload->>'challenge_id')::uuid;
        if not exists (select 1 from public.challenges
            where id = v_challenge_id and user_id = v_user_id) then
          raise exception 'Challenge not found' using errcode = '42501';
        end if;
      else
        v_challenge_id := null;
      end if;
    end if;
    if p_action = 'thought_create' then
      insert into public.ai_mentor_thoughts (
        id, user_id, title, category, content, tags, source_conversation_id, challenge_id, allow_context
      ) values (
        v_id, v_user_id, v_title, v_category, v_content, v_tags, v_source_conversation_id, v_challenge_id, v_allow_context
      );
      v_result := jsonb_build_object('id', v_id);
    elsif p_action = 'thought_update' then
      update public.ai_mentor_thoughts set title = v_title, category = v_category,
        content = v_content, tags = v_tags, source_conversation_id = v_source_conversation_id,
        challenge_id = v_challenge_id, allow_context = v_allow_context, updated_at = now()
        where id = v_id and user_id = v_user_id;
      if not found then
        raise exception 'Thought not found' using errcode = '42501';
      end if;
      v_result := jsonb_build_object('id', v_id);
    else
      delete from public.ai_mentor_thoughts where id = v_id and user_id = v_user_id;
      v_result := jsonb_build_object('deleted', found);
    end if;
  end if;

  insert into public.ai_mentor_write_requests (user_id, request_id, action, payload_hash, result)
    values (v_user_id, p_request_id, p_action, v_payload_hash, v_result);
  return v_result;
end $$;

revoke all on function public.manage_ai_mentor_data(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.manage_ai_mentor_data(uuid, text, jsonb) to authenticated;
