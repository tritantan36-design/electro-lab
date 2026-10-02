# 1.0.52 Domain Compatibility Report

## Legacy audit

The demonstrated legacy fallbacks are single `signalValue` → `signalValues`, missing signal statistics, missing replicate results and derivable result summaries. Parameter snapshots, result snapshots, source links and extra analytes remain optional because they can be genuinely absent or unrecoverable.

## Boundary

Added the pure `normalizeExperimentRecord` API and `CanonicalExperimentRecord` runtime type. The Experiment Repository normalizes record reads used for revision restoration. No current template, standard curve, time, random identifier or UI state participates in normalization.

## Compatibility

No Dexie schema/migration, record/revision/backup shape, calculation, Insights or UI behavior changed. New records already satisfy the canonical signal guarantees. Version: 1.0.52 / code 53.
