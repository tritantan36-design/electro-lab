# Local Stable promotion — 1.0.62 / vc63 — 2026-10-18

**STABLE PROMOTION PASS / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / LOCAL STABLE ARCHIVED / RELEASE CLOSEOUT.**

Owner confirmed manual acceptance of the exact frozen RC, then authorized Stable
promotion, deletion of the older 1.0.59 APK, and the narrow retired-metadata tool
repair. No Release rebuild, re-sign, version bump, new key, product/scientific/UI
change, security-policy change, Git tag, push or public publication occurred.

## Frozen artifact and archive

- Current Local Stable: 1.0.62 / vc63, `cn.minc.electrocatalysislab`, non-debuggable Release, 3,605,247 bytes.
- APK SHA256: `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`.
- Canonical APK: `outputs/releases/1.0.62-vc63-2026-10-18-local-stable-532e754db47d/ElectrocatalysisLab-1.0.62-vc63-release-532e754db47d.apk`.
- Original manifest: same archive / `RELEASE_MANIFEST.json`; unchanged SHA256 `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`.
- Archive inventory: same archive / `ARCHIVE_INDEX.json`; SHA256 `88db004101d64283c572585606d2ca7517af5dd94cd097329c082b21dcb7caab`.
- Original executable commit: `033a9fc77dc34a979d02df072bb95fde47977590`.
- Original source SHA256: `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66`, `electrocatalysis-source-v2-lf`.
- Approved legacy certificate / API 36: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`; rotation deferred, new RSA inactive.
- Acceptance: [owner exact-artifact attestation](EXACT_APK_DEVICE_ACCEPTANCE_1_0_62_VC63.md), also copied as archive `DEVICE_ACCEPTANCE.json`. This is overall manual PASS, not invented device/test subchecks.

The original manifest's former RC path and earlier NOT CLAIMED delivery receipt
remain historical snapshots. The RC binary was transferred byte-identically to
the canonical archive and its temporary duplicate removed, not regenerated.
Canonical authority is [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json);
`outputs/apk/LATEST_STABLE.json` is its byte-identical mirror.

## Narrow fix and clean-baseline verification

Root cause and strict metadata contract:
[retired Stable compatibility](RETIRED_STABLE_METADATA_COMPATIBILITY.md).
Exact 5-file tool/tests/docs commit: `36ce8ecb2eeb75082733d439aa063d07d46c274b`.
Clean validation source SHA256: `292fbb65e946375ca71b83341802858fead2bb6c57b76e0736552cd8b5119269`.
This toolchain identity is **not** the old APK's embedded executable identity.

- Targeted collector/delivery regressions: 3 files / 86 PASS.
- Full canonical test run: 76 files / 991 PASS / no skipped tests, original maxWorkers=2; no timeout or assertion relaxation.
- lint, typecheck, diff-check, Web build, Mobile build and Android Debug: exit 0.
- Fresh root/full audit: actual exit 1, only `GHSA-vfj7-8cjw-p6xm`, 8 High affected entries. Other three audits: exit 0 / zero vulnerabilities.
- Existing approved backport exception: fresh live advisory/registry and independent clean installation plus 32 security tests pass, bound to 36ce8ec / 292fbb65. Result **CONDITIONAL PASS**, not audit clean. Policy unchanged.
- Legacy private-key continuity readiness: PASS; original RC rechecked with aapt, exact SHA/size, embedded provenance, signature and original 1.0.61 upgrade lineage.
- Actual production collector and repeat: PASS; repeat copied 0 new bytes. Catalog lists 1.0.62 current, 1.0.61 previous, 1.0.59 unavailable historical acceptance. Verified generation `g-kwuGiC` and all root mirrors match.
- 43 protected evidence/product/governance files: zero hash changes (excluding the two explicitly relocated/deleted binary paths). Original old receipts, manifests and archive indexes preserved byte-for-byte.

Evidence: `outputs/stable-promotion-1.0.62-vc63/retirement-fix/GATES.json`,
per-gate logs, `PREPARED_PROMOTION.json`, `CUTOVER_VERIFIED.json` and
`BINARY_RETIREMENT.json`. The canonical archive includes engineering/signing
logs, fresh security receipts and original-source verification provenance.
The engineering gate generated a Debug APK; it is not the promoted artifact.
No Debug or unrelated RC was deleted this round.

## Retention and remaining boundaries

Current/previous Stable canonical originals are 1.0.62 and 1.0.61. The owner
superseded the earlier retain-1.0.59 decision with “那就删除1.0.59”. Only that
old binary (3,598,239 bytes) was retired, after replacement/previous validation
and two successful collector runs. Its metadata, exact historical PASS,
signing evidence and reports remain. There is no retained local 1.0.59 APK
backup; metadata cannot reconstruct it. The duplicate RC's exact bytes remain
available in the new Stable archive. No net whole-project space saving is
claimed because engineering/verification generated other outputs.

Offline recovery remains **PENDING / NOT VERIFIED**. Public distribution and
immutable Stable distribution readiness remain false. No tag/push/GitHub
Release/public distribution has been authorized. The final precise docs-only
closeout commit and clean Git status are verified after this report is written;
see `outputs/stable-promotion-1.0.62-vc63/FINAL_VERIFICATION.json`.
