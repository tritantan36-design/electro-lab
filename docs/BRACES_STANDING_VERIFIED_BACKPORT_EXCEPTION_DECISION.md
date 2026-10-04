# Owner standing decision — verified braces backport

Approved 2026-10-04 through the owner's supplied Security Exception Governance v2 execution document. This supersedes the v1 version-bound decision for new current validation, not historical evidence. The old 1.0.59 decision, reports, APK and manifest remain unchanged.

Owner authorizes continued use of the existing verified braces backport across future **electrocatalysis-lab 1.x** app releases only while all canonical security identities, live advisory semantics, dependency graph, patch bytes, security regressions and production/tooling audits remain exact and valid.

This is a **STANDING VERIFIED-BACKPORT EXCEPTION**: temporary, project-scoped, owner-approved, security-identity-bound, fail-closed, live-revalidated and revocable. Not permanent approval, not another project's approval, not 2.x approval, not permission for any new advisory or broad High waiver.

## Exact eligibility

Canonical policy: `scripts/security-exceptions.json`, policyVersion=2, root-full-audit-only scope, governanceMode=standing-security-identity, versionBinding=security-identity-only. ProjectScope binds project `electrocatalysis-lab`, package `electrocatalysis-lab-pwa`, applicationId `cn.minc.electrocatalysislab`, majorVersion=1. Actual package/Capacitor identities are checked independently; current SemVer/versionCode remain valid recorded context. No specific patch version/code is an eligibility identity.

Only `braces@3.0.3`, GHSA-vfj7-8cjw-p6xm / CVE-2026-93687, exact original tarball integrity, exact eight-entry propagation map and relevant locked/installed dependency graph. No patch/lock/backport/suite upgrade or repinning is authorized. Original five file hashes are still fixed by the approved specification.

| Identity | Exact SHA256 |
| --- | --- |
| Patch specification | d689e75ee5bd16a09229d5b7defd9936479f9aa447e83fc090ac8b28bf9410eb |
| Patch application script | 212ca41965a5f878c090f399c85148d0024a87e34fe76822c82be6ecce9779bd |
| Five postimages aggregate | 979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8 |
| 32-test security suite | afd03eaf9bc1a66d24597f39f93750bfae6928e51e1c5e6732006fdb5b66a4ad |
| Semantic advisory baseline | 726c22c1ebb4bd5ba6efcf8b70b73ee0188cd4fcaba88e09663f00af3a20e9fb |
| Relevant dependency graph | e92ad8439b3455b2a4ced2347866e34ebd364a008dcfcbc30da91108fa6c2993 |
| Audit propagation map | d26eb609a8c3b882f5b1d0eda6d68e7930a214c398c739d51118f32cb4a042b5 |
| New canonical v2 policy | 8d76e711336bf21ac50cb215badca5238ccb28c22068320a5fe9432faadc72d9 |

The new policy hash is a semantic objectDigest using canonical sorted JSON, not the old v1 policy fingerprint. Base integrity remains `sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==`.

## Required revalidation and expiry

Each use must run all four actual audits, live official GitHub advisory and npm latest queries, current installed-byte identity/32 regressions, and a newly created independent clean detached checkout npm ci/postinstall/installed hashes/32 regressions/source identity. No old receipt, cached metadata approval, skip-fresh, bypass or override CLI is allowed. This fresh security check is not a substitute for full fresh Release engineering.

Root full remains actual exit 1 / 8 High affected package entries / one underlying advisory, with a separate CONDITIONAL PASS only after every gate succeeds. Other three audits require actual exit 0 / zero. Network/malformed evidence always fails closed. Normal audit-zero needs no exception.

Expiry/review triggers: ownerApproved=false, unsupported project/major, additional advisory at any severity, altered advisory semantic content/range/CVSS/CWE/withdrawal/fix/references, dependency graph/mapping drift, package/integrity/spec/script/postimage/aggregate/suite drift, failed tests/fresh install, production/tooling finding, any official newer braces release or non-null first_patched_version. Review before every Stable and every dependency/advisory update. REMOVE WHEN OFFICIAL FIX AVAILABLE, after separately authorized evaluation/migration and all regressions/audits; never silently repin approval.

## Manifest/history and phase boundary

New manifests record current app version/vc as artifact context, exact securityAudit and applied/id/type/governanceMode/versionBinding/projectScope/ownerApproved plus new policy and patch fingerprints/source-bound fresh evidence. No releaseLine eligibility field is emitted. Current required/live validation rejects legacy version-bound approval; optional historical schema reading remains compatible and cannot certify a new release.

This governance phase retains 1.0.60/vc61, signing/science/schema/UI and original 1.0.59 accepted authority. No assembleRelease, Release manifest generation, Stable archive, device acceptance, tag, push or public distribution. After governance PASS, restart a new clean main/fresh/full Release workflow rather than resume the previous interrupted state. Offline recovery remains PENDING / NOT VERIFIED.
