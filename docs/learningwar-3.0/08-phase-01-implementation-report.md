# Phase 01 implementation report

**Current owner-reported status:** The web database and Challenge Engine are live and working. The hosted database and its migration history have not been independently inspected in this session. The deployment and reconciliation observations below describe earlier investigation, not a request to repeat it.

## Current increment

- Audited the current calendar, heatmap, streaks, profile time-zone handling, migrations, authorization patterns, and historical architecture/security audit.
- Captured product decisions: multiple active challenges; fixed challenge time zone; pause does not shift dates or disable tasks; adherence excludes rest, optional, and future tasks and counts only completed required tasks; rescheduling stays within challenge dates; corrections require an audit event.
- Added pure calendar-date, recurrence, elapsed-day, and adherence helpers with focused unit tests.
- Added a non-destructive, owner-read-only schema foundation for challenges, goals, milestones, routine revisions, tasks, and task events. Direct user writes remain disabled.
- Added a separate operations migration for transactional creation, manual status changes, recurrence generation, and idempotent task-event recording. Direct table writes remain disabled.
- Added disposable PostgreSQL isolation and concurrent-request tests, plus `pnpm run test:challenge-db`.
- Added validated, authenticated server actions for existing transaction functions. Their caller supplies idempotency keys, which must be reused for retries of the same request.
- Verified the two challenge migrations and representative action/RPC authorization, RLS and idempotency against two users on an isolated local Supabase stack with real JWTs. Generated separate challenge-only types from that instance.
- Added challenge navigation, a five-step creation form, challenge list and detail pages, status controls, task updates, and recent task history.
- Added a date-selected challenge schedule to the existing calendar and a challenge section to Today. Porch activity and its heatmap remain separate.
- Creation and routine scheduling are separate transactions. A scheduling failure is reported and can be retried; schedule generation uses idempotent operations in windows of at most 366 days. Longer challenges require subsequent manual generation.
- Removed the application availability switch: authenticated navigation, Today, calendar, routes, and server actions now use the Challenge Engine unconditionally. Authorization and ownership remain enforced independently.
- Simplified challenge controls: the current status is shown separately from an unselected status-change menu, upcoming tasks are grouped by challenge day, and eligible tasks have a direct completion action. Other task changes remain available under task options. The schedule control explains that it creates occurrences from existing routines rather than AI-generated plans, and goal-unit guidance now includes examples.

## Not completed

Challenge and future routine editing, task-event notes, richer calendar indicators, and the complete requested dashboard and browser coverage remain incomplete. The acceptance criteria are therefore not yet met.

No production migration or deployment was performed by the assistant during the Phase 01 work. The owner now reports that the web Challenge Engine is live; do not rerun its foundation migrations against the installed schema. `types/database.ts` is intentionally unchanged: the generated `types/challenge-database.ts` describes only the isolated challenge schema, not the full existing application database.

## Verification

| Check | Result |
|---|---|
| `pnpm run test:challenge-domain` | Passed: 4 tests. Node 24 emits a module-type warning. |
| Isolated PostgreSQL schema smoke test | Passed: owner-scoped reads, denied direct writes, duplicate occurrence/event keys, and cross-owner parent rejection. |
| `pnpm run test:challenge-db` | Passed: creation, manual lifecycle, task events, authorization, retries, and concurrent duplicate requests in isolated PostgreSQL. |
| `pnpm run test:challenge-validation` | Passed: 3 validation tests. |
| `pnpm run test:challenge-supabase` | Passed against a disposable challenge-only Supabase stack with real JWTs; Next.js client and revalidation are mocked. |
| `pnpm exec tsc --noEmit --incremental false` | Passed after correcting a stale-cache-masked type error. |
| `pnpm run lint` | Passed with three pre-existing warnings in `PorchFeedList`, `SessionRunner`, and `lib/anthropic.ts`. |
| `pnpm exec next build --webpack` | Passed in an isolated application copy against disposable local Supabase; webpack was used because the shared dependency symlink is outside Turbopack's project root. |
| `pnpm run test:auth-proxy` and `pnpm run test:academy-ui` | Passed. |
| Existing route smoke checks | Homepage and sign-up returned 200; unauthenticated dashboard redirected to sign-in. Browser navigation from homepage CTA to sign-up succeeded. |
| Challenge feature browser checks | Against disposable local Supabase without an availability setting, verified desktop and mobile challenge navigation, all eight links in the mobile drawer, the first-challenge empty state, list and details, creation and activation, task completion, refresh and sign-in persistence, Today, calendar, and signed-out redirect. Porch, Knowledge Check, Prep, Profile, and Mentor Inbox pages returned 200; the existing mentor-table migration was applied only to the disposable instance for the latter two checks. This was not an exhaustive browser suite. |

