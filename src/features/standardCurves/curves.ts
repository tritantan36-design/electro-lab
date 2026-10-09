import { linearRegression } from "@/src/calculations/standardCurve";
import { DEFAULT_OXIME_NMR_PEAK, OXIME_NMR_CALIBRATIONS } from "@/src/calculations/oxime";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import type {
  CurveQualityStatus,
  OximeNmrPeak,
  StandardCurve,
  StandardCurveSnapshot,
  StandardCurveSourceType,
  StandardCurveStatus,
  StandardCurveType,
} from "@/src/types/domain";

export const curveTypeOrder: StandardCurveType[] = ["ammonia", "nitrite", "oxime"];

export function oximeNmrPeakForCurve(curve: Pick<StandardCurve, "type" | "id" | "oximeNmrPeak">): OximeNmrPeak | null {
  if (curve.type !== "oxime") return null;
  if (curve.oximeNmrPeak) return curve.oximeNmrPeak;
  if (curve.id === OXIME_NMR_CALIBRATIONS["1.35"].curveId) return "1.35";
  if (curve.id === OXIME_NMR_CALIBRATIONS["1.95"].curveId) return "1.95";
  return null;
}

export function inferCurveType(curve: Pick<StandardCurve, "type" | "analyte" | "signalType" | "id">): StandardCurveType {
  if (curve.type) return curve.type;
  const text = `${curve.id} ${curve.analyte}`.toLowerCase();
  if (text.includes("no2") || text.includes("nitrite") || text.includes("亚硝")) return "nitrite";
  if (curve.signalType === "nmrRatio" || text.includes("oxime") || text.includes("肟")) return "oxime";
  return "ammonia";
}

export function normalizeStandardCurve(curve: StandardCurve): StandardCurve {
  const type = inferCurveType(curve);
  const fallback = defaultStandardCurves.find((item) => item.type === type);
  const points = Array.isArray(curve.points) ? curve.points : [];
  const fit = points.length >= 2 ? linearRegression(points) : null;
  const sourceType: StandardCurveSourceType = curve.sourceType ?? (points.length ? "fitted" : "manual");
  const inferredStatus: StandardCurveStatus = curve.status ?? (curve.isActive === false ? "archived" : "active");
  const isDefault = curve.isDefault ?? curve.id === fallback?.id;
  const status: StandardCurveStatus = isDefault ? "active" : inferredStatus === "archived" || curve.isActive === false ? "archived" : "active";
  const isActive = isDefault ? true : status !== "archived";
  const qualityStatus: CurveQualityStatus =
    curve.qualityStatus ?? fit?.qualityStatus ?? (sourceType === "manual" ? "insufficient" : "invalid");
  return {
    ...curve,
    type,
    oximeNmrPeak: curve.oximeNmrPeak ?? oximeNmrPeakForCurve({ ...curve, type }) ?? undefined,
    sourceType,
    status,
    signalUnit: curve.signalUnit ?? (curve.signalType === "nmrRatio" ? "relative integral" : "Abs"),
    points,
    rSquared: sourceType === "manual" ? curve.rSquared ?? null : curve.rSquared ?? fit?.rSquared ?? null,
    residualSumOfSquares:
      sourceType === "manual" ? curve.residualSumOfSquares ?? null : curve.residualSumOfSquares ?? fit?.residualSumOfSquares ?? null,
    residualVariance: sourceType === "manual" ? curve.residualVariance ?? null : curve.residualVariance ?? fit?.residualVariance ?? null,
    regressionStandardError:
      sourceType === "manual" ? curve.regressionStandardError ?? null : curve.regressionStandardError ?? fit?.regressionStandardError ?? null,
    maxAbsoluteResidual:
      sourceType === "manual" ? curve.maxAbsoluteResidual ?? null : curve.maxAbsoluteResidual ?? fit?.maxAbsoluteResidual ?? null,
    maxRelativeResidualPercent:
      sourceType === "manual" ? curve.maxRelativeResidualPercent ?? null : curve.maxRelativeResidualPercent ?? fit?.maxRelativeResidualPercent ?? null,
    residuals: sourceType === "manual" ? curve.residuals ?? [] : curve.residuals ?? fit?.residuals.map((point) => ({
      pointId: point.id,
      concentration: point.concentration,
      measuredSignal: point.signal,
      fittedSignal: point.predictedSignal,
      residual: point.residual,
      relativeResidualPercent: point.relativeResidualPercent,
    })),
    includesBlank: curve.includesBlank ?? points.some((point) => point.isBlank),
    pointCount: curve.pointCount ?? points.length,
    qualityStatus,
    qualityFlags:
      curve.qualityFlags ??
      (sourceType === "manual" ? ["手动参数标曲，未记录原始标准点"] : fit?.qualityFlags ?? []),
    // Effective limits are saved/user data, not the fit's point extent or builtin limits.
    validMin: curve.validMin,
    validMax: curve.validMax,
    isDefault: status === "archived" ? false : isDefault,
    isActive,
    archivedAt: curve.archivedAt ?? null,
    establishedAt: curve.establishedAt ?? curve.createdAt,
  };
}

