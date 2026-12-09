import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { defaultTemplates, defaultStandardCurves } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord, PulseConfig } from "@/src/types/domain";

export const mcName = "MC 1-3 BiCe-CNT";
export const mcElectrolyteA = "0.5 M NaOH + 0.1 M NaNO₂ + 60 μL CYC";
export const mcElectrolyteB = "1 M KOH + 0.1 M KNO₂ + 60 μL CYC";
export const pulseA: PulseConfig = { reductionPotentialV: -1.5, reductionDurationS: 300, recoveryPotentialV: 0, recoveryDurationS: 40 };
export const pulseB: PulseConfig = { ...pulseA, recoveryDurationS: 20 };
/** Synthetic isolated fixtures only. Never imported by the production app. */
export function mcRecord(id: string, fe: number, config?: PulseConfig, material = mcName): ExperimentRecord {
  const template = defaultTemplates.find(item => item.id === "no2-to-oxime")!;
  const curve = defaultStandardCurves.find(item => item.id === template.standardCurveId)!;
  const input: ExperimentInput = { reactionTemplateId: template.id, catalystName: material, potentialV: config?.reductionPotentialV ?? -1.5, durationSeconds: 3600, chargeC: 120,
    testMode: "constant_time", signalValues: [0.08748], experimentalConditions: { electrolyte: mcElectrolyteA }, ...(config ? { pulseConfig: structuredClone(config) } : {}) };
  const calculation = calculateExperimentReplicates({ input, template, standardCurve: curve })!;
  return { id, reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: material, potentialV: input.potentialV!,
    durationSeconds: 3600, chargeC: 120, testMode: "constant_time", signalValues: calculation.signalValues, signalType: template.signalType,
    createdAt: "2026-12-08T08:00:00.000Z", updatedAt: "2026-12-08T08:00:00.000Z", status: "normal", anomalyFlags: [], revisionCount: 0,
    inputSnapshot: input, parameterSnapshot: { template, standardCurve: curve }, experimentalConditions: structuredClone(input.experimentalConditions),
    ...(config ? { pulseConfig: structuredClone(config) } : {}),
    resultSummary: { ...calculation.resultSummary, faradaicEfficiencyMean: fe }, resultSnapshot: { ...calculation.result, faradaicEfficiencyPercent: fe } };
}
export function mcExampleRecords(): ExperimentRecord[] {
  return [mcRecord("A1", 36, pulseA), mcRecord("A2", 38, pulseA), mcRecord("B1", 60, pulseB), mcRecord("B2", 62, pulseB),
    mcRecord("C1", 40, { ...pulseA, recoveryPotentialV: 0.2 }), mcRecord("D1", 44, { ...pulseA, reductionDurationS: 100 })];
}
