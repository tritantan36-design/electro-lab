# Dependency & Release Governance

## Canonical version and identities

`src/config/appMeta.ts` is the only app SemVer/versionCode authority. Android Gradle reads it during configuration and fails on invalid values. package.json version `0.1.0` is the existing private tooling/scaffolding version, not the Android app version; package.electrocatalysisRelease points to appMeta, and the lock tooling version must match package.json. Do not auto-bump either version.

Stable: both app SemVer and Android versionCode must increase from the supplied verified previous manifest or the explicit approved first-Stable baseline; versionCode must be positive and <=2100000000. A versionCode cannot identify two Stable source states. Historical 1.0.58/vc59 outputs are Debug verification builds, not Stable. Approved first-Stable target: 1.0.59/vc60; version bump/build remain separate authorized steps.

Build ID format:

`SemVer-vcCODE-COMMIT12-clean|dirty|unknown-dirty-SOURCE16-mobile|web-UTCtimestamp`

Full commit and SHA256 executable source digest are retained in provenance. Timestamp is fixed once per build config, not computed separately for each field. Different source/timestamps get different IDs; missing Git is conservatively unknown-dirty, never clean. Source digest includes tracked and nonignored untracked inputs; excludes docs and APK archives. Git dirty still includes documentation. Ignored generated outputs/cache/signing material are not executable source inputs.

Source digest format `electrocatalysis-source-v2-lf` is domain-separated SHA256 of sorted paths and current working bytes: valid UTF-8 text converts CRLF to LF only; NUL-containing or invalid UTF-8 bytes remain exact. It does not trim whitespace, ignore real edits, or substitute committed blobs for working content. `.gitattributes` fixes text checkouts to LF (Windows batch files retain CRLF); Android `.kotlin/` is ignored build-session output. This explicitly changes the old raw-byte digest semantics; historical hashes/manifests remain unmodified and cannot certify a new v2 build. APK SHA256 remains an exact binary hash. Dirty/unknown Git checks and all quality/audit gates remain unchanged.

## Build outputs and manifest

Mobile build emits `build-provenance.json` into dist-mobile; Capacitor packages it at assets/public/build-provenance.json. It includes versions, formula/calculation identifiers, database/backup/record schemas, Git/source identity and build time. Never reconstruct provenance from the current checkout after building an older APK.

`npm run release:manifest -- APK_PATH NEW_OUTPUT_PATH` records a Debug manifest from the embedded snapshot, aapt-inspected Android manifest and actual APK bytes. For a non-debuggable Release, explicitly supply `--first-stable` with the committed owner decision or `--previous PREVIOUS_MANIFEST` with its cryptographically verified Release artifact. Output must not already exist. Default output: ignored `.release-work/DEBUG_MANIFEST.json`; build-inventory plugin creates that scratch directory. This helper does not sign, publish, archive or change version. `manifestVersion=1` is the release-sidecar format, not database or backup schema; old Debug manifests remain compatible.

Required manifest identities: appVersion, versionCode, buildId, gitCommit, gitDirty, gitAvailable, buildTime, sourceSha256, apkSha256, apkFile, apkSize, applicationId, apkDebuggable, databaseVersion, backupSchemaVersion, backupVersion, recordSchemaVersion, calculationVersion (ammonia/oxime), formulaVersion, platform and buildType.

The verifier compares fields with embedded provenance and with aapt version/debuggable status, current source digest and actual APK SHA256. Missing/forged identity or source/APK drift fails. Stable additionally requires a non-debuggable Release APK and passing apksigner verification against the approved legacy certificate. A Debug build or successful assembleDebug cannot certify Stable. The certificate's historical use for Debug does not make a non-debuggable Release variant a Debug build.

## Preflight and quality gates

- `npm run release:check`: read-only metadata/dirty policy check; permits dirty Debug, explicitly does not certify an APK without --manifest.
- `npm run release:check -- --manifest PATH`: verifies a specific existing artifact; fails if it no longer matches current executable source. Does not rebuild or archive.
- `npm run release:check -- --full`: runs existing test/lint/typecheck/build/build:mobile/android:debug scripts, diff-check and all four root/tooling audits; captures each exit code independently. Audit findings are evidence in Debug mode, not silently relabeled PASS.
- `npm run release:check -- --stable --full --manifest PATH --previous PREVIOUS_MANIFEST`: blocks dirty/unknown source before expensive gates, demands both versions increase, verifies release identity/signature and actual previous Release artifact, runs all gates and requires all four audits to succeed. Historical Debug evidence is not retroactively Stable. No implicit first-release bypass; approved explicit first-Stable handling is documented below. Source/Git drift during gates fails; supplying a Debug manifest to --full may invalidate it because android:debug rebuilds that APK—verify the newly produced Debug manifest separately.

Scripts do not commit, push, tag, bump, upload or create GitHub Release. Full mode builds verification outputs, but does not publish anything. CI reuses existing quality steps and adds mobile build + inexpensive metadata policy; Android compilation remains a documented local gate until the CI Android SDK/keystore environment is provisioned. Never infer CI Android PASS from local build PASS.

Worker: current global typecheck includes worker/index.ts, db and Cloudflare declarations; web build compiles the configured Cloudflare rsc/ssr environments. There is no separate Worker deploy/typecheck script. No cloud deployment is performed. Bundle package inventories are diagnostic records, not a proof of absence for dynamically externalized imports.

## Release signing prerequisite

