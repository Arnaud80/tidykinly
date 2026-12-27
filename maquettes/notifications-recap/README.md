# Notifications and recap prototype — owner review proposal

**Status:** the owner approved this direction on December 27, 2026 and authorized local implementation on `vibe/notifications-recap-0-23-0` (approved version 0.23.0; CI-compatibility patch 0.23.1; no-exclusion deduplication refactor 0.23.2; Sonar closure patch 0.23.3; language-default fix 0.23.4; dialog-focus fix 0.23.5). After local acceptance, the owner explicitly requested preproduction: push and a PR into `develop` are authorized for `Quality`. Production delivery for this lot is authorized after a green `develop` Quality run, including hosted migrations and Vercel verification; hosted scheduling, webhooks, and external email remain excluded.

The prototype uses fictional, in-memory data only. It does not call Auth, Supabase, Resend, or any other hosted service. All links and preference changes are local demonstrations.

## Open the prototype

Start the normal Vite development server, then open:

- Application: `/maquettes/notifications-recap/?view=app&lang=fr`
- Preferences: `/maquettes/notifications-recap/?view=preferences&lang=fr`
- Weekly email: `/maquettes/notifications-recap/?view=email&period=weekly&lang=fr`
- Monthly email: `/maquettes/notifications-recap/?view=email&period=monthly&lang=fr`
- Yearly email: `/maquettes/notifications-recap/?view=email&period=yearly&lang=fr`

Use `lang=en` for English, `format=text` for the plain-text email, and `panel=closed` for the closed notification panel. The view controls also work without query parameters. Test at 1280 px and 390 px; a 320 px narrow-screen smoke check is included in the review.

## Views in this single proposal

1. **Connected application:** a top-bar bell with an unread counter, a notification panel, daily logging reminder, previous-week ranking, read/unread filters, an empty state, and one clear action per notification.
2. **My account → Notifications:** independent in-app and email preferences, confirmed default sending times, the household timezone, and a save confirmation. The switches are demonstrations and are not persisted in the prototype.
3. **Recap emails:** one shared branded layout with weekly, monthly, and yearly content, plus HTML and plain-text renderings. The email modules contain period and snapshot information, task/duration/point totals, personal contribution and rank, provisional points, household ranking, total trophies, cleanliness and progression, participation, highlights, upcoming tasks, a manager-only section for children without accounts, a private CTA, preferences, and privacy links.

The existing refusal-declaration banner is intentionally outside this first proposal. Its acknowledgment behavior must not be changed implicitly when the new notification centre is implemented.

## Confirmed product rules and remaining edge decisions

### Daily logging reminder

- **Confirmed channels:** in-app and email, both enabled by default and independently configurable per account and household. No web-push channel is included.
- **Confirmed time and condition:** 18:00 in the household's IANA timezone, once per calendar day, when that account created no declaration in that household that day (`createdAt` and `authorId`). A declaration crediting another member counts; configuration edits do not. This is deliberately different from `performedAt`/`performerId`, which can be backdated.
- Exactly one durable notification/delivery per account/household/day/channel and a cross-device read state are required.
- The treatment of rejected, cancelled, corrected, and deleted declarations remains an explicit edge decision. Creation events will be journaled so a later deletion cannot erase the fact that a declaration was entered; the owner still needs to confirm whether every status counts.
- Profiles without a linked account receive nothing directly. Accounts with a confirmed address, including minor accounts, follow their own preferences as confirmed by the owner.

### Previous-week ranking

- **Confirmed channels:** in-app notification plus the single combined weekly recap email on Monday at 09:00 in the household timezone, covering the previous Monday–Sunday calendar week. There is no second ranking email.
- Validated plus provisional active points are included, consistently with the current app, and provisional points are labelled separately.
- Tie handling, zero-activity households, and scheduler catch-up after downtime remain open edge decisions.
- Each generated notification and delivery retains its own dated snapshot. Later corrections must not silently rewrite a message that was already delivered.

### Weekly, monthly, and yearly recap emails

- **Confirmed schedule:** weekly on Monday at 09:00 for the completed week; monthly on the first day of the month at 09:00 for the completed calendar month; yearly on January 1 at 09:00 for the completed calendar year, all in the household timezone. This replaces the former Sunday 17:00 weekly default in the active PRD.
- **Confirmed recipients:** accounts with a confirmed email address, with independent daily/weekly/monthly/yearly preferences checked server-side immediately before sending. No direct email is sent to an unlinked child profile.
- **Confirmed manager section:** recaps sent to household managers include a detailed section for each child without an account: tasks, duration, points, provisional points, and total trophies.
- Email language must be stored server-side per account. The current interface language in `localStorage` is not sufficient for a worker.
- Every message needs FR/EN HTML and plain-text versions, a dated snapshot, private deep links that recheck membership after sign-in, preferences/privacy links, provider idempotency, bounded retries, and bounce/complaint handling. No commercial content or open/click tracking is included.
- Household managers retain the existing PRD ability to change default reminder and recap schedules; the confirmed times above are the new defaults.

## Technical findings that affect implementation

