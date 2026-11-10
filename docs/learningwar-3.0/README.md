# LearningWar 3.0 — Phase 01

Phase 01 introduces a Challenge Engine and extends the existing learning calendar. Authenticated users have challenge creation, task-management, Today, and calendar interfaces. The owner reports that the web Challenge Engine is live and working; its hosted schema has not been independently inspected in this session. See the implementation report for historical deployment context and remaining limitations.

1. [Product vision](./01-product-vision.md)
2. [Challenge Engine design](./02-challenge-engine-design.md)
3. [Calendar architecture](./03-calendar-architecture.md)
4. [Data model](./04-data-model.md)
5. [Security and privacy](./05-security-and-privacy.md)
6. [Development roadmap](./06-development-roadmap.md)
7. [QA checklist](./07-qa-checklist.md)
8. [Phase 01 implementation report](./08-phase-01-implementation-report.md)
9. [Academy application redesign](./09-academy-design-system.md)

The existing [current-state audit](../audit/01-current-state.md) records important historical security and schema-drift findings. It predates Homepage 2.0; its claims must be rechecked against the current code and deployed database.

## Phase 03A.2 — Socrates AI Mentor

See the [Phase 03A.2 implementation report](./10-phase-03a2-implementation-report.md) and [Phase 03B implementation report](./11-phase-03b-implementation-report.md) for delivered work, verification, limitations and release prerequisites.

The Phase 03A.2 baseline added an authenticated AI Mentor page and shared Academy panel. Users can grant or withdraw Anthropic consent, create, rename and delete conversations, stream responses, stop generation, retry failed attempts and load earlier messages. Responses support Markdown, code and tables; external images are not loaded. This remains separate from the human Mentor Inbox.

Phase 03B adds user-approved durable memory, an editable learning profile, the private My Thoughts notebook, and bounded context retrieval. Memory use is off until the user enables it; notebook context is off for each entry until explicitly enabled. Retrieval excludes Porch reflections, fitness/health data and human mentor conversations. Challenge retrieval is limited to the user's active Mind challenges and relevant Mind tasks.

Conversations remain until deleted; deleting a conversation removes its messages but retains content-free request records so deletion cannot reset the quota. Deleting an account cascades its records. Consent withdrawal prevents new provider requests but does not delete history or necessarily recall an already-started request. Users should avoid sharing unnecessary sensitive information. Provider data handling and privacy notices still require review before release.

Each user has 20 generation attempts per UTC day, including failed, cancelled and explicitly retried attempts. Reservations are serialized per user before provider calls; a duplicate request ID cannot invoke the provider again. Only the trusted service role can finalize a turn and persist an assistant response. The interface displays incomplete attempts when a server interruption prevents finalization; it does not automatically retry them.

The conversation list currently shows only the 200 most recently updated conversations. Message pagination is limited to the first 10,000 older messages. The mentor has no automatic recovery process for turns left pending by an abrupt server termination.

### Setup and verification

In an isolated environment, apply [`20261215000000_ai_mentor_foundation.sql`](../../supabase/20261215000000_ai_mentor_foundation.sql) first, followed by [`20261215010000_ai_mentor_generation.sql`](../../supabase/20261215010000_ai_mentor_generation.sql). Phase 03B also requires the compatible Challenge Engine schema, then [`20261216000000_ai_mentor_memory.sql`](../../supabase/20261216000000_ai_mentor_memory.sql). All three AI Mentor migrations are required by the complete experience. Do not apply them to production without explicit approval, a schema and migration-history inventory, backup, and representative staging verification. Do not alter the Challenge Engine or its historical records.

For manual Supabase SQL Editor use, run each complete file in that order on staging first; do not run the Phase 03B migration by itself. The user reports applying the migrations manually, and subsequent screenshots show both AI Mentor sections loading. SQL Editor execution does not register migration IDs. A read-only check before that update found no visible `supabase_migrations.schema_migrations` table; verify the current migration history and reconcile it before using `supabase db push`, since an empty history can cause unrelated migrations to be replayed.

The server requires `ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep the service-role key server-only. `AI_MENTOR_MODEL` optionally overrides the default `claude-haiku-4-5-20251001`; `AI_MENTOR_INPUT_USD_PER_MILLION` and `AI_MENTOR_OUTPUT_USD_PER_MILLION` must be configured together to record estimated cost. Without both, cost is unknown. A failed or cancelled request still uses its reservation.

Run `pnpm run test:ai-mentor-db` for isolated PostgreSQL authorization, idempotency, quota, trusted-finalization, memory, profile and notebook checks. Run `pnpm run test:ai-mentor` for mocked streaming, owner-scoped context retrieval and Curriculum Engine contract tests. `node --test tests/ai-mentor-supabase.test.mjs` requires `ACADEMY_DISPOSABLE_INSTANCE=yes`, `ACADEMY_TEST_SUPABASE_URL` and `ACADEMY_TEST_SUPABASE_ANON_KEY` pointing to a disposable loopback project with all three AI Mentor migrations and the compatible Challenge Engine schema installed; set `ACADEMY_TEST_SUPABASE_SERVICE_ROLE_KEY` to also test trusted finalization.

An authenticated local browser workflow and one synthetic real-provider response were verified against a disposable database. This does not establish production compatibility, full accessibility conformance or release readiness.

### Phase 03B — memory and context

The current implementation and its tested scope are documented in the [Phase 03B report](./11-phase-03b-implementation-report.md). The typed [Curriculum Engine input contract](../../lib/aiMentorCurriculumContract.ts) prepares confirmed profile data, approved memories and existing Challenge Engine constraints without creating a second challenge model. It does not generate or activate curricula.
