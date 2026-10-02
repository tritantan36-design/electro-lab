# Calculation Versioning

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

New experiment records carry three compatible top-level fields populated from `versioning/provenance.ts` and the existing app metadata source:

- `creationProvenance` is fixed to the version that first created the record.
- `calculationProvenance` describes the calculation that produced the result currently stored on the record; recalculation updates it.
- `provenance` is retained as a legacy alias for `creationProvenance`.

Revisions snapshot these fields with the rest of the record. Revision restoration is a pure snapshot restore: it retains the selected historical calculation provenance rather than claiming the result was recalculated by the current app. When restoring legacy snapshots, the original creation provenance is retained from the current record or legacy alias when available; missing historical calculation provenance remains unknown.

Calculation versions increase only when numerical/scientific semantics change: formula, electron count, unit conversion, curve conversion, FE/yield definition or result-affecting anomaly rule. UI, refactors, CSS and performance-only changes do not increase them.

Legacy records may have no provenance or only the old `provenance` field. They remain valid; unknown creation provenance is never guessed. Backup export, validation and restore preserve the new fields when present and accept legacy records without them.
