# LearningWar — System Architecture (verified against code)

> Supersedes the structural parts of `00-project-overview.md`, which is partly out of date (e.g. it claims a landing page exists). Verified against commit `6489a1c`, 2026-11-15. Live DB state was not inspected.

---

## 1. System context

```
                         ┌─────────────────────────────────────────────┐
  Learner / Mentor /     │              Vercel (Next.js 16)            │
  Admin (browser, PWA)   │                                             │
        │                │  middleware.ts ──► session refresh + guard  │
        │  HTTPS         │  RSC pages  (app/dashboard/**)              │
        └───────────────►│  Server Actions ('use server' *-actions.ts) │
                         │  Route handler  /auth/callback              │
                         └───────┬───────────────────────┬─────────────┘
                                 │ @supabase/ssr         │ @anthropic-ai/sdk
                                 │ (user JWT in cookie)  │ (server-only API key)
                        ┌────────▼─────────┐     ┌───────▼──────────────┐
                        │ Supabase         │     │ Anthropic API         │
                        │  • Auth          │     │  • claude-sonnet-5    │
                        │  • Postgres+RLS  │     │    (generate)         │
                        │  • Triggers/RPC  │     │  • claude-haiku-4-5   │
                        └──────────────────┘     │    (grade)            │
                                                 └───────────────────────┘
        Not wired yet:  Stripe (billing) · Resend (email) · Sentry/Analytics
```

There is **no custom API layer and no background worker**. All writes are Next.js Server Actions calling Supabase with the *user's* JWT, so Postgres RLS is the real authorization boundary. All AI calls happen inside server actions, synchronously, within the request.

## 2. Technology stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js **16.2.6**, App Router, React 19.2 | Breaking changes vs. older Next — read `node_modules/next/dist/docs/` first (AGENTS.md) |
| Language | TypeScript (strict) | `types/database.ts` generated from Supabase |
| Styling / UI | Tailwind v4, shadcn/ui (Radix), lucide-react | Brand blue `#1a6fca`, Spartan imagery |
| Data / Auth | Supabase Postgres + Auth, `@supabase/ssr` | Email/password only |
| AI | `@anthropic-ai/sdk` direct | `ai` / `@ai-sdk/anthropic` installed, unused |
| Hosting | Vercel (implied) | No `vercel.json`, no CI config |
| Package manager | pnpm | |
| Installed, unused | stripe, @stripe/stripe-js, resend, zustand, @tanstack/react-query, recharts | See audit §2.2 |

## 3. Code organization

```
app/
  page.tsx                 redirect → /auth/sign-in   (no landing page)
  auth/                    sign-in, sign-up, forgot-password, callback (+ actions.ts)
  dashboard/
    layout.tsx             auth guard + <Sidebar/>
    page.tsx               LearningCalendar (heatmap) + PorchFeed
    porch-actions.ts       posts / comments / reactions
    sessions/              Knowledge Check page + session-actions.ts
    prep/                  Prep Runner page + prep-actions.ts
    inbox/ [studentId]/    mentor inbox + threaded wall; inbox-actions.ts
    admin/                 role + mentor assignment; admin-actions.ts
    profile/, calendar/
components/<Name>/<Name>.tsx + index.ts   (barrel via components/index.ts)
lib/
  supabase/{server,client,middleware}.ts
  anthropic.ts  prepAI.ts                  AI calls (server-only)
  porchLevels.ts porchStreak.ts ...        pure domain logic / constants
supabase/*.sql            hand-run migrations (not CLI layout — see audit F-08)
docs/, internal-docs/
```
Conventions (unchanged, see `04-conventions.md`): named exports only; folder-per-component with barrel; server components by default; always `await createServerSupabaseClient()`; use `getUser()` not `getSession()`; client components must not import the `@/lib` barrel.

## 4. Request lifecycle & authentication

```
Request ─► middleware.ts (matcher excludes static/assets)
             └─ updateSession(): supabase.auth.getUser() refreshes cookie
                 • no user & not /auth/* → 302 /auth/sign-in?redirectedFrom=…
                 • user on sign-in/sign-up → 302 /dashboard
          ─► app/dashboard/layout.tsx: getUser() again → redirect if none (defense in depth)
          ─► page (RSC) fetches via user-scoped client  → RLS applies
          ─► mutations: client component → server action → getUser() → ownership filter → Supabase
```
Sign-up → Supabase email confirmation → `/auth/callback?code=` → `exchangeCodeForSession` → `/dashboard`. Trigger `on_auth_user_created` creates `profiles`. Password reset links to `/auth/reset-password` which **does not exist** (audit F-09).

**Authorization model**

| Layer | What it enforces today | Gaps |
|---|---|---|
| Middleware / layout | Logged-in vs not | — |
| Page-level role check | `/dashboard/admin` checks `profiles.role='admin'` | Inbox page check not re-verified in actions; admin *actions* have no own check (F-16) |
| Server actions | Own-row filters (`.eq('user_id', user.id)`) | Quiz submit trusts client payload (F-03) |
| RLS | Owner policies on all tables; mentor policies via `is_assigned_mentor()` | `profiles` UPDATE allows `role` (F-01); missing `sessions` DELETE (F-07) |
| SECURITY DEFINER RPCs | — | `assign_mentor`, `promote_to_junior_mentor` unguarded (F-02) |

## 5. Data model (summary)

Full column detail: [`01-data-model.md`](./01-data-model.md).

