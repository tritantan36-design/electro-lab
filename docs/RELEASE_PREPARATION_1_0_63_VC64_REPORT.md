# 1.0.63 / vc64 Release RC preparation

2026-10-21 · **BLOCKED / NO RELEASE RC / NOT PROMOTED**.

## Authorization and frozen source

Owner replied “按照流程升级” to the proposed 1.0.63/vc64 precise version commit, complete verification and legacy-signed Release RC workflow. This is not exact Release device acceptance, dependency/security-policy modification, or permission to promote a Debug APK.

- Starting clean commit: `f30a0a557022a41dd5f2cd3daaba5c5277ba43f6`.
- Exact version-only commit: `afb037ce214677669d0b214cfb539065cc78d0f8`.
- Canonical appMeta: 1.0.63 / vc64; formula unchanged. Private tooling package remains 0.1.0; dependencies, two locks, signing, schemas and scientific/data/UI logic unchanged.
- Frozen executable source: `6b861ec16fea923a060c1b8134ecd52241ed677d8d7009426e36401ffb92e6e6`, `electrocatalysis-source-v2-lf`. Both main and fresh clean at this commit/source.
- Evidence root: `outputs/rc-1.0.63-vc64-20261021/`; prospective plan is `PLAN.md`. No APK build identity is inferred from this source freeze.

The supplemental snapshot helper initially rejected the authorized version change because its protection comparison did not distinguish that change; its diagnostic is retained in `GUARD_STARTUP_DIAGNOSTIC.md`. Only the exact appMeta path/hash was then permitted and recorded. No project gate/policy or historical receipt was changed.

## Actual gates

| Gate | Result |
| --- | --- |
| New-candidate doctor, independent target 1.0.63/vc64 | PASS; diagnostic, not certification |
| Actual locked project Chromium launch | PASS |
| Existing legacy private-key readiness | PASS; no RSA activation or credential change |
| Main canonical full | 99 files / 1276 tests PASS, zero skips, 161.19s |
| Main lint/typecheck/Web/Mobile/sync/Android Debug/diff | PASS |
| Main current four audits + live/fresh security | **FAIL CLOSED**, despite engineering gates passing |
| Independent fresh npm ci/postinstall and project Chromium install | PASS; byte-identical two locks/source/commit |
| Fresh canonical full | **98 files PASS / 1 FAIL; 1275 tests PASS / 1 FAIL**, zero skips, 154.43s |
| Fresh lint/typecheck/Web/Mobile/Android Debug | NOT RUN after test fail (fail-fast quality chain) |
| Fresh current four audits + live/fresh security | **FAIL CLOSED**; official preflight still collected this evidence after quality failure |
| Fresh isolated lifecycle file, unchanged default timeout/assertions | 71/71 PASS, 32.89s; diagnostic only, not a replacement for full FAIL |
| assembleRelease / Release manifest / artifact-aware full / RC archive | **NOT RUN** |

`MAIN_FULL.log` has debug-governance process exit0 / top-level ok=true but nested `securityGovernance.ok=false`. That command explicitly does not certify Stable security in Debug mode. The RC plan independently requires security PASS/valid CONDITIONAL PASS, so this result was correctly treated as a release blocker, not an all-gates PASS. `FRESH_FULL.log` exits1. Original failure logs and both results remain intact.

## Security blocker: current Vite findings exceed standing exception

Both new live evaluations report root-full exit1, 9 High affected-package entries and 4 advisory IDs (the package-entry count is not the number or severity of individual advisories). Root omit-dev and both Drizzle audits exit0/zero. The original braces advisory remains; current Vite 8.0.16 additionally matches:

- [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm): launch-editor Windows existence-check bypass, High.
- [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv): Windows command escaping, Moderate.
- [GHSA-r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw): editor CLI flag interpretation, Moderate.

