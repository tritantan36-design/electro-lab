# Phase 8B pre-bump governance and signing report

2026-10-02 · **BLOCKED — RELEASE SIGNING NOT READY / STABLE AUDIT POLICY / PREVIOUS LINEAGE UNVERIFIED**。

**NOT READY FOR PHASE 8C.** Stopped before changing version, creating a version commit or building a Release Candidate. The user authorized Phase 8B, but its explicit pre-bump prerequisites are not satisfied; none were bypassed.

## Verified starting source baseline

| Item | Actual result |
| --- | --- |
| Starting / current HEAD | `24d08964660e70b1e8025f0eddbfecc206d7bfdf` |
| HEAD title | docs: record clean baseline commit verification |
| Parent | `c4468fb2186f001381a0411b297962f40b88f608` |
| Earlier parents | `3732b668400b35985622c05705c799131d3462a4` → `9606ba173a378f8e116b1251c2142fc304868974` → `2a0916408c491b61c56ae74da5985911d13274fb` |
| Initial working tree / index | clean / empty; actual status and cached name-status empty |
| Initial diff-check | exit0 |
| Digest semantics | electrocatalysis-source-v2-lf |
| Actual starting source SHA256 | `88163f1a13a44acbb4ffc772724095dcb415a22b1cf96aa2c90209a2086826bd`; equals verified 8A-C baseline |
| Canonical version | src/config/appMeta.ts: **1.0.58 / vc59**, unchanged |
| Package version | 0.1.0 private tooling/scaffolding; not app authority |
| Authorized target, not executed | 1.0.59 / vc60 |

`git rev-parse`, log5, status, diff-check, cached name-status, actual `readGit`/sourceDigest/readVersions were executed independently. No inferred HEAD from a historical report.

## Governance and previous authoritative manifest

`docs/RELEASE_GOVERNANCE.md` was fully reread. Stable requires clean known Git, both version fields strictly increasing against an owner-reviewed previous manifest, signed non-debuggable Release artifact, actual embedded/manifest/source/signature agreement, full gates and both audits succeeding. There is no implicit first-release bypass or automatic Low/Moderate waiver. Archive/tag/push/distribution are separate Phase 8C boundaries.

Inspected manifest JSON candidates in `.release-work`, `docs/releases` and `outputs`, plus tracked historical release reports. The available DEBUG_MANIFEST, PHASE7G/H/J_DEBUG_MANIFEST and PHASE8AC_FIXED_DEBUG_MANIFEST all declare **buildType=debug / debuggable=true**. Historical 1.0.56/57/58 build documentation also describes Debug identity. No owner-reviewed previous authoritative release/version-baseline manifest was identified in this scoped inspection.

**Previous lineage: UNVERIFIED.** No Debug sidecar, APK filename or outputs folder name was silently promoted to an authoritative previous baseline. This does not assert that no private external manifest exists; its location and owner review must be supplied before proceeding.

## Release signing readiness (no secrets exposed)

Read Android Gradle wiring locally and report only availability, not secret values. Balanced block inspection distinguishes `signingConfigs` from unrelated `buildTypes.release` so a release build-type declaration is not mistaken for a release signing configuration.

| Check | Actual result |
| --- | --- |
| Release signing config available | **NO** |
| buildTypes.release wired to signingConfigs.release | **NO** |
| Release alias configured | **NO** |
| Release credential-loading mechanism | **NONE CONFIGURED** |
| Release keystore accessible | **NOT VERIFIABLE**, no configured Release reference |
| Configured signing identity found | standard Android Debug only |
| Signing material tracked/staged | none |

No keystore content, password, private key or alias value printed; only standard Debug-key existence was checked. No Debug key reused, no new long-lived Release identity generated, no signing config added. **STOP BEFORE VERSION BUMP** as required by Part C §9.

## Current dependency / Stable audit decision

Both audits actually reran against the locked current project with the existing local npm cache; no install/update/audit fix.

| Command | Exit | Low | Moderate | High | Critical |
| --- | ---: | ---: | ---: | ---: | ---: |
| npm audit --json | **1** | 1 | 7 | 0 | 0 |
| npm audit --omit=dev --json | 0 | 0 | 0 | 0 | 0 |

