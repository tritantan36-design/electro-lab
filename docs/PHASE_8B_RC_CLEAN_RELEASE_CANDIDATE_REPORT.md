# Phase 8B-RC — Clean Release Candidate build verification

2026-10-03 · **RELEASE CANDIDATE REJECTED / NOT READY FOR PHASE 8C — AUDIT BLOCKED**.

No new Release candidate APK or manifest was generated. Execution stopped at the first failing current audit as required by sections 15 and 37 of the owner-supplied RC prompt. Prior APKs and prior zero-finding audits were not reused to bypass this failure.

## Entry and clean baseline

Starting HEAD: `0ca13bdf5fe853776e004ff1b3826b63962981b0` (`fix: adopt legacy signing continuity for release builds`). Parent chain inspected: `52fb659` → `61a6d80` → `a0d3f66` → `0e2f17f` → `bc83910` → `37044a5` → `a82dd70`. At entry only the four expressly authorized documentation paths were pending: modified `docs/CURRENT_DOCUMENTATION_INDEX.md` and `docs/android.md`; untracked `docs/PROJECT_FILE_CLEANUP_AUDIT_2026-10-02.md` and `docs/PROJECT_FILE_RETENTION_POLICY.md`. Index was empty. No extra dirty source/config/package/signing path was present.

All four documents were read and confirmed to describe prior cleanup/retention and local environment, without executable changes or signing secrets. Historical report FAIL/PASS/version/SHA entries were preserved. The current index received a separate Phase 8B-R3 pointer so earlier cleanup snapshots are not mistaken for current signature/RC acceptance.

Precisely those four paths were staged; cached diff-check passed. Authorized docs-only commit: **`5547f031911e73ca0c0c07e0f3372daf67c66401`**, `docs: record project cleanup and retention baseline`. No `git add .`, `git add -A`, stash, reset, restore or clean was used.

Main working tree/index were actually clean after this commit, before all engineering gates, and again after the audit failure. Known candidate source baseline is `5547f031911e73ca0c0c07e0f3372daf67c66401`. Actual canonical app version **1.0.59 / vc60**; package `cn.minc.electrocatalysislab`. Recomputed clean executable digest (`electrocatalysis-source-v2-lf`): **`a7c608c32101c3c386f34b79101991eb639330185540ebe8fabe3ac183aa6acd`**. Digest remained identical after the engineering/audit checks. No version, scientific logic, schema, UI, lockfile or dependency was changed.

The initial ad-hoc metadata read omitted the required root argument to `readSchemas`, producing a TypeError before verification; rerunning with `process.cwd()` succeeded. This was an invocation error, not a product-code change or ignored failing gate.

## Signing, decision and recovery

