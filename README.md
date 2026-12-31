# Tidykinly — 0.26.6

A responsive French-English family home-care application built with TypeScript, Vite and Supabase.

## License

Copyright (C) 2026 Arnaud DUHAMEL. All rights reserved.

Tidykinly is free software released under the **GNU Affero General Public License v3.0** (AGPL-3.0): you can use, study, modify and share it, and any modified version distributed or offered as a network service must release its source code under the same license. See [LICENSE](LICENSE) for the full text and [CONTRIBUTING.md](CONTRIBUTING.md) for development setup.

## Environments

| Environment | Application | Data and authentication |
| --- | --- | --- |
| Local preproduction (`develop`) | http://127.0.0.1:5173 | Dedicated Docker Supabase stack on port 55321 |
| Production (`main`) | https://tidykinly.vercel.app | Supabase project `tidykinly` in DUHAMEL |

The former Vercel project `tidykinly-preprod` was deleted. Production was renamed from `tidykinly-prod` to `tidykinly`. Only `main` deploys to Vercel; `develop` is tested locally. Vercel Authentication remains enabled. Public project identifiers are recorded in `infrastructure/projects.json`.

## SonarCloud follow-up: accepted PATH risks, coverage pipeline, CI-based analysis — 0.26.6 (local candidate, owner acceptance pending)

After the 0.26.5 analysis (Security B/7, Reliability C/23, coverage not measured, duplications 8.6%):

1. **Security**: the 7 remaining vulnerabilities are all `S4036` (PATH trust) in local preproduction scripts and CI e2e fixtures. They are marked **accepted (WONTFIX)** in SonarCloud with the same documented rationale as the 0.23.3 decision: commands (`docker`, `supabase`) resolve through the PATH inherited from the operator or the CI runner; no user input or remote flow reaches it, and the only code-level "fix" (hard-coded absolute binary paths) would break portability. Next analysis should rate Security **A**.
2. **Reliability**: the 23 remaining reliability issues are Web accessibility rules inside `maquettes/` — design prototypes and historical archives, not shipped product code. `sonar-project.properties` now scopes analysis to `src,server,api,scripts,supabase` (plus `tests` as test sources), so `maquettes/**` leaves the analysis scope (issues and duplication) as soon as CI-based analysis is active.
3. **Coverage**: Automatic Analysis cannot import coverage, so the repo is prepared for CI-based analysis: `npm run test:coverage` runs the unit tests with Node's built-in V8 coverage and converts it to `coverage/lcov.info` (zero new dependencies; 40 first-party files, 84.1% lines locally), `.github/workflows/sonarcloud.yml` runs that plus `SonarSource/sonarqube-scan-action` (pinned v7.8.6), guarded on a `SONAR_TOKEN` repository **secret** (a repository *variable* is accepted as a fallback, but fork PRs are then explicitly skipped: this repo is public and variables are exposed to fork `pull_request` workflows — prefer a secret), and `sonar-project.properties` declares `sonar.javascript.lcov.reportPaths`.

**Two manual owner steps remain** (not doable from the repo): disable **Automatic Analysis** in SonarCloud (project → Administration → Analysis Method) and provide **`SONAR_TOKEN`** (repository secret preferred; a variable works but is exposed to fork PRs in this public repo — the workflow skips forks in that case). Once both are done, the next push/PR shows measured coverage and the maquettes issues disappear.

Targeted verification: 166/166 unit tests, `npm run test:coverage` produces `coverage/lcov.info`, `tsc --noEmit`, build 0.26.6. No hosted change; owner acceptance required before any push.

## Household-named notifications, click-to-pause animations and Sonar cleanup — 0.26.5 (local candidate, owner acceptance pending)

Three owner requests from the 30 December 2026 review are implemented locally:

1. **Notifications name the household on every channel.** In-app ranking notices now include the household name in their body (the daily reminder and the item metadata already did), Web Push titles carry the household (`· <household>`), and every recap e-mail subject is prefixed with `[<household>]` so a member of several households can tell them apart in an inbox. FR/EN copy is updated in the keyed catalogs; unit tests assert the push titles and the escaped subject.
2. **Pause button on click only.** The per-image pause overlay is no longer revealed on hover or permanently on touch pointers: clicking the animated figure reveals only the pause button (`.animation-controls`), the button stays visible on keyboard focus and while paused, and remains hidden under `prefers-reduced-motion`. `mascot.spec.ts` now asserts click-to-reveal on desktop and mobile.
3. **Sonar report improvements.** Fixes for the open reliability/security issues in product code and CI: non-backtracking e-mail validation (`server/invitations.mjs`), trailing-slash trims without super-linear regexes (`server/push-messages.mjs`, `server/notification-dispatch.mjs`), `replaceAll`/`codePointAt`/`fromCodePoint` (`src/push.ts`), `new Array` (`src/domain.ts`), no `async` without `await` (`src/main.ts`), no `throw` in `finally` (`scripts/preprod-smoke.mjs`), generic font family (`src/style.css`), and `npm ci --ignore-scripts` plus the locally installed Playwright binary instead of `npx` in `ci.yml`. The two largest parallel FR/EN catalogs (`src/i18n.ts`, `src/task-copy.ts`) are refactored to the keyed-catalog pattern already used by `publicCopy`/`notificationCopy` (verified deep-equal before/after, 222 + 61 keys), removing the biggest duplication block Sonar flagged. Historical `maquettes/` and the SQL bootstrap snapshots are left untouched.

Targeted verification: **166/166 unit tests**, `tsc --noEmit` and the **0.26.5 build** pass. No push, merge or hosted change is included; owner acceptance and an explicit preproduction request are required first.

## Cron schema correction — 0.26.4 (local candidate, owner acceptance pending)

The first 0.26.3 preview, `dpl_AxLzz6dNYqNK1mNsr7R6R5eqdsGs`, failed before build with the authoritative schema error ``functions.api/cron-notifications.mjs.includeFiles should be string``. The array form is therefore replaced by the single glob string `src/{notification-domain,domain}.ts`, which still expands to exactly the two required runtime files. `tests/cron-packaging.test.ts` now asserts the Vercel-required string type and expands the braces before comparing the included files with the imported TypeScript dependency graph. It rejects both the original missing configuration and the array form rejected by Vercel, then passes with the string glob.

Targeted verification remains **25/25** cron packaging, handler, dispatch and notification-domain tests, with TypeScript/JSON/diff checks and the **0.26.4 build**. Owner acceptance is required before updating PR #87. No merge or hosted change is included; the production cron remains unverified until a schema-valid deployment passes the authenticated dry run.

## Cron serverless packaging hotfix — 0.26.3 (local candidate, owner acceptance pending)

The 0.26.2 production deployment was READY on `b944cbfa3abc0809603a090059e728882046647e`, both public domains rendered 0.26.2 without browser errors, and the push migration was applied and verified. The authenticated read-only cron check then exposed a release-blocking packaging defect: HTTP 500 `FUNCTION_INVOCATION_FAILED`, with runtime log `ERR_MODULE_NOT_FOUND` for `/var/task/src/notification-domain.ts` imported by `server/notification-dispatch.mjs`. Vercel's Node file trace did not include the TypeScript dependency reached through the `.mjs` serverless chain.

`vercel.json` now declares `functions["api/cron-notifications.mjs"].includeFiles` with exactly `src/notification-domain.ts` and `src/domain.ts`, the complete local TypeScript dependency chain. No runtime code, copy, UI or SQL migration changes are included. `tests/cron-packaging.test.ts` traverses local imports from the API entrypoint and requires every TypeScript runtime dependency to be declared exactly, preventing unrelated broad `src` inclusion and future missing dependencies. The test fails on the unfixed configuration and passes with the fix.

Targeted verification: **25/25** cron packaging, cron handler, dispatch and notification-domain tests, TypeScript and JSON checks, and the **0.26.3 build**. Owner acceptance is required before push and a new production promotion. The hosted cron remains unverified until the new deployment passes the authenticated `?dryRun=1` check; no real notification send is authorized for verification.

## Sonar reliability cleanup — 0.26.2 (local candidate, owner acceptance pending)

The first PR #86 analysis confirmed **0 new duplicated lines, 0 blocks and 0.0%**, but failed reliability on two `javascript:S2871` alerts caused by the default `.sort()` in the v2/v3 note helpers. Both now use an explicit `localeCompare` comparator with the existing zero-padded keys. The two minor `typescript:S7503` findings in `tests/helpers/notification-database.ts` are also addressed by returning the existing promises directly instead of marking `identity` and `service` as `async` without `await`. No copy, rendered HTML, interaction, CSS or migration changes are included.

Targeted verification: **12/12** notification database tests, **22 passed / 8 intentional skips** across `design-system-security` and `activation-banners`, TypeScript and syntax checks, and the **0.26.2 build at 94 modules**. Prototype FR/EN HTML remains **byte-identical** to the pre-refactor baseline. Owner acceptance is required before updating PR #86; no merge or hosted production change is included.

## Sonar duplication cleanup — 0.26.1 (local candidate, owner acceptance pending)

Owner-selected patch after promotion PR #85 passed every `Quality` job but SonarCloud measured **7.3% new duplicated lines** against its 3% threshold. All four reported duplication groups are refactored without a CPD exclusion, NOSONAR suppression or scanner-scope change: the FR/EN catalogs in `server/design-system-view.ts` and the v2/v3 activation prototypes now use one keyed entry per message with both locales side by side, numbered note keys preserve list order, and `tests/helpers/notification-database.ts` shares the identical PGlite bootstrap between the two notification SQL suites. No user-facing copy, fixture data, rendered HTML, interaction, CSS or SQL migration changes are included.

Targeted verification: **12/12** notification database tests, **22 passed / 8 intentional skips** across `design-system-security` and `activation-banners`, `tsc --noEmit`, and the **0.26.1 build at 94 modules**. FR/EN HTML captured before and after the refactor is **byte-identical** for both prototypes and `designSystemPage()` in both locales. The authoritative SonarCloud result remains pending an authorized push and PR analysis. Nothing is pushed without owner acceptance and an explicit preproduction request.

## Compact activation banners above navigation and install confirmation — 0.26.0 (local candidate, owner acceptance pending)

Approved v3 design, implemented after owner validation of `maquettes/bandeau-activation-epure/`: install and push banners are now **full-width sage bands before `.shell`**, above the desktop sidebar/topbar and the mobile header, with no card, radius or shadow. Text is 0.85rem; buttons are 0.75rem and 32px high visually, while a pseudo-element preserves a 44px touch hit area. Native install and push banners can stack with independent Later / Don’t show again actions. Narrow containers place the message above a wrapping action row; the real app is verified at 320px without overflow.

Manual install paths show the browser/iOS instructions and **“It’s installed”** (`C’est installé`). `src/install.ts` stores `native` or `manual` under `tidykinly.install.confirmation`, with an in-memory fallback when storage is blocked; standalone mode remains independently detected. Native prompts now await `userChoice`: acceptance is recorded immediately even if `appinstalled` is delayed or missing, and only a dismissal triggers the session snooze. Account preferences distinguish “Install confirmed” from actually running standalone and offer **“Offer installation again”**, which clears the confirmation plus install dismiss/snooze flags for an accidental confirmation or an undetected uninstall. **Limitation:** automatic uninstall detection is unavailable, but this explicit reset path is covered by a confirmed → reset → visible-banner regression test. The former ordinary-tab `appinstalled` persistence bug is also covered across reloads.

`src/ui/activation-banner-view.ts` is the shared markup renderer for the app and the administrator reference page; `/design-system/` now includes native, stacked push and manual-confirmation specimens. The FR/EN catalog has 25 keys. Verification: **164/164** unit tests, activation e2e **20 passed / 8 intentional skips** (native/manual persistence, accepted/dismissed outcomes, reset, independent stacking, position, 320px wrapping, FR/EN and non-overlapping hit areas), **50** existing e2e tests, design-system-security **2/2**, mascot **4/4**, `tsc --noEmit`, 0.26.0 build (94 modules), and inspected desktop/mobile/FR/EN screenshots. Nothing is pushed without owner acceptance and an explicit preproduction request.

