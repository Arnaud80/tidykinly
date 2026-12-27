# Contributing to Tidykinly

Thank you for your interest in Tidykinly. This document explains how to set up
a development environment, how the project is organized, and how to configure
your own instance.

## License

Tidykinly is released under the **GNU Affero General Public License v3.0**
(AGPL-3.0). See [LICENSE](LICENSE) for the full text.

Copyright (C) 2026 Arnaud DUHAMEL. All rights reserved.

The AGPL-3.0 guarantees that:
- you can use, study, modify and share the software freely;
- any modified version you **distribute** must be released under AGPL-3.0 with
  its source code;
- if you **run a modified version as a network service** (SaaS), you must offer
  the corresponding source code to your users (section 13).

## Project layout

- `src/` — client application (TypeScript, Vite), domain logic in `src/domain.ts`
- `supabase/` — database schema, migrations and server-side RPC functions
  (PostgreSQL/PLpgSQL); household isolation and permissions are enforced here
- `server/`, `api/` — server-only helpers (invitations, email templates)
- `scripts/` — local preproduction tooling
- `tests/` — unit tests (`tests/*.test.ts`) and browser tests (`tests/e2e/`)
- `infrastructure/` — public project identifiers

Internal product documentation (PRD, design journal, agent instructions) is
maintained in a separate private repository and is not part of this public
codebase.

## Development setup

1. Copy `.env.example` to `.env.local` and fill in your own Supabase project
   values (URL and publishable key). Never commit real credentials.
2. Install dependencies: `npm install`.
3. Start the dev server: `npm run dev`.
4. Run unit tests: `npm test`. Run the build: `npm run build`.
5. Browser tests use Playwright against a local Supabase stack
   (`npx playwright test`); see `playwright.config.ts`.

## Configuring your own site administrator

The schema defines a singleton site-administrator role
(`private.site_administrators`, guarded by `private.is_site_admin()`). **No
account is pinned by default** in this public edition: the migrations
intentionally contain no personal email address.

After applying the schema to your own Supabase project, designate your own
administrator with your own account email:

```sql
insert into private.site_administrators(user_id)
select id from auth.users where lower(email) = 'your-admin@example.org'
on conflict (user_id) do nothing;
```

For the local Docker preproduction stack, `npm run preprod:seed` grants the
role to the account named by the `PREPROD_SITE_ADMIN_EMAIL` environment
variable (falls back to a fixture address). Set that variable in your ignored
`.env.local`, never in committed files.

## Security

- Household isolation and role checks are enforced server-side in
  `supabase/`; client-side checks are usability only.
- Icons are validated as a single grapheme cluster, server-side and client-side.
- Never commit secrets: `.env*` files are gitignored. Report vulnerabilities
  privately to the maintainer rather than opening a public issue.

## Code style

- Code, comments and developer documentation are written in English.
- User-facing copy is localized in French and English (`src/i18n.ts`).
- Buttons are shadow-free; keyboard focus uses the shared green token.
