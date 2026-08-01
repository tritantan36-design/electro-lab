import type { CurveQualityStatus, StandardCurve, StandardCurvePoint, StandardCurveType } from "@/src/types/domain";

const EPSILON = 1e-12;
const DEFAULT_R2_WARNING_THRESHOLD = 0.99;
const DEFAULT_RELATIVE_RESIDUAL_WARNING_PERCENT = 10;

export interface StandardCurvePointInput {
  id?: string;
  concentration: number | null | undefined;
  signal: number | null | undefined;
  isBlank?: boolean;
}

export interface ResidualPoint {
  id: string;
  concentration: number;
  signal: number;
  predictedSignal: number;
  residual: number;
  relativeResidualPercent: number | null;
  isBlank?: boolean;
}

export interface CurveFitResult {
  ok: boolean;
  slope: number | null;
  intercept: number | null;
  rSquared: number | null;
  residualSumOfSquares: number | null;
  residualVariance: number | null;
  regressionStandardError: number | null;
  maxAbsoluteResidual: number | null;
  maxRelativeResidualPercent: number | null;
  pointCount: number;
  validMin: number | null;
  validMax: number | null;
  residuals: ResidualPoint[];
  qualityStatus: CurveQualityStatus;
  qualityFlags: string[];
}

export function validCurvePoints(points: StandardCurvePointInput[]): StandardCurvePoint[] {
  return points
    .filter(
      (point): point is StandardCurvePointInput & { concentration: number; signal: number } =>
        typeof point.concentration === "number" &&
        Number.isFinite(point.concentration) &&
        typeof point.signal === "number" &&
        Number.isFinite(point.signal),
    )
    .map((point, index) => ({
      id: point.id ?? `point-${index + 1}`,
      concentration: point.concentration,
      signal: point.signal,
      isBlank: point.isBlank,
    }))
    .sort((a, b) => a.concentration - b.concentration);
}

export function linearRegression(
  rawPoints: StandardCurvePointInput[],
  options: {
    rSquaredWarningThreshold?: number;
    relativeResidualWarningPercent?: number;
  } = {},
): CurveFitResult {
  const points = validCurvePoints(rawPoints);
  const pointCount = points.length;
  const qualityFlags: string[] = [];
  if (pointCount < 2) {
    return emptyFit(pointCount, "至少需要两个有效标准点", pointCount === 0 ? null : points[0].concentration);
  }

  const concentrations = points.map((point) => point.concentration);
  const signals = points.map((point) => point.signal);
  const xMean = mean(concentrations);
  const yMean = mean(signals);
  const sxx = concentrations.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  if (Math.abs(sxx) <= EPSILON) {
    return emptyFit(pointCount, "标准浓度不能全部相同", Math.min(...concentrations), Math.max(...concentrations));
  }

  const sxy = points.reduce((sum, point) => sum + (point.concentration - xMean) * (point.signal - yMean), 0);
  const slope = sxy / sxx;
  const intercept = yMean - slope * xMean;
  const residuals = points.map((point) => {
    const predictedSignal = slope * point.concentration + intercept;
    const residual = point.signal - predictedSignal;
    return {
      id: point.id,
      concentration: point.concentration,
      signal: point.signal,
      predictedSignal,
      residual,
      relativeResidualPercent:
        Math.abs(point.signal) <= EPSILON ? null : (Math.abs(residual) / Math.abs(point.signal)) * 100,
      isBlank: point.isBlank,
    };
  });
  const residualSumOfSquares = residuals.reduce((sum, point) => sum + point.residual ** 2, 0);
  const totalSumOfSquares = signals.reduce((sum, value) => sum + (value - yMean) ** 2, 0);
  const rSquared = totalSumOfSquares <= EPSILON ? null : 1 - residualSumOfSquares / totalSumOfSquares;
  const residualVariance = pointCount > 2 ? residualSumOfSquares / (pointCount - 2) : null;
  const regressionStandardError = residualVariance === null ? null : Math.sqrt(residualVariance);
  const maxAbsoluteResidual = Math.max(...residuals.map((point) => Math.abs(point.residual)));
  const relativeResiduals = residuals
    .map((point) => point.relativeResidualPercent)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  const maxRelativeResidualPercent = relativeResiduals.length ? Math.max(...relativeResiduals) : null;

  if (pointCount === 2) qualityFlags.push("仅两个点，无法充分评价拟合质量");
  if (rSquared === null) qualityFlags.push("R² 不可计算");
  if (Math.abs(slope) <= EPSILON) qualityFlags.push("斜率接近 0，不能用于浓度换算");
  if (rSquared !== null && rSquared < (options.rSquaredWarningThreshold ?? DEFAULT_R2_WARNING_THRESHOLD)) {
    qualityFlags.push("R² 低于提醒阈值");
  }
  if (
    maxRelativeResidualPercent !== null &&
    maxRelativeResidualPercent > (options.relativeResidualWarningPercent ?? DEFAULT_RELATIVE_RESIDUAL_WARNING_PERCENT)
  ) {
    qualityFlags.push("最大相对残差较大");
  }

  return {
    ok: Math.abs(slope) > EPSILON,
    slope,
    intercept,
    rSquared,
    residualSumOfSquares,
    residualVariance,
    regressionStandardError,
    maxAbsoluteResidual,
    maxRelativeResidualPercent,
    pointCount,
    validMin: Math.min(...concentrations),
    validMax: Math.max(...concentrations),
    residuals,
    qualityStatus: evaluateCurveQuality({
      pointCount,
      slope,
      rSquared,
      maxRelativeResidualPercent,
      qualityFlags,
    }),
    qualityFlags,
  };
}