## Per-image pause buttons on animated mascots — 0.25.2 (local candidate, owner acceptance pending)

Owner-requested interface correction: the global "Pause" motion button is removed from the connected topbar, the public header and the Design System reference page. **Each animated image now carries its own discreet pause button that only appears while the animation is hovered** (or reached by keyboard). The new module `src/ui/animation-toggle.ts` keeps per-key paused state in a module-level `Set` (a pause therefore survives SPA re-renders) and renders the toggle; `houseMascot()` wraps the SVG in `<figure class="animated-figure" data-animation-figure="key">` when a key is provided (`companion`, `landing`, `gallery-<score>`). Styles in `src/ui/mascot.css`: absolute top-right 36px button, opacity 0 → 1 on `:hover`/`:focus-within`, `color-mix` 88% surface background, 44px at 0.85 opacity on coarse pointers, hidden under `prefers-reduced-motion`; `.animation-paused` rules pause only that figure's animations. `aria-pressed` stays in sync, FR/EN labels reuse the existing catalog, shared green focus token, no shadow. Verification: 160/160 unit tests, rewritten `mascot.spec.ts` 4/4 (hover reveal, touch visibility, pause/resume, persistence across re-render, 5 gallery toggles, reduced-motion hiding), 9 exposed specs (89 passed, 5 intentional skips), `tsc --noEmit`, 0.25.2 build, screenshots inspected. Nothing is pushed without owner acceptance and an explicit preproduction request.

## Administrator mode toggle moved to a red footer link — 0.25.1 (local candidate, owner acceptance pending)

Owner-requested interface correction: the "Switch to Administrator mode" button is removed from both headers (connected topbar and public header) and becomes a **red underlined link in the shared footer** (`.footer-admin-link`, danger token `#984531`, green shared focus, `aria-pressed` kept in sync, existing FR/EN copy reused). Visible only to signed-in site administrators, on every page since the footer is common. `legalFooter()` accepts an optional `adminLink` parameter. Verification: 160/160 unit tests, dedicated e2e (computed color, absence from both headers, both toggle directions), 52/52 exposed e2e specs passing unchanged (existing `[data-admin-toggle]` selectors now click the footer link), `tsc`, 0.25.1 build, footer screenshot inspected. Nothing is pushed without owner acceptance and an explicit preproduction request.

## Activation banners and PWA install — 0.25.0 (local candidate, owner acceptance pending)

Owner-requested feature, prototyped in `maquettes/bandeau-activation/` (v2 approved): two discreet, independent banners under the topbar of connected pages — **install** (any device, also desktop; hidden on browsers without an install path such as desktop Firefox) and **push activation** (connected, configured, supported, permission not denied, device not subscribed; on iOS the install banner shows first because push requires the home-screen icon). Each banner offers three choices: the action, **Later** (sessionStorage snooze, reappears next session) and **Don't show again** (localStorage permanent per-device opt-out with a confirmation notice pointing to preferences; install and push flags are independent). The actions reuse the 0.24.0 building blocks: install triggers the captured `beforeinstallprompt` (iOS/browser instructions as fallback, session snooze when the prompt is dismissed), push calls `subscribePush()`. A new **Install the app** block in account preferences keeps both actions reachable after a permanent dismissal.

Design follows Material 3 banner guidance, NN/g banner-blindness advice and WCAG 2.2 target sizes: slim single-row bar (~54px) on wide containers via container queries, compact 36px controls on desktop (above the 24px AA minimum), 44px on coarse pointers, one filled primary action, ghost dismissal buttons, no shadow, shared green focus token. Copy lives in the keyed FR/EN catalog `src/ui/activation-copy.ts`; visibility rules are pure and unit-tested in `src/activation-visibility.ts`.

The app is now **installable as a PWA**: `public/manifest.webmanifest` (standalone, theme `#16492f`), 192/512 icons rendered from the brand SVG, manifest link in `index.html`, and a passthrough fetch listener in `public/sw.js` satisfying the service-worker installability criterion without changing request behavior.

Targeted verification: **160/160** unit tests (visibility rules, copy parity), dedicated e2e `activation-banners.spec.ts` **15/15** (visibility, dismiss/snooze persistence, simulated native prompt, push error path, iOS behavior, preferences fallback, layout metrics, FR/EN), **44/44** exposed existing specs (notifications, app, connected, account), `tsc`, 0.25.0 build, desktop and iPhone screenshots inspected. Full TNR remains with CI `Quality`. Nothing is pushed without owner acceptance and an explicit preproduction request.

## Hosted notification scheduler and Web Push — 0.24.0 (local candidate, owner acceptance pending)

Following the owner report that no notification arrived after the 0.23.x releases, the diagnosis confirmed that nothing triggered `runNotificationDispatch` in production: hosted scheduling and external sending had been explicitly excluded from those releases. On the owner's decision, modeled on openranking.fr, this lot adds the missing trigger and a Web Push channel. **Nothing is pushed or activated without the owner's acceptance and an explicit preproduction request.**

- `vercel.json` declares two fixed daily Vercel Crons, `0 9 * * *` and `0 18 * * *` (Hobby plans allow daily crons only), both calling `GET /api/cron-notifications`.
- `api/cron-notifications.mjs` delegates to `server/cron-notifications.mjs`: GET only, `CRON_SECRET` bearer check with a constant-time comparison, fail-closed in production (503 without the secret, 503 `push_unavailable` without VAPID keys), `?dryRun=1` read-only mode that only counts due candidates, and an optional execution-report email to `NOTIFICATION_REPORT_TO` sent only when `ALLOW_EXTERNAL_NOTIFICATIONS=true`.
- The dispatch worker (`server/notification-dispatch.mjs`) gains a push loop next to the email loop: push deliveries mirror the in-app channel (same `dailyApp`/`rankingApp` preferences, re-checked at save and claim time), are sent through `web-push` with VAPID keys, dead subscriptions (404/410) are removed, local runs without VAPID keys simulate and count sends separately, and external runs without keys fail loudly with `push_unavailable`. A `dryRun` option counts due candidates without saving or sending anything.
- Migration `supabase/migrations/20261229000000_notifications_push.sql` (apply after `20261228000000_household_manager_legacy_flag_cleanup.sql`) adds only new objects: `private.push_subscriptions`, `private.push_deliveries` (with `notification_id` linking the mirrored in-app notification), user RPCs `push_subscription_save`/`push_subscription_remove`/`push_subscriptions_status` (owner-isolated, https endpoints only, foreign endpoint conflicts refused), and service-role worker RPCs `worker_save_push_generated`, `worker_claim_push_deliveries`, `worker_push_subscriptions`, `worker_push_subscription_remove`, `worker_push_subscription_touch`, `worker_finish_push_delivery` with the same claiming discipline as email deliveries. It is registered in `supabase/config.toml` `db.seed.sql_paths` and `scripts/preprod-local.mjs`.
- Client: `public/sw.js` (push reception and same-origin click-through), `src/push.ts` (subscribe/unsubscribe/status; the public VAPID key is the build-time `VITE_VAPID_PUBLIC_KEY` and the push UI stays hidden without it), and a push block in the notification preferences with unsupported / iOS-without-home-screen / permission-denied / enabled-disabled states, FR/EN copy in `src/ui/notifications-copy.ts`. Push opt-in is the presence of at least one browser subscription; a subscription created mid-day does not receive the push of an already-generated period.

**Production activation checklist (requires explicit owner authorization):** set in Vercel Production `CRON_SECRET` (random), `ALLOW_EXTERNAL_NOTIFICATIONS=true`, `SUPABASE_SECRET_KEY` (service role), `APP_ORIGIN=https://tidykinly.vercel.app`, `RESEND_API_KEY` and `NOTIFICATION_FROM` (or the existing `INVITATION_FROM`), `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` (generate a pair with `node -e "console.log(require('web-push').generateVAPIDKeys())"`) and the same public key as `VITE_VAPID_PUBLIC_KEY` so the next build exposes the push UI; optionally `NOTIFICATION_REPORT_TO` for the execution report. Apply `20261229000000_notifications_push.sql` to the hosted Supabase project and verify it. Then test safely with `curl -H "Authorization: Bearer <CRON_SECRET>" "https://tidykinly.vercel.app/api/cron-notifications?dryRun=1"` before the first real run. Local preproduction: add the same VAPID variables to the ignored `.env.local` (note: `npm run preprod:start` regenerates that file, so re-add them afterwards); with keys present, `npm run notifications:dispatch` sends real web push to subscribed browsers and emails to Mailpit, without keys it simulates push and still sends email to Mailpit only.

Targeted verification completed locally: **151/151** unit tests (new SQL PGlite push suite, dispatch push/dryRun tests, cron handler tests), `tsc --noEmit`, the 0.24.0 build, the migration applied and a real dispatch executed without error on the local Docker stack, and **6/6** targeted FR/EN desktop/mobile Playwright journeys in `notifications.spec.ts` covering the push block states. The full TNR remains delegated to CI `Quality`.

## SonarQube P0 hardening — 0.23.6 (preproduction candidate)

Version 0.23.6 prepares the owner-approved P0 lot on `vibe/sonar-p0-0-23-6` from `origin/develop` `a429534`. `src/main.ts` now uses the shared `escapeHtml` helper, with browser coverage proving that a malicious invitation recipient remains inert input text. The Design System client no longer injects remote HTML from `/api/design-system`: after the unchanged administrator authorization check, it renders the shared static `designSystemPage` locally. The API contract, visual identity, copy and interactions are unchanged.

`latest` now uses non-mutating `toSorted` with an explicit `localeCompare` comparator for the canonical UTC ISO timestamps written by the server (ES2023, matching `tsconfig.json`). The incremental migration `supabase/migrations/20261228000000_household_manager_legacy_flag_cleanup.sql` limits the legacy `can_admin` reset to rows whose value is distinct from `false`; the active snapshot and both local bootstrap chains are aligned, while the delivered historical migration remains unchanged. It follows `20261227223000_notification_language_default.sql` in the TOML seed order and in the final local notifications step, matching the hosted filename order.

Targeted verification passes: 36 desktop/mobile Playwright journeys covering the new security probes, FR/EN Design System/mascot rendering, Auth, invitations and existing HTML-injection regressions; 35 domain/rights/Design System unit tests; and 25 HTML/notification/SQL tests, with the bootstrap test also run separately. The Design System security test fails on the old code and passes with the fix. Four FR/EN desktop/mobile Design System screenshots were inspected with no visual regression or overflow. After the final `toSorted` adjustment, 33 domain tests and four additional FR/EN desktop/mobile daily-ranking Playwright journeys pass, and the 0.23.6 build again passes with 85 modules. `src/version.ts` exposes 0.23.6, `git diff --check` is clean, the local Supabase smoke check passes, and `npm audit` reports zero vulnerabilities. Only the previously excluded `@types/node` 26 and `@vercel/functions` 4 majors are outdated. After the release-order alignment, 53 targeted domain/SQL tests and the 85-module build pass. On the real local PostgreSQL container, `npm run preprod:start` and `npm run preprod:check` pass; migration replay returns `UPDATE 0`, preserves every membership `xmin`, and leaves zero `can_admin=true` rows.

Manual Sonar verification used a temporary 266-file snapshot containing tracked work plus exactly the three intended new files, excluding unrelated untracked and ignored files, with SonarScanner CLI 8.5.0.16571. The first `SHORT` branch report (analysis `5ee5da29-0773-4e44-b252-6981f7c5b082`) is non-conclusive because its SCM revision equaled `main` and short branches report only issues introduced relative to their target. Intermediate `LONG` reports `a31c7fe1-09ee-4341-aa1d-0f172befd718` and `bcea2a99-0f49-422c-a24f-a9eab74801c3` diagnosed the remaining `S4043` assignment form. After the release-order alignment, the authoritative release report is on the SonarCloud-only `LONG` branch `release-sonar-p0-0-23-6`: analysis `15f5467f-f624-4e94-bbab-7290f0f4952f`, Compute Engine task `AaK77g93gyUDA18iZ_9F`.