The isolated SQL smoke test runs a clean PostgreSQL container with minimal `auth.users` and `auth.uid()` stand-ins; it does not verify Supabase deployment, real JWTs, application operations, or existing database policies.

## Database prerequisite and deployment sequence

The authenticated dashboard, calendar, and challenge routes now require the challenge schema. Deploying the application before a compatible database is ready will cause those pages to fail. The existing migration files create `public.challenges` and related tables; they are not safe to run over an incompatible table with the same name.

1. Inventory the actual target schema, migration history, existing data, RPCs, grants, and RLS. Back up the target and test against a representative staging copy. If any existing object conflicts, stop and design a separately reviewed, non-destructive reconciliation; do not rename, replace, or delete existing data as a shortcut.
2. With explicit production approval, apply `supabase/20261214000000_challenge_engine_foundation.sql`, then `supabase/20261214010000_challenge_operations.sql`, using the target's versioned migration process. Confirm both migrations, owner-only RLS, RPC permissions, anonymous denial, cross-user isolation, and idempotent retries before deploying the application. The authenticated RPCs become callable as soon as the operations migration is applied.
3. Deploy the application only after database verification. Smoke-test authentication, challenge creation, task persistence, Today, calendar, and existing Porch activity. If rollout must be reversed, roll back the application to a compatible version; do not remove challenge tables or historical records.

The separate local `learningwar-ai` Supabase instance has an incompatible pre-existing `public.challenges` catalogue table and neither challenge migration recorded. It was not modified. The isolated `supabase-challenge-qa` instance has the challenge tables and RPCs for local verification. Hosted schema compatibility remains unverified.

## Historical Phase 01.6 reconciliation investigation

The running local `learningwar-ai` database is not a copy of this web application's schema. Its recorded migrations match the sibling `learningwar-habit` project. Its `challenges` table is a published curriculum catalogue: `curriculums` and `enrollments` reference it, the mobile database store queries it, and it currently contains three catalogue rows. It must not be replaced with personal challenges.

The conflict extends beyond that table. The existing `profiles` table has a different shape from the web application's profile model, while `mentor_messages` stores a different kind of conversation and has incompatible columns and RLS. Both projects also define an auth-user creation trigger and `handle_new_user` function. The local database contains existing profile and enrollment data. The web application's historical migrations are not a complete fresh schema, and applying them directly to this database would collide with existing objects and could disrupt the sibling application.

A shared-database reconciliation would need separate ownership and names for personal challenges and web mentor messages, an explicit shared-identity/profile mapping, compatible signup behavior and independently verified RLS. The selected approach is instead a dedicated web development database, leaving the mobile database and its catalogue untouched. This does not establish a shared identity or migrate users between the two applications.

The web migration history does not create `prep_sessions` or several columns required by the existing application; it also lacks the `admin_set_role` function. Its historical policies include known security and privacy findings documented in the audit. Consequently, the repository alone does not establish the exact existing web database schema, permissions, or data, and a fresh database cannot safely be described as a verified copy. No active database was modified during this investigation, and hosted database compatibility remains unverified.

The owner has confirmed that a working web Supabase database already exists and requested SQL to add the missing functionality. Before proposing database changes for that instance, run the read-only [`challenge_engine_preflight.sql`](../../supabase/challenge_engine_preflight.sql) in its SQL Editor and review the results. Do not share credentials or personal records. If migration history exists, also check whether versions `20261214000000` and `20261214010000` are recorded; migrations applied manually may not be recorded there.

If all eight challenge objects and all four operation functions are absent and no other dependencies conflict, the existing foundation and operations SQL files are candidates for staged application, in that order, after backup and verification against a representative non-production copy. If any object or function exists, stop and compare its schema, policies, grants and data before deciding on a non-destructive reconciliation. These two files implement the existing Phase 01 foundation and operations only; they do not implement the remaining editing, routine-revision, scheduling-recovery or private-note requirements of Phase 01.6.

The owner-provided preflight output reported all eight challenge objects absent, no matching operations, and no visible migration-history table. This is a schema-only observation, not proof of the complete application's compatibility or backup status. A session artifact combines the two existing migrations in one guarded transaction for manual SQL Editor use. It was tested on disposable empty, conflicting and already-installed PostgreSQL schemas; the existing challenge database isolation, authorization, idempotency and concurrency tests also passed. It has not been applied to the owner's database.

The combined manual script is an alternative to, not an additional migration after, the two individual files. It does not record Supabase migration versions. Before later using a migration-tracking workflow, reconcile its history without rerunning the installed SQL. Test the script on a representative non-production copy first; take a backup and obtain explicit approval before applying it to production. If it reports a conflict, do not remove or rename the existing object. Roll back application code if necessary without deleting challenge data.
