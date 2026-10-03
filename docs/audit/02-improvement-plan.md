# LearningWar — Improvement Plan

> Companion to [`01-current-state.md`](./01-current-state.md). Finding IDs (F-xx) refer to that file.
> Effort: **S** < ½ day · **M** 1–2 days · **L** 3–5 days · **XL** > 1 week (single developer, rough).
> **Draft SQL below has not been run against your database.** Test on a Supabase branch/staging project first; check each "Verify" query on production before and after.

---

## 0. Sequencing at a glance

| Phase | Goal | Items | Total effort |
|---|---|---|---|
| **0 — Lock the doors** (this week, before any new users) | No privilege escalation, no cheating, no silent failures | P0-1 … P0-5 | ~3–4 days |
| **1 — Make the core loop trustworthy** (weeks 2–3) | Streaks correct, all activity counts, reset flow works, schema reproducible | P1-1 … P1-7 | ~1.5 weeks |
| **2 — Make it operable** (weeks 3–4) | Tests, CI, monitoring, cost controls | P2-1 … P2-5 | ~1 week |
| **3 — Make it sellable** (weeks 5–8) | Landing page, onboarding, Stripe, usage gating | see PRD Release R1 | ~3 weeks |
| **4 — Differentiate** (weeks 9+) | Streaming AI mentor, learning plan, analysis | see PRD Release R2/R3 | — |

Do **not** start Phase 3 before Phase 0 is done: charging money while any user can set `role = 'admin'` is the one thing that could end the business.

---

## Phase 0 — Lock the doors

### P0-1 · Stop users editing their own `role` (F-01) — S
Verify the hole first (as a normal student, in the browser console of the app or any Supabase client):
```js
await supabase.from('profiles').update({ role: 'admin' }).eq('id', (await supabase.auth.getUser()).data.user.id)
```
If it returns no error, it's open. Fix with column-level privileges (new migration `supabase/20261116000000_lock_profile_privileged_columns.sql`):
```sql
-- Only these columns may be changed by a signed-in user through the API.
revoke update on public.profiles from authenticated, anon;
grant  update (username, full_name, avatar_url, bio, calendar_public,
               timezone, email, show_email, updated_at)
  on public.profiles to authenticated;
-- role, mentor_id, promoted_at, cohort_id, id, created_at are now writable only by
-- SECURITY DEFINER functions / service role.

-- Also add WITH CHECK so a row can't be re-pointed to another user.
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);
```
Caveat: when you add a new user-editable profile column you must add it to the `grant`. Put that in the conventions doc.

### P0-2 · Authorize the privileged RPCs (F-02, F-05, F-06) — M
```sql
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.admin_set_role(target_user_id uuid, new_role user_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if target_user_id = auth.uid() and new_role <> 'admin' then
    raise exception 'admins cannot demote themselves' using errcode = '42501';
  end if;
  update public.profiles
     set role = new_role,
         promoted_at = case when new_role <> 'student' then now() else promoted_at end,
         updated_at = now()
   where id = target_user_id;
end $$;

-- Rewrite assign_mentor to use the table everything else reads (mentor_assignments)
create or replace function public.assign_mentor(student_id uuid, mentor_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles p
                 where p.id = assign_mentor.mentor_id
                   and p.role in ('junior_mentor','mentor','admin')) then
    raise exception 'target user is not a mentor';
  end if;
  update public.mentor_assignments ma set status = 'inactive'
   where ma.student_id = assign_mentor.student_id and ma.status = 'active'
     and ma.mentor_id <> assign_mentor.mentor_id;
  insert into public.mentor_assignments (student_id, mentor_id, status)
  values (assign_mentor.student_id, assign_mentor.mentor_id, 'active')
  on conflict (student_id, mentor_id) do update set status = 'active', assigned_at = now();
  update public.profiles set mentor_id = assign_mentor.mentor_id   -- keep legacy column in sync until dropped
   where id = assign_mentor.student_id;
end $$;

create or replace function public.promote_to_junior_mentor(student_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  update public.profiles set role = 'junior_mentor', promoted_at = now()
   where id = promote_to_junior_mentor.student_id and role = 'student';
end $$;

revoke execute on function public.admin_set_role(uuid, user_role),
                           public.assign_mentor(uuid, uuid),
                           public.promote_to_junior_mentor(uuid)
  from public, anon;
grant execute on function public.admin_set_role(uuid, user_role),
                          public.assign_mentor(uuid, uuid),
                          public.promote_to_junior_mentor(uuid)
  to authenticated;
```
Verify afterwards: as a student, `rpc('assign_mentor', …)` must error `admin only`; as admin, assigning a mentor must create a row in `mentor_assignments` and the mentor's `/dashboard/inbox` must list the student.
App-side (S): add an explicit `requireAdmin()` helper and call it first in every function in `admin-actions.ts` (F-16).

