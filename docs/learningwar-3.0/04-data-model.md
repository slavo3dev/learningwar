# Data model

`supabase/20261214000000_challenge_engine_foundation.sql` is a proposed, versioned, additive migration. It has only been exercised in a disposable local PostgreSQL container; it has **not** been applied to any Supabase project.

| Entity | Purpose |
|---|---|
| `challenges` | Owner, objective, category, status, inclusive start/duration, fixed time zone |
| `challenge_goals` | Named measurable target and unit |
| `challenge_milestones` | Named milestone with date and notes |
| `challenge_routines` | Versioned routine, lineage, schedule and planned details |
| `challenge_tasks` | Stable occurrence and reschedulable assigned date, with a snapshot of routine details and current status |
| `challenge_task_events` | Intended immutable history of status/date/time changes and retry key |

Composite owner foreign keys prevent child records from referencing another owner's parent. An occurrence is unique by challenge, routine lineage, and original date, including across routine revisions. Event idempotency keys are unique per user. The migration does not write `porch_posts`, `learning_activity`, `streaks`, or any existing table.

**Important:** this migration grants authenticated users only owner-scoped reads, not writes. It does not by itself implement the transaction, append-only guarantees, ownership checks for write operations, valid IANA zone checks, schedule generation, or timestamp/range validation across related rows. Those are release blockers for a usable engine. Generate Supabase types from an isolated migrated schema after the write contract is finalized; do not hand-edit `types/database.ts`.

The repository's existing Supabase migrations are not currently a reliable full fresh-database baseline; see audit finding F-08. Test the migration against a verified staging baseline before any deployment.
