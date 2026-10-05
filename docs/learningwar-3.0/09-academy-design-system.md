# Academy application redesign

## Audit and current increment

- The authenticated layout previously used a fixed-width sidebar even on narrow screens. The dashboard contained the Daily Porch feed and the existing activity heatmap.
- Daily Porch, Knowledge Checks, Prep Sessions, the calendar, mentor inbox and profile already have working routes and should be reused. The Porch heatmap remains separate from the challenge schedule.
- Challenge creation and task interfaces are integrated into the authenticated application and require the compatible challenge database schema. Follow the documented migration and deployment sequence.
- The profile schema has no existing appearance field. Appearance uses the signed-in user's `academy_environment` Supabase user metadata; no schema migration is required. The initial selection is rendered from the authenticated user and saved selections are available on subsequent sign-ins.
- The sibling `learningwar-habit` project has six stable environment identifiers. All six are selectable: Athenian Marble, Aegean Academy, Attic Bronze, Imperial Rome, Spartan Academy and Golden Lion.
- The app has no implemented checkout or subscription flow. Google Tag Manager remains limited to the public homepage and signup page after analytics opt-in. Dashboard analytics hooks are inactive pending the privacy review and renewed consent described in the homepage audit.

The first increment introduces an Athenian-inspired shell, responsive navigation and a Today page with links to real features and the existing heatmap. Daily Porch now lives at `/dashboard/porch`; the existing `/dashboard` route remains the signed-in landing page. Porch mutations invalidate the dashboard layout and its pages. New reflections default to private, while existing posts retain their visibility. The homepage links to the Slavo.io blog and labels the $99/month membership as planned because checkout is not implemented.

## Current styling contract

The default `--academy-*` semantic variables are defined in `app/globals.css` and consumed by the existing shell styles in `app/dashboard/academy.css`, shared Tailwind utilities, feature components, and marketing surfaces. They cover surfaces, foregrounds, borders, focus, interaction, status colors, and the two existing heatmap states. Each environment overrides this contract within the authenticated shell. Dark environments set the native control color scheme; shared Radix portals use a container inside the shell so they inherit the selected tokens.

The theme-aware Academy mark adapts the lion-and-wreath source in the sibling mobile project's `apps/mobile/assets/brand/icon.svg`; static app icons and favicon are generated from that source. The manifest colors are static Athenian defaults, not dynamic environment preferences. The heatmap keeps its existing inactive/active model and activity calculations.

On desktop, navigation is grouped in a sidebar. On smaller screens, a bottom bar links to existing destinations and a native dialog contains the remaining navigation. Challenges and Appearance settings are included for authenticated users. The bottom bar accounts for safe-area insets, and the Porch composer is positioned above it.

The shared environment registry is in `lib/academyEnvironments.ts`. Public and authentication branding retain Athenian defaults. Appearance settings preview and persist all six options, while the header provides a selector backed by the same preference operation. `npm run test:academy-environments` checks authorization, validation, text and focus contrast on the main surfaces, status surfaces and buttons for all six palettes. A separate local Supabase test checks two-user isolation, repeat saves, retained metadata and sign-in persistence with real JWTs.

## Verification

- Authenticated local browser checks covered Today, Challenges, Calendar and Appearance in each environment at CSS widths 320, 375, 390, 768, 1024, 1440 and 1920 with no measured document overflow. Challenge creation, Porch, sessions, prep, inbox and profile were also checked at 390 and 1440. Empty test accounts do not cover populated feature states.
- The mobile drawer was checked for keyboard focus confinement, Escape dismissal and focus restoration. A temporary local test page confirmed that the shared menu and sheet portals inherit Golden Lion colors. Spartan refresh persistence, Golden Lion sign-out/sign-in persistence and a simulated failed save with rollback were checked in the browser.
- Screenshot capture through the shared browser was constrained by viewport scaling; the full screenshot matrix is not suitable for visual sign-off. Real-device, cross-browser, assistive-technology, populated-state and comprehensive WCAG testing remain outstanding. Automated contrast checks are not a conformance claim.
- No production database migration or deployment was made for this increment.

## Remaining work

1. Complete visual sign-off with reliable desktop and mobile screenshots, populated feature states, real devices, browser zoom, reduced motion and assistive technologies.
2. Verify cross-device appearance persistence and all supported browser controls. Keep Porch activity and challenge measurements separate.
3. Implement membership and marketing integrations only with an accurately represented purchase flow and appropriate analytics/privacy review. Do not imply checkout is available when it is not.