### P0-3 · Make quiz grading server-authoritative (F-03) — M
1. `startSession`: persist full `questions` (with `correctIndex`, `rubric`) in the DB as today, but return a **sanitized** copy to the client:
   ```ts
   const publicQuestions = questions.map(({ correctIndex, rubric, ...q }) => q);
   return { questions: publicQuestions, sessionId };
   ```
2. `submitSession({ sessionId, answers })`: **drop** `topic`, `difficulty`, `questions` from the input. Load the row with `.eq('id', sessionId).eq('user_id', user.id).eq('status','in_progress').single()`, grade against `row.questions`, update. Reject if status ≠ `in_progress` (prevents re-submitting to farm score).
3. `getInProgressSession` (resume path): sanitize the same way before sending to the client.
4. Enforce the timer server-side: compare `now - created_at` with `duration_seconds` + grace.
5. Same review for `finalizePrepQA` (currently trusts client `questions`/`track`/`topic` too — lower impact since scoring is AI-based, but still overwrites row fields).
6. Open-ended grading: validate model output with zod; on parse failure mark that answer `needs_review` instead of throwing; grade answers with `Promise.all` (bounded concurrency ~4) — also fixes the serial-latency issue in F-04.

### P0-4 · Bound the AI cost surface (F-04) — M
- Validate every action input with zod: `topic ≤ 200 chars`, `role ≤ 200`, `answer ≤ 4,000`, `questionCount ∈ [3, 12]`, `durationSeconds ∈ {0…3600}`, `difficulty`/`track` as enums.
- Add a usage ledger and quota (works on free *and* paid tiers):
  ```sql
  create table public.ai_usage (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    kind text not null,             -- 'quiz_generate' | 'quiz_grade' | 'prep_generate' | 'prep_grade' | 'prep_guide'
    model text not null,
    input_tokens int, output_tokens int,
    created_at timestamptz not null default now()
  );
  create index on public.ai_usage (user_id, created_at desc);
  alter table public.ai_usage enable row level security;
  create policy "ai_usage_select_own" on public.ai_usage for select to authenticated using (auth.uid() = user_id);
  -- writes: server (service role) only → no insert policy for authenticated
  ```
  Check `count(*)` over the trailing 24 h before each generation call; return `{ error: 'Daily limit reached' }`. Record `message.usage` after each call. This also gives you the data for pricing (see business doc §6).
- Centralize models in `lib/aiConfig.ts` (`QUIZ_MODEL`, `GRADER_MODEL`, env-overridable) (F-21).
- Set `maxDuration` on the server-action routes that grade, or move grading to a background job when sessions grow.

### P0-5 · Missing DELETE policies + a guardrail (F-07) — S
```sql
drop policy if exists "sessions_delete_own" on public.sessions;
create policy "sessions_delete_own" on public.sessions
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "porch_posts_delete_own" on public.porch_posts;
create policy "porch_posts_delete_own" on public.porch_posts
  for delete to authenticated using (auth.uid() = user_id);
```
Guardrail (ROAD-01 in the old docs): a CI/SQL check that fails if any public table has RLS enabled but lacks any of select/insert/update/delete where the app uses it:
```sql
select c.relname, array_agg(p.cmd) as cmds
from pg_class c join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
left join pg_policies p on p.schemaname = 'public' and p.tablename = c.relname
where c.relkind = 'r' and c.relrowsecurity
group by c.relname order by 1;
```
Also in app code: every `.update()/.delete()` should chain `.select('id')` and treat zero rows as an error (the pattern `finalizePrepQA` already uses). A tiny `mutateOrThrow()` helper makes this one line.

