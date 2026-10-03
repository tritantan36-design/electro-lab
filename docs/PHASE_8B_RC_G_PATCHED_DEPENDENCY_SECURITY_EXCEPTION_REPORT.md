# Phase 8B-RC-G — Patched dependency security exception governance

2026-10-03. **PASS — SECURITY EXCEPTION GOVERNANCE VERIFIED / BRACES LOCAL BACKPORT ACCEPTED FOR CURRENT RC LINE / READY TO RESTART PHASE 8B-RC.** This is conditional owner governance acceptance, **not registry remediation or npm audit clean**. No Release candidate built.

## Entry, authorization and scope

Actual starting HEAD `216f437e2dfadbaedc2d158847d1494366250644`; Git clean. Six recent commits were inspected; A2 implementation `6b78d73` and docs-only closeout `216f437` exist. Prior blocked reports, investigation, A2 plan/provenance/reachability and release governance were read and retained as historical evidence. No unknown executable/package/signing changes were present.

Owner's supplied RC-G document explicitly authorizes a single-advisory, single-version, temporary, revocable release-governance exception for owner-use **1.0.59 / vc60**, not mass/public distribution or future releases. [Decision](BRACES_PATCHED_DEPENDENCY_SECURITY_EXCEPTION_DECISION.md) records added maintenance responsibility, not acceptance of arbitrary future dependency risk.

Governance implementation commit: `7f926b9de5ad8001bd0453e0b88d13eda0949fbf`, `feat: add verified patched-dependency security exception governance`. Exactly 13 policy/validator/preflight/manifest/test/baseline/governance paths were staged; cached diff-check passed. Root package and both locks, scientific/UI/domain/storage/signing/version inputs unchanged. No new dependency remediation/toolchain override or package identity change.

## Exact eligibility and honest audit state

Only **braces@3.0.3 / GHSA-vfj7-8cjw-p6xm / CVE-2026-93687**, root full only, and the exactly bound propagation graph. Any additional advisory, unrelated chain, different severity, wrong version or changed relevant lock graph fails closed. No generic allowHigh/maxSeverity/ignoreAdvisory switch exists.

All four actual audits were rerun in the engineering runner, standalone validator and full preflight:

| Audit | Actual exit | Info / Low / Moderate / High / Critical | Advisory / affected entries |
| --- | --- | --- | --- |
| Root full | **1** | 0 / 0 / 0 / **8** / 0 | one direct GHSA-vfj7-8cjw-p6xm / eight packages |
| Root omit-dev | 0 | 0 / 0 / 0 / 0 / 0 | none / zero |
| Isolated tooling full | 0 | 0 / 0 / 0 / 0 / 0 | none / zero |
| Isolated tooling omit-dev | 0 | 0 / 0 / 0 / 0 / 0 | none / zero |

Affected entries: braces, micromatch, fast-glob, @next/eslint-plugin-next, eslint-config-next, vite-plugin-dynamic-import, vite-plugin-commonjs, vinext. Eight package entries are not eight independent advisories. Raw npm stdout JSON and stderr are retained byte-for-byte; exit 1 is preserved in results and preflight gate records. The separate mapping baseline excludes only npm fixAvailable upgrade/downgrade advice, not advisory content, severity, range, nodes, edges or findings. It is a derived comparison snapshot, not edited audit output.

