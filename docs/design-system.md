# Tidykinly visual identity

Status: cream/forest-green foundations and the house-shaped mascot are approved
on December 6, 2026. Version 0.13.0 integrates them for local acceptance; deployed
production stays at 0.12.0 until separate release approval. The living reference
is `/design-system/`. Historical illustration/theme sections below are archives;
where they conflict with the current mascot section, the current section applies.

## Brand and tone

A warm, welcoming home, shared effort and recognition without blame. Use the
lowercase **tidykinly** wordmark, forest-green lettering and an ochre roof chevron.
The site logo is styled text, not a screenshot. Email reproduces it with inline
text styles. Favicons simplify it to the chevron and lowercase initial.
Preserve visible provider names beside the locally hosted Google and X
logos; do not recolor provider marks or replace them with generic icons.

## Palette and typography

| Role | Token / value | Use |
| --- | --- | --- |
| Main text | `--color-ink`: `#183c29` | Titles and readable body text |
| Canvas | `--color-canvas`: `#f7f3eb` | Warm page background |
| Surface | `--color-surface`: `#fffaf3` | Controls and light surfaces |
| Accent | `--color-accent`: `#df8c49` | Chevron and decorative accents |
| Action | `--color-action`: `#1d572f` | Main actions and email CTA |
| Hover | `--color-action-hover`: `#215f35` | Main action hover |
| Keyboard focus | `--color-focus`: `#1d572f` | Visible outline, no brown halo |
| Button shadow | `--button-shadow`: `none` | Every button and interactive variant |

Use system sans-serif fonts for the web, 16 px base, 1.5 body line height and
bold, compact headings. Wordmark weight is 700 with tight letter spacing. Email
uses Arial/system sans-serif for body copy and headings,
with pixel dimensions and inline styling for email-client compatibility.
Avoid external font requests. Keep user-facing copy French/English and leave room
for longer translations. Ochre is decorative, not the default small-text color.

## Controls and surfaces

- All buttons are flat: **no box shadow, text shadow or drop shadow**, including
  main actions, space buttons, task actions, selected period segments, OAuth,
  icon/close controls, settings choices, hover, focus and disabled states.
- A subtle border is allowed; main actions retain the approved green treatment.
  The existing primary web gradient is permitted, without a raised bottom edge.
- Keep visible keyboard focus using the green shared token; never remove focus
  indicators to satisfy a shadow change. Inputs and links use the same focus hue.
- Standard controls use 12 px corners; cards approximately 20–24 px. Keep spacing
  consistent with adjacent shared components rather than adding local exceptions.
- Shadows on noninteractive cards and dialogs may remain to distinguish layers.
  A card containing a button does not make the button itself shadowed.
- Status meaning must remain available in text, not color alone. Decorative
  illustrations and provider images use empty alt; meaningful images need alt.

## Account and email conventions

Signup and login have independent dialogs and actions. Signup includes password
confirmation and new-password autocomplete. Both OAuth groups now say “Ou se
connecter avec” / “Or sign in with”. Invitations keep an explicit choice of flow.

Emails share the approved cream/forest-green identity, lowercase wordmark and
single primary action. They use presentation tables, inline styles, HTML and
plain-text equivalents. No remote logo screenshot or SVG is required in email.
Exported Supabase templates preserve official verification links and language
branches. Optional email dispatch must enforce preferences and household access.

## Change impact map

