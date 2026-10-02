# Domain Compatibility Architecture

Persisted experiment records remain the legacy-compatible `ExperimentRecord` shape. `compatibility/experimentRecord.ts` is a pure read-time boundary that turns deterministic legacy signal fields into `CanonicalExperimentRecord`.

The canonical runtime guarantee is limited to fields with historical evidence: `signalValues`, `signalStatistics` and `replicateResults`. It does not invent missing parameter snapshots, result snapshots, source records, or optional analytes. Historical calculation outputs are never recalculated and are returned unchanged.

Experiment Repository read paths call this normalizer. New writes already produce the guaranteed fields. Dexie remains v6 and normalization is not written back to IndexedDB or backup files.
