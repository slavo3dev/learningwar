<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Challenge Engine

- Read `docs/learningwar-3.0/README.md` and the linked design and security documents before changing challenge behavior.
- Challenge dates are civil dates in a fixed per-challenge IANA time zone. Preserve occurrence identity and historical task/event snapshots.
- Do not write challenge results to Porch activity, streaks, ranks, or XP without an explicitly approved design.
- The Phase 01 schema foundation is read-only for authenticated users; do not enable writes without transactional authorization, idempotency, and isolation tests.
