# Phase 8B-RC v2 — Clean Release Candidate execution report

## Final repaired RC verdict — 2026-10-03

**VERIFIED SIGNED RELEASE CANDIDATE / PATCHED-DEPENDENCY EXCEPTION VALID / READY FOR PHASE 8C DEVICE ACCEPTANCE.** Technical artifact-aware verification PASS. **Device acceptance PENDING. Offline recovery PENDING / NOT VERIFIED; PUBLIC/IMMUTABLE STABLE DISTRIBUTION BLOCKED BY OFFLINE RECOVERY.** No Stable publication/immutable archive is performed or authorized by this verdict.

RCV2-P01 CLOSED: owner explicitly authorized the narrow source-format repair, tests and clean baseline commit. Implementation/source baseline `c39356504202042ad1deca59e056ec76ecf0a64a` (`fix: embed and validate source digest format for release candidates`), exactly four source/test and three checkpoint-document paths staged, cached diff-check passed. Clean working tree/index after commit and throughout main/fresh/artifact checks. New actual executable digest **`b91319187c18126e61a9619b7b82e52c8426de0162a0d43d8a2e1a68c26e58f7`**, `electrocatalysis-source-v2-lf`. The old f733... digest remains correct only for the earlier blocked snapshot below; no silent repinning.

### Repaired main and fresh gates

All nine specified engineering gates rerun serially in main and independently in a **new** detached RC checkout `D:/GPT/phase8b-rc-v2-fixed-fresh-20261003`, both exact c393565 and clean before/after. Each: npm test **731 tests / 64 files, exit 0**; lint/typecheck/Web/mobile/Android Debug/diff-check/npm ls/local images each exit 0. Separate braces suite **32 tests exit 0** and exact five installed-postimage check exit 0 in each. New eight provenance regressions verify mobile/Web serialization, missing/null/empty/unsupported rejection, historical missing-field readability and formal generator/preflight embedded guards. Targeted suite 27 tests; source-format validation does not modify calculations, schemas, UI or app versions.

Main run 07:23:15–07:24:50 UTC, fresh full run 07:30:38–07:32:34 UTC. Fresh actual `npm ci --include=dev --cache D:/GPT/.npm-cache --fetch-timeout=30000 --fetch-retries=1 --no-fund`, 07:28:58–07:30:15 UTC, exit 0; normal deterministic postinstall applies guards and installs locked isolated tooling. No copied/symlinked node_modules or inherited old build assets. Fresh Git/digest/version/schema/patch all match main. Ignored local.properties references approved existing SDK only. Node v24.18.0, npm 11.16.0, Gradle 8.14.3, JDK `C:/Program Files/Eclipse Adoptium/jdk-21.0.12.101-hotspot`, SDK `D:/GPT/tools/android-sdk`, verifier build-tools 36.0.0.

New receipts under `.release-work/phase8b-rc-v2-fixed-20261003/`: main-gates/GATES.json, fresh-install.log/json, fresh-gates/GATES.json and each raw gate/audit log. Prior blocked receipts were not reused. Existing bundle/Gradle/deprecation/install-script warnings remain in logs, not fixed by unrelated changes or skipped gates.

### Audit truth and current conditional governance

In **every newly executed main/fresh/generator/preflight audit**: root full **actual exit 1 / 8 High affected entries / only GHSA-vfj7-8cjw-p6xm**; root omit-dev, isolated tooling full and isolated tooling omit-dev **each exit 0 / zero**. Affected eight entries and all eight canonical security identities in the earlier identity table below remain exact; no policy/spec/script/suite/advisory/graph/mapping/postimage baseline changed. Base braces@3.0.3/npm integrity unchanged. This is **not npm audit clean**.