Current Phase 8B-R3 policy: `cn.minc.electrocatalysislab` uses `buildTypes.release → signingConfigs.release → approved legacy existing certificate`, with explicit `debuggable=false`. Release never falls back to `signingConfigs.debug`. The legacy identity remains byte-for-byte unchanged; readiness verifies the actual private-key entry, alias, store/key passwords, ignored/untracked references and approved fingerprint. Release APK verification independently runs apksigner and rejects any different certificate, including the generated new RSA candidate. See [Release signing setup](RELEASE_SIGNING_SETUP.md) and [owner overlay acceptance](LEGACY_SIGNING_OVERLAY_UPGRADE_ACCEPTANCE.md). Same-certificate overlay/data/functions are owner-reported PASS, not new-key rotation PASS or agent-performed device testing.

The new RSA-3072 private key, public fingerprint, lineage/proof and backup requirements remain preserved and INACTIVE for this package. `rotationStatus=deferred`; the rotation signing helper fails closed, and candidate credential loading is restricted to the read-only proof checker. Future activation requires separate owner authorization, Android compatibility, lineage verification, overlay/data tests on multiple devices and rollback/recovery planning. No silent rotation or key regeneration is allowed.

On 2026-10-02 the owner approved the first Stable baseline in `FIRST_STABLE_RELEASE_BASELINE_DECISION.json`: baseline 1.0.58/vc59, target 1.0.59/vc60, `firstStable=true`, `ownerApproved=true`, `previousStable=null`. The baseline is a version progression baseline, not a previous Stable artifact. `--first-stable` is explicit and must match this decision and its normalized SHA256; it is not a generic bypass and cannot combine with `--previous`. Current source is already 1.0.59/vc60; Phase 8B-R3 does not change it. Subsequent releases require a real verified previous Release, never Debug. Release manifests record `buildType=release`, `apkDebuggable=false`, `signingMode=legacy-continuity`, approved legacy `certificateSha256`, `rotationStatus=deferred`, validation SDK 36, `rotationMinSdkVersion=null`, `signingLineage=[]`, and first-Stable decision hash or previous-Stable identity. Historical Debug manifests remain compatible and historical reports/hashes are not rewritten.

Future first-Stable gate: `npm run release:check -- --stable --full --manifest PATH --first-stable`. All six quality gates, clean known source, increasing versions and all FOUR root/tooling full/omit-dev audit exit-zero gates remain mandatory. Approval alone does not authorize bump, Release build, archive or publication.

## Stable archive policy

Build output `android/app/build/outputs/apk/debug/app-debug.apk` is mutable and is not an archive. New Stable archives require separate explicit authorization and a clean committed source snapshot. Suggested owner-controlled structure (not created by this phase):

```
docs/releases/1.0.59/
  ElectrocatalysisLab-1.0.59-vc60-release.apk
  RELEASE_MANIFEST.json
  RELEASE_NOTES.md
  BUILD_REPORT.md
```

Use version/versionCode/build type in archive names; do not archive generic app-debug.apk as Stable. Debug copies should additionally include Build ID when the same versionCode is reused. An existing archive is immutable; choose a distinct build identity, never overwrite. Hash every archived APK and keep its manifest. Reproducible inputs/lock and traceability do not mean byte-identical Android builds across timestamps, SDKs or signing environments; record those environment details in BUILD_REPORT.

## Dependency policy

The optional D1 SQL-generation CLI is isolated in `tools/drizzle` with a separate committed lockfile and development-only RC CLI/ORM pair. App runtime ORM stays 0.45.2; actual experiment storage remains Dexie. Root npm install/ci invokes a locked, script-disabled tooling install; if lifecycle scripts are disabled, run `npm run db:tooling:install` explicitly. `db:generate` uses the guarded isolated CLI with the original root schema/config paths; nonempty legacy migration history fails closed rather than being converted. No production schema/migration has been applied. Full preflight now audits BOTH root and isolated tooling lockfiles (full and omit-dev) and fails Stable for any nonzero audit; missing/inconsistent tooling also fails closed. Isolation is not an audit exception or permission to upgrade the app ORM. See the follow-up remediation report for compatibility scope and prerelease caveats.

Audit full and --omit=dev against the actual lockfile before/after. Preserve raw package-entry vs advisory distinctions. DevDependency does not automatically mean absent from Worker/SSR runtime. Classify compile/type/runtime exposures, inspect parent paths and emitted module graphs. workers-types is type-only, not runtime code. Never use npm audit fix/--force or unrelated broad upgrades. Scoped patch overrides require explicit rationale and regression evidence; retain owners’ review for unsafe 0.x minor/major transitions. High/Critical without accepted, verified risk means Stable blocked.

## Release checklist (owner actions)

- [ ] Review [Phase 7G closeout](PHASE_7G_LOW_RISK_CLEANUP_REPORT.md) and current audit; Phase 7F remains historical evidence.
- [ ] Review/save all earlier source changes; authorize and make appropriate commits yourself.
- [ ] Explicitly authorize new SemVer/versionCode; update canonical appMeta only.
- [ ] Obtain clean known commit; do not conceal dirty or unknown Git state.
- [ ] Run all gates and audit; resolve/approve risk before Stable.
- [ ] Build and verify signed release separately; do not promote debug as stable.
- [ ] Generate/verify artifact manifest, actual APK hash, embedded snapshot and environment report.
- [ ] Authorize archive, notes, tag/push/GitHub Release separately.
- [ ] Retain historical APK conflicts and duplicates until explicit cleanup approval.

Use `node scripts/apk-audit.mjs ROOT...` for a read-only inventory of names, aapt version/versionCode, size/SHA, conflict groups and exact duplicates. Same versionCode plus different hash is TRACEABILITY CONFLICT, not proof of which source was used. An unknown historical source remains unknown. Never delete APKs based only on names or duplication.