---

## Phase 1 — Make the core loop trustworthy

### P1-1 · Make migrations reproduce the database (F-08) — M
1. In the Supabase dashboard / CLI: `supabase db dump --schema public` from production and diff against `supabase/*.sql`.
2. Create a **baseline** migration (`0000_baseline.sql`) from the dump; move the folder to the CLI layout `supabase/migrations/<timestamp>_*.sql`; add `supabase/config.toml` (`supabase init`).
3. Delete the dead material: `lib/supabase/migrations/xxxx_*.sql` and either delete or clearly archive `internal-docs/learningwar_migration.sql` (it describes a 12-table aspiration, not reality).
4. Merge the two `prep_sessions_rls` migrations into history (keep the idempotent one).
5. Prove it: `supabase db reset` on a clean local DB, run the app against it.
6. Regenerate `types/database.ts` and commit (see warnings in conventions doc).

### P1-2 · Fix password reset + sign-up metadata (F-09) — S
- Add `app/auth/reset-password/page.tsx` + `ResetPasswordForm` calling `supabase.auth.updateUser({ password })`; handle the expired-link error code already routed by `callback/route.ts`.
- `handle_new_user()`: read `new.raw_user_meta_data->>'username'` and `'full_name'`, validate (`^[a-z0-9_]{3,24}$`), fall back to the generated name on conflict (`exception when unique_violation`). Add `set search_path = public`. Also copy `new.email` into `profiles.email`.
- Validate username server-side in `signUp` and `updateProfile` (format + length), and return friendly duplicate errors.

### P1-3 · Timezone-correct posting and streaks (F-12) — M
- Capture timezone at sign-up/first login from `Intl.DateTimeFormat().resolvedOptions().timeZone`; add a selector in Profile.
- `createPost`: `post_date = formatInTimeZone(now, profile.timezone, 'yyyy-MM-dd')` (`date-fns` v4 + `@date-fns/tz` or `Intl`) instead of the UTC slice. Same for `LearningCalendar`'s range start.
- Make the streak trigger **order-independent**: on any insert/delete of a `learning_activity` day, recompute the streak from the user's distinct activity dates (a small `recalculate_streak(user_id)` function using the gaps-and-islands pattern) instead of the incremental `else 1` branch; also fire on DELETE so deleting a post updates the streak (currently deleting does not).
- Decide and document the rule for "streak at risk": current_streak should read as 0 in the UI if `last_active_date < today - 1 day` (today the stored value stays stale until the next post).

### P1-4 · Count all learning activity (F-10) — M
- Add a `log_activity(p_user, p_date, p_type, p_points, p_ref)` SECURITY DEFINER function (idempotent on `(user_id, activity_type, ref_id)`); call it when a quiz/prep session is **completed** (3 pts) and when a mentor message is read (1 pt). Streak recomputation (P1-3) then derives from all activity types.
- Point `LearningCalendar` at `daily_points`. **Make the view `with (security_invoker = true)`** — views run as their owner and bypass RLS by default, which would expose every user's activity.
- Ranks: keep them keyed to `current_streak`, but now the streak includes sessions — which matches the product promise "learn daily".

### P1-5 · Email privacy (F-11) — S
Remove `email` from the feed select; add a `public_profiles` view exposing `id, username, full_name, avatar_url, role, case when show_email then email end as email, bio` (security-invoker off intentionally, no sensitive columns). Point feed/inbox/admin queries at it; restrict `profiles_select_all` or revoke column SELECT on `profiles.email` from `authenticated`.

