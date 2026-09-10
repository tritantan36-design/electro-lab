import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { buildElectrolyteComparisonInsight } from "@/src/features/insights/electrolyteComparison";
import { DEFAULT_OXIME_ELECTROLYTE_TEMPLATES } from "@/src/features/experiments/electrolytes";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";

const oximeTemplate = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
const ammoniaTemplate = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const electrolyteA = "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC";
const electrolyteAAscii = "0.5 M NaOH+0.5 M NaNO2+60 uL CYC";
const electrolyteB = "1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC";
const electrolyteC = "0.5 M PBS + 0.1 M KNO₂ + 60 μL CYC";

function makeRecord({
  id,
  template = oximeTemplate,
  catalystName = "BiCe-CNT",
  potentialV,
  electrolyte,
  fe,
}: {
  id: string;
  template?: ReactionTemplate;
  catalystName?: string;
  potentialV: number;
  electrolyte?: string;
  fe: number;
}): ExperimentRecord {
  const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
  const signalValue = template.product === "oxime" ? 0.1 : 0.3;
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    catalystName,
    potentialV,
    durationSeconds: 3600,
    chargeC: 120,
    signalValues: [signalValue],
    signalValue,
    experimentalConditions: template.product === "oxime" ? { electrolyte } : {},
  };
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result) throw new Error("invalid fixture");
  const record: ExperimentRecord = {
    id,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName,
    potentialV,
    durationSeconds: 3600,
    chargeC: 120,
    signalValues: [signalValue],
    signalValue,
    signalType: template.signalType,
    createdAt: "2026-08-20T08:00:00.000Z",
    updatedAt: "2026-08-20T08:00:00.000Z",
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    experimentalConditions: input.experimentalConditions,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
  const summary = normalizeLegacyRecord(record).resultSummary!;
  return { ...record, resultSummary: { ...summary, faradaicEfficiencyMean: fe } };
}

function viewModel(records: ExperimentRecord[], patch: { catalystName?: string; reactionTemplateId?: string; electrolyte?: string } = {}) {
  return buildInsightsViewModel({
    records,
    templates: defaultTemplates,
    filters: {
      catalystName: patch.catalystName ?? "BiCe-CNT",
      reactionTemplateId: patch.reactionTemplateId ?? oximeTemplate.id,
      timeRange: "all",
      customStart: "",
      customEnd: "",
      electrolyte: patch.electrolyte ?? "",
    },
  });
}

describe("Phase 5G Oxime electrolyte comparison", () => {
  const comparableRecords = [
    makeRecord({ id: "a", potentialV: -1.1, electrolyte: electrolyteA, fe: 61 }),
    makeRecord({ id: "b", potentialV: -1.1, electrolyte: electrolyteB, fe: 48 }),
  ];

  it("A: shows for Oxime, one material, all electrolytes, and a comparable potential", () => {
    expect(viewModel(comparableRecords).electrolyteComparison?.groups).toHaveLength(1);
  });

  it("B: hides for an ammonia reaction", () => {
    const records = [
      makeRecord({ id: "nh3-a", template: ammoniaTemplate, potentialV: -1.1, fe: 61 }),
      makeRecord({ id: "nh3-b", template: ammoniaTemplate, potentialV: -1.1, fe: 48 }),
    ];
    expect(viewModel(records, { reactionTemplateId: ammoniaTemplate.id }).electrolyteComparison).toBeNull();
  });

  it("C: hides when all materials are selected", () => {
    expect(viewModel(comparableRecords, { catalystName: "" }).electrolyteComparison).toBeNull();
  });

  it("D: hides when a specific electrolyte is selected", () => {
    expect(viewModel(comparableRecords, { electrolyte: electrolyteA }).electrolyteComparison).toBeNull();
  });

  it("E: hides when no potential has two comparable electrolytes", () => {
    const records = [
      makeRecord({ id: "different-potential-a", potentialV: -1, electrolyte: electrolyteA, fe: 61 }),
      makeRecord({ id: "different-potential-b", potentialV: -1.1, electrolyte: electrolyteB, fe: 48 }),
    ];
    expect(viewModel(records).electrolyteComparison).toBeNull();
  });

  it("groups potentials and defaults to the stable first potential with the most electrolytes", () => {
    const records = [
      makeRecord({ id: "p1-a", potentialV: -1, electrolyte: electrolyteA, fe: 40 }),
      makeRecord({ id: "p1-b", potentialV: -1, electrolyte: electrolyteB, fe: 60 }),
      makeRecord({ id: "p1-c", potentialV: -1, electrolyte: electrolyteC, fe: 50 }),
      makeRecord({ id: "p2-a", potentialV: -1.1, electrolyte: electrolyteA, fe: 30 }),
      makeRecord({ id: "p2-b", potentialV: -1.1, electrolyte: electrolyteB, fe: 35 }),
    ];
    const insight = buildElectrolyteComparisonInsight(records)!;

    expect(insight.groups.map((group) => group.potential)).toEqual([-1.1, -1]);
    expect(insight.groups.map((group) => group.rows.length)).toEqual([2, 3]);
    expect(insight.defaultPotential).toBe(-1);
    expect(insight.groups[1].rows.map((row) => row.electrolyteLabel)).toEqual([electrolyteB, electrolyteC, electrolyteA]);
  });

  it("reuses the same-potential mean and sample SD aggregation", () => {
    const records = [61, 63, 62].map((fe, index) => makeRecord({
      id: `repeat-${index}`,
      potentialV: -1.1,
      electrolyte: electrolyteA,
      fe,
    }));
    records.push(makeRecord({ id: "comparison", potentialV: -1.1, electrolyte: electrolyteB, fe: 50 }));
    const row = buildElectrolyteComparisonInsight(records)!.groups[0].rows[0];

    expect(row).toMatchObject({ meanFe: 62, sd: 1, n: 3 });
  });

  it("normalizes equivalent electrolyte text into one canonical row", () => {
    const records = [
      makeRecord({ id: "formatted", potentialV: -1.1, electrolyte: electrolyteA, fe: 60 }),
      makeRecord({ id: "ascii", potentialV: -1.1, electrolyte: electrolyteAAscii, fe: 64 }),
      makeRecord({ id: "other", potentialV: -1.1, electrolyte: electrolyteB, fe: 50 }),
    ];
    const insight = buildElectrolyteComparisonInsight(records, DEFAULT_OXIME_ELECTROLYTE_TEMPLATES)!;
    const normalizedRow = insight.groups[0].rows.find((row) => row.electrolyteLabel === electrolyteA)!;

    expect(insight.groups[0].rows).toHaveLength(2);
    expect(normalizedRow).toMatchObject({ meanFe: 62, n: 2 });
  });
});
