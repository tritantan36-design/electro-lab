import { linearRegression, validCurvePoints } from "@/src/calculations/standardCurve";
import { curveSignalLabel } from "@/src/calculations/standardCurve";
import { nextCurveVersion, normalizeStandardCurve, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import type {
  ExperimentRecord,
  SignalType,
  StandardCurve,
  StandardCurvePoint,
  StandardCurveSourceType,
  StandardCurveStatus,
  StandardCurveType,
} from "@/src/types/domain";
import { createId } from "@/src/utils/id";

export interface CurveTypeSummary {
  type: StandardCurveType;
  defaultCurve: StandardCurve | null;
  totalCount: number;
  historyCount: number;
}

export function curveSourceLabel(sourceType: StandardCurveSourceType | undefined): string {
  return sourceType === "fitted" ? "标准点拟合" : "手动参数";
}

export function curveStatusLabel(_status: StandardCurveStatus | undefined, isDefault?: boolean): string {
  if (isDefault) return "当前";
  return "以往";
}

export function curveSlopeUnit(type: StandardCurveType, concentrationUnit: string): string {
  if (type === "oxime") return `1/${concentrationUnit}`;
  if (concentrationUnit === "mg-N/L") return "L/mg-N";
  if (concentrationUnit === "mg-NO2/L" || concentrationUnit === "mg-NO₂⁻/L") return "L/mg-NO₂⁻";
  if (concentrationUnit === "mmol/L") return "L/mmol";
  return `1/${concentrationUnit}`;
}

export function curveInterceptUnit(type: StandardCurveType): string {
  return curveSignalLabel(type);
}

export function isHistoricalCurve(curve: StandardCurve): boolean {
  const normalized = normalizeStandardCurve(curve);
  return normalized.status === "archived" || !normalized.isActive;
}

export function isSelectableCurve(curve: StandardCurve): boolean {
  const normalized = normalizeStandardCurve(curve);
  return normalized.isActive && normalized.status !== "archived";
}

export function reactivatedCurvePatch(now: string): Partial<StandardCurve> {
  return {
    status: "active",
    isActive: true,
    isDefault: false,
    archivedAt: null,
    updatedAt: now,
  };
}

export function applyDefaultCurveSelection(params: {
  curves: StandardCurve[];
  targetId: string;
  now: string;
}): StandardCurve[] {
  const normalized = params.curves.map(normalizeStandardCurve);
  const target = normalized.find((curve) => curve.id === params.targetId);
  if (!target) return normalized;
  return normalized.map((curve) => {
    if (curve.id === target.id) {
      return normalizeStandardCurve({
        ...curve,
        status: "active",
        isActive: true,
        isDefault: true,
        archivedAt: null,
        updatedAt: params.now,
      });
    }
    const sameDefaultGroup =
      curve.type === target.type &&
      (target.type !== "oxime" || oximeNmrPeakForCurve(curve) === oximeNmrPeakForCurve(target));
    if (sameDefaultGroup && curve.isDefault && curve.status !== "archived") {
      return normalizeStandardCurve({
        ...curve,
        status: "active",
        isActive: true,
        isDefault: false,
        archivedAt: null,
        updatedAt: params.now,
      });
    }
    return curve;
  });
}

export function curveReferencedCount(curve: StandardCurve, records: ExperimentRecord[]): number {
  const normalized = normalizeStandardCurve(curve);
  return records.filter((record) => {
    const mainSnapshotId = record.parameterSnapshot.standardCurveSnapshot?.standardCurveId;
    const flatMainId = record.parameterSnapshot.standardCurveId;
    const nitriteSnapshotId = record.parameterSnapshot.nitriteCurveSnapshot?.standardCurveId;
    const flatNitriteId = record.parameterSnapshot.nitriteCurveId;
    const savedNitriteId = record.nitriteByproduct?.standardCurveId;
    const additionalSnapshotIds = record.parameterSnapshot.additionalAnalyteSnapshots?.map((item) => item.standardCurveId) ?? [];
    const savedAdditionalIds = record.additionalAnalytes?.map((item) => item.standardCurveId) ?? [];
    return (
      record.parameterSnapshot.standardCurve.id === normalized.id ||
      mainSnapshotId === normalized.id ||
      flatMainId === normalized.id ||
      nitriteSnapshotId === normalized.id ||
      flatNitriteId === normalized.id ||
      savedNitriteId === normalized.id ||
      additionalSnapshotIds.includes(normalized.id) ||
      savedAdditionalIds.includes(normalized.id)
    );
  }).length;
}

export function splitCurvesByStatus(curves: StandardCurve[]) {
  const normalized = curves.map(normalizeStandardCurve);
  return {
    current: normalized.filter((curve) => !isHistoricalCurve(curve)),
    history: normalized.filter(isHistoricalCurve),
  };
}

export function summarizeCurveTypes(curves: StandardCurve[], types: StandardCurveType[]): CurveTypeSummary[] {
  const normalized = curves.map(normalizeStandardCurve);
  return types.map((type) => {
    const sameType = normalized.filter((curve) => curve.type === type);
    return {
      type,
      defaultCurve: sameType.find((curve) => curve.isDefault && isSelectableCurve(curve)) ?? sameType.find(isSelectableCurve) ?? null,
      totalCount: sameType.length,
      historyCount: sameType.filter(isHistoricalCurve).length,
    };
  });
}

export function buildManualStandardCurve(params: {
  type: StandardCurveType;
  name: string;
  analyte: string;
  signalType: SignalType;
  signalUnit: string;
  slope: number;
  intercept: number;
  concentrationUnit: string;
  validMin?: number;
  validMax?: number;
  establishedAt: string;
  note?: string;
  version: number;
  parentCurveId?: string;
}): StandardCurve {
  const now = new Date().toISOString();
  return {
    id: createId("curve"),
    type: params.type,
    sourceType: "manual",
    status: "active",
    name: params.name.trim(),
    analyte: params.analyte,
    signalType: params.signalType,
    signalUnit: params.signalUnit,
    slope: params.slope,
    intercept: params.intercept,
    rSquared: null,
    residualSumOfSquares: null,
    residualVariance: null,
    regressionStandardError: null,
    maxAbsoluteResidual: null,
    maxRelativeResidualPercent: null,
    residuals: [],
    concentrationUnit: params.concentrationUnit,
    points: [],
    includesBlank: false,
    pointCount: 0,
    qualityStatus: "insufficient",
    qualityFlags: ["手动参数标曲，未记录原始标准点"],
    validMin: params.validMin,
    validMax: params.validMax,
    parentCurveId: params.parentCurveId,
    isDefault: false,
    version: params.version,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    establishedAt: params.establishedAt,
    archivedAt: null,
    note: params.note?.trim() || undefined,
  };
}

export function buildFittedStandardCurve(params: {
  type: StandardCurveType;
  name: string;
  analyte: string;
  signalType: SignalType;
  signalUnit: string;
  concentrationUnit: string;
  points: StandardCurvePoint[];
  validMin?: number;
  validMax?: number;
  establishedAt: string;
  note?: string;
  version: number;
  parentCurveId?: string;
  rSquaredWarningThreshold?: number;
}): StandardCurve {
  const now = new Date().toISOString();
  const validPoints = validCurvePoints(params.points);
  const fit = linearRegression(validPoints, { rSquaredWarningThreshold: params.rSquaredWarningThreshold });
  if (!fit.ok || fit.slope === null || fit.intercept === null) {
    throw new Error("至少需要两个有效且可拟合的标准点");
  }
  return {
    id: createId("curve"),
    type: params.type,
    sourceType: "fitted",
    status: "active",
    name: params.name.trim(),
    analyte: params.analyte,
    signalType: params.signalType,
    signalUnit: params.signalUnit,
    slope: fit.slope,
    intercept: fit.intercept,
    rSquared: fit.rSquared,
    residualSumOfSquares: fit.residualSumOfSquares,
    residualVariance: fit.residualVariance,
    regressionStandardError: fit.regressionStandardError,
    maxAbsoluteResidual: fit.maxAbsoluteResidual,
    maxRelativeResidualPercent: fit.maxRelativeResidualPercent,
    residuals: fit.residuals.map((point) => ({
      pointId: point.id,
      concentration: point.concentration,
      measuredSignal: point.signal,
      fittedSignal: point.predictedSignal,
      residual: point.residual,
      relativeResidualPercent: point.relativeResidualPercent,
    })),
    concentrationUnit: params.concentrationUnit,
    points: validPoints,
    includesBlank: validPoints.some((point) => point.isBlank),
    pointCount: validPoints.length,
    qualityStatus: fit.qualityStatus,
    qualityFlags: fit.qualityFlags,
    validMin: params.validMin ?? fit.validMin ?? undefined,
    validMax: params.validMax ?? fit.validMax ?? undefined,
    parentCurveId: params.parentCurveId,
    isDefault: false,
    version: params.version,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    establishedAt: params.establishedAt,
    archivedAt: null,
    note: params.note?.trim() || undefined,
  };
}

export function prepareEditedCurve(params: {
  source: StandardCurve;
  patch: Partial<StandardCurve>;
  curves: StandardCurve[];
  referencedCount: number;
  now: string;
}): { curve: StandardCurve; parentUpdate?: Partial<StandardCurve>; createdNewVersion: boolean } {
  const source = normalizeStandardCurve(params.source);
  if (params.referencedCount > 0) {
    const curve = normalizeStandardCurve({
      ...source,
      ...params.patch,
      id: createId("curve"),
      parentCurveId: source.id,
      supersededByCurveId: undefined,
      version: nextCurveVersion(params.curves, source.type ?? "ammonia"),
      isDefault: false,
      isActive: true,
      status: "active",
      createdAt: params.now,
      updatedAt: params.now,
      archivedAt: null,
    });
    return {
      curve,
      parentUpdate: {
        supersededByCurveId: curve.id,
        isDefault: false,
        isActive: false,
        status: "archived",
        archivedAt: params.now,
        updatedAt: params.now,
      },
      createdNewVersion: true,
    };
  }
  return {
    curve: normalizeStandardCurve({ ...source, ...params.patch, id: source.id, updatedAt: params.now }),
    createdNewVersion: false,
  };
}

export function canDeleteCurve(curve: StandardCurve, referencedCount: number): { ok: boolean; message: string } {
  const normalized = normalizeStandardCurve(curve);
  if (referencedCount > 0) {
    return { ok: false, message: "该标曲已被实验记录引用，为保证计算结果可追溯，不能永久删除" };
  }
  if (normalized.isDefault) return { ok: false, message: "当前标曲不能删除，请先设置其他当前标曲" };
  return { ok: true, message: "永久删除后无法恢复。该标曲尚未被任何实验使用。" };
}

export function archivedCurvePatch(now: string): Partial<StandardCurve> {
  return {
    status: "archived",
    isActive: false,
    isDefault: false,
    archivedAt: now,
    updatedAt: now,
  };
}
