# CI/CD practices proposed for Tidykinly

Status: adaptations 1–7 approved on 2026-11-22. Responsible administrator: `arnaud+tidykinly@duhamel.biz`. No workflow or remote settings changed yet.

The administrator address is confirmed for item 5. Delivery channel, sender configuration and recovery notification policy remain to be defined; providing an address does not establish working email delivery. The branch-policy proposal previously removed from the table is outside this numbered approval.

## Evidence reviewed

OpenRanking local sources: `AGENTS.md` (current local preproduction override, Git workflow, versioning and release rules), `README.md` (branches and environments), `.github/workflows/ci.yml`, `.github/workflows/security-audit.yml`, and the security runtime, audit exit and notification scripts under `scripts/`.

Tidykinly sources: `AGENTS.md`, `PRD.md`, `package.json`, `.github/workflows/ci.yml`, `.github/workflows/security.yml`, and `.github/dependabot.yml`.

These observations describe checked-in configuration, not verified GitHub branch protection, notification delivery or live Vercel settings. OpenRanking's current local override takes precedence over its historical hosted preproduction instructions.

## Proposed adaptations

| No. | Priority | OpenRanking practice | Tidykinly today | Proposed adaptation |
| --- | --- | --- | --- | --- |
| 1 | P1 | Rebuild Docker Supabase in CI without hosted credentials; always stop the stack. | Already present, including Auth/RLS smoke checks and browser tests. | Keep this isolation and the existing Playwright coverage. Do not replace database migration replay with OpenRanking's snapshot-only bootstrap. |
| 2 | P1 | Apply release migrations with the production promotion. | PRD requires coordinated production delivery; quality CI validates a local stack. | Add a release checklist identifying pending migrations, local validation, compatibility with the currently running application, production application/verification and then code deployment. Stop on failure. Production credentials stay outside ordinary PR CI. |
| 3 | P1 | Node major comes from `package.json`; setup-node requests the latest patch and a script checks security releases. | `engines.node` is `>=24`; workflows select `24` independently and have no explicit runtime security check. | Choose one supported major after checking current official Node/Vercel support, align local/CI/production, use the package declaration in CI and request the latest patch. Add a tested security-release check with bounded requests and explicit failure on unavailable evidence. Do not copy OpenRanking's `26.x` without verification. |
| 4 | P2 | Separate daily runtime and dependency reports, retained as artifacts. | Daily npm audit at low severity; CI audit at high severity. | Add runtime checks and retain readable/JSON reports even on failure. Distinguish vulnerable dependencies from registry/network failures. Keep existing severity thresholds until an explicit policy change is approved. |
| 5 | P2 | Fingerprint findings to avoid repeated external alerts; notify through Google Chat and optionally email. | Daily workflow relies on GitHub failure notifications to subscribed administrators. | Responsible administrator confirmed: `arnaud+tidykinly@duhamel.biz`. Verify GitHub failure notification receipt. Define a deduplicated alert channel and recovery notification policy. Do not reuse OpenRanking recipients, keys or webhooks; no external messages are authorized by this proposal. |
| 6 | P2 | Keep lockfile and application versions synchronized, and verify production deployment before cleanup. | SemVer display and cleanup after production are already required. | Document one version bump per release, synchronized package/lockfile, Vercel success for the promoted commit and a production smoke check before deleting only the delivered feature branches. Never delete `develop` or `main`. |
| 7 | P2 | Check outstanding work before starting a delivery. | Multiple chats may share the working tree. | Inspect worktree, stashes and open PRs; isolate unrelated edits and report ownership ambiguity. Do not copy OpenRanking's blanket mandatory stop into routine Tidykinly work. |

## Existing safeguards to retain

Tidykinly pins GitHub Actions to commit SHAs, disables checkout credential persistence, limits workflow permissions to read-only contents, uses job timeouts, and has Dependabot updates targeting `develop`. Its quality gate runs technical tests, a TypeScript/build check, local Supabase verification and Playwright. These safeguards should remain when adapting the older major-tag-based OpenRanking workflow examples.

OpenRanking fails dependency auditing for high production vulnerabilities or critical findings anywhere. Tidykinly currently fails quality CI at high severity across the dependency graph and its daily audit at low severity. Copying OpenRanking's policy would weaken parts of the current coverage; this proposal does not recommend that change.

## Delivery and validation after approval

1. Confirm the branch/promotion policy, runtime policy and alert destination. Keep `develop` as the integration branch and `main` as the only production deployment branch.
2. Implement workflow/script changes with functional tests for the security policy, report errors and alert deduplication; verify permissions and secret isolation. No real alert emails during tests.
3. Run quality CI against ephemeral local Supabase, retain failure diagnostics and validate the daily workflow manually without external delivery first.
4. Review the exact release changes and migrations, validate locally, then promote only when production delivery is requested. Verify the deployed commit before cleanup.

The Vercel CLI is absent from the session environment. Installing it with `npm i -g vercel` is strongly recommended for future environment, deployment and log operations; it is not required for this repository review and no installation was performed.
