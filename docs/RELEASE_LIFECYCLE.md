# Targeted delivery and local Stable lifecycle

These tools do not build/sign Release APKs, authorize themselves, run Git commits,
tag/push/publish, or certify offline/public/immutable distribution. Supplying a
JSON approval is a record of **separate human authority**, never a replacement
for obtaining it. Do not fabricate an approval from a fixture or old acceptance.

## Targeted delivery and independent history audit

```text
npm run apk:collect -- --debug
npm run apk:collect -- --debug --apply
```

Default is read-only. `apk:debug` builds the normal Debug gate and then uses this
targeted apply. One explicit current Gradle Debug target must match current
Git/source/version and the approved signer. A Release request is a hash-pinned
JSON `{kind:"release", apkFile:PROJECT_PATH, material:FROZEN_MATERIAL_DESCRIPTOR}`
passed as `--request PROJECT_FILE REQUEST_SHA256`, optionally `--apply`.
It reuses the Phase 2 exact verifier and remains **release-history / NOT PROMOTED**.

No recursive APK/history scan is performed. Existing catalog rows are carried
without re-certification; old receipts are not normalized or rewritten. The
generation pointer guards concurrent updates, and the current authority is never
changed. Source/target/signature conflicts still block that target.

`npm run apk:history-audit` is separate and read-only: current/previous are
critical; each historical receipt has its own result. A corrupt/missing unrelated
historical item makes the history audit FAIL, not a valid Debug build/collection
FAIL. This is honest partial scope, not a waived history test. The legacy broad
collector remains for explicit compatibility/forensic callers and regression
coverage, but is no longer the normal npm delivery entry point.

## Explicit immutable request and human records

A promotion request has `operation:"promote"`, `authorization:{path,sha256}`,
`acceptance:{path,sha256}`, and `material` (Phase 2 exact descriptor).
Target material must already be an existing **accepted, inventoried, immutable
local archive under outputs/releases**; this engine does not invent an archive,
rewrite its original manifest, or create a different APK. Archive preparation is
an explicit prerequisite, not an implicit build/archive fallback.

The authorization record must include `ownerApproved:true`, `operation:"promote"`,
`expectedAuthoritySha256`, exact `apkSha256`, `manifestSha256`, `acceptanceSha256`
and nonempty `approvalEvidence`. The acceptance record must say
`status:"DEVICE ACCEPTANCE PASS"` for exact `artifactSha256`, `appVersion`,
`versionCode`. No missing per-device/model/install subchecks are invented.

`operation:"retire"` instead requires `apkFile` and a separate hash-pinned
authorization record with that operation, exact canonical `apkFile`, `apkSha256`,
`expectedAuthoritySha256` and approval evidence. Only a nominated retired
authority's originally inventoried binary is eligible. Current/previous originals
and same-hash aliases, evidence files, broad directories and arbitrary duplicates
are never deletable through this API. Request/plan paths must stay in the project.

## Plan / prepare / apply / recover

```text
npm run release:lifecycle -- plan PROJECT_REQUEST REQUEST_SHA256
npm run release:lifecycle -- prepare PROJECT_REQUEST REQUEST_SHA256
npm run release:lifecycle -- apply PLAN_ID
npm run release:lifecycle -- recover PLAN_ID
```

`plan` is read-only and produces a versioned/typed, SHA-sealed plan with target,
current/previous references, before/after metadata, reasons, owner/acceptance pins,
clean verifier Git/source and immutable file guards (real path/hash/size/dev/ino).
Missing/damaged target/current/previous or stale/conflicting authorization fails.
`prepare` persists only a journal under `outputs/lifecycle/<PLAN_ID>/`.

`apply` rebuilds/revalidates the plan, refuses source/material/index/authorization
drift and acquires the shared delivery lock. An actual promotion additionally
runs the **real current live/fresh security checker**, not an uploaded PASS-file
bypass. The old signer, single-advisory exception/32-test identity and all current
security rules remain unchanged. This gate's raw receipt is retained in the journal.

Frozen promotion is not a new-build manifest check: its original policy-file hash
is not required to equal today's approved policy hash. Instead every frozen root
and Drizzle lock entry must still be covered by current audits (only extra dev
verifier tools are allowed), and an exception-backed target must match today's
approved installed backport/graph/suite/advisory identity and project scope.
Changed/revoked identities fail; truthful clean snapshots cannot borrow a newly
required exception. Brand-new Release generation/preflight remains strict-current.

Promotion creates a separate immutable Stable receipt and generation, refreshes
compatibility indexes, then replaces the sole canonical authority as the commit
point. Old RC/Stable receipts/manifests are not rewritten; a Stable APK is not
copied to create a permanent mirror. During a transient pointer/authority mismatch,
readers fail closed pending recovery, not expose a false coherent Stable snapshot.
Demotion retains the older binary until **separately** authorized retirement.

Retirement first moves just the exact binary into its transaction quarantine,
publishes metadata-only availability, then persists commit and removes that exact
quarantine file. Ordinary precommit errors restore the original binary and old
indexes. A committed purge failure preserves the journal/lock for recovery; no
replacement file is ever deleted. Original manifest, acceptance, signature,
archive index and historical receipt bytes remain.

Writes use fsynced temporary files and atomic per-file replacement. Ordinary
precommit failures roll back; process death before promotion authority replacement
rolls back, after it rolls forward. Retirement uses its journal commit marker.
An already completed apply/recover is idempotent but still checks final state;
external conflicts, live owners, wrong plan IDs, reparse paths or changed material
preserve evidence and refuse automatic recovery. There is no force/bypass switch.
Legacy publication recovery refuses lifecycle locks. Legitimate in-flight authority
edits are distinguished from unrelated Git edits; all other baseline drift blocks.

This is tested **process-termination recovery**, not a multi-file atomic filesystem,
host-power-loss guarantee, external backup, or offline recovery certification.
After a real authorized promotion, its tracked authority change still needs the
owner's normal precise closeout commit; the tool never commits automatically.
No scratch/worktree sweep is added: only verified clean worktrees may be removed
through Git; failed or unknown worktrees must remain for investigation.

Offline recovery: **PENDING / NOT VERIFIED**. Test fixture approvals/native adapters
are test-only, never valid production material or human acceptance.

History audit preserves an original `release-history` receipt even when its exact
bytes were later promoted independently. Its unverified acceptance stays unchanged;
it is not itself a Stable nomination. Immutable identity/signature facts must still
match the independently verified canonical archive. Missing historical binaries
remain explicit audit findings, not silently repaired or re-certified.