Before issue triage, the final Overall Code comparison against the original `main` baseline reports 965 open issues versus 970, 17 vulnerabilities versus 19, 4 bugs versus 6, and 944 code smells versus 945. Security rating improves from 5 to 3, reliability remains 5, maintainability remains 1, and duplication moves from 12.0% to 11.8%. Signature comparison finds five resolved and zero introduced: `S2871` and `S4043` are absent, and the only targeted open issue is the immutable historical-migration SQL blocker.

After the owner-approved targeted acceptance of that single historical issue on `main` (`AaK4pqa78F3M-064cV-d`) and the temporary branch (`AaK7a_j-6ruAlOOrnNBo`), with the same justification comment on both, current open counts are 969 on `main` and 964 on the temporary branch. Accepted issues are ignored in ratings: `main` reports 5 bugs and reliability 5; the temporary branch reports 3 bugs, reliability 4, security 3 and maintainability 1. The post-alignment release analysis confirms five resolved and zero introduced signatures against current `main`, with no open issue in the targeted rules. The current `main` gate is OK; the temporary-branch gate is OK with `ignoredConditions=true`. Its 0.0 coverage comes from the Zero Coverage Sensor and is not measured test coverage; real coverage belongs to the later CI-based coverage lot.

Automatic Analysis was disabled only for the manual scans and verified restored to `true` after each scan and again after issue triage. Its reactivation refreshed `main` at the same revision `a429534`. Only the two approved historical-issue statuses were changed, and the owner retained both temporary SonarCloud branches. On December 28, the owner explicitly requested preproduction followed by production promotion. Delivery follows the gated release workflow: full TNR in `Quality`, a promotion PR, hosted migrations and production verification.

## Notifications and recap emails — 0.23.5 (preproduction candidate)

The owner approved the interactive prototype in `maquettes/notifications-recap/` on December 27, 2026 and authorized local implementation on `vibe/notifications-recap-0-23-0`; after local acceptance, the owner explicitly requested preproduction. Confirmed defaults: daily account-level logging reminder at 18:00 in the household timezone, previous-week ranking on Monday at 09:00, one combined ranking/weekly recap email, monthly recap on the first day of the month at 09:00, and yearly recap on January 1 at 09:00. In-app and email channels have independent user preferences; the weekly email preference covers the single combined message. Recap emails contain personal and household data, with a manager-only section for children without accounts. Push and a PR into `develop` are authorized for `Quality`. The owner subsequently authorized production delivery for this lot after a green `develop` Quality run, including the required hosted migrations and Vercel verification; hosted scheduling, webhooks, and external sending remain excluded.

Version 0.23.1 contains only the CI bootstrap compatibility patch for the approved 0.23.0 scope: optional Auth metadata is read through `to_jsonb(u)` so minimal test schemas without `raw_user_meta_data` can apply the same migration. It does not expand the authorized release scope.

Version 0.23.2 removes the duplicate notification SQL snapshot and refactors the parallel FR/EN catalogs in the application and approved prototype without changing localized copy, fixture data or rendered behavior. The migration is now the single canonical schema source for both local bootstrap and the hosted migration path. No CPD exclusion or NOSONAR suppression is used. Targeted tests, SQL replay, copy/runtime comparisons and the 84-module build pass; fresh Quality and Sonar results are recorded after the authorized push.

Version 0.23.3 addresses `javascript:S3923` by simplifying the recap point suffix to the invariant `pts`, with FR/EN HTML and plain-text regression assertions preserving the previous output. The `javascript:S4036` review found no remote input path to the Docker executable's inherited `PATH`; the same pattern exists in several local scripts, so no line-only or absolute-path change was made. The owner explicitly accepted that documented local risk in Sonar (`RESOLVED / ACCEPTED`, `WONTFIX`). No CPD exclusion, NOSONAR suppression or scanner-scope workaround is introduced.

Version 0.23.4 fixes the language-default regression found by the full `develop` Quality run. The incremental migration `20261227223000_notification_language_default.sql` removes the implicit `fr` default and `NOT NULL` constraint, so a new settings row can represent “no explicit choice” and fall back to Auth metadata. Explicit FR/EN saves remain authoritative, and generated or stored delivery languages retain their existing precedence. The migration deliberately does not rewrite existing rows: a stored `fr` cannot be distinguished retroactively from an explicit choice. The original notification migration remains unchanged and is applied first; the follow-up patches the installed language-resolution functions without duplicating their bodies. Targeted SQL, replay, minimal-bootstrap and FR/EN desktop/mobile invitation and notification journeys pass locally; the full TNR remains with CI `Quality`.

Version 0.23.5 fixes a second release-blocking interaction race reproduced after 0.23.4: a deferred dialog-focus callback could move focus back to the email input while another field was being edited, creating mixed invalid values and invitation timeouts. Dialog focus is now applied synchronously after `showModal()`, preserving initial keyboard focus without a delayed focus steal. The strengthened virtual-time regression verifies the form language change and synchronous initial `auth-email` focus, fails on the old deferred-focus code, and passes on the fix in FR/EN on desktop and mobile. Verification includes 40 repeated invitation journeys, 48 existing Auth/invitation/icon checks and four new focus checks. No localized copy, layout or SQL migration changes are included.

The local implementation includes the notification centre and unread state, account preferences and manager schedule editing, immutable app/email snapshots, FR/EN HTML and plain-text templates, and the idempotent dispatch worker. Routes are `#preferences`, `#declare=<householdId>`, `#snapshot=app:<uuid>` and `#snapshot=email:<uuid>`; snapshot RPCs recheck current membership and redact manager-only child details after a demotion. The daily condition uses the creation journal (`createdAt`/`authorId`), not the performed date. Existing refusal banners and their acknowledgment are unchanged. The FR/EN privacy draft also covers notification preferences, dated snapshots, server-side language synchronization and conditional Resend processing.

Apply `supabase/migrations/20261227190000_notifications_recap.sql` and then `supabase/migrations/20261227223000_notification_language_default.sql` with this release, in that order. The original migration remains the canonical notification schema source; the incremental follow-up removes the implicit language default and patches the installed resolution functions without copying their bodies. `npm run preprod:start` and the local seed chain (`supabase/config.toml` `db.seed.sql_paths`) apply both files after fixture seeding without resetting local volumes. Run a one-shot local dispatch with `npm run notifications:dispatch -- --now 2026-12-28T08:00:00Z`, or run the loopback-only polling loop with `npm run notifications:scheduler` (`NOTIFICATION_POLL_SECONDS` is bounded to 30–3600). The script loads the ignored `.env.local`, forces `ALLOW_EXTERNAL_NOTIFICATIONS=false`, and sends only to Mailpit at `http://127.0.0.1:55324`. No hosted scheduler is activated. The current catch-up policy is same-day best effort after downtime; missed earlier weekly/monthly/yearly periods are not backfilled until the owner decides that policy. Delivery keys are stable, batches and attempts are bounded (five attempts maximum), and preferences/email confirmation are rechecked at claim time.

Targeted verification completed locally: `npm run check` passes **132/132 tests**, TypeScript and the **84-module** build; the notification SQL suite covers Auth `en` with a NULL setting, explicit FR with Auth `en`, worker generation/claiming, absent-settings delivery preservation and two-migration replay. The minimal-bootstrap suite passes **11/11**, and the migration plus its replay succeed on the real local PostgreSQL container without a reset. **14/14** targeted FR/EN desktop/mobile Playwright journeys pass across `invited-signup.spec.ts` and `notifications.spec.ts`, including signed-out deep-link recovery and recipient-membership denial. The 0.23.5 focus regression passes **4/4** in FR/EN desktop/mobile and fails on the old deferred-focus code; the final invited-signup/password-manager run passes **28/28**, with 40 additional repeated invitation journeys and 48 existing Auth/invitation/icon checks also green. Earlier domain/template/dispatch checks and the two targeted Mailpit captures for `camille@tidykinly.invalid` remain unchanged. The local preproduction smoke check passes, and 40 additional recovery/account/settings/multi-household journeys are green. The full TNR was not duplicated locally; it is delegated to `Quality` on the preproduction PR. Review the app at http://127.0.0.1:5173, the approved prototype at http://127.0.0.1:5173/maquettes/notifications-recap/, and captured mail at http://127.0.0.1:55324.

## Independent room and task icons — 0.22.6

The 0.22.6 release fixes a display bug reported in owner testing: changing a room's icon appeared to apply it to every task. The server always stored icons independently (`room-icon-save` and `task-icon-save` in `supabase/schema.sql` update only the targeted record, and `task-import` copies the template's icon), but four client-side render paths fell back to the first assigned room's icon whenever a task had no icon of its own: `taskIcon` (`src/main.ts`, used by the Tasks page cards, the room details on Home and the History entries), the legacy icon-editor dialog prefill (`src/main.ts`), the settings task list (`src/catalog.ts` `taskCatalog`) and the task editor prefill (`src/catalog.ts` `taskEditor`). Seed and demo tasks carry no icon, so every one of them mirrored its room's icon. The fallback is removed in all four places: a task without its own icon now shows the neutral task default `🧹` (the same default the template list and template editor already use), and a room keeps its own icon everywhere. Verification (targeted only; the full TNR stays with `Quality` after an explicit preproduction request): new e2e regression test `room and task icons stay independent` in `tests/e2e/icon-actions.spec.ts` (a task without icon shows `🧹` and keeps it across two room icon changes; a task with its own `🚀` icon keeps it while the room icon changes again; the room card shows each new room icon), the full `icon-actions` spec green on desktop and mobile (10/10), the `app`, `household-iteration` and `room-type-catalog` specs green (48/48), 100 unit tests and `npm run build` green. No SQL migration, no localized copy change. Version 0.22.6 is aligned in `package.json` and `package-lock.json` (`src/version.ts` exposes it). Local fix only at this stage: no push, PR or deployment without the owner's acceptance and an explicit preproduction request.

## Invitation email_unconfirmed experience — 0.22.5

The 0.22.5 release fixes the invitation user experience when Supabase returns `email_unconfirmed` — the exception raised by `private.invitation_action` (`supabase/invitations.sql`) when the authenticated account's email address is not confirmed. Hosted logs had shown 11 such errors from one authenticated user with no explicit handling in `src/` or `server/`. Local reproduction with disposable fixtures (cleaned up afterwards): the RPC answers HTTP 400 `{"code":"P0001","message":"email_unconfirmed"}` and the UI showed the generic `joinError` copy ("Invalid, expired or revoked invitation…"), which wrongly blames the invitation and offers no correction path. Root cause on the client: PostgREST failures arrive as plain parsed objects, not `Error` instances, so message-based mapping only worked for errors returned as `data.error`; `invitationAction` (`src/api.ts`) now normalizes every failure into an `Error` through `src/invitation-error.ts`, preserving PostgREST `code`, `details`, and `hint`. Both join entry points (`#join-form` submit and the invited sign-in path through `acceptPendingInvitation`, `src/main.ts`) map `email_unconfirmed` to the new localized `joinEmailUnconfirmed` copy (FR/EN, `src/i18n.ts`) that explains the confirmation step, keeps the invitation token (localStorage) and the entered first name, and leaves the retry button usable. No auto-confirmation, no new provider, no external mail, no weakened isolation, no new resend subsystem. Targeted verification only, independently rerun in the main session: new `tests/e2e/invitation-unconfirmed.spec.ts` (signed-in journey with a real SQL-raised error and invited sign-in journey with a simulated failure, FR/EN × desktop/mobile — dedicated copy, value and token preservation, reload survival, successful retry after confirmation), existing `invited-signup` and `invitations` specs green (18 browser journeys total), 6 invitation unit tests (including 2 new normalization tests in `tests/invitation-error.test.ts`) and `npm run build` green; FR/EN desktop/mobile screenshots inspected. Version 0.22.5 is aligned in `package.json` and `package-lock.json` (`src/version.ts` exposes it). **Delivered on December 26, 2026:** PR #71 merged into `develop` as `60c8b54b0239104eef8cadd0bcaf35243707433a`, then promotion PR #72 merged into `main` as `cdf7b58c0f038d9879261d072aa8d48f5886ad7c`. Quality runs 52022504712, 52023519811, 52024545893, 52025729552 and synchronization run 52026764151 all passed; the full `develop` and `main` push suites each passed 182/182 Playwright tests including `@en-flow`. Vercel deployment `dpl_5NeBo6BdBVtAjuHkLzr5yhCVtm2t` is READY on exact `cdf7b58`; both production aliases point to it and return HTTP 200 with 0.22.5 visible and zero browser errors. The production app chunk, normalized only for the environment API chunk hash, is byte-identical to the local build (SHA-256 `255e0d04c55154402724205b95729cbedef3e4c3200d0da73b0963dabfdbce41`). No SQL migration was needed; hosted Supabase remains at 21 migrations, latest `20261226212744/task_config_security`. `develop`/`main` were aligned at `cdf7b58` after the green synchronization run and the delivered branch was deleted locally/remotely. Open owner decisions: an optional "resend confirmation email" button (no resend path exists in the app today; `supabase.auth.resend` was verified to work locally with the existing confirmation template) and the visual style of the join-dialog error text (default paragraph, unlike the `.form-error` auth forms).

