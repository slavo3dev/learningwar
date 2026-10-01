# Challenge Engine design

## Agreed product rules

- Users may have multiple active challenges.
- Pausing does not shift challenge dates or assignments. It is not a rest day: tasks remain actionable and due required tasks remain in adherence.
- Each challenge selects and retains its own IANA time zone at creation; the existing profile time-zone field is not editable today.
- Adherence is completed required tasks divided by required tasks due through the challenge's current local date. Future tasks, optional tasks, and planned rest are excluded; partial completion is not complete. With no due tasks, adherence is unavailable rather than 0%.

## Lifecycle and duration

Challenges support draft, scheduled, active, paused, completed, and archived states. The end date is inclusive: `start date + duration - 1`. Presets are 3, 6, 9, 30, 90, and 300 days; custom durations are positive whole days within the supported calendar date range. Elapsed days are calendar days, clamped to the challenge duration and independent of task adherence or proficiency.

Lifecycle changes are manual; dates do not automatically start or complete a challenge. The transaction supports the following transitions:

| From | Allowed destinations |
|---|---|
| Draft | Scheduled, active, archived |
| Scheduled | Draft, active, paused, archived |
| Active | Paused, completed, archived |
| Paused | Scheduled, active, completed, archived |
| Completed | Active, archived |
| Archived | Draft, scheduled, active, paused, completed |

Reopening retains existing tasks and history. Reusing the same idempotency key and payload returns the original status event; a different key requesting the current status is rejected. Manual transitions do not enforce dates. Do not equate elapsed days with demonstrated proficiency.

## Routines and occurrences

Routines describe daily or weekday-based weekly recurrence, an effective date range, category, estimated minutes, required/optional status, and notes. The domain scheduler works in calendar dates, not fixed local 24-hour intervals, and supports bounded generation windows of up to 366 days. Longer challenges must be generated in multiple windows.

An occurrence is identified by its challenge, routine lineage, and original occurrence date. A routine revision has its own ID but keeps its lineage. The proposed database unique constraint on `(challenge_id, lineage_id, occurrence_date)` prevents regenerating an occurrence across revisions. Rescheduling changes the assigned date, not the original occurrence date or task ID.

Tasks support pending, completed, partial, skipped, rescheduled, and planned rest. Rescheduling must remain within the challenge dates. Corrections to completed or skipped tasks are allowed and add an audit event. The task transaction locks the challenge and task, validates ownership and state, updates the current task snapshot, and inserts its event atomically. Retrying the same operation returns the original event, not another event. Key reuse with a different payload is rejected. Authenticated users cannot directly change or delete events.

Future edits must preserve historical task and event snapshots. New routine revisions and assignment changes should affect future occurrences only; exact transition and correction rules remain to be implemented and tested. No challenge operation writes Porch activity, XP, streaks, or ranks.

## Status

The pure helpers, database operations, and authenticated server actions for creation, manual status changes, task generation, and task events exist. Challenge, Today, and calendar interfaces are available to authenticated users when the required database schema is installed. Tests cover a disposable PostgreSQL instance and a separate local Supabase stack with real authenticated JWTs; a limited authenticated browser journey was also checked. Goal/routine editing and comprehensive browser coverage remain incomplete. The owner reports that the Challenge Engine is live on the web database; the hosted migration history has not been independently checked.