| Shared concern | Source and affected surfaces |
| --- | --- |
| Web colors, buttons, focus, spacing | `src/ui/tokens.css`, `src/style.css`; public landing/legal, signup/login, onboarding, dashboard, tasks, rankings, settings, dialogs, notices |
| Logo and brand icons | `src/main.ts`, `public/favicon.svg`, `scripts/generate-icons.py`, `index.html`; both site headers, browser tabs, Apple touch icon, email wordmark |
| User-facing copy | `src/i18n.ts`, `src/landing.ts`, related feature renderers; both locales and all entry points |
| Email presentation | `server/email-templates.mjs`, `server/invitations.mjs`, `scripts/export-email-templates.mjs`, `supabase/templates/`, archived `maquettes/emails/index.html` |
| Cleanliness and motion | `src/ui/mascot.ts`, `cleanliness.ts`, their CSS and `cleanliness-copy.ts`; dashboard, public welcome, room details/settings and `/design-system/` |
| Authentication providers | `public/brands/`, shared auth renderer in `src/main.ts`; signup and login |

## Required workflow for every visual change

1. Identify every affected component and state using the map and a repository
   search. Treat a global request as global, not just the selected DOM element.
2. Update the shared token/style/template first. Use a local exception only for a
   genuinely different component requirement and document why.
3. Apply equivalent changes to both locales, desktop/mobile, connected/public
   screens and email where relevant. Email uses inline equivalents of web tokens.
4. Regenerate derived outputs (`npm run email:export` or icon generation) when
   their source changes. Update current previews. Preserve historical approved
   mockups as archives rather than silently rewriting their history.
5. Update this guide and the PRD decision journal in the same iteration.
6. Verify computed styles and interaction on representative affected surfaces;
   use existing functional checks when applicable. Run the build. Report any
   intentional exclusions and any pending hosted rollout explicitly.

This is enforced as a project rule in `AGENTS.md` and
`.cursor/rules/visual-consistency.mdc`. The browser suite checks shadow-free
buttons and green keyboard focus on public and connected surfaces to catch
regressions in shared controls. It is a regression guard, not a substitute for
reviewing the impact map for each new change.

## Password-manager compatibility

Both account forms use stable input IDs and `autocomplete="username"` for the
email identifier. Signup password fields use `new-password`; login uses
`current-password`. Keep the actual form continuously attached during same-flow, same-locale
refreshes (removing and reinserting the same node is insufficient) and show retryable errors inline. Do not serialize secrets into HTML,
logs, browser storage or retained application state. Closing or switching account
flow/locale starts fresh fields. Native browser password prompts need manual QA.

## Contextual legal links

