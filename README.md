# Tidykinly — 0.3.0

The first functional slice of the approved PRD. A responsive French-English web application built with TypeScript and Vite. Demo mode uses sample data stored locally; demo data is never transferred to a Supabase household.

## Requirements and local development

Use Node.js 24 or later with npm. The repository includes `.nvmrc` for NVM users.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Without Supabase environment variables, demo mode is available immediately: log tasks for yourself or a child, select rooms and duration, inspect rankings and history, cancel completions, initialize room cleanliness, choose a theme palette, and add member profiles without sign-in access. Resetting the demo only clears sample data on the current device.

### Troubleshooting: `npm: command not found`

Node.js may already be installed through NVM while your terminal does not load NVM. In particular, `sh` does not load the NVM initialization in `.bashrc`. From the project directory, use:

```sh
sh scripts/dev.sh
```

The launcher loads an existing NVM installation when npm is missing, selects the version from `.nvmrc`, and starts Vite. It does not install software or change your shell configuration. It also accepts Vite arguments, for example `sh scripts/dev.sh --port 5174`.

Alternatively, initialize NVM in the current terminal to make npm available for all project commands:

```sh
. "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
nvm use
npm run dev
```

If NVM is not installed, install Node.js 24 with npm first. If the terminal is inside a sandbox that cannot access the host Node installation, run these commands in a host terminal or install Node in that development environment.

