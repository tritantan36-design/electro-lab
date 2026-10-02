import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import type { ExperimentRecord, ReplicateResult, SignalStatistics } from "@/src/types/domain";

/** Runtime shape guaranteed for record readers without rewriting persisted legacy data. */
export type CanonicalExperimentRecord = ExperimentRecord & {
  signalValues: number[];
  signalStatistics: SignalStatistics;
  replicateResults: ReplicateResult[];
};

/**
 * Deterministic read-time compatibility boundary. It only derives fields from
 * the persisted record itself; it never reads current templates/curves or recalculates chemistry.
 */
export function normalizeExperimentRecord(record: ExperimentRecord): CanonicalExperimentRecord {
  return normalizeLegacyRecord(record);
}

export function isCanonicalExperimentRecord(record: ExperimentRecord): record is CanonicalExperimentRecord {
  return Array.isArray(record.signalValues) && Boolean(record.signalStatistics) && Array.isArray(record.replicateResults);
}
