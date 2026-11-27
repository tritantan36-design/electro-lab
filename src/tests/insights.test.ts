import { describe, expect, it } from "vitest";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { calculateExperiment } from "@/src/calculations";
import {
  aggregateAmmoniaFeByPotential,
  aggregateExperimentCountByDate,
  aggregateYieldByPotential,
  assessInsightComparability,
  buildCatalystOptions,
  buildDateRange,
  buildMaterialInsight,
  checkRecordComparability,
  defaultCatalystName,
  filterInsightRecords,
} from "@/src/features/insights/material";
import { calculateParallelGroups } from "@/src/features/insights/parallel";
import { buildExperimentParallelGroup, canBeExperimentParallel } from "@/src/features/experiments/parallelGroups";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;

function makeRecord(id: string, patch: Partial<ExperimentInput> & { createdAt: string; templateId?: string }): ExperimentRecord {
  const original = defaultTemplates.find((item) => item.id === (patch.templateId ?? template.id))!;
  const targetTemplate = { ...original, dilutionFactor: original.dilutionFactor / (original.product === "ammonia" ? 10 : 1) };
  const targetCurve = { ...defaultStandardCurves.find((item) => item.id === targetTemplate.standardCurveId)!, validMax: 12 };
  const input: ExperimentInput = {
    reactionTemplateId: targetTemplate.id,
    catalystName: "Bi-CeOx",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC: 320,
    signalValue: 0.426,
    ...patch,
  };
  const result = calculateExperiment({ input, template: targetTemplate, standardCurve: targetCurve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null || input.signalValue === null) {
    throw new Error("invalid fixture");
  }
  return {
    id,
    reactionTemplateId: targetTemplate.id,
    reactionTemplateName: targetTemplate.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValues: input.signalValues?.filter((value): value is number => typeof value === "number" && Number.isFinite(value)),
    signalValue: input.signalValue,
    signalType: targetTemplate.signalType,
    createdAt: patch.createdAt,
    updatedAt: patch.createdAt,
    status: result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: result.anomalyFlags,
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template: targetTemplate, standardCurve: targetCurve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

describe("parallel experiment insights", () => {
  it("Phase 7G Set intersection deep-equals legacy some membership and keeps duplicate order", () => {
    const records = [
      makeRecord("same", { createdAt: "2026-07-30T08:00:00Z" }),
      makeRecord("same", { createdAt: "2026-07-30T09:00:00Z", signalValue: 0.45 }),
      makeRecord("other", { createdAt: "2026-07-30T10:00:00Z", signalValue: 0.5 }),
    ];
    const actual = buildMaterialInsight({ records, templates: defaultTemplates, catalystName: "all", reactionTemplateId: template.id, range: { start: new Date("2026-01-01"), end: new Date("2026-12-31") } });
    const expectedPoints = actual.assessment.ammoniaFeRecords.filter((record) => actual.assessment.yieldRecords.some((item) => item.id === record.id)).map((record) => {
      const normalized = normalizeLegacyRecord(record);
      const target = defaultTemplates.find((item) => item.id === record.reactionTemplateId);
      return { id: record.id, catalystName: record.catalystName, reactionTemplateId: record.reactionTemplateId, reactionLabel: target?.shortName ?? record.reactionTemplateName, potential: record.potentialV, fe: normalized.resultSummary?.faradaicEfficiencyMean ?? Number.NaN, yieldRate: normalized.resultSummary?.yieldRateMean ?? Number.NaN, createdAt: record.createdAt };
    }).filter((point) => Number.isFinite(point.potential) && Number.isFinite(point.fe) && Number.isFinite(point.yieldRate));
    expect(actual).toEqual({ ...actual, scatterPoints: expectedPoints });
    expect(actual.scatterPoints.map((point) => point.id)).toEqual(["same", "same", "other"]);
  });
  it("groups likely parallel experiments and calculates statistics", () => {
    const groups = calculateParallelGroups([
      makeRecord("a", { signalValue: 0.4, createdAt: "2026-07-30T08:00:00.000Z" }),
      makeRecord("b", { signalValue: 0.42, createdAt: "2026-07-30T09:00:00.000Z" }),
      makeRecord("c", { potentialV: -1.3, createdAt: "2026-07-30T10:00:00.000Z" }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].count).toBe(2);
    expect(groups[0].recordIds).toEqual(["a", "b"]);
    expect(groups[0].avgFe).toBeGreaterThan(0);
    expect(groups[0].stdFe).toBeGreaterThan(0);
  });

  it("keeps detection replicates separate from manually grouped experiment replicates", () => {
    const records = buildExperimentParallelGroup({
      records: [
        makeRecord("a", { signalValues: [0.4, 0.41], signalValue: 0.4, createdAt: "2026-07-30T08:00:00.000Z" }),
        makeRecord("b", { signalValue: 0.42, createdAt: "2026-07-31T09:00:00.000Z" }),
      ],
      label: "Bi-CeOx batch 1",
      now: "2026-07-31T10:00:00.000Z",
    });

    const groups = calculateParallelGroups(records);

    expect(canBeExperimentParallel(records[0], records[1])).toBe(true);
    expect(records[0].signalValues).toEqual([0.4, 0.41]);
    expect(groups).toHaveLength(1);
    expect(groups[0].source).toBe("manual");
    expect(groups[0].recordIds).toEqual(["a", "b"]);
  });
});

describe("material-first insights", () => {
  it("deduplicates catalysts and defaults to the most recently used material", () => {
    const records = [
      makeRecord("old", { catalystName: "Bi-CeOx", createdAt: "2026-05-01T08:00:00.000Z" }),
      makeRecord("new", { catalystName: "Cu/N-C", createdAt: "2026-07-30T08:00:00.000Z" }),
      makeRecord("again", { catalystName: "Bi-CeOx", createdAt: "2026-07-20T08:00:00.000Z" }),
    ];

    const options = buildCatalystOptions(records);

    expect(options.map((option) => option.name)).toEqual(["Cu/N-C", "Bi-CeOx"]);
    expect(options.find((option) => option.name === "Bi-CeOx")?.count).toBe(2);
    expect(defaultCatalystName(records, null)).toBe("Cu/N-C");
  });

  it("summarizes months using only the selected material and reaction", () => {
    const records = [
      makeRecord("a", { catalystName: "Bi-CeOx", signalValue: 0.42, createdAt: "2026-06-15T08:00:00.000Z" }),
      makeRecord("b", { catalystName: "Bi-CeOx", signalValue: 0.46, createdAt: "2026-07-15T08:00:00.000Z" }),
      makeRecord("c", { catalystName: "Cu/N-C", signalValue: 1, createdAt: "2026-07-16T08:00:00.000Z" }),
      makeRecord("d", { catalystName: "Bi-CeOx", signalValue: 1, templateId: "no2-to-nh3", createdAt: "2026-07-17T08:00:00.000Z" }),
    ];
    const insight = buildMaterialInsight({
      records,
      templates: defaultTemplates,
      catalystName: "Bi-CeOx",
      reactionTemplateId: "no3-to-nh3",
      range: buildDateRange("last3", new Date("2026-07-31T12:00:00.000Z")),
    });

    expect(insight.summary.totalCount).toBe(2);
    expect(insight.monthly.find((item) => item.month === "2026-05")?.count).toBe(0);
    expect(insight.monthly.find((item) => item.month === "2026-05")?.avgFe).toBeNull();
    expect(insight.monthly.find((item) => item.month === "2026-07")?.records.map((record) => record.id)).toEqual(["b"]);
  });

  it("does not mix FE and yield across different reactions when all reactions are selected", () => {
    const records = [
      makeRecord("a", { catalystName: "Bi-CeOx", createdAt: "2026-07-15T08:00:00.000Z" }),
      makeRecord("b", { catalystName: "Bi-CeOx", templateId: "no2-to-nh3", createdAt: "2026-07-16T08:00:00.000Z" }),
    ];
    const insight = buildMaterialInsight({
      records,
      templates: defaultTemplates,
      catalystName: "Bi-CeOx",
      reactionTemplateId: "all",
      range: buildDateRange("last3", new Date("2026-07-31T12:00:00.000Z")),
    });

    expect(insight.summary.totalCount).toBe(2);
    expect(insight.summary.avgFe).toBeNull();
    expect(insight.summary.avgYield).toBeNull();
    expect(insight.monthly.find((item) => item.month === "2026-07")?.byReaction).toHaveLength(2);
  });

  it("marks same-reaction records as not comparable when key experiment conditions differ", () => {
    const first = makeRecord("a", { catalystName: "Bi-CeOx", createdAt: "2026-07-15T08:00:00.000Z" });
    const second = makeRecord("b", { catalystName: "Bi-CeOx", createdAt: "2026-07-16T08:00:00.000Z" });
    second.parameterSnapshot = {
      ...second.parameterSnapshot,
      voltageReference: "V vs RHE",
    };

    const comparability = checkRecordComparability([first, second]);
    const insight = buildMaterialInsight({
      records: [first, second],
      templates: defaultTemplates,
      catalystName: "Bi-CeOx",
      reactionTemplateId: "no3-to-nh3",
      range: buildDateRange("last3", new Date("2026-07-31T12:00:00.000Z")),
    });

    expect(comparability.comparable).toBe(false);
    expect(comparability.reasons).toContain("电位参比不一致");
    expect(insight.summary.avgFe).toBeNull();
  });

  it("returns empty-state friendly results for materials without data", () => {
    const insight = buildMaterialInsight({
      records: [makeRecord("a", { catalystName: "Bi-CeOx", createdAt: "2026-07-15T08:00:00.000Z" })],
      templates: defaultTemplates,
      catalystName: "Ag10Pd3",
      reactionTemplateId: "no3-to-nh3",
      range: buildDateRange("last3", new Date("2026-07-31T12:00:00.000Z")),
    });

    expect(insight.records).toHaveLength(0);
    expect(insight.summary.avgFe).toBeNull();
    expect(insight.monthly.every((item) => item.count === 0 && item.avgFe === null)).toBe(true);
  });

  it("uses one filtered record set for count, FE, and yield aggregations", () => {
    const records = [
      makeRecord("a", { catalystName: "Bi-CeOx", potentialV: -1.2, signalValue: 0.42, createdAt: "2026-07-15T08:00:00.000Z" }),
      makeRecord("b", { catalystName: "Bi-CeOx", potentialV: -1.2, signalValue: 0.46, createdAt: "2026-07-16T08:00:00.000Z" }),
      makeRecord("other-material", { catalystName: "Cu/N-C", potentialV: -1.2, signalValue: 1, createdAt: "2026-07-17T08:00:00.000Z" }),
      makeRecord("other-reaction", { catalystName: "Bi-CeOx", templateId: "no2-to-nh3", potentialV: -1.2, signalValue: 1, createdAt: "2026-07-18T08:00:00.000Z" }),
    ];
    const range = buildDateRange("last3", new Date("2026-07-31T12:00:00.000Z"));
    const filtered = filterInsightRecords({
      records,
      catalystName: "Bi-CeOx",
      reactionTemplateId: "no3-to-nh3",
      range,
    });
    const insight = buildMaterialInsight({
      records,
      templates: defaultTemplates,
      catalystName: "Bi-CeOx",
      reactionTemplateId: "no3-to-nh3",
      range,
    });

    expect(filtered.map((record) => record.id)).toEqual(["a", "b"]);
    expect(insight.records.map((record) => record.id)).toEqual(["a", "b"]);
    expect(insight.dailyCounts).toEqual(aggregateExperimentCountByDate(filtered));
    expect(insight.feByPotential).toEqual(aggregateAmmoniaFeByPotential(filtered));
    expect(insight.yieldByPotential).toEqual(aggregateYieldByPotential(filtered));
    expect(insight.feByPotential[0]).toMatchObject({ potential: -1.2, count: 2, recordIds: ["a", "b"] });
    expect(insight.yieldByPotential[0]).toMatchObject({ potential: -1.2, count: 2, recordIds: ["a", "b"] });
  });

  it("does not treat missing FE or yield values as zero", () => {
    const complete = makeRecord("complete", { catalystName: "Bi-CeOx", potentialV: -1.2, createdAt: "2026-07-15T08:00:00.000Z" });
    const missing = {
      ...makeRecord("missing", { catalystName: "Bi-CeOx", potentialV: -1.2, createdAt: "2026-07-16T08:00:00.000Z" }),
      resultSnapshot: null,
      resultSummary: undefined,
      replicateResults: undefined,
    };
    const feByPotential = aggregateAmmoniaFeByPotential([complete, missing]);
    const yieldByPotential = aggregateYieldByPotential([complete, missing]);

    expect(feByPotential).toHaveLength(1);
    expect(feByPotential[0].count).toBe(1);
    expect(feByPotential[0].recordIds).toEqual(["complete"]);
    expect(yieldByPotential).toHaveLength(1);
    expect(yieldByPotential[0].count).toBe(1);
    expect(yieldByPotential[0].recordIds).toEqual(["complete"]);
    expect(feByPotential[0].mean).not.toBe(0);
    expect(yieldByPotential[0].mean).not.toBe(0);
  });

  it("aggregates potential charts with sample SD and filters invalid coordinates", () => {
    const first = makeRecord("a", { catalystName: "Bi-CeOx", potentialV: -1.2, signalValue: 0.42, createdAt: "2026-07-15T08:00:00.000Z" });
    const second = makeRecord("b", { catalystName: "Bi-CeOx", potentialV: -1.2, signalValue: 0.46, createdAt: "2026-07-16T08:00:00.000Z" });
    const invalidPotential = makeRecord("invalid", { catalystName: "Bi-CeOx", potentialV: Number.NaN, signalValue: 0.5, createdAt: "2026-07-17T08:00:00.000Z" });

    const feByPotential = aggregateAmmoniaFeByPotential([first, second, invalidPotential]);
    const expectedMean = (first.resultSnapshot!.faradaicEfficiencyPercent + second.resultSnapshot!.faradaicEfficiencyPercent) / 2;
    const expectedSd = Math.sqrt(
      ((first.resultSnapshot!.faradaicEfficiencyPercent - expectedMean) ** 2 +
        (second.resultSnapshot!.faradaicEfficiencyPercent - expectedMean) ** 2) /
        1,
    );

    expect(feByPotential).toHaveLength(1);
    expect(feByPotential[0].mean).toBeCloseTo(expectedMean, 8);
    expect(feByPotential[0].sd).toBeCloseTo(expectedSd, 8);
    expect(feByPotential[0].count).toBe(2);
    expect(feByPotential.every((point) => Number.isFinite(point.potential) && Number.isFinite(point.mean))).toBe(true);
  });

  it("uses record-level means, null SD for n=1, and normalized potential keys", () => {
    const single = makeRecord("single", { potentialV: -1.45, signalValue: 0.4, createdAt: "2026-07-14T08:00:00.000Z" });
    const first = makeRecord("first", { potentialV: -1.4, signalValues: [0.2, 0.9], signalValue: 0.2, createdAt: "2026-07-15T08:00:00.000Z" });
    const second = makeRecord("second", { potentialV: Number("-1.40"), signalValue: 0.46, createdAt: "2026-07-16T08:00:00.000Z" });
    const third = makeRecord("third", { potentialV: -1.4, signalValue: 0.5, createdAt: "2026-07-17T08:00:00.000Z" });
    const points = aggregateAmmoniaFeByPotential([single, first, second, third]);
    const merged = points.find((point) => point.potential === -1.4)!;

    expect(points.find((point) => point.potential === -1.45)).toMatchObject({ count: 1, sd: null });
    expect(merged.count).toBe(3);
    expect(merged.recordIds).toEqual(["first", "second", "third"]);
    expect(merged.mean).toBeCloseTo(
      (first.resultSnapshot!.faradaicEfficiencyPercent + second.resultSnapshot!.faradaicEfficiencyPercent + third.resultSnapshot!.faradaicEfficiencyPercent) / 3,
      8,
    );
    expect(merged.sd).not.toBeNull();
  });

  it("keeps experiment counts while excluding missing performance metrics with reasons", () => {
    const complete = makeRecord("complete", { createdAt: "2026-07-15T08:00:00.000Z" });
    const missing = {
      ...makeRecord("missing", { createdAt: "2026-07-16T08:00:00.000Z" }),
      resultSnapshot: null,
      resultSummary: undefined,
      replicateResults: undefined,
    };
    const assessment = assessInsightComparability([complete, missing]);

    expect(assessment.experimentCountRecords.map((record) => record.id)).toEqual(["complete", "missing"]);
    expect(assessment.ammoniaFeRecords.map((record) => record.id)).toEqual(["complete"]);
    expect(assessment.yieldRecords.map((record) => record.id)).toEqual(["complete"]);
    expect(assessment.excludedRecords.find((item) => item.record.id === "missing")?.reasons).toEqual(
      expect.arrayContaining(["缺少有效主产物 FE", "缺少有效产率"]),
    );
  });

  it("marks incompatible conditions on every affected record without mixing chart data", () => {
    const first = makeRecord("first", { createdAt: "2026-07-15T08:00:00.000Z" });
    const second = makeRecord("second", { createdAt: "2026-07-16T08:00:00.000Z" });
    second.parameterSnapshot = { ...second.parameterSnapshot, voltageReference: "V vs RHE" };
    const assessment = assessInsightComparability([first, second]);

    expect(assessment.warnings).toContain("电位参比不一致");
    expect(assessment.excludedRecords).toHaveLength(2);
    expect(assessment.excludedRecords.every((item) => item.reasons.includes("电位参比不一致"))).toBe(true);
  });
});
