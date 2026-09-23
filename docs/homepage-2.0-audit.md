# LearningWar Homepage 2.0 — Audit

## Pre-redesign state

- `app/page.tsx` redirects `/` to `/auth/sign-in`; there is no public product homepage.
- The repository has no dedicated marketing components or marketing design system. The application uses Geist, Tailwind CSS, and a blue brand accent.
- Existing brand assets include the LearningWar app icons and Spartan-inspired warrior images used by the sign-in and sign-up pages.
- Sign-up and sign-in already work at `/auth/sign-up` and `/auth/sign-in`. The authenticated product is under `/dashboard`.
- The implemented product features to describe are Daily Porch, Knowledge Checks, Prep Runner (interview, sales, and pitch tracks), streak-based ranks, activity calendar/heatmap, mentor-student relationships, and profile/activity history.
- At the time of this audit, no analytics provider or onboarding flow was configured.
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
- With analytics consent, emit primary CTA and successful registration events into the browser `dataLayer` interface. Add an onboarding-completed event only when onboarding is implemented.
- Validate the redesign with the repository's lint and production build commands. No dedicated unit or end-to-end test runner is configured in `package.json`.

## Analytics setup and privacy

- The site loads Google Tag Manager container `GTM-5KB5K7VN` only after a visitor accepts analytics on `/` or `/auth/sign-up`. Rejecting or leaving the choice unanswered does not load it. The choice is stored in browser local storage; the preferences control on these pages can change it. Revocation reloads the document to stop the loaded container. Existing Google cookies are not automatically deleted.
- Links entering or leaving these pages use full-document navigation because a loaded GTM container cannot be safely unloaded by a Next.js client-side route transition. Preserve this boundary for future navigation to or from these routes. The tag is not included on dashboard, sign-in or other pages.
- The service worker does not intercept or cache cross-origin resources, so GTM and Google tag updates are not served from the application's offline cache.
- This container ID is not a GA4 measurement ID. In GTM, configure and publish an approved GA4 Google tag with the property's measurement ID. Configure custom-event triggers for `primary_cta_click` (parameter `placement`) and `registration_conversion` (parameter `outcome`). `onboarding_completion` is reserved and not emitted. Normal navigation can interrupt a pending event, so conversions may not be exhaustive.
- The loader queues Google consent defaults denying analytics and advertising storage, followed by an analytics-only grant. In GTM, configure consent initialization using Google's consent APIs/templates, require analytics consent for analytics tags, and keep advertising, ad user data and ad personalization denied. Do not add advertising tags without separate consent.
- GTM can execute any published tag. Restrict container access and audit all published tags, triggers and variables. Do not capture form values, authentication details, private content, or URL query strings containing personal data. Configure GA4 page views with sanitized locations, and disable automatic URL or form collection where needed. Review consent text, retention and legal requirements before production use.
- After publishing, verify in GTM Preview and GA4 DebugView that consent, page views and custom events behave as intended. Avoid accepting analytics during ordinary local development unless test traffic is blocked or isolated from the production property.

### Prepared authenticated-page instrumentation (not enabled)

The application has hooks for sanitized dashboard page views and navigation, challenge creation and task completion, Knowledge Check and Prep Session starts and completions, and Porch saves. A Porch save may update an existing entry, so it is not counted as a new post. A prep guide is created completed, so it emits both start and completion. These hooks do not send or queue authenticated-page events: GTM remains restricted to the two public pages. Existing sign-up conversion means confirmation email requested, not confirmed account. Sign-in success is not yet instrumented; its server-side redirect needs a tested solution at rollout.

Before any private-page rollout:

1. Audit every published GTM tag, trigger and variable and restrict publishing access. GTM has full page access, so app-side sanitization alone cannot enforce privacy. Do not load an unreviewed container on authenticated or authentication pages.
2. Configure the Google tag to disable its automatic page view (`send_page_view: false`), disable GA4 enhanced-measurement history page views, and disable automatic URL, form, search, outbound-link and other collection that may expose personal data. Ensure **every** tag and event uses sanitized locations, titles and referrers, not browser defaults. Google documents that disabling `send_page_view` alone does not disable history-based page views.
3. Implement a versioned, explicit opt-in covering authenticated-page analytics; never treat the existing public-only grant as permission for it. Preserve rejection, cross-tab withdrawal including older open tabs, no pre-consent requests or replay, and full-document boundaries until safe unloading is addressed.
4. Only after review and renewed consent, update the page allowlist and loader. Configure GA4 custom-event triggers for the hooks above, map page-view events to GA4 `page_view` with a sanitized absolute `page_location`, and avoid automatic duplicate page views. Implement coverage for sign-in and other public/auth routes; the staged page-view hook currently covers dashboard routes only.
5. Test using isolated traffic in GTM Preview, GA4 DebugView and browser network inspection. Check URLs containing IDs, search parameters and fragments, form interactions, navigation, consent revocation, retries and every published tag. Re-review on every container change. No app-side mechanism can guarantee future remotely published tags will remain safe.
