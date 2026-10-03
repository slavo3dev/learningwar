# LearningWar — Product Requirements Document (PRD) v2

> Replaces the scope framing of `internal-docs/learningwar_complete_PRD.md` (May 2026, written before implementation). This version is grounded in what exists (see [`../audit/01-current-state.md`](../audit/01-current-state.md)) and organizes the remaining work into shippable releases.
> **Status:** Draft for founder review · **Date:** 2026-11-15
> Priorities: **P0** must ship in the release · **P1** should · **P2** nice to have.

---

## 1. Summary

**Problem.** Self-directed learners and career-switchers lack structure, accountability, and affordable feedback. Courses are passive; mentors cost $200–$700/month; general AI chat has no memory of your habits or goals and no one checking whether you showed up.

**Solution.** A web/PWA platform that makes learning a daily, visible, social habit (Porch + streaks + ranks), gives scored AI practice on demand (Knowledge Check, Prep Runner), and layers in human mentorship through an inbox and role ladder.

**Product principles**
1. **Habit before content.** Everything feeds the daily loop and the streak.
2. **Honest feedback.** Scores are server-authoritative and explainable; the AI is encouraging but not flattering.
3. **Human in the loop.** AI handles volume; mentors handle motivation and judgment.
4. **Private by default for mentor/AI data; public by choice for Porch.**
5. **Cost-aware.** Every AI feature has a quota and a measured cost.

## 2. Users and roles

| Role | Description | Key permissions |
|---|---|---|
| Student | Default sign-up | Own porch/sessions/prep; read public porch; message own mentor |
| Junior mentor | Promoted student (6+ months active, strong scores — to be automated) | + view/post on assigned students' walls |
| Mentor | Promoted by admin | Same as junior + larger caseload, cohort ownership (R3) |
| Admin | Operator | Role changes, mentor assignment, moderation, quotas |

### Personas
- **Dana, career-switcher (28):** learning React nights/weekends; wants someone to notice if she stops; will pay for a mentor if price < $100/mo.
- **Marcus, job-seeker (34):** interview in 10 days; wants realistic questions and honest scoring now; won't keep a subscription after he's hired.
- **Priya, junior mentor (graduate):** wants to give back and earn; needs a clean inbox with context on each student.
- **Sam, community/bootcamp lead:** needs to see which learners went quiet.

## 3. Release plan

| Release | Theme | Exit criteria |
|---|---|---|
| **R0** Hardening | Safe to invite users | All Phase 0 + Phase 1 items in the improvement plan done; acceptance checklist green |
| **R1** Launchable | Acquire & activate | Landing page, onboarding, email, analytics, activity-complete streaks; 100 users onboarded |
| **R2** Monetize & retain | Revenue | Stripe tiers + quotas, notifications, streak freeze, weekly digest; first paying users |
| **R3** Differentiate | Moat | Streaming ARI mentor, learning analysis, plan engine, cohorts |
| **R4** Expand | Reach | Career analyzer, YouTube notes, B2B dashboards, mentor payouts |

## 4. Requirements — what exists (baseline, to keep and harden)

| ID | Feature | Acceptance (current behavior to preserve) |
|---|---|---|
| B-1 | Auth | Email/password sign-up with confirmation, sign-in, sign-out, session refresh |
| B-2 | Porch | One post/day/user; what_learned required; challenges/tomorrow/mood optional; public/private; edit/delete own |
| B-3 | Social | Comment (≤300 chars; edit/delete own) and one of 3 reactions per post; not on own posts |
| B-4 | Feed | 20/page, "load more", filter all/mine, search by author |
| B-5 | Streak & ranks | Streak from consecutive days; 10 ranks by streak (0/21/41/…/180) |
| B-6 | Heatmap | 365-day grid of daily activity |
| B-7 | Knowledge Check | Topic, difficulty (5), count, optional timer; MC + open-ended; autosave 15 s; resume/discard; history; delete |
| B-8 | Prep Runner | Track (interview/sales/pitch) × mode (Q&A / guide); per-answer 4-dimension score; resume; history; delete |
| B-9 | Mentor inbox | Threaded wall per student; unread badge; read receipts |
| B-10 | Admin | Change roles; assign mentors |
| B-11 | Profile | Edit name/username/bio/email-visibility; show rank, streak, totals |
| B-12 | PWA | Installable; start at /dashboard |