```
auth.users ─(trigger handle_new_user)─► profiles ──┬─► porch_posts ──┬─► porch_comments
   role: student < junior_mentor < mentor < admin  │                 ├─► porch_likes (spartan|lion|wolf)
                                                   │                 └─(trigger log_porch_activity)─► learning_activity ─► daily_points (view)
                                                   │                                              └─► streaks (1 row/user)
                                                   ├─► sessions       (Knowledge Check; jsonb questions/details)
                                                   ├─► prep_sessions  (track × mode; jsonb questions/details)
                                                   └─► mentor_assignments ─► mentor_messages (threaded wall; read_at)
```
Design choices worth knowing:
- **JSONB for AI artifacts** (`questions`, `details`) keeps the schema flat and resumable; the cost is no relational analytics on answers. Plan a `session_answers` table if per-question analytics (weak spots, spaced repetition) are built.
- **`post_date` ≠ `created_at`**: streaks follow when learning happened. Currently computed in UTC (F-12).
- **Streak in DB** via trigger upsert; the heatmap, however, reads `porch_posts` directly and ignores `learning_activity` (F-10) — two sources of truth.
- **One active mentor per student** via partial unique index.

## 6. Key flows

### 6.1 Daily Porch → streak → rank
```
PorchForm ─► createPost() ─► upsert porch_posts (user_id,post_date)
                              └─ INSERT only: trigger → learning_activity(+2) + streaks upsert
          ─► revalidatePath('/dashboard')
Dashboard RSC ─► LearningCalendar (reads porch_posts) + RankLadder(getPorchLevel(current_streak))
```
Ranks (`lib/porchLevels.ts`): Paides 0 · Paidiskoi 21 · Hebon 41 · Eiren 61 · Hoplite 81 · Hippeis 101 · Lochagos 121 · Polemarch 141 · Ephor 161 · Spartan Legend 180 (days of consecutive streak). Pacing is arbitrary and untested (see PRD §9).

### 6.2 Knowledge Check (current → target)
```
CURRENT   startSession() ─► Sonnet: N questions (50% MC / 50% open) ─► INSERT sessions(in_progress)
                          └─ returns questions INCLUDING correctIndex + rubric  ⚠
          autosave every 15 s ─► saveSessionProgress()
          submitSession(client questions, answers) ─► MC graded locally; open → Haiku per answer (serial) ⚠
                          ─► UPDATE sessions(completed, score, details.results)
TARGET    server holds answer key; client gets public questions only; submit(sessionId, answers) grades from DB row;
          parallel bounded grading; zod-validated JSON; usage logged; quota checked.
```

### 6.3 Prep Runner
Same lifecycle with `track ∈ {interview, sales, pitch}`, `mode ∈ {qa, guide}`; Haiku scores each answer on overall/relevance/clarity/completeness (0–10, averaged ×10). `getRecentPorchTopics()` seeds topic chips from the user's journal (the one place the two product surfaces connect). Study-guide mode makes one Sonnet call (≤400 words, markdown) and stores it as a completed session.

### 6.4 Mentor inbox
Admin assigns mentor ─► `mentor_assignments` ─► RLS function `is_assigned_mentor()` grants the mentor read/post on that student's wall (`mentor_messages` keyed by `student_id`) ─► unread = `read_at is null and sender ≠ me`. (Assignment RPC currently writes the wrong table — F-06.)

## 7. AI integration

| Use | Model (hard-coded) | max_tokens | Calls/session |
|---|---|---|---|
| Quiz generation | `claude-sonnet-5` | 4096 | 1 |
| Open-ended grading | `claude-haiku-4-5-20251001` | 300 | ≈ N/2 (one per open question answered) |
| Prep question gen | `claude-sonnet-5` | 1500 | 1 |
| Prep answer eval | `claude-haiku-4-5-20251001` | 400 | N (one per answered question) |
| Prep study guide | `claude-sonnet-5` | 1500 | 1 |

Pattern: system prompt demands "JSON only" → strip fences → `JSON.parse`. No schema validation, retries, caching, streaming, or usage logging. A parse failure at grading time loses the completed attempt. Recommended: structured outputs/tool-use with a zod schema, retry once, record `usage` per call (see improvement plan P0-4), and centralize model IDs.

**Cost shape (use real numbers from `ai_usage` once logged):** a 10-question quiz ≈ 1 large generation + ~5 small gradings; a 5-question prep ≈ 1 generation + 5 small gradings. Generation dominates tokens; gradings dominate call count/latency. Verify current per-token prices on Anthropic's pricing page before setting plan limits.

## 8. Deployment & environments

- Single Vercel project + single Supabase project (the project ref is hard-coded in the initial migration comment). **No staging environment**, no preview-DB strategy, no migration pipeline (SQL pasted into the dashboard).
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_APP_URL`; planned: `STRIPE_*`, `RESEND_API_KEY`. Add `.env.example`.
- PWA: `manifest.json` (start_url `/dashboard`) + `sw.js` (network-first for dynamic, precache of 3 assets).

## 9. Target architecture (12-month view)

```
Browser/PWA ─► Next.js (Vercel)
                ├─ Server Actions / RSC            (as today)
                ├─ /api/stripe/webhook             subscriptions → entitlements table
                ├─ /api/ai/* streaming routes      ARI mentor via Vercel AI SDK
                └─ cron (Vercel Cron)              streak-at-risk email, weekly reports
              Supabase: prod + staging (branching); migrations via CLI; pgTAP RLS tests in CI
              Queue (Supabase pg_net / Inngest)    long AI jobs: analysis, plans, career reports
              Observability: Sentry + Vercel Analytics + PostHog events; ai_usage ledger
              Entitlements layer: plan → feature flags + quotas (single `can(user, feature)` function)
```
Principle: keep Supabase RLS as the security boundary; add a thin **entitlements** module so billing logic never leaks into feature code.
