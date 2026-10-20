# XLSX research export implementation

2026-10-20. Owner implementation prompt: `CODEX_XLSX_RESEARCH_EXPORT_IMPLEMENTATION.md`.
Source parent: `c49cf89`; exact implementation commit is recorded by Git, not by editing historical release provenance.

## Implemented boundary

- Records filtered/all, Records detail and Insights detail now export XLSX only. Standard-curve CSV and internal legacy CSV scientific regression/benchmark helpers remain, with no experiment CSV user entrypoint.
- Existing repository raw reads → `exportSavedRecords` → dedicated local Worker → installed MIT `write-excel-file@4.1.1` → existing Web Blob / Android Cache + Share. No dependency, lockfile, permission, version or security-policy change.
- Pure projection: `researchRows.ts`; workbook naming/typing/filter/freeze: `recordsExport.ts`; worker/client: `researchExport.worker.ts` / `researchExportClient.ts`. Read-only application service rejects missing/duplicate IDs instead of falling back to normalized UI data.
- `总表` + exact-name catalyst groups, deterministic safe unique names, numeric descending potential, whole-experiment adjacency. Same 56 columns everywhere; plot-ready first12, aggregate/provenance/status afterward. Header-only output is not downloaded for empty selections.
- Actual saved arrays/scalars only. Saved index and signal must both match a unique point result. Ambiguous migrated aggregate copies are left blank. No historical chemistry calculation, mean/SD synthesis, current calibration lookup, database write or schema migration.
- Zero/missing/nonfinite/uncomputed are distinct. Original n and original summaries remain separate; n mismatch and raw absence are labeled. Peaks, primary/byproduct/additional channels and units do not merge.
- Formula-safe literal text; negative numeric potentials unchanged. Long/control-character text and Excel row limits fail with explicit errors, rather than truncating source values or downloading corrupt workbooks.

## Evidence and verification (implementation in progress)

Evidence directory: `outputs/audits/xlsx-research-export-20261020/`.

- `BEFORE.json`: existing exact current/previous Stable native verification, delivery generation/mirror comparison and all original102 hashes PASS.
- `TARGETED_FINAL.log`: 4 files / 33 tests PASS (before later browser-only evidence naming update). Real XLSX writer → independent Node ZIP/deflate + separate XML parser, not a mocked export or just ZIP signature.
- `BROWSER_03.log`: real local Chromium worker/UI download + application/platform tests, 3 files / 13 PASS. Two Excel scopes, cancel, filtered and single-detail export, 1000-record worker timer progress. Native platform API boundary uses mocks, not a claimed physical-device smoke.
- Main canonical/full builds, clean-source/fresh/security and final protected-evidence checks: PENDING at this pre-freeze report revision. Final results will be appended after actual execution.

Initial failures retained: Node large real round-trip exceeded the new test's default5s (9s actual, independent ~336k-cell decode; this new capacity test has an explicit30s budget, no existing timeouts changed); a TypeScript writer FileContent generic was corrected; sandbox loopback access denial and an exact button-name selector mismatch were diagnosed, not bypassed. Original tests/concurrency/assertions remain intact.

The first clean implementation `23398a2` passed all main engineering gates and live/fresh security, but a separate first-ever-offline-export probe found that lazily fetched Worker code was unavailable. `OFFLINE_FIRST_EXPORT_PROBE.json` retains that real failure. The correction bundles the worker inline with cached application JS, without changing Service Worker policy or adding network/permissions. A new real Chromium test uses a production memory-build (Vite dev deliberately serves workers over HTTP), disconnects before its first export and independently parses generated XLSX bytes. The regular UI tests still verify actual downloaded files. `OFFLINE_TARGETED_02.log`: 4 browser tests PASS. The earlier unbounded SW-cache-key wait was stopped; it was diagnostic-only, not a test PASS. The failed dev-mode offline test and cascading UI failures are retained. Final gates must bind the corrected commit, not reuse `23398a2` PASS.

## Acceptance scope and remaining items

No user production database was inspected. Synthetic fixtures are not reconstructed from the old61-record/137-n CSV. No claim that all historical points can be recovered. Historical compatibility copies/irreversibly missing inputs remain explicitly unavailable in export.

Native Excel/Origin actual opening, Android physical-device/emulator XLSX share smoke, new-source device acceptance and remote Linux CI remain PENDING / NOT EXECUTED unless separately evidenced. Local Chromium OOXML decode does not substitute for them.

Current Local Stable remains **1.0.62 / vc63**, SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`; previous **1.0.61 / vc62**, SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`. Neither rebuilt/re-signed/replaced/promoted. The new code is not a new RC or Stable and does not inherit exact-APK acceptance.

Offline recovery: **PENDING / NOT VERIFIED**. Historical17 binary gaps and original two npm logs /2107 bytes RETENTION FAIL remain unchanged. No tag/push/GitHub Release/public distribution or unrelated cleanup.
