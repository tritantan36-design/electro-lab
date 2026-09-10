import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { buildInsightsViewModel, type InsightsFilters } from "@/src/viewmodels/insightsViewModel";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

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
      "实验总数",
      "有效实验",
      "平均 NH₃ FE",
      "最高 NH₃ FE",
      "平均产率",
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
      makeRecord("a-low", { catalystName: "A", potentialV: -1.1, signalValue: 0.0, createdAt: "2026-07-13T08:00:00.000Z" }),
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
    expect(viewModel.calendarRecordGroups["2026-07-01"].map((record) => record.id)).toEqual(["start"]);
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
