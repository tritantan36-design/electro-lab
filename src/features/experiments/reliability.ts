import { readPreference, writePreference } from "@/src/platform/preferences";
import type { AnomalyFlag } from "@/src/types/domain";

export const FE_RANGE_PREFERENCE_KEY = "electro-fe-range-threshold-points";
// Product starting value, not a scientifically established universal cutoff.
export const DEFAULT_FE_RANGE_THRESHOLD_POINTS = 2;
export function readFeRangeThreshold(): number {
  const raw = readPreference(FE_RANGE_PREFERENCE_KEY);
  const value = raw === null || raw.trim() === "" ? NaN : Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_FE_RANGE_THRESHOLD_POINTS;
}
export function saveFeRangeThreshold(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && writePreference(FE_RANGE_PREFERENCE_KEY, String(value));
}
export function evaluateFeReliability(values: readonly number[], threshold = readFeRangeThreshold(), anomalies: readonly AnomalyFlag[] = [], error?: string | null) {
  const invalid = values.some((value) => !Number.isFinite(value)) || !Number.isFinite(threshold) || threshold < 0;
  const range = values.length >= 2 && !invalid ? Math.max(...values) - Math.min(...values) : null;
  const exceeded = range !== null && range > threshold && range - threshold > Number.EPSILON * Math.max(1, range, threshold) * 4; // floating-point equality only
  const scientificAnomalies = anomalies.filter((flag) => !["RSD_OVER_THRESHOLD", "NO2_HIGH_DETECTION_RSD", "PARALLEL_VARIATION"].includes(flag));
  const needsReview = Boolean(error || invalid || values.some((value) => value > 100) || scientificAnomalies.length || exceeded);
  return { count: values.length, range, threshold, exceeded, needsReview,
    state: needsReview ? "needsReview" as const : values.length < 2 ? "unassessed" as const : "normal" as const };
}
