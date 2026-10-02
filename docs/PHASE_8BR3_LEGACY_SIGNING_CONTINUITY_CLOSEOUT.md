# Phase 8B-R3 — Legacy signing continuity closeout

2026-10-02 · PHASE 8B-R3 COMPLETE · LEGACY SIGNING CONTINUITY VERIFIED · SIGNING BLOCKER CLOSED · NEW KEY ROTATION DEFERRED.

## Baseline and frozen scope

Starting HEAD: `52fb65971bc60ec7039b146790b6ad9eafbaf2a3` (`feat: add calculate shortcuts for reaction, template and curve management`). Actual active source is **1.0.59 / vc60**, package `cn.minc.electrocatalysislab`, formula `electrocatalysis-core-v1`; unchanged. The supplied prompt's “current 1.0.58/vc59” is stale and was not used to downgrade the app. First-Stable progression remains baseline 1.0.58/vc59 → target 1.0.59/vc60, with explicit `firstStable=true`, `ownerApproved=true`, `previousStable=null` and normalized decision SHA verification. Historical Debug is not a previous Stable artifact.

Scientific calculations, domain/data/backup/schema, UI/navigation/templates/curves, package versions/locks/overrides and app versions are unchanged. Only signing tooling, independent Release wiring, signing-specific manifest/preflight checks, tests and governance documents are changed. No push, tag, GitHub Release or dependency remediation is performed.

Executable source digest after final signing/test edits, format `electrocatalysis-source-v2-lf`: `a7c608c32101c3c386f34b79101991eb639330185540ebe8fabe3ac183aa6acd`. This is a working-source identity, not certification of an old Release APK. Git was dirty during verification; no clean-source Stable claim is made.

Pre-existing unrelated cleanup documentation is preserved and excluded from this phase's commit: `docs/CURRENT_DOCUMENTATION_INDEX.md`, `docs/android.md`, `docs/PROJECT_FILE_CLEANUP_AUDIT_2026-10-02.md`, `docs/PROJECT_FILE_RETENTION_POLICY.md`. Therefore this signing-only commit does not promise an entirely clean repository; a later authorized RC must resolve those pending changes and rebuild from the actual clean commit.

## Active identity and protected candidate

