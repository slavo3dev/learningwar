# LearningWar — Business Overview

> **Provenance:** product vision, pricing and market figures come from `internal-docs/learningwar_complete_PRD.md` and `internal-docs/learningwar_market_analysis.md` (May 2026, founder-authored, **competitor prices and market sizes not independently re-verified here**). "What's built" statements come from the code audit. Sections marked *Recommendation* are my analysis, not existing company decisions.
> **Date:** 2026-11-15 · **Owner:** Prototype.NEXT (founder: Slavo Popovic)

---

## 1. Vision and positioning

**Mission:** *Learning alone is hard, accountability is rare, good mentorship is expensive. We fix all three.*

**Positioning:** a vertical AI + human learning platform for deliberate learners — an AI mentor available 24/7, a human mentor when ready, a daily accountability system, and (planned) career intelligence in one place. Brand idiom: Spartan *agoge* — consistency as military training, with ranks from Paides to Spartan Legend.

**Founding insight:** the founder mentored developers manually (slavo.io, 3+ years); LearningWar productizes that operating model — *daily write-up → mentor feedback → structured practice → role ladder where graduates become mentors*.

## 2. Target customers

| Segment | Need | Willingness to pay | Fit with what's built |
|---|---|---|---|
| **Career-switchers / self-taught developers** (primary in PRD) | Structure, accountability, affordable guidance | High (income transformation) | Porch + quiz fit; mentor layer partly; plan/career features missing |
| **Interview / sales / pitch candidates** (emerged from Prep Runner) | Realistic practice with scored feedback | High, *event-driven* (job hunt, quota, raise) | **Built and differentiated vs. quiz apps**; not yet in strategy docs |
| **Bootcamps / communities / cohort programs** (B2B2C) | Retention and visibility into learner activity | Per-seat; larger contracts | Mentor inbox + roles are the seed; cohorts/reporting missing |
| **Mentors** (supply side) | Income, tooling, a pipeline of students | Revenue share | Inbox exists; no payouts, scheduling, or marketplace |

*Recommendation:* lead with one wedge. Two candidates exist — (a) **developer learning accountability** (habit + mentor), (b) **interview/sales/pitch prep** (clear ROI, shorter sales cycle, already working). A habit app monetizes slowly (long retention curves, low urgency); prep monetizes on urgency. Test both in a 6-week acquisition experiment before building the plan/career engines.

## 3. Product pillars (what the customer buys)

1. **Daily accountability loop** — Porch journal, heatmap, streaks, ranks (built).
2. **AI practice & feedback** — Knowledge Check quiz and Prep Runner (built; Socratic streaming mentor "ARI" planned).
3. **Human mentorship** — assigned mentor, threaded wall, role ladder student → junior mentor → mentor → admin (1:1 built; groups/sprints planned).
4. **Intelligence layer** (planned) — learning plan engine (microlearning + spaced repetition + deliberate practice), AI learning analysis, career trend analyzer, YouTube notes.

## 4. Business model

### 4.1 Planned pricing (from market analysis)
| Tier | Monthly | Annual | Includes |
|---|---|---|---|
| Launch (free) | $0 | $0 | All features, auth-gated (3–6 months, target 100–300 users) |
| Solo | $29 | $249 | AI mentor, porch, calendar, plans, limited analysis/career reports |
| Mentored | $99 | $849 | + assigned junior mentor, weekly check-ins, cohort access |
| Intensive | $199 | $1,699 | + senior mentor, priority replies, quarterly career session |
| Sprint add-on | — | $299 once | 4–6 week project with senior mentor |

Stated ambition: $3M–$9M ARR over 5–10 years (~10,000 students at $249–$849/yr).

### 4.2 Unit economics (framework — fill with measured data)
```
Gross margin per user/month = ARPU − AI cost − mentor cost − payment fees − infra
  • AI cost   = Σ ai_usage tokens × price     ← not measured today; build ledger first (plan P0-4)
  • Mentor    = hours/student/month × mentor hourly cost (or revenue share)   ← dominant cost for Mentored/Intensive
  • Stripe    ≈ 2.9% + $0.30 per charge (check current rates)
```
Illustrative sanity check (assumptions, not data): if a Mentored student needs ~1.5 mentor-hours/month at $25/hr = $37.50 + AI ≈ a few dollars, against $99 ARPU → healthy margin *if* mentors are junior/graduated students; margin collapses if senior mentors are used at market rates. **Solo tier margin depends almost entirely on AI cost per active user — cap with quotas.**

### 4.3 Revenue scenarios (from the market analysis, for orientation only)
Year 1 post-paywall: 200 Solo + 50 Mentored + 20 Intensive + 10 Sprints ≈ **$129k ARR**. These are targets, not forecasts; no funnel data exists yet.

### 4.4 Alternative monetization worth testing
- **Prep credit packs** ($9–$19 / 10 sessions) for event-driven buyers instead of subscription.
- **Cohort/B2B licences** for bootcamps (per-seat, with mentor dashboards and activity reports).
- **Mentor marketplace take-rate** later, once supply exists.

## 5. Competitive landscape

