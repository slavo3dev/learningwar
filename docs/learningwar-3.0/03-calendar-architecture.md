# Calendar architecture

## Audit

`components/LearningCalendar/LearningCalendar.tsx` is an async server component used on both the main dashboard and `/dashboard/calendar`. It reads `porch_posts.post_date` for the preceding year, computes Porch streaks with `calculatePorchStreak`, and renders `HeatmapGrid`. Despite its name, it is currently a historical Porch heatmap, not a month-view planning calendar. `HeatmapGrid` builds dates in the browser's local zone, while the server's query range and Porch date/streak paths have known time-zone inconsistencies.

Do not replace, reinterpret, or backfill those records in this phase. Do not change existing streak calculations or rank behavior as a side effect of challenge work.

## Intended extension

Keep the existing heatmap and add an accessible date-selection and day-detail planning view to `/dashboard/calendar`. It should combine existing Porch dates with authorized challenge task snapshots, start/end dates, milestones, and planned rest indicators. Selected-day task actions must use authenticated server operations and refresh the view after successful persistence.

Dates in challenge records are civil dates in the challenge's fixed IANA time zone. Cross-zone challenges may have different local "today" values. The UI must label that time zone and use each challenge's local date for elapsed-day and due-task calculations; it must not convert date-only values through browser-local midnight. DST transitions must not skip or duplicate calendar days.

A date selector shows authorized challenge tasks and milestones for the selected date, with task actions. The original Porch heatmap remains unchanged. Month navigation, combined date markers, and start/end and rest indicators remain to be implemented.
