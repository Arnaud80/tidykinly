# Task and room icon actions — approved prototype archive

Open `/maquettes/task-icon-actions/` on the Vite development server. Add
`?lang=en` to start in English. Review at 390 and 1280 pixels, with keyboard
navigation, touch emulation and reduced motion enabled.

This single interactive proposal covers household tasks and rooms, plus
site-administration task templates and room types:

- text **Edit** and **Delete** buttons become 44 px icon buttons with localized
  accessible names and tooltips, aligned to the right of the item name rather
  than on a second mobile row;
- the leading icon becomes a separate **Edit icon** action;
- a small pencil badge remains visible on desktop and touch screens; desktop
  hover/keyboard focus and touch active press give grayscale feedback, and
  clicking or tapping opens the picker;
- each form contains the current icon and an inline emoji/custom-icon picker,
  rather than a separate icon dialog;
- deletion keeps its confirmation and the last-room disabled state;
- room types use an eye icon to hide/restore them, with the required custom
  type remaining disabled.

Only the changed components and a subset of the surrounding form fields are
shown for review. Permissions, points, history and cleanliness behavior are
unchanged. All data is fictional and held in memory; reload resets it. No API,
authentication, database or hosted service is changed.

**Status:** the direction and the compact-row correction were approved and
implemented locally in 0.22.0. This archive still uses fictional in-memory data
and does not authorize a push, hosted migration or production deployment.
