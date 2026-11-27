import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { buildInsightsViewModel, type InsightsFilters } from "@/src/viewmodels/insightsViewModel";

const template = { ...defaultTemplates.find((item) => item.id === "no3-to-nh3")!, dilutionFactor: 50 };
const curve = { ...defaultStandardCurves.find((item) => item.id === template.standardCurveId)!, validMax: 6 };

function makeRecord(id: string, patch: Partial<ExperimentInput> & { createdAt: string }): ExperimentRecord {
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    catalystName: "Bi-CeOx",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC: 320,
    signalValue: 0.426,
    ...patch,
  };
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null || input.signalValue === null) {
    throw new Error("invalid fixture");
  }
  return {
    id,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValue: input.signalValue,
    signalType: template.signalType,
    createdAt: patch.createdAt,
    updatedAt: patch.createdAt,
    status: result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: result.anomalyFlags,
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

function filters(patch: Partial<InsightsFilters> = {}): InsightsFilters {
  return {
    catalystName: "Bi-CeOx",
    reactionTemplateId: template.id,
    timeRange: "custom",
    customStart: "2026-07-01",
    customEnd: "2026-07-31",
    ...patch,
  };
}

describe("insights view model", () => {
  it("reports four unique materials in core ranking coverage without changing the ranking", () => {
    const records = ["A", "B", "C", "D", " A "].map((catalystName, index) => makeRecord(`coverage-${index}`, { catalystName, createdAt: "2026-07-15T08:00:00.000Z" }));
    const vm = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "" }) });
    expect(vm.coreAnalysis.coverageLabel).toBe("4 种材料 · 最佳条件性能排序");
    expect(vm.materialRanking).toHaveLength(4);
  });

  it("reports three potentials and one complete-condition parallel group using existing statistics", () => {
    const records = [-1.3, -1.3, -1.2, -1.1].map((potentialV, index) => makeRecord(`potential-${index}`, { potentialV, signalValue: index < 2 ? 0.8 + index * 0.1 : 0.2, createdAt: "2026-07-15T08:00:00.000Z" }));
    const vm = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters() });
    expect(vm.coreAnalysis.coverageLabel).toBe("3 个电位 · 1 组平行实验");
    expect(vm.coreAnalysis.bestPotentialLabel).toBe("-1.30 V");
    expect(vm.coreAnalysis.feLabel).toContain(" ± ");
    expect(vm.coreAnalysis.feLabel).toContain("n=2");
    expect(vm.insightHeadline).toMatchObject({ type: "best-potential", potential: -1.3, n: 2 });
    expect(vm.chartSeries.feByPotential.find((point) => point.potential === -1.3)).toMatchObject({ count: 2 });
    expect(vm.summaryMetrics.find((metric) => metric.key === "parallel-groups")?.value).toBe("1");
  });

  it("omits SD for a single-record best potential and reports no parallel experiments", () => {
    const vm = buildInsightsViewModel({ records: [makeRecord("single-coverage", { createdAt: "2026-07-15T08:00:00.000Z" })], templates: defaultTemplates, filters: filters() });
    expect(vm.coreAnalysis.coverageLabel).toBe("1 个电位 · 暂无平行实验");
    expect(vm.coreAnalysis.bestPotentialLabel).toBe("-1.20 V");
    expect(vm.coreAnalysis.feLabel).toMatch(/^FE \d+\.\d{2}% · n=1$/);
    expect(vm.coreAnalysis.feLabel).not.toContain("±");
    expect(vm.chartSeries.feByPotential[0].sd).toBeNull();
  });

  it("does not treat different electrolytes at one potential as a parallel condition", () => {
    const records = ["KOH", "NaOH"].map((electrolyte, index) => ({ ...makeRecord(`condition-${index}`, { createdAt: "2026-07-15T08:00:00.000Z" }), experimentalConditions: { electrolyte } }));
    const vm = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters() });
    expect(vm.coreAnalysis.coverageLabel).toBe("1 个电位 · 暂无平行实验");
    expect(vm.chartSeries.feByPotential).toHaveLength(2);
    expect(vm.chartSeries.feByPotential.every((point) => point.count === 1 && point.sd === null)).toBe(true);
  });

  function overviewFixtures() {
    return [
      ["A", -1.2], ["A", -1.2], ["A", -1.2], ["A", -1.3], ["A", -1.3],
      ["B", -1.2], ["B", -1.2], ["B", -1.3], ["C", -1.2], ["C", -1.3],
    ].map(([material, potential], index) => {
      const record = makeRecord(`overview-${index}`, { catalystName: String(material), potentialV: Number(potential), createdAt: "2026-07-15T08:00:00.000Z" });
      record.resultSummary = { ...normalizeLegacyRecord(record).resultSummary!, faradaicEfficiencyMean: index === 9 ? 40 : 20 + index * 2, yieldRateMean: 6.66 };
      record.status = index < 8 ? "normal" : "needsReview";
      record.experimentalConditions = { electrolyte: "0.5 M NaOH + 30 mM CYC" };
      return record;
    });
  }

  const metricValues = (vm: ReturnType<typeof buildInsightsViewModel>) => Object.fromEntries(vm.summaryMetrics.map((metric) => [metric.key, metric.value]));

  it("uses contextual all-material coverage metrics with 3 materials, 10 records and 6 complete conditions", () => {
    const vm = buildInsightsViewModel({ records: overviewFixtures(), templates: defaultTemplates, filters: filters({ catalystName: "" }) });
    expect(metricValues(vm)).toEqual({ "maximum-fe": "40.0%", materials: "3", valid: "10", total: "10", conditions: "6", anomaly: "0" });
    expect(vm.summaryMetrics.some((metric) => metric.key === "best-average-fe" || metric.key === "maximum-yield")).toBe(false);
  });

  it("counts repeated full conditions once across dates, but separates saved CYC, reactant and potential changes", () => {
    const records = overviewFixtures().slice(0, 3);
    records[1].createdAt = "2026-07-21T08:00:00.000Z";
    const build = () => buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "" }) });
    expect(metricValues(build()).conditions).toBe("1");
    records[1].experimentalConditions = { electrolyte: "0.5 M NaOH + 60 mM CYC" };
    records[2].experimentalConditions = { electrolyte: "0.5 M NaOH + 30 mM CYC + 0.1 M NaNO2" };
    expect(metricValues(build()).conditions).toBe("3");
  });

  it("shows single-material performance, true yield units and repeated complete-condition group counts", () => {
    const vm = buildInsightsViewModel({ records: overviewFixtures(), templates: defaultTemplates, filters: filters({ catalystName: "A" }) });
    expect(vm.summaryMetrics.map((metric) => metric.label)).toEqual(["最高 FE", "最佳平均 FE", "最高产率", "实验总数", "有效实验", "平行实验组"]);
    expect(metricValues(vm)).toEqual({ "maximum-fe": "28.0%", "best-average-fe": "27.0%", "maximum-yield": "6.66", total: "5", valid: "5", "parallel-groups": "2" });
    expect(vm.summaryMetrics.find((metric) => metric.key === "maximum-yield")?.unit).toBe(template.yieldUnit);
    expect(vm.summaryMetrics.some((metric) => metric.key === "anomaly")).toBe(false);
  });

  it("updates every overview count after time, electrolyte, reaction and material filtering, excluding trash", () => {
    const records = overviewFixtures();
    records[0].createdAt = "2026-06-01T08:00:00.000Z";
    records[1].experimentalConditions = { electrolyte: "Other electrolyte" };
    records[2].reactionTemplateId = "no2-to-nh3";
    records[3].deletedAt = "2026-07-20T08:00:00.000Z";
    const vm = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "A", electrolyte: "0.5 M NaOH + 30 mM CYC" }) });
    expect(vm.filteredRecords.map((record) => record.id)).toEqual(["overview-4"]);
    expect(metricValues(vm)).toMatchObject({ "maximum-fe": "28.0%", "best-average-fe": "28.0%", total: "1", valid: "1", "parallel-groups": "0" });
    const all = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "", electrolyte: "0.5 M NaOH + 30 mM CYC" }) });
    expect(metricValues(all)).toMatchObject({ materials: "3", total: "6", valid: "6", conditions: "5", anomaly: "0" });
  });

  it("appends percent only when the saved yield unit is percent", () => {
    const record = overviewFixtures()[0];
    record.resultSummary = { ...record.resultSummary!, yieldUnit: "%" };
    const vm = buildInsightsViewModel({ records: [record], templates: defaultTemplates, filters: filters({ catalystName: "A" }) });
    expect(vm.summaryMetrics.find((metric) => metric.key === "maximum-yield")).toMatchObject({ value: "6.66%", unit: undefined });
  });

  it("retains unavailable performance for incomparable saved units rather than inventing an average", () => {
    const records = overviewFixtures().slice(0, 2);
    records[1].resultSummary = { ...records[1].resultSummary!, yieldUnit: "%" };
    const vm = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "A" }) });
    expect(metricValues(vm)).toMatchObject({ "maximum-fe": "22.0%", "best-average-fe": "21.0%", "maximum-yield": "—", "parallel-groups": "1" });
    expect(vm.summaryMetrics.find((metric) => metric.key === "maximum-yield")?.unit).toBeUndefined();
  });

  it("filters saved NH3 electrolyte conditions and retains options for all reactions", () => {
    const a = makeRecord("a", { createdAt: "2026-07-15T08:00:00.000Z" });
    const b = makeRecord("b", { createdAt: "2026-07-15T08:00:00.000Z" });
    a.experimentalConditions = { electrolyte: "Condition A" };
    b.experimentalConditions = { electrolyte: "Condition B" };
    const vm = buildInsightsViewModel({ records: [a, b], templates: defaultTemplates, filters: filters({ electrolyte: "Condition A" }) });
    expect(vm.selectedElectrolyte).toBeTruthy();
    expect(vm.filteredRecords.map((record) => record.id)).toEqual(["a"]);
    expect(vm.electrolyteOptions).toHaveLength(7);
    const all = buildInsightsViewModel({ records: [a, b], templates: defaultTemplates, filters: filters({ reactionTemplateId: "all" }) });
    expect(all.electrolyteOptions).toHaveLength(2);
  });
  it("switches between single-material and all-materials modes", () => {
    const records = [makeRecord("a", { createdAt: "2026-07-15T08:00:00.000Z" })];
    const single = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters() });
    const all = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "" }) });

    expect(single.mode).toBe("single-material");
    expect(single.materialRanking).toEqual([]);
    expect(all.mode).toBe("all-materials");
    expect(all.isFilterComplete).toBe(true);
    expect(all.materialRanking).toHaveLength(1);
    expect(single.summaryMetrics).toHaveLength(6);
    expect(all.summaryMetrics).toHaveLength(6);
    expect(all.summaryMetrics.map((metric) => metric.label)).toEqual([
      "最高 FE",
      "材料数",
      "有效实验",
      "实验总数",
      "测试条件数",
      "异常实验",
    ]);
    expect(single.chartSeries).not.toHaveProperty("dailyCounts");
    expect(single).not.toHaveProperty("groupedRecords");
    expect(single.comparisonContext).toEqual({
      reactionLabel: "NO₃⁻ → NH₃",
      materialLabel: "Bi-CeOx",
      dateRangeLabel: "2026-07-01 至 2026-07-31",
      validRecordCount: 1,
      electrolyteConditionCount: null,
      compactLabel: "NO₃⁻ → NH₃ · Bi-CeOx · 2026-07-01 至 2026-07-31 · 1 条有效记录",
    });
    expect(single.insightHeadline).toMatchObject({ type: "best-potential", potential: -1.2, n: 1, sdFE: null });
    expect(all.insightHeadline).toMatchObject({ type: "best-material", material: "Bi-CeOx", bestPotential: -1.2, n: 1 });
  });

  it("builds compact comparison context for all materials and all time", () => {
    const records = [
      makeRecord("old", { catalystName: "Old", createdAt: "2001-01-15T08:00:00.000Z" }),
      makeRecord("new", { catalystName: "New", createdAt: "2026-07-15T08:00:00.000Z" }),
    ];
    const viewModel = buildInsightsViewModel({
      records,
      templates: defaultTemplates,
      filters: filters({ catalystName: "", timeRange: "all", customStart: "", customEnd: "" }),
      now: new Date("2026-08-22T12:00:00.000Z"),
    });

    expect(viewModel.filteredRecords.map((record) => record.id)).toEqual(["old", "new"]);
    expect(viewModel.comparisonContext).toMatchObject({
      reactionLabel: "NO₃⁻ → NH₃",
      materialLabel: "全部材料",
      dateRangeLabel: "全部时间",
      validRecordCount: 2,
    });
    expect(viewModel.comparisonContext.compactLabel).toBe("NO₃⁻ → NH₃ · 全部材料 · 全部时间 · 2 条有效记录");
  });

  it("ranks each material by its best same-potential mean instead of its highest single record", () => {
    const records = [
      makeRecord("a-good-1", { catalystName: "A", potentialV: -1, signalValue: 0.8, createdAt: "2026-07-10T08:00:00.000Z" }),
      makeRecord("a-good-2", { catalystName: "A", potentialV: -1, signalValue: 0.8, createdAt: "2026-07-11T08:00:00.000Z" }),
      makeRecord("a-outlier", { catalystName: "A", potentialV: -1.1, signalValue: 1.5, createdAt: "2026-07-12T08:00:00.000Z" }),
      makeRecord("a-low", { catalystName: "A", potentialV: -1.1, signalValue: curve.intercept, createdAt: "2026-07-13T08:00:00.000Z" }),
      makeRecord("b", { catalystName: "B", potentialV: -0.9, signalValue: 0.6, createdAt: "2026-07-14T08:00:00.000Z" }),
      makeRecord("c", { catalystName: "C", potentialV: -0.8, signalValue: 0.4, createdAt: "2026-07-15T08:00:00.000Z" }),
    ];
    const viewModel = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters({ catalystName: "" }) });
    const materialA = viewModel.materialRanking.find((item) => item.material === "A")!;

    expect(viewModel.materialRanking.map((item) => item.material)).toEqual(["A", "B", "C"]);
    expect(materialA.bestPotential).toBe(-1);
    expect(materialA.replicateCount).toBe(2);
    expect(materialA.sdFE).toBe(0);
    expect(materialA.recordIds).toEqual(["a-good-1", "a-good-2"]);
    expect(materialA.rawRecords.map((record) => record.id)).toEqual(["a-good-1", "a-good-2"]);
  });

  it("keeps one-material all mode, excludes invalid FE, and omits SD for n=1", () => {
    const valid = makeRecord("valid", { catalystName: "Only", potentialV: -1, createdAt: "2026-07-15T08:00:00.000Z" });
    const invalid = { ...makeRecord("invalid", { catalystName: "Only", potentialV: -1, createdAt: "2026-07-16T08:00:00.000Z" }), resultSnapshot: null, resultSummary: undefined };
    const viewModel = buildInsightsViewModel({ records: [valid, invalid], templates: defaultTemplates, filters: filters({ catalystName: "" }) });

    expect(viewModel.mode).toBe("all-materials");
    expect(viewModel.materialRanking).toHaveLength(1);
    expect(viewModel.materialRanking[0]).toMatchObject({ material: "Only", replicateCount: 1, sdFE: null, recordIds: ["valid"] });
  });

  it("returns material options and an incomplete-filter empty state when no filter is selected", () => {
    const viewModel = buildInsightsViewModel({
      records: [makeRecord("a", { createdAt: "2026-07-15T08:00:00.000Z" })],
      templates: defaultTemplates,
      filters: filters({ catalystName: "", reactionTemplateId: "all" }),
    });

    expect(viewModel.materialOptions.map((item) => item.name)).toEqual(["Bi-CeOx"]);
    expect(viewModel.isFilterComplete).toBe(false);
    expect(viewModel.filteredRecords).toEqual([]);
    expect(viewModel.emptyState?.kind).toBe("incomplete-filter");
  });

  it("applies material and inclusive custom date filters without changing their semantics", () => {
    const viewModel = buildInsightsViewModel({
      records: [
        makeRecord("start", { createdAt: "2026-07-01T00:00:00.000Z" }),
        makeRecord("end", { createdAt: "2026-07-31T15:59:59.999Z" }),
        makeRecord("outside", { createdAt: "2026-07-31T16:00:00.000Z" }),
        makeRecord("other", { catalystName: "Cu/N-C", createdAt: "2026-07-20T08:00:00.000Z" }),
      ],
      templates: defaultTemplates,
      filters: filters(),
    });

    expect(viewModel.filteredRecords.map((record) => record.id)).toEqual(["start", "end"]);
    expect(viewModel.filteredRecords.filter((record) => record.createdAt.startsWith("2026-07-01")).map((record) => record.id)).toEqual(["start"]);
    expect(viewModel.summary.totalCount).toBe(2);
  });

  it("uses one same-potential series for mean, SD, error bars, and raw record mapping", () => {
    const records = [
      makeRecord("a", { potentialV: -1.4, signalValue: 0.4, createdAt: "2026-07-15T08:00:00.000Z" }),
      makeRecord("b", { potentialV: -1.40, signalValue: 0.5, createdAt: "2026-07-16T08:00:00.000Z" }),
    ];
    const values = records.map((record) => normalizeLegacyRecord(record).resultSummary!.faradaicEfficiencyMean);
    const expectedMean = (values[0] + values[1]) / 2;
    const expectedSd = Math.abs(values[0] - values[1]) / Math.sqrt(2);
    const viewModel = buildInsightsViewModel({ records, templates: defaultTemplates, filters: filters() });
    const point = viewModel.chartSeries.feByPotential[0];

    expect(viewModel.chartSeries.feByPotential).toHaveLength(1);
    expect(point).toMatchObject({ potential: -1.4, count: 2, recordIds: ["a", "b"] });
    expect(point.mean).toBeCloseTo(expectedMean);
    expect(point.sd).toBeCloseTo(expectedSd);
    expect(point.rawRecords.map((record) => record.id)).toEqual(["a", "b"]);
    expect(point.rawRecords[0]).toMatchObject({ materialLabel: "Bi-CeOx", potentialLabel: "-1.4 V" });
    expect(viewModel.rawRecordGroups.feByPotential[0].records).toEqual(point.rawRecords);
    expect(viewModel.primaryRawRecords).toEqual(point.rawRecords);
    expect(viewModel.insightHeadline).toMatchObject({
      type: "best-potential",
      potential: -1.4,
      meanFE: expectedMean,
      n: 2,
    });
  });

  it("keeps a single-record potential group and exposes a null SD", () => {
    const viewModel = buildInsightsViewModel({
      records: [makeRecord("only", { potentialV: -1.25, createdAt: "2026-07-15T08:00:00.000Z" })],
      templates: defaultTemplates,
      filters: filters(),
    });

    expect(viewModel.chartSeries.feByPotential[0]).toMatchObject({ count: 1, sd: null, recordIds: ["only"] });
    expect(viewModel.chartSeries.feByPotential[0].rawRecords).toHaveLength(1);
  });

  it("returns a no-matches empty state for a complete filter with no records in range", () => {
    const viewModel = buildInsightsViewModel({
      records: [makeRecord("august", { createdAt: "2026-08-15T08:00:00.000Z" })],
      templates: defaultTemplates,
      filters: filters(),
    });

    expect(viewModel.isFilterComplete).toBe(true);
    expect(viewModel.filteredRecords).toEqual([]);
    expect(viewModel.chartSeries.feByPotential).toEqual([]);
    expect(viewModel.emptyState?.kind).toBe("no-matches");
  });
});
