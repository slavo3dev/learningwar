# LearningWar — Current State Audit

> **Method:** read every server action, lib module, migration, middleware, auth route, and the product docs in `internal-docs/`. Findings below were verified against code at commit `6489a1c` (main). **The live Supabase database was not inspected** — anything that depends on live DB state is marked *unverified* with the query to check it.
> **Date:** 2026-11-15

---

## 1. One-paragraph summary

LearningWar is a Next.js 16 + Supabase + Claude app. Today it is a **working habit-and-practice MVP**: auth, a daily "Porch" journal with comments/reactions, a streak-driven Spartan rank system, an AI Knowledge Check quiz, an AI Prep Runner (interview/sales/pitch), a mentor inbox, and an admin role panel. It is roughly **4 of the 10 features** in the PRD. It has no payments, no tests, no CI, no analytics, no rate limiting, and **several authorization holes that must be fixed before any public launch** (see `02-improvement-plan.md`, P0 section).

Size: ~65 commits, ~4.7k lines of components, ~1.5k lines of server actions, 7 SQL migrations, 10 DB tables + 1 view.

---

## 2. What exists (verified)

### 2.1 Feature inventory

| Feature | Status | Where | Notes |
|---|---|---|---|
| Email/password auth, password reset request | ✅ Works | `app/auth/*` | Reset *landing page* is missing (see F-09) |
| Route protection | ✅ Works | `lib/supabase/middleware.ts`, `app/dashboard/layout.tsx` | Double guard (middleware + layout) |
| Daily Porch (post/edit/delete, 1 per day) | ✅ Works | `porch-actions.ts`, `PorchForm`, `PostCard` | Delete policy *unverified* in live DB (F-07) |
| Comments (edit/delete own) + 3 reactions | ✅ Works | `porch-actions.ts`, `ReactionIcons` | Can't react/comment on own post |
| Feed: pagination (20), filter mine/all, search by user | ✅ Works | `PorchFeedList` | Search is by author, not post text (GIN index unused) |
| Heatmap + streak + 10-rank ladder | ✅ Works, **porch-only** | `LearningCalendar`, `HeatmapGrid`, `RankLadder` | Computed from `porch_posts` directly; sessions never count (F-10) |
| Knowledge Check (AI quiz, resumable, timer) | ✅ Works, **gradable by cheating** | `session-actions.ts`, `lib/anthropic.ts`, `SessionRunner` | F-03 |
| Prep Runner (Q&A scored 4 dims + study guide) | ✅ Works | `prep-actions.ts`, `lib/prepAI.ts`, `PrepRunner` | RLS fix migrated (0910) |
| Mentor inbox (threaded wall, unread, read receipts) | ✅ Works | `inbox-actions.ts`, `MessageThread` | N+1 unread query |
| Admin panel (roles, mentor assignment) | ⚠️ Partially broken | `admin-actions.ts`, `UserRoleManager` | F-01, F-02, F-05 |
| Profile (edit, rank, stats) | ✅ Works | `profile-actions.ts` | Timezone/avatar fields never editable |
| PWA (manifest + service worker) | ✅ Works | `public/sw.js` | Minimal precache |
| Payments (Stripe) | ❌ Not built | — | Dependency only |
| Email (Resend) | ❌ Not built | — | Dependency only |
| Streaming AI mentor ("ARI") | ❌ Not built | — | PRD's headline feature; quiz is non-conversational |
| Learning Plan Engine | ❌ Not built | — | |
| YouTube Notes | ❌ Not built | — | |
| AI Learning Analysis | ❌ Not built | — | |
| Career Trend Analyzer | ❌ Not built | — | |
| Cohorts / groups | ❌ Not built | — | `profiles.cohort_id` dangles |
| Landing / marketing page | ❌ Not built | `app/page.tsx` | It's a 1-line redirect to sign-in. Older docs claim a landing page exists — it doesn't |

### 2.2 Dependencies installed but unused

`stripe`, `@stripe/stripe-js`, `resend`, `zustand`, `@tanstack/react-query`, `recharts`, `ai`, `@ai-sdk/anthropic`. None are imported anywhere in `app/`, `components/`, or `lib/`. They add install weight and misleading signal; either build with them or remove them.

