import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
export const oximeTemplate = defaultTemplates.find((item) => item.id === "no2-to-oxime")!;
export const oximeCurve = defaultStandardCurves.find((item) => item.id === oximeTemplate.standardCurveId)!;
export const experimentInput: ExperimentInput = { reactionTemplateId: oximeTemplate.id, catalystName: "A", potentialV: -1.2, durationSeconds: 3600, chargeC: 100, signalValues: [0.2], testMode: "constant_time" };
export function insightFixture(id: string, fe: number, electrolyte = "KOH", material = "A"): ExperimentRecord {
  const signal = oximeCurve.slope + oximeCurve.intercept;
  const input = { ...experimentInput, catalystName: material, signalValues: [signal], experimentalConditions: { electrolyte } };
  const calc = calculateExperimentReplicates({ input, template: oximeTemplate, standardCurve: oximeCurve })!;
  return { id, reactionTemplateId: oximeTemplate.id, reactionTemplateName: oximeTemplate.name, catalystName: material,
    potentialV: -1.2, durationSeconds: 3600, chargeC: 100, testMode: "constant_time", signalValues: [signal], signalType: oximeTemplate.signalType,
    createdAt: "2026-09-30T00:00:00.000Z", updatedAt: "2026-09-30T00:00:00.000Z", status: "normal", anomalyFlags: [],
    inputSnapshot: input, parameterSnapshot: { template: oximeTemplate, standardCurve: oximeCurve },
    resultSnapshot: { ...calc.result, faradaicEfficiencyPercent: fe }, resultSummary: { ...calc.resultSummary, faradaicEfficiencyMean: fe },
    experimentalConditions: { electrolyte }, revisionCount: 0 };
}
export function insightFixtures() { return [insightFixture("a", 20), insightFixture("b", 80), insightFixture("c", 60, "NaOH"), insightFixture("d", 70, "NaOH"), insightFixture("e", 55, "NaOH", "B")]; }