Actual standalone formal main validator exit 0 **CONDITIONAL PASS**, `.release-work/security-exception-bknnjU/`; actual formal fresh validator exit 0 **CONDITIONAL PASS**, fresh `.release-work/security-exception-BwyYOl/`. Each fetched official live GitHub/npm metadata anew, ran 32 current regressions and made a separate new clean detached npm ci/32-test/source/hash proof. Evidence dates/commit/source and successful install are newly generated, not copied from the blocked run. Their disposable security checkouts were removed by the official validated cleanup after preserving receipts. The same live/new-fresh validation was independently repeated by both full preflights and generator.

### Signing, first Stable and pre-build preflight

Official legacy signing readiness rerun on the repaired baseline: exit 0, **LEGACY SIGNING CONTINUITY VERIFIED**; `signing-readiness.log/json`. Release task graph independently executes readiness in fresh. Actual key entry/alias/password/fingerprint/wiring checked through the official redacted wrapper, no credentials/private bytes exported or printed. Independent release signingConfigs.release, explicit debuggable=false, no Debug fallback. Approved active certificate stays `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`; preserved RSA candidate remains inactive, rotation deferred, no key/ACL change.

Canonical first-Stable decision re-read and independently compared to the artifact: firstStable=true, ownerApproved=true, previousStable=null; baseline **1.0.58/vc59**, target **1.0.59/vc60**; normalized SHA `4a1cf17ef65bd2cfbdb0570c283007615c69de6d3584e0e0e4cca93213cebc24`. Version remains frozen; historical Debug is not previous Stable.

Actual `node scripts/release-preflight.mjs --full` in fresh, 07:36:34–07:39:57 UTC, exit 0, all six quality gates/diff passed and security governance **CONDITIONAL PASS** with real root audit exit 1 retained. This pre-build run was debug-governance/no manifest, not artifact certification. Repaired main Stable-without-manifest negative guard actually exit 1 / `Stable requires --manifest`, expensive gates empty. Guard was not bypassed.

### Genuine Release, exact frozen copy and actual APK identity

Actual command from fresh cwd, through PowerShell 7 and the existing official main wrapper:

```powershell
& 'D:/GPT/projects/electrocatalysis-lab/scripts/with-release-signing.ps1' -Command './android/gradlew.bat' -CommandArgs @('-p','android',':app:assembleRelease')
```

The wrapper references existing main protected signing material, not copied keys or dependencies. Source/wrapper policies are identical at c393565. Release build 07:40:41–07:42:30 UTC, **exit 0 / BUILD SUCCESSFUL** (225 tasks; 220 executed, 5 up-to-date), genuine Release variant; release-build.log/json retained.

Original actual build output: `D:/GPT/phase8b-rc-v2-fixed-fresh-20261003/android/app/build/outputs/apk/release/app-release.apk`, **3598239 bytes**, mtime **2026-10-03T07:42:29.381Z**. Frozen without overwrite at 07:43:07 UTC into:

`D:/GPT/projects/electrocatalysis-lab/.release-work/phase8b-rc-v2-fixed-20261003/electrocatalysis-lab-1.0.59-vc60-release-rc.apk`

**Exact SHA256 (original and frozen copy): `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`.** Size/mtime/hash receipt FROZEN.json. This is ignored local RC evidence, not a formal Stable archive. All subsequent checks use this exact frozen path; no APK rebuild/replacement for manifest or acceptance.

Independent aapt: `cn.minc.electrocatalysislab`, **1.0.59 / vc60**, **debuggable=false**. Actual `java -jar .../36.0.0/lib/apksigner.jar verify --verbose --print-certs --min-sdk-version 36 --max-sdk-version 36 APK`, exit 0, Verifies/v2, **exactly one signer**, approved legacy certificate SHA above; apksigner.log/json retained. Certificate DN's historical Android Debug label is not the APK buildType: independently inspected app is non-debuggable Release. signatureVerified=true, signingMode=legacy-continuity, signingSdkVersion=36, rotationStatus=deferred, rotationMinSdkVersion=null, signingLineage=[]. New candidate is not active.

