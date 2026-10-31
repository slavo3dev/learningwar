# Academy application redesign

## Audit and current increment

- The authenticated layout previously used a fixed-width sidebar even on narrow screens. The dashboard contained the Daily Porch feed and the existing activity heatmap.
- Daily Porch, Knowledge Checks, Prep Sessions, the calendar, mentor inbox and profile already have working routes and should be reused. The calendar currently represents Porch activity, not scheduled challenges.
- Challenge database operations are not integrated into the application; there is no challenge creation or task interface. Do not present them as available.
- The profile schema has no existing appearance preference. The sibling `learningwar-habit` project has six environment definitions in `packages/environments`; its identifiers and token model are relevant prior art, but its palette descriptions do not all match the new brief.
- Existing feature components use many literal colors, including light-only surfaces. Applying a dark environment globally before migrating those components would make the application inconsistent and potentially inaccessible.
- The app has no implemented checkout or subscription flow and no Google Tag Manager loader. The existing analytics helper only pushes events to `dataLayer`.

The first increment introduces an Athenian-inspired shell, responsive navigation and a Today page with links to real features and the existing heatmap. Daily Porch now lives at `/dashboard/porch`; the existing `/dashboard` route remains the signed-in landing page. Porch mutations invalidate the dashboard layout and its pages. New reflections default to private, while existing posts retain their visibility. The homepage links to the Slavo.io blog and labels the $99/month membership as planned because checkout is not implemented.

## Current styling contract

The shell uses scoped `--academy-*` semantic CSS variables in `app/dashboard/academy.css`. This is an initial light palette, not a finished multi-environment registry. Existing feature components and the public homepage still use their own styling. The existing application icon is reused; no new fonts or image assets were introduced.

On desktop, navigation is grouped in a sidebar. On smaller screens, a bottom bar links to existing destinations and a native dialog contains the remaining navigation. No links to unfinished challenges, routines or settings are shown. The bottom bar accounts for safe-area insets, and the Porch composer is positioned above it.

## Verification for this increment

- `pnpm run test:academy-ui` checks rendered navigation and the private-by-default composer. `pnpm run test:auth-proxy` and `pnpm run test:challenge-domain` also pass.
- `pnpm exec tsc --noEmit` and `pnpm run build` pass. `pnpm run lint` passes with three existing warnings.
- Authenticated browser flows, screenshots, viewport-specific overflow, accessibility conformance and performance have not yet been verified. The component render tests do not verify interactive browser behavior.
- No database migration, production deployment or commit was made for this increment.

## Remaining work

1. Define and verify a shared semantic token contract and a registry for all six requested environments, reconciling the brief with the mobile definitions. Migrate existing feature components before enabling dark themes.
2. Design a user-owned, authorized preference store after inspecting the deployed profile schema and policies; add persistence, immediate updates, server-rendered initial appearance, validation and cross-device tests. No preference table or setting exists in this increment.
3. Continue the visual redesign across the existing feature pages and public homepage. Preserve their behavior, history, privacy and accessibility.
4. Integrate the Challenge Engine through its separately tested operations before displaying real challenges, tasks or progress; keep Porch activity and challenge measurements separate.
5. Implement the requested membership and marketing integrations only with an accurately represented purchase flow and appropriate analytics/privacy review. Do not imply checkout is available when it is not.
6. Perform browser and assistive-technology testing for all six environments and the requested viewport widths, including narrow-screen overflow, keyboard navigation, focus, contrast, zoom, reduced motion and screenshots. Measure Core Web Vitals. These checks are not complete.