## Stored HTML injection through frequencyCount — 0.22.4

The `vibe/frequencycount-html-0-22-4` branch fixes the stored HTML injection from security report `20261226-174125-1870d0` section 4 (CWE-116). `src/api.ts` casts legacy snapshot JSON without runtime validation, so a stored `task.configs[roomId].frequencyCount` or template preset `frequencyCount` can be an arbitrary string; `configFields` in `src/catalog.ts` interpolated it raw into the frequencyCount input's `value` attribute, and the editors render through `app.innerHTML`. The fix is one line: `value="${esc(mode.count)}"` with the already-imported `escapeHtml` from `src/html.ts`. Legitimate numeric values render exactly as before and nothing is coerced during rendering. The shared renderer covers the direct household task editor (bulk and per-room), the template preset editor (bulk and per-type), post-import editing, and the dynamic re-renders of `bindConfigForm`. No SQL migration, localized copy, CSS, layout, or component API change: the hardened 0.22.3 SQL chain already refuses markup payloads with `invalid_task_settings` on task-save, template preset save, and task-import.

Verification at this iteration (targeted only; the full TNR stays with `Quality` after an explicit preproduction request): new `tests/task-config-html-security.test.ts` (6 renderer tests — an attribute-breaking payload renders as inert escaped text in `configFields`, `taskEditor` nested and legacy paths, and `templateEditor` presets; legitimate numeric cadences and the post-import editor are unchanged), extended `tests/task-config-security-database.test.ts` (markup payload rejected with `invalid_task_settings` on direct task-save create/update, template catalog preset save, and task-import, state unchanged; legitimate template-save → import keeps the numeric cadence), and new `tests/e2e/task-config-html-security.spec.ts` (4 browser tests on desktop and mobile — seeded malformed legacy JSON renders inert with no injected link, input, or event attribute in the household task editor and the template editor, the dynamic per-room re-render stays inert, and legitimate cadence survives save/reload and template-save → import → reload). The injection tests fail on the unfixed renderer and pass with the fix. `npm test` and `npm run build` pass. **Delivered on December 26, 2026:** PR #69 passed Quality run 52015327569 on final head `2fc60cd482e41e36c238f66c41dce064945376a4` and merged into `develop` as `3ec9cc862ea185e3d71399bfe51347ef660ba5a5`; the full `develop` push passed Quality 52016294588 and promotion PR #70 passed Quality 52016325796, merging into `main` as `5ed697afc0a8c2aaae9da59946b122f455a12a90`. The `main` push run 52017611139 initially failed on attempt 1 with one existing invited-signup FR timing failure (`.household` not visible within 5s; 173/174 passed) — a local FR+EN targeted rerun passed 2/2, the `develop` synchronization run 52017764437 passed the full suite, and attempt 2 then passed the e2e job 160837876695 and verify job 160841253400 (attempt 1 is recorded as an initial flake, not a green run). Vercel deployment `dpl_DGF42dwjGFmXrL4PyJ3m5gpLRvdq` is READY on exact `main` `5ed697a`; both production domains return HTTP 200, show 0.22.4 and have zero browser page errors, and the production app bundle (normalized for the imported chunk name) is byte-identical to the local build (SHA-256 `a709a0fc521c9d095853460e398a1741f4edbcfdc4fd5eabe350c44056187bed`). No SQL migration was needed; hosted Supabase remains at 21 migrations, latest `20261226212744/task_config_security`. `develop`/`main` were synchronized at `5ed697a` and the delivered branch was deleted locally/remotely after verification; the main `develop` preprod server remains active on port 5173 (5174 stopped).

## Task-configuration security core — 0.22.3

The `vibe/sql-core-security` branch adds `supabase/migrations/20261226190000_task_config_security.sql`. It hardens the installed current and legacy functions without rewriting historical migrations. The owner explicitly requested preproduction and then production on December 26, 2026. PR #67 targets `develop`; `Quality` run 52002703552 passed on `dc1554bbd5f10e9165a2cc855900af32de8a1d74` with `validate`, `unit-build`, `audit`, `e2e`, and `verify` all green. **Delivered:** PR #67 merged into `develop` (`48ef49e`) and promotion PR #68 merged into `main` at `f1bddefa9df12a5c11fa5d1840713010ddb64fc2`. The hosted migration `task_config_security` was registered as `20261226212744` with unchanged data digests, and Vercel deployment `dpl_8FAiECtanjGthT1msVKZ7KJtj763` reached READY on that exact commit; both production domains answered HTTP 200 and browser-rendered with visible 0.22.3 and no page errors. The final full `Quality` runs are green on `f1bddef`: main push run 52011248504 and develop synchronization push run 52011388796, each with `validate`, `unit-build`, `audit`, `e2e`, and `verify` green including `@en-flow`. `origin/develop` and `origin/main` were fast-forwarded to the same `f1bddef` commit, and the delivered `vibe/sql-core-security` branch was deleted locally and remotely after verification and synchronization.

- Nested task configs and template presets accept only `minutes`, `difficulty`, `factor`, `frequencyDays`, `frequencyMode`, and `frequencyCount`. The write validator enforces integer ranges, fractional `frequencyDays`, zero impact, and cadence consistency. `task_config_fields` projects that allowlist before legacy merges; nested icons, archive flags, origin metadata, and arbitrary keys are rejected. The existing top-level manager-only icon path remains the only icon-write path.
- `archived_flag` reads actual JSON booleans instead of casting arbitrary JSON text. `valid_icon_value` checks a trimmed, nonempty icon-oriented cluster with a 128-byte cap. The SQL regexp is deliberately an approximation, not full `Intl.Segmenter` parity; the domain grapheme check remains the UI reference. Write paths trim icons, repair trims valid legacy padded values, and the catalog constraint also requires `icon=trim(icon)` so the stored value is checked exactly.
- Repair removes unknown keys and invalid archive/icon values, preserves valid independent metadata, and marks changed tasks `needsReview`. Ambiguous promoted metadata receives the server-set `securityReview` marker. Marked copies do not block a legitimate import, and an explicit valid task save clears their ambiguous origin/icon metadata; ordinary metadata is preserved. Completions and historical points are never recalculated.
- Declaration reads use `read_task_config`, separately from strict writes. It interprets only known fields, bounds numeric-string conversions, and applies the existing `(difficulty+1)/2` legacy conversion to a read copy for retired levels 4/5. Uninterpretable values fail with `invalid_task_settings`; stored JSON and completion history are not rewritten or defaulted.
- Apply the migration in one transaction, as Supabase migration runners and the local preprod script do. It takes transaction-scoped `ACCESS EXCLUSIVE` maintenance locks on household/template/catalog tables, locks rows before repair, sanitizes catalog icons before household rooms, and avoids updating identical JSON. Local bootstrap applies it before the historical declaration backfill and again after later function-body replacements in both `supabase/config.toml` and `scripts/preprod-local.mjs`.
- The client uses the same `securityReview` rule for import buttons, post-import copy selection, and editor preservation. This changes interaction logic only; no visual identity, copy, or responsive layout changed.

Verification at this iteration: 21 targeted SQL tests, 32 domain tests, and `npm run build` pass. The dedicated suite is `tests/task-config-security-database.test.ts`; it includes the exact 20-file local bootstrap, malicious-write reproduction, repair/idempotence, legacy reads, helper privileges, and import-review journeys. The local Docker stack accepted the migration without a reset; a third transactional replay returned `UPDATE 0` and preserved every compared row version and content digest. All eight new helpers deny `EXECUTE` to `authenticated`, and the installed-function scan found no targeted residual pattern. Six targeted Playwright tests pass across desktop and mobile, including the new security-review import/save journey. At handoff, the app answers HTTP 200 at http://127.0.0.1:5173 and remains running for owner testing. The PR #67 `Quality` suite passed after the owner's explicit preproduction request; it was not duplicated locally, and the `develop`/`main` pushes run the full suite including `@en-flow` duplicates. The owner subsequently authorized production; the hosted migration, deployment, post-deployment verification, and final CI runs completed as recorded above.

## Compact item actions and inline icons — 0.22.0

Household tasks/rooms and site-administration task templates/room types now use shared 44 px SVG actions to the right of the item name, including on narrow screens. The leading icon has a persistent pencil badge on desktop and touch devices; hover/focus and touch press provide grayscale feedback. The icon picker is embedded in each editor without rebuilding entered fields. Delete confirmations, disabled states, points, history and cleanliness behavior are unchanged.

Icon writes are atomic and authorized on the server. Household managers can edit household icons; configuration-only adults see them read-only. Site administrators can edit shared template/type icons. Existing icons are preserved when older clients omit the field, and imports copy the template icon. Apply `supabase/migrations/20261226123000_task_icon_actions.sql` with this release; it is idempotent and has only been applied to the local Docker database during this iteration.

Compatible dependency updates included after reviewing their release notes: `@supabase/supabase-js` 2.121.0, `@electric-sql/pglite` 0.6.4, Supabase CLI 3.8.0 and Vite 8.4.6. The Node 26 types and Vercel Functions 4 majors remain excluded under the existing open decision. npm audit reports no vulnerability.

Local review: http://127.0.0.1:5173 and the archived proposal at http://127.0.0.1:5173/maquettes/task-icon-actions/. Targeted FR/EN desktop/mobile checks are used during the iteration; the full TNR runs in `Quality` after the explicit preproduction request and is not duplicated locally.

**Release authorization — December 26, 2026:** the owner explicitly requested preproduction followed by production. The branch push, `develop`/`main` pull requests, coordinated hosted migrations, Vercel deployment and post-deployment verification are authorized for 0.22.0, subject to `Quality` and commit/domain checks.

## Single-character icons, picker help copy and collapsed settings sections — 0.22.2

Owner requests from the local acceptance session:

- **Icons are limited to one user-perceived character** (was 16). The picker input keeps only the first grapheme cluster while typing (IME composition preserved), the domain validates the grapheme count, and the idempotent migration `supabase/migrations/20261226143000_single_character_icons.sql` aligns the server-side validations and the `room_type_catalog_icon_check` constraint. Variation selectors, joiners, keycap marks and skin-tone modifiers never count as extra characters, so existing emoji (🛏️, 🛋️…) remain valid — verified against local and hosted data before writing. Apply this migration with the release.
- **Picker help copy** becomes "Choisissez un emoji dans la grille ou saisissez le vôtre" / "Choose an emoji from the grid or enter your own"; the room-type error message mentions the single-character icon.
- **Settings sections start collapsed** (invitations, managers, rooms, tasks, family); the expanded set replaces the folded set and `foldToggle` renders `aria-expanded="false"`.

Verified locally with the build, 79 unit tests and 44 targeted FR/EN desktop/mobile browser journeys across every spec touching settings, plus a double application of the migration on the local Docker database (idempotent; rejects "ab", accepts 🛋️). Full TNR stays with `Quality` after an explicit preproduction request; no push or hosted change without owner authorization.

## Task card cleanliness, one-off due dates and sheet-only icon pencil — 0.22.1

Owner acceptance tests in production (household "La Croix des 6") exposed three behaviors, fixed in this patch release:

