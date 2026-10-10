# Dependency & Release Governance

## Canonical version and identities

`src/config/appMeta.ts` is the only app SemVer/versionCode authority. Android Gradle reads it during configuration and fails on invalid values. package.json version `0.1.0` is the existing private tooling/scaffolding version, not the Android app version; package.electrocatalysisRelease points to appMeta, and the lock tooling version must match package.json. Do not auto-bump either version.

Stable: both app SemVer and Android versionCode must increase from the supplied verified previous manifest or the explicit approved first-Stable baseline; versionCode must be positive and <=2100000000. A versionCode cannot identify two Stable source states. Historical 1.0.58/vc59 outputs are Debug verification builds, not Stable. Historical approved first-Stable target: 1.0.59/vc60. Current Local Stable is determined only by [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json); development status is in [CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md). Every new version bump/build still requires separate authorization.

Build ID format:

`SemVer-vcCODE-COMMIT12-clean|dirty|unknown-dirty-SOURCE16-mobile|web-UTCtimestamp`

Full commit and SHA256 executable source digest are retained in provenance. Timestamp is fixed once per build config, not computed separately for each field. Different source/timestamps get different IDs; missing Git is conservatively unknown-dirty, never clean. Source digest includes tracked and nonignored untracked inputs; excludes docs and APK archives. Git dirty still includes documentation. Ignored generated outputs/cache/signing material are not executable source inputs.

Source digest format `electrocatalysis-source-v2-lf` is domain-separated SHA256 of sorted paths and current working bytes: valid UTF-8 text converts CRLF to LF only; NUL-containing or invalid UTF-8 bytes remain exact. It does not trim whitespace, ignore real edits, or substitute committed blobs for working content. `.gitattributes` fixes text checkouts to LF (Windows batch files retain CRLF); Android `.kotlin/` is ignored build-session output. This explicitly changes the old raw-byte digest semantics; historical hashes/manifests remain unmodified and cannot certify a new v2 build. APK SHA256 remains an exact binary hash. Dirty/unknown Git checks and all quality/audit gates remain unchanged.

## Build outputs and manifest

2026-10-04: APK discovery/delivery uses `outputs/apk/INDEX.md` and [APK_DELIVERY_RULES](APK_DELIVERY_RULES.md). `npm run apk:debug` builds and validates an exact Debug copy; `npm run apk:collect` imports existing bytes only. Delivery records are inventory, not Release approval. This does not change any Stable gate, approved signing identity, security exception, frozen authority or offline recovery requirement.

Mobile build emits `build-provenance.json` into dist-mobile; Capacitor packages it at assets/public/build-provenance.json. It includes versions, formula/calculation identifiers, database/backup/record schemas, Git/source identity and build time. Never reconstruct provenance from the current checkout after building an older APK.

`npm run release:manifest -- APK_PATH NEW_OUTPUT_PATH` records a Debug manifest from the embedded snapshot, aapt-inspected Android manifest and actual APK bytes. For a non-debuggable Release, explicitly supply `--first-stable` with the committed owner decision or `--previous PREVIOUS_MANIFEST` with its cryptographically verified Release artifact. Output must not already exist. Default output: ignored `.release-work/DEBUG_MANIFEST.json`; build-inventory plugin creates that scratch directory. This helper does not sign, publish, archive or change version. `manifestVersion=1` is the release-sidecar format, not database or backup schema; old Debug manifests remain compatible.

Required manifest identities: appVersion, versionCode, buildId, gitCommit, gitDirty, gitAvailable, buildTime, sourceSha256, apkSha256, apkFile, apkSize, applicationId, apkDebuggable, databaseVersion, backupSchemaVersion, backupVersion, recordSchemaVersion, calculationVersion (ammonia/oxime), formulaVersion, platform and buildType.

The verifier compares fields with embedded provenance and with aapt version/debuggable status, current source digest and actual APK SHA256. Missing/forged identity or source/APK drift fails. Stable additionally requires a non-debuggable Release APK and passing apksigner verification against the approved legacy certificate. A Debug build or successful assembleDebug cannot certify Stable. The certificate's historical use for Debug does not make a non-debuggable Release variant a Debug build.

## Preflight and quality gates

