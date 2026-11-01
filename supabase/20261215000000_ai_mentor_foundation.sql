-- Phase 03A foundation. Apply only after review and testing against a
-- representative non-production database; this does not enable the UI.

create table public.ai_mentor_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  accepted_at timestamptz not null default now()
);

create table public.ai_mentor_conversations (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Turn records contain no conversation text and survive conversation deletion
-- so deleting history cannot reset the user's daily request limit.
create table public.ai_mentor_turns (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  conversation_id uuid not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  model text,
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  primary key (user_id, id),
  unique (user_id, id, conversation_id)
);

create table public.ai_mentor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null,
  turn_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(btrim(content)) between 1 and 32000),
  created_at timestamptz not null default now(),
  unique (user_id, turn_id, role),
  foreign key (conversation_id, user_id)
    references public.ai_mentor_conversations (id, user_id) on delete cascade,
  foreign key (user_id, turn_id, conversation_id)
    references public.ai_mentor_turns (user_id, id, conversation_id) on delete cascade
);

create index ai_mentor_conversations_user_updated_idx
  on public.ai_mentor_conversations (user_id, updated_at desc);
create index ai_mentor_messages_conversation_idx
  on public.ai_mentor_messages (user_id, conversation_id, created_at, id);
create index ai_mentor_turns_user_date_idx
  on public.ai_mentor_turns (user_id, created_at);

alter table public.ai_mentor_consents enable row level security;
alter table public.ai_mentor_conversations enable row level security;
alter table public.ai_mentor_turns enable row level security;
alter table public.ai_mentor_messages enable row level security;

create policy ai_mentor_consents_read_own on public.ai_mentor_consents
  for select to authenticated using (auth.uid() = user_id);
create policy ai_mentor_conversations_read_own on public.ai_mentor_conversations
  for select to authenticated using (auth.uid() = user_id);
create policy ai_mentor_turns_read_own on public.ai_mentor_turns
  for select to authenticated using (auth.uid() = user_id);
create policy ai_mentor_messages_read_own on public.ai_mentor_messages
  for select to authenticated using (auth.uid() = user_id);

revoke all on public.ai_mentor_consents, public.ai_mentor_conversations,
  public.ai_mentor_turns, public.ai_mentor_messages from public, anon, authenticated;
grant select on public.ai_mentor_consents, public.ai_mentor_conversations,
  public.ai_mentor_turns, public.ai_mentor_messages to authenticated;

create function public.accept_ai_mentor_consent()
returns void
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentor-user:' || v_user_id::text, 0));
  insert into public.ai_mentor_consents (user_id) values (v_user_id)
    on conflict (user_id) do nothing;
end $$;

create function public.revoke_ai_mentor_consent()
returns void
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentor-user:' || v_user_id::text, 0));
  delete from public.ai_mentor_consents where user_id = v_user_id;
end $$;

create function public.create_ai_mentor_conversation(p_id uuid, p_title text)
returns uuid
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.ai_mentor_conversations%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_id is null or p_title is null or char_length(btrim(p_title)) not between 1 and 120 then
    raise exception 'A valid conversation ID and title are required' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentor-conversation:' || p_id::text, 0));
  select * into v_existing from public.ai_mentor_conversations where id = p_id;
  if found then
    if v_existing.user_id <> v_user_id or v_existing.title <> btrim(p_title) then
      raise exception 'Conversation ID is already in use' using errcode = '22023';
    end if;
    return p_id;
  end if;
  insert into public.ai_mentor_conversations (id, user_id, title)
    values (p_id, v_user_id, btrim(p_title));
  return p_id;
end $$;

create function public.rename_ai_mentor_conversation(p_id uuid, p_title text)
returns void
language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_id is null or p_title is null or char_length(btrim(p_title)) not between 1 and 120 then
    raise exception 'A valid conversation ID and title are required' using errcode = '22023';
  end if;
  update public.ai_mentor_conversations set title = btrim(p_title), updated_at = now()
    where id = p_id and user_id = auth.uid() and title is distinct from btrim(p_title);
  if not found and not exists (
    select 1 from public.ai_mentor_conversations where id = p_id and user_id = auth.uid()
  ) then
    raise exception 'Conversation not found' using errcode = '42501';
  end if;
end $$;

create function public.delete_ai_mentor_conversation(p_id uuid)
returns boolean
language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_id is null then
    raise exception 'A conversation ID is required' using errcode = '22023';
  end if;
  delete from public.ai_mentor_conversations where id = p_id and user_id = auth.uid();
  return found;
end $$;

-- A true result reserves exactly one paid provider attempt. A false result
-- means the request ID has already been used and must not invoke the provider.
create function public.begin_ai_mentor_turn(p_conversation_id uuid, p_turn_id uuid, p_message text)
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
  if v_count >= 20 then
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

revoke all on function public.accept_ai_mentor_consent() from public, anon, authenticated;
revoke all on function public.revoke_ai_mentor_consent() from public, anon, authenticated;
revoke all on function public.create_ai_mentor_conversation(uuid, text) from public, anon, authenticated;
revoke all on function public.rename_ai_mentor_conversation(uuid, text) from public, anon, authenticated;
revoke all on function public.delete_ai_mentor_conversation(uuid) from public, anon, authenticated;
revoke all on function public.begin_ai_mentor_turn(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.accept_ai_mentor_consent() to authenticated;
grant execute on function public.revoke_ai_mentor_consent() to authenticated;
grant execute on function public.create_ai_mentor_conversation(uuid, text) to authenticated;
grant execute on function public.rename_ai_mentor_conversation(uuid, text) to authenticated;
grant execute on function public.delete_ai_mentor_conversation(uuid) to authenticated;
grant execute on function public.begin_ai_mentor_turn(uuid, uuid, text) to authenticated;