### 2.3 Engineering hygiene

| Area | State |
|---|---|
| Tests | **None.** No framework installed. |
| CI/CD | **None** in repo (Vercel git integration assumed) |
| Lint | ESLint + prettier config present; `lint` script works |
| Type safety | Strict TS, generated `types/database.ts` — but see schema drift (F-08) |
| Error monitoring / analytics | None (PRD names Sentry + Vercel Analytics) |
| Rate limiting / cost control on AI | None |
| Input validation | Ad-hoc `trim()` checks; `zod` and `react-hook-form` installed but unused on server actions |
| Env var documentation | Only in `docs/architecture/04-conventions.md`; no `.env.example` |
| Middleware file | Uses `middleware.ts`. **Next.js 16 renamed this convention to `proxy`** — verify against `node_modules/next/dist/docs/` (AGENTS.md requires this) and migrate if deprecated |

---

## 3. Findings

Severity: **P0** exploitable / data-integrity, fix before launch · **P1** broken feature or major risk · **P2** quality/scale · **P3** polish.

### P0 — Security & integrity

#### F-01 · Any user can make themselves admin (privilege escalation) — P0
`profiles_update_own` is `for update using (auth.uid() = id)` with **no column restriction** and no `with check`. `role` is a column on `profiles`. Supabase exposes the REST API with the public anon key, so any signed-in user can run:
```js
supabase.from('profiles').update({ role: 'admin' }).eq('id', myId)
```
Admin then unlocks: all-wall reads of mentor messages, mentor assignment management, the admin panel. **Verify:** try it with a test student account. **Fix:** see plan item P0-1 (revoke column UPDATE, or a trigger that rejects role/mentor_id/promoted_at changes unless caller is admin).

#### F-02 · `assign_mentor` and `promote_to_junior_mentor` are callable by anyone — P0
Both are `SECURITY DEFINER`, contain **no authorization check**, have no `set search_path`, and Postgres grants `EXECUTE` to `PUBLIC` by default. Any authenticated (even anon-key) caller can promote any user to `junior_mentor` or reassign mentors. Fix: add an `is_admin()` guard inside, pin `search_path`, `revoke execute … from public, anon`.

#### F-03 · Quiz scores are client-trusted (cheatable) — P0 for integrity
`startSession` returns the full `questions` array — **including `correctIndex` and the open-ended `rubric`** — to the browser. `submitSession` then accepts `questions` and `answers` **from the client** and grades against the client-supplied `questions`. A user can post a doctored `questions` array (or just read `correctIndex` from the network tab) and score 100. Same pattern for `topic`/`difficulty` overwrite on submit. Because ranks/leaderboards/mentor reviews will rely on scores, this must be fixed first. Fix: strip answers before sending; on submit, load questions from the DB row by `sessionId` and ignore client copies.

#### F-04 · Unbounded AI cost surface — P0 for a public launch
- `questionCount`, `durationSeconds`, `topic` length are taken straight from the client with no upper bound → a user can request huge counts (each open-ended answer = one Haiku call; `startSession` also blocks on one large Sonnet call).
- No per-user rate limit, daily quota, or spend cap. No auth-tier gating.
- `topic`/`role`/`answer` are interpolated into prompts unescaped (low blast radius today — outputs are only shown to the same user — but becomes a real issue if outputs are ever shared/mentor-visible).
- `finalizePrepQA` and `submitSession` grade answers **sequentially** (`for … await`), so a 10-question submit is 10 serial round trips (slow, and risks serverless timeout; Vercel default function limits apply).
- `JSON.parse` of model output has no schema validation (zod is installed). A malformed response in `submitSession` throws an unhandled error mid-grading *after* the user finished the quiz → results lost.

#### F-05 · Admin role changes depend on an RPC that isn't in the repo — P1
`updateUserRole` calls `rpc('admin_set_role')`. It exists in **no migration file**. If it was created by hand in the dashboard it has unknown auth logic; if not, the admin panel errors. *Verify:* `select proname from pg_proc where proname = 'admin_set_role';`

