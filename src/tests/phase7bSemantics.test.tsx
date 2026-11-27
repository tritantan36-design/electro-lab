import "fake-indexeddb/auto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { calculateExperimentReplicates, signalStatistics } from "@/src/calculations/replicates";
import { calculateNitriteByproduct } from "@/src/calculations/nitriteByproduct";
import { calculateAmmoniaAdditionalAnalyte } from "@/src/calculations/additionalAnalytes";
import { saveExperiment } from "@/src/application/experiments/experimentCommands";
import { db, ensureSeedData, getCurves } from "@/src/database/db";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { defaultCurveForType, oximeCalibrationForPeak, resolveCalculationCurve } from "@/src/features/standardCurves/curves";
import { aggregateAmmoniaFeByPotential, aggregateExperimentCountByDate, buildDateRange, summarizeMonthlyInsights } from "@/src/features/insights/material";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildCalculateViewModel } from "@/src/viewmodels/calculateViewModel";
import { buildCalculateAdvancedInputPatch } from "@/src/hooks/useCalculatePageState";
import { AdvancedParameterEditorSheet } from "@/src/ui/pages/CalculatePage";
import { buildRecordExportRows, recordExportFilename } from "@/src/features/export/recordsExport";
import { toLocalDateKey } from "@/src/utils/localDate";
import type { ExperimentInput, ExperimentRecord, StandardCurve } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no2-to-oxime")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
const baseInput: ExperimentInput = { reactionTemplateId: template.id, catalystName: "A", potentialV: -1.2, durationSeconds: 3600, chargeC: 100, signalValues: [0.2], testMode: "constant_time" };
function record(id: string, fe: number, electrolyte = "KOH + 30 mM CYC"): ExperimentRecord {
  const signal = curve.slope + curve.intercept;
  const input = { ...baseInput, signalValues: [signal], experimentalConditions: { electrolyte } };
  const calculated = calculateExperimentReplicates({ input, template, standardCurve: curve })!;
  return { id, reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: "A", potentialV: -1.2, durationSeconds: 3600, chargeC: 100, testMode: "constant_time", signalValues: [signal], signalType: template.signalType, createdAt: "2026-09-30T00:00:00.000Z", updatedAt: "2026-09-30T00:00:00.000Z", status: "normal", anomalyFlags: [], inputSnapshot: input, parameterSnapshot: { template, standardCurve: curve }, resultSnapshot: calculated.result, resultSummary: { ...calculated.resultSummary, faradaicEfficiencyMean: fe }, experimentalConditions: { electrolyte }, revisionCount: 0 };
}
function view(records: ExperimentRecord[], electrolyte?: string) {
  return buildInsightsViewModel({ records, templates: defaultTemplates, filters: { catalystName: "A", reactionTemplateId: template.id, timeRange: "all", customStart: "", customEnd: "", electrolyte }, now: new Date(2026, 9, 1) });
}

