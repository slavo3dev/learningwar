# Phase 01 QA checklist

- [x] Domain tests cover preset/custom durations, leap day, DST boundary dates, recurrence windows, and adherence excluding future/optional/rest tasks.
- [x] Isolated PostgreSQL smoke test checks owner-scoped reads, denied direct writes, duplicate occurrence rejection, and cross-owner parent rejection.
- [x] Isolated PostgreSQL transactions test creation rollback, status changes, rescheduling, correction history, cross-user/anonymous denial, and simultaneous idempotent requests.
- [x] Verify representative owner reads, anonymous denial, direct-write denial, cross-user mutations, and concurrent retries with two authenticated users on isolated local Supabase.
- [ ] Verify all policies, grants, lifecycle states, rescheduling and corrections against a verified full Supabase baseline.
- [ ] Create challenges with each preset and custom duration; validate goals, milestones, time zone, and routine schedules.
- [ ] Generate overlapping schedule windows concurrently without duplicates, including routine revisions.
- [ ] Exercise every lifecycle state, including actionable paused tasks and adherence.
- [ ] Complete, partially complete, skip, rest, and reschedule; retry and refresh; verify event history and idempotency under concurrency.
- [ ] Check future-only edits preserve historical task snapshots and completion records.
- [ ] Verify local date and day boundaries across DST, leap years, differing challenge zones, and users near midnight.
- [ ] Verify adherence, planned/actual time, elapsed days, and category progress independently; planned rest must not be a failure.
- [ ] Verify calendar date selection, historical Porch data, heatmap, streaks, auth, mentoring, and dashboard at mobile and desktop sizes.
- [ ] Run production build, TypeScript, lint, unit, integration, and browser tests against the finished feature.

The unit tests run with `pnpm run test:challenge-domain` and `pnpm run test:challenge-validation` using Node.js 22.6+ with TypeScript stripping. The database tests run with `pnpm run test:challenge-db`, Docker, and a locally available `postgres:latest` image. The test container has no network and is removed after the run. `pnpm run test:challenge-supabase` requires a disposable local Supabase instance with the two challenge migrations and test signups enabled. Set `CHALLENGE_TEST_SUPABASE_URL`, `CHALLENGE_TEST_SUPABASE_ANON_KEY`, and `CHALLENGE_DISPOSABLE_INSTANCE=yes`; the test refuses non-loopback URLs and creates test accounts and records. Never point it at a shared or production database. It exercises real JWTs but mocks the Next.js server client and cache invalidation; browser verification remains necessary.