## 5. Requirements — R0 Hardening

All items are specified with SQL/code in the improvement plan; summarized as product requirements:

| ID | Requirement | Pri |
|---|---|---|
| R0-1 | Users cannot change their own role, mentor, or promotion fields; privileged RPCs require admin | P0 |
| R0-2 | Quiz/prep scores computed server-side from stored questions; answer keys never sent to client; submit is single-use | P0 |
| R0-3 | Per-user daily AI quota; all inputs validated and bounded; AI usage logged | P0 |
| R0-4 | Delete works for every user-deletable object; mutations that affect 0 rows return an error | P0 |
| R0-5 | Password reset works end-to-end; sign-up username/name are honored | P0 |
| R0-6 | Emails never in client payloads unless user opted in | P0 |
| R0-7 | Migrations reproduce production; staging environment exists | P1 |
| R0-8 | RLS test suite + CI gate | P1 |

## 6. Requirements — R1 Launchable

### 6.1 Landing page & onboarding
**User story:** As a visitor I understand in 10 seconds what LearningWar is and can start free. As a new user I learn how Porch, streaks, and ranks work and make my first post quickly.

| ID | Requirement | Pri |
|---|---|---|
| R1-1 | Public `/` landing page: value prop, how it works (3 steps), rank ladder preview, pricing teaser, FAQ, CTA to sign up. Middleware must allow `/` and marketing routes | P0 |
| R1-2 | First-login onboarding (3 screens max): pick goal (learn a skill / prepare for interview / etc.), set timezone, set reminder preference, explain Agoge/ranks | P0 |
| R1-3 | Empty states with guidance (empty feed, no sessions, no mentor yet) | P1 |
| R1-4 | Prefilled first-post prompt ("What did you learn today?") with one-click templates | P1 |
| R1-5 | Public profile pages + shareable rank/streak card (OG image) | P2 |

### 6.2 Unified activity & dashboard
| ID | Requirement | Pri |
|---|---|---|
| R1-6 | Completing a quiz/prep session logs activity (3 pts) and counts toward the daily streak; porch = 2 pts; reading a mentor reply = 1 pt | P0 |
| R1-7 | Heatmap reads `daily_points`; click a day → drawer with that day's post and sessions | P1 |
| R1-8 | Streak computed in the user's timezone; "streak at risk" state when today is empty | P0 |
| R1-9 | Dashboard summary: streak, longest, rank progress bar to next rank, weekly goal ("4 of 7 days"), recent scores (Recharts line), last mentor message | P1 |

### 6.3 Notifications & email
| ID | Requirement | Pri |
|---|---|---|
| R1-10 | Branded confirmation/reset emails; welcome email | P1 |
| R1-11 | Streak-at-risk reminder (opt-in, at user-chosen local time) via Resend + Vercel Cron | P1 |
| R1-12 | Notify student on mentor reply and mentor on new student message (batched, unsubscribe link) | P1 |

### 6.4 Analytics & operations
| ID | Requirement | Pri |
|---|---|---|
| R1-13 | Product events (signup, first_post, streak milestones, session start/complete, mentor message, upgrade click) | P0 |
| R1-14 | Admin dashboard: users, DAU/WAU, AI usage/cost, mentor response times | P1 |
| R1-15 | Feedback widget + support contact; terms, privacy policy, data export & account deletion | P0 |

## 7. Requirements — R2 Monetize & Retain

### 7.1 Billing and entitlements
| ID | Requirement | Pri |
|---|---|---|
| R2-1 | Stripe Checkout + Customer Portal; plans Solo/Mentored/Intensive monthly & annual (prices per business doc, validate before launch) | P0 |
| R2-2 | Webhook handler → `subscriptions` table (status, plan, period end); idempotent; signature verified | P0 |
| R2-3 | Entitlements module: `can(user, feature)` + quotas per plan (free: Porch, 3 AI sessions/week; Solo: higher/unlimited AI; Mentored: + mentor) | P0 |
| R2-4 | Upgrade prompts at quota exhaustion; grandfather early users 30 days | P1 |
| R2-5 | Prep credit packs (one-time purchase) as an experiment | P2 |

