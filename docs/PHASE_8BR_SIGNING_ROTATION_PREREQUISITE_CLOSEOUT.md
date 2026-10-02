# Phase 8B-R signing rotation prerequisite closeout

Date: 2026-10-02. Scope: owner-confirmed long-term key creation, data-preserving signing rotation and first-Stable baseline approval. App stays 1.0.58 / versionCode 59. No calculation, database or experiment data structure changes.

## Implemented prerequisites

- Generated a distinct RSA-3072 Release key, preserved the original Debug key byte-for-byte and created its cryptographic rotation proof. Public fingerprints and exact lineage digest are committed in `scripts/release-signing-policy.json`; private material is ignored and never staged.
- Restricted private directory access to owner `minc`, SYSTEM and the authorized sandbox account. Fixed a discovered sandbox-only credential context by migrating password encryption to Windows DPAPI LocalMachine and applying DACL-only access updates. No key was regenerated. Owner-account cryptographic readiness and Gradle `:app:lintRelease --dry-run` both passed; dry-run is not Release lint execution or compilation.
- Added fail-closed Release task readiness, guarded rotation signing into new ignored scratch outputs, target API 36 signature checks, explicit Release manifests and decision-bound first-Stable validation. Legacy Debug manifest compatibility remains covered.
- Owner confirmation approves first-Stable baseline 1.0.58/vc59 and target 1.0.59/vc60. Historical pending-state text remains preserved under the historical draft heading; old Debug archives are not Stable ancestors.

## Verification and boundaries

Targeted signing/governance tests: 17 passed. Full final gates are captured after the clean implementation commit in ignored `.release-work/`; inspect their actual exit codes rather than treating this report as a Stable certificate. Expected total after added rotation tests: 633 tests / 61 files. Four audit gates cover root and isolated tooling, full and omit-dev; no audit exception or forced incompatible override is introduced.

No version bump, `assembleRelease`, signed Release APK, archive, tag, push or publication occurs in this phase. Current pre-bump Stable intentionally remains blocked. The rotating APK helper exists but has NOT been exercised on a generated Release APK; actual artifact signing and Android 16 overlay upgrade remain UNVERIFIED. No claim of retained device data is made without that test.

Before distribution, the owner must arrange a recoverable encrypted offline backup of both keys, lineage and password; DPAPI alone is machine-local and is not disaster recovery. Next authorized Phase 8B must bump canonical version, build clean non-debuggable Release, apply/verify the approved rotation, create the first-Stable manifest, run all strict gates and test overlay installation without uninstalling. Stop on any certificate, version, provenance, audit or device-data mismatch.
