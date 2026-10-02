import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import type { ExperimentRecord } from "@/src/types/domain";

export type RecordNormalizer = typeof normalizeLegacyRecord;

/** One selector/build owns this cache. No IDs, module singleton, or cross-state reuse. */
export function createRecordNormalizer(): RecordNormalizer {
  const cache = new WeakMap<ExperimentRecord, ReturnType<RecordNormalizer>>();
  return (record) => {
    const existing = cache.get(record);
    if (existing) return existing;
    const normalized = normalizeLegacyRecord(record);
    cache.set(record, normalized);
    cache.set(normalized, normalized);
    return normalized;
  };
}
