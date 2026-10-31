# Development roadmap

1. **Foundation — started:** audit existing calendar/schema; agree on concurrency, pause, time zone, and adherence; implement and test date, recurrence, and metric primitives; prepare an owner-read-only schema.
2. **Transactional engine — not started:** validate challenge input; implement lifecycle operations, goals/milestones and routine revisions; generate task instances idempotently; implement completion, partial, skip, rest, and reschedule with durable idempotency and event history.
3. **Product UI — not started:** responsive challenge creation/management and challenge dashboard; extend the existing calendar with date selection, tasks, milestones, and rest while retaining the Porch heatmap.
4. **Verification — not complete:** run unit, RLS/integration, multi-user concurrency, DST, browser/accessibility, and regression tests in isolated environments. Generate types from the finalized schema.
5. **Release — not authorized:** review migration and existing schema drift, validate in staging, obtain explicit approval before applying production changes or deploying.

Later phases may consume the stable challenge interfaces for onboarding, AI-assisted planning, fitness/recovery, mentor reports, and web/mobile clients. They are not part of this phase.