Actual tar-extracted embedded snapshot: gitAvailable=true, gitDirty=false, **gitCommit=c39356504202042ad1deca59e056ec76ecf0a64a**, sourceSha256=b913... full digest above, **sourceDigestFormat=electrocatalysis-source-v2-lf**. Build time **2026-10-03T07:37:51.995Z** is the mobile snapshot time, not invented native signing time. Build ID:

`1.0.59-vc60-c39356504202-clean-b91319187c18126e-mobile-20261003073751995`

Embedded scientific/schema identities unchanged and matched to source: formula electrocatalysis-core-v1; databaseVersion=6, backupSchemaVersion=1, backupVersion=1, recordSchemaVersion=1; ammonia-v1/oxime-v1; platform mobile. Missing-format issue fixed in the genuine APK, not only in its sidecar.

### New manifest and independent comparisons

Official `scripts/release-manifest.mjs FROZEN_APK D:/GPT/projects/electrocatalysis-lab/.release-work/PHASE8B_RC_V2_MANIFEST.json --first-stable`, exit 0, 07:43:14–07:45:13 UTC. Fresh live/security proof `.release-work/security-exception-TNf5Vr/` in fresh. No historical sidecar overwritten/reused. Only factual top-level RC/package/version/baseline aliases and canonical policy reference were then added to the new ignored sidecar; embedded identity, real audit results and exception evidence unchanged.

Manifest artifactRole=release-candidate, buildType=release; package/version aliases and baseline 1.0.58/vc59 from actual APK/approved decision; firstStable=true/ownerApproved=true/previousStable=null. Actual SHA/size, signature, clean provenance/format, Build ID/time and schema/formula included. securityAudit.rootFull.exitCode=1/highAffectedEntries=8/advisories=[GHSA-vfj7-8cjw-p6xm]; three other exits/findings zero. securityException.applied=true/id/type/owner approval/current line retained. releaseLine uses the **existing canonical object schema**, not a competing string schema. Spec/script/postimage/suite/policy/advisory/graph fingerprints match actual installed bytes; `securityPolicyFile=scripts/security-exceptions.json` plus pinned policySha256 references the canonical auditMappingSha256 d26eb... full value in the identity table below. No alternate approval schema.

Independent verification reads the separately frozen APK path (not sidecar self-report), invokes actual aapt/apksigner/tar/hash, recomputes current Git/source/patch, re-reads first-Stable/signing policy and actual raw audit JSON/real process exits. **INDEPENDENT_VERIFICATION.json PASS** before Stable full; **FINAL_VERIFICATION.json PASS** after Stable full against that preflight's new raw audits. No mismatch in package/version/debuggable/signature/SHA/size/embedded/commit/digest/format/schema/lineage/security. A post-preflight diagnostic initially looked for audit JSON in the exception directory; official preflight writes these in a separate preflight-audits directory. Corrected ignored diagnostic lookup to the actual directory/process receipt and reran successfully; no gate/output/policy/audit content altered.

### Artifact-aware Stable full preflight — actual PASS

Actual fresh command:

```text
node scripts/release-preflight.mjs --stable --full --manifest D:/GPT/projects/electrocatalysis-lab/.release-work/PHASE8B_RC_V2_MANIFEST.json --first-stable
```

07:46:02–07:49:30 UTC, **exit 0 / mode stable / ok=true / errors=[]**. Re-executed 731 tests/64 files, lint/typecheck/Web/mobile/Android Debug/diff gates, four real audits, live exact exception and a **new independent fresh install/32-test/hash/source proof**. Full clean source, version progression, first-Stable, approved legacy signer, exact APK/embedded/format/SHA/manifest comparisons pass. Security governance CONDITIONAL PASS; root full gate still recorded **exit 1**, three others 0. Source/Git and frozen SHA unchanged after gates. Actual final independent cross-check 07:50:36 UTC PASS.

