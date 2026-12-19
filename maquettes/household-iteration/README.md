# Archived household iteration prototype

Approved on December 19, 2026 and integrated into the local application. This
interactive FR/EN archive uses fictional in-memory data only and does not call
Auth, Supabase, or a hosted service.

Open `/maquettes/household-iteration/` on the Vite development server. Add
`?lang=en` to start in English. Test at 390 and 1280 pixels.

The ranking chart follows the active Day, Week, Month, or Year filter. Day uses
hour buckets, Week and Month use time buckets within the current period, and Year
uses monthly buckets. Lines show cumulative points per participant; provisional
points are included consistently with the existing ranking and are identified in
the chart help. An accessible data table is available below the chart.

The room and task icon editors propose an emoji grid plus a custom icon field.
The application integration uses separate dialogs so household administrators do
not gain unrelated name or settings permissions. Server authorization remains
mandatory for every icon and administrator action.

This archive does not change household roles, icons, completions, points, or any
persisted data when opened directly.
