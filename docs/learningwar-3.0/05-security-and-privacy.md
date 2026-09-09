# Security and privacy

Challenge objectives, routines, activity, and task events can reveal sensitive personal information. They are private to the owner by default; neither mentors nor administrators gain new access through this foundation.

The foundation tables and status-event table enable RLS with owner-only SELECT policies and have direct user writes revoked. The creation-request table is private to the transaction functions. Composite foreign keys enforce matching ownership across parent and child rows.

The operations migration exposes narrowly scoped `SECURITY DEFINER` functions to authenticated users, with `auth.uid()` checks, a fixed `pg_catalog` search path, ownership checks, transactional updates, and idempotency controls. The database functions are themselves an authorization boundary: they are callable directly by an authenticated client, not only via server actions. Isolated PostgreSQL tests cover direct-write denial, cross-user access, duplicate requests, and concurrent retries. A separate local Supabase test uses actual authenticated JWTs and checks RLS, direct-write denial, concurrent retries, and action-level isolation.

Before shipping these writes:

1. Keep authenticating each server action using `getUser()` and validating its inputs and time zones server-side.
2. Expand the isolated Supabase checks to cover all operations and compare grants, ownership, RLS, and anonymous denial against a verified staging baseline.
3. Keep historical snapshots and task events protected from update/delete; implement and validate future-only routine revision boundaries.
4. Extend real-JWT tests for rescheduling, all lifecycle states, and history, in addition to the existing PostgreSQL coverage. A zero-row update must not be reported as success.
5. Prevent duplicate occurrence, event, XP, or activity creation; Phase 01 challenge tasks must not generate XP or Porch records.

The historical audit documents broader pre-existing authorization findings. This foundation does not fix those issues, and production policies and schema have not been independently verified here.
