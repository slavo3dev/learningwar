# LearningWar Homepage 2.0 — Audit

## Pre-redesign state

- `app/page.tsx` redirects `/` to `/auth/sign-in`; there is no public product homepage.
- The repository has no dedicated marketing components or marketing design system. The application uses Geist, Tailwind CSS, and a blue brand accent.
- Existing brand assets include the LearningWar app icons and Spartan-inspired warrior images used by the sign-in and sign-up pages.
- Sign-up and sign-in already work at `/auth/sign-up` and `/auth/sign-in`. The authenticated product is under `/dashboard`.
- The implemented product features to describe are Daily Porch, Knowledge Checks, Prep Runner (interview, sales, and pitch tracks), streak-based ranks, activity calendar/heatmap, mentor-student relationships, and profile/activity history.
- No analytics provider or onboarding flow is configured. The site can emit named browser analytics events for integration, but an analytics provider must be connected to collect them. The onboarding-completion event is defined for future use and is not emitted until that flow exists.
- The runtime environment uses a local `NEXT_PUBLIC_APP_URL`; canonical and share URLs must use this variable, which deployments must set to their public origin.

## Keep

- The LearningWar name, existing icon assets, Geist font, blue accent, and selective Spartan imagery.
- The existing authentication routes and forms, dashboard, Supabase setup, and PWA configuration.
- The installed warrior artwork as the homepage hero image, served through Next.js image optimization.
- Honest references to existing functionality; link calls to action to the existing sign-up and sign-in routes.

## Replace

- Replace the root redirect with a responsive public landing page.
- Replace the generic root metadata description that claims an AI mentor and career intelligence with copy grounded in functionality that exists today.
- Replace any implicit presentation of Knowledge Check topic selection as a structured curriculum with a clear distinction between available practice tracks and curricula that are planned.

## Remove or omit

- Do not add a pricing section until commercial pricing is defined.
- Use only the founder background documented in [`learningwar_complete_PRD.md`](../internal-docs/learningwar_complete_PRD.md): Slavo Popovic mentored developers through slavo.io for more than three years. Do not invent additional biography, testimonials, user counts, usage metrics, or learning outcome claims.
- Do not present personalized onboarding, learning missions, daily recommendations, an expanded AI Mentor, Slavo.io consolidation, or unified web/mobile functionality as available. Mark these as planned where they are previewed.
- Do not change production database schemas as part of this redesign.

## Implementation notes

- Use reusable, named marketing components and semantic landmarks with keyboard-accessible navigation.
- Use `NEXT_PUBLIC_APP_URL` as the metadata base for canonical and Open Graph URLs; configure it to the public site origin in deployment.
- Emit primary CTA and successful registration events into the browser `dataLayer` event interface. Add an onboarding-completed event only when onboarding is implemented. No third-party analytics script is enabled without an analytics configuration.
- Validate the redesign with the repository's lint and production build commands. No dedicated unit or end-to-end test runner is configured in `package.json`.
