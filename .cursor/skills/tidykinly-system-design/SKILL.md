---
name: tidykinly-system-design
description: Maintain Tidykinly's visual design system, shared tokens, component contracts and reference page when graphical conventions or shared interface states change. This concerns UI systems, not backend architecture.
---

# Tidykinly System Design

Read `PRD.md`, `docs/design-system.md` and the existing Tidykinly UX/UI skill.
Identify which conventions are approved and which are still proposals. A visual
prototype does not authorize applying its design to production components.

Use the reference page named in `docs/design-system.md` as a working specimen
library. Its previews must call the same renderers and use the same token source
as the associated prototype or, after approval, the application. Do not maintain
independent screenshots or duplicate component markup as the current reference.

The living `/design-system/` page is administrator-only. Keep its link out of
public/user navigation and verify the site-administrator role on the server
before delivering reference HTML. For browser review, use an authorized local
administrator account; never weaken this restriction to make a preview easier.
The shared source files remain the development reference when no session exists.

For shared changes, update the source tokens/components, reference page, impact
map and affected localized surfaces together. Keep historical prototypes labelled
as archives. Document intentional exclusions and the actual rollout boundary.

Preserve the distinction between cleanliness, contribution points and task
completion. An unknown score is not zero; partial coverage must be visible.
Labels, percentages and accessibility semantics accompany color. A mascot mood
must be derived from the same unrounded score thresholds as room indicators.

Document component contracts for default, hover, keyboard focus, disabled,
loading, error, empty and success states where relevant. Include motion tokens,
manual pause and reduced-motion behavior for animation. Verify representative
FR/EN desktop/mobile states before handing back a change.

The reference page documents UI decisions, not authorization. Supabase isolation,
server permissions and the release process remain governed by the PRD and AGENTS.
