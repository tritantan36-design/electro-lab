# 1.0.62 / vc63 Release Candidate Preparation — BLOCKED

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
