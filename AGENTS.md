<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Challenge Engine

- Read `docs/learningwar-3.0/README.md` and the linked design and security documents before changing challenge behavior.
- Challenge dates are civil dates in a fixed per-challenge IANA time zone. Preserve occurrence identity and historical task/event snapshots.
- Do not write challenge results to Porch activity, streaks, ranks, or XP without an explicitly approved design.
- The Phase 01 schema foundation is read-only for authenticated users; only separately tested transactional operations may enable writes. Any new write must include authorization, idempotency, and isolation tests.
- Challenge pages, Today, and calendar require a compatible Challenge Engine schema. Verify existing tables and the documented migration sequence before deploying; never replace an incompatible `challenges` table.

## Academy design

- Follow `docs/learningwar-3.0/09-academy-design-system.md` when changing the authenticated application design.
- Keep navigation functional and accessible at mobile and desktop sizes; do not expose unfinished features as available.
- Use semantic theme tokens for all authenticated Academy surfaces, controls, status indicators and activity displays. Check contrast and verify affected surfaces before enabling or changing an environment.
- Reuse the `--academy-*` tokens and theme-aware Academy mark for first-party branding, surfaces, controls and activity displays; keep semantic status colors distinct and verify contrast.
- Academy appearance uses validated `academy_environment` user metadata and the shared environment registry. Portals rendered from the authenticated application must inherit the selected Academy environment; public and authentication pages retain the default branding.

## AI Mentor

- Require explicit provider consent and owner authorization before processing mentor conversations. Keep private reflections and health or fitness data out of context unless the user explicitly permits an appropriate use.
- Reserve AI requests transactionally before calling a provider; enforce per-user limits and prevent duplicate provider calls on retries. Do not send private content to analytics or log it for usage monitoring.