function emptyFit(pointCount: number, reason: string, validMin: number | null, validMax = validMin): CurveFitResult {
  return {
    ok: false,
    slope: null,
    intercept: null,
    rSquared: null,
    residualSumOfSquares: null,
    residualVariance: null,
    regressionStandardError: null,
    maxAbsoluteResidual: null,
    maxRelativeResidualPercent: null,
    pointCount,
    validMin,
    validMax,
    residuals: [],
    qualityStatus: "invalid",
    qualityFlags: [reason],
  };
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function evaluateCurveQuality(params: {
  pointCount: number;
  slope: number | null;
  rSquared: number | null;
  maxRelativeResidualPercent: number | null;
  qualityFlags?: string[];
  rSquaredWarningThreshold?: number;
  relativeResidualWarningPercent?: number;
}): CurveQualityStatus {
  if (params.pointCount < 2 || params.slope === null || Math.abs(params.slope) <= EPSILON) return "invalid";
  if (params.pointCount < 3) return "insufficient";
  if (
    (params.rSquared !== null && params.rSquared < (params.rSquaredWarningThreshold ?? DEFAULT_R2_WARNING_THRESHOLD)) ||
    (params.maxRelativeResidualPercent !== null &&
      params.maxRelativeResidualPercent > (params.relativeResidualWarningPercent ?? DEFAULT_RELATIVE_RESIDUAL_WARNING_PERCENT)) ||
    (params.qualityFlags ?? []).length > 0
  ) {
    return "warning";
  }
  return "good";
}

export function convertSignalToConcentration(signal: number, curve: Pick<StandardCurve, "slope" | "intercept">): number {
  if (!Number.isFinite(signal)) throw new Error("检测信号必须是有效数值");
  if (!Number.isFinite(curve.slope)) throw new Error("标曲斜率必须是有效数值");
  if (!Number.isFinite(curve.intercept)) throw new Error("标曲截距必须是有效数值");
  if (Math.abs(curve.slope) <= EPSILON) throw new Error("标曲斜率不能为0");
  return (signal - curve.intercept) / curve.slope;
}

export function curveTypeLabel(type: StandardCurveType): string {
  if (type === "ammonia") return "氨标曲";
  if (type === "nitrite") return "亚硝酸根标曲";
  return "肟标曲";
}

export function curveSignalLabel(type: StandardCurveType): string {
  return type === "oxime" ? "相对积分面积" : "吸光度";
}

export function curveEquationLabel(type: StandardCurveType): string {
  return type === "oxime" ? "Irelative" : "A";
}