export function curveForTemplateType(templateProduct: "ammonia" | "oxime"): StandardCurveType {
  return templateProduct === "ammonia" ? "ammonia" : "oxime";
}

export function defaultCurveForType(curves: StandardCurve[], type: StandardCurveType): StandardCurve {
  const curve = resolveCalculationCurve(curves, type);
  if (!curve) throw new Error("NO_ACTIVE_CALIBRATION：请先设置或启用当前标曲");
  return curve;
}

export function oximeCalibrationForPeak(curves: StandardCurve[], peak: OximeNmrPeak): StandardCurve {
  const curve = resolveCalculationCurve(curves, "oxime", undefined, peak);
  if (!curve) throw new Error(`NO_ACTIVE_CALIBRATION：请先设置 ${peak} ppm 当前标曲`);
  return curve;
}

/** Explicit IDs are exact selections; absence of ID means current calibration, never a hidden builtin. */
export function resolveCalculationCurve(curves: StandardCurve[], type: StandardCurveType, curveId?: string, peak?: OximeNmrPeak): StandardCurve | null {
  const available = curves.filter((curve) => curve.isActive !== false && curve.status !== "archived" && curve.status !== "draft").map(normalizeStandardCurve).filter((curve) => curve.type === type && curve.isActive && curve.status !== "archived" && curve.qualityStatus !== "invalid" && (type !== "oxime" || oximeNmrPeakForCurve(curve) !== null));
  if (curveId) return available.find((curve) => curve.id === curveId && (type !== "oxime" || peak === undefined || oximeNmrPeakForCurve(curve) === peak)) ?? null;
  return available.find((curve) => curve.isDefault && (type !== "oxime" || oximeNmrPeakForCurve(curve) === (peak ?? DEFAULT_OXIME_NMR_PEAK))) ?? null;
}

export function resolveSelectedOximeNmrPeak(curves: StandardCurve[], curveId?: string): OximeNmrPeak {
  const selected = curveId ? curves.map(normalizeStandardCurve).find((curve) => curve.id === curveId) : undefined;
  return (selected && oximeNmrPeakForCurve(selected)) || DEFAULT_OXIME_NMR_PEAK;
}

export function nextCurveVersion(curves: StandardCurve[], type: StandardCurveType): number {
  const versions = curves
    .map(normalizeStandardCurve)
    .filter((curve) => curve.type === type)
    .map((curve) => curve.version);
  return versions.length ? Math.max(...versions) + 1 : 1;
}

export function buildStandardCurveSnapshot(curve: StandardCurve): StandardCurveSnapshot {
  const normalized = normalizeStandardCurve(curve);
  return {
    standardCurveId: normalized.id,
    standardCurveName: normalized.name,
    standardCurveType: normalized.type ?? inferCurveType(normalized),
    oximeNmrPeak: oximeNmrPeakForCurve(normalized) ?? undefined,
    standardCurveVersion: normalized.version,
    standardCurveSlope: normalized.slope,
    standardCurveIntercept: normalized.intercept,
    standardCurveR2: normalized.rSquared ?? null,
    standardCurveResidualVariance: normalized.residualVariance ?? null,
    standardCurveValidMin: normalized.validMin ?? null,
    standardCurveValidMax: normalized.validMax ?? null,
    standardCurveConcentrationUnit: normalized.concentrationUnit,
    standardCurveSignalUnit: normalized.signalUnit ?? (normalized.signalType === "nmrRatio" ? "relative integral" : "Abs"),
    standardCurveEquationConvention: "signal = slope * concentration + intercept",
    standardCurvePointCount: normalized.pointCount ?? normalized.points?.length ?? 0,
  };
}
