import { mean } from "@/src/statistics/descriptive";
import { isFiniteNumber } from "@/src/statistics/validation";

const EPSILON = 1e-12;

export interface LinearRegressionPoint {
  x: number;
  y: number;
}

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number | undefined;
  residualSumOfSquares: number;
  residualVariance: number | undefined;
  regressionStandardError: number | undefined;
}

/**
 * Ordinary least-squares linear regression with an intercept.
 * Returns undefined for fewer than two valid points or a degenerate x-axis.
 */
export function linearRegression(points: readonly LinearRegressionPoint[]): LinearRegressionResult | undefined {
  if (points.length < 2 || !points.every((point) => isFiniteNumber(point.x) && isFiniteNumber(point.y))) return undefined;
  const xValues = points.map((point) => point.x);
  const yValues = points.map((point) => point.y);
  const xMean = mean(xValues);
  const yMean = mean(yValues);
  if (xMean === undefined || yMean === undefined) return undefined;

  const sxx = xValues.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  if (Math.abs(sxx) <= EPSILON) return undefined;

  const sxy = points.reduce((sum, point) => sum + (point.x - xMean) * (point.y - yMean), 0);
  const slope = sxy / sxx;
  const intercept = yMean - slope * xMean;
  const residualSumOfSquares = points.reduce((sum, point) => {
    const residual = point.y - (slope * point.x + intercept);
    return sum + residual ** 2;
  }, 0);
  const totalSumOfSquares = yValues.reduce((sum, value) => sum + (value - yMean) ** 2, 0);
  const rSquared = totalSumOfSquares <= EPSILON ? undefined : 1 - residualSumOfSquares / totalSumOfSquares;
  const residualVariance = points.length > 2 ? residualSumOfSquares / (points.length - 2) : undefined;
  const regressionStandardError = residualVariance === undefined ? undefined : Math.sqrt(residualVariance);

  if (!Number.isFinite(slope) || !Number.isFinite(intercept) || !Number.isFinite(residualSumOfSquares)) return undefined;
  return {
    slope,
    intercept,
    rSquared: rSquared !== undefined && Number.isFinite(rSquared) ? rSquared : undefined,
    residualSumOfSquares,
    residualVariance: residualVariance !== undefined && Number.isFinite(residualVariance) ? residualVariance : undefined,
    regressionStandardError: regressionStandardError !== undefined && Number.isFinite(regressionStandardError)
      ? regressionStandardError
      : undefined,
  };
}