### 7.2 Retention mechanics
| ID | Requirement | Pri |
|---|---|---|
| R2-6 | Streak freeze (1 per week earned or bought) | P1 |
| R2-7 | Weekly digest email: activity, best score, next-rank ETA, mentor note | P1 |
| R2-8 | Rank-up celebration + shareable card | P1 |
| R2-9 | Accountability partner / cohort feed (group of ≤5) | P2 |

### 7.3 Mentor experience
| ID | Requirement | Pri |
|---|---|---|
| R2-10 | Mentor dashboard: assigned students with last active date, streak, latest score, unread count (single query) | P0 |
| R2-11 | Student context panel in the wall view: recent posts, scores, heatmap | P1 |
| R2-12 | Response-time tracking and SLA by plan (Intensive < 24 h) | P1 |
| R2-13 | Mentor guidelines, report/block flow, admin moderation queue | P0 |

## 8. Requirements — R3 Differentiate

### 8.1 ARI — Socratic AI mentor (PRD feature #1)
**Story:** As a learner I have a conversation about a topic where the AI asks, listens, explains my mistakes, probes deeper, and ends with a summary of weak spots.

| ID | Requirement | Pri |
|---|---|---|
| R3-1 | Streaming chat (Vercel AI SDK, already installed) with a mentor system prompt per topic/difficulty | P0 |
| R3-2 | Confidence rating (1–5) per answer; calibration insight (confident-but-wrong) | P1 |
| R3-3 | Session end: score, weak spots, 3 suggested next topics; stored in `session_messages` | P0 |
| R3-4 | Memory: ARI is given the learner's recent porch topics, past weak spots, and plan phase | P1 |
| R3-5 | Safety: prompt-injection-resistant system prompt, content filters, per-session token cap | P0 |

### 8.2 AI Learning Analysis
Weekly/monthly report with accountability %, topic coherence, growth trend, mentor-feedback themes; viewable history; runnable by student or assigned mentor (permissioned). Data bundled by a DB function/snapshot RPC. **P0 in R3**, because it is mostly aggregation over data that already exists.

### 8.3 Learning Plan Engine
Topic + duration (3/6/9/12 months) + hours/day → phased plan with daily micro-lessons, weekly checkpoints, spaced-repetition review schedule, and a project per phase; syncs with calendar; sessions auto-suggested from the current phase. Multiple plans per user. **P1.**

### 8.4 Spaced repetition
Missed/weak quiz questions re-enter a review queue at increasing intervals (needs `session_answers` normalization). **P1.**

### 8.5 Cohorts & mentor types
`cohorts` table (≤5 students per mentor), shared cohort feed, mentor sees all calendars; sprint programs (4–6 weeks). **P1.**

### 8.6 Automated role ladder
Promotion to junior mentor suggested when criteria met (e.g. ≥ 180 active days **or** rank ≥ Hoplite, average score ≥ 80, mentor endorsement); admin approves. **P2.**

## 9. Requirements — R4 Expand

| ID | Feature | Notes |
|---|---|---|
| R4-1 | Career Trend Analyzer | Role + location + experience → report using web search tool; 3/month on Solo; **validate data sources/ToS and show citations** |
| R4-2 | YouTube Notes | oEmbed + IFrame API; timestamped stops; AI summaries; +1 pt per note |
| R4-3 | B2B team dashboards | Org entity, seats, aggregate (not private) activity reports, SSO |
| R4-4 | Mentor payouts / marketplace | Stripe Connect; revenue share |
| R4-5 | Mobile app / push | PWA push first; native only if warranted |

## 10. Non-functional requirements

