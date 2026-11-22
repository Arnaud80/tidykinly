# Tidykinly — 0.4.0

A responsive French-English family home-care application built with TypeScript, Vite and Supabase.

## Environments

| Environment | Application | Data and authentication |
| --- | --- | --- |
| Local preproduction (`dev`) | http://127.0.0.1:5173 | Dedicated Docker Supabase stack on port 55321 |
| Production (`main`) | https://tidykinly.vercel.app | Supabase project `tidykinly` in DUHAMEL |

The former Vercel project `tidykinly-preprod` was deleted. Production was renamed from `tidykinly-prod` to `tidykinly`. Only `main` deploys to Vercel; `dev` is tested locally. Vercel Authentication remains enabled. Public project identifiers are recorded in `infrastructure/projects.json`.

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

Email confirmation is required. Create an account through the app, open its confirmation email in the local mailbox, and create your household. Local smoke checks create disposable accounts and households, then remove only their own fixtures. The QA and reset helpers refuse remote API targets and never pass user-supplied remote flags to the CLI.

Auth emails are captured locally, with no external SMTP configuration. Google translation is disabled and its API key is cleared in `.env.local`. OAuth providers require separately configured local provider credentials and callbacks; they are not copied from production.

Before sign-in, the app offers explicitly labeled sample data stored on the current device. Demo data is never transferred to a connected household, and creating a real household does not overwrite the local demo. To return to a fully unconfigured demo, stop the app and move `.env.local` aside before restarting it.

## Database and production configuration

Production Supabase project: `xcyaojjayzyomqnpreel`, region `eu-west-3`, organization DUHAMEL. The initial household schema and task-translation worker have been applied as hosted migrations. Vercel Production receives only the API URL and publishable key; no service-role key is exposed through Vite.

The local configuration loads `supabase/schema.sql` and `supabase/translations.sql` as an initial snapshot. Historical migration replay is disabled locally so a reset does not apply the snapshot twice. Future schema changes must update the snapshot and provide a corresponding incremental hosted migration. Never push `supabase/config.toml` to production: it contains local URLs and ports.

Production Auth URL settings are declared separately in `infrastructure/production/supabase/config.toml`. With an authenticated Supabase CLI session:

```sh
npm run prod:auth:diff
npm run prod:auth:push
```

The declared production Auth settings were applied and verified on November 22, 2026, with no remaining declared configuration differences. These commands explicitly target only the production project and only the configuration fields declared in that file. The site URL and allowed redirects must point to `https://tidykinly.vercel.app`. Configure Google, Apple and X separately in the production dashboard when their provider credentials are available.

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

GitHub Actions builds its own disposable Docker stack, runs the local smoke checks, domain/SQL tests, TypeScript/build checks, browser tests and vulnerability audit, then stops the stack. No hosted database credentials are needed in CI. The daily security workflow runs at 06:17 UTC; enable administrator failure notifications. Dependabot checks npm daily and actions weekly. GitHub is configured to delete merged branches; remove feature branches after their changes reach production.

## Task configuration and translations

**Settings → Task catalog** lists tasks available in the current language. Owners and authorized adults can create or edit the name in their own interface language, spaces, difficulty (1–5), duration (1–1,440 minutes), cleanliness factor (1–5), and one-off or recurring frequency (1–3,650 days). Reference points update before saving. Existing completion points and history remain intact. Added spaces without known completion dates remain uninitialized. Permission delegation UI remains future V1 work.

Names missing in the current language are hidden from task suggestions, room actions, catalog entries and declaration choices. Renaming invalidates the other translations; editing numeric settings preserves them. Historical entries remain visible with a pending-translation label if necessary.

The daily translation workflow is configured only for the `production` GitHub environment at **05:20 UTC**, using reviewed worker code from `main`. It is disabled by default. Local development may run `npm run translate:tasks`, but `.env.local` keeps `TRANSLATION_ENABLED=false`; no provider call is sent.

Google NMT includes a monthly credit for the first 500,000 characters, then charges for usage; billing setup is required. See [pricing](https://cloud.google.com/products/translate/pricing) and [setup](https://docs.cloud.google.com/translate/docs/setup). Before enabling the hosted worker, configure restricted Google credentials and provider-side quotas, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `GOOGLE_TRANSLATE_API_KEY` in the protected production GitHub environment, then set `TRANSLATION_ENABLED=true`.

The worker reserves at most 200,000 characters per UTC month before calls, counts failed/abandoned attempts conservatively, handles at most 100 names per run, and rejects obsolete results after a rename. Other applications' Google usage is outside this limit. No Google billing or API credentials have been configured.

## Remaining V1 work

Invitations, delegated permissions and child access activation; complete space configuration; author correction of provisional completions; email reminders and weekly summaries; dedicated modern/contemporary illustrations, dynamic dirt/sparkle states and detailed trophy presentation; production OAuth setup and hosted acceptance testing.

The public theme is **Contemporary home** / **Maison contemporaine**. The internal `modest` identifier and compact, simple-house art direction remain implementation details.

## Repository language

Use English for source code, comments, tests and developer documentation. Application copy remains French-English. Product specifications and historical mockups may retain their original language.