Evidence stable-artifact-full.log/json; raw fresh `.release-work/preflight-audits-eGJUZ6/`; live/fresh proof `.release-work/security-exception-FUFKBf/`. Build-time source remains pinned c393565; later docs-only HEAD is **not** substituted into APK/manifest. Original and frozen copy persist; RC fresh checkout and earlier blocked checkout retained, unrelated older worktrees untouched.

### Device, recovery, closeout and boundaries

No adb on PATH or configured SDK, no agent-run Android device installation. **Exact-artifact overlay/data retention/smoke PENDING**. Owner should use only the frozen SHA above without uninstall/data clear, check launch/displayed version, existing records/curves/electrolytes/reaction templates/settings, calculate/new save/records/insights. Record PASS/FAIL only, no private-data export or byte-identical-database claim. Earlier owner strategy acceptance is not this SHA's device PASS.

Offline recovery remains **PENDING / NOT VERIFIED** under scoped read-only evidence described below. Local keys/DPAPI alone do not prove owner-controlled portable encrypted recovery. Technical RC is verified for local owner acceptance, but irreversible/public/immutable Stable distribution remains BLOCKED even if future device checks pass.

Authorized final closeout is docs-only report/index/checklist, precisely staged with cached diff-check; no executable source change after c393565. Final clean Git and unchanged b913... executable digest are rechecked after that commit. No bump, formula/data/schema/UI change, candidate rotation, audit fix/force/new waiver, formal Stable archive/tag/push/GitHub Release or public distribution. **READY FOR PHASE 8C DEVICE ACCEPTANCE only; not public Stable release readiness.** All earlier blocked evidence below remains historical, not overwritten.

## Authorized continuation — source format repair

Owner explicitly answered “是的” to the narrow provenance-field repair, regression tests and new clean baseline commit request. Four executable paths only: release-metadata emits the canonical field and validates new/optional historical formats; Release manifest generator requires it in the embedded snapshot; artifact-aware Stable preflight requires it in both snapshot and sidecar and compares them; releaseGovernance tests add eight cases. Old missing-format Debug manifests remain readable, unsupported supplied formats fail, new Release cannot pass via sidecar-only fields. Targeted 27 tests, typecheck and lint passed; an unused import warning in the ignored diagnostic helper was removed, not a production change. Version/formula/schema/signing/security policy unchanged. Repaired executable digest `b91319187c18126e61a9619b7b82e52c8426de0162a0d43d8a2e1a68c26e58f7`, deliberately different from the prior blocked source.

The following is the **prior blocked attempt snapshot**, retained verbatim. The authorized repair/new clean baseline and restarted RC outcome will be recorded separately; this note is not Release certification.

2026-10-03. **BLOCKED — REQUIRED EMBEDDED PROVENANCE FIELD MISSING / NOT READY FOR PHASE 8C. No Release candidate built.** Engineering and main security governance pass; this is not artifact certification.

## New baseline and actual scope

Starting and tested clean HEAD: `1a5e511612ac4098b698a8e09cfbab54e3c31a7d`. Actual log/status/working/index/diff-check inspected. RC-G implementation `7f926b9` and docs-only closeout `1a5e511` are already committed; no additional RC-G staging required. Working tree and index clean before all main/fresh gates. Unknown source changes: none.

Actual executable source digest, `electrocatalysis-source-v2-lf`: `f733a24db66eeeb4723b26893220ae0f4b2029281f739315dc979c2eb5e47850`. Recomputed from both main and fresh working bytes, identical to the approved reference. App **1.0.59 / vc60**, package `cn.minc.electrocatalysislab`, formula `electrocatalysis-core-v1`; database 6, backupSchemaVersion/backupVersion/recordSchemaVersion 1, ammonia-v1/oxime-v1. No bump, calculation/schema/UI/lock/signing change.