- **Task cards show the task's own cleanliness** (100 − execution need) instead of the room score shared by every task of the room. In an expanded room card, each task shows its need in that room; on the Tasks page, a multi-room task shows its most urgent configured room (explicit owner choice over the previous room-score average). A task completed moments ago therefore reads close to 100 % · "To plan". The room score stays on the room card header.
- **One-off tasks never show their completion date as a due date.** `taskDueDate` returns `null` without a frequency, and the "Due date" line is only rendered for recurring tasks, which keep their calendar-accurate next due date.
- **List icons in settings are static, without an edit pencil.** The pencil now appears only inside the task/room/template/room-type sheet opened from the row's Edit action, where the inline picker keeps entered values. The direct list-icon pickers and their handlers were removed; the Design System reference documents the three icon states (static list, sheet pencil, read-only).

No SQL migration: application-only patch. Verified locally with the build, 79 unit tests and 27 targeted FR/EN desktop/mobile browser journeys plus inspected screenshots. Full TNR stays with `Quality` after an explicit preproduction request; no push or hosted change without owner authorization.

## Release workflow

1. Fetch `origin`. For each new session or feature, create a fresh working
   branch from `origin/develop`. Use the `codex/` prefix for Codex branches.
2. Implement locally, check only new or changed behavior and inspect the
   affected FR/EN desktop/mobile UI. Start/reuse the local server and give the
   owner its URL immediately. Do not wait for a full suite or CI before testing.
3. Defer the full regression suite (TNR) until the owner explicitly requests
   preproduction. Once locally accepted and requested for preproduction, push the
   branch, open a PR into `develop` and wait for `Quality`. The CI runs the full
   release checks in a clean environment; do not duplicate the full TNR locally
   before the push. Keep the working branch until production verification. A separate
   explicit production approval is required for promotion or hosted changes.
   After approval, open a promotion PR from the repository's `develop` branch to `main`.
   Wait for `Quality` and merge with a **merge commit** so `develop` remains
   an ancestor of `main`. Coordinate promotions so `develop` has no
   unreleased changes when it is time to synchronize it.
4. Verify that Vercel marks the deployment for the exact `main` commit Ready,
   the production domain points to that deployment, and a smoke check passes.
5. Apply every pending SQL migration from `supabase/migrations/` to the hosted
   Supabase production project **at the same time as the production
   deployment** — for example through the Supabase MCP connector
   (`apply_migration`) or the Management API. A deployment whose hosted
   database has not received its migrations is incomplete. Verify the
   migration afterwards (registered in the migration list, functions and
   backfills behave as expected). Keep local Docker preproduction in sync the
   same way before requesting preproduction acceptance.
6. Fetch both branches. Verify `origin/develop` is an ancestor of
   `origin/main`, then fast-forward `develop` to `origin/main` using a
   normal push. If the branches have diverged, preserve the additional
   changes and reconcile them before cleanup. Confirm that both remote
   branches have the same commit, then delete the delivered working branches.

**Version rule:** For every feature or release iteration, bump SemVer before committing or pushing. Update `package.json` and `package-lock.json` together, align current README/PRD version references, and verify `src/version.ts` exposes the new version. Use patch for fixes, minor for features, and major only with explicit owner approval; never push an unchanged version.

Only the synchronization in step 6 uses a direct update to a shared branch.
GitHub automatic head-branch deletion is disabled to preserve `develop` and
defer working-branch cleanup until production is verified.

## Start local preproduction

Requirements: Node.js 24 with npm and a running Docker daemon.

```sh
npm ci
npm run preprod:start
npm run dev
```

If your shell does not initialize NVM, first load it with `. "${NVM_DIR:-$HOME/.nvm}/nvm.sh"` and run `nvm use`. The app can also be started with `sh scripts/dev.sh`.

| Local service | Address |
| --- | --- |
| App | http://127.0.0.1:5173 |
| Supabase API | http://127.0.0.1:55321 |
| PostgreSQL | 127.0.0.1:55322 |
| Supabase Studio | http://127.0.0.1:55323 |
| Captured Auth emails | http://127.0.0.1:55324 |

This follows Openranking's local-stack approach with separate ports, project ID and Docker volumes, so both projects can run simultaneously. No Openranking resources or production records are copied or modified. Docker ports bind to loopback through a dedicated bridge network.

`preprod:start` preserves existing volumes and writes `.env.local` with **local-only** API credentials and `VITE_APP_ENV=preprod`. An existing environment file is backed up once to `.env.before-local-preprod`. Both files are ignored by Git and protected with mode 0600. The service-role key has no `VITE_` prefix and is never sent to the browser.

```sh
npm run preprod:check   # Real signup, confirmation, login, RPCs and household isolation
npm run preprod:stop    # Stop this project's stack and preserve its data
npm run preprod:start   # Resume the stack
npm run preprod:env     # Regenerate local environment values from the running stack
# Delete only this project's LOCAL database and rebuild its initial schema:
npm run preprod:reset -- --confirm-local-reset
```

Email confirmation is required. Create an account through the app, open its confirmation email in the local mailbox, and choose to create or join a household. Local smoke checks create disposable accounts and households, then remove only their own fixtures. The QA and reset helpers refuse remote API targets and never pass user-supplied remote flags to the CLI.

Auth emails are captured locally, with no external SMTP configuration. Google translation is disabled and its API key is cleared in `.env.local`. OAuth providers require separately configured local provider credentials and callbacks; they are not copied from production.

Signed-out visitors see only public account access and legal information. No household, ranking, history or completion action is rendered until authentication and the household snapshot have loaded successfully. Household data comes exclusively from Supabase. Legacy browser demo data is removed on startup and never imported into a household. A missing configuration, failed request or expired session never falls back to sample household data.

`preprod:start` also populates two isolated test households through `preprod:seed`. Seeding is insert-only, preserves existing edits and user-created households, rejects remote URLs and refuses accounts colliding with non-fixture identities. The preproduction frontend also rejects non-local Supabase targets. The **Préprod** badge and SemVer version identify the environment.

| Local test account | Role | Household |
| --- | --- | --- |
| `camille@tidykinly.invalid` | Owner | Foyer des Tilleuls |
| `alex@tidykinly.invalid` | Adult without delegated permissions | Foyer des Tilleuls |
| `sam@tidykinly.invalid` | Owner | Appartement des Érables |
| `admin@tidykinly.invalid` (ou `PREPROD_SITE_ADMIN_EMAIL`) | Singleton site administrator | Created locally only when absent |

The three household accounts use the local-only password. An existing site
administrator account is never modified; the local administrator fixture is created only when
that email is absent from the dedicated local stack. The fixture password comes from `PREPROD_FIXTURE_PASSWORD` in the ignored `.env.local` (see `.env.example`); no credential default is committed. These credentials must never be provisioned in production. The first household includes two child profiles without login credentials, a garden, a one-off task and nine completion records across weeks/months with validated, provisional, rejected and cancelled statuses. Space states cover clean, overdue and uninitialized. The second household has no garden. Provisional records mature according to normal rules; seeding does not reset their dates or restore edited data.

```sh
npm run preprod:seed   # Add missing local fixtures without resetting existing records
```

`preprod:check` verifies fixture login, household isolation and that reseeding leaves snapshots unchanged. Browser tests create disposable authenticated households in the local database; they no longer exercise a browser-only demo.

## Password recovery

Sign in exposes **Forgot your password?** in both languages. The recovery form
prefills the current sign-in email and keeps it editable; no password is copied. Successful requests
show the same neutral confirmation for known and unknown addresses. Local Auth
emails are captured at http://127.0.0.1:55324. Open the reset link, check the verified account email shown in the dialog, enter and confirm
a password of at least eight characters, then sign in explicitly. Requests use
the interface language for the return page and the account language for email.

Recovery callbacks use a separate, non-persistent Supabase client, validate the
user with Auth and remove callback tokens/errors from the URL. They do not load
household data, overwrite an existing account session or accept invitations.
Closing or reloading interrupts the temporary flow; request a new link if needed.
Used and expired links show the retry screen. Password updates are authorized by
Supabase using the recovery session, with no service-role key in the browser.

The local redirect allowlist covers app port 5173 and browser-test port 4173.
The versioned production recovery template/subject are release candidates only;
applying hosted Auth settings still requires approval of that release. Existing
Supabase password-change policy and rate limits remain in effect.

## Database and production configuration

Production Supabase project: `xcyaojjayzyomqnpreel`, region `eu-west-3`, organization DUHAMEL. The initial household schema and task-translation worker have been applied as hosted migrations. Vercel Production receives only the API URL and publishable key; no service-role key is exposed through Vite.

The local configuration loads `supabase/schema.sql`, `supabase/translations.sql` and `supabase/invitations.sql`, `supabase/task-rooms.sql`, `supabase/room-type-catalog.sql` and the illustration-retirement snapshot as initial snapshots. Historical migration replay is disabled locally so a reset does not apply the snapshot twice. Future schema changes must provide a corresponding incremental hosted migration and keep the local bootstrap/seed chain synchronized. When a separate idempotent snapshot is used, update it alongside that migration; a single canonical migration may be used when the local tools apply that file directly. Never push `supabase/config.toml` to production: it contains local URLs and ports.

Production Auth URL settings are declared separately in `infrastructure/production/supabase/config.toml`. With an authenticated Supabase CLI session:

```sh
npm run prod:auth:diff
npm run prod:auth:push
```

The declared production Auth settings were applied and verified on November 22, 2026, with no remaining declared configuration differences. These commands explicitly target only the production project and only the configuration fields declared in that file. The site URL and allowed redirects must point to `https://tidykinly.vercel.app`. Google and X have separate provider configuration. Apple sign-in is deferred and has no account-form button; the local Apple provider remains disabled.

Tables live in the private schema with RLS enabled and no direct table grants to clients. Public invoker RPC wrappers call private functions that check identity and household membership; the server determines points, authorship and statuses. Informational advisor notices about RLS without policies are intentional for these private tables: direct client access is denied and reads/writes go through controlled RPCs. The worker RPCs are callable only with server-side service-role credentials.

The first hosted schema uses household JSONB snapshots. Normalize and index task, space and completion data before increasing scale or implementing reminders and statistics, while preserving IDs and RPC contracts.

## Verification and CI

```sh
npm run preprod:check
npm run check
npx playwright install chromium
npm run test:e2e
npm audit --audit-level=low
```

The tests cover domain rules, embedded PostgreSQL permissions, translation jobs, real local Auth/RPC flows, and desktop/mobile Chromium. Safari and Firefox remain to be verified.

GitHub Actions builds its own disposable Docker stack and runs the local smoke checks, domain/SQL tests, TypeScript/build checks, browser tests and vulnerability audit. No hosted database credentials are needed in CI. After validating the production PR source, the Quality workflow runs `unit-build`, `audit` and `e2e` in parallel; the aggregate `verify` job preserves the branch-protection status. It cancels superseded runs per ref, starts the Docker stack in the background while the browser install runs, and caches the Playwright browsers and Supabase Docker images between runs; the e2e suite runs with two workers on the 2-vCPU CI runners. Pull-request runs skip the `@en-flow`-tagged English scenario duplicates (FR scenarios and the dedicated localization specs still run); pushes to `develop` and `main` always run the full suite. Local iterations use targeted checks and owner review; the full TNR is delegated to Quality after an explicit preproduction request instead of being duplicated locally. The daily security workflow runs at 06:17 UTC; enable administrator failure notifications. Dependabot checks npm daily and actions weekly. Automatic head-branch deletion stays disabled; delete delivered working branches only after production verification and develop/main synchronization.

## Task catalog, rooms and per-room settings

**Settings → Rooms** supports 1–10 active rooms, repeated types and custom names.
New households start with Bedroom, Kitchen, Bathroom and Toilet. Existing homes
retain their rooms. Archive rooms and tasks to preserve historical references.
After adding a room, task selection opens only when compatible household tasks
are available in the current language; otherwise the room is simply saved.

