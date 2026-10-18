# 1.0.62 / vc63 Release Candidate Preparation — Execution Journal

Current2026-10-18: **EXACT SIGNED RELEASE RC VERIFIED / READY FOR OWNER DEVICE ACCEPTANCE / AGGREGATE DELIVERY INDEX BLOCKED (RC62-DELIVERY-01)**. See sections15–20. This is not Stable promotion or an unqualified all-delivery PASS. Sections1–14 below retain the2026-10-17 failed attempt before separately authorized version-expectation repair.

2026-10-17 · **RC62-VERSION-01 / NO RELEASE APK / NOT STABLE**.

## 1. Executive Summary

Owner-authorized RC62-TEST-01 investigation resolved the watcher-scope root cause without changing original browser assertions/timeouts/concurrency. Clean pre-version full gates passed; only then resumed the earlier authorized RC workflow. New version test gate failed for an independently stale literal expectation. Original release prompt requires STOP, not incidental fix-and-continue.

## 2. Pre-Release Audit Decision

[Audit section17](1_0_62_VC63_PRE_RELEASE_FULL_AUDIT.md#17-clean-resumed-audit--pre-release-audit-pass): PASS on clean13341ef / source0acbbcd2. New75-file/945-test full PASS, lint/typecheck/diff/Web/Mobile/sync/Android Debug PASS; fresh security CONDITIONAL PASS, legacy signer readiness PASS. Protected106 files unchanged at that point. Dated original FAIL records remain intact.

## 3. Version Identity

Version-only precise commit `2f358d1df8e68e5295a392d1f5fe1e55bf1766b3`: canonical src/config/appMeta.ts1.0.62/vc63; formula unchanged. Package remains cn.minc.electrocatalysislab; private tooling package0.1.0 and all dependencies/locks unchanged. No reset/revert of this authorized version was performed.

## 4. Source Identity

RC_SOURCE_HEAD `2f358d1df8e68e5295a392d1f5fe1e55bf1766b3`, clean at gate start. RC_SOURCE_DIGEST `56bba963d22dd0909ca2c04600fb4c8b66cb7ec758ecf0df335b3393fff993ee` (electrocatalysis-source-v2-lf). This is a prospective source freeze, **not an APK build provenance**. Later docs-only closeout does not change this source digest or manufacture a build identity.

## 5. Functional Gates — FAIL / STOP

`npm test -- --maxWorkers=2`: exit1, 75 files (74 PASS / 1 FAIL), 945 tests (944 PASS / 1 FAIL), start2026-10-17 11:42:56, 91.52s. Full stdout/stderr `outputs/rc62-test-01/rc-full-tests.log`. All four original RC62-TEST-01 browser cases PASS in this run too; no retry/skip/timeout/assertion change.

Failure: `Phase 7F release governance > canonical appMeta, real Android source reference and package/lock metadata align`, src/tests/releaseGovernance.test.ts:42:

```text
expect(versions).toMatchObject({ appVersion: '1.0.61', versionCode: 62 });
Actual: appVersion '1.0.62', versionCode 63
```

Root cause RC62-VERSION-01: the test binds the canonical metadata assertion to the previous release number. readVersions reads the correct authorized appMeta; actual Android Gradle configuration independently reads that same source. Failure is not evidence of metadata drift or a scientific/browser regression. It still is a mandatory failed gate, not PASS. Existing assertion has NOT been modified. Subsequent lint/typecheck/build/sync/Debug commands were fail-fast and **NOT RUN on the bumped version**.

## 6. Security Gates

New bumped-version security NOT RUN after test failure. Pre-version clean13341ef security evidence `.release-work/security-exception-vXiCij/RESULT.json` remains correctly CONDITIONAL PASS (rootFull exit1/single permitted advisory/8High entries; others exit0/zero; independent install/current+fresh32 PASS). It cannot certify a yet-unbuilt bumped Release. Policy/patch/suite/graph fingerprints unchanged.

## 7. Signing

Legacy readiness passed on pre-version clean baseline. No new Release signing after failure; inactive RSA untouched, no new key, no signing-policy/credential changes. A future exact APK must still undergo actual signer comparison.

## 8. Release Build

NOT RUN. No assembleRelease, re-sign, rebuilt Stable or new RC APK.

## 9. APK / Manifest Identity

New RC APK SHA256 / size / manifest SHA256 / buildId / debuggable: **NOT AVAILABLE — artifact not built**. Do not fill these from the pre-version Debug or prior Stable.

## 10. RC Archive

NOT CREATED. No new release-history entry, RC delivery manifest/index or rewritten Stable pointer. Investigation/failed gate evidence remains outputs/rc62-test-01 and tracked reports; no evidence cleanup.

## 11. Stable Boundary

Local Stable stays1.0.61/vc62 / APK `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`, manifest `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`. All106 originally protected files rehashed after failure: only authorized src/config/appMeta.ts changed; the remaining105, including archives/authority/LATEST_STABLE/locks/policies, unchanged.

## 12. Owner Acceptance Instructions

No new RC to install. Prior Debug content acceptance and frozen Stable device PASS retain their original exact-artifact scope. No new device acceptance claimed.

## 13. Stopping Point / Narrow Recommendation

STOP at post-bump full test. Request separate authorization to synchronize only this test's expected version pair to the already authorized1.0.62/vc63, keeping strict equality, all other assertions/negative cases/timeouts/concurrency unchanged. After exact commit, restart new clean full gates and fresh security/signing before any Release build. Do not remove the assertion, relax the gate, change backport policy or hide the fail by reverting the version. No automatic additional code fix under the browser-only repair scope.

## 14. Final Verdict

**BROWSER TIMEOUT REMEDIATION PASS / PRE-VERSION FULL GATES PASS / VERSION BUMP COMMITTED / NEW-VERSION TEST FAIL / RC PREPARATION BLOCKED / NO RC / NO PROMOTION**.

Offline recovery remains DEFERRED/PENDING/NOT VERIFIED. No tag/push/GitHub Release/public or immutable distribution readiness. Local docs-only commits do not replace frozen Stable authority.

## 15. 2026-10-18 Current result — exact RC verified

Owner separately authorized minimal RC62-VERSION-01 repair and all new gates. Only one existing expectation's version pair changed to authorized1.0.62/vc63, without removing/weakening it. [Contract report](RC62_VERSION_01_CONTRACT_ALIGNMENT_REPORT.md) records the historical no-bump sentinel and why the owner's independence-preserving fallback was chosen over same-source self-comparison. Original FAIL logs/records above remain historical evidence, not current status.

| Identity | Actual verified value |
| --- | --- |
| Version / package | 1.0.62 / vc63 / cn.minc.electrocatalysislab |
| Frozen build HEAD | `033a9fc77dc34a979d02df072bb95fde47977590` — clean |
| Source SHA256 | `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66` |
| Digest format | electrocatalysis-source-v2-lf |
| Build ID | `1.0.62-vc63-033a9fc77dc3-clean-8bd564c5a0902d83-mobile-20261017035213807` |
| Embedded build time | 2026-10-17T03:52:13.807Z; verification resumed2026-10-18 without rebuild/resign |
| APK bytes / SHA256 | 3605247 / `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` |
| Canonical manifest SHA256 | `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf` |
| Build type / debuggable | Release / false |
| Actual API36 certificate SHA256 | `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094` |
| Signing / rotation | legacy-continuity / deferred; inactive RSA not enabled |
| DB / backup schema / backupVersion / record schema | 6 / 1 / 1 / 1 |
| Formula / calculations | electrocatalysis-core-v1 / ammonia-v1 / oxime-v1 |

Archive directory:

`D:/GPT/projects/electrocatalysis-lab/outputs/apk/release-history/1.0.62-vc63-033a9fc77dc3-clean-8bd564c5a0902d83-mobile-20261017035213807--532e754db47d/`

Files there: `ElectrocatalysisLab-1.0.62-vc63-release-532e754db47d.apk`, canonical `RELEASE_MANIFEST.json`, original `BUILD_PROVENANCE.json`, `RC_COPY_VERIFICATION.json`, `ARTIFACT_VERIFICATION.json`, official `FULL_PREFLIGHT_RESULT.json`, tool-generated `DELIVERY_RECORD.json`. APK built/archived bytes match exactly; the delivery record is inventory, not promotion. Direct links: [APK](../outputs/apk/release-history/1.0.62-vc63-033a9fc77dc3-clean-8bd564c5a0902d83-mobile-20261017035213807--532e754db47d/ElectrocatalysisLab-1.0.62-vc63-release-532e754db47d.apk), [manifest](../outputs/apk/release-history/1.0.62-vc63-033a9fc77dc3-clean-8bd564c5a0902d83-mobile-20261017035213807--532e754db47d/RELEASE_MANIFEST.json).

## 16. New functional / build / signing gates

Raw stdout/stderr `outputs/rc62-version-01/`:

- Targeted27/27 PASS; clean post-repair full75 files/945 PASS89.58s, original maxWorkers=2. lint/typecheck/diff/Web/Mobile/Capacitor sync/Android Debug all exit0.
- Existing old-signature wrapper readiness PASS; corrected-directory clean assembleRelease BUILD SUCCESSFUL1m7s/252tasks. Initial PowerShell -p binding error did not reach Gradle; its failure log remains, not disguised as build PASS.
- Actual aapt/apksigner/embedded provenance checked version, applicationId, debuggable=false, source/commit/build ID and approved legacy certificate. Package/signer unchanged and63>62 permits upgrade compatibility preparation, but no new device installation is claimed.
- Official artifact-aware `release:check -- --stable --full --manifest <new manifest> --previous <original current Stable manifest>` exit0, ok=true/errors=[]; all six canonical engineering gates and diff-check exit0. Full75 files/945 PASS again93.17s, Debug32s. Supported process VITEST_MAX_WORKERS=2 keeps original concurrency. Strict-verifier mode stable is not a promotion action.
- Existing chunk>500k, route Unknown/plugin timing, flatDir, Gradle deprecation and native dependency compiler warnings remain in raw logs; no limits, checks or dependency versions were changed to hide them.

## 17. Fresh security — CONDITIONAL PASS only

Pre-build `.release-work/security-exception-kBBxK2`, canonical manifest generation `.release-work/security-exception-rklAUf`, final official preflight `.release-work/preflight-audits-IpdcKd` and `.release-work/security-exception-uRCwJw`. New live advisory/registry, independent npm ci/postinstall, exact patch/spec/postimages/graph/suite identity and current/fresh32 security regressions passed on033a9fc/source8bd564c5. No old receipt substituted.

Actual rootFull exit1 / onlyGHSA-vfj7-8cjw-p6xm /8High affected entries; root omit-dev and both tooling audits exit0/zero. Standing policy revalidated, unchanged: **CONDITIONAL PASS under current verified-backport policy**, not audit clean/zero vulnerabilities. Final applicability and audit mapping match the canonical sidecar. New RSA/lineage/security policy unchanged.

## 18. Previous-artifact path compatibility and preservation

Original1.0.61 Stable manifest still names its historical .release-work/.../frozen APK path, whose duplicate had been cleaned. Canonical authority independently verified the retained original outputs/releases APK with the exact same37936e2d… hash. The unmodified previous-artifact verifier initially rejected the missing historical path. Rather than rewriting frozen manifest/authority or weakening a check, only those verified original bytes were temporarily restored to that exact project-internal path; all existing aapt/hash/size/embedded/signature checks then passed. The created alias alone was checked and removed after successful full validation; canonical original remains intact and can reproduce the alias. Restoration/removal receipts and failed generator log retained. Future reuse of the old manifest requires the same verified-path materialization; that legacy path dependency is not silently repaired by a new governance rule.

106 originally protected files rehashed: only authorized appMeta version differs; the other105, including Stable archives/manifest/authority/LATEST_STABLE, locks, security/signing/release policies and old delivery evidence, remain byte-identical. New RC files and temporary new Debug build artifacts are not retroactively old protected inputs. No historical record, FAIL, source SHA or acceptance was rewritten.

## 19. Aggregate delivery index — RC62-DELIVERY-01 BLOCKED

The unchanged canonical collector did create this RC's DELIVERY_RECORD.json and verified its bytes/signature, then exited1 on an older Debug73d65153 receipt: stored deviceAcceptance `PENDING / NOT VERIFIED`, expected `NOT CLAIMED`. Existing immutable-record comparison rejects the difference. Its old gitDirty/stableStatus fields remain as originally recorded; no forgery or new APK corruption inferred.

No forced overwrite, status rewrite, normalization, old-file hiding or collector-source change was performed. Global outputs/apk/INDEX.md, CATALOG.json and LATEST_DEBUG.json were not updated by the failed run and retain older content; do not call them current for this RC. Failure output: outputs/rc62-version-01/delivery-collection.log. Use the exact archive/manifest links above. RC artifact verification PASS is independent of this aggregate-index failure; overall delivery collection/preparation must not be described as an unqualified PASS. Separate authorization is needed for a compatibility repair preserving old receipts, identity checks and negative cases. No rebuild/resign is needed for that repair.

## 20. Stopping point / Owner exact-artifact acceptance

**EXACT SIGNED RELEASE RC VERIFIED / PATCHED-DEPENDENCY EXCEPTION VALID / READY FOR OWNER DEVICE ACCEPTANCE / AGGREGATE DELIVERY INDEX BLOCKED / NOT STABLE.**

Owner acceptance must reference APK SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`: overlay current1.0.61 without uninstall/clearing data, confirm1.0.62/vc63, retained records/curves/templates, Calculate/Records/Insights/Settings/Experiment Quick Reference/Back and agreed backup/restore smoke. Prior Debug/Stable PASS cannot certify this new APK. A subsequent explicitly authorized promotion must reuse the accepted exact bytes without rebuild/resign.

Current Local Stable remains1.0.61/vc62 / APK37936e2d… / original manifest0a89829f…; no authority or mirror change, promotion, tag, push, GitHub Release or public distribution. Offline recovery staysPENDING/NOT VERIFIED; public/immutable distribution readiness not claimed. Source-bearing build commit stays033a9fc; later local docs-only closeout HEAD is distinct, source digest unchanged, and is not substituted into APK provenance.