This run restarted from the new baseline, not old RC scratch. The existing reusable serial gate runner was invoked with **new output directories**; no earlier gate/audit receipt was reused. Its old RC-G footer is descriptive runner text, not a separate stage verdict. New receipts below determine this report.

## Current main engineering gates

Actual run 06:50:04–06:51:10 UTC, evidence `.release-work/phase8b-rc-v2-20261003/main-gates/` (GATES.json and individual raw logs).

| Gate | Main | Fresh |
| --- | --- | --- |
| braces security suite | exit 0; 32 tests | exit 0; 32 tests |
| installed postimage check | exit 0; five exact hashes | exit 0; five exact hashes |
| npm test | exit 0; 723 tests / 64 files | exit 0; 723 tests / 64 files |
| npm run lint | exit 0 | exit 0 |
| npm run typecheck | exit 0 | exit 0 |
| npm run build | exit 0 | exit 0 |
| npm run build:mobile | exit 0 | exit 0 |
| npm run android:debug | exit 0; Debug sanity only | exit 0; Debug sanity only |
| git diff --check | exit 0 | exit 0 |
| npm ls --depth=0 | exit 0 | exit 0 |
| local image harness | exit 0 | exit 0 |

Gates were serial within each run; main completed before fresh engineering started. Counts are observed, not substituted from history. Bundle/Gradle/deprecation/install-script warnings retained; no npm audit fix, update, override or test skip.

## Four actual audits and exact exception

New raw stdout JSON and exit codes retained in both main-gates and fresh-gates audit logs, and separately in the formal main validator evidence.

| Audit | Main exit | Fresh exit | Actual findings in each |
| --- | --- | --- | --- |
| Root full | **1** | **1** | **8 High affected entries**, one underlying GHSA-vfj7-8cjw-p6xm |
| Root omit-dev | 0 | 0 | zero |
| Isolated tooling full | 0 | 0 | zero |
| Isolated tooling omit-dev | 0 | 0 | zero |

Affected entries: @next/eslint-plugin-next, braces, eslint-config-next, fast-glob, micromatch, vinext, vite-plugin-commonjs, vite-plugin-dynamic-import. No additional advisory or Critical/Moderate/Low finding. Eight entries are not eight independent advisories. Root full is **not audit clean**.

Actual main `node scripts/check-security-exceptions.mjs` ran 06:51:42–06:52:27 UTC, exit 0, **CONDITIONAL PASS**. Evidence `.release-work/security-exception-6hfhsW/RESULT.json`, raw four audits, live-advisory.json, registry-latest.json, security-suite.log, fresh-install.log/fresh-receipt.json and bounded security receipts. Live official metadata fetched anew; no stale/offline approval. Exactly braces@3.0.3 / CVE-2026-93687 / root-full-only / verified-local-backport / owner-approved 1.0.59-vc60 line.

Validator created its own independent clean detached checkout, npm ci exit 0, postimages exact, 32 fresh tests PASS, matching commit/source; then removed its owned disposable checkout after evidence preservation. This security-only fresh proof is separate from the full RC fresh run below.

### Canonical identities, actual main/fresh match

| Identity | SHA256 |
| --- | --- |
| Patch specification | d689e75ee5bd16a09229d5b7defd9936479f9aa447e83fc090ac8b28bf9410eb |
| Patch application script | 212ca41965a5f878c090f399c85148d0024a87e34fe76822c82be6ecce9779bd |
| Installed five-postimage aggregate | 979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8 |
| 32-test suite | afd03eaf9bc1a66d24597f39f93750bfae6928e51e1c5e6732006fdb5b66a4ad |
| Semantic advisory baseline | 726c22c1ebb4bd5ba6efcf8b70b73ee0188cd4fcaba88e09663f00af3a20e9fb |
| Relevant dependency graph | e92ad8439b3455b2a4ced2347866e34ebd364a008dcfcbc30da91108fa6c2993 |
| Audit propagation mapping | d26eb609a8c3b882f5b1d0eda6d68e7930a214c398c739d51118f32cb4a042b5 |
| Canonical exception policy | fe8274b795434382d1ffc220de41fb130ce92352c7961ae21c82e5c9f18baabc |

