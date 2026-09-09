# Data model

The foundation migration `supabase/20261214000000_challenge_engine_foundation.sql` and operations migration `supabase/20261214010000_challenge_operations.sql` are proposed, versioned, additive migrations. They have been exercised in disposable PostgreSQL and isolated local Supabase instances; they have **not** been applied to any hosted Supabase project.

| Entity | Purpose |
|---|---|
| `challenges` | Owner, objective, category, status, inclusive start/duration, fixed time zone |
| `challenge_goals` | Named measurable target and unit |
| `challenge_milestones` | Named milestone with date and notes |
| `challenge_routines` | Versioned routine, lineage, schedule and planned details |
| `challenge_tasks` | Stable occurrence and reschedulable assigned date, with a snapshot of routine details and current status |
| `challenge_task_events` | Intended immutable history of status/date/time changes and retry key |
| `challenge_status_events` | History and idempotency keys for manual lifecycle transitions |
| `challenge_create_requests` | Private creation payload and retry key mapped to the created challenge |

Composite owner foreign keys prevent child records from referencing another owner's parent. An occurrence is unique by challenge, routine lineage, and original date, including across routine revisions. Event idempotency keys are unique per user. The migration does not write `porch_posts`, `learning_activity`, `streaks`, or any existing table.

The foundation grants authenticated users only owner-scoped reads, not direct writes. The operations migration adds `create_challenge(uuid, jsonb)`, `set_challenge_status(uuid, uuid, text)`, `generate_challenge_tasks(uuid, date, date)`, and `record_challenge_task(uuid, uuid, text, date, integer)` as authenticated transaction entry points. JSON creation accepts `name`, `description`, `objective`, `category`, `start_date`, `duration_days`, `timezone`, and arrays of `goals`, `milestones`, and `routines`. It creates a draft; schedule generation is an explicit separate call. Each request is limited to 128 KiB and at most 100 of each child type.

The database validates the challenge time zone against its installed time-zone database and checks challenge, milestone, and routine date bounds. Generation is bounded to 366-day windows and does not replace existing task snapshots. Event changes and challenge status changes are transactional and use per-user idempotency keys. Direct table writes are still denied. `types/challenge-database.ts` was generated from the isolated challenge-only schema; it does not replace the existing application types or prove the rest of the database matches its migrations. Server actions require authentication. Future-only routine editing and a verified complete application schema are still required.

The repository's existing Supabase migrations are not currently a reliable full fresh-database baseline; see audit finding F-08. Test the migration against a verified staging baseline before any deployment.
