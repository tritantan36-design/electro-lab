import { describe, expect, it } from "vitest";
import {
  convertSignalToConcentration,
  curveEquationLabel,
  curveSignalLabel,
  curveTypeLabel,
  linearRegression,
} from "@/src/calculations/standardCurve";
import { anomalyDetail } from "@/src/calculations/anomalies";
import { calculateExperiment } from "@/src/calculations";
import {
  buildStandardCurveSnapshot,
  defaultCurveForType,
  normalizeStandardCurve,
  oximeCalibrationForPeak,
} from "@/src/features/standardCurves/curves";
import {
  buildFittedStandardCurve,
  buildManualStandardCurve,
  canDeleteCurve,
  applyDefaultCurveSelection,
  curveReferencedCount,
  isHistoricalCurve,
  isSelectableCurve,
  prepareEditedCurve,
  reactivatedCurvePatch,
  splitCurvesByStatus,
} from "@/src/features/standardCurves/lifecycle";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord, StandardCurve } from "@/src/types/domain";

describe("standard curve linear regression", () => {
  it("fits a normal three-point line and calculates residual statistics", () => {
    const fit = linearRegression([
      { concentration: 0, signal: 0.05 },
      { concentration: 1, signal: 0.35 },
      { concentration: 2, signal: 0.65 },
    ]);

    expect(fit.ok).toBe(true);
    expect(fit.slope).toBeCloseTo(0.3, 12);
    expect(fit.intercept).toBeCloseTo(0.05, 12);
    expect(fit.rSquared).toBeCloseTo(1, 12);
    expect(fit.residualSumOfSquares).toBeCloseTo(0, 12);
    expect(fit.residualVariance).toBeCloseTo(0, 12);
    expect(fit.regressionStandardError).toBeCloseTo(0, 12);
    expect(fit.maxAbsoluteResidual).toBeCloseTo(0, 12);
    expect(fit.maxRelativeResidualPercent).toBeCloseTo(0, 12);
    expect(fit.qualityStatus).toBe("good");
  });

  it("fits five noisy points and returns finite R2, SSE and residual variance", () => {
    const fit = linearRegression([
      { concentration: 0, signal: 0.048 },
      { concentration: 0.5, signal: 0.193 },
      { concentration: 1, signal: 0.343 },
      { concentration: 1.5, signal: 0.492 },
      { concentration: 2, signal: 0.638 },
    ]);

    expect(fit.pointCount).toBe(5);
    expect(fit.slope).toBeCloseTo(0.2958, 4);
    expect(fit.intercept).toBeCloseTo(0.047, 4);
    expect(fit.rSquared).toBeGreaterThan(0.999);
    expect(fit.residualSumOfSquares).toBeGreaterThanOrEqual(0);
    expect(fit.residualVariance).not.toBeNull();
    expect(fit.regressionStandardError).not.toBeNull();
  });

  it("uses configurable R2 warning thresholds and persists residual details when normalized", () => {
    const points = [
      { id: "p1", concentration: 0, signal: 0.05 },
      { id: "p2", concentration: 1, signal: 0.32 },
      { id: "p3", concentration: 2, signal: 0.7 },
    ];
    const fit = linearRegression(points, { rSquaredWarningThreshold: 0.99999 });
    const normalized = normalizeStandardCurve({
      id: "curve-qc",
      type: "ammonia",
      name: "QC",
      analyte: "NH3-N",
      signalType: "absorbance",
      slope: fit.slope ?? 1,
      intercept: fit.intercept ?? 0,
      concentrationUnit: "mg-N/L",
      points,
      version: 1,
      isActive: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    expect(fit.qualityFlags).toContain("R² 低于提醒阈值");
    expect(normalized.residuals?.[0]).toMatchObject({
      pointId: "p1",
      measuredSignal: 0.05,
    });
  });

  it("handles two points without residual variance or standard error", () => {
    const fit = linearRegression([
      { concentration: 0, signal: 0.1 },
      { concentration: 1, signal: 0.4 },
    ]);

    expect(fit.ok).toBe(true);
    expect(fit.rSquared).toBeCloseTo(1);
    expect(fit.residualVariance).toBeNull();
    expect(fit.regressionStandardError).toBeNull();
    expect(fit.qualityStatus).toBe("insufficient");
  });

  it("rejects zero, one and same-concentration point sets", () => {
    expect(linearRegression([]).qualityStatus).toBe("invalid");
    expect(linearRegression([{ concentration: 1, signal: 0.2 }]).qualityStatus).toBe("invalid");
    expect(
      linearRegression([
        { concentration: 1, signal: 0.2 },
        { concentration: 1, signal: 0.5 },
      ]).qualityFlags,
    ).toContain("标准浓度不能全部相同");
  });

  it("handles SST=0 and zero slope without NaN or Infinity", () => {
    const fit = linearRegression([
      { concentration: 0, signal: 0.2 },
      { concentration: 1, signal: 0.2 },
      { concentration: 2, signal: 0.2 },
    ]);

    expect(fit.rSquared).toBeNull();
    expect(fit.slope).toBeCloseTo(0);
    expect(fit.ok).toBe(false);
    expect(fit.qualityStatus).toBe("invalid");
    expect(JSON.stringify(fit)).not.toMatch(/NaN|Infinity/);
  });

  it("filters blank and invalid rows and avoids meaningless relative residual at zero signal", () => {
    const fit = linearRegression([
      { concentration: null, signal: null },
      { concentration: 0, signal: 0 },
      { concentration: 1, signal: 0.3 },
      { concentration: 2, signal: Number.NaN },
      { concentration: 2, signal: 0.61 },
    ]);

    expect(fit.pointCount).toBe(3);
    expect(fit.residuals[0].relativeResidualPercent).toBeNull();
  });

  it("uses the unified equation convention and inverse conversion", () => {
    expect(curveTypeLabel("ammonia")).toBe("氨标曲");
    expect(curveTypeLabel("nitrite")).toBe("亚硝酸根标曲");
    expect(curveTypeLabel("oxime")).toBe("肟标曲");
    expect(curveSignalLabel("ammonia")).toBe("吸光度");
    expect(curveEquationLabel("oxime")).toBe("Irelative");
    expect(convertSignalToConcentration(0.6339, { slope: 0.2929, intercept: 0.0481 })).toBeCloseTo(2, 6);
    expect(() => convertSignalToConcentration(1, { slope: 0, intercept: 0 })).toThrow("标曲斜率不能为0");
  });

  it("provides structured anomaly details for user review", () => {
    const detail = anomalyDetail("FE_OVER_100");

    expect(detail.title).toContain("FE 超过 100%");
    expect(detail.description).toContain("理论电荷");
    expect(detail.checks).toContain("复核总电荷 Q");
  });

  it("normalizes legacy parameter-only curves without inventing standard points", () => {
    const legacy = normalizeStandardCurve({
      id: "legacy-nh3",
      name: "Legacy NH3",
      analyte: "NH3-N",
      signalType: "absorbance",
      slope: 0.2929,
      intercept: 0.0481,
      concentrationUnit: "mg-N/L",
      validMin: 0,
      validMax: 2,
      version: 1,
      isActive: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    expect(legacy.type).toBe("ammonia");
    expect(legacy.sourceType).toBe("manual");
    expect(legacy.status).toBe("active");
    expect(legacy.points).toEqual([]);
    expect(legacy.rSquared).toBeNull();
    expect(legacy.qualityFlags).toContain("手动参数标曲，未记录原始标准点");
  });

  it("normalizes point-based legacy curves as fitted curves", () => {
    const fitted = normalizeStandardCurve({
      id: "legacy-fit",
      type: "nitrite",
      name: "Legacy NO2",
      analyte: "NO2-N",
      signalType: "absorbance",
      slope: 0.05,
      intercept: 0,
      concentrationUnit: "mg-N/L",
      points: [
        { id: "p1", concentration: 0, signal: 0 },
        { id: "p2", concentration: 1, signal: 0.05 },
      ],
      version: 1,
      isActive: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    expect(fitted.sourceType).toBe("fitted");
    expect(fitted.rSquared).toBeCloseTo(1);
    expect(fitted.pointCount).toBe(2);
  });

  it("chooses one active default curve per type", () => {
    const curves: StandardCurve[] = [
      {
        id: "nh3-old",
        type: "ammonia",
        name: "NH3 old",
        analyte: "NH3-N",
        signalType: "absorbance",
        slope: 0.2,
        intercept: 0.01,
        concentrationUnit: "mg-N/L",
        version: 1,
        isDefault: false,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "nh3-new",
        type: "ammonia",
        name: "NH3 new",
        analyte: "NH3-N",
        signalType: "absorbance",
        slope: 0.3,
        intercept: 0.02,
        concentrationUnit: "mg-N/L",
        version: 2,
        isDefault: true,
        isActive: true,
        createdAt: "2026-01-02T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ];

    expect(defaultCurveForType(curves, "ammonia").id).toBe("nh3-new");
  });

  it("creates manual curves without fake fit metrics and uses them in calculation", () => {
    const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
    const curve = buildManualStandardCurve({
      type: "ammonia",
      name: "NH3 manual",
      analyte: "NH3-N",
      signalType: "absorbance",
      signalUnit: "Abs",
      slope: 0.2929,
      intercept: 0.0481,
      concentrationUnit: "mg-N/L",
      validMin: 0,
      validMax: 2,
      establishedAt: "2026-07-31T00:00:00.000Z",
      version: 2,
    });
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };

    expect(curve.sourceType).toBe("manual");
    expect(curve.points).toEqual([]);
    expect(curve.rSquared).toBeNull();
    expect(curve.residualVariance).toBeNull();
    expect(calculateExperiment({ input, template, standardCurve: curve })?.faradaicEfficiencyPercent).toBeGreaterThan(0);
  });

  it("creates fitted curves with points and fit metrics", () => {
    const curve = buildFittedStandardCurve({
      type: "oxime",
      name: "Oxime fitted",
      analyte: "环己酮肟",
      signalType: "nmrRatio",
      signalUnit: "relative integral",
      concentrationUnit: "mmol/L",
      points: [
        { id: "p1", concentration: 0, signal: -0.0167 },
        { id: "p2", concentration: 1, signal: 0.0158 },
        { id: "p3", concentration: 2, signal: 0.0483 },
      ],
      establishedAt: "2026-07-31T00:00:00.000Z",
      version: 1,
    });

    expect(curve.sourceType).toBe("fitted");
    expect(curve.points).toHaveLength(3);
    expect(curve.rSquared).toBeCloseTo(1);
    expect(curve.residuals).toHaveLength(3);
  });

  it("creates a new version when editing a referenced curve and keeps old snapshots stable", () => {
    const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
    const original = normalizeStandardCurve(defaultStandardCurves.find((item) => item.type === "ammonia")!);
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const result = calculateExperiment({ input, template, standardCurve: original })!;
    const record: ExperimentRecord = {
      id: "exp-curve-ref",
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName: input.catalystName,
      potentialV: input.potentialV!,
      durationSeconds: input.durationSeconds!,
      chargeC: input.chargeC!,
      signalValue: input.signalValue ?? undefined,
      signalType: template.signalType,
      createdAt: "2026-07-31T00:00:00.000Z",
      updatedAt: "2026-07-31T00:00:00.000Z",
      status: "normal",
      anomalyFlags: [],
      deletedAt: null,
      inputSnapshot: input,
      parameterSnapshot: { template, standardCurve: original },
      resultSnapshot: result,
      revisionCount: 0,
    };

    const edit = prepareEditedCurve({
      source: original,
      patch: { slope: 0.3, intercept: 0.04, sourceType: "manual", points: [], rSquared: null },
      curves: [original],
      referencedCount: curveReferencedCount(original, [record]),
      now: "2026-07-31T08:00:00.000Z",
    });

    expect(edit.createdNewVersion).toBe(true);
    expect(edit.curve.id).not.toBe(original.id);
    expect(edit.curve.parentCurveId).toBe(original.id);
    expect(edit.parentUpdate?.supersededByCurveId).toBe(edit.curve.id);
    expect(record.resultSnapshot?.faradaicEfficiencyPercent).toBe(result.faradaicEfficiencyPercent);
  });

  it("groups history curves and enforces deletion safety", () => {
    const active = normalizeStandardCurve({ ...defaultStandardCurves[0], id: "active", isDefault: false });
    const archived = normalizeStandardCurve({
      ...defaultStandardCurves[0],
      id: "history",
      isDefault: false,
      isActive: false,
      status: "archived",
      archivedAt: "2026-07-31T00:00:00.000Z",
    });
    const grouped = splitCurvesByStatus([active, archived]);

    expect(grouped.current.map((curve) => curve.id)).toEqual(["active"]);
    expect(grouped.history.map((curve) => curve.id)).toEqual(["history"]);
    expect(isSelectableCurve(active)).toBe(true);
    expect(isHistoricalCurve(archived)).toBe(true);
    expect(canDeleteCurve(active, 0).ok).toBe(true);
    expect(canDeleteCurve(archived, 2).ok).toBe(false);
  });

  it("reactivates historical curves into current available curves without changing default", () => {
    const currentDefault = normalizeStandardCurve({ ...defaultStandardCurves[0], id: "nh3-default", isDefault: true });
    const historical = normalizeStandardCurve({
      ...defaultStandardCurves[0],
      id: "nh3-history",
      name: "NH3 history",
      isDefault: false,
      isActive: false,
      status: "archived",
      supersededByCurveId: "nh3-default",
      archivedAt: "2026-07-01T00:00:00.000Z",
    });
    const reactivated = normalizeStandardCurve({
      ...historical,
      ...reactivatedCurvePatch("2026-07-31T09:00:00.000Z"),
    });
    const grouped = splitCurvesByStatus([currentDefault, reactivated]);

    expect(reactivated.status).toBe("active");
    expect(reactivated.isActive).toBe(true);
    expect(reactivated.isDefault).toBe(false);
    expect(grouped.history.map((curve) => curve.id)).not.toContain("nh3-history");
    expect(grouped.current.map((curve) => curve.id)).toContain("nh3-history");
    expect(isSelectableCurve(reactivated)).toBe(true);
    expect(defaultCurveForType([currentDefault, reactivated], "ammonia").id).toBe("nh3-default");
  });

  it("setting an earlier curve as current moves the previous current curve to earlier state", () => {
    const currentDefault = normalizeStandardCurve({ ...defaultStandardCurves[0], id: "nh3-current", isDefault: true });
    const available = normalizeStandardCurve({
      ...defaultStandardCurves[0],
      id: "nh3-available",
      name: "NH3 available",
      isDefault: false,
      isActive: false,
      status: "archived",
      archivedAt: "2026-07-01T00:00:00.000Z",
    });
    const next = applyDefaultCurveSelection({
      curves: [currentDefault, available],
      targetId: "nh3-available",
      now: "2026-07-31T09:00:00.000Z",
    });
    const grouped = splitCurvesByStatus(next);

    expect(next.filter((curve) => curve.type === "ammonia" && curve.isDefault)).toHaveLength(1);
    expect(next.find((curve) => curve.id === "nh3-available")).toMatchObject({
      status: "active",
      isActive: true,
      isDefault: true,
    });
    expect(next.find((curve) => curve.id === "nh3-current")).toMatchObject({
      status: "active",
      isActive: true,
      isDefault: false,
    });
    expect(grouped.current.map((curve) => curve.id)).toEqual(["nh3-current", "nh3-available"]);
    expect(grouped.history).toHaveLength(0);
  });

  it("sets defaults independently for the two oxime NMR peaks", () => {
    const current135 = oximeCalibrationForPeak(defaultStandardCurves, "1.35");
    const current195 = oximeCalibrationForPeak(defaultStandardCurves, "1.95");
    const replacement135 = normalizeStandardCurve({
      ...current135,
      id: "oxime-135-replacement",
      slope: 0.092,
      isDefault: false,
    });
    const next = applyDefaultCurveSelection({
      curves: [current135, current195, replacement135],
      targetId: replacement135.id,
      now: "2026-08-22T00:00:00.000Z",
    });

    expect(next.find((curve) => curve.id === current135.id)).toMatchObject({ isDefault: false, status: "active", isActive: true });
    expect(next.find((curve) => curve.id === replacement135.id)).toMatchObject({ isDefault: true, status: "active" });
    expect(next.find((curve) => curve.id === current195.id)).toMatchObject({ isDefault: true, status: "active" });
  });

  it("keeps an oxime historical snapshot unchanged after its current calibration is edited", () => {
    const original = oximeCalibrationForPeak(defaultStandardCurves, "1.35");
    const historicalSnapshot = buildStandardCurveSnapshot(original);
    const edited = prepareEditedCurve({
      source: original,
      patch: { slope: 0.092 },
      curves: defaultStandardCurves,
      referencedCount: 1,
      now: "2026-08-22T00:00:00.000Z",
    });

    expect(edited.createdNewVersion).toBe(true);
    expect(edited.curve.slope).toBe(0.092);
    expect(historicalSnapshot).toMatchObject({
      oximeNmrPeak: "1.35",
      standardCurveSlope: 0.09107,
      standardCurveIntercept: -0.00359,
    });
  });

  it("normalizes conflicting legacy curve status safely", () => {
    const archivedDefaultConflict = normalizeStandardCurve({
      ...defaultStandardCurves[0],
      id: "conflict-default",
      status: "archived",
      isActive: false,
      isDefault: true,
    });
    const activeFalseConflict = normalizeStandardCurve({
      ...defaultStandardCurves[0],
      id: "conflict-active-false",
      status: "active",
      isActive: false,
      isDefault: false,
    });

    expect(archivedDefaultConflict.status).toBe("active");
    expect(archivedDefaultConflict.isActive).toBe(true);
    expect(archivedDefaultConflict.isDefault).toBe(true);
    expect(activeFalseConflict.status).toBe("archived");
    expect(activeFalseConflict.isActive).toBe(false);
    expect(activeFalseConflict.isDefault).toBe(false);
  });
});
