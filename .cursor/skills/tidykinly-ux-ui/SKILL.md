---
name: tidykinly-ux-ui
description: Designs, implements and verifies Tidykinly interface changes against its approved visual identity and complete user journeys. Required for every change to pages, dialogs, navigation, forms, user-facing copy, interactive states, responsive layouts, accessibility, brand assets or email presentation in this repository.
---

# Tidykinly UX/UI

Use this skill before changing an interface, including a small correction from
browser feedback. It complements technical skills; it does not authorize extra
features, new providers, deployments or messages.

## Ground the change

Read `PRD.md`, `docs/design-system.md` and applicable `AGENTS.md` from the
repository root. Reuse approved presentation and confirmed behavior. Direct
corrections to an existing interface do not require another design approval
cycle. For a new design needing approval, propose one prototype; offer multiple
alternatives only when explicitly requested.

Before editing, identify the user's goal, starting screen, successful outcome,
likely failure/retry and affected entry points. Use the design guide's impact
map and a repository search to find all variants, not just the selected element.
Read the actual implementation and existing checks. For a reported bug, capture
or reproduce the failure when practical and distinguish observed causes from
inferences. Do not describe an unverified native browser behavior as reproduced.

For shared graphical conventions, also use
[System Design](../tidykinly-system-design/SKILL.md). For new layouts, character
expression or motion, use [UI Designer](../tidykinly-ui-designer/SKILL.md).
Both are project-local skills and distinguish proposals from approved patterns.

## Implement the complete interaction

- Use concise copy: remove repeated headings, decorative captions and helper
  paragraphs that do not change a decision. Retain labels, meaningful errors,
  consent and consequences. The owner does not want visible new-tab suffixes.


- Update shared components, styles and localized copy together. Apply the result
  to affected public/connected pages, desktop/mobile, FR/EN and email equivalents.
  Keep buttons shadow-free and keyboard focus green and visible.
- Separate signup and login intent, labels and submit behavior. Preserve pending
  invitations while requiring explicit acceptance. Keep provider logos and labels
  consistent; presentation changes do not activate providers.
- Keep input labels, stable IDs, autocomplete and validation aligned with browser
  conventions. Errors must explain the failed action and allow correction/retry.
  Avoid replacing or detaching active form nodes during incidental updates or
  failures. Keeping the same node and values is insufficient if it is disconnected;
  check removals with a MutationObserver for password-manager regressions.
  Preserve entered data only within the current flow; never store secrets in
  local/session storage, logs, HTML attributes or cross-flow application state.
- Check loading, disabled, empty, success and error states that the change affects.
  Prevent accidental duplicate submission and misleading success feedback.
- Do not make users abandon unsaved work to read supporting information. Account
  privacy links use the shared new-tab behavior with a screen-reader-only hint;
  ordinary footer navigation stays in the current tab.
- Keep keyboard order, visible focus, dialog labelling, closing and return paths
  usable. Check touch targets, readable contrast and narrow-screen overflow.
  Use labels/text as well as color to communicate status.
- Regenerate derived outputs when changing their sources. Keep current previews
  aligned; retain explicitly historical mockups as archives.

## Verify before user testing

Run the relevant existing checks and add a regression check when fixing a
meaningful interaction bug. Verify the changed user journey, not only generated
markup: for example, open privacy from filled signup, inspect the new page, return
and confirm the original values and dialog remain; or simulate an Auth error and
retry without losing the password-manager fields.

Use a real browser at desktop and mobile sizes for material interface changes.
Inspect a screenshot of the changed state, in addition to assertions, when layout
or visual appearance changed. Check both languages where copy or layout is
involved. For global styling changes include connected screens and computed
control states; reuse `tests/e2e/visual-consistency.spec.ts` where appropriate.

Run the build and tests proportionate to the change. Reuse the project's local
Supabase stack for real Auth/data flows; simulate failures without external mail
or production side effects. If native password-manager UI or external OAuth cannot
be verified automatically, state that limit and provide a focused manual check.
Do not equate headless browser assertions with native Chrome password-save QA.

Update `PRD.md` with the confirmed change and tradeoff; update the design guide
when a shared convention changes. Before handing back for testing, start or reuse
the local server, verify its HTTP response and keep it running. Report what was
verified, any remaining limitation and the test URL. Do not claim a fix is deployed
when it is only available locally.