| Area | Requirement |
|---|---|
| **Security** | RLS on every table with tests per role/op; no client-trusted authority; secrets server-only; admin actions self-authorize; audit log for role changes |
| **Privacy** | Journals/walls private to intended audience; export & delete; minimum data in client payloads; GDPR/CCPA basics; DPA with processors; disclose that answers are sent to Anthropic |
| **Performance** | LCP < 2.5 s on 4G for dashboard; AI submit feedback < 10 s p95 (parallel grading) or async with progress; feed page < 500 ms server time |
| **Reliability** | Autosave never loses > 15 s of work; AI failures degrade gracefully (retry, partial results, "needs review") without losing the attempt; target 99.5% monthly |
| **Scalability** | Single-query mentor lists; indexed queries; background jobs for long AI tasks beyond R2 |
| **Cost** | AI ≤ 15% of ARPU; quotas by plan; model routing (Haiku-class by default, Sonnet-class where quality matters) |
| **Accessibility** | WCAG 2.1 AA; keyboard operable runners; alt text for rank art; reduced-motion respect |
| **Internationalization** | Timezone-correct dates (R1); English first; copy extracted to constants for later i18n |
| **Observability** | Sentry, structured logs, product events, cost dashboard |
| **Quality** | Unit + RLS + E2E tests in CI; preview deployments; migration pipeline with staging |

## 11. Success metrics

| Release | Primary KPI | Target (hypothesis — validate) |
|---|---|---|
| R0 | Open P0 security findings | 0 |
| R1 | Sign-up → first post within 24 h | ≥ 40% |
| R1 | D30 retention | ≥ 20% |
| R2 | Free → paid conversion; paid churn | ≥ 3%; ≤ 6%/mo |
| R2 | AI cost / active user | ≤ 15% of ARPU |
| R3 | Weekly learners with ≥ 4 active days | +30% vs R2 baseline |
| R3 | Mentor median response time | < 24 h |

## 12. Open questions for the founder

1. **Wedge:** developer accountability or interview/sales/pitch prep? (Prep Runner is built but absent from strategy.) Run a waitlist test for each.
2. **Rank pacing:** is 180 days to "Spartan Legend" intentional? (e.g. Hoplite at day 81 — is that the desired ~3-month milestone?) Do ranks decay on streak loss, or is a "highest rank achieved" retained? Today rank = current streak, so one missed day drops a 100-day Hippeis to Paides — this is probably demotivating; consider rank by *total active days* or a streak-freeze mechanic.
3. **Mentor economics:** volunteers, revenue share, or salaried? This determines the Mentored-tier margin.
4. **Free tier shape after launch:** keep Porch + calendar free and gate AI/mentor (as the market analysis suggests)?
5. **Minors / age gate** and **data residency** needs?
6. **Public Porch moderation:** who handles abuse, and what is the policy?
7. **Branding:** is military/Spartan framing right for the target audience (and for B2B buyers)?

## 13. Dependencies and risks (delivery)

- Stripe + Resend accounts, domain DNS, privacy/terms copy (legal review).
- Anthropic rate limits and pricing changes; keep model IDs configurable.
- One-builder capacity: R0 ≈ 1.5 weeks, R1 ≈ 3 weeks, R2 ≈ 3–4 weeks, R3 ≈ 6–8 weeks (rough; re-estimate after R0).
- Supabase single-region/single-project until staging exists.

## Appendix A — Data additions required

| Table | Release | Purpose |
|---|---|---|
| `ai_usage` | R0 | Quota + cost ledger |
| `onboarding` fields on `profiles` (goal, reminder_time, timezone) | R1 | Personalization, nudges |
| `subscriptions`, `entitlements`/plan columns | R2 | Billing |
| `notification_preferences`, `email_log` | R1/R2 | Opt-in + dedupe |
| `session_messages`, `session_answers` | R3 | Conversational ARI, spaced repetition |
| `learning_reports` | R3 | Analysis history |
| `learning_plans`, `plan_phases` | R3 | Plan engine |
| `cohorts` (+ FK from `profiles.cohort_id`) | R3 | Groups |
| `career_reports`, `yt_notes`, `yt_stops` | R4 | Remaining PRD features |

## Appendix B — Mapping to the original PRD

Original features 1–10 → Releases: (1) ARI R3 · (2) Porch ✓ · (3) Calendar ✓ + R1 · (4) Dashboard R1 · (5) Inbox ✓ + R2 · (6) YouTube R4 · (7) Mentor system R2/R3 · (8) Analysis R3 · (9) Plan R3 · (10) Career R4. **New:** Prep Runner (built), billing, onboarding, notifications, hardening.
