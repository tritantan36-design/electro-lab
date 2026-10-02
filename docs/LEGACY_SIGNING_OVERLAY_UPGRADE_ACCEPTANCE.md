# Legacy signing overlay upgrade acceptance

2026-10-02 · Same-certificate continuity; not new-key rotation.

## Owner acceptance and its limits

Source: owner-supplied `electrocatalysis_lab_phase_8br3_legacy_signing_continuity_upgrade_safe_release_prompt.md`, sections 3, 14–16. It explicitly reports existing app → Release variant signed with the legacy existing certificate: overlay installation PASS, uninstall required NO, existing data retained PASS, core functions PASS. Android 16 was provided earlier by the owner. These conclusions are owner acceptance, not a device test performed by this agent.

Exact installed versionName/versionCode: **NOT RECORDED** from device metadata. Earlier owner wording was `1.0.58.59`; do not convert that into an adb extraction. Exact installed APK bytes/hash/certificate extraction from the device: **NOT RECORDED**. Precise installation command or installer equivalent (`adb install -r` versus system installer), device model/build, installation timestamp and per-item functional results: **NOT RECORDED**. Uninstall performed: NO per supplied acceptance. Row-by-row database export/hash comparison: **NOT RECORDED**; no claim of 100% cryptographically verified rows.

Package under this acceptance policy: `cn.minc.electrocatalysislab`. Approved legacy fingerprint: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`. New verification artifact in the project is 1.0.59/vc60, inspected below. Exact correspondence between retained file bytes and the owner-installed bytes: **NOT RECORDED**; the owner's generalized success is not fabricated artifact-specific installation telemetry.

## Independent read-only APK evidence

Actual aapt/APK hashing/apksigner verification was performed, not inferred from filenames. Both inspected builds have package `cn.minc.electrocatalysislab` and the approved legacy certificate above.

| Existing artifact | Actual version | Debuggable | Bytes | SHA256 |
| --- | --- | --- | --- | --- |
| `outputs/releases/1.0.58-vc59-2026-09-30/electrocatalysis-lab-1.0.58-vc59-debug-copy.apk` | 1.0.58 / 59 | true | 4621897 | `a108663448d480c9f91d39641c303f5eb21179d413f97515bd467ae6138586dd` |
| `outputs/releases/1.0.59-vc60-2026-10-02-legacy-overlay-test/ElectrocatalysisLab-1.0.59-vc60-legacy-overlay-test.apk` | 1.0.59 / 60 | false | 3633890 | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` |
| Same directory, `ElectrocatalysisLab-1.0.59-vc60-legacy-overlay-test-copy.apk` | 1.0.59 / 60 | false | 3633890 | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` |

Signatures verify successfully; the updated Release verifier also accepts the existing legacy Release artifact at validation SDK 36 and returns legacy-continuity/deferred, no active signing rotation. The historical Debug artifact remains Debug evidence and is not previous Stable lineage. These older files do not certify current changed source, a clean current RC, or new UI behavior. No artifact was rebuilt, renamed, overwritten or given invented provenance for this evidence.

## Required smoke checks for each future RC

Perform a genuine overlay install without uninstalling, then record exact old/new versions, package, installer method, device OS/model, target APK hash and certificate, and results for: launch; displayed version; existing records, curves, electrolyte templates and settings; new experiment save; old record detail; Calculate; Insights; Records. Capture pre/post data evidence appropriate to the claim. Same-certificate continuity does not waive these per-RC checks or imply every device has been tested.

New RSA key remains generated/preserved/inactive; rotation deferred. No cryptographic rotation PASS, all-device compatibility, or Stable release approval is claimed.
