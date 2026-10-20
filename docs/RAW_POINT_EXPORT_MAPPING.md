# Research XLSX: pre-implementation data mapping

2026-10-20; inspected at clean `c49cf89`. This investigation precedes implementation.

## Saved data and risks

- Primary: `ExperimentRecord.signalValues` (legacy scalar `signalValue`), `replicateResults[{index, signalValue, result}]`, `signalStatistics`, `resultSummary`. Results contain point FE/yield/unit. Indices are one-based.
- NO₂⁻ byproduct: `nitriteByproduct.signalValues/replicateResults/resultSummary`; point FE/yield are directly on the replicate, not nested in `result`.
- Additional NH₃: each `additionalAnalytes` entry has its own raw values, indexed results, statistics, summary and curve snapshot. Do not align channels by array position across products.
- Oxime peak belongs to the frozen curve (`oximeNmrPeak`); distinct 1.35/1.95 ppm channels must remain distinguishable.
- Frozen calculation inputs/parameters/outputs and calculation provenance exist on newer records. `resultSnapshot` is an aggregate, NOT a collection of point results. No current template or calibration may be consulted by export.
- **Critical compatibility risk:** `normalizeLegacyRecord` manufactures replicate result entries by copying `resultSnapshot`. Database versions 2/4 persisted this compatibility shape; normal record readers also normalize. Therefore export must read persisted records by ID through the existing repository, not trust normalized UI records. Even persisted multi-point results matching a single aggregate across unequal signals are ambiguous and must be rejected for point-result use.
- No formula-version equivalence proof is available for all historical records. This implementation will not recalculate any point. It will export explicitly matched saved point results only; unavailable/ambiguous results remain blank with `不可逐点恢复`. Original aggregate values remain separately labeled. Missing raw data produces one information row, never synthetic n rows.
- Actual user database was not sampled. The old 61-record CSV / n-sum 137 is not raw evidence and cannot establish a real point count.

## Existing delivery paths and proposed boundary

- Records filtered/all and Records detail use `recordsExport.ts`; Insights detail still uses the legacy wide CSV helper. Replace those UI paths with the same asynchronous XLSX service. Preserve scope IDs; sort only the exported workbook, not the UI list.
- `getExperimentRecordsByIds` already returns raw persisted data. Missing IDs fail explicitly rather than silently falling back to normalized/possibly fabricated data.
- Reuse installed MIT `write-excel-file@4.1.1` (existing `fflate` dependency). Browser writer already uses a worker. Batch/yield projection and sheet preparation; retain current Capacitor Cache/Share and Web Blob download. No new dependencies, permissions, calculations, schema or save/restore changes.
- Use the writer's documented Feature extension to add worksheet autoFilter; freeze one header row. All cell values are typed numbers or explicit strings, never spreadsheet formulas.
- Legacy CSV serializers still have scientific regression/benchmark consumers. Keep these internal compatibility fixtures for now, with no user entrypoint; calibration CSV is unrelated and remains available. Do not rewrite historical performance evidence to claim XLSX timings.

## Workbook contract

`总表` first, then exact catalyst-name groups (empty names grouped as `未命名催化剂`, raw name retained). Deterministic Excel-safe, case-insensitive unique sheet names; groups never merge on sanitized names. Identical columns. First 12 columns: catalyst, reaction, potential V, charge C, time s, raw electrolyte, detection channel/peak, ordinal, raw measurement, point FE %, point yield, yield unit. Summaries, IDs, immutable parameter/provenance fields and status follow. Potential numeric descending, invalid last; sort whole experiments before expanding channels so points stay adjacent and in saved order. No mean/SD synthesis or historical recalculation.

## Verification plan

Real XLSX generation and independently decoded OOXML: unequal measurements and point results, products/peaks/byproducts, missing/invalid/zero/n mismatch, aggregate-only and synthetic legacy fallback, name collisions, numeric sorting/types, injection, filtered/single/large/empty exports. UI and platform tests preserve existing boundaries. Canonical tests, lint/typecheck, Web/Mobile/Android Debug and applicable live/fresh security checks; preserve exact current/previous Stable and original 102 hashes. Physical Android/Excel/Origin checks remain pending unless actually executed.
