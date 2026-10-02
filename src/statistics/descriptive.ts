import { isFiniteNumber } from "@/src/statistics/validation";

/**
 * Arithmetic mean for a non-empty, finite numeric sample.
 * Invalid values are not silently discarded because callers must decide their own filtering policy.
 */
export function mean(values: readonly number[]): number | undefined {
  if (!values.length || !values.every(isFiniteNumber)) return undefined;
  const result = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Number.isFinite(result) ? result : undefined;
}

/** Sample standard deviation (denominator n - 1); undefined when n is smaller than two. */
export function sampleStandardDeviation(values: readonly number[]): number | undefined {
  if (values.length < 2) return undefined;
  const average = mean(values);
  if (average === undefined) return undefined;
  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
  return Number.isFinite(variance) ? Math.sqrt(variance) : undefined;
}

/** Sample relative standard deviation expressed as a percent: sample SD / |mean| × 100. */
export function relativeStandardDeviationPercent(values: readonly number[]): number | undefined {
  const average = mean(values);
  const standardDeviation = sampleStandardDeviation(values);
  if (average === undefined || average === 0 || standardDeviation === undefined) return undefined;
  const result = (standardDeviation / Math.abs(average)) * 100;
  return Number.isFinite(result) ? result : undefined;
}
