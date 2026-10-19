# Project capability boundaries — Phase 5

2026-10-19. This is a capability map, not release/signing/security authority.

| Capability | Actual state | Runtime / build | Install and verification |
| --- | --- | --- | --- |
| Android | supported, enabled | Capacitor + local Dexie; Mobile Vite assets + Gradle | Root npm ci, Android SDK/JDK; Debug and exact frozen-artifact checks |
| Local Web / PWA | supported, enabled | React/Vinext Web, mobile preview, local Dexie | Root npm ci; Web/Mobile builds, locked Chromium interaction tests |
| Web / Worker deployment | scaffold, not a verified current distribution | Vinext/Cloudflare deployment scaffolding retained | No deployment/public-readiness claim; no deletion of Web/Worker dependencies |
| D1 | tooling supported, binding not configured | hosting d1=null, db/schema.ts empty; not the experimental record store | Isolated pinned CLI + lock retained; explicit D1 tooling install/generate/check |
| R2 | scaffold, binding not configured | hosting r2=null | No configured storage/distribution claim |

## Commands and remaining installation boundary

- `node scripts/project-capabilities.mjs check local` validates retained package/lock metadata without requiring installed D1 CLI. It is **not** an installed-runtime, security, release or deployment readiness check.
- `node scripts/project-capabilities.mjs install d1` installs the existing isolated locked tools in the project, then checks installed versions. `check d1` requires the installed root ORM and CLI. Unknown profiles/actions fail closed.
- `npm run dev`, Web and Mobile do not invoke D1 schema generation. `npm run db:generate` remains guarded; old migration journals are never silently converted.
- Default `npm ci` / postinstall is deliberately **unchanged**: patch braces, then install isolated tooling. Canonical full tests still exercise real SQLite generation. Current/fresh security installs, all four real audit commands, patch identities and the original 32-test suite remain mandatory.
- An opt-out of D1 installation is **not implemented**: it needs a separately reviewed install/fresh-verification design so a development-only capability cannot leak into release verification. No environment bypass, dependency retirement, lock graph or security-policy change was introduced. No need to choose D1 retirement to develop UI.

## Single-run quality dependency graph

`test → lint → typecheck → Web → Mobile+prepare → exact-asset sync → Android Debug`

`release-preflight --full` uses this graph. A clean, known Git/source/version baseline and the just-built Mobile provenance/tree hashes are checked before/after sync and assembly. Configs and both locks are executable source digest inputs. Changed inputs/assets or failed commands stop reuse. Dirty/unknown development source takes the original Android rebuild path; no persisted receipt authorizes reuse. The final APK is never reused as a Release or promoted by this runner.

Development checks do not certify a candidate. New-candidate preflight still requires installed D1 tooling, actual four audits, live/fresh security and independent install evidence. Frozen-artifact and promotion use the existing lifecycle tooling and original immutable artifact identity; they must not rebuild it. Independent fresh checks are not deduplicated with main-checkout PASS.

Database versions remain unchanged. The manifest schema reader independently compares max Dexie version with backup DATABASE_VERSION and fails closed on either-direction drift. Historical upgrades and supported backup versions are untouched.