## Verification

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm audit --audit-level=low
```

`npm test` covers domain rules and executes the SQL schema in embedded PostgreSQL through PGlite. SQL tests simulate Supabase roles and `auth.uid()`; they do not replace acceptance testing against a hosted Supabase project. Playwright covers Chromium on desktop and at an iPhone screen size; Safari and Firefox remain to be verified.

## Connect Supabase

Create dedicated Tidykinly projects for preproduction and production after approving any associated costs. Do not reuse another application's existing project.

1. Apply `supabase/schema.sql`, followed by `supabase/translations.sql`, to a new project within a transaction. This is a locally tested initial schema candidate, not an already applied migration. When provisioning the project, record the schema in migration history using the Supabase CLI.
2. Copy `.env.example` to `.env.local` and enter the project URL and its **publishable** key. Never expose a secret or service-role key through Vite.
3. Enable email/password authentication, then configure Google, Apple, and X with their provider credentials. Allow the local and deployed callback URLs.
4. Create and confirm the first account, then create a household through the application. Spaces initially have an unknown cleanliness state and no points. Additional adult/child profiles have no sign-in access yet; invitations and access activation are not implemented.
5. Run Supabase advisors and acceptance tests with two separate accounts and households before opening access to users.

Tables are in the private schema, with RLS enabled and no direct access for `anon` or `authenticated`. The two public RPCs use invoker security; private definer functions check `auth.uid()` against a membership table that clients cannot access. The server determines points, authorship, statuses, and permissions. A row lock serializes household writes, including idempotency and concurrent duplicate detection. Theme changes and initialization require household ownership. Automatic validation after 72 hours runs on reads/actions and refreshes in an open session, without trusting the client clock for real data.

The JSONB snapshot supports this first functional slice. Before increasing scale or delivering reminders/statistics, migrate to indexed task, room, and completion tables while preserving identifiers and RPC contracts. Trophies and rankings are derived from active history. No commercial content is included.

## GitHub and Vercel

The private repository is [Arnaud80/tidykinly](https://github.com/Arnaud80/tidykinly). The Vercel projects `tidykinly-preprod` and `tidykinly-prod` have been created in `arnauds-projects-3947826e`, using Node.js 24. Project IDs and provisioning status are recorded in `infrastructure/projects.json`.

Supabase creation in the DUHAMEL organization is pending at the owner's request: the account has already reached the limit of two active free projects. Existing projects were not modified. The application continues to operate in explicitly labeled demo mode until the databases are provisioned. The local Git repository has been initialized in the workspace; Git metadata operations use the host execution permission required by this environment.
Prepared configuration:

- `.github/workflows/ci.yml`: domain/SQL tests, build, browser tests, and audit on pull requests and pushes to `dev`/`main`.
- `.github/workflows/security.yml`: daily audit at 06:17 UTC, failing on any known vulnerability. Enable administrator notifications for GitHub Actions failures; the application does not send external email alerts.
- Dependabot: daily npm updates and weekly GitHub Actions updates targeting `dev`.
- `vercel.json`: Vite build settings, security headers, and allowed deployment branches `dev`/`main`.

Import the future GitHub repository into Vercel, set `main` as the production branch, and use `dev` for preproduction. Use separate Supabase variables for each environment. Set `VITE_APP_ENV=preprod` for `dev` and `production` for `main`. The build also recognizes Vercel's `dev` branch to show the **Préprod** badge. Version 0.3.0 is visible on desktop and mobile. Configure Deployment Checks using the GitHub `Quality / verify` status to prevent publishing a failing revision. Enable automatic deletion of merged branches and remove feature branches only after their changes reach production.

Both Vercel projects are connected to GitHub and their initial deployments are **READY**:

- Preproduction: https://tidykinly-preprod.vercel.app — branch `dev`, with `VITE_APP_ENV=preprod` in all Vercel environments. Its domain tracks `dev`; other branches are ignored by its build command.
- Production: https://tidykinly-prod.vercel.app — branch `main`, with `VITE_APP_ENV=production` in the production environment. Other branches are ignored by its build command.

Vercel Authentication remains enabled. The initial deployment states and Git commit refs were verified through Vercel; hosted HTTP/browser acceptance testing was not performed. The CLI created automation bypass secrets while attempting HTTP verification; those newly created secrets were immediately revoked without being used. Neither deployment is connected to Supabase yet, so both explicitly run in demo mode.

## Task catalog settings

Open **Settings → Task catalog** to list household tasks. Owners and authorized adults can create or edit a task; other members have read-only access. Enter the task name only in the current interface language, then configure associated spaces, difficulty (1–5), reference duration (1–1,440 minutes), cleanliness factor (1–5), and either a one-off task or recurrence every 1–3,650 days. Reference points update before saving.

Changes affect future declarations and the current cleanliness calculation. Existing completion points, dates, trophies, and authorship remain intact. Tasks without a name in the current language are hidden from the catalog, task suggestions, room actions, and declaration choices. Historical entries remain visible with a localized pending-translation label when necessary. Renaming a task invalidates its other translations; changing only numeric settings preserves existing translations. Added task/space associations without known completion dates remain uninitialized. Tasks are not deleted, keeping history references valid. The server validates every field and checks membership and the private `can_configure` permission; children cannot use this permission. The UI for granting delegated permissions remains future V1 work.

The schema candidate in `supabase/schema.sql` includes these changes and is still intended for a new, dedicated project. No hosted migration was applied. Existing local demo data is preserved automatically. Dependencies were checked for updates and audited for this iteration.

## Daily automatic translations

`.github/workflows/translations.yml` prepares a daily batch at **05:20 UTC** for separate `preprod` and `production` GitHub environments. Both jobs run the reviewed worker from `main`; application deployments use `dev` and `main` respectively. The batch is disabled by default and sends no provider requests while `TRANSLATION_ENABLED` is not `true`.

Google Cloud Translation NMT includes the first 500,000 characters per month as a recurring credit, then charges for additional usage; a billing account is required. See [Google pricing](https://cloud.google.com/products/translate/pricing) and [setup requirements](https://docs.cloud.google.com/translate/docs/setup). This is not an unlimited free API. No Google billing or API access was configured during this iteration.

Before enabling the worker:

1. Provision the two Supabase projects and apply both SQL files. Run their security advisors.
2. Create a dedicated Google Cloud translation setup and configure provider-side quotas. Account for any other translation usage sharing the billing credit.
3. In each protected GitHub environment, set variables `TRANSLATION_ENABLED=false` and `SUPABASE_URL`, plus secrets `SUPABASE_SECRET_KEY` (server-side service-role access) and `GOOGLE_TRANSLATE_API_KEY` (restricted to Cloud Translation). Never use Vite-prefixed variables for these secrets.
4. Allow only `main` to run this secret-bearing worker in either GitHub environment, and require reviewed changes to the worker. Application deployment branch routing remains separate.
5. Enable `TRANSLATION_ENABLED=true` only after verifying configuration and quotas. A manual workflow dispatch can be used for the first run.

Each Supabase database reserves at most **200,000 source characters per UTC calendar month** before calling Google. Together the two environments reserve at most 400,000 characters, leaving a margin below the free credit for this worker alone. Failed or abandoned requests are not refunded because the provider may already have processed them. Other applications or manual API calls are outside this limit; provider-side quotas remain necessary to prevent unplanned charges.

The batch handles up to 100 pending names per run using synchronous text requests, not Google's Cloud Storage batch product. Only server-side worker credentials may claim or finish jobs. Jobs have a 30-minute lease, are safe to retry after a crash, and reject stale results if the source name changes. Missing translations are never replaced by a foreign-language fallback. The initial supported target languages are French and English; new languages must be added to the UI and server allowlists together.

## Remaining V1 work

- Invitations, delegated permissions, access activation for existing profiles, and password recovery.
- Complete space configuration. Task catalog creation/editing, frequencies, and optional garden creation are available.
- Author corrections to provisional completions. Server support for validation/rejection by another authorized member and cancellation is already implemented.
- Email reminders, weekly summaries, preferences, and household-timezone scheduling.
- Dedicated modern and modest house illustrations, dynamic dirt/sparkle states, and detailed trophy presentation. The two additional themes currently provide explicitly labeled palette previews.
- Service provisioning, hosted migrations, authenticated acceptance testing, and preproduction deployment.

These items remain in V1; they have not been deferred to V2.

## Visual theme names

The public theme label is **Contemporary home** / **Maison contemporaine**. The internal `modest` theme identifier and compact, simple-house art direction are retained for producing the illustration; “modest” is not shown to users.

## Repository language

Use English for source code, comments, test descriptions, and developer documentation. Application copy remains localized in French and English. The PRD and historical design mockups may retain their original language.
