# Stable Promotion 1.0.61 / vc62 — 2026-10-09

## 1. Executive summary

STABLE PROMOTION 1.0.61 / vc62 PASS. Current Local Stable is the exact owner-accepted Release APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`.

The accepted APK was not rebuilt, resigned, or replaced during Stable Promotion.

## 2. Owner Device Acceptance Authorization

Owner explicitly confirmed manual acceptance PASS for this exact SHA in the current conversation and supplied the Stable Promotion document specifying it. See [device acceptance report](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md).

Overlay install, data retention, core functions and latest UI: PASS — OWNER CONFIRMED (overall attestation). Device model, Android version, previous installed version, acceptance exact timestamp and individual action details: NOT RECORDED. No agent device testing or invented item-level execution record.

## 3. Exact Accepted APK Identity

Version/package: 1.0.61 / vc62 / cn.minc.electrocatalysislab; bytes3600591; debuggable=false. Actual aapt inspection and actual signature verification were rerun read-only.

SHA256: `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`.

Accepted RC directory: `outputs/apk/release-history/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/`.

## 4. Exact Manifest Identity

Manifest SHA256: `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`.

APK, embedded provenance, manifest, approved signer, package/version/bytes/schema and frozen source identity match. Manifest remains byte-identical; its original frozen apkFile and previousStable references are not rewritten for the Stable archive path.

## 5. Frozen Executable Source Identity

Build/executable commit: `5b26010ceef4f13f4dc0297c3230c26a59533d3d`.
Source SHA256: `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`, format electrocatalysis-source-v2-lf.
Root lock SHA256: `1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab`.
Tooling lock SHA256: `d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c`.

Both locks and actual source digest were rechecked. No executable diff, app/version/schema, dependency, UI, scientific calculation, signing or security-policy modification during promotion.

## 6. Signing Identity

Exactly one approved legacy signer: `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`. API36 crypto verification PASS, legacy-continuity; rotation deferred and new RSA inactive. No resigning.

## 7. Security Status

The exact RC completed fresh full engineering/security and artifact-aware full preflight in [Release Preparation](RELEASE_PREPARATION_1_0_61_VC62_UI_REFRESH_REPORT.md). Promotion validates the existing manifest/evidence identities without rerunning installation, 863 tests, builds or live audits; it does not claim a new live security check.

Truthful accepted-artifact status: root full audit exit1 / 1 distinct GHSA-vfj7-8cjw-p6xm / 8 High affected entries; root omit-dev, tooling full and tooling omit-dev exit0/zero. Governance CONDITIONAL PASS / existing exact braces verified-backport / exception.applied=true. **Not npm audit clean / not zero vulnerabilities.** Policy and exception unchanged.

## 8. Previous Stable Authority

1.0.59 / vc60 APK SHA `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`, manifest SHA `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`. It remained active until the new archive and acceptance verification passed.

## 9. Stable Archive

Actual archive: `D:/GPT/projects/electrocatalysis-lab/outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`.

Contains exact APK, byte-identical RELEASE_MANIFEST, BUILD_PROVENANCE, SIGNATURE_VERIFICATION, INDEPENDENT_ARTIFACT_VERIFICATION, PLUGIN_REGISTRATION, DELIVERY_RECORD, RELEASE_CANDIDATE_STATUS, original checklist, owner acceptance report, release preparation report, new read-only archive verification, ARCHIVE_INDEX and STABLE_PROMOTION_REFERENCE.

Original RC status/checklist remain byte-identical historical PENDING snapshots. Separate owner report and archive/promotion authority record the subsequent PASS; no old evidence is forged or rewritten.

## 10. Byte-for-byte Artifact Verification

Each copied source/destination was compared using Buffer.equals, then SHA256 and bytes. Inventory records filename, bytes, full SHA and actual source location. Twelve copied files and one generated promotion reference were rechecked.

ARCHIVE_INDEX SHA256: `4a5c4cf84d25e92c42477021f3c730adf58f498ca94f88a59269d655801598a1`.
Stable APK and manifest retain the exact hashes in sections3–4. Archive inventory excludes self-hashing ARCHIVE_INDEX; its SHA is stored separately in tracked authority.

## 11. New Stable Authority

Canonical tracked metadata: [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json); byte-identical local mirror `outputs/apk/LATEST_STABLE.json`. SHA of authority bytes: `12a3aa71dd5f2e7856eb09aed9681b4182df03e3715c630d0846dd493468b043`.

INDEX and current CATALOG identify the accepted Release, never 093cd526 Debug. New pointers were generated only after archive/source/signature/acceptance/inventory PASS.

Existing apk-delivery.mjs hardcodes the historical 1.0.59 STABLE_SHA and has no current-Stable updater. No executable/script edit was allowed, so a separate tracked authority plus Latest Stable mirror was established. The collector remains a historical discovery tool, not promotion authority. Future collect/debug runs can regenerate INDEX/CATALOG snapshots; consult LOCAL_STABLE_AUTHORITY/LATEST_STABLE for Current Stable, as clarified in [delivery rules](APK_DELIVERY_RULES.md). Automatic collector integration is not silently claimed or implemented.

## 12. Historical Stable Preservation

Original 1.0.59 archive, APK, manifest and other files unchanged. New authority labels it Historical Stable / Superseded by 1.0.61. No deletion, renaming, resigning or editing of historical archive bytes.

## 13. Superseded RC Preservation

07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf old RC and c6bcf0228fa7cc61a5f19e7c8a62cf8bc54860fe43b17a268c7fbc214b21834b manifest rechecked unchanged. Status in current authority/catalog: Superseded Release Candidate / PRESERVED / NOT PROMOTED. Original snapshot files unchanged; no Debug APK promoted.

## 14. Offline Recovery Boundary

PENDING / NOT VERIFIED. Local Stable PASS does not mean public/immutable disaster recovery or distribution readiness. No offline recovery execution, tag, push, GitHub Release, public distribution or store upload.

## 15. Git and Documentation Closeout

Starting HEAD5b26010; actual pending changes were only 3 known release-closeout docs, index empty. Promotion verifier found no unknown executable diff.

Exact first docs commit `716564bbab20c368aacdda96e4204ca3fb9df94d` recorded Release Preparation, owner acceptance, current index/checklist. After commit clean; executable digest/commit unchanged, then archive verification passed.

Final docs-only closeout includes this report, LOCAL_STABLE_AUTHORITY, APK_DELIVERY_RULES and the two current state docs. No git add . / -A / -f, no ignored binaries/evidence in Git. Final HEAD/clean source/authority checks are captured after this commit in ignored `.release-work/stable-promotion-1.0.61-vc62-37936e2db212-20261009/final-verification.json` and actual final command output; report cannot contain its own commit hash without another change.

## 16. Final Verdict

STABLE PROMOTION 1.0.61 / vc62 PASS.
LOCAL STABLE AUTHORITY: 1.0.61 / vc62, exact SHA37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a.
DEVICE ACCEPTANCE PASS — OWNER CONFIRMED / APPROVED LEGACY SIGNER.
OLD1.0.59 PRESERVED AS HISTORICAL STABLE; OLD07ee RC PRESERVED / NOT PROMOTED.
OFFLINE RECOVERY PENDING / NOT VERIFIED.
NO REBUILD / NO RESIGN / NO TAG / NO PUSH / NO PUBLIC DISTRIBUTION.
