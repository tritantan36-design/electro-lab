# Phase 8B-R release prerequisite remediation report

Date: 2026-10-02. Result: PHASE 8B-R PARTIAL / NOT READY TO RESUME PHASE 8B.

## Baseline and commit scope

Owner authorized committing only the untracked Phase 8B blocker report before remediation. Commit `1bc28e91e56089310fa5e5bbf05eb533dbc9ec07` contains that report alone. Entry worktree/index were clean; normalized executable source digest remained `88163f1a13a44acbb4ffc772724095dcb415a22b1cf96aa2c90209a2086826bd`, matching baseline `24d08964660e70b1e8025f0eddbfecc206d7bfdf`.

- R1 `e10288014525a92609959aa321bf5a24f5779c4c`: signing wiring, ignore rules, redacted checker, six tests and setup/governance docs only.
- R2 `a82dd70e9c229937eeb18a66e5292eea23aa511d`: package.json and lockfile only.
- R3: NOT EXECUTED; owner-approved lineage is absent.

After R1/R2, source digest (`electrocatalysis-source-v2-lf`) is `fdbad665c7ac0bf9bdde121c4adfa37700e5d55410fdb582ad9a577a76918180`. The change is expected from signing/tooling/test/lock inputs, not a scientific calculation or app version change. Closing documentation does not affect this source digest, but does affect Git dirtiness until committed.

## Signing

Initial audit: android/gradle.properties exists and is tracked; android/local.properties exists and is ignored. Root gradle.properties, keystore.properties and android/signing.properties absent. Four named Release environment variables unset. No owner Release key/alias/credential reference identified, and no CI signing provisioning established. Only Debug wiring existed.

Now `signingConfigs.release` exists, `buildTypes.release` explicitly uses it, and environment overrides ignored local properties per field. No Debug fallback. Keys must be external or ignored and untracked; Git/index checks reject staged material. Newly ignored properties paths are documented. No Release password/key/alias was created, printed, committed or staged. Existing Debug configuration was not promoted.

Checker's actual exit: 1, owner signing references/credentials missing. This is the expected blocked result, not a signing PASS. Tests check ignored references, environment priority, local fallback, missing fields/files, ambiguous properties syntax, staged secrets, internal unignored vs external files, redaction and Release wiring. Fixture bytes are explicitly not real keys. Reference validation is not password/certificate validation and cannot detect an arbitrary renamed Debug key; later owner certificate verification is still required.

Gradle `:app:tasks --all` configuration passed. `:app:lintRelease --dry-run` failed closed with the expected redacted missing-key message before any task execution (exit 1). This was a guard-only dry run, not assembleRelease or a Release build. Android assembleDebug passes without Release credentials.

Status: SIGNING CONFIGURATION READY / WAITING FOR OWNER-PROVIDED KEY MATERIAL. See [setup](RELEASE_SIGNING_SETUP.md).

## Lineage

Scoped local manifests identify Debug artifacts; even the historical document named Release Manifest explicitly records dirty Debug output and Debug signing identity. No owner-reviewed authoritative previous Stable was found. Absence in this scope does not prove absence elsewhere.

[First Stable decision](FIRST_STABLE_RELEASE_BASELINE_DECISION.md) is DRAFT / PENDING OWNER APPROVAL. Generic “yes” to remediation is not `FIRST STABLE RELEASE BASELINE APPROVED`. Existing preflight continues to require an authoritative previous manifest; no automatic firstStable bypass, fabricated lineage or Debug reclassification was introduced.

Signed Release manifest/certificate/firstStable tooling remains deferred because lineage and dependency remediation are not fully authorized/resolved. Existing Debug manifest and governance tests remain compatible.

## Dependencies and engineering evidence

See [chain analysis](PHASE_8BR_DEPENDENCY_REMEDIATION.md). Compatible Babel/Vitest/fflate updates remove 1 Low and 3 Moderate package entries. Full audit remains exit 1 with 4 Moderate propagated package entries from the old Drizzle/esbuild chain; production audit is exit 0 / zero. No High/Critical added. No incompatible override, npm audit fix/force, risk waiver or relaxed audit gate.

R1 was validated before and after commit: 59 files / 617 tests, lint, typecheck and diff-check passed. An initial test-fixture environment typing issue was corrected before commit; no outstanding TypeScript error remains. Gradle configuration passed.

R2 was validated with npm ls, test, lint, typecheck, Web/mobile builds, local image harness, both audits and diff-check. Full `release:check -- --full` after R2 additionally passed Android Debug and all six quality gates, with unchanged Git/source state during the run. It correctly recorded full audit exit 1. This first run's Git dirtiness was the untracked decision draft, not hidden or relabeled clean; a final committed clean check is required below.

Existing nonfatal large-chunk, Gradle flatDir/deprecation and Vinext route-classification warnings remain. No real-device validation, CI Android execution or byte-identical APK reproducibility is claimed. Local raw evidence is in ignored `.release-work/PHASE8BR_FULL_PREFLIGHT.log` and `PHASE8BR_RELEASE_GUARD_DRY_RUN.log`.

## Pre-bump readiness / remaining owner decisions

| Requirement | Status |
|---|---|
| Version unchanged | 1.0.58 / vc59; tooling package 0.1.0 |
| Signing infrastructure | Implemented and tested |
| Owner Release material | MISSING; checker blocked |
| Authoritative previous Stable or explicitly approved first Stable | UNVERIFIED / PENDING |
| Full npm audit exit 0 | BLOCKED; 4 Moderate chain entries |
| Production audit exit 0 | PASS |
| Signed Release manifest and lineage tooling | DEFERRED R3 |
| Test/lint/type/Web/mobile/Android Debug/image/npm ls/diff | PASS |

Owner action needed: provide an existing Release keystore reference through the secure local mechanism (never passwords in chat); either supply the real previous Stable manifest or explicitly approve the draft after confirming no previous Stable exists; authorize a separate breaking toolchain remediation investigation for the residual chain. None of these are inferred from authorization to run Phase 8B-R.

No version bump, Release APK, signed RC, new artifact archive, tag, push, GitHub Release or distribution occurred. Historical documents and artifacts were preserved. The mutable Debug verification output is not a Stable archive or requested copy APK.

Clean closeout procedure: these three remediation/decision documents are committed separately from R1/R2. The post-document commit full check and read-only identity check are saved locally in ignored `.release-work/PHASE8BR_CLEAN_PREFLIGHT.log` and `PHASE8BR_FINAL_IDENTITY.json`; they must show empty worktree/index, the source digest above, unchanged 1.0.58/vc59, all engineering gates exit 0, full audit exit 1 and production audit exit 0. This does not claim Stable approval or artifact certification. The final task response reports the actual clean-check outcome; no self-referential commit SHA is fabricated in this document.
