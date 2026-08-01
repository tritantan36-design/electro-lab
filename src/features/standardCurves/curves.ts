import { linearRegression } from "@/src/calculations/standardCurve";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import type {
  CurveQualityStatus,
  StandardCurve,
  StandardCurveSnapshot,
  StandardCurveSourceType,
  StandardCurveStatus,
  StandardCurveType,
} from "@/src/types/domain";

export const curveTypeOrder: StandardCurveType[] = ["ammonia", "nitrite", "oxime"];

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
    validMin: curve.validMin ?? fit?.validMin ?? fallback?.validMin,
    validMax: curve.validMax ?? fit?.validMax ?? fallback?.validMax,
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
  const normalized = curves.map(normalizeStandardCurve).filter((curve) => curve.type === type);
  return (
    normalized.find((curve) => curve.isDefault && curve.isActive && curve.status !== "archived") ??
    normalized.find((curve) => curve.isActive && curve.status !== "archived") ??
    defaultStandardCurves.find((curve) => curve.type === type) ??
    defaultStandardCurves[0]
  );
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