| Group | Examples | They have | LearningWar's edge |
|---|---|---|---|
| Course platforms | Codecademy, Boot.dev, Educative | Content, structure | Habit loop + mentoring; but **no content library** — a real weakness |
| Mentor marketplaces | MentorCruise, Codementor, CodingNomads | Human mentors ($200–$700/mo) | 66–68% cheaper bundle claim (analysis) + AI + habits |
| AI coaches | Rigobot (4Geeks), interview-prep AI tools, ChatGPT/Claude as a tutor | Real-time AI feedback | Accountability + human layer; **general AI assistants are the real substitute and are free** |
| Habit/streak apps | Duolingo-style, GitHub streak culture | Retention mechanics | Domain-specific (deliberate adult learning), mentor visibility |

**Honest assessment:** the combination is unusual, but the marketing claim "no competitor has all 10 features" is weak differentiation — customers don't buy feature counts. Defensibility has to come from (1) the **mentor flywheel** (graduates → mentors → new cohorts), (2) the **accumulated learning record** (journal + scored practice history) that makes switching costly, and (3) a community/brand (founder-led, build-in-public). The biggest risk is that a general-purpose AI tutor makes the "AI mentor" pillar a commodity; the habit + human layers are the moat.

## 6. Go-to-market

| Stage | Tactic | Source |
|---|---|---|
| Free launch | Founder-led distribution (LinkedIn personal brand, slavo.io community → learningwar.com); 80/20 insight/product content rule | PRD brand architecture |
| Activation | Onboarding that explains the Agoge/ranks; first Porch post within 10 minutes of sign-up | *Recommendation* (no onboarding exists today) |
| Retention | Streak-at-risk email/push, mentor reply notifications, weekly digest | *Recommendation* (Resend unused) |
| Referral | Mentor graduates recruit cohorts; public Porch posts as organic content; shareable rank/streak cards | PRD flywheel + *Recommendation* |
| Conversion | Paywall AI quotas and human mentor access; keep Porch + calendar free as top-of-funnel | Market analysis §5 |
| B2B | Pilot with 1–2 bootcamps/communities using cohort dashboards | *Recommendation* |

**Gaps blocking GTM today:** no landing page (root redirects to sign-in), no onboarding, no analytics, no email, no billing.

## 7. Operating model

- **Team (assumed):** founder-led, small. Mentor capacity is the scaling constraint, not software.
- **Mentor supply:** role ladder (junior mentor after ~6 months of activity + strong scores, per PRD) — thresholds are not implemented or automated.
- **Quality & trust:** mentors can read private-to-them student walls; needs a mentor code of conduct, reporting/blocking, and data-retention policy.
- **Support:** none defined. Add a help channel and an in-app feedback widget before launch.

## 8. Metrics (define now, instrument in Phase 2)

| Stage | Metric | Target hypothesis |
|---|---|---|
| Acquisition | Sign-ups/week, source mix | track |
| **Activation** | % posting first Porch entry within 24 h; % completing a first AI session in 7 days | ≥ 40% / ≥ 30% (hypotheses) |
| **Retention** | D7 / D30 retention; weekly active posters; median streak length; % reaching 21-day Paidiskoi rank | D30 ≥ 20% |
| Engagement | Sessions/user/week, prep score trend, mentor messages/student/week | track |
| Revenue | Free→paid conversion, ARPU, MRR, churn, CAC payback | 3–8% conversion |
| Cost | AI $/active user/month, mentor hours/student | ≤ 15% of ARPU for AI |
| Supply | Active mentors, students per mentor, mentor response time (target < 24 h on Intensive) | ≤ 15 students/mentor |

**North-star metric (recommendation):** *weekly learners with ≥ 4 active days* — it captures habit, the product's core promise.

## 9. Risks and mitigations

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| **Security incident** (role escalation, data leak) before launch | High / severe | Phase 0 of the improvement plan; RLS test suite; no marketing until done |
| AI cost runaway / abuse | High / high | Quotas, input caps, `ai_usage` ledger, cheaper-model routing |
| Low retention (habit apps churn fast) | High / high | Streak protection (freeze day), email nudges, mentor touchpoints, measure D30 early |
| Mentor supply/quality can't scale | Medium / high | Junior-mentor ladder, revenue share, group cohorts (1 mentor : 5), AI pre-triage |
| General AI tutors commoditize "AI mentor" | High / medium | Compete on accountability, human layer, and learning record |
| Scope sprawl (10 features, 1 builder) | High / high | One wedge, ship R1 then measure; kill/defer plan/career/YouTube until pull is shown |
| Thematic risk (Spartan/military branding alienates some audiences) | Medium / low | A/B landing copy; keep tone aspirational, not aggressive |
| Compliance: storing personal journals, minors, GDPR/CCPA | Medium / high | Privacy policy, data export/delete, age gate, DPA with Supabase/Anthropic, retention limits |
| Single-founder / key-person | Medium / high | Documentation (this folder), automated tests, simple architecture |

## 10. Strategic recommendations

1. **Fix security first**, then soft-launch to the 100–300 free users the plan already targets — with analytics on.
2. **Pick the wedge** (developer accountability vs. interview/sales prep) using two small landing-page + waitlist experiments.
3. **Build billing + quotas before new AI features**; use real `ai_usage` to set prices.
4. **Treat the mentor flywheel as the product's moat** — instrument mentor response time and student outcomes from day one.
5. **Defer** the Career Analyzer, YouTube Notes, and Plan Engine until activation and D30 retention are measured; build ARI streaming and Learning Analysis (reusing the existing data) first.
