# 1.0.61 / vc62 Release verification

## Authorized scope — 2026-10-08

Owner confirmed version 1.0.61 / vc62, precise commit of current calibration management UI/versioned-editing work, full verification and approved legacy-signature Release build. No tag, push, public release, signing rotation or security-policy changes.

Final status (2026-10-09 Asia/Shanghai): SOURCE COMMITTED / ENGINEERING GATES PASS / SECURITY GOVERNANCE FAIL CLOSED / RELEASE BLOCKED / NOT NEW ACCEPTED STABLE.

Canonical appMeta version only is increased; private tooling package version and scientific formula version remain unchanged. New artifact must receive independent exact-SHA device acceptance; earlier APK acceptance cannot substitute.

Existing accepted Stable authority: `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` (1.0.59 / vc60). Offline recovery remains PENDING / NOT VERIFIED; no public/immutable distribution readiness.

## Verification

Source commit: `12fa7239cd9cb12680f329e9c0920b420889407a`, clean known source digest `5974aab1842eeec9be3dd55612bf3e0447724f98219f076d0579a54cee850148`.

- Precommit regression: 68 files / 816 tests PASS, typecheck/lint/diff-check PASS.
- Clean committed main full: test, lint, typecheck, build, build:mobile, android:debug and diff-check each actual exit 0.
- Approved legacy signing readiness: PASS; no key rotation or signing-policy change.
- Live security validation included an independent clean fresh npm ci/postinstall and 32 security tests PASS, bound to the same commit/source. This is only the security fresh validation, NOT a fresh full engineering validation.

| Actual audit | Exit | Findings |
| --- | --- | --- |
| Root full | 1 | 14 High + 1 Critical affected package entries; 10 distinct advisories |
| Root omit-dev | 1 | 2 High affected entries (`next`, `source-map-js`); 7 distinct advisories |
| Isolated tooling full | 0 | zero |
| Isolated tooling omit-dev | 0 | zero |

Current audit facts have drifted outside the approved braces-only root-full exception. Validator result: `FAIL CLOSED`, `securityException.applied=false`, reason `rootOmitDev must remain exit 0 / zero findings`. Root full also contains unrelated advisories, including Critical `@capacitor/android` (GHSA-rvm3-566m-v7fv). No generic waiver, audit masking, forced override or dependency downgrade was applied.

The debug-governance preflight's engineering `ok=true` is NOT Release approval: its securityGovernance.ok is false. Orchestration explicitly requires BOTH and correctly returned exit 1 before Release.

Evidence retained under `.release-work/release-1.0.61-vc62-20261009/` (main-full.json/log/exit, signing-readiness, STARTING_IDENTITY, FAILURE), raw four audits `.release-work/preflight-audits-NGf264/`, live/fresh security `.release-work/security-exception-8Q1nBu/` (RESULT, fresh-install, fresh-receipt, live advisory, registry, security suite).

## Stopped / pending

No new signed Release APK, frozen candidate, Release manifest, candidate-pointer replacement or Stable archive was produced. Full independent engineering fresh checkout, Release signing/build, artifact-aware Stable full and exact new artifact device acceptance remain NOT EXECUTED. Existing Gradle Release output/candidate pointer still identifies the earlier version, not 1.0.61.

Dependency security remediation requires a separately authorized targeted change and compatibility verification before a newly restarted clean main/fresh Release workflow. No blind `npm audit fix`, major downgrade or expanded exception is authorized by this run.

Accepted 1.0.59 APK hash was independently rechecked and remains exactly `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`. Original Stable authority, existing artifacts/security policy and offline PENDING remain unchanged. No tag/push/public distribution.

## Transient precommit failures

Initial sandbox invocation failed before collecting tests due to EPERM renaming its temporary Vitest cache; rerun in normal local environment ran all tests. The first actual regression run then found one canonical-version expectation still pinned to 1.0.60/vc61 (815 PASS / 1 FAIL). Updating that expected authorized version to 1.0.61/vc62 restored all 816 PASS; no tests, assertions or timeouts were disabled.