#### F-06 · Mentor assignment writes to the wrong table — P1
`assignMentorAdmin` calls `rpc('assign_mentor')`, whose only definition (initial schema) does `update profiles set mentor_id = …`. But **everything else** (admin panel read, inbox, RLS `is_assigned_mentor`) uses the `mentor_assignments` table. Unless a newer hand-made version of the function exists in the live DB, assigning a mentor has **no effect** on inbox access. `profiles.mentor_id` is documented as "legacy" — it's still being written. Fix: rewrite the RPC to upsert into `mentor_assignments` (deactivate the previous active row, insert new), with an admin check.

### P1 — Broken or risky behavior

#### F-07 · `sessions` has no DELETE policy; `porch_posts` delete policy is unverified — P1
- `sessions` has select/insert/update policies only. `deleteSession` and `abandonSession` call `.delete()` and return success while deleting 0 rows (same silent-failure class as the prep_sessions bug). Fix with a `sessions_delete_own` policy.
- `porch_posts_delete` exists only in `lib/supabase/migrations/xxxx_porch_feed.sql` — a stale draft for a *different* schema (`author_id`, `content`) that was never the real one. The real `supabase/` migrations don't create it. Recent commits titled "delete option" suggest it may have been added by hand. **Verify with `pg_policies`.**
- General root cause: **no automated RLS coverage check** (the pattern has now bitten three tables).

#### F-08 · Schema drift: migrations don't reproduce the database — P1
A fresh environment built from `supabase/*.sql` would not work:
- `prep_sessions` table: never created in any migration.
- `sessions.difficulty`, `sessions.details`: used by code, in no migration (initial `sessions` only has `id,user_id,topic,score,completed_at`).
- `profiles.email`, `profiles.show_email`: used by the feed query, in no migration.
- `admin_set_role`: absent (F-05).
- Two near-duplicate `prep_sessions_rls` migrations (`20260714…` and `20260910…`); the second is idempotent, the first is not.
- A dead `lib/supabase/migrations/` folder with `xxxx_` files describing an obsolete schema (and `internal-docs/learningwar_migration.sql`, a 700-line aspirational schema). These are traps for the next developer.
- `supabase/` is not the Supabase CLI layout (`supabase/migrations/…`), so `supabase db reset/push` can't be used.

#### F-09 · Password reset dead-ends — P1
`forgotPassword` sends `redirectTo=…/auth/callback?next=/auth/reset-password`. **There is no `/auth/reset-password` page.** The user exchanges the code, lands on a 404, and has no way to set a new password. Additionally `signUp` collects `username`/`fullName` into auth metadata, but `handle_new_user()` ignores metadata and generates `email_prefix_xxxx`, so the sign-up form's username/name inputs are silently discarded.

#### F-10 · AI sessions don't count toward streaks, heatmap, or ranks — P1 (product)
`log_porch_activity` only fires for porch posts. `learning_activity` (with an `activity_type = 'session'` enum value) is never written for sessions, and the heatmap doesn't read `learning_activity`/`daily_points` at all — it counts `porch_posts` rows. The PRD says session = +3 pts. Result: a user who does a 30-minute prep session but doesn't journal shows as inactive and loses their streak. Also: `daily_points` view and `learning_activity` table are effectively dead code today.

#### F-11 · Email addresses leak to every signed-in user — P1 (privacy)
The feed query selects `author:profiles(…, email, show_email, …)` and `profiles_select_all` allows reading all columns. `PostCard` hides the email in the UI when `show_email` is false, but **the address is still in the response payload** (and directly queryable via the Supabase API). Fix: move email out of `profiles` (or into a view that nulls it unless `show_email`), or select only when `show_email = true`.

#### F-12 · Streak/date logic uses UTC, ignores the user's timezone — P1
`post_date` is `new Date().toISOString().slice(0,10)` (UTC). `profiles.timezone` exists but is never set or read. A user in Los Angeles posting at 6 pm local gets tomorrow's date; evening posters in the Americas and early-morning posters in Asia/Oceania will see "missed" days and broken streaks. For a product whose core mechanic is a streak, this is a retention bug. The same UTC assumption is in `LearningCalendar` (`getRangeStart`, server local time). Also: the trigger fires only on INSERT, so a back-dated post can *reset* a streak (the `else 1` branch) — streak math is not order-independent.

