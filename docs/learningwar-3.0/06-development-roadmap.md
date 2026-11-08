# Development roadmap

1. **Foundation — started:** audit existing calendar/schema; agree on concurrency, pause, time zone, and adherence; implement and test date, recurrence, and metric primitives; prepare an owner-read-only schema.
2. **Transactional engine — started:** creation, manual lifecycle, idempotent task generation, and task-event operations have isolated database tests and authenticated, validated server actions. A challenge-only local Supabase test covers real JWTs and ownership. Goal/milestone editing, future-only routine revisions, task notes, comprehensive Supabase verification, and a verified existing-schema baseline remain.
3. **Product UI — started:** challenge creation, list/detail, status and task controls, Today integration, and date-selected calendar tasks and milestones. Future editing, richer calendar indicators, and the complete challenge dashboard remain.
4. **Verification — not complete:** run unit, RLS/integration, multi-user concurrency, DST, browser/accessibility, and regression tests in isolated environments. Generate types from the finalized schema.
5. **Release — not authorized:** review migration and existing schema drift, validate in staging, obtain explicit approval before applying production changes or deploying.

Later phases may consume the stable challenge interfaces for onboarding, AI-assisted planning, fitness/recovery, mentor reports, and web/mobile clients. They are not part of this phase.

## Product backlog after Phase 01

The six Academy environments and account preference persistence are implemented. Socrates Phase 03A.2 and Phase 03B are implemented locally; see the [current implementation and prerequisites](./README.md#phase-03a2--socrates-ai-mentor) and the [Phase 03B report](./11-phase-03b-implementation-report.md). The new memory migration, full real-JWT Supabase workflow, browser/accessibility verification and production compatibility are not yet complete; production deployment is not approved.

Future work includes privacy-reviewed analytics, onboarding, approved AI plans and curricula, physical and mental development, an independent Academy Journal, test-mode billing, reporting, and release verification. These items should not be assumed complete. Existing users must retain access; production migrations, live billing and deployment require explicit approval.
