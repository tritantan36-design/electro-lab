import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { buildUpdatedRecord, validateCompleteInput } from "@/src/features/experiments/records";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function makeRecord(input: ExperimentInput): ExperimentRecord {
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null || input.signalValue === null) {
    throw new Error("invalid fixture");
  }
  return {
    id: "exp-1",
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValue: input.signalValue,
    signalType: template.signalType,
    createdAt: "2026-07-30T12:00:00.000Z",
    updatedAt: "2026-07-30T12:00:00.000Z",
    status: result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: result.anomalyFlags,
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

describe("experiment record editing", () => {
  it("validates required input fields without using fallback defaults", () => {
    expect(
      validateCompleteInput({
        reactionTemplateId: template.id,
        catalystName: "Bi-CeOx",
        potentialV: -1.2,
        durationSeconds: 5400,
        chargeC: null,
        signalValue: 0.426,
      }),
    ).toBe("请输入总电荷量");
  });

  it("recalculates edited records and creates a revision snapshot", () => {
    const previousInput: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "  Bi-CeOx  ",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const previous = makeRecord(previousInput);
    const nextInput = { ...previousInput, catalystName: " Bi-CeOx-2 ", chargeC: 360 };
    const { updated, revision } = buildUpdatedRecord({
      previous,
      nextInput,
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-1",
    });

    expect(updated.catalystName).toBe("Bi-CeOx-2");
    expect(updated.revisionCount).toBe(1);
    expect(updated.updatedAt).toBe("2026-07-30T13:00:00.000Z");
    expect(updated.resultSnapshot.faradaicEfficiencyPercent).toBeLessThan(
      previous.resultSnapshot.faradaicEfficiencyPercent,
    );
    expect(revision.previousData).toBe(previous);
    expect(revision.newData).toBe(updated);
  });
});