Approved active legacy certificate SHA256: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`.

Generated RSA-3072 future candidate SHA256: `0e3cee2c81b020584cbcb820521d193c95d0d7dc51258beba1c5ac0be4e4a018` — PRESERVED, INACTIVE for the current package. Rotation DEFERRED. Existing lineage SHA256 stays `4ca92d5a5ff2d3d6d5c55b51b30cdab51d291c72d70925c8d04d31c70a8e84d4`. Read-only candidate verification confirms both private-key entries, certificate identities, exact existing lineage and installed-data/no-rollback capabilities; it does not authorize signing rotation or establish successful rotation on a device.

Release mapping: `buildTypes.release → signingConfigs.release → existing protected legacy keystore/alias`. `debuggable=false` is explicit. No use of Debug buildType/signingConfigs.debug as Release fallback. The certificate originally used for historical Debug builds now signs a genuine Release variant to maintain Android package identity. This is not Debug promotion.

Default wrapper loads legacy credentials into restored-on-exit child environment variables. Public policy records package, activeSigningMode, approved legacy/candidate fingerprints, inactive/deferred status, owner decision/date. No new tracked secret, private-key bytes or credential output is introduced. Existing historical Debug credential configuration is unchanged; the wrapper reads it locally rather than introducing a second hardcoded password. Legacy continuity is not a claim that the historical credential has the security properties of a newly generated private production credential. Protect existing private keys/ACLs and owner-controlled encrypted offline backups, including recoverable passwords; DPAPI machine-bound envelopes alone are not portable recovery. Private materials, credentials, ACLs and proof files were neither regenerated nor modified.

Readiness now verifies accessible ignored/untracked keystore/properties, independent Release wiring, exact approved legacy fingerprint, actual PrivateKeyEntry/alias/store password and private-key password via captured keytool output. Wrong identity (including new RSA candidate), missing/private-key-invalid references and bad passwords fail closed without echoing child output. Gradle Release task graphs run this gate. Candidate credential loading is explicitly restricted to its read-only proof checker; the old rotation-signing helper rejects deferred rotation before creating output.

Release artifact verification uses apksigner at validation SDK 36 and requires exactly one approved legacy signer. Manifest semantics: `buildType=release`, `apkDebuggable=false`, `signingMode=legacy-continuity`, approved `certificateSha256`, `rotationStatus=deferred`, `rotationMinSdkVersion=null`, `signingLineage=[]`. Inactive candidate lineage is not claimed as an active APK rotation. First-Stable manifests explicitly carry owner approval. Historical Debug manifest compatibility is preserved. Future previous-Stable verification and preflight compare the actual signature fields; clean source/provenance/audit gates are retained.

## Overlay acceptance and read-only existing artifacts

[Acceptance record](LEGACY_SIGNING_OVERLAY_UPGRADE_ACCEPTANCE.md) distinguishes owner-provided Android 16 overlay/data/functions PASS without uninstall from independent APK inspection. Exact installed device version extraction, installation command, timestamp, row-by-row data evidence and per-item smoke telemetry are NOT RECORDED. The agent did not perform a new device installation. The conclusion is same-certificate continuity, not cryptographic new-key rotation PASS.

Actual aapt/apksigner/hashes confirm the retained historical 1.0.58/vc59 Debug copy and existing 1.0.59/vc60 non-debuggable legacy Release original/copy all use the same approved legacy fingerprint. The original/copy bytes agree. The updated Release verifier accepts the existing legacy Release APK; a separate read-only negative check rejects the existing Android-16 rotated/new-identity RC. Existing APKs were not rewritten or assigned provenance from today's source. They do not certify today's UI or current clean-source RC.

## Validation receipt

| Gate | Final result |
| --- | --- |
| `npm test` | PASS; 62 files, 655 tests |
| Signing/governance targeted suite | PASS; 3 files, 40 tests (included in full suite) |
| `npm run lint` | PASS, no errors or warnings after fixture cleanup |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `npm run android:debug` | PASS; Debug verification only |
| `git diff --check` | PASS |
| `npm ls --depth=0` | PASS |
| `node scripts/check-local-images.mjs` | PASS; PNG/JPEG/WebP/AVIF transform, actual Worker/Vinext handler and invalid-width checks |
| Legacy signing readiness through default wrapper | PASS; LEGACY SIGNING CONTINUITY VERIFIED |
| Preserved inactive candidate proof through `-RotationCandidate` | PASS; NOT RELEASE AUTHORIZATION |
| `:app:lintRelease --dry-run` with legacy wrapper | PASS; Release tasks SKIPPED, real signing guard executes |
| Existing legacy Release signature verification | PASS; approved legacy fingerprint, deferred/no active rotation |
| Existing rotated/new-key RC negative check | PASS; rejected |
| `npm run db:tooling:check` | PASS; isolated lock/config consistent |
| Root full / omit-dev and tooling full / omit-dev audits | Each exit 0; each reports 0 vulnerabilities |

Tests cover independent Release configuration/no fallback, private-key/alias/password and fingerprint failures, new-key rejection, captured-secret redaction, tracked/unignored key and properties rejection, explicit owner policy/deferred candidate, approved first-Stable lineage, actual signer output/range rejection, Release manifest extensions and historical Debug compatibility. Unit keystore fixtures use an injected mock keytool result; they are not misrepresented as real cryptographic tests. Actual local keytool and APK verification are independent gates above.

Transient checks were not hidden: the first fixture typecheck required correcting the mocked spawn signature, and final lint removed two unused fixture arguments. Both were rerun successfully. Initial candidate check with Windows PowerShell 5 lacked the existing DPAPI type; rerunning with the documented PowerShell 7 `pwsh` passed without credential/ACL changes. The first CLI form of Gradle dry-run hit PowerShell `-p` parameter ambiguity; passing an explicit `-CommandArgs` array succeeded. Final dry-run command: `pwsh -NoProfile -Command "& './scripts/with-release-signing.ps1' -Command './android/gradlew.bat' -CommandArgs @('-p','android',':app:lintRelease','--dry-run')"`.

Existing build warnings about large bundles, flatDir repositories and deprecated Gradle features remain recorded, not silently fixed outside scope. Dry-run success is not actual lintRelease execution or Release compilation.

## Dependency and release boundary

SIGNING blocker CLOSED. Dependency policy/remediation is unchanged and independent. The supplied prompt's residual Drizzle/esbuild Moderate statement is historical: readonly current root/tooling full/omit-dev audits all return zero findings, and isolated tooling is already drizzle-kit/ORM `1.0.0-rc.4`; runtime ORM remains `0.45.2`. No package/lock/override was changed here, no npm audit fix/force was run, and no audit requirement was lowered. These current registry results do not rewrite historical reports or constitute separate acceptance of prerelease/toolchain risk. Do not falsely label a current zero audit as Moderate, or use signing PASS as a dependency/governance waiver.

Phase 8B-R3 signing closeout is complete; overall Phase 8B release authorization/readiness is not declared. Separate RC governance, clean source and current full gates, offline recovery readiness, an explicitly authorized Release artifact/manifest and per-artifact device acceptance remain required. Future key rotation requires a dedicated authorized target-version/multi-device overlay/data and rollback/recovery phase.

No `assembleRelease`, new Release APK/copy, new version, release archive, device uninstall or formal publication is performed in this phase. The required `android:debug` gate regenerates only the mutable ignored Debug verification output. Earlier release archives are unchanged. This phase's separate commit is limited to signing/governance/tests; pre-existing cleanup documents remain outside it.
