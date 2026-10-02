import { describe, expect, it } from "vitest";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { defaultTemplates, defaultStandardCurves } from "@/src/features/templates/templates";
import { aggregateFeByCompleteCondition } from "@/src/features/insights/bestCondition";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no2-to-oxime")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
const filters = { catalystName: "", reactionTemplateId: template.id, timeRange: "all" as const, customStart: "", customEnd: "" };
function record(id: string, cyc: number, fe: number): ExperimentRecord {
  const input: ExperimentInput = { reactionTemplateId: template.id, catalystName: "A", potentialV: -1.2, durationSeconds: 3600, chargeC: 120,
    testMode: "constant_time", signalValues: [0.08748], experimentalConditions: { electrolyte: `0.5 M NaOH + 0.1 M NaNO₂ + ${cyc} mM CYC` } };
  const calculation = calculateExperimentReplicates({ input, template, standardCurve: curve })!;
  return { id, reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: "A", potentialV: -1.2,
    durationSeconds: 3600, chargeC: 120, testMode: "constant_time", signalValues: calculation.signalValues, signalType: template.signalType,
    createdAt: "2026-09-01T00:00:00.000Z", updatedAt: "2026-09-01T00:00:00.000Z", status: "normal", anomalyFlags: [], revisionCount: 0,
    inputSnapshot: input, parameterSnapshot: { template, standardCurve: curve }, experimentalConditions: structuredClone(input.experimentalConditions),
    resultSummary: { ...calculation.resultSummary, faradaicEfficiencyMean: fe }, resultSnapshot: { ...calculation.result, faradaicEfficiencyPercent: fe } };
}
function view(records: ExperimentRecord[], patch = {}) {
  return buildInsightsViewModel({ records, templates: defaultTemplates, filters: { ...filters, ...patch } });
}

describe("reaction-scoped all-material best condition", () => {
  it("A1: does not average different CYC concentrations", () => {
    const result = view([record("10", 10, 20), record("20", 20, 40)]).materialRanking[0];
    expect(result).toMatchObject({ meanFE: 40, replicateCount: 1, sdFE: null, recordIds: ["20"] });
    expect(result.conditionRows).toContainEqual({ label: "电解液 / 反应物条件", value: "0.5 M NaOH + 0.1 M NaNO₂ + 20 mM CYC" });
    expect(result.conditionRows).toContainEqual({ label: "电位", value: "-1.2 V vs Hg/HgO" });
  });
  it("A2: averages the parallel condition before comparison, retaining sample SD and source records", () => {
    const result = view([record("a", 30, 36), record("b", 30, 38), record("c", 30, 40)]).materialRanking[0];
    expect(result).toMatchObject({ meanFE: 38, sdFE: 2, replicateCount: 3, recordIds: ["a", "b", "c"] });
    expect(result.rawRecords.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });
  it("A3: chooses the highest condition mean, not the highest individual measurement", () => {
    const records = [record("10a", 10, 50), record("10b", 10, 0), record("20", 20, 32), record("30a", 30, 36), record("30b", 30, 40)];
    const other = { ...record("B", 30, 37), catalystName: "B" };
    const model = view([...records, other]);
    expect(model.materialRanking.map((item) => [item.material, item.meanFE])).toEqual([["A", 38], ["B", 37]]);
    expect(model.materialRanking[0].recordIds).toEqual(["30a", "30b"]);
    expect(model.insightHeadline).toMatchObject({ type: "best-material", material: "A", meanFE: 38 });
  });
  it("A4: respects the explicit electrolyte/concentration and date filters before choosing a condition", () => {
    const records = [record("10", 10, 25), record("20", 20, 32), record("30", 30, 38)];
    const future = { ...record("future", 20, 90), createdAt: "2027-01-01T00:00:00.000Z" };
    const result = view([...records, future], { electrolyte: records[1].experimentalConditions!.electrolyte,
      timeRange: "custom", customStart: "2026-09-01", customEnd: "2026-09-30" }).materialRanking[0];
    expect(result.meanFE).toBe(32);
    expect(result.recordIds).toEqual(["20"]);
  });
  it("A5: separates single-material complete conditions at the same potential", () => {
    const model = view([record("10", 10, 20), record("20", 20, 40)], { catalystName: "A" });
    expect(model.materialRanking).toEqual([]);
    expect(model.chartSeries.feByPotential).toHaveLength(2);
    expect(model.chartSeries.feByPotential.map((point) => point.count)).toEqual([1, 1]);
    expect(model.insightHeadline).toMatchObject({ meanFE: 40, n: 1 });
    expect(model.primaryRawRecords.map((item) => item.id)).toEqual(["20"]);
    expect(model.electrolyteComparison?.groups[0].rows).toHaveLength(2);
  });
  it("separates saved reaction conditions including reference, volume, area, reactant text and duration", () => {
    const base = record("base", 30, 30);
    const variants: ExperimentRecord[] = [
      { ...base, id: "reference", parameterSnapshot: { ...base.parameterSnapshot, voltageReference: "Ag/AgCl" } },
      { ...base, id: "volume", parameterSnapshot: { ...base.parameterSnapshot, electrolyteVolumeMl: 99 } },
      { ...base, id: "area", parameterSnapshot: { ...base.parameterSnapshot, electrodeAreaCm2: 99 } },
      { ...base, id: "duration", durationSeconds: 7200 },
      { ...base, id: "reactant", experimentalConditions: { electrolyte: "0.5 M NaOH + 0.2 M NaNO₂ + 30 mM CYC" } },
      { ...base, id: "missing", experimentalConditions: {}, inputSnapshot: { ...base.inputSnapshot, experimentalConditions: {} } },
    ];
    expect(aggregateFeByCompleteCondition([base, ...variants])).toHaveLength(7);
  });
  it("uses the controlled setpoint and equivalent text rather than measured charge in constant-time tests", () => {
    const first = record("first", 30, 36);
    const second = { ...record("second", 30, 40), chargeC: 200, experimentalConditions: { electrolyte: "0.5 M NaOH+0.1 M NaNO2+30 mM CYC" } };
    expect(aggregateFeByCompleteCondition([first, second])[0]).toMatchObject({ mean: 38, count: 2 });
    const chargeFirst = { ...first, testMode: "constant_charge" as const };
    const chargeSecond = { ...second, testMode: "constant_charge" as const };
    expect(aggregateFeByCompleteCondition([chargeFirst, chargeSecond])).toHaveLength(2);
    expect(aggregateFeByCompleteCondition([chargeFirst, { ...chargeFirst, id: "later", durationSeconds: 7200 }])[0].count).toBe(2);
  });
  it("keeps legacy records with the same time/conditions together without treating measured charge as a setpoint", () => {
    const first = record("first", 30, 36);
    first.testMode = undefined;
    first.inputSnapshot.testMode = undefined;
    const second = { ...first, id: "second", chargeC: 180, resultSummary: { ...first.resultSummary!, faradaicEfficiencyMean: 40 } };
    expect(aggregateFeByCompleteCondition([first, second])[0]).toMatchObject({ mean: 38, count: 2 });
  });
});