Privacy links inside account dialogs open a separate browsing context using
`target="_blank"` and `rel="noopener"`, with a localized screen-reader-only new-tab description; no visible suffix.
Keep the original form and its values intact. Apply this shared behavior to signup,
login and invitation entry dialogs. Footer navigation remains in the current tab.
The browser decides whether the new context is a tab or window. See
[W3C G200](https://www.w3.org/WAI/WCAG21/Techniques/general/G200) and
[W3C G201](https://www.w3.org/WAI/WCAG21/Techniques/general/G201).

## Mandatory UX/UI skill

Every interface task must use
[tidykinly-ux-ui](../.cursor/skills/tidykinly-ux-ui/SKILL.md), including small browser
feedback fixes. The skill covers complete interactions, retained input, navigation,
error/retry states, accessibility, responsive/localized consistency and verification
before user testing. `AGENTS.md` requires it explicitly, independently of automatic
skill discovery. Native browser and provider limitations must be reported.

## Concise interface copy

Keep the interface focused on the current action: descriptive heading, fields,
primary action and only the information needed to choose safely. Avoid repeating
headings in helper paragraphs, decorative slogans, illustration captions and
implementation/provider configuration details in ordinary user flows. Shorten
errors without removing the next step. Apply copy edits in French and English.

Keep legal information, consent, quota/expiry consequences and provisional-point
status available. Do not remove functionality to shorten an interface. Place
secondary explanation at the action it explains rather than duplicating it on
all screens. Preserve the shared private-account and invitation behavior.
Privacy links stay in a new context with no visible “new tab” annotation, as
requested; screen readers retain the short description. Email/legal content is
not abbreviated merely because ordinary screen copy was shortened.

## Password visibility and email language

Signup, password confirmation and sign-in use the shared password-field renderer.
Each field starts masked and has a shadow-free Show/Hide button with a 44 px
minimum target, a discreet eye icon (slashed while visible), `aria-controls`, a localized field-specific accessible
name and `aria-pressed`. Toggle only the existing input's type; never reconstruct
it, submit the form or persist its value. Keep autocomplete unchanged and focus
on the toggle for repeated keyboard use. Cover FR/EN and narrow screens.

Auth email subjects and bodies select the same account language (French fallback).
The exporter maintains local subjects for confirmation/recovery/email change and
the hosted confirmation candidate from the shared email copy. Invitations already
select one language through their sender. Hosted rollout requires release approval.

## Google OAuth return and retry

Reuse the existing provider buttons in both account dialogs. During OAuth startup,
disable competing account actions; report startup failures in the existing inline
alert without removing password inputs. On provider refusal, reopen the original
flow and show the localized retry notice. Never display raw provider descriptions.
The account chooser and Google consent are external surfaces; verify them manually
with a designated adult test account. No email or visual template change is needed.

## X OAuth 2.0

Keep the existing X mark and visible name in both account dialogs. The provider
identifier is `x`, not the legacy `twitter`. Reuse shared OAuth pending, error and
return behavior without adding a separate visual flow. FR/EN privacy information
must distinguish the provider's requested permissions from Tidykinly's account-only
use. Google presentation stays unchanged.

## Available account providers

Current signup and sign-in dialogs show Google and X only, including invitation
entry, in both languages and at every breakpoint. Apple is deferred and must not
appear as an available action. Keep the existing flexible provider row, flat
buttons and shared green focus. The unused Apple brand asset is historical;
Apple touch icons and system-font names are unrelated and remain supported.

## Approved illustrated themes — November 24, 2026

`maquettes/settings-invitations/` contains the single proposed FR/EN settings prototype and generated modern/contemporary illustrations, approved by the owner. Use illustrated theme cards with textual names, pressed selection, flat controls and shared green focus. The implementation applies the same assets to dashboard and settings; preserve custom-image precedence. The custom-home panel immediately follows built-in theme choices. Invitation changes also affect onboarding, landing/legal copy and server enforcement; email recipient lists remain. Historical mockups remain archives.

Illustration revision: the owner requires distinct interior layouts, furniture silhouettes and materials for each theme, beyond exterior/palette differences. The approved archived prototype uses `house-modern-v2.png` (minimalist furnishings) and `house-contemporary-v2.png` (compact practical home). Original files are archived proposals. Keep room-action positions consistent with each illustrated layout when integrating the dashboard. Warm-home art remains unchanged.

Version 0.10.0 uses illustrated theme cards with stable localized accessible names and `aria-pressed`. The visual checkmark is separate from the accessible name. Contemporary room controls follow its swapped layout. Signup prefills a valid invitation recipient without detaching existing password nodes; new server-issued links confirm the unchanged address at creation, while edited addresses and legacy links retain ordinary confirmation. Invitation emails retain expiry and single-use notices in FR/EN; account details remain in signup. No other Auth template layout is changed.

Invitation account-choice dialog: after owner feedback, show only the title and signup/sign-in actions. Omit the recipient reminder and privacy link from this chooser in both languages. Account forms retain the existing contextual privacy link and its accessible new-tab behavior.

The invited-email reminder is also omitted from signup itself after additional owner feedback. The sign-in and household-joining contexts retain their existing guidance.

Pending-invitation onboarding omits household creation and the repeated invitation link. Email signup/sign-in asks for a first name and uses an explicit combined authenticate-and-join action. Session/OAuth/confirmation returns use the concise first-name acceptance form, with a local dismiss action and retryable errors. Keep ordinary onboarding available when no invitation is pending.

Shared dialog action buttons wrap longer localized labels within the dialog content width. Combined authentication/join labels must not introduce horizontal scrolling at narrow breakpoints. The shared flat-button and green-focus treatment is preserved.

## Proposed tasks and rooms prototype — November 25, 2026

`maquettes/task-rooms/` is the single interactive design proposal, pending owner
approval. It is isolated from the application and uses fictional in-memory data.
Impact map: household onboarding/settings, shared catalog, household task editor,
site administration, dashboard room access, declaration and completion history.
Per-room settings and totals share the same presentation in both entry paths.
Room cards expose every active room regardless of illustration layout. Prototype
navigation includes an explicitly labelled administrator preview; it grants no
application permissions. No authentication or email presentation changes.

## Cleanliness impact wording — November 25, 2026

Use “Impact sur la propreté” / “Impact on cleanliness”, with 1 — Faible / Low
and 5 — Fort / High. Editors explain how overdue tasks affect the room indicator;
connect that help to the input with `aria-describedby`. Apply to the current
catalog and all prototype settings. Internal `factor` fields remain unchanged.

Task configuration revision: the pending prototype shows group settings once,
followed by compact room rows with duration/points/recurrence summaries. Native
keyboard-accessible disclosures reveal per-room overrides. Keep impact help in
the shared group and link override fields to it. Group application is explicit
and warns that selected settings will be replaced. Template-type overrides use
the same disclosure pattern. This revision remains pending visual approval.

Difficulty and cleanliness impact use native integer range inputs (1–5, step 1)
with visible ticks and a live numeric value. Keep native accessible labels/value,
a 44 px control height and shared green focus/accent. Apply to current task editing
and every prototype configuration variant; duration and recurrence stay numeric.

## Implemented task and room flows — November 25, 2026

The owner approved `maquettes/task-rooms/` for implementation. It is now an
archived design reference. Shared controls live in `src/catalog.ts`, `src/rooms.ts`
and `src/style.css`; localized copy uses `src/task-copy.ts` and `src/i18n.ts`.
The household and site-template editors use the same compact group settings,
collapsed per-room/type overrides and native 1–5 sliders. Declarations from tasks
and rooms share one totals preview and one submission flow.

All active rooms use a dynamic list below the approved illustration; fixed
positions from the earlier theme layouts are superseded to support custom and
repeated rooms. Theme images and custom-image precedence remain shared with
settings. Dialogs use native modality, a heading-only accessible name, green
keyboard focus and return focus to the initiating control when available.
Archived rooms/tasks remain resolvable by history but disappear from active
actions. No email design change is introduced by this task/room refactor.

## Site-managed room suggestions — November 25, 2026

Extend the approved administration list/form pattern with **Pièces proposées** /
**Suggested room types**. Administrators edit French/English names and an icon,
and hide/restore types. Reuse shared flat buttons, native labelled forms and
green focus; preserve values on validation errors. Show a textual hidden badge.
The custom-room fallback stays available and its Hide action is disabled.

`src/rooms.ts` renders both the administrator catalog and household room choices;
`src/catalog.ts` uses the same server-supplied types for template presets and their
labels. `src/task-copy.ts` contains both locales. Store all room names/icons as
independent household copies; escape icons as text everywhere they are rendered.
No email presentation change is required. Earlier static prototypes stay archived.

## Catalog import opens task editing — November 26, 2026

“Add to household” persists the independent task copy and immediately opens the
existing “Edit task” dialog. Use the ordinary Save/Cancel controls, not an
association-confirmation submit label. Closing ignores unsaved edits and keeps
the newly added task. Disable duplicate import while pending; recover a saved
copy after a lost response and keep retry available after a failed import.
Return keyboard focus to the newly available task-edit control when closing.
Room-creation association suggestions retain their existing confirmation flow.

Room-creation task selection uses “Sélectionner les tâches à associer” / “Select
tasks to assign” and the shared “Enregistrer” / “Save” action. Apply to selections with available tasks in both locales; preserve the existing
association behavior.
Archived prototypes retain their historical wording.

After room creation, skip task selection entirely when there are no available
compatible suggestions in the current locale. Save the room and use the ordinary
success feedback; never show an empty selection dialog or send an empty assignment
request. Use the same suggestion helper to decide whether to open and to render
the dialog. Populated selections retain the approved title and Save action.

## Unified task addition — November 26, 2026

Settings uses one “Ajouter une tâche” / “Add a task” menu instead of the separate
shared catalog section. `src/catalog.ts` renders published catalog choices and
custom creation; `src/main.ts` retains import/edit recovery and permissions.
Already imported choices are disabled and labelled. Empty/error states retain
custom creation and a catalog retry when needed. Site administration is retained.

The shared menu in `src/style.css` opens above/below to fit the viewport, scrolls
long lists and wraps labels. Use flat buttons, green focus and 44 px targets.
Arrow keys, Home/End, Escape, Tab and outside dismissal are supported; closing
custom creation returns focus to the trigger. Both locales and breakpoints share
the same implementation. Archived prototypes and email surfaces are unchanged.

## Approved password recovery — November 26, 2026

`maquettes/password-recovery/` is the approved archived FR/EN prototype. Reuse account surfaces, flat green actions, visible green focus,
labelled email/new-password inputs and field-specific visibility toggles. Impact:
sign-in entry, recovery request/result, reset form, expired-link retry, success,
auth callback/session handling, pending invitations, localized recovery emails
and corresponding technical/browser checks. Implementation reuses `src/main.ts`,
`src/i18n.ts`, shared password fields and the shared recovery email export.

Recovery-request confirmation keeps only the neutral message and Back to sign in.
The owner removed Use another email address in both locales from the prototype.

The recovery prototype reuses the application eye/struck-eye SVG for both new
password fields, with localized accessible labels and 44 px icon controls.

Recovery uses independent request, neutral confirmation, new-password, expired-link
and success dialogs. Keep only Back to sign in on request confirmation. Credentials
stay in stable inputs through errors and visibility toggles; disable competing
controls during requests. Temporary recovery sessions never load household data,
replace another account session or accept a pending invitation. Supabase callback
credentials and errors are removed from the address bar before rendering.

On Forgot your password, prefill the editable recovery email from the current
sign-in email input, including invitation sign-in. Transfer only that current
value through the DOM; never copy the password or persist an extra address.
An empty sign-in email or expired-link entry starts with an empty field. The
archived prototype retains its original approved behavior.

The new-password dialog identifies the verified target account below its heading:
“Compte concerné :” / “Account:”, followed by escaped email text. Use the recovery
client's verified user, independently from the initiating form or ordinary browser
session. Wrap long addresses at narrow widths. Do not add an address to neutral
request confirmation or invalid-link states. Archived mockups stay unchanged.

## Mascot proposal and living specimen page — December 6, 2026

Local prototype: `maquettes/mascot-system/index.html`; its `?view=system` page is
the requested Design System. `tokens.css` is the single proposal token source;
`components.js` renders the same mascot, statuses, meters and room cards in both
views. `system.css` defines layout/motion and `prototype.js` composes specimens
and interaction. Do not copy gallery markup into a second implementation.

New local skills: `tidykinly-system-design` and `tidykinly-ui-designer`, linked
from the mandatory UX/UI skill. They cover shared visual contracts and screen/
character design. They are project-specific instructions, not externally
installed or certified design services. Keep proposals distinct from approvals.

The proposed companion is an original local vector character, with consistent
geometry, leaf-shaped ears, a small star patch and increasingly visible grime/
odour as cleanliness decreases. It has no chosen name yet. Its four moods use
existing score thresholds (<40, <70, <90, ≥90); missing data is neutral. It is
never a replacement for visible score/status or a judgement of a person.

Use a semantic meter for a known room score, with accessible value text. Unknown
rooms use an explicitly labelled neutral patterned rail, not a meter at zero.
Partial coverage is visible and follows the current mean of assessed rooms.
Loading and errors avoid fake numbers/moods. Contributions remain separate.

Movement is gentle, pausable and disabled by reduced-motion preferences. Reuse
the same character in the public welcome concept without private household data.
Current typography, flat buttons, 44 px controls and green focus are retained.
The prototype includes settings with household/family/preferences only.

Implementation impact after approval: `src/main.ts`, `src/landing.ts`,
`src/public.ts`, `src/i18n.ts`, `src/style.css`, room/dialog renderers, domain
legacy theme fields, client house-image API, `api/house-images.mjs`, server
house-image worker/provider, preproduction env/seed and release config, private
storage/jobs/quotas, legal and email copy, documentation and tests. Retire direct
image-generation calls as well as visible controls. Task-name translation remains
separate. Plan legacy-data compatibility and private-object retention/purge;
never infer permission to erase stored images from a request to retire controls.

Historical prototypes stay archived. During the approval phase, only the new
prototype/reference page and instructions/specifications change; application,
Auth, emails, database and hosted services are deliberately unchanged.

### House-shaped alternative — December 6, 2026

The requested second proposal is now the default prototype character.
`house-mascot.js` renders a cream house with a forest-green roof, expressive
window eyes, a door and small limbs. Grime, cobwebs, odour, face and movement
follow the same four thresholds; unknown data remains neutral. Only the clean
state waves. All motion shares pause/reduced-motion behavior. Dashboard, public
specimen and gallery use the same selected renderer.

Use `?mascot=house` for this proposal and `?mascot=leaf` for the first proposal;
navigation and language changes preserve the selection. The house alternative is approved for application integration; the leaf character is an unselected archive. Room bars, tokens and functional scope are unchanged.

## Current approved mascot system — 0.13.0

The owner selected the house mascot and authorized implementation. Sources:
`src/ui/tokens.css` (brand, spacing, radii, states and motion), `mascot.ts`/
`mascot.css` (house geometry and animation), `cleanliness-copy.ts` (FR/EN),
`cleanliness.ts`/`cleanliness.css` (semantic meters, unknown rail, room cards,
companion/coverage and pause), and `src/design-system.ts` (living specimens).
The prior proposal uses the same house renderer and tokens; its leaf alternative
is an unselected archive. No new theme selection or image generator exists.

Impact completed: public welcome, connected dashboard, dynamic room actions,
room-detail meters, room settings, localized copy, privacy provider descriptions,
shared CSS, reference entry/build, old-client HTTP tombstone, retired database
RPCs, local seed/startup, documentation and tests. Existing contribution points,
permissions, task-name translation, invitation/Auth behavior stays unchanged. Email headings use the matching sans-serif direction through the shared template and regenerated exports; no mascot or theme controls are added to emails. Hosted Auth template rollout awaits release approval. Archived artwork
and historical SQL remain identified as such; private records/objects are retained.
Hosted migration and obsolete hosted variable removal await release approval.

The character has window eyes, roof, chimney, door and small limbs; dirty states
add stains/odour and a sad face, the clean state adds a smile/sparkles/wave.
Unknown data is neutral. State uses the unrounded existing household score.
Known rooms use meter semantics plus percentage/label; unknown rails have a
text alternative and remain distinct from zero. The measured-room count exposes
partial coverage. Public welcome uses a neutral character without household data.
Manual pause survives in-app navigation; reduced motion disables character motion.

Typography uses system sans-serif headings across current web surfaces; shared
email headings use bold Arial/sans-serif. The wordmark/roof retains its identity.

Background invitation refreshes update only `#invitation-results`, with delegated
revoke actions. They must not rebuild settings or detach an open editor or typed
invitation form. The delayed-response browser regression covers FR/EN desktop/mobile.
