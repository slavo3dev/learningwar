# Phase 01 QA checklist

- [x] Domain tests cover preset/custom durations, leap day, DST boundary dates, recurrence windows, and adherence excluding future/optional/rest tasks.
- [x] Isolated PostgreSQL smoke test checks owner-scoped reads, denied direct writes, duplicate occurrence rejection, and cross-owner parent rejection.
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

The unit tests run with `pnpm run test:challenge-domain` using Node.js 22.6+ with TypeScript stripping. The SQL smoke test uses `tests/challenge-schema.test.sql` and the migration in an isolated PostgreSQL container; it is not a substitute for a Supabase integration or browser test.

To run the SQL smoke test with Docker and a locally available `postgres:latest` image:

```sh
docker run --rm --network none \
  -v "$PWD/supabase/20261214000000_challenge_engine_foundation.sql:/workspace/migration.sql:ro" \
  -v "$PWD/tests/challenge-schema.test.sql:/workspace/test.sql:ro" \
  postgres:latest bash -c 'set -e; install -d -o postgres -g postgres /tmp/challenge-db; gosu postgres initdb -D /tmp/challenge-db --auth=trust >/dev/null; gosu postgres pg_ctl -D /tmp/challenge-db -l /tmp/challenge-db.log -w start >/dev/null; psql -U postgres -d postgres -f /workspace/test.sql; gosu postgres pg_ctl -D /tmp/challenge-db -m fast -w stop >/dev/null'
```