**Settings → Household tasks** lets household managers and authorized adults create private
tasks, import independent copies from the shared catalog and adapt each room’s
duration, effort, frequency and cleanliness impact. Rooms whose settings match
the group fields follow them live: editing a group field and pressing **Save**
alone records the change. Rooms with individual overrides keep them until
**Apply to checked rooms** forces the group settings onto every checked room.
Effort uses a native 1–3 slider. Multiply minutes by 0.8, 1 or 1.5 and round
the combined score once, with halves rounded up. Impact stays on a 0–5 scale,
where 0 means no cleanliness impact.
The local bootstrap also applies `supabase/migrations/20261212120000_task_effort.sql`,
`supabase/migrations/20261212160000_validator_completion_corrections.sql` and
`supabase/migrations/20261212220000_declaration_comfort.sql` and
`supabase/migrations/20261219160000_household_admin_completion.sql`, `supabase/household-managers.sql` and
`supabase/migrations/20261226105500_household_manager_task_save.sql` after the snapshots.
The last migration also patches legacy `action_v1`/`action` task-save guards so
designated managers can edit household tasks on every supported schema chain.
The effort migration maps levels 1–2 to 1, 3 to 2 and 4–5
to 3 once, retaining the `difficulty` JSON key and historical completions.
The declaration-comfort migration sets a recurring task’s baseline date at
creation or first room assignment (with a backfill for existing households),
accepts fractional daily frequencies (several times per day) and yearly
cadences, validates impact on 0–5 and supports ad-hoc unlisted task
declarations. Every room shows a score: a room without recurring tasks is
clean at 100 %.
Durations range from 1 to 1,440
minutes per room; recurrence is 1–3,650 days, or zero in the editor for one-off.
Tasks without an active room remain configurable but cannot be declared.

Adding a catalog task immediately saves its suggested room configuration and
opens the task editor. Save applies subsequent adjustments; closing the editor
keeps the added copy and discards only unsaved edits. Failed imports can be
retried, and lost responses recover the existing copy without duplicating it.

Declarations from a room preselect it. Other task entries start with no selected
rooms and provide **Select all**. Duration and points are computed from the
selected room settings, then recalculated by the database; clients cannot submit
trusted totals. Each new completion stores its per-room settings and points.
Authors can correct their provisional completions. Existing validation, rejection,
cancellation, duplicate confirmation and 72-hour auto-validation rules remain.

The connected home does not duplicate the household task list; it remains in the
**Tasks** menu. Click a room card to expand it and see its tasks. Task action
buttons are labeled “Do it now” when the task is due or overdue in at least one
configured room and “To plan” otherwise, with percentages and localized
accessible labels, plus declaration/initialization actions. The entire task card
is a single button, and room task cards and Tasks page cards share the same
structure and alignment. Need grows from 0%
after a completion to 100% at the next due date and stays there while overdue.
One-off tasks are needed until completed. Multi-room tasks use their most urgent
room; the Tasks page and expanded room lists sort by descending need, then
earliest due date. Home rooms are sorted by cleanliness and then by task need.
Room-card action buttons show the room cleanliness percentage with a labelled
due date; the Tasks page shows the average cleanliness of configured rooms for a
multi-room task. Execution need determines the necessity label and is also used
for sorting and priority. The home coverage counter is removed.

### Household managers and iteration prototype

Household creators and connected adults designated as additional household
managers can manage household tasks, rooms, icons and declarations. Managers
can designate or revoke other connected adult managers; the legacy household
administrator role is removed. The singleton site administrator is designated
per environment (see CONTRIBUTING.md) and alone can manage the shared
catalog and access the Design System. Existing task-configuration and
validation delegations remain separate. Authors can delete their own
completions, while household managers can delete any household completion
after confirmation. Deletion recalculates points, ranking, trophies, cleanliness
and duplicate checks.

The ranking includes Day, Week, Month and rolling **12 months** filters in the
household timezone. The chart legend pairs each curve color with its member;
hover, tap/click and keyboard focus show a tooltip with the member, period and
value. The chart fits smartphone width without horizontal scrolling. The Trophies
menu uses the same member filters as History, and History sorts by execution
date/time descending. The single FR/EN prototype for the cumulative
chart and room/task icon selectors is at
`/maquettes/household-iteration/`; the approved prototype is integrated locally and retained as an archive. The
incremental migrations are `20261219160000_household_admin_completion.sql`, `20261220190000_household_managers.sql` and `20261226105500_household_manager_task_save.sql`. The latter closes the legacy task-save authorization path without granting any new rights to ordinary adults.

### Multiple households per account — 0.16.0

An account can manage its own household and take part in other households at the
same time. Memberships no longer enforce one row per user; creating a household
is refused only to an account that already owns one (`already_owner`), while
joining by invitation never blocks on an existing membership. Joining or
creating selects the new household as the account's active household, stored
server-side in `private.user_settings` and resolved by
`private.active_membership()` in every household-scoped function — signatures
stay unchanged so existing clients and tests keep working.

Each snapshot carries a `households` list (id, name, role, current member). The
topbar household name becomes a switcher (FR/EN): it lists the account's
households, opens the join dialog, and offers **Create a household** while the
account owns none. An invitation link opened by an onboarded account asks for
explicit acceptance in the join dialog. Data, rights and history remain fully
isolated per household; `public.household_switch(uuid)` re-selects the active
household after a membership check. The idempotent migration
`supabase/migrations/20261213120000_multi_household_membership.sql` upgrades
hosted databases by rewriting the installed function bodies in place.

### Pending declaration validation — 0.15.0

Owners and members allowed to validate find provisional declarations made by
other members in **History** (FR/EN) with **Validate**, **Reject** and
**Correct** actions; without action, declarations are validated automatically
after 72 hours. A rejected completion keeps its **Rejected** status in history:
its points stop counting toward the ranking and the household state, it never
auto-validates, and it does not block declaring the same task again. Correcting
opens the
completion editor with a per-room **Time spent** input for the validator; the
server accepts the overrides under the `roomMinutes` payload key, keeps the
original author, records the corrector in `correctedById` and keeps the
declaration provisional until explicit validation. The same actions are
available on provisional history entries.

The dedicated Settings section introduced in 0.15.0 was removed in 0.17.0:
History is the single validation surface, as requested by the owner.

### Refusal notification and optional reason — 0.18.0

When a declaration is rejected, its author sees an in-app warning banner (FR/EN)
listing each unseen refusal: the task, who rejected it and the optional reason.
**I understand** acknowledges the notice server-side (`reject-seen` action sets
`rejectedSeenAt`) and hides the banner. Rejecting opens a dialog where the
validator may add a **free, optional** reason (280 characters max); the server
only validates it when present and stores it in `rejectedReason` alongside
`rejectedAt` and `rejectedById`. Refused history entries display the reason when
one was provided.

`supabase/migrations/20261213140000_refusal_reason_notification.sql` upgrades
hosted databases by rewriting the installed `action_v1` body in place.

`supabase/migrations/20261212220000_declaration_comfort.sql` upgrades hosted
databases for the declaration-comfort iteration: automatic baseline at task
creation or first room assignment (with backfill), fractional and yearly
frequencies, 0–5 cleanliness impact and ad-hoc task declarations. Apply it to
hosted production only after release approval.

The idempotent `supabase/task-rooms.sql` snapshot upgrades existing household JSON,
splitting old durations into whole minutes with stable remainders and a one-minute
minimum per room. It preserves all completions and marks migrated settings for
review. The matching incremental migration is supplied for a separately approved
production release. **Do not apply it to hosted production before release approval.**
Local startup/reset loads this snapshot after the other SQL files. Startup also
reapplies this idempotent upgrade to existing Docker volumes before seeding, so
updating the branch does not require deleting local data.

### Site administration

`public.task_catalog` lists published templates for signed-in users. Only the
singleton site administrator can create, edit, publish, archive templates or
select defaults for new households. Each environment designates its own
administrator row (see CONTRIBUTING.md); household managers never receive this privilege. The
administrator edits French and English names and presets per room type; both
names are required for publication. Template changes never update imported
tasks or their copied room suggestions.

There is no client API to grant this role; user-editable Auth metadata is ignored.
For local testing only, `npm run preprod:seed` grants the singleton role to an
existing Arnaud account without modifying it, or creates the local fixture when
that email is absent. Sign in with the fixture password listed in the local
preproduction section to access **Settings → Administration** when the fixture
was created. The production administrator is assigned by the release migration
only after release approval.

Administrators also manage **Suggested room types**: add/edit French and English
names (unique per locale, up to 80 characters), an icon (up to 16 characters), and
hide/restore entries. Shared stable type IDs connect room choices and task-template
presets. Household rooms retain their saved names and icons. Hidden types disappear
from new room choices; an existing room can retain and edit its hidden type.
Existing template presets for hidden types remain editable, while new templates
cannot add hidden types. The four initial rooms remain available to household
creation, and the custom-room fallback cannot be hidden.

`supabase/room-type-catalog.sql` and its matching incremental migration add the
private, administrator-managed source of room definitions. Local startup applies
it after `task-rooms.sql`, including upgrades of existing volumes. Both snapshots
are idempotent; no hosted schema update is authorized before release approval.


## Task name translations

Names missing in the current language are hidden from task suggestions, room actions, catalog entries and declaration choices. Renaming invalidates the other translations; editing numeric settings preserves them. Historical entries remain visible with a pending-translation label if necessary.

The daily translation workflow is configured only for the `production` GitHub environment at **05:20 UTC**, using reviewed worker code from `main`. It is disabled by default. Local development may run `npm run translate:tasks`, but `.env.local` keeps `TRANSLATION_ENABLED=false`; no provider call is sent.