Actual policy was reread: `activeSigningMode=legacy-continuity`, approved active SHA256 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`, candidate SHA256 `0e3cee2c81b020584cbcb820521d193c95d0d7dc51258beba1c5ac0be4e4a018`, new key inactive, rotation deferred. No key/credential/ACL/proof modification or secret printing/copying was performed.

Current wrapper/readiness executed and exited 0: LEGACY SIGNING CONTINUITY VERIFIED. Actual alias, accessible ignored/untracked PrivateKeyEntry, store/key credentials, approved fingerprint and independent Release wiring were checked. Release remains `signingConfigs.release`, explicit non-debuggable, no Debug buildType fallback.

First-Stable decision was reread and validated: `firstStable=true`, `ownerApproved=true`, `previousStable=null`, baseline 1.0.58/vc59 → target 1.0.59/vc60. Normalized decision SHA256: `4a1cf17ef65bd2cfbdb0570c283007615c69de6d3584e0e0e4cca93213cebc24`. Historical Debug is not previous Stable ancestry. Pre-build clean/version/decision/policy progression prerequisites passed; no fake previous manifest was supplied.

Current schema/formula contracts: database 6; backupSchemaVersion 1; backupVersion 1; recordSchemaVersion 1; formula `electrocatalysis-core-v1`; ammonia `ammonia-v1`; oxime `oxime-v1`. These are source invariants, not an embedded RC verification, because no RC was built.

Offline recovery readiness: **NOT VERIFIED / PENDING**. Protected local key/proof/DPAPI files exist, but no owner-controlled recoverable encrypted offline backup and credential recovery acceptance is available. Local DPAPI envelopes do not establish disaster recovery. No credentials were read to investigate offline backup readiness. Formal distribution/immutable Stable release remains prohibited. The configured SDK has no usable `platform-tools/adb.exe`; exact new-artifact device acceptance is NOT AVAILABLE / PENDING, and no device installation, uninstall or data clearing occurred.

## Current main gates, serial execution

Execution interval: 2026-10-03 09:39:54–09:41:39 Asia/Shanghai (raw receipts use UTC). Every gate ran serially on the actual clean main baseline, with actual stdout/stderr and exit codes retained under `.release-work/phase8b-rc-20261003/main-gates/`.

| Gate | Result |
| --- | --- |
| `npm test` | PASS; 655 tests / 62 files |
| `npm run lint` | PASS; exit 0 |
| `npm run typecheck` | PASS; exit 0 |
| `npm run build` | PASS; exit 0 |
| `npm run build:mobile` | PASS; exit 0 |
| `npm run android:debug` | PASS; exit 0; Debug verification output only |
| `git diff --check` | PASS; exit 0 |
| `npm ls --depth=0` | PASS; exit 0 |
| `node scripts/check-local-images.mjs` | PASS; exit 0 |
| Root full `npm audit --json` | **FAIL; exit 1; 8 High affected-package entries** |
| Root omit-dev audit | NOT RUN — stopped at the first finding |
| Isolated tooling full / omit-dev audits | NOT RUN — stopped at the first finding |
| Separate signing/governance CLI run | NOT RUN after stop; those suites are included in the successful full test run |

The original failing `audit-root-full.log` and serial `GATES.json` receipt are retained; no historical 8B-R3 audit result is relabeled as a current PASS. Build warnings (bundle size, flatDir and Gradle deprecations) remain warnings, not the RC blocking cause.

## Audit blocker — exact meaning and scope

The eight affected-package entries stem from **one direct advisory** on installed `braces@3.0.3`: [GHSA-vfj7-8cjw-p6xm / CVE-2026-93687](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), deeply nested pattern stack-exhaustion denial of service. They are not eight independent vulnerabilities. npm reports High, 0 Critical, and `fixAvailable=false`. The GitHub advisory, consulted read-only on 2026-10-03, lists affected versions `<=3.0.3` and no patched version; it shows an update on 2026-10-02. No inference is made that a routine package upgrade is already a verified remedy.

Actual readonly `npm ls` paths:

```text
eslint-config-next@16.3.6
→ @next/eslint-plugin-next@16.3.6
→ fast-glob@3.3.1
→ micromatch@4.0.8
→ braces@3.0.3

vinext@0.0.50
→ vite-plugin-commonjs@0.10.4
→ vite-plugin-dynamic-import@1.6.0
→ fast-glob@3.3.3
→ micromatch@4.0.8 (deduped)
→ braces@3.0.3
```

Affected entries: braces, micromatch, fast-glob, @next/eslint-plugin-next, eslint-config-next, vite-plugin-dynamic-import, vite-plugin-commonjs, vinext. Package counts and audit advisory counts are kept distinct. Actual exploitation/runtime exposure was not established by this limited dependency-path inspection; dev classification is not an automatic waiver, and no claim that the APK itself is remotely exploitable is made.

The 8B-R3 zero-finding result remains a historical receipt. Current audit is freshly queried and fails even though package/lock/source are unchanged. No `npm audit fix`, update, override, audit exclusion, severity downgrade or waiver was applied. Dependency remediation requires separate owner direction and verified primary-source evidence.

## Downstream RC stages — not executed

Fresh RC worktree: NOT CREATED. Fresh `npm ci`, installation identity comparisons, fresh full gates/four audits: NOT RUN. Existing node_modules was neither copied nor symlinked. Release build command, mutable Release output, frozen snapshot/copy, APK size/mtime/SHA256: NOT RUN / NOT GENERATED. No old 1.0.59 APK was substituted for the missing current RC.

New RC manifest, independent APK/aapt/apksigner/embedded-provenance cross-check and final `--stable --full --manifest ... --first-stable` preflight: NOT RUN, because no admissible artifact exists. Planned ignored RC verification helpers are not proof of execution. No formal archive/tag/push/GitHub Release/public distribution occurred; existing archives are unchanged.

Exact-artifact device acceptance: PENDING / NOT AVAILABLE; no new artifact exists to accept. Earlier owner-reported same-certificate overlay success remains strategy evidence, not acceptance of a new RC.

## Required next authority and report disposition

RC build is blocked by **AUDIT**, not signing, version or baseline cleanliness. A separately authorized targeted investigation/remediation of the braces dependency chain is needed before restarting this RC workflow from a new actual clean baseline. Any eventual change must retain version/package/signing/scientific contracts, restore all four audit exit-zero gates without force/waiver, and rerun the required clean-main/fresh-checkout process.

This blocked report and current checklist update are left as documentation working changes. The prompt's post-success closeout commit is not made because technical RC build did not complete. Consequently the repository becomes documentation-dirty after this failure report is written; this does not change the fact that the source was clean when the audit failed, or turn the failure into a dirty-source diagnosis. Review/dispose of these documents explicitly before a future clean build.