Raw audit identifies the affected Vite range as 8.0.0–8.1.5 and suggests Vite 8.3.4 as an available fix. That suggestion is evidence for a candidate investigation, not proof of compatibility with vinext/Cloudflare/plugins. Current standing exception rejects the new graph with `Findings are not exactly the approved advisory/propagation graph`; `securityException.applied=false`. No exception expansion, fingerprint repinning or audit-zero claim was made. A previous CONDITIONAL PASS cannot authorize these findings.

## Fresh test blocker: default timeout, cause not yet fully established

`src/tests/releaseLifecycle.test.ts:118`, case `rolls back exact snapshots on ordinary failure at write:3, then retries`, took 6716ms and failed with `Test timed out in 5000ms`. Main full had passed the same tests. After the full command completed, the unchanged complete 71-test lifecycle file passed separately in the same fresh checkout.

This establishes a full-run timing failure, not a demonstrated wrong rollback result. Resource contention, Windows filesystem/flush cost, fixture setup, path depth or interference remain hypotheses requiring profiling; this run does not establish which one is the root cause. No timeout/concurrency/assertion change or failed-gate substitution was made. Do not resume RC solely on the isolated PASS.

## Evidence and protection

- Main raw audits: `.release-work/preflight-audits-AfPJcz`; security result: `.release-work/security-exception-gdi21L/RESULT.json`.
- Independent checkout: `.release-work/sf-AnHnZg/checkout`; fresh raw audits `preflight-audits-E0Dgur`, security result `security-exception-sE2hjd/RESULT.json` beneath its `.release-work/`.
- Raw audit/security files copied byte-identically into evidence-root `security-main/` and `security-fresh/`; `BLOCKED_EVIDENCE.json` records each source/file/hash/bytes plus actual result objects and seven independently hash-verified npm archives. The independent engineering checkout and its evidence are retained; no additional cleanup/prune was performed. Existing test/security helpers still remove their own validated temporary fixtures/security checkouts as part of their unchanged normal execution.
- `BEFORE.json`, `FROZEN.json`, `BLOCKED.json` and post-commit `POST_COMMIT.json` preserve protection checks: only the authorized appMeta version delta within the original 102 paths; the other 101 are unchanged. Delivery generation/mirrors, Stable originals/signatures and authority are unchanged. No new Debug/Release collection was run this phase.
- Exact version-only commit plus separate docs-only closeout; final Git status checked clean. Docs-only closeout does not change the frozen executable source digest.

Current Local Stable remains **1.0.62 / vc63**, exact SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`; previous remains **1.0.61 / vc62**, SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`. Latest delivered Debug is still the earlier f30a0a5 / 1.0.62 verification APK, not a 1.0.63 RC. No new manifest/APK/signature/provenance/device PASS exists for 1.0.63.

## Next separately authorized remediation

1. Investigate a narrowly scoped Vite security update and plugin compatibility using official sources and actual dependency graph; preserve braces patch/policy, scientific/data logic and all strict audit/signing gates. Do not run audit fix/force or broaden exceptions.
2. Profile/reproduce the lifecycle timing failure under original 2-worker full configuration and 5000ms timeout; separate fixture/I/O/resource issues from transaction behavior. Optimize only demonstrated cause without reducing rollback/fault-injection/negative assertions. Keep all FAIL evidence.
3. Precisely commit any authorized remediation, freeze a new clean source and restart main/fresh complete gates, current four audits and actual legacy readiness. Only all required PASS/valid original conditional security may proceed to Release build, canonical manifest, artifact-aware full, exact RC freeze and delivery.
4. Owner must manually accept the exact newly generated Release SHA before a separately authorized Stable promotion. Debug acceptance is not transferable.

No Stable rebuild/resign/promotion, tag, push, public distribution or historical cleanup. Offline recovery remains **PENDING / NOT VERIFIED**; historical two-log 2107-byte RETENTION FAIL and 17 missing binary statuses are not rewritten.