Google NMT includes a monthly credit for the first 500,000 characters, then charges for usage; billing setup is required. See [pricing](https://cloud.google.com/products/translate/pricing) and [setup](https://docs.cloud.google.com/translate/docs/setup). Before enabling the hosted worker, configure restricted Google credentials and provider-side quotas, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `GOOGLE_TRANSLATE_API_KEY` in the protected production GitHub environment, then set `TRANSLATION_ENABLED=true`.

The worker reserves at most 200,000 characters per UTC month before calls, counts failed/abandoned attempts conservatively, handles at most 100 names per run, and rejects obsolete results after a rename. Other applications' Google usage is outside this limit. No Google billing or API credentials have been configured.

## Remaining V1 work

Delegated permission management and child access activation; email reminders and weekly summaries; dynamic dirt/sparkle states and detailed trophy presentation; production OAuth setup and hosted acceptance testing.

The approved house-shaped mascot replaces illustration themes. It reflects household cleanliness; contribution points remain independent.

## Repository language

Use English for source code, comments, tests and developer documentation. Application copy remains French-English. Product specifications and historical mockups may retain their original language.

## Signup and household invitations

After email confirmation and sign-in, choose **Create my household** or **Join a household**. A V1 account belongs to one household. Joining adds an adult without configuration or validation privileges; child profile activation is a separate flow.

Owners open **Settings → Invite to my household** to send localized email invitations, inspect the recipient list and revoke invitations. Links expire after seven days, are single-use and require a matching confirmed account. Shared codes are retired: the migration revokes legacy codes and the API no longer issues or accepts them. Existing email invitation history is retained. Secrets never appear in household snapshots or invitation lists. Joining requires an explicit submission; invitation signup/sign-in can combine it with account creation/sign-in. PostgreSQL enforces ten join attempts per account per fifteen minutes and twenty invitations per household per hour.

A valid invitation link prefills signup and sign-in with its recipient. For **new server-issued invitations**, creating a new account with that same address confirms it immediately. Invited email signup/sign-in asks for the member’s first name and explicitly combines authentication with joining in one submit action; changing the address uses ordinary email confirmation. The browser cannot create or obtain invitation secrets through the authenticated RPC: only the mail handler can call the service-role-only `household_invitation_issue` after authenticating an owner. The anonymous `household_invitation_recipient` RPC requires the 128-bit secret and returns only the recipient email and confirmation eligibility. It exposes no household data. The fragment is removed from the address bar and retained as the pending invitation; email addresses are not embedded in the link.

`/api/invitation-signup` rechecks a valid, live, recipient-bound invitation through a server-only claim, then uses Supabase Admin `createUser` with `email_confirm: true`. It never updates, confirms or resets an existing account; duplicates must sign in through the normal flow. Administrative attempts are limited to five per invitation, including failed/uncertain attempts. The endpoint never joins a household; the frontend submits the existing recipient-checked join RPC after successful email authentication and the explicit combined action. Expiration/revocation still applies at acceptance. Legacy email links remain valid for ordinary confirmed-account joining but do not qualify as proof for automatic signup confirmation, since older owner RPCs could reveal their tokens. Their signup still requires normal confirmation.

The server requires the existing **server-only** `SUPABASE_SECRET_KEY` for invitation delivery and invited signup, alongside the publishable key and Supabase URL. It must never have a `VITE_` prefix. Missing configuration fails closed. Local preproduction refuses remote Supabase targets and captures mail locally. No hosted migration or configuration is applied during local acceptance.

Apply `supabase/migrations/20261124191437_email_only_invitations.sql` together with this release after production approval. The local snapshot in `supabase/invitations.sql` supports fresh CI stacks; existing local stacks apply the incremental migration without reset. Security advisors report no local issues. Vercel metrics `invitations.sent`, `invitations.duration_ms`, `invitation_signup.attempts` and `invitation_signup.duration_ms` record bounded outcomes/latency, with no email, token, password or user ID. No metrics service or paid plan is activated by this change.

The house mascot and room meters now share their sources with `/design-system/`. Previous illustrated-theme designs are archives under `maquettes/settings-invitations/`.

Validation: `npm run check`, `npm run preprod:check`, `npm run test:e2e`, local SQL advisors and `npm audit --audit-level=low`. Invitation tests cover actual captured mail, prefilled signup, direct confirmation, edited-address confirmation, explicit joining, duplicate-account protection and local permissions in FR/EN desktop/mobile.

The same email handler runs as `/api/invitations` in Vite development and as a Vercel Function in production. It verifies the bearer token with Supabase Auth, then issues the invitation with a service-only worker using the verified owner's ID. Listing and revocation still use the signed-in user's authority. Local preproduction captures invitation emails through Mailpit's HTTP send API at port 55324. It cannot send external mail. The response confirms provider acceptance, not delivery to an inbox. Failed sends revoke the invitation; the owner can retry explicitly.

Production email sending requires server-only `RESEND_API_KEY`, `INVITATION_FROM` (an address on a verified sending domain), and `APP_ORIGIN=https://tidykinly.vercel.app`, plus the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never prefix email secrets with `VITE_`. Configure SPF/DKIM/DMARC and disable link tracking for transactional mail before enabling external sending. Without configuration, the UI explains that invitation sending is unavailable; shared codes are no longer available.

The incremental migration is in `supabase/migrations/20261122081022_household_invitations.sql`. Apply it to an existing database before enabling this UI; fresh local stacks load the invitations snapshot automatically. Existing local data is preserved when applying the incremental SQL. The invitation migration was applied to the hosted Tidykinly project on November 22, 2026. Production email delivery still requires configuration.

## Public access, legal content and the next landing page

The neutral public access screen is a privacy correction. The acquisition-page brief was approved on November 22, 2026. Three separate static proposals are available at `/maquettes/public-home/index.html`, in French and English with desktop/mobile PNGs. They reuse the existing concept illustration without exposing any household data. The owner selected and approved **Maison ensemble** on November 22, 2026. The responsive French-English application landing page now implements it, with working signup and invitation entry points. Historical mockups remain archived.

Public hash routes `#legal`, `#privacy`, `#cookies` and `#terms` are available before and after sign-in and through direct links/reloads. They share a bilingual footer. The privacy notice is linked in the auth form and invitation emails. System fonts avoid contacting Google Fonts.

`src/legal-config.ts` contains public publisher identity and policy fields to be completed with verified information. The current pages explicitly identify themselves as working drafts: publisher details supplied by the owner are now populated (Arnaud DUHAMEL EI, trading name Dudu Corp, address, email, publication director, SIREN/RNE, no share capital and the supplied VAT statement). The supplied business contact phone `+33 6 03 95 08 42` is populated with a `tel:` link. The host phone, legal bases, retention/erasure procedures, transfer safeguards, content credits and service commitments remain to be confirmed. Do not publish these drafts as finalized legal notices. A footer and draft notices alone do not establish legal compliance or implement data-subject request handling.

Primary references: [Service Public website disclosures](https://entreprendre.service-public.gouv.fr/vosdroits/F37351), [CNIL transparency](https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence), [CNIL cookies](https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi), and [Vercel identity](https://vercel.com/legal/privacy-notice).

## Acquisition mockup review

Open [the comparison gallery](http://127.0.0.1:5173/maquettes/public-home/index.html) with the local server running. The account buttons show a preview notice and do not create accounts or invitations. Each proposal supports the language switch and responsive desktop/mobile layouts. Source, screenshots and review notes live in `maquettes/public-home/`. Regenerate screenshots with `node scripts/render-public-mockups.mjs`; it checks both languages for horizontal overflow and JavaScript errors.

## House mascot and retired illustration generation — 0.13.0

The owner approved the house-shaped mascot on December 6, 2026. Dashboard,
public welcome and the living `/design-system/` reference share the renderer in
`src/ui/mascot.ts`, semantic meters/room cards in `src/ui/cleanliness.ts`, and
`src/ui/tokens.css`. Known scores use the existing unrounded thresholds; unknown
data is neutral, never zero. Coverage counts assessed active rooms only. The
public character has no household score. Animation supports pause and system
reduced-motion preferences; pause is in-memory and survives app navigation.

Themes, preview/application controls, provider code and generation configuration
are retired. `/api/house-images` is a permanent HTTP 410 tombstone for older
clients, with no credential lookup, provider or storage calls. New local stacks
no longer create image jobs, budgets or buckets. The idempotent retirement SQL
removes executable image RPCs and rejects legacy theme mutations. Public snapshots
omit legacy theme/image keys. The owner subsequently authorized cleanup: `mascot-cleanup.sql` drops the
retired job/budget tables and strips image/theme keys from household JSON. Local
image storage was empty and its bucket was removed through the Storage API.
Accounts, memberships, useful task data and contributions are preserved. Hosted
cleanup remains pending the release workflow.
Google task-name translation and Google/X authentication remain independent.

`supabase/retire-house-illustrations.sql` runs last during local startup. The
matching migration is `20261206205318_retire_house_illustrations.sql`. Apply it
and remove obsolete hosted image environment variables only after explicit
approval of this release, through the normal production workflow. No hosted
service is changed by local acceptance. Historical SQL/migrations and artwork
remain archives for compatibility and audit, not active generation features.

The Design System uses fictional examples, no account API calls and no database
writes. Its buttons demonstrate component behavior locally. It covers shared
brand tokens, fields, buttons/focus/disabled feedback, mascot moods, room meters,
unknown/partial coverage and motion. The prior interactive proposals remain
archived under `maquettes/mascot-system/` (`mascot=leaf` retains the first design).

## Production release 0.7.0

The owner authorized production publication on November 22, 2026. Both `household_invitations` and `custom_house_images` migrations have been applied to the hosted Tidykinly Supabase project and their private access controls verified. Test household seeding remains local only. Vercel production is configured with `HOUSE_IMAGE_ENABLED=false`, `HOUSE_IMAGE_MONTHLY_BUDGET_USD=5` and the production application origin. Google and external invitation email remain unavailable until their respective server credentials are configured. Historical behavior at 0.7.0: shareable household codes were available. Version 0.10.0 retires them in favor of email invitations. Existing Vercel deployment protection is preserved.

## Transactional email templates

The approved cream/forest-green layout is shared by all templates in
`server/email-templates.mjs`. Invitations send both HTML and plain text through
Resend in production and through the local capture service in preproduction.
Dynamic household names and details are escaped. Email links use the configured
application origin; the future `tidykinly.com` domain is not enabled yet.

`npm run email:export` regenerates Supabase confirmation, password recovery and
email-change HTML in `supabase/templates/`. These files preserve the official
`{{ .ConfirmationURL }}` token and choose English when `.Data.language` is `en`,
otherwise French. Signup records this language preference as display metadata;
it is never used for authorization. Exporting files does **not** install them
into hosted Supabase. Recovery and email-change user journeys must be verified
before enabling their respective templates. Reminder, weekly summary and
administrative alert renderers are available; their hosted dispatch jobs are not enabled.
The 0.23.0 recap renderer additionally covers daily, weekly, monthly and yearly
messages in `server/recap-email-templates.mjs`; only the explicit local Mailpit
command is enabled during this iteration. Reminder/summary/recap rendering requires
a preferences URL. Dispatch must also check current membership, manager-only
redaction and email preferences server-side.

Production setup:

1. Verify `tidykinly.duhamel.biz` in Resend (verified on 22 November 2026).
   Leave click/open tracking disabled so Auth and invitation links are preserved.
2. In Vercel **Production**, set server-only `RESEND_API_KEY` to a sending-only
   key scoped to this domain. `INVITATION_FROM` is configured as
   `Tidykinly <noreply@tidykinly.duhamel.biz>`; keep `APP_ORIGIN` set to the
   current production site. Never place these credentials in frontend variables.
3. In Supabase Authentication → Email → SMTP Settings, configure host
   `smtp.resend.com`, port `465`, username `resend`, password set to a dedicated
   sending-only Resend key, sender name `Tidykinly`, and sender email
   `noreply@tidykinly.duhamel.biz`. Preserve existing Auth controls. Install the
   generated confirmation HTML; use a bilingual subject such as
   `Tidykinly — Confirmez votre adresse / Confirm your email`.
4. Deploy the tested changes through `develop` then `main`. Environment changes
   apply to new deployments. Verify actual delivery only with explicitly
   designated test recipients. No test message is sent automatically.

The Supabase SMTP connection is separate from Vercel's API credentials. Local
Supabase must retain its local mailbox and must never use production SMTP.
For later domain migration, verify the new sending domain first, then update
sender settings, application origin and Supabase URL allowlists together.

Official references: [Supabase templates](https://supabase.com/docs/guides/auth/auth-email-templates)
and [Resend SMTP with Supabase](https://resend.com/docs/send-with-supabase-smtp).
The Vercel CLI is currently absent; `npm i -g vercel` is recommended for future
environment, deployment and log operations.

The email header reproduces the site's lowercase wordmark and ochre chevron
using inline text styles. It requires no remote image or screenshot asset.
Browser icons use the same chevron and a forest-green lowercase initial.
`public/favicon.svg` is the vector icon; ICO, PNG and Apple touch variants
provide browser fallbacks. Regenerate raster variants with
`python3 scripts/generate-icons.py` (requires Pillow).

As of November 22, 2026, the sending domain is verified and the production
`RESEND_API_KEY` is present as a Sensitive Vercel variable; its value was not read.
Hosted SMTP/template installation and the email code release remain pending.

## Account forms

Public account creation and sign-in use independent dialogs. Signup requires
matching password confirmation before contacting Supabase, uses `new-password`
autocomplete and sends the current language as presentation metadata. Sign-in
uses `current-password` and never submits a signup request. Invitations preserve
their token while the user explicitly chooses either flow. Google and X
buttons include locally hosted brand assets; provider availability still depends
on the existing Supabase configuration. No OAuth provider was enabled by this UI
change. Run `npx playwright test tests/e2e/auth-forms.spec.ts tests/e2e/invitations.spec.ts`
to verify both forms and the local invitation flow.

## Visual identity and consistency

Read [the visual identity and change impact map](docs/design-system.md) before
changing product presentation. Global visual decisions apply to all affected
components and states, both locales, responsive layouts and email equivalents.
Buttons are shadow-free, with visible green keyboard focus. Persistent guidance
lives in `AGENTS.md` and `.cursor/rules/visual-consistency.mdc`.

Password-manager compatibility: email fields remain `type="email"` but use
`autocomplete="username"`, with stable `auth-email` / `auth-password` IDs.
Same-flow, same-language UI refreshes keep the existing form nodes; failed Auth
requests report errors inline instead of destroying input fields. Passwords are
never copied to browser storage, HTML attributes or logs. Closing the dialog or
changing account flow/locale clears the fields. Browser tests cover DOM identity,
retained values, failed submissions and retries. Chrome's native save/generation
popup still requires manual verification with the user's browser profile.
See [Chrome form guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/autofill-sign-in-form).

Interface copy is intentionally concise: landing slogans/captions and repeated
helper text have been removed, while field labels, actionable errors, consent,
quotas and legal notices remain. Historical custom-home generation options were
collapsed behind an explicit disclosure. Account privacy links keep the original
form open and use only a screen-reader description for the new browsing context.

The account-dialog refresh guard now keeps the form continuously attached to the
DOM. Reusing a node after removing it is insufficient for generated-password
tracking: password-manager regression tests observe removal mutations, in addition
to checking values and element identity. They failed with the detach/reinsert
implementation and now require zero removals during same-flow refreshes/retries.

The production confirmation template is declared in
`infrastructure/production/supabase/config.toml`. Run `npm run email:export`
before reviewing `npm run prod:auth:diff` and applying `npm run prod:auth:push`.
The exporter keeps the production confirmation HTML synchronized with the shared
layout. Only confirmation is declared for hosted installation in this iteration.

Account password fields share an accessible Show/Hide control in French and
English, represented by a discreet eye icon with localized accessible labels. Each input starts masked; visibility changes in place without removing
the node or changing its autocomplete semantics. Browser tests cover keyboard
use, autofill-style DOM values, retention and absence of submission.

`npm run email:export` generates localized Auth subjects alongside their bodies.
Local confirmation, recovery and email-change templates use the same language
branch; the hosted configuration currently declares confirmation only. Subject
copy comes from `server/email-templates.mjs`. Run the local email localization
browser suite against Mailpit to check actual delivered subjects and HTML.
Do not run `prod:auth:push` until the owner explicitly approves this release.

## Google sign-in (local acceptance)

The existing Google button in both account dialogs uses Supabase OAuth with only
`openid email profile` and an explicit account chooser. First use may create an
account. Returning users load their existing household; new accounts choose to
create or join one. Invitations stay pending and always require explicit acceptance.
OAuth cancellation reopens the original account flow with a localized retry message;
provider descriptions are removed from the URL and never displayed. Startup/request
failures preserve the existing password form. OAuth does not send invitation emails.

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), select
   the Tidykinly project, configure branding, an External audience in Testing mode
   and designated adult test users. Request only OpenID, email and profile scopes.
2. Create a **Web application** client named **Tidykinly Preprod**. Set JavaScript
   origin `http://127.0.0.1:5173` and redirect URI
   `http://127.0.0.1:55321/auth/v1/callback`. The redirect is the local Supabase
   endpoint, not the frontend. Do not use the default Supabase port 54321.
3. Put `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET` in the ignored root `.env`,
   readable by the owner only (`chmod 600 .env`). The Supabase CLI loads this file;
   `.env.local` is for Vite. Never prefix the secret with `VITE_`, commit it, or
   paste it into chat. Keep a downloaded client JSON outside the repository.
4. For local Google acceptance only, change `enabled = false` to `true` under
   `[auth.external.google]` in `supabase/config.toml`. Keep nonce verification on
   and email mandatory. Restart with `npm run preprod:stop` followed by
   `npm run preprod:start`; these preserve local database volumes. Do not commit
   the enabled setting. Without credentials the checked-in stack remains usable.
5. Start `npm run dev`, then test signup/login, cancellation/retry, an existing
   account and a pending invitation in both languages. Verify no household is
   joined automatically and a Google identity cannot see another household.

Automated checks: `npx playwright test tests/e2e/oauth.spec.ts tests/e2e/auth-forms.spec.ts tests/e2e/invitations.spec.ts`.
These validate application behavior with simulated OAuth failures/navigation;
real Google consent and identity linking require the designated test account.
The isolated test server on port 4173 is not a registered Google acceptance origin.

Production release approval was given on November 24, 2026 after successful local
Google acceptance. The hosted provider is declared separately in
`infrastructure/production/supabase/config.toml`. Install the dedicated Production
Web client credentials in the ignored `infrastructure/production/.env` (0600);
review `npm run prod:auth:diff` before `npm run prod:auth:push`. Its callback is
`https://xcyaojjayzyomqnpreel.supabase.co/auth/v1/callback` and its application
origin `https://tidykinly.vercel.app`. Never install local client credentials on
the hosted project or widen production redirects to localhost.
Reference: [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## X sign-in (OAuth 2.0, local acceptance)

The X button in signup and sign-in uses Supabase's `x` provider (OAuth 2.0 with
PKCE). It no longer selects the legacy OAuth 1.0a `twitter` provider. Account-flow
recovery, invitation retention and retry behavior are shared with Google. A new
identity may create an account, but never joins a household without acceptance.
A confirmed email is mandatory; keep `email_optional = false` and enable
**Request email from users** in the X application settings.

Use a dedicated Preprod **Web App / Automated App or Bot** confidential client in
[the X developer console](https://console.x.com). Register callback
`http://127.0.0.1:55321/auth/v1/callback` and website `http://127.0.0.1:5173`.
Set the terms/privacy URLs to the appropriate public Tidykinly legal pages. Keep
existing projects' callbacks intact. Obtain the **OAuth 2.0 Client ID and Client
Secret**, not the API Key/Secret or a bearer token.

Install `SUPABASE_AUTH_EXTERNAL_X_CLIENT_ID` and
`SUPABASE_AUTH_EXTERNAL_X_SECRET` in the ignored root `.env` (0600), used by the
Supabase CLI. Never put them in `VITE_` variables. Enable `[auth.external.x]`
locally only for acceptance; restart with `npm run preprod:stop` and
`npm run preprod:start` to preserve volumes. The versioned provider stays off
without credentials. Do not overwrite the Google credentials or enabled setting.

The Supabase X provider currently requests `users.email`, `users.read`,
`tweet.read` and `offline.access` by default. The frontend adds no extra scopes.
Tidykinly does not call X APIs to read/write posts or refresh X tokens; Supabase
retrieves account information through `GET /2/users/me` during authentication.
FR/EN privacy copy explains the permissions and actual account-only use. See
[Supabase's provider implementation](https://github.com/supabase/auth/blob/master/internal/api/provider/x.go)
and [X permissions](https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code).

X API reads may consume paid credits. Its public pricing lists USD 0.010 per user
resource; verify the account's actual endpoint pricing and configure a provider
spending limit before any real acceptance run. No credits, subscriptions or
payment settings are purchased/changed by this feature. Mocked browser tests
never contact X. The owner approved a USD 0.10 local acceptance budget on November 24, 2026.
Run only one manual sign-in initially and verify the provider-side spending limit;
Tidykinly cannot enforce an X budget inside Supabase-managed Auth callbacks. See [X pricing](https://docs.x.com/x-api/getting-started/pricing).

Test signup/sign-in, refusal/retry, required email, existing/new account and
explicit invitation acceptance at `http://127.0.0.1:5173`. The automated browser
suite covers FR/EN desktop/mobile navigation and shared recovery. The owner confirmed successful local X sign-in and approved the production release
on November 24, 2026. Production configuration is declared separately in
`infrastructure/production/supabase/config.toml`; its ignored `.env` must contain
Production X credentials alongside the existing Google credentials. Configure
callback `https://xcyaojjayzyomqnpreel.supabase.co/auth/v1/callback` and website
`https://tidykinly.vercel.app` in the production X app. A separate production app
is preferable; reusing a client requires the owner's choice and both callbacks.
Before hosted activation, confirm the production budget and provider spending
limit separately from the USD 0.10 local test budget. Review `prod:auth:diff`,
promote through develop → main after Quality, apply only the declared X changes,
and verify the deployed commit, domain and hosted authorization redirect.
New releases still require their own explicit production approval.

## Deferred Apple sign-in

Apple sign-in is deferred by the owner because the required Apple Developer
Program membership is not currently available. Both signup and sign-in, including
invitation entry, offer Google and X alongside email/password in French and
English. The shared renderer has no Apple button or Apple OAuth action. Existing
brand archives and the disabled local Apple configuration are retained; no hosted
Auth settings or email templates are changed by removing the button.

Pending invitations bypass the generic create-or-join onboarding screen. Already signed-in accounts, OAuth returns, ordinary email-confirmation returns and join retries get only a concise first-name/acceptance form; the link is not shown or requested again. Dismissing the locally pending invitation restores ordinary onboarding without revoking the sender’s record.


## Household task addition

Settings exposes one **Add a task** menu with published catalog models and
**Create a custom task**. The former standalone shared catalog section is removed.
An import still saves an independent copy before opening its editor; already
imported models are disabled. Custom creation stays private. Non-configuring
members can read household tasks; site administrators retain model management.
The menu supports keyboard navigation, dismissal, localized empty/retry states
and scrolling within narrow viewports. Periodic refresh waits while it is open.

## Mascot design archives

The December 6 approved house proposal is archived at
`/maquettes/mascot-system/?mascot=house`; the unselected leaf character is available
with `?mascot=leaf`. The current reference is `/design-system/`, using the actual
application components rather than duplicated prototype markup. Project-local
System Design and UI Designer skills are linked from the mandatory UX/UI skill.

## Local acceptance for 0.13.0

Validation: `npm run preprod:check`, `npm run check`, 124 browser tests across
FR/EN desktop/mobile, SQL security advisors (no issues), and `npm audit
--audit-level=low` (no vulnerabilities). Live browser coverage reads the real
local snapshot, initializes a room without points, checks neutral/dirty/clean
states and failure/retry, and verifies retired HTTP/RPC entry points. Stored
private records are preserved in migration tests. Updates include the available
npm dependencies and the pinned setup-node 7.2.0 action; the daily alert remains.

The shared email heading/export adopts sans-serif typography. Hosted Auth
templates, obsolete hosted environment variables and the production database
remain pending the release's explicit production approval. Local Google/X
provider preferences are preserved independently of this release.

## Fast local iteration — December 6, 2026

Local acceptance now precedes GitHub push/full CI. Run only the checks relevant
to the iteration, keep the server available, and give the owner the URL promptly.
After local acceptance and an explicit preproduction request, push the branch and update the develop PR; Quality runs the release-wide checks. The
previous mascot baseline passed Quality (128 browser tests) on commit 047772f;
subsequent local feedback changes have deliberately not been pushed yet.

Dashboard tasks precede rooms, with explicit To do/Done badges. Rooms use two
columns when space allows and one on narrow screens. The server permits up to
20 active rooms and retains row locking for concurrent additions. New stacks
use the updated snapshot; the matching incremental migration upgrades existing
room functions and cleans retired illustration data without resetting accounts.
Historical artwork now lives under `maquettes/archives/illustrations/`, outside
the public build. Historical migrations remain chronological upgrade records.

The approved account/admin prototype is archived at
`/maquettes/account-administration/`; the real implementation is integrated. Each environment designates its own
site administrator (see CONTRIBUTING.md); `camille@tidykinly.invalid` is also a
local fixture administrator. The CI/CD notification address is configured
separately and kept out of the public repository.

The Design System is administrator-only. Public/user footers have no link; the
administration area exposes it. `/api/design-system` verifies the authenticated
user and the private site-administrator role before rendering any reference HTML,
using the publishable key plus the user token, never a service-role bypass.
Responses are private/no-store and failures deny access. Metrics
`design_system.access` and `design_system.duration_ms` use bounded outcomes only.

## Account and administrator mode — 0.13.0

My account now uses the verified Auth identity and household membership. The
`account_profile` RPC edits the caller's first name only and lets only the
household owner rename the household, preserving contributions and other
members. `supabase/account-profile.sql` is idempotent and has a matching hosted
migration. Email changes use Supabase's confirmation flow; password changes
send the existing secure recovery link. Provider identities are read-only.

The explicit administrator switch reveals site template/room-type management
and the private reference link; it never grants permissions. Household settings
remain available in user mode. Regression coverage includes retries without
losing input, persistence, ordinary-member restrictions and FR/EN mobile/desktop.
The owner authorized preproduction followed immediately by production on
December 6, 2026; new future iterations still follow local acceptance first.