- `npm run release:check`: read-only metadata/dirty policy check; permits dirty Debug, explicitly does not certify an APK without --manifest.
- `npm run release:check -- --manifest PATH`: verifies a specific existing artifact; fails if it no longer matches current executable source. Does not rebuild or archive.
- `npm run release:check -- --full`: runs existing test/lint/typecheck/build/build:mobile/android:debug scripts, diff-check and all four root/tooling audits; captures each exit code independently. Audit findings are evidence in Debug mode, not silently relabeled PASS.
- `npm run release:check -- --stable --full --manifest PATH --previous PREVIOUS_MANIFEST`: blocks dirty/unknown source before expensive gates, demands both versions increase, verifies release identity/signature and actual previous Release artifact, runs all gates and all four real audits. Normally each audit must be exit 0 / zero. Only the exact standing verified-backport root-full exception below may receive CONDITIONAL PASS after new live/fresh revalidation while preserving exit 1. Historical Debug evidence is not retroactively Stable. No implicit first-release bypass; approved explicit first-Stable handling is documented below. Source/Git drift during gates fails; supplying a Debug manifest to --full may invalidate it because android:debug rebuilds that APK—verify the newly produced Debug manifest separately.

Scripts do not commit, push, tag, bump, upload or create GitHub Release. Full mode builds verification outputs, but does not publish anything. CI reuses existing quality steps and adds mobile build + inexpensive metadata policy; Android compilation remains a documented local gate until the CI Android SDK/keystore environment is provisioned. Never infer CI Android PASS from local build PASS.

Worker: current global typecheck includes worker/index.ts, db and Cloudflare declarations; web build compiles the configured Cloudflare rsc/ssr environments. There is no separate Worker deploy/typecheck script. No cloud deployment is performed. Bundle package inventories are diagnostic records, not a proof of absence for dynamically externalized imports.

## Release signing prerequisite

Current Phase 8B-R3 policy: `cn.minc.electrocatalysislab` uses `buildTypes.release → signingConfigs.release → approved legacy existing certificate`, with explicit `debuggable=false`. Release never falls back to `signingConfigs.debug`. The legacy identity remains byte-for-byte unchanged; readiness verifies the actual private-key entry, alias, store/key passwords, ignored/untracked references and approved fingerprint. Release APK verification independently runs apksigner and rejects any different certificate, including the generated new RSA candidate. See [Release signing setup](RELEASE_SIGNING_SETUP.md) and [owner overlay acceptance](LEGACY_SIGNING_OVERLAY_UPGRADE_ACCEPTANCE.md). Same-certificate overlay/data/functions are owner-reported PASS, not new-key rotation PASS or agent-performed device testing.

The new RSA-3072 private key, public fingerprint, lineage/proof and backup requirements remain preserved and INACTIVE for this package. `rotationStatus=deferred`; the rotation signing helper fails closed, and candidate credential loading is restricted to the read-only proof checker. Future activation requires separate owner authorization, Android compatibility, lineage verification, overlay/data tests on multiple devices and rollback/recovery planning. No silent rotation or key regeneration is allowed.

On 2026-10-02 the owner approved the first Stable baseline in `FIRST_STABLE_RELEASE_BASELINE_DECISION.json`: baseline 1.0.58/vc59, target 1.0.59/vc60, `firstStable=true`, `ownerApproved=true`, `previousStable=null`. The baseline is a version progression baseline, not a previous Stable artifact. `--first-stable` is explicit and must match this decision and its normalized SHA256; it is not a generic bypass and cannot combine with `--previous`. At Phase 8B-R3, source was 1.0.59/vc60; that historical phase did not change it. Subsequent releases require a real verified previous Release, never Debug. Release manifests record `buildType=release`, `apkDebuggable=false`, `signingMode=legacy-continuity`, approved legacy `certificateSha256`, `rotationStatus=deferred`, validation SDK 36, `rotationMinSdkVersion=null`, `signingLineage=[]`, and first-Stable decision hash or previous-Stable identity. Historical Debug manifests remain compatible and historical reports/hashes are not rewritten.

Future first-Stable gate: `npm run release:check -- --stable --full --manifest PATH --first-stable`. All six quality gates, clean known source, increasing versions and all FOUR actual audits remain mandatory. Three production/tooling audits must be exit 0 / zero; root full must be clean OR meet every exact exception gate below. Approval alone does not authorize bump, Release build, archive or publication.

## Stable archive policy

