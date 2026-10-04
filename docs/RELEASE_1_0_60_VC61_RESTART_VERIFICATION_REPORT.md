# 1.0.60 / vc61 — restarted signed Release candidate verification

2026-10-04 (Asia/Shanghai). **VERIFIED SIGNED RELEASE CANDIDATE / STANDING EXCEPTION VALID / READY FOR EXACT-ARTIFACT DEVICE ACCEPTANCE.** Not a new accepted Local Stable yet; no public distribution.

## Baseline and scope

Owner explicitly requested restarting the 1.0.60/vc61 Release workflow after Governance v2 PASS. Start HEAD `e0964a3f2834b21cea9b0ad380bb1b3898610eb4`, clean known source, executable SHA256 `74e53fbbd96713edfa019649b7f63881951efe0c5e8f76bb27ac34226ddd2828` (electrocatalysis-source-v2-lf). This run did not modify executable source, dependencies/locks, patch/suite, science, UI, schema, version or signing policy. It did not reuse the earlier interrupted release or older fresh receipts.

Prior verified Release manifest: `outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/RELEASE_MANIFEST.json`; real signed artifact/provenance/lineage independently verified. New 1.0.60/vc61 increases both values from 1.0.59/vc60; `firstStable=false` and previousStable points to exact SHA `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`, never a historical Debug baseline.

## Current and independent fresh engineering

| Gate | Main | Independent fresh | Artifact-aware Stable full |
| --- | --- | --- | --- |
| Tests | exit 0 / 790 tests / 66 files | exit 0 / 790 tests / 66 files | exit 0 / 790 tests / 66 files |
| lint / typecheck | each 0 | each 0 | each 0 |
| Web / mobile build | each 0 | each 0 | each 0 |
| Android Debug | 0 | 0 | 0 |
| diff-check | 0 | 0 | 0 |
| npm ls / actual Worker local-image harness | each 0 | each 0 | not repeated; covered by current/fresh runs |
| Security governance | CONDITIONAL PASS | CONDITIONAL PASS | CONDITIONAL PASS |

The independent detached checkout was newly created at the same HEAD. Actual `npm ci --include=dev --fetch-timeout=30000 --fetch-retries=1 --no-fund` exit 0; postinstall applied the deterministic patch and isolated tooling installation. Installed node_modules were independent, not copied/symlinked from main. Only ignored SDK local.properties was copied for the fresh Android build. Source digest and Git identity matched main and remained clean. Full fresh engineering does not merely substitute the smaller fresh security suite.

SDK/build environment: Windows, Temurin OpenJDK 21.0.12.1, Node 24.18.0, npm 11.16.0, Gradle wrapper 8.14.3, compile/target SDK 36, min SDK 24. Existing >500 kB bundle/Gradle flatDir/deprecation warnings were retained, not mislabeled as fixed or used to waive gates. No CI or cloud deployment result is claimed.

## Newly executed live audits and standing approval

Every main/fresh/pre-manifest/artifact verification actually reran all four audits and the live standing validator. Results stayed:

| Audit | Actual exit | Findings/advisories |
| --- | --- | --- |
| root full | 1 | 8 High affected package entries, only GHSA-vfj7-8cjw-p6xm |
| root omit-dev | 0 | zero |
| tooling full | 0 | zero |
| tooling omit-dev | 0 | zero |

This is not npm audit clean. Live GitHub advisory semantics, npm latest 3.0.3/no official patched version, exact base integrity/propagation/graph/spec/script/five postimages/aggregate/32-test suite and new policy identity matched. Each actual conditional use created a new independent clean security checkout, npm ci, installed-byte checks, 32 current/fresh security tests and source/commit-bound receipt. No stale receipt or cached endpoint fallback was supplied.

Standing mode `standing-security-identity`, policyVersion 2, owner project/1.x scope active; policy SHA256 `8d76e711336bf21ac50cb215badca5238ccb28c22068320a5fe9432faadc72d9`. Exact patch/security facts are unchanged from the [standing decision](BRACES_STANDING_VERIFIED_BACKPORT_EXCEPTION_DECISION.md).

## Signed artifact and exact manifest

Old-key wrapper readiness passed. Genuine `assembleRelease` succeeded with `buildTypes.release → signingConfigs.release`, `debuggable=false`. Verified applicationId `cn.minc.electrocatalysislab`, versionName 1.0.60/versionCode 61, signature API 36 approved certificate `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`, legacy-continuity, rotation deferred; no RSA candidate/key regeneration.

| Identity | Value |
| --- | --- |
| Exact APK SHA256 | 25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d |
| APK bytes | 3,598,363 |
| Build ID | 1.0.60-vc61-e0964a3f2834-clean-74e53fbbd96713ed-mobile-20261004133815247 |
| Embedded build time | 2026-10-04T13:38:15.247Z (21:38:15 Asia/Shanghai) |
| Embedded source/Git | 74e53fbb… / e0964a3… / clean known |
| Original new manifest byte SHA256 | 571628438d5c686147b1da8de6e0db197778593eed619ed2d8a741e19547e6c0 |
| Schemas/scientific identifiers | DB 6; backupSchema/backup/record 1; ammonia-v1/oxime-v1; electrocatalysis-core-v1 |

