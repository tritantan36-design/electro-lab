# Phase 8C — Exact-Artifact Device Acceptance & Local Stable Closeout

Recorded 2026-10-03. **VERIFIED SIGNED RELEASE CANDIDATE / PATCHED-DEPENDENCY EXCEPTION VALID / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / READY FOR LOCAL STABLE ARCHIVE / RELEASE CLOSEOUT.** Owner-authorized local archive completed. **Offline recovery: PENDING / NOT VERIFIED. Public / immutable Stable distribution readiness: BLOCKED.**

## Exact authority and evidence source

Current local Stable authority is exclusively SHA256:

`18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`

This is the Phase 8B-RC v2 frozen genuine Release APK, **1.0.59 / vc60**, package `cn.minc.electrocatalysislab`, 3598239 bytes, non-debuggable, exactly one approved legacy signer. It is not any historical overlay/rotated/Debug APK, nor a newly rebuilt artifact. The owner directly reported manual device acceptance of this exact SHA in the current conversation and requested this local closeout. This is **owner manual device evidence**, not agent-executed adb testing. Prior strategy acceptance is not substituted.

Starting closeout HEAD `0d16b8b824bf0ee7144ffd9eddd9082357b92ede`, working tree/index clean. Artifact build commit remains `c39356504202042ad1deca59e056ec76ecf0a64a`; source digest `b91319187c18126e61a9619b7b82e52c8426de0162a0d43d8a2e1a68c26e58f7`, format electrocatalysis-source-v2-lf. Later documentation commits do not replace embedded provenance.

## Manual exact-artifact acceptance

All results below are attributed to the owner's current exact-SHA attestation, not inferred from local file names or prior acceptance:

| Check | Owner-reported result |
| --- | --- |
| Uninstall old App | NO |
| Clear application data | NO |
| Overlay install | PASS |
| App launch | PASS |
| Version 1.0.59 / vc60 | PASS |
| Existing experiment records retained and openable | PASS |
| Calibration curves | PASS |
| Electrolyte master templates | PASS |
| Reaction templates | PASS |
| Settings | PASS |
| Calculate | PASS |
| Create and save a new experiment | PASS |
| Records | PASS |
| Insights | PASS |
| Observed data loss or functional abnormality | NONE REPORTED |

**DEVICE ACCEPTANCE PASS / device-level user-data retention acceptance PASS** for the authority SHA above. No claim of database byte identity, exhaustive row comparison, multi-device compatibility or privacy-sensitive experiment export. Precise device model/OS/build, installer command, installation timestamp and device-side hash extraction were not supplied in this attestation and are not invented. Report recording time is not installation time.

## Read-only technical cross-checks and unchanged governance