### P2 — Scale, quality, maintainability

| ID | Issue | Detail |
|---|---|---|
| F-13 | N+1 inbox query | `getMentorStudentList` issues one count query per student |
| F-14 | Feed payload | Feed selects nested comments + likes + author + streaks for 20 posts per page with no limits on nested rows; search does a two-step lookup |
| F-15 | `lib/index.ts` barrel mixes server + client code | Known footgun (documented); `getUser()`-based pages import the barrel everywhere |
| F-16 | Admin page guard is page-level only | `admin-actions.ts` functions have no role check of their own; they rely on RLS/RPC. Server actions are public endpoints — each should self-authorize |
| F-17 | Server actions throw vs return errors inconsistently | `inbox-actions`/`admin-actions` throw; porch/session actions return `{error}`. Throws surface as a generic Next error page |
| F-18 | Mentor wall has no body length limit or rate limit | `mentor_messages.body` is unbounded text |
| F-19 | Mood scale | DB `1–4`, PRD says `1–5` |
| F-20 | Stale docs | `docs/architecture/03-known-bugs.md` still lists BUG-01 as open (fixed by migration 0910) and BUG-05 "reconstructed SQL" is wrong for the current columns; `00-project-overview.md` claims a landing page; PRD says Next 14 and `claude-sonnet-4-20250514` |
| F-21 | Model IDs hard-coded and mixed | `claude-sonnet-5` and `claude-haiku-4-5-20251001` string literals across two files; no central config, no fallback, no cost tracking |
| F-22 | `.next`/`.env` hygiene | No `.env.example`; keys only described in docs |
| F-23 | Accessibility / i18n | Not audited; Spartan imagery and emoji reactions need alt text/labels review |
| F-24 | PWA | Precaches 3 files only; offline page absent; no push |

### What's good (keep it)

- **Consistent, safe action pattern:** every action authenticates with `getUser()` (not `getSession()`) and double-checks ownership with `.eq('user_id', user.id)` in addition to RLS.
- **Silent-RLS-failure defence** in `finalizePrepQA` (`.select('id')` and zero-row check) — extend this pattern to all mutations.
- **Resumable sessions** with autosave and ref-based timers is genuinely well thought out.
- **Component discipline** (folder-per-component, barrels, named exports) is consistent across 30 components.
- **Cheap-model split:** Sonnet for generation, Haiku for per-answer grading is the right cost structure.
- **Streak as a DB trigger** (authoritative, race-safe via upsert) rather than client math.
- **Porch date semantics** (`post_date` ≠ `created_at`) is a thoughtful design choice.

---

## 4. Feature coverage vs PRD

| PRD feature | Built | Gap |
|---|---|---|
| 1. Knowledge Check (Socratic, streaming, confidence rating) | ~35% | Batch quiz, no streaming, no confidence rating, no weak-spot summary, no next-topic suggestion |
| 2. Daily Porch | ~90% | Mood scale, timezone |
| 3. Learning Calendar heatmap | ~60% | Porch-only; no day drill-down, weekly goal bar, mentor view of student calendars, missed-day nudge |
| 4. Dashboard (skill radar etc.) | ~10% | Feed + heatmap only; Recharts unused |
| 5. Mentor Inbox | ~85% | Works; N+1, no notifications (Resend unused) |
| 6. YouTube Notes | 0% | |
| 7. Mentor system (cohorts, promotion thresholds) | ~30% | Roles + 1:1 assignment only; no cohorts, no auto-promotion criteria |
| 8. AI Learning Analysis | 0% | |
| 9. Learning Plan Engine | 0% | |
| 10. Career Trend Analyzer | 0% | |
| Pricing / paywall | 0% | |

**Net new, not in the PRD, but built:** Prep Runner (interview/sales/pitch) — a distinct second product surface that the PRD and market analysis don't mention. See `business/01-business-overview.md` for how to position it.
