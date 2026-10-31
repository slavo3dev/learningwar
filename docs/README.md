# LearningWar — Documentation

Last full audit: **2026-11-15** (commit `6489a1c`). Documents marked ✅ were verified against the code on that date; 🕰 documents are older and partly stale.

## Start here

| # | Document | Audience | What it answers |
|---|---|---|---|
| 1 | [`business/01-business-overview.md`](./business/01-business-overview.md) ✅ | Founder, investors, GTM | What is the business, who pays, pricing, market, risks, metrics |
| 2 | [`product/02-prd.md`](./product/02-prd.md) ✅ | Product, engineering | Requirements by release (R0 hardening → R4 expand), personas, NFRs, open questions |
| 3 | [`architecture/05-system-architecture.md`](./architecture/05-system-architecture.md) ✅ | Engineering | How the system works today and the 12-month target |
| 4 | [`audit/01-current-state.md`](./audit/01-current-state.md) ✅ | Everyone | What exists, what doesn't, 24 findings with severity |
| 5 | [`audit/02-improvement-plan.md`](./audit/02-improvement-plan.md) ✅ | Engineering | Prioritized fixes with draft SQL/code, phases, acceptance checklist |

## Engineering reference (older, still useful)

| Document | Status |
|---|---|
| [`architecture/00-project-overview.md`](./architecture/00-project-overview.md) | 🕰 Useful architecture and conventions; predates Homepage 2.0 — see the [homepage audit](./homepage-2.0-audit.md) |
| [`architecture/01-data-model.md`](./architecture/01-data-model.md) | 🕰 Good column reference; migration notes superseded by audit F-07/F-08 |
| [`architecture/02-features.md`](./architecture/02-features.md) | 🕰 Feature walkthrough; accurate on flows, silent on security gaps |
| [`architecture/03-known-bugs.md`](./architecture/03-known-bugs.md) | 🕰 **Superseded** — BUG-01 is fixed by `supabase/20260910000000_prep_sessions_rls.sql`; remaining items are folded into the improvement plan |
| [`architecture/04-conventions.md`](./architecture/04-conventions.md) | ✅ Still the rules for writing code |

## Product source material

`internal-docs/` (May 2026, pre-implementation): the original PRD, market analysis and an aspirational 12-table SQL file. Treat as vision, not as the current schema. Note `learningwar_migration.sql` and `lib/supabase/migrations/xxxx_*.sql` do **not** match the live schema.

Broader product context:
- `learningwar_complete_PRD.md` — full product requirements document
- `learningwar_market_analysis.md` — market positioning
- `learningwar_migration.sql` — supplemental SQL reference

## Homepage Redesign

- [`homepage-2.0-audit.md`](./homepage-2.0-audit.md) — current-state audit and homepage redesign scope

## LearningWar 3.0

- [`learningwar-3.0/README.md`](./learningwar-3.0/README.md) — Phase 01 design, security, roadmap, QA, and implementation status

## The five things to do first

1. **Verify and close the privilege-escalation holes** — users can potentially set their own `role`; admin RPCs are unguarded (audit F-01, F-02).
2. **Stop sending quiz answer keys to the browser** and grade on the server (F-03).
3. **Cap and meter AI usage** before any public traffic (F-04).
4. Add the missing **DELETE policy on `sessions`** and verify `porch_posts` delete in production (F-07).
5. **Make migrations reproduce the database** and add an RLS test suite to CI (F-08, plan P2-1).

> Reminder (from `AGENTS.md`): this is Next.js 16 — read `node_modules/next/dist/docs/` before writing framework-level code.