Base npm identity remains braces@3.0.3, integrity `sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==`. Actual five installed bytes checked against canonical spec, not presence of a script. Parser/AST depth guards, 99/100/101, mixed nesting, cycles/tamper/idempotence and normal API compatibility rerun through the unchanged suite. Approval baselines were not refreshed.

## Signing, first Stable, recovery and device readiness

Actual official legacy wrapper/readiness rerun twice, final retained `.release-work/phase8b-rc-v2-20261003/signing-readiness.log/json`: exit 0, **LEGACY SIGNING CONTINUITY VERIFIED**. Accessible private-key entry, alias/credentials, approved fingerprint and independent Release wiring verified without key export/credential echo/change.

Approved active certificate: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`. New RSA candidate `0e3cee2c81b020584cbcb820521d193c95d0d7dc51258beba1c5ac0be4e4a018` preserved/inactive, rotation deferred. Release wiring is signingConfigs.release with explicit debuggable=false, not Debug fallback. This readiness PASS is not a new Release APK signature PASS.

Actual canonical first-Stable decision verified: firstStable=true, ownerApproved=true, previousStable=null; baseline 1.0.58/vc59 → target 1.0.59/vc60. Normalized decision SHA256 `4a1cf17ef65bd2cfbdb0570c283007615c69de6d3584e0e0e4cca93213cebc24`. Historical Debug is not previous Stable.

Offline recovery **PENDING / NOT VERIFIED**: scoped read-only local private-file inventory and recovery documentation do not establish owner-controlled recoverable encrypted offline copies of legacy/candidate keys, lineage and credential recovery material. Local machine-bound DPAPI envelopes are not portable recovery proof. No passwords, private bytes, keys or ACLs exported/changed. Independently blocks irreversible/public Stable distribution even after future technical RC success.

adb not found on PATH or in configured Android SDK; no connected device acceptance performed. Exact-artifact overlay/data retention/functional smoke **PENDING**. Prior owner's legacy strategy acceptance is not acceptance of this new run's bytes. No uninstall, data clear, install or private experiment-data export.

## Fresh RC installation and full engineering

New detached path `D:/GPT/phase8b-rc-v2-fresh-20261003`, exact commit `1a5e511612ac4098b698a8e09cfbab54e3c31a7d`, initially clean with no node_modules. Actual `npm ci --include=dev --cache D:/GPT/.npm-cache --fetch-timeout=30000 --fetch-retries=1 --no-fund`, 06:53:00–06:53:24 UTC, exit 0. Independent actual node_modules realpath, not copy/symlink. Deterministic normal postinstall applied five guards and installed locked isolated tooling. Ignored local.properties references existing SDK only; no source scratch/credential copy.

Fresh source/version/schema/patch identities match main. Full serial fresh gates and four new audits 06:53:52–06:55:19 UTC all give the results above. Evidence `.release-work/phase8b-rc-v2-20261003/fresh-install.log/json`, `fresh-gates/GATES.json` and raw logs. Clean before/after gates. Fresh checkout retained for this blocked run's inspection; earlier unrelated worktrees untouched.

Fresh standalone formal exception validator **NOT RUN** after discovering the provenance blocker; matching fresh audit/hash/test observations are not falsely called formal fresh governance PASS. Pre-build full preflight likewise **NOT RUN**. Actual Stable-without-manifest negative guard ran in main: exit 1, `Stable requires --manifest`, gates empty. No bypass.

## Blocking finding RCV2-P01 — missing embedded format

Observed in main newly built dist-mobile/build-provenance.json, and independently extracted with `tar -xOf APK assets/public/build-provenance.json` from both newly produced main/fresh Debug APKs: **sourceDigestFormat key absent**. Both embedded snapshots correctly report clean known commit, actual source digest, version and scientific/schema invariants, but omission violates RC v2 Part J §40's required embedded `sourceDigestFormat=electrocatalysis-source-v2-lf`.

Cause: `scripts/release-metadata.mjs` defines SOURCE_DIGEST_FORMAT and uses it in sourceDigest(), but makeBuildIdentity() does not return that property. `vite.mobile.config.ts` emits currentBuildIdentity + readSchemas verbatim, and Capacitor packages that unchanged snapshot. A Release variant would reuse this incomplete payload. External manifest-only aliases cannot fix the embedded contract. No generated JSON was manually amended or old APK relabeled.

Independent read-only evidence: `.release-work/phase8b-rc-v2-20261003/PROVENANCE_BLOCKER.json` contains actual metadata, extracted snapshots, current/fresh source/patch identities and key-presence=false. These APKs are **Debug sanity artifacts only**, not candidate artifacts:

| Actual verification APK | Bytes | SHA256 | Embedded build time |
| --- | --- | --- | --- |
| main android/app/build/outputs/apk/debug/app-debug.apk | 5008904 | f0c800e3b6b056ce6ccc235f9e37c9791bbc78ff7badc5dc31bb319211ff5798 | 2026-10-03T06:50:58.513Z |
| fresh android/app/build/outputs/apk/debug/app-debug.apk | 4649812 | 68fd9f0fb27d3f433aaf0f3f089900b3e95a29decdf9a036064cae3292e33b61 | 2026-10-03T06:54:48.545Z |

Different Debug bytes/sizes are not claimed as reproducible signed Release bytes; only input/source identities were compared. Already-running fresh checks were allowed to finish and preserve evidence; no Release started after the discovery.

## Artifact/manifest/preflight disposition

Release build command: **NOT EXECUTED**. Actual package/Gradle scripts inspected; prospective approved command would use the official legacy wrapper with fresh `./android/gradlew.bat -p android :app:assembleRelease`. No Debug/new-candidate fallback. Release source path/size/mtime, frozen RC path/SHA, Release signer verification/rotation state, full Release embedded verification: **NOT PRODUCED / NOT RUN**.

New `.release-work/PHASE8B_RC_V2_MANIFEST.json`: **NOT CREATED**. Manifest artifactRole/aliases/first-Stable/securityAudit/securityException/patch binding and independent manifest↔APK comparisons: **NOT RUN**, not populated from Debug or historical sidecars. Artifact-aware `--stable --full --manifest ... --first-stable`: **NOT RUN**. Exact frozen APK device smoke: **NOT RUN / PENDING**. Technical RC cannot receive PASS or READY FOR PHASE 8C.

Required next authorization: narrow tracked build-provenance fix plus tests/current artifact-aware checks for the missing format, followed by a separately reviewed implementation commit/new clean baseline and rerun of RC v2 gates. That necessarily changes the executable digest; do not silently keep f733... as the repaired source identity. No source/approval-baseline change or executable commit is made in this build-only run.

## Closeout and boundaries

This report/index/checklist are pending documentation only. Technical success prerequisite for the prompt's docs-only success commit is **not satisfied**, so no success closeout commit/staging. Main source commit/digest unchanged; writing these pending documents makes main Git dirty honestly. Fresh tested checkout remains clean. Historical reports, statuses, hashes and artifacts unchanged.

No version bump, calculation/data/backup/UI change, key rotation/regeneration, broader security waiver, audit JSON edit, forced override, signed Release build, RC copy/manifest, formal Stable archive, tag, push, GitHub Release or public distribution. **RELEASE CANDIDATE NOT CERTIFIED / NOT READY FOR PHASE 8C.** Recovery and device acceptance remain independent pending items, not explanations for ignoring RCV2-P01.