APK bytes were frozen before generating the new manifest and rerunning `--stable --full --manifest ... --previous ...`. The generator ran current live standing validation. Independent checks compared APK/aapt, embedded bytes, current source/Git/versions/schema/formula/calculation identities, crypto signer, exact manifest SHA and prior actual Release lineage. Artifact-aware **mode=stable** full preflight returned `ok=true`, no errors, every engineering gate exit 0 and genuine conditional security approval. Frozen APK SHA did not change when its full preflight regenerated the unrelated mutable Debug output.

## Unified delivery and evidence

Unified APK copy and sidecars reside together at:

`D:/GPT/projects/electrocatalysis-lab/outputs/apk/release-history/1.0.60-vc61-e0964a3f2834-clean-74e53fbbd96713ed-mobile-20261004133815247--25ae2c9685a0/`

- `ElectrocatalysisLab-1.0.60-vc61-release-25ae2c9685a0.apk`
- `RELEASE_MANIFEST.json` (byte-identical original new manifest; apkFile faithfully retains its original frozen path)
- `BUILD_PROVENANCE.json`, `SIGNATURE_VERIFICATION.json`, `INDEPENDENT_ARTIFACT_VERIFICATION.json`
- `DELIVERY_RECORD.json`, `RELEASE_CANDIDATE_STATUS.json`

The existing collector classifies all non-authority Release packages into `release-history`; this current package is explicitly identified as the latest **verified, device-pending Release candidate** by `outputs/apk/LATEST_RELEASE_CANDIDATE.json`, the front of `outputs/apk/INDEX.md` and its status sidecar. Folder bucket is not Stable promotion or a statement that this newly built package is superseded. Do not install the separate latest Debug when accepting this exact Release.

Mutable Gradle output, frozen candidate, and unified delivery copy were hash-matched. Frozen original: `.release-work/release-1.0.60-vc61-20261004/frozen/ElectrocatalysisLab-1.0.60-vc61-release-25ae2c9685a0.apk`; preserve it because the actual manifest references it. No prior APK/archive was deleted.

All orchestration/logs/receipts: `.release-work/release-1.0.60-vc61-20261004/` (`RESULT.json`, main-full/fresh-full/artifact-stable-full JSON/logs, install/readiness/release/manifest logs, fresh identity and mirrored fresh evidence). Main live receipt: `.release-work/security-exception-ifwfBX/`; fresh receipt original `.release-work/security-exception-Fcn4aP/` is mirrored beneath phase `fresh-evidence/`; artifact full current receipt: `.release-work/security-exception-d7bLIC/`. Raw audit directories are retained or mirrored with their complete original stdout/stderr.

## Transient operation failures and recovery

After fresh full validation succeeded, Git's owned temporary checkout removal returned exit 255 (`Filename too long`), leaving a partial temporary tree. Its before-cleanup clean identity and all verification evidence had already been saved. Native PowerShell removed only exact owned `D:/GPT/projects/.electro-release-1.0.60-vc61-4EpJjm` after resolved-boundary/reparse/receipt checks; target absence verified. Source/Git remained identical, so this run continued its newly validated baseline, not an older interrupted release. Original FAILURE.json/failed exit/log retained; CLEANUP_RECOVERY.json records the correction.

Initial Release launcher returned exit 1 before invoking Gradle because PowerShell interpreted Gradle `-p` as an ambiguous wrapper parameter. Retry used the existing wrapper from Android cwd without that flag, returned exit 0 and created the genuine Release above. Both logs/exit receipts remain. No source/policy or signing-gate weakening was used to repair these local orchestration issues. Failed invocations are not falsely counted as PASS; the actual final engineering/build/artifact checks passed.

## Final authority and pending acceptance

Original accepted Local Stable remains **1.0.59/vc60**, SHA256 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`; old manifest SHA `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0` and archive bytes unchanged. No new Stable archive, tag, push, GitHub Release or public distribution. Offline recovery stays **PENDING / NOT VERIFIED**; no public/immutable readiness claim.

This exact new SHA256 has **DEVICE ACCEPTANCE PENDING**. Owner should install without uninstall/data clear, confirm 1.0.60/vc61, retained experiments/curves/electrolytes/templates/settings, Calculate/new save/Records/Insights and absence of new errors, then report acceptance for this exact hash. Previously accepted Debug or 1.0.59 Release is not substituted. Only a subsequent exact-artifact acceptance/authorized local closeout can replace Stable authority.

Report/index/checklist are docs-only closeout; they do not rebuild or alter this frozen artifact. Tested build identity stays e0964a3, not a subsequent documentation commit.
