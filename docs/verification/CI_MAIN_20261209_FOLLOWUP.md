# CI follow-up and deployment access — 2026-12-09

Continues [the initial investigation](CI_MAIN_20261209.md). The user subsequently authorized committing, pushing to GitHub/GitVerse and deploying to production.

## Additional fixes

- Initial setup hooks and non-component helpers now live in separate `.ts` modules, removing the five Fast Refresh export warnings without disabling lint rules or raising the warning budget. Importers were updated; runtime logic was moved unchanged.
- The outreach status polling effect declares its initial active-state dependency.
- The empty Operator screen uses existing localized description/examples instead of Russian literals for every language. The Greek regression uses the current translated assistant-menu name and still verifies that no Cyrillic copy leaks and that feedback opens.

## Verification

- `npm run typecheck`: passed.
- `npm run lint`: passed with the existing warning limit.
- Focused initial-setup components, Operator localization and AgentBlueprints tests: **20 passed in five files**.
- `npm run build:all`: passed; dashboard and public bundles produced.
- `python scripts/verify_public_site_release.py --dist frontend/dist`: passed.
- Additional old tests in `OperatorPage.initial-setup.test.tsx` fail all four cases on an untouched checkout of main `d36806eb` as well. The guided-tour `tourConfig.test.ts` maps-tab case also fails on untouched main. These are independent baseline failures, not proof of a green complete CI.
- The earlier backend/migration evidence remains in the initial report: 160 focused backend, 61 API/startup contracts and 365 isolated backend tests passed; clean PostgreSQL migrated from zero to 314 tables with the current head and passed a second upgrade/schema check.

## Publishing and production constraints

- A normal GitHub HTTPS push returned `CONNECT tunnel failed, response 503`.
- GitHub API confirms repository push permission. The first commit `e27c3eaf26ed5d34b0ee6f1434aa0c50c6d76e16` was uploaded through the Git Data API; blob, tree and commit SHA identities were checked before creating `fix/ci-main-20261209`. Reading the remote ref confirmed that exact SHA. No main ref was changed.
- The cloud status reports `vpn_enrollment_failed`: Tailscale enrollment failed, VPN unavailable, non-platform traffic blocked. Live proxy status independently shows Tailscale configured but `state=unavailable`.
- `https://localos.pro` and `https://gitverse.ru` both fail at proxy CONNECT with 503. The production SSH handshake/source comparison/backup/deployment has not been performed. No alternative route or host-key bypass was attempted.
- No SSH key/agent or deployment credential binding is configured in this cloud environment. The known production ED25519 host key is pinned in earlier diagnostic material; host-key verification must stay enabled when access is restored.
- No GitVerse remote URL is configured in the available project checkouts. Its exact URL was requested; it must not be guessed or replaced with a newly created repository.
- No existing production deployment workflow is present in `.github/workflows`; dispatching a quality workflow would not deploy this patch.

To resume production work, repair Tailscale enrollment in the environment settings (publish the corrected configuration and start a freshly enrolled runtime where required), configure authorized SSH access without pasting a private key into chat, and supply the GitVerse repository URL/access. Production must first be compared and backed up. Its newer inbox screen is absent from main, so deploying the entire dashboard bundle built from main is inappropriate. Apply the changed source to an isolated copy of the actual production tree, preserving its changes, rebuild there, and deploy only after verification. This patch introduces no new DDL; the CI migration check is not an instruction to run migrations against production.

No production changes, emails, campaign executions or queue operations were performed.
