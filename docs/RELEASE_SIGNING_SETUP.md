# Release signing setup

## Current policy — Phase 8B-R3, 2026-10-02

LEGACY SIGNING CONTINUITY VERIFIED. Release variant signed with the legacy existing signing certificate; not a Debug build or promotion of historical Debug APKs.

Mapping: `buildTypes.release → signingConfigs.release → .release-signing/legacy-debug.keystore`, existing alias and unchanged identity; `debuggable=false`. Approved fingerprint: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`. Public policy: `scripts/release-signing-policy.json`. At Phase 8B-R3 the source version was 1.0.59/vc60 (historical context, not current version authority). Current artifact authority is [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json); engineering status is [CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md). Signing policy itself is unchanged.

Default local gate: `pwsh -NoProfile -File scripts/with-release-signing.ps1 node scripts/check-release-signing-readiness.mjs`. The wrapper loads existing legacy credentials locally into child environment variables, never prints them and restores the caller environment. No new tracked password is added; the existing historical Debug configuration is not rewritten. The checker now performs keytool verification of fingerprint, PrivateKeyEntry, alias, store password and private-key password, in addition to ignored/untracked reference and independent Release wiring checks. Child errors/CSR bytes are captured and never printed. Gradle Release tasks invoke this gate and fail closed. CI still needs protected credential injection; no CI setup is claimed.

New RSA-3072 identity `0e3cee2c81b020584cbcb820521d193c95d0d7dc51258beba1c5ac0be4e4a018`: GENERATED, PRESERVED, INACTIVE for the current package. Rotation DEFERRED. Private material, DPAPI envelope, public proof and lineage are unchanged. Optional read-only preservation gate: `pwsh -NoProfile -File scripts/with-release-signing.ps1 -RotationCandidate node scripts/check-release-rotation-readiness.mjs`. This flag permits only that proof checker; it is not Release signing authorization. Use PowerShell 7 (`pwsh`) for the existing DPAPI implementation. The old rotation-signing helper refuses deferred rotation before creating output.

Keep restricted ACLs and owner-controlled encrypted offline backups of both identities plus recoverable passwords/proof. DPAPI LocalMachine is not a portable password backup. No key/credential regeneration, export, deletion or ACL change is part of this phase. Future rotation requires a dedicated authorized phase with target-version/multi-device overlay/data verification and rollback/recovery planning.

Future authorized RC: clean committed actual source → Release build using the default legacy wrapper → aapt confirms package/version/non-debuggable → apksigner verifies approved legacy fingerprint → embedded source identity/manifest/full audits → fresh owner overlay/data/function acceptance. A previous verification APK is not evidence for today's modified source. This phase runs only Debug compilation and Release configuration dry-run, not assembleRelease or publication.

Owner-provided same-certificate overlay acceptance: [record](LEGACY_SIGNING_OVERLAY_UPGRADE_ACCEPTANCE.md). This is not agent-tested device evidence or proof of new-key rotation. Dependency governance remains independent; a signing PASS never waives the four audit gates.

## Historical Phase 8B-R signing-rotation setup — superseded, not current instructions

Status (2026-10-02): LOCAL SIGNING IDENTITY AND ROTATION READY; DEVICE INSTALL UNVERIFIED.

After explicit owner confirmation, a new RSA-3072 Release identity and Debug-to-Release signing lineage were created. The original Debug key is preserved unchanged. Never send credentials in chat or commit them. Historical Debug signing is not a historical Stable Release identity.

Local private material is under ignored `.release-signing/`: `release-identity.p12`, `legacy-debug.keystore`, `debug-to-release.lineage`, and `credentials.dpapi`. The password uses Windows DPAPI LocalMachine protection with a protected directory DACL granting only `minc`, SYSTEM and the authorized Codex sandbox account FullControl. Machine-scope encryption relies on this restricted DACL; it is not portable to another Windows installation. An initial-context encrypted credential backup is retained locally, not tracked. Owner-controlled encrypted offline backup and recovery remain required before distribution; copying only the DPAPI envelope is not a portable password backup.

The owner account `DESKTOP-RS33JN1\\minc` successfully ran the cryptographic readiness checker and Gradle Release dry-run. Key regeneration is forbidden. `provision-release-identity.ps1` refuses an existing directory; do not rerun it. `migrate-signing-credential-context.ps1` is a one-time compatibility migration and refuses a migrated credential.

Public new certificate SHA256: `0e3cee2c81b020584cbcb820521d193c95d0d7dc51258beba1c5ac0be4e4a018`. Legacy ancestor SHA256: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`. Approved public policy is in `scripts/release-signing-policy.json`.

From repository root, run `pwsh -NoProfile -File scripts/with-release-signing.ps1 node scripts/check-release-rotation-readiness.mjs`. The wrapper decrypts locally, passes passwords via child process environment, and restores environment variables on exit. It never prints passwords. This checker verifies both actual private-key entries, certificate fingerprints, exact lineage bytes and installed-data/rollback capabilities. The reference-only checker below is insufficient on its own.

Environment variables take precedence per field:

- ELECTRO_RELEASE_STORE_FILE
- ELECTRO_RELEASE_STORE_PASSWORD
- ELECTRO_RELEASE_KEY_ALIAS
- ELECTRO_RELEASE_KEY_PASSWORD

Alternatively use ignored `android/signing.properties`, with keys `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Use single-line ASCII `key=value` syntax, no escaping, and forward-slash paths. Relative store paths resolve from `android/`; prefer an external keystore. Local properties and internal keystores must be ignored AND untracked, including the index. CI must inject protected secret environment variables; no CI credential provisioning is claimed here.

Run `node scripts/check-release-signing-readiness.mjs`. Output contains no credential values. Exit 1 means not ready. Exit 0 checks references only, not keystore format, password validity, certificate fingerprint or owner approval. Those require later owner-authorized signing and apksigner verification. A renamed Debug keystore is not legitimized by reference checks; later certificate verification remains mandatory.

All app Release tasks run the cryptographic rotation checker before execution and fail closed. Debug tasks retain their original signing and do not require Release credentials. No Release APK is built in Phase 8B-R.

Future authorized release workflow: build the non-debuggable Release from clean version-bumped source with the wrapper, then use `scripts/sign-rotated-release.mjs INPUT NEW_OUTPUT` with the same wrapper. Output must be a new file under ignored `.release-work/`; input is preserved. Raw Gradle output lacks the rotation proof and must not be offered as an overlay upgrade. The helper supplies old and new signers and the approved lineage: older signature schemes use the legacy ancestor, API 33+ uses the new certificate through v3.1 rotation. Verification targets API 36 (Android 16), not a promise of all-device compatibility. The ancestor retains installed-data capability and has rollback disabled. This is not promotion of old Debug APKs to Stable.

An APK with successful signature/lineage verification still needs actual Android 16 overlay-install testing, including preserved database and correct displayed version. Do not uninstall to simulate a successful upgrade. Build, archive and distribution require separate authorization.