describe("Phase 7B scientific contracts", () => {
  beforeAll(async () => { await db.delete(); await db.open(); });
  afterAll(async () => { db.close(); await db.delete(); });

  it.each(["electrolyte", "CYC", "mode", "duration", "charge", "reference", "area", "volume"])("A04 separates %s while retaining complete-condition n/SD/recordIds", (condition) => {
    const a = record("a", 20); const b = record("b", 80);
    if (condition === "electrolyte") b.experimentalConditions = { electrolyte: "NaOH + 30 mM CYC" };
    if (condition === "CYC") b.experimentalConditions = { electrolyte: "KOH + 60 mM CYC" };
    if (condition === "mode") b.testMode = "constant_charge";
    if (condition === "duration") b.durationSeconds = 7200;
    if (condition === "charge") { a.testMode = b.testMode = "constant_charge"; b.chargeC = 200; }
    if (condition === "reference") b.parameterSnapshot = { ...b.parameterSnapshot, voltageReference: "RHE" };
    if (condition === "area") b.parameterSnapshot = { ...b.parameterSnapshot, electrodeAreaCm2: 2 };
    if (condition === "volume") b.parameterSnapshot = { ...b.parameterSnapshot, electrolyteVolumeMl: 99 };
    const points = aggregateAmmoniaFeByPotential([a, b]);
    expect(points).toHaveLength(2);
    expect(points.map((point) => point.mean).sort()).toEqual([20, 80]);
    expect(points.every((point) => point.count === 1 && point.sd === null && point.recordIds.length === 1)).toBe(true);
    const model = view([a, b]);
    if (condition === "reference") {
      expect(model.insightHeadline).toBeNull();
      expect(model.referenceIssue).toContain("参比不一致");
    } else expect(model.insightHeadline).toMatchObject({ meanFE: 80, n: 1 });
    expect(model.chartSeries.feByPotential.every((point) => point.recordIds.length === point.rawRecords.length)).toBe(true);
  });

  it("A04 two condition groups at one potential select the best mean, not the best measurement", () => {
    const records = [record("a", 20), record("b", 80), record("c", 60, "NaOH"), record("d", 70, "NaOH")];
    const before = JSON.stringify(records); const result = view(records);
    expect(result.chartSeries.feByPotential).toHaveLength(2);
    expect(new Set(result.chartSeries.feByPotential.map((point) => point.key)).size).toBe(2);
    expect(result.insightHeadline).toMatchObject({ meanFE: 65, n: 2 });
    expect(result.coreAnalysis.coverageLabel).toBe("1 个电位 · 2 组平行实验");
    expect(result.primaryRawRecords.map((item) => item.id)).toEqual(["c", "d"]);
    expect(result.chartSeries.feByPotential.find((point) => point.mean === 65)?.sd).toBeCloseTo(Math.sqrt(50));
    expect(view(records, "KOH + 30 mM CYC").insightHeadline).toMatchObject({ meanFE: 50, n: 2 });
    expect(JSON.stringify(records)).toBe(before);
  });

  it("A04 electrolyte comparison selects its best complete condition, not a duration-pooled mean", () => {
    const short = record("short", 20); const long = { ...record("long", 80), durationSeconds: 7200 };
    const result = view([short, long, record("other", 60, "NaOH")]);
    expect(result.electrolyteComparison?.groups[0].rows.find((row) => row.electrolyteLabel.includes("KOH"))).toMatchObject({ meanFe: 80, n: 1, sd: null });
  });

  it("A05 explicit historical B drives calculation, preview and persisted snapshot, not current A", async () => {
    const b: StandardCurve = { ...curve, id: "curve-B", name: "B", slope: curve.slope * 2, intercept: 0, isDefault: false, isActive: true };
    const chosen = resolveCalculationCurve([curve, b], "oxime", b.id)!;
    const input = { ...baseInput, standardCurveId: b.id };
    const calculation = calculateExperimentReplicates({ input, template, standardCurve: chosen })!;
    expect(calculation.result.concentration).toBeCloseTo(0.2 / b.slope);
    expect(calculation.result).not.toEqual(calculateExperimentReplicates({ input, template, standardCurve: curve })!.result);
    const preview = buildCalculateViewModel({ input, template, curve: chosen, curves: [curve, b], result: calculation.result, resultSummary: calculation.resultSummary, calculationError: null, nitrite: null, nitriteCurve: null });
    expect(preview.advancedModules[1].curveName).toBe("B");
    expect(preview.advancedModules[1].curveSummaries?.[0].curveName).toBe("B");
    const saved = await saveExperiment({ input, template, curve: chosen, nitriteCurve: null, records: [], replicateCalculation: calculation, result: calculation.result, calculationError: null, nitriteByproductCalculation: null, ammoniaAdditionalInput: undefined, ammoniaAdditionalCalculation: null, isNitriteByproductApplicable: false, isAmmoniaAdditionalAnalyteApplicable: false, appVersion: "test", buildId: "test", draftId: "active" });
    expect(saved.ok).toBe(true);
    const stored = await db.experimentRecords.get(saved.record!.id);
    expect(stored?.inputSnapshot.standardCurveId).toBe(b.id);
    expect(stored?.parameterSnapshot.standardCurveSnapshot).toMatchObject({ standardCurveId: b.id, standardCurveSlope: b.slope, standardCurveIntercept: 0, oximeNmrPeak: b.oximeNmrPeak });
    expect(stored?.calculationSnapshot?.outputs.primaryResult).toEqual(calculation.result);
  });

  it.each(["1.35", "1.95"] as const)("A05 peak-only %s selects current curve; A13 missing peak does not fallback", (peak) => {
    const current = defaultStandardCurves.find((item) => item.oximeNmrPeak === peak)!;
    const b = { ...current, id: `current-${peak}`, slope: current.slope * 2 };
    const available = defaultStandardCurves.map((item) => item.id === current.id ? b : item);
    expect(resolveCalculationCurve(available, "oxime", undefined, peak)?.id).toBe(b.id);
    const missing = available.filter((item) => item.oximeNmrPeak !== peak);
    expect(resolveCalculationCurve(missing, "oxime", undefined, peak)).toBeNull();
    expect(() => oximeCalibrationForPeak(missing, peak)).toThrow("NO_ACTIVE_CALIBRATION");
  });

  it("A05 hides the invalid dilution editor and preserves original Oxime formula", () => {
    const sheet = renderToString(<AdvancedParameterEditorSheet module="primary" title="肟" draft={{ curveId: curve.id, dilutionFactor: 999 }} showDilution={false} curveSummary="formula" onOpenCurveSelector={() => {}} onSetDilution={() => {}} onCancel={() => {}} onSave={() => {}} />);
    expect(sheet).not.toContain("稀释倍数"); expect(sheet).not.toContain('type="number"');
    expect(buildCalculateAdvancedInputPatch("primary", { curveId: curve.id, dilutionFactor: 999 }, baseInput, template)).toEqual({ standardCurveId: curve.id });
    const first = calculateExperimentReplicates({ input: baseInput, template, standardCurve: curve });
    const second = calculateExperimentReplicates({ input: baseInput, template: { ...template, dilutionFactor: 999 }, standardCurve: curve });
    expect(second).toEqual(first);
  });

  it.each(["ammonia", "nitrite"] as const)("A13 missing %s returns no curve and no hidden builtin", (type) => {
    expect(resolveCalculationCurve([], type)).toBeNull();
    expect(() => defaultCurveForType([], type)).toThrow("NO_ACTIVE_CALIBRATION");
    const archived = defaultStandardCurves.filter((item) => item.type === type).map((item) => ({ ...item, isDefault: false, isActive: false, status: "archived" as const }));
    expect(resolveCalculationCurve(archived, type)).toBeNull();
  });

  it("A13 an explicit missing ID does not fall through to another current curve; secondary detectors report missing", () => {
    expect(resolveCalculationCurve(defaultStandardCurves, "ammonia", "missing")).toBeNull();
    expect(resolveCalculationCurve(defaultStandardCurves, "oxime", "missing")).toBeNull();
    const nh3 = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
    expect(calculateNitriteByproduct({ signalValues: [0.2], signalStatistics: signalStatistics([0.2]), chargeC: 100, durationSeconds: 3600, template: nh3, curve: null, dilutionFactor: 1 }).errorMessage).toBeTruthy();
    expect(calculateAmmoniaAdditionalAnalyte({ input: { analyte: "ammonia", enabled: true, signalValues: [0.2] }, experimentInput: baseInput, experimentTemplate: template, ammoniaTemplate: nh3, curve: null }).resultSummary).toBeUndefined();
    const vm = buildCalculateViewModel({ input: baseInput, template, curve: null, curves: [], result: null, resultSummary: null, calculationError: "NO_ACTIVE_CALIBRATION", nitrite: null, nitriteCurve: null });
    expect(vm.result.hasResult).toBe(false); expect(vm.detectionSections[0].errorMessage).toBe("NO_ACTIVE_CALIBRATION");
  });

  it("A13 startup seed still supplies real available defaults", async () => {
    await ensureSeedData(); const curves = await getCurves();
    for (const peak of ["1.35", "1.95"] as const) expect(resolveCalculationCurve(curves, "oxime", undefined, peak)).not.toBeNull();
    for (const type of ["ammonia", "nitrite"] as const) expect(resolveCalculationCurve(curves, type)).not.toBeNull();
  });

  it.each([
    ["Asia/Shanghai", "2026-09-29T16:30:00.000Z", "2026-09-30"],
    ["America/Los_Angeles", "2026-10-01T06:30:00.000Z", "2026-09-30"],
    ["America/Los_Angeles", "2027-01-01T07:30:00.000Z", "2026-12-31"],
    ["Asia/Shanghai", "2026-12-31T16:30:00.000Z", "2027-01-01"],
  ])("A11 %s %s matches local calendar, record, filter and monthly keys", (tz, timestamp, expected) => {
    const previous = process.env.TZ; process.env.TZ = tz;
    try {
      const date = new Date(timestamp); const cell = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      expect(toLocalDateKey(date)).toBe(expected); expect(toLocalDateKey(cell)).toBe(expected);
      const item = { ...record("date", 20), createdAt: timestamp };
      expect(aggregateExperimentCountByDate([item])).toEqual([{ date: expected, count: 1 }]);
      const range = buildDateRange("custom", date, { start: expected, end: expected });
      const vm = buildInsightsViewModel({ records: [item], templates: defaultTemplates, now: date, filters: { catalystName: "A", reactionTemplateId: template.id, timeRange: "custom", customStart: expected, customEnd: expected } });
      expect(vm.filteredRecords).toHaveLength(1);
      expect(vm.filteredRecords.map((row) => row.id)).toEqual(["date"]);
      expect(summarizeMonthlyInsights({ records: [item], templates: defaultTemplates, range, mixedReaction: false })[0].count).toBe(1);
      expect(recordExportFilename("all", date)).toContain(expected);
      expect(buildRecordExportRows([item])[0][18]).toBe(timestamp);
    } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
  });
});
