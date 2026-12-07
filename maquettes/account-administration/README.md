# Archived account and administration prototype

Approved historical prototype, integrated in version 0.13.0.
Local-only fictional interaction. No Auth,
account email, household role or catalog record is read or changed. UI uses the
application's shared styles/tokens and French/English copy.

The account page proposes editable personal first name (60 characters) and
owner-only household renaming (80 characters), profile/household information, the verified primary
email and linked sign-in methods, a confirmation-based email change and a secure
password-change link reusing the existing recovery flow. No provider linking,
role editing or account deletion is implied.

The administrator toggle changes presentation only. The real implementation
must require the private server-side site-administrator membership for all admin
actions. User mode hides site-wide catalog management; administrator mode shows
task templates and room types, with a return action. Prototype testing controls
simulate eligible/member accounts and one retryable send error.

Acceptance checks cover FR/EN desktop/mobile, dialog retry/value retention,
mode separation, member fallback and zero account/API requests. Actual Auth and
permission checks now cover the application in `tests/e2e/account.spec.ts`.
