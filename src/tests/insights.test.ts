import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { calculateParallelGroups } from "@/src/features/insights/parallel";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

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

describe("parallel experiment insights", () => {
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
});
