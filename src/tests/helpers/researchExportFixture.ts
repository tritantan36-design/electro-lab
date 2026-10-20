import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentRecord } from "@/src/types/domain";

/** Synthetic, unequal measurements. Never derived from the Owner's historical CSV/database. */
export function researchRecord(id = "fixture", catalyst = "催化剂 A", potential = -1.2, oxime = false, peak: "1.35" | "1.95" = "1.35"): ExperimentRecord {
  const template = structuredClone(defaultTemplates.find(t => t.id === (oxime ? "no2-to-oxime" : "no3-to-nh3"))!);
  const curve = structuredClone(defaultStandardCurves.find(c => oxime ? c.type === "oxime" && c.oximeNmrPeak === peak : c.id === template.standardCurveId)!);
  const input = { reactionTemplateId: template.id, catalystName: catalyst, potentialV: potential,
    durationSeconds: 3600, chargeC: 120, signalValues: oxime ? [0.1, 0.2, 0.3] : [0.2, 0.3, 0.4],
    experimentalConditions: { electrolyte: "1 M KOH + 0.1 M KNO₃" } };
  const calculated = calculateExperimentReplicates({ input, template, standardCurve: curve })!;
  return { id, experimentId: `TEST-${id}`, reactionTemplateId: template.id, reactionTemplateName: template.name,
    catalystName: catalyst, potentialV: potential, chargeC: 120, durationSeconds: 3600, signalType: template.signalType,
    createdAt: "2026-10-20T00:00:00.000Z", updatedAt: "2026-10-20T00:00:00.000Z", status: "normal", anomalyFlags: [],
    inputSnapshot: input, experimentalConditions: input.experimentalConditions,
    parameterSnapshot: buildParameterSnapshot({ template, standardCurve: curve, calculatedAt: "2026-10-20T00:00:00.000Z" }),
    ...calculated, resultSnapshot: calculated.result, revisionCount: 0 };
}