Build output `android/app/build/outputs/apk/debug/app-debug.apk` is mutable and is not an archive. New Stable archives require separate explicit authorization and a clean committed source snapshot. Historical suggested owner-controlled structure (example, not today's archive pointer; actual delivery paths follow APK_DELIVERY_RULES):

```
docs/releases/1.0.59/
  ElectrocatalysisLab-1.0.59-vc60-release.apk
  RELEASE_MANIFEST.json
  RELEASE_NOTES.md
  BUILD_REPORT.md
```

Use version/versionCode/build type in archive names; do not archive generic app-debug.apk as Stable. Debug copies should additionally include Build ID when the same versionCode is reused. An existing archive is immutable; choose a distinct build identity, never overwrite. Hash every archived APK and keep its manifest. Reproducible inputs/lock and traceability do not mean byte-identical Android builds across timestamps, SDKs or signing environments; record those environment details in BUILD_REPORT.

## Dependency policy

The optional D1 SQL-generation CLI is isolated in `tools/drizzle` with a separate committed lockfile and development-only RC CLI/ORM pair. App runtime ORM stays 0.45.2; actual experiment storage remains Dexie. Root npm install/ci invokes a locked, script-disabled tooling install; if lifecycle scripts are disabled, explicitly apply/check the braces patch and run `npm run db:tooling:install`. `db:generate` uses the guarded isolated CLI with the original root schema/config paths; nonempty legacy migration history fails closed rather than being converted. No production schema/migration has been applied. Full preflight audits BOTH root and isolated tooling lockfiles (full and omit-dev); only root-full's exact newly revalidated standing exception is permitted. Missing/inconsistent tooling and any tooling/production finding fail closed. Isolation is not an audit exception or permission to upgrade the app ORM. See the follow-up remediation report for compatibility scope and prerelease caveats.

## Standing verified-backport exception — Governance v2 (2026-10-04)

Owner [standing decision](BRACES_STANDING_VERIFIED_BACKPORT_EXCEPTION_DECISION.md) approves **only** braces@3.0.3, GHSA-vfj7-8cjw-p6xm / CVE-2026-93687, root full only, for electrocatalysis-lab **1.x** after each new live/fresh revalidation. PolicyVersion=2 binds actual project/package/applicationId/major and exact security identities, not an individual app patch version or versionCode. Version number alone no longer expires this exception; any security identity drift still expires it. This is temporary/revocable, not permanent or generic High approval. Historical v1 [decision](BRACES_PATCHED_DEPENDENCY_SECURITY_EXCEPTION_DECISION.md), 1.0.59 manifests and reports retain their original version-bound meanings. Registry still reports actual exit 1 / 8 High affected-package entries from one direct advisory, never audit clean/zero.

`scripts/security-exceptions.json` is canonical machine policy. `node scripts/check-security-exceptions.mjs` runs all four audits, checks exact propagation/advisory/lock graph, installed package version/integrity, pinned specification/script/security-suite hashes and all five actual postimages/aggregate. It obtains live official advisory/registry metadata, reruns all 32 depth/boundary/normal API regressions and creates a new independent clean detached checkout for npm ci/postinstall/hash/security verification. It accepts no old-receipt, bypass or skip-fresh CLI option. Network/malformed audit failures cannot become conditional passes. Relevant announcement content/range/severity changes, any newer official release or first patched version, graph/hash/test/package-version changes, owner revocation, unsupported project/major or production/tooling finding invalidate the exception. Cross-2.x needs separate owner review; app 1.x version changes trigger full revalidation, not automatic approval.

Full preflight records root full **EXIT 1**, exact advisory, verified backport and separate **GOVERNANCE CONDITIONAL PASS**, only after all checks succeed. Normal exit 0 / zero requires no exception. Existing source/signature/schema/lineage/version and full engineering gates remain independent. A future RC workflow still must restart from clean main and run full fresh engineering gates; validator fresh security evidence does not replace that sequence.

New Release manifests contain `securityAudit` for rootFull/rootOmitDev/toolingFull/toolingOmitDev (actual exits, counts, advisories, affected packages), plus truthful `securityException`. Applied exception includes id/type/ownerApproved, governanceMode=standing-security-identity, versionBinding=security-identity-only, projectScope, base package/integrity, patch spec/script/postimage aggregate, new policy/advisory/graph/suite fingerprints and current source-bound fresh receipt. App version/vc stay artifact context; no releaseLine eligibility is emitted. Generator runs live validation; current Stable preflight requires and independently revalidates this extension. Older v1 manifests remain optionally readable historical evidence, not current standing certification, and are not rewritten.

**Review every dependency update, before every Stable release and on advisory changes. REMOVE WHEN OFFICIAL FIX AVAILABLE.** Evaluate the official fix, remove local patch/exception through a separately authorized change, fresh-install and rerun all regressions/engineering gates/four audits, then restore normal audit-zero governance. No broad severity waiver, cached-offline authorization or silent repinning. This governance phase itself creates no Release APK, archive, tag, push or distribution.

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
