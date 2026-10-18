# Development friction remediation — Phase 2

Started 2026-10-18; completed 2026-10-19 Asia/Shanghai. Evidence directory retains
the start date: `outputs/audits/development-friction-phase2-20261018/`.

**PHASE 2 COMPLETE / LOCAL VERIFICATION PASS.** This is maintenance of release
validation boundaries, not a new Release, Stable promotion or fresh device test.

## Implemented boundaries

### 2A — explicit task roles and read-only doctor

`npm run release:doctor -- --profile development` separates ordinary development
from `new-candidate`, `frozen-artifact` and `promotion-preparation`. The doctor
reports canonical/expected version, Git/source, JDK/SDK, project browser, signing
references, trusted archives and current patch-policy identity. It performs no
build, signing, deletion, authority/index update or promotion.

Development may equal current Stable and contain work in progress. A new
candidate requires independently supplied expected version/vc, clean known source
and both increments; it reuses Stage 1's target contract. Missing/conflicting
intent and dirty/non-increasing candidates remain blocked. Actual current
1.0.62/vc63 was checked: development diagnostic PASS, same-version new candidate
correctly FAIL. Diagnostic success is not authorization or Release certification;
private-key readiness and live/fresh security remain separate gates.

### 2B — independently verified frozen material

`npm run release:verify-frozen` requires explicit original APK, manifest and
inventory SHA256 pins. It verifies contained existing paths and complete inventory
before aapt/tar/apksigner, then native APK metadata, embedded provenance, approved
legacy certificate and original lineage. Native exit/stdout/stderr and structured
failure stages are returned. No version-folder scan or same-version fallback.

Original build identity and verifier identity are separate. Project-local
relocation accepts an explicitly imported original authority with its hash and a
previous-archive location; original manifest/index hashes still govern. No old
absolute pathname is rewritten or used to borrow outside-project material.

The strict new-build preflight still requires current version, clean Git/current
source and current security validation. Its missing-APK check now precedes tar,
and it checks the project boundary and reports inspection errors. There is no
historical-proof switch in the new Release generator/preflight.

### 2C — historical proof versus current security

Trusted archive/retired metadata/previous-lineage readers now validate historical
security through original build Git blobs, not today's installed patch files.
The original manifest is hash-authenticated before archive resolution uses it.
Policy, patch/spec, security suite, dependency graph, mapping and original
fresh-install receipt identities must match. Historical Git code is never run.

Inventory confirmed current 1.0.62 and previous 1.0.61 archives lack a standalone
policy snapshot; retired 1.0.59 has its original v1 policy file. All three original
build commits' required blobs were readable and their hashes checked. Reported
origin is `original-build-git-blob`, not a fabricated original archive snapshot.
Missing/forged material fails closed. v1 remains limited to its original frozen
scope; two different approved policy fixtures are tested independently.

This proves original recorded security facts, not present-day installation
recommendation or a rerun of historical tests. Current revocation/advisory review
remains separate. New Release generation retains four actual audits, live
advisory review, current and independent fresh-install 32-test identity checks;
an old PASS cannot certify new source. No exception whitelist/fingerprint changed.

## Commits and reproducible validation identity

- `2e541f5`: historical security reader and explicit archive/lineage boundary;
  six precisely staged files.
- `8c10c685cc4cda346ff509d2917e86b1feef4a8f`: read-only profiles, frozen verifier,
  missing-file fix, tests and usage documentation; seven precisely staged files.
- Final closeout is a separate three-file docs-only commit, recorded by final
  evidence/HEAD. No broad staging, tag, push or public publication.

Engineering/security/fresh-checkout baseline: clean `8c10c685cc4cda346ff509d2917e86b1feef4a8f`.
Canonical source: `9be0f403b0229967fe88d8c3df4b7e554f662d6b6ef9a46ec72b8ced582479b1`
(`electrocatalysis-source-v2-lf`). Subsequent docs-only closeout does not replace
the artifact's original source or change this executable digest.

## Verification actually executed

| Gate | Result |
| --- | --- |
| Targeted positive/negative regression | 7 files / 184 PASS |
| Canonical full tests, main | 80 files / 1034 PASS; zero skipped |
| Independent fresh checkout/install/browser/full tests | 80 files / 1034 PASS; zero skipped |
| Main lint / typecheck / diff | PASS |
| Main Web / Mobile / Android Debug | PASS |
| Exact current and previous Stable | Both PASS; original identities preserved |
| Retired 1.0.59 history | Metadata-only proof PASS; binary remains absent / NOT REVERIFIED |
| Fresh checkout imported original material | PASS; same original APK/manifest, distinct verifier identity |
| Development doctor / same-version candidate negative | PASS / correctly BLOCKED |
| Fresh live security and independent install | CONDITIONAL PASS under unchanged exception |
| Legacy private-key readiness | LEGACY SIGNING CONTINUITY VERIFIED |
| Enumerated protected files | 102 paths, zero hash changes |

Root-full audit retained real exit 1, GHSA-vfj7-8cjw-p6xm only, eight High affected
entries. Root omit-dev and both Drizzle-tooling audits remain exit 0 / zero.
Current and independent fresh security suites each passed 32 tests, bound to the
baseline above. Fifteen raw security evidence files are copied to retained
`host-permission-run/security-evidence/` with a hash inventory. No audit-clean claim.

The first sandbox execution **failed** (103 failed / 931 passed) due to loopback
`ERR_NETWORK_ACCESS_DENIED`, junction `EPERM` and MSYS `0xC0000022`. Its full raw
failure remains. The identical committed source/config passed under explicitly
approved host permissions; no timeout/concurrency/assertion was relaxed. See
`SANDBOX_FAILURE_NOTE.md`. The ignored inventory helper also had an absolute-path
`join` mistake, corrected to `resolve` without touching original archives.

Successful fresh verification material/worktree was removed through Git after
checking clean identity. No preexisting unrelated scratch/worktree was cleaned.
No remote Linux CI or new human-device acceptance was executed or claimed.

## Stable and product boundaries preserved

Current Stable remains **1.0.62 / vc63**, exact APK:
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`.
Manifest: `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`.
Its original build commit remains `033a9fc77dc34a979d02df072bb95fde47977590`,
source `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66`.

Previous 1.0.61 binary and all original manifests/indexes/receipts remain intact.
1.0.59 binary was not recreated. No Release rebuild/resigning/version bump,
new RSA activation, Stable change, APK retirement or production science/UI/schema/
data change. Android Debug was built solely as a canonical verification gate.

Offline recovery remains **PENDING / NOT VERIFIED**. Neither historical Git blob
availability nor fresh material relocation establishes public/immutable readiness.

## Evidence and next step

See [task usage](RELEASE_TASK_PROFILES.md),
[retained evidence](../outputs/audits/development-friction-phase2-20261018/),
`host-permission-run/SUMMARY.json`, `PRE_DOCS_CLOSEOUT.json`,
`FRESH_RELOCATED_EXACT.json` and final verification records.

Next is **Stage 3, not executed**: targeted collection and separate history audit;
explicit target/current/previous/retired plans; prepare/apply/recover journal with
per-transition failure injection and idempotence; owner-authorized exact retirement
after successful Stable validation/publication consistency. Full detailed plan:
[NEXT_PHASE_PLAN](../outputs/audits/development-friction-phase2-20261018/NEXT_PHASE_PLAN.md).
It requires separate owner authorization; implementing tools would not by itself
authorize an actual new Stable promotion or deletion.
