# Challenge Engine design

## Agreed product rules

- Users may have multiple active challenges.
- Pausing does not shift challenge dates or assignments. It is not a rest day: tasks remain actionable and due required tasks remain in adherence.
- Each challenge selects and retains its own IANA time zone at creation; the existing profile time-zone field is not editable today.
- Adherence is completed required tasks divided by required tasks due through the challenge's current local date. Future tasks, optional tasks, and planned rest are excluded; partial completion is not complete. With no due tasks, adherence is unavailable rather than 0%.

## Lifecycle and duration

Challenges support draft, scheduled, active, paused, completed, and archived states. The end date is inclusive: `start date + duration - 1`. Presets are 3, 6, 9, 30, 90, and 300 days; custom durations are positive whole days within the supported calendar date range. Elapsed days are calendar days, clamped to the challenge duration and independent of task adherence or proficiency.

State transition rules and automatic scheduling/completion behavior still need to be implemented and verified. Do not equate elapsed days with demonstrated proficiency.

## Routines and occurrences

Routines describe daily or weekday-based weekly recurrence, an effective date range, category, estimated minutes, required/optional status, and notes. The domain scheduler works in calendar dates, not fixed local 24-hour intervals, and supports bounded generation windows of up to 366 days. Longer challenges must be generated in multiple windows.

An occurrence is identified by its challenge, routine lineage, and original occurrence date. A routine revision has its own ID but keeps its lineage. The proposed database unique constraint on `(challenge_id, lineage_id, occurrence_date)` prevents regenerating an occurrence across revisions. Rescheduling changes the assigned date, not the original occurrence date or task ID.

Tasks support pending, completed, partial, skipped, rescheduled, and planned rest. Rescheduling must remain within the challenge dates. Corrections to completed or skipped tasks are allowed and must add an immutable audit event. A proposed append-only task-event record has a per-user idempotency key. A future transaction must lock the task, validate ownership and state, update the current task snapshot, and insert its event atomically. Retrying the same operation must return the original result, not insert another event. Key reuse with a different payload must be rejected.

Future edits must preserve historical task and event snapshots. New routine revisions and assignment changes should affect future occurrences only; exact transition and correction rules remain to be implemented and tested. No challenge operation writes Porch activity, XP, streaks, or ranks.

## Status

The pure date/recurrence/metrics helpers and a read-only schema foundation exist. Generation into the database, transactional writes, state management, task history protections, goal editing, and application UI are not yet implemented.