### P1-6 · Mentor-side performance and hardening (F-13, F-18) — S
Replace the N+1 with one grouped query / RPC (SQL is in the old ROAD-03). Add `check (char_length(body) between 1 and 2000)` to `mentor_messages`, trim + validate in `postWallMessage`, and add `revalidatePath` for the student wall.

### P1-7 · Next.js 16 conformance — S
Read `node_modules/next/dist/docs/` (per `AGENTS.md`), confirm whether `middleware.ts` is deprecated in favour of `proxy.ts`, migrate if so, and re-test auth redirects. Add `.env.example`.

---

## Phase 2 — Make it operable

### P2-1 · Tests (no framework exists) — M–L
| Layer | Tool | First tests |
|---|---|---|
| Unit | Vitest | `getPorchLevel` boundaries, streak calc, JSON extraction, zod schemas |
| RLS / SQL | pgTAP or Vitest against local Supabase | **Each table × each role × each CRUD op** (student cannot read other's session, cannot set role, cannot call admin RPCs, mentor only sees assigned students) — this is the highest-value suite |
| Server actions | Vitest + mocked Supabase/Anthropic | submit can't be forged; quota enforced; zero-row mutation → error |
| E2E | Playwright | sign-up → post → streak 1 → prep session → results → delete; mentor/admin flows; reset password |

### P2-2 · CI — S
GitHub Actions: `pnpm i --frozen-lockfile`, `tsc --noEmit`, `eslint`, `vitest`, `next build`, plus the RLS suite against `supabase start`. Block merges on red.

### P2-3 · Observability — S
Sentry (server actions + client), Vercel Analytics, and **product events**: `signup`, `first_post`, `streak_3/7/30`, `session_started/completed`, `prep_started/completed`, `mentor_message_sent`, `upgrade_clicked`. Without these there are no activation/retention numbers to run the business on (see business doc §8).

### P2-4 · Dependency & code hygiene — S
Remove or use the idle dependencies (`stripe`, `resend`, `zustand`, `@tanstack/react-query`, `recharts`, `ai`, `@ai-sdk/anthropic`) — keep the ones in Phase 3/4 plans, delete the rest. Split `lib/index.ts` into `lib/server.ts` and `lib/shared.ts` (F-15). Standardize action return type `{ ok: true, data } | { ok: false, error }` (F-17). Delete `docs/architecture/03-known-bugs.md` content that is now fixed or fold it into this plan.

### P2-5 · Scale touch-ups — S
Search post text with the existing GIN index (`websearch_to_tsquery`) instead of author-only search; cap nested comments in the feed (`limit` + "view all"); add `cohort_id` FK only when cohorts are built.

---

## Phase 3/4 — Product work

Tracked in [`../product/02-prd.md`](../product/02-prd.md) as Releases R1 (launchable), R2 (retention + monetization), R3 (differentiation). Headlines:

1. **Landing page + onboarding** (explain Agoge/ranks/Porch; the first-login experience is currently a bare feed).
2. **Stripe billing** with 3 tiers and usage gating on AI features — builds on `ai_usage` from P0-4.
3. **Transactional email** (Resend): confirmation branding, streak-at-risk nudge, mentor reply notification.
4. **Streaming Socratic mentor** ("ARI") replacing the batch quiz as the flagship (PRD feature #1).
5. **Learning Plan Engine**, **AI Learning Analysis**, **Career Analyzer** — in that order (cheapest/most reusable first).

---

## Acceptance checklist for "safe to invite external users"

- [ ] A student cannot change their own `role`, `mentor_id`, or call `assign_mentor` / `promote_to_junior_mentor` / `admin_set_role` (tested by an automated RLS test)
- [ ] `correctIndex`/`rubric` never appear in any response to the browser
- [ ] Quiz submit ignores client-supplied questions and is single-use
- [ ] Per-user daily AI quota enforced; all inputs zod-validated and bounded
- [ ] Delete works for sessions, prep sessions, porch posts (verified in production)
- [ ] Password reset works end to end
- [ ] Emails not present in feed payloads
- [ ] Fresh `supabase db reset` yields a working app
- [ ] Sentry receiving errors; CI green on `main`