The eight counts are propagated package entries, not eight distinct advisory URLs. Classification from actual npm audit and dependency evidence:

| Advisory / affected chain | Classification / boundary |
| --- | --- |
| @babel/core, Low, sourceMappingURL file-read advisory | build/tool dependency; Low remains a finding |
| @vitest/mocker + vitest, Moderate redirect-mock path traversal/file read | test framework chain; two propagated package entries, not two independent URL advisories |
| esbuild → @esbuild-kit/core-utils → @esbuild-kit/esm-loader → drizzle-kit, Moderate dev-server request exposure | four propagated entries under database tooling; npm's proposed drizzle-kit 0.18.1 change is marked SemVerMajor, not authorized or applied |
| fflate 0.7.4, Moderate malformed ZIP64 infinite loop | npm explain confirms vinext → @vercel/og → satori → @shuding/opentype.js → fflate; top-level dev graph does not prove exclusion from Worker/SSR. Separate write-excel-file fflate0.8.3 is a different installed instance |

High/Critical=0 and omit-dev=0 do **not** waive Stable full audit exit1. Governance explicitly requires both audits to succeed in Stable mode; therefore **STABLE AUDIT POLICY BLOCKED**. No threshold/policy downgrade, risky downgrade, override or broad upgrade was attempted. Raw audit JSON is retained in ignored `.release-work/PHASE8B_PREBUMP_CHECKS.json`.

Recommended authorized follow-up: separately scope remediation to the actual advisory chains, preserve package/lock consistency and regression/image/Worker gates, and rerun full/production audit. Do not use npm audit fix/force or assume every devDependency has no runtime exposure.

## CLI and tooling capability checks

Read-only structural diagnostic `npm run release:check -- --stable` returned **exit1** with:

```text
Stable requires --full quality gates
Stable requires --manifest
Stable requires verified --previous release manifest (no automatic first-release bypass)
```

This intentionally incomplete diagnostic did not run full gates or certify a candidate; actual stable audit blocking follows the fully read policy/current audit results. No fake --previous or Release manifest was provided to force a pass.

`release-manifest.mjs` currently only accepts Debug verification artifacts and rejects non-debuggable APKs. `release-preflight.mjs` already checks actual signatures with apksigner for Stable, but the helper lacks signed-Release manifest/certificate-lineage support. The Phase 8B narrow scripts/tests/governance tooling branch is authorized conditionally; it is **deferred** until the pre-bump signing/lineage/audit prerequisites are resolved, rather than doing implementation after STOP.

## Unexecuted steps and final state

| Required later step | Result |
| --- | --- |
| version bump diff / version commit | NOT EXECUTED / NONE |
| post-bump digest | N/A; version remains1.0.58/vc59, baseline source digest unchanged |
| fresh Release worktree / npm ci / fresh full gates | NOT RUN in 8B; 8A-C historical verification not relabeled8B |
| actual full Stable preflight with previous + candidate | NOT RUN; prerequisites blocked |
| signed Release build / APK path | NOT RUN / NONE |
| candidate version/vc / debuggable / apksigner / certificate fingerprint | N/A, no Release Candidate exists |
| candidate provenance / schema/formula invariant validation | NOT RUN against a new APK; no scientific/schema change |
| candidate APK size/SHA256 | NONE |
| new RC manifest / cross-check | NOT CREATED / NOT RUN |
| Stable checklist READY FOR PHASE8C update | NOT PERFORMED; existing8A-C/source-ready state preserved |

HEAD and index unchanged. Main was clean throughout diagnostic checks; creating this required report leaves **only this report untracked**. No version/product/package/lock/Gradle/tool source changes or Git commit; no claim of final working-tree cleanliness after adding the report. No secret/config or signing file created.

To continue, supply securely configured Release signing references/credential-loading mechanism (not passwords in chat), identify an owner-reviewed authoritative previous manifest, and separately authorize targeted dependency remediation. If there has never been an authoritative prior release, that lineage/governance decision requires explicit owner direction; no first-release exception is invented here.

**NOT READY FOR PHASE 8C.** Main blocker categories: **SIGNING / AUDIT POLICY / MANIFEST LINEAGE**.

**No version bump. No signed Release Candidate. No archive. No tag. No push. No GitHub Release. No distribution. No real-device final acceptance claim.**
