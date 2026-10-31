# Phase 01 QA checklist

- [x] Domain tests cover preset/custom durations, leap day, DST boundary dates, recurrence windows, and adherence excluding future/optional/rest tasks.
- [x] Isolated PostgreSQL smoke test checks owner-scoped reads, denied direct writes, duplicate occurrence rejection, and cross-owner parent rejection.
- [x] Isolated PostgreSQL transactions test creation rollback, status changes, rescheduling, correction history, cross-user/anonymous denial, and simultaneous idempotent requests.
- [ ] Verify all RLS policies and grants with two authenticated Supabase accounts and anonymous requests.
- [ ] Create challenges with each preset and custom duration; validate goals, milestones, time zone, and routine schedules.
- [ ] Generate overlapping schedule windows concurrently without duplicates, including routine revisions.
- [ ] Exercise every lifecycle state, including actionable paused tasks and adherence.
- [ ] Complete, partially complete, skip, rest, and reschedule; retry and refresh; verify event history and idempotency under concurrency.
- [ ] Check future-only edits preserve historical task snapshots and completion records.
- [ ] Verify local date and day boundaries across DST, leap years, differing challenge zones, and users near midnight.
- [ ] Verify adherence, planned/actual time, elapsed days, and category progress independently; planned rest must not be a failure.
- [ ] Verify calendar date selection, historical Porch data, heatmap, streaks, auth, mentoring, and dashboard at mobile and desktop sizes.
- [ ] Run production build, TypeScript, lint, unit, integration, and browser tests against the finished feature.

The unit tests run with `pnpm run test:challenge-domain` using Node.js 22.6+ with TypeScript stripping. The database tests run with `pnpm run test:challenge-db`, Docker, and a locally available `postgres:latest` image. The test container has no network and is removed after the run. These checks are not a substitute for a Supabase integration or browser test.