Re-read and independently hashed the frozen APK and corresponding original manifest; actual aapt/apksigner verified package/version/non-debuggable/one approved signer. Legacy certificate SHA256 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`; validation SDK 36; rotation deferred, rotationMinSdkVersion=null, signingLineage=[]. New RSA candidate remains preserved/inactive. Actual archive copy signature and SHA were verified again after copying.

Actual tar-extracted embedded provenance matches original manifest and unchanged executable source: clean known c393565; app 1.0.59/vc60; formula electrocatalysis-core-v1; databaseVersion=6, backupSchemaVersion/backupVersion/recordSchemaVersion=1; ammonia-v1/oxime-v1; sourceDigestFormat correct. Original manifest SHA256 **`4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`**.

First-Stable approval unchanged: ownerApproved=true, firstStable=true, previousStable=null, baseline 1.0.58/vc59 → target 1.0.59/vc60. Canonical decision and signature/exception policies re-read without editing. Actual installed patch identity matches the original manifest; security extension validation succeeds.

Technical full-gate authority remains the existing actual Phase 8B-RC v2 evidence at the pinned build commit: 731 tests/64 files and full main/fresh gates PASS; exact-artifact Stable full preflight exit 0, governance CONDITIONAL PASS. Root full remains **actual exit 1 / 8 High affected entries / one GHSA-vfj7-8cjw-p6xm**; other three actual audits exit 0 / zero. This is not npm audit clean. The current-line owner exception, hashes, review/revocation conditions are unchanged; it is not expanded to future versions.

This docs/copy-only closeout does **not** rerun a build-producing full preflight or claim a newly queried live audit. It verifies and preserves the existing artifact/preflight proof; future release/distribution decisions must apply current governance anew. No APK built/resigned, dependency install/update, audit fix, version/key/scientific/schema/UI/data modification.

## Completed local archive

Actual new directory, created without overwriting existing archives:

`D:/GPT/projects/electrocatalysis-lab/outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a`

Local archive is a preserved owner-use artifact snapshot, **not public distribution, offline signing recovery, or certification of immutable Stable distribution readiness**. No old artifact removed. Exact copies and relevant provenance only:

| File | Purpose |
| --- | --- |
| ElectrocatalysisLab-1.0.59-vc60-release.apk | Existing accepted APK bytes, SHA equals exact authority |
| RELEASE_MANIFEST.json | Byte-identical corresponding original RC manifest |
| ARCHIVE_INDEX.json | Local authority/acceptance and original→archive path/hash mapping; pending distribution limits |
| BUILD_PROVENANCE.json | Extracted actual embedded snapshot, not regenerated from current HEAD |
| PHASE_8B_RC_V2_VERIFICATION_REPORT.md | Existing 8B technical report snapshot, including then-pending device state |
| ARTIFACT_PREFLIGHT_VERIFICATION.json | Existing actual full Stable preflight receipt |
| ARTIFACT_INDEPENDENT_VERIFICATION.json | Existing actual independent cross-check receipt |
| FIRST_STABLE_RELEASE_BASELINE_DECISION.json | Existing approved lineage decision snapshot |
| SECURITY_EXCEPTION_POLICY.json / SIGNING_POLICY.json | Existing public canonical policy snapshots, no private keys |
| PHASE_8C_DEVICE_ACCEPTANCE_REPORT.md | This exact-artifact device/local closeout report |

Original frozen APK remains `.release-work/phase8b-rc-v2-fixed-20261003/electrocatalysis-lab-1.0.59-vc60-release-rc.apk`; original manifest remains `.release-work/PHASE8B_RC_V2_MANIFEST.json`. Both are unchanged. Archived original manifest intentionally retains artifactRole=release-candidate and its original frozen apkFile/proof paths; no retroactive rewriting or invented new manifest. Local accepted-Stable authority is recorded by this report and ARCHIVE_INDEX mapping to the **same exact SHA**; archived APK was independently read via its actual archive path. Manifest bytes/hash equal original. Future relocation should verify the mapped archived file, not silently rewrite historical provenance.

Archive receipt recorded at **2026-10-03T08:02:37.012Z**. Existing APK and manifest copy hashes checked before/after; archive file signature and embedded snapshot validated. ARCHIVE_INDEX includes raw file-copy SHA receipts; provenance bytes and report copy checked separately. No private signing material or user database/data is included.

## Pending boundaries and Git closeout

Offline recovery **PENDING / NOT VERIFIED**: no owner-controlled portable recoverable encrypted backup of active legacy/future candidate signing identities, lineage and credential recovery is established by this acceptance. Local machine DPAPI envelopes and this APK/public-policy archive do not satisfy that requirement. **PUBLIC/IMMUTABLE STABLE DISTRIBUTION BLOCKED BY OFFLINE RECOVERY.** Manual device acceptance closes the per-artifact device item only.

No tag, push, GitHub Release or public distribution; these still require separate future owner authorization and applicable readiness checks. New-key rotation deferred. No formula/schema/data/UI change or rebuilt replacement is authorized or performed. Existing 8B reports retain their historical then-pending state; this 8C report is the new acceptance authority.

Only this new Phase 8C report, STABLE_PREPARATION_CHECKLIST.md and CURRENT_DOCUMENTATION_INDEX.md are precisely staged for the permitted docs-only closeout, with cached diff-check. Ignored local APK/manifest/archive/proof files are not force-added to Git. Final working/index cleanliness, unchanged executable digest and original/archive SHA/manifest identity are verified after committing; the Git commit is a documentation closeout, never a new artifact source identity.
