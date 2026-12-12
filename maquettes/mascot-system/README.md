# Archived mascot design proposals

The owner selected the house-shaped character on December 6, 2026 and approved
implementation. This isolated prototype preserves fictional, in-memory design
examples; it never loads account data or writes household records.

- `?mascot=house`: selected house proposal.
- `?mascot=leaf`: unselected first proposal.
- `?view=system`: historical proposal specimens.
- `&lang=en`: English; French is the default.

The current living reference is `/design-system/`, using application components
from `src/ui/`. The archived house proposal re-exports the shared house renderer
and shared tokens/motion styles. Leaf-specific geometry remains here as history.
Do not implement new application components by copying this archived dashboard.