- Household tasks, rooms, members, completions, initial dates, and timezone are embedded in `private.households.state` JSONB. There is no normalized/indexed completion table. `src/domain.ts` already provides `periodKey()`, `ranking()`, `pointsEvolution()`, `trophies()`, and cleanliness calculations, but a server worker must not create a divergent second implementation.
- `createdAt`/`authorId` represents data entry; `performedAt`/`performerId` represents the work performed. Both are available in the embedded completion records.
- Seventy-two-hour auto-validation is applied lazily during snapshot/action SQL, not by a scheduler. A worker reading raw JSONB must reproduce that rule or call a dedicated aggregate RPC.
- There is no immutable general status history or reliable `validatedAt`/`cancelledAt` timestamp. Exact historical “as of Sunday night” states cannot always be reconstructed after later edits or deletion.
- `server/email-templates.mjs` has branded FR/EN HTML/text renderers for a reminder and a weekly-only summary. Monthly/yearly structured recaps, aggregation, preferences, dispatch, deep links, and delivery monitoring are absent. Resend/Mailpit dispatch currently exists only in the invitation handler.
- There is no notification/preference table, notification worker, Vercel cron configuration, or Supabase scheduler. GitHub Actions schedules are UTC and best-effort; they are not an exact per-household timezone scheduler.
- Households default to `Europe/Paris`; no timezone editor or validation was found. DST and previous-period boundaries need dedicated tests.
- SQL work must keep local and hosted schemas from drifting (`supabase/config.toml` and `scripts/preprod-local.mjs`). Superseded for the notification schema: the original canonical file `supabase/migrations/20261227190000_notifications_recap.sql` is followed by the incremental `20261227223000_notification_language_default.sql`; both are applied by the local bootstrap and the hosted migration path.

An implementation design therefore needs, at minimum, a server-side aggregation/snapshot contract, durable notification and delivery-deduplication records (or an equivalent transactional outbox), server-enforced membership/preferences, a chosen scheduler, and a generic transactional mail dispatcher. Normalizing completion data may be a prerequisite for reliable scale and historical reporting; this is an architecture decision, not something the visual prototype settles.

## Verification performed

- `node --check maquettes/notifications-recap/prototype.js` and `git diff --check` passed.
- 21 targeted Chromium checks passed across FR/EN, desktop 1280 px and mobile 390 px: application read/unread/filter/empty/action/close journeys, preference switches/save, all three email periods, HTML/text switching, CTA feedback, keyboard language change, and panel keyboard operation.
- After the confirmed-channel alignment, 20 additional Chromium checks passed across the same languages and sizes, covering the daily email switch, combined weekly preference, and manager-only child section in HTML and text for all three periods. All 12 review captures were regenerated.
- Additional 320 px email smoke checks passed with no horizontal overflow. No browser page errors or console errors were observed in the targeted runs.
- Desktop and mobile screenshots were inspected, including weekly/monthly/yearly emails and preferences. Generated review captures are in `captures/`.
- These checks cover the static prototype only. They are not a full application TNR, not a real Supabase/Resend test, and not a Gmail/Outlook/Apple Mail rendering certification. Loading, error, offline, retry, deduplication, and real delivery states still need implementation-level specifications and tests.

## Local implementation — 0.23.0 with the 0.23.1 CI, 0.23.2 deduplication, 0.23.3 Sonar closure, 0.23.4 language-default and 0.23.5 dialog-focus patches

The approved direction is now implemented locally on `vibe/notifications-recap-0-23-0`; this directory remains the design archive and uses fictional data only. The application sources are `src/ui/notifications.ts`, `src/ui/notifications-copy.ts` (keyed FR/EN message catalog), `src/ui/notifications.css`, `src/notification-domain.ts`, `server/recap-email-templates.mjs`, and `server/notification-dispatch.mjs`. The original canonical idempotent schema source is `supabase/migrations/20261227190000_notifications_recap.sql`; the incremental `20261227223000_notification_language_default.sql` follows it locally through `supabase/config.toml` `db.seed.sql_paths` and `scripts/preprod-local.mjs`, and in the hosted release path.

Targeted implementation checks passed: `npm run check` (132/132 tests and the 84-module build), domain/SQL/template/dispatch tests, 14 FR/EN desktop/mobile Playwright journeys across invitation signup and notifications, including private deep-link recovery and cross-member denial, real RPC isolation/replay checks, and two targeted Mailpit captures for `camille@tidykinly.invalid`. The app is available at `http://127.0.0.1:5173`; captured mail is at `http://127.0.0.1:55324`. Push and a PR into `develop` are authorized for `Quality`; the full TNR was not duplicated locally. No hosted scheduler, external email, production promotion, hosted migration, or deployment has been activated. The 0.23.1 patch only makes optional Auth metadata reads compatible with minimal bootstrap schemas; it does not change the approved behavior. The 0.23.2 refactor removes parallel FR/EN structures without CPD exclusions; runtime objects and 23 targeted DOM states were compared with the original, and its authorized push measured zero duplicated lines. The 0.23.3 patch simplifies the invariant recap point suffix and adds FR/EN template assertions without changing the prototype; the owner explicitly accepted the documented `S4036` local risk and no Docker call was changed. The 0.23.4 patch removes the implicit FR language default, preserves explicit choices and stored delivery languages, and adds Auth-metadata fallback coverage through the UI and worker paths. The 0.23.5 patch applies dialog focus synchronously after `showModal()` so a delayed callback cannot steal focus from an active field; its strengthened virtual-time regression verifies the language change and synchronous initial email focus, fails on the old code and passes in FR/EN on desktop and mobile. Fresh Quality and Sonar analyses are required for 0.23.5 after an authorized push. Same-day catch-up is the provisional policy; earlier missed periods, ranking ties, status-history semantics, large-scale normalization, and provider webhooks remain open decisions recorded in `PRD.md`.
