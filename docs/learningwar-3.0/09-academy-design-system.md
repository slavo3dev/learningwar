# Academy application redesign

## Audit and current increment

- The authenticated layout previously used a fixed-width sidebar even on narrow screens. The dashboard contained the Daily Porch feed and the existing activity heatmap.
- Daily Porch, Knowledge Checks, Prep Sessions, the calendar, mentor inbox and profile already have working routes and should be reused. The Porch heatmap remains separate from the challenge schedule.
- Challenge creation and task interfaces require authentication and the compatible challenge database schema; the broader Phase 01 feature remains incomplete.
- The profile schema has no existing appearance field. Appearance uses the signed-in user's `academy_environment` Supabase user metadata; no schema migration is required. The initial selection is rendered from the authenticated user and saved selections are available on subsequent sign-ins.
- The sibling `learningwar-habit` project has six stable environment identifiers. Athenian Marble, Aegean Academy and Imperial Rome are selectable. Attic Bronze, Spartan Academy and Golden Lion are previewed but disabled until dark surfaces and controls are migrated and verified.
- The app has no implemented checkout or subscription flow. Google Tag Manager remains limited to the public homepage and signup page after analytics opt-in. Dashboard analytics hooks are inactive pending the privacy review and renewed consent described in the homepage audit.

The first increment introduces an Athenian-inspired shell, responsive navigation and a Today page with links to real features and the existing heatmap. Daily Porch now lives at `/dashboard/porch`; the existing `/dashboard` route remains the signed-in landing page. Porch mutations invalidate the dashboard layout and its pages. New reflections default to private, while existing posts retain their visibility. The homepage links to the Slavo.io blog and labels the $99/month membership as planned because checkout is not implemented.

## Current styling contract

The default `--academy-*` semantic variables are defined in `app/globals.css` and consumed by the existing shell styles in `app/dashboard/academy.css`, shared Tailwind utilities, feature components, and marketing surfaces. They cover surfaces, foregrounds, borders, focus, interaction, status colors, and the two existing heatmap states. Future environments can override the same variables, but no environment selector or dark palette is implemented.

The theme-aware Academy mark adapts the lion-and-wreath source in the sibling mobile project's `apps/mobile/assets/brand/icon.svg`; static app icons and favicon are generated from that source. The manifest colors are static Athenian defaults, not dynamic environment preferences. The heatmap keeps its existing inactive/active model and activity calculations.

On desktop, navigation is grouped in a sidebar. On smaller screens, a bottom bar links to existing destinations and a native dialog contains the remaining navigation. Challenges and Appearance settings are included for authenticated users. The bottom bar accounts for safe-area insets, and the Porch composer is positioned above it.

The shared environment registry is in `lib/academyEnvironments.ts`. Available palettes override Academy tokens within the authenticated shell; public and authentication branding retain Athenian defaults. The appearance selector previews all six identifiers and persists only available options. `npm run test:academy-environments` checks authorization, validation, focus, normal text, muted text, accent text, and button contrast for the three available palettes on their main surfaces. A separate local Supabase test checks two-user isolation, repeat saves, retained metadata and sign-in persistence with real JWTs. Browser checks against that disposable instance verified Aegean and Imperial selection, refresh and sign-out/sign-in persistence. The settings page had no document overflow at CSS widths 320, 375, 390, 430, 768, 1024, 1440 and 1920. This is not a complete component or accessibility audit; portal-based controls, all pages, real-device and cross-device behavior, and broader authenticated mobile/browser flows still require verification.

## Verification for this increment

- `pnpm run test:academy-ui` checks rendered navigation and the private-by-default composer. `pnpm run test:auth-proxy` and `pnpm run test:challenge-domain` also pass.
- `pnpm exec tsc --noEmit --incremental false` and an isolated `pnpm exec next build --webpack` pass. `pnpm run lint` passes with three existing warnings. Academy UI, auth proxy, challenge domain, validation, database, and local Supabase integration tests pass.
- Authenticated local calendar checks at CSS widths 320, 375, 390, 430, 768, 1024, 1440, and 1920 found no document-level overflow. The heatmap scrolls within its own container. These checks are not a complete accessibility or cross-browser audit.
- Primary text on the primary surface is 13.73:1; accent on the primary surface is 5.60:1; muted text on the secondary surface is 4.61:1. Gold is decorative rather than body text.
- The disposable database does not reproduce the full existing application schema: mentor pages cannot be verified against missing `mentor_messages` and `mentor_assignments` tables. The mobile navigation drawer opened and closed with its close button; Escape did not close it in the shared browser and needs further keyboard verification. Screenshot capture was constrained by the shared browser's viewport behavior; full before-and-after captures and assistive-technology testing remain outstanding.
- No database migration, production deployment or commit was made for this increment.

## Remaining work

1. Complete all six environments and their token contracts, reconciling the brief with the mobile identifiers. Audit third-party portals, status colors, charts, controls and image-based styling before enabling dark themes.
2. Verify user-metadata preference persistence, error recovery, server-rendered initial appearance, cross-device behavior and account isolation against a safe representative Supabase environment.
3. Verify all feature pages and public homepage at the requested sizes against a complete isolated schema. Preserve their behavior, history, privacy and accessibility.
4. Integrate the Challenge Engine through its separately tested operations before displaying real challenges, tasks or progress; keep Porch activity and challenge measurements separate.
5. Implement the requested membership and marketing integrations only with an accurately represented purchase flow and appropriate analytics/privacy review. Do not imply checkout is available when it is not.
6. Perform browser and assistive-technology testing for all six environments and the requested viewport widths, including narrow-screen overflow, keyboard navigation, focus, contrast, zoom, reduced motion and screenshots. Measure Core Web Vitals. These checks are not complete.