Live [GitHub advisory API](https://api.github.com/advisories/GHSA-vfj7-8cjw-p6xm) and [npm latest metadata](https://registry.npmjs.org/braces/latest) were queried anew: registry package remains 3.0.3 and advisory has no first_patched_version. Semantic announcement projection binds identifiers, summary/description, references, timestamps, vulnerability range/first fix, severity/CVSS/CWE/withdrawal/type; unrelated daily EPSS/comment telemetry is excluded explicitly. Any selected content change invalidates approval. Any newer official version conservatively requires review, even before independently evaluating whether it fixes the CVE. No cached/offline endpoint fallback authorizes release.

## Canonical patch/policy identity

`scripts/security-exceptions.json` is canonical executable approval. The SHA-bound A2 specification remains canonical for individual pre/postimages; [A2 provenance](BRACES_SECURITY_BACKPORT_PROVENANCE.md) remains unchanged. Owner approval is checked, not inferred from file existence.

| Identity | Verified SHA256 |
| --- | --- |
| Patch specification | d689e75ee5bd16a09229d5b7defd9936479f9aa447e83fc090ac8b28bf9410eb |
| Patch application script | 212ca41965a5f878c090f399c85148d0024a87e34fe76822c82be6ecce9779bd |
| Five installed postimage aggregate | 979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8 |
| Existing 32-test security suite | afd03eaf9bc1a66d24597f39f93750bfae6928e51e1c5e6732006fdb5b66a4ad |
| Semantic advisory baseline | 726c22c1ebb4bd5ba6efcf8b70b73ee0188cd4fcaba88e09663f00af3a20e9fb |
| Relevant locked dependency graph | e92ad8439b3455b2a4ced2347866e34ebd364a008dcfcbc30da91108fa6c2993 |
| Exact audit propagation mapping | d26eb609a8c3b882f5b1d0eda6d68e7930a214c398c739d51118f32cb4a042b5 |
| Canonical exception policy | fe8274b795434382d1ffc220de41fb130ce92352c7961ae21c82e5c9f18baabc |

Installed package version/name, expected npm tarball integrity, spec/script/suite hashes, all five exact actual postimages and aggregate were rechecked. Expected base integrity remains `sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==`. Dependency graph also checks actual installed package metadata against relevant lock entries. No manual node_modules edit, rename or fabricated patched version. MIT notice preserved.

## Current security and fresh reproducibility

Original deep AST fixture still exhausts the stack in a bounded child; patched compile/expand/stringify reject at depth 101 instead. Parser braces/parentheses guards, 99/100/101 boundaries, mixed nesting, cycle/tamper/idempotence and normal alternatives/ranges/escapes/empty/invalid syntax/parentheses/dollar/AST compatibility all rerun through the unchanged 32-test suite.

Standalone validator returned **CONDITIONAL PASS** on current clean implementation HEAD, with newly created independent detached worktree npm ci, deterministic postinstall, exact installed aggregate and 32 fresh tests passing. Full preflight independently repeated a second clean fresh install/security validation. No copied/symlinked node_modules or old receipt was used. Current/fresh executable source digest (electrocatalysis-source-v2-lf) matches: `f733a24db66eeeb4723b26893220ae0f4b2029281f739315dc979c2eb5e47850`; Git commit matches `7f926b9de5ad8001bd0453e0b88d13eda0949fbf` and remains clean. Fresh install exit 0 and testsPassed 32 are recorded; temporary owned checkout removed only after identity checks and evidence preservation. Older worktrees were untouched.

Validator always requires a new clean fresh install when exception is needed, including future RC preflight/generation. No CLI permits supplied receipts/skip-fresh/overrides. Its fresh security proof **does not replace** the future RC workflow's full fresh engineering gates, actual Release build or device acceptance.

## Tests, engineering gates and actual preflight integration

| Gate | Current result |
| --- | --- |
| Existing braces security suite | exit 0; 32 tests |
| New exception validator unit suite | exit 0; 36 tests |
| Targeted security/governance combined | exit 0; 87 tests / 3 files |
| Full project tests | exit 0; 723 tests / 64 files |
| lint / typecheck | each exit 0 |
| Web / mobile build | each exit 0 |
| Android Debug sanity | exit 0; mutable verification Debug only |
| git diff --check / npm ls --depth=0 | each exit 0 |
| Local image harness | exit 0 |
| Actual standalone exception validator | exit 0; **CONDITIONAL PASS**, root full still exit 1 |
| Actual `release-preflight.mjs --full` | exit 0; all six quality gates/diff and four audits recorded; governance **CONDITIONAL PASS** |
| Actual Stable without manifest negative check | exit 1; `Stable requires --manifest`, no expensive gates/false artifact certification |

Unit fixtures are explicitly labeled, not claimed as real fresh-install proof. They test exact advisory eligibility, another High/different advisory/unrelated chain/Critical/Low rejection, wrong version/future release, patch/suite/spec/preimage/postimage/missing/partial/graph/integrity tampering, owner revocation, official release/advisory/range/severity changes, failed security/fresh/source receipt and production/tooling findings. Raw audit JSON remains unchanged; exit 0/zero needs no exception. Manifest tests preserve rootFull.exitCode=1/applied=true and reject forged exit 0, hidden exception, hash mismatch and missing required new metadata.

Transient failures were not waived: restricted DNS initially blocked GitHub/npm; reviewed network execution succeeded. Restricted temp rename and junction permissions prevented initial tests from executing; writable temp routing exposed the junction restriction, then reviewed unsandboxed execution ran all original tests (no skips). Four test-fixture inference errors were corrected with explicit summary typing and named audit fixtures; final typecheck/lint/full tests passed. No scientific or A2 patch change was made to accommodate these environment issues.

The full preflight integration run was **debug-governance / manifest not supplied; no artifact certification**. It genuinely re-executed engineering/audits/live exception/fresh gates, preserving `npm audit` exit 1 while separately accepting exact governance. It is not a Stable APK preflight PASS. The actual no-manifest Stable negative check proves the exception does not bypass the artifact requirement.

## Future manifest behavior

Release generator now runs current live validation before writing a new sidecar. New securityAudit contains all four actual exits/counts/advisories/affected packages; securityException records applied/id/type/ownerApproved/current line, base package/integrity, spec/script/postimage/suite/policy/advisory/graph fingerprints and source-bound fresh evidence. General validation preserves old manifest compatibility; current Stable preflight requires the extension and reruns current validation. It compares actual current audit mapping/applicability, verifies approved patch bytes and existing APK/provenance/signature/source/version/lineage independently. No older sidecar was rewritten or used to pretend this stage generated a new RC manifest.

## Automatic expiry, maintenance and exit

Changed package/version/integrity or relevant graph, changed advisory/range/severity, second/unrelated finding, changed hashes/postimages/suite, failed current or fresh regressions, nonzero production/tooling audit, owner revocation or newer official release means **EXCEPTION INVALID/EXPIRED; RELEASE BLOCKED UNTIL REVIEW**. Strict current line cannot silently extend to 1.0.60+.

Review every dependency update, before every Stable and on advisory changes. REMOVE WHEN OFFICIAL FIX AVAILABLE: separately evaluate official upgrade, remove patch/exception, fresh-install, rerun security/compatibility/all engineering gates/four audits, then restore normal zero-audit governance. No automatic repinning, permanent sinking or broad risk acceptance. No calendar grace period is inferred.

## Frozen version/signing/data boundary and disposition

Actual readonly sanity: app 1.0.59/vc60; cn.minc.electrocatalysislab; formula electrocatalysis-core-v1; database 6, backupSchema/backup/record 1, ammonia-v1/oxime-v1. Active legacy-continuity approved certificate `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`; new RSA candidate remains inactive, rotation deferred. First-Stable decision, private keys/credentials/ACLs, scientific calculations, FE/yield, data/backup/schema, UI/navigation/templates/curves and version unchanged.

Evidence: `.release-work/phase8brcg-20261003/main-gates/`, `preflight-full.log` / `PREFLIGHT.json`; standalone `.release-work/security-exception-Q19Mz3/`; full-preflight `.release-work/security-exception-hSHPH9/` and its separate raw preflight audit directory. Audit JSON, live metadata, suite logs, fresh install log/receipt and bounded payload receipts retained. Implementation HEAD is the tested build-input identity; subsequent docs-only closeout does not retroactively certify a new artifact.

No assembleRelease/new RC APK/copy/manifest/archive/tag/push/distribution. Required Debug gates regenerate only the ignored mutable verification output. Exact-artifact device acceptance and offline recovery remain independent pending release concerns. Restart Phase 8B-RC from the **new clean baseline**, rerun main/fresh engineering and audit/exception verification, then separately authorized Release/signature/provenance/manifest/device acceptance; never continue the old interrupted RC state.
