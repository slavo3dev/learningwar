# Security and privacy

Challenge objectives, routines, activity, and task events can reveal sensitive personal information. They are private to the owner by default; neither mentors nor administrators gain new access through this foundation.

All six new tables enable RLS with owner-only SELECT policies and have direct user writes revoked. Composite foreign keys enforce matching ownership across parent and child rows. This prevents accidental exposure via the current direct-read surface, but it does not establish a safe write API.

Before enabling writes:

1. Authenticate each server action using `getUser()` and validate all inputs and time zones server-side.
2. Implement transactional database operations with explicit `auth.uid()` ownership checks, a fixed `search_path`, and the minimum necessary execution grants. Deny anonymous access.
3. Protect historical snapshots and task events from update/delete; validate transitions, dates, and routine revision boundaries.
4. Test cross-user reads, writes, IDs, retries, concurrent requests, and rescheduling in an isolated Supabase environment. A zero-row update must not be reported as success.
5. Prevent duplicate occurrence, event, XP, or activity creation; Phase 01 challenge tasks must not generate XP or Porch records.

The historical audit documents broader pre-existing authorization findings. This foundation does not fix those issues, and production policies and schema have not been independently verified here.
