import { describe, expect, it } from "vitest";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { calculateAmmoniaAdditionalAnalyte } from "@/src/calculations/additionalAnalytes";
import { createScientificAssessor } from "@/src/features/experiments/scientificValidity";
import { aggregateFeByCompleteCondition, buildScientificStatus } from "@/src/features/insights/bestCondition";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import { buildRecordsViewModel } from "@/src/viewmodels/recordsViewModel";
import { experimentInput, insightFixture, oximeCurve, oximeTemplate } from "./fixtures/phase7eData";

const issueCodes = (assessment: ReturnType<ReturnType<typeof createScientificAssessor>>) => assessment.issues.map(issue => issue.code);
const inspect = createScientificAssessor;

describe("scientific result qualification", () => {
  it("checks the saved calibration-stage unit, treats exact endpoints as inclusive, and inspects every replicate", () => {
    const template = defaultTemplates.find(item => item.id === "no3-to-nh3")!;
    const curve = defaultStandardCurves.find(item => item.type === "ammonia")!;
    const make = (concentrations: number[]) => {
      const signalValues = concentrations.map(value => value * curve.slope + curve.intercept);
      const input = { ...experimentInput, reactionTemplateId: template.id, chargeC: 10000, signalValues };
      const result = calculateExperimentReplicates({ input, template, standardCurve: curve })!;
      return { ...insightFixture("ammonia", 10), reactionTemplateId: template.id, signalType: "absorbance" as const,
        chargeC: input.chargeC, signalValues, inputSnapshot: input, parameterSnapshot: { template, standardCurve: curve },
        replicateResults: result.replicateResults, resultSnapshot: result.result, resultSummary: result.resultSummary };
    };
    const endpoints = make([curve.validMin!, curve.validMax!]);
    expect(endpoints.resultSummary.concentrationMean).toBeGreaterThan(curve.validMax!);
    expect(issueCodes(inspect()(endpoints))).toEqual([]);
    const outside = make([0.5, 2.000001, 1]);
    const assessment = inspect()(outside);
    expect(assessment.issues).toEqual([{ code: "range", detail: expect.stringContaining("第 2 点") }]);
    expect(assessment.metrics).toMatchObject({ fe: null, yield: null, jp: null, j: expect.any(Number) });
  });

  it("uses each real channel once, keeps yield for total FE anomalies, and checks strict 100% at saved precision", () => {
    const record = insightFixture("two-products", 70);
    const ammoniaTemplate = defaultTemplates.find(item => item.id === "no2-to-nh3")!;
    const curve = defaultStandardCurves.find(item => item.type === "ammonia")!;
    const ammonia = calculateAmmoniaAdditionalAnalyte({
      input: { analyte: "ammonia", enabled: true, signalValues: [curve.slope + curve.intercept], dilutionFactor: 1 },
      experimentInput: record.inputSnapshot, experimentTemplate: oximeTemplate, ammoniaTemplate, curve,
    });
    ammonia.resultSummary!.faradaicEfficiencyMean = 30;
    record.additionalAnalytes = [ammonia, structuredClone(ammonia)];
    expect(issueCodes(inspect()(record))).toEqual([]);
    const over = structuredClone(record);
    over.additionalAnalytes![0].resultSummary!.faradaicEfficiencyMean = 31;
    expect(issueCodes(inspect()(over))).toEqual(["total-fe"]);
    expect(inspect()(over).metrics).toMatchObject({ fe: null, jp: null, yield: record.resultSummary!.yieldRateMean, j: expect.any(Number) });
    const exact = insightFixture("exact", 100), narrowlyAbove = insightFixture("above", 100.00000000000001);
    expect(issueCodes(inspect()(exact))).toEqual([]);
    narrowlyAbove.additionalAnalytes = [{ ...ammonia, signalValues: [], replicateResults: [], resultSummary: undefined, result: undefined }];
    expect(issueCodes(inspect()(narrowlyAbove))).toEqual(["single-fe", "total-fe"]);
    const rangeOnlySecondary = structuredClone(record);
    rangeOnlySecondary.additionalAnalytes![0].replicateResults![0].signalValue = curve.slope * 3 + curve.intercept;
    expect(inspect()(rangeOnlySecondary).metrics.fe).toBe(70);
    expect(issueCodes(inspect()(rangeOnlySecondary))).toEqual(["range"]);
  });

  it("keeps an unknown historical check explicit and excludes missing units, invalid values and negative quantities", () => {
    const record = insightFixture("legacy", 0);
    record.parameterSnapshot.standardCurve = { ...oximeCurve, validMin: undefined, validMax: undefined };
    record.status = "needsReview";
    record.anomalyFlags = ["YIELD_HIGH", "PARALLEL_VARIATION"];
    const assessment = inspect()(record);
    expect(assessment.issues).toEqual([]);
    expect(assessment.unknownRanges).toEqual(["环己酮肟"]);
    expect(assessment.metrics.fe).toBe(0);
    const invalid = { ...record, resultSummary: { ...record.resultSummary!, concentrationUnit: "" } };
    expect(inspect()(invalid).metrics).toMatchObject({ fe: null, yield: null, jp: null });
    const invalidCharge = { ...record, chargeC: -1 };
    expect(inspect()(invalidCharge).metrics).toMatchObject({ fe: null, j: null, jp: null });
    expect(buildRecordDetailViewModel(record).hero.needsReview).toBe(false);
  });

  it.each([[5, 7, false], [30, 40, false], [30, 41, true]])("uses independent FE %s/%s at a 10 pp threshold", (a, b, flagged) => {
    const records = [insightFixture("one", a), insightFixture("two", b)];
    const frozen = JSON.stringify(records);
    expect(Boolean(buildScientificStatus(records, defaultTemplates).get("one")?.length)).toBe(flagged);
    expect(aggregateFeByCompleteCondition(records)[0].recordIds).toEqual(["one", "two"]);
    expect(JSON.stringify(records)).toBe(frozen);
  });

  it("updates group status on full-store filters, edited conditions, trash, restore and per-template changes", () => {
    const first = insightFixture("today", 30), older = insightFixture("older", 41);
    older.createdAt = "2026-09-01T12:00:00Z";
    const records = [first, older];
    const list = () => buildRecordsViewModel({ records, templates: defaultTemplates, now: new Date(first.createdAt),
      filters: { query: "", materialName: "", reactionTemplateId: "all", quickFilter: "needsReview", timeFilter: "today",
        customStart: "", customEnd: "", sort: "createdDesc", showTrash: false } }).items.map(item => item.id);
    expect(list()).toEqual(["today"]);
    older.deletedAt = "2026-09-30T00:00:00Z";
    expect(list()).toEqual([]);
    older.deletedAt = null;
    expect(list()).toEqual(["today"]);
    expect(buildScientificStatus(records, [{ ...oximeTemplate, parallelFeAllowedDeviation: 11.5 }]).get(first.id)).toEqual([]);
    older.parallelGroupId = first.parallelGroupId = "manual";
    older.experimentalConditions = { electrolyte: "NaOH" };
    expect(list()).toEqual([]);
    delete older.experimentalConditions;
    older.inputSnapshot.experimentalConditions = undefined;
    expect(list()).toEqual([]);
  });

  it("uses distinct live template thresholds and includes the third independent experiment in the extrema", () => {
    const a = [30, 36, 41].map((fe, index) => insightFixture(`a-${index}`, fe));
    const templateB = defaultTemplates.find(template => template.id === "no3-to-oxime")!;
    const b = a.map((record, index) => ({ ...record, id: `b-${index}`, reactionTemplateId: templateB.id,
      parameterSnapshot: { ...record.parameterSnapshot, template: templateB } }));
    const statuses = buildScientificStatus([...a, ...b], [
      { ...oximeTemplate, parallelFeAllowedDeviation: 10.5 }, { ...templateB, parallelFeAllowedDeviation: 11.5 },
    ]);
    expect(a.every(record => statuses.get(record.id)?.[0]?.detail.includes("11 pp（阈值 10.5 pp，n=3）"))).toBe(true);
    expect(b.every(record => !statuses.get(record.id)?.length)).toBe(true);
  });

  it("uses the saved Q, t, area and FE units and omits j and jp with invalid time or area", () => {
    const record = insightFixture("current", 50);
    record.chargeC = 320;
    const result = inspect()(record);
    expect(result.metrics.j).toBeCloseTo(88.8888889);
    expect(result.metrics.jp).toBeCloseTo(44.4444444);
    expect(inspect()({ ...record, durationSeconds: 0 }).metrics).toMatchObject({ fe: 50, j: null, jp: null });
    expect(inspect()({ ...record, parameterSnapshot: { ...record.parameterSnapshot, electrodeAreaCm2: NaN } }).metrics)
      .toMatchObject({ fe: 50, j: null, jp: null });
  });

  it("locks all metrics to best FE IDs and calculates jp per record before mean; max yield is independent", () => {
    const first = insightFixture("first", 70), second = insightFixture("second", 50);
    first.chargeC = 360; second.chargeC = 720;
    first.resultSummary!.yieldRateMean = 40; second.resultSummary!.yieldRateMean = NaN;
    const other = insightFixture("higher-yield", 55, "Other");
    other.resultSummary!.yieldRateMean = 90;
    const range = insightFixture("bad-fe", 109, "Other");
    range.resultSummary!.yieldRateMean = 110;
    const model = buildInsightsViewModel({ records: [first, second, other, range], templates: defaultTemplates,
      filters: { reactionTemplateId: oximeTemplate.id, catalystName: "A", timeRange: "all", customStart: "", customEnd: "" } });
    const group = model.potentialExperiments[0];
    expect(group.best).toMatchObject({ mean: 60, count: 2, recordIds: ["first", "second"] });
    expect(group.metrics.yield).toMatchObject({ mean: 40, sd: null, count: 1, rawRecords: [{ id: "first" }] });
    expect(group.metrics.j).toMatchObject({ mean: 150, count: 2 });
    expect(group.metrics.jp).toMatchObject({ mean: 85, count: 2 });
    expect(group.metrics.jp.sd).toBeCloseTo(Math.sqrt(450));
    expect(model.summaryMetrics.find(item => item.key === "maximum-yield")?.value).toBe("110.00");
    first.parameterSnapshot.voltageReference = "未知";
    const incompatible = buildInsightsViewModel({ records: [first, second], templates: defaultTemplates,
      filters: { reactionTemplateId: oximeTemplate.id, catalystName: "A", timeRange: "all", customStart: "", customEnd: "" } });
    expect(incompatible.potentialExperiments).toEqual([]);
    expect(incompatible.unplottedRecords.map(record => record.id)).toEqual(["first", "second"]);
  });
});
