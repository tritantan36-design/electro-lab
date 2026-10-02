import { describe, expect, it } from "vitest";
import { createContinuationExperimentDraft, createDerivedExperimentDraft } from "@/src/application/experiments/experimentCommands";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates[0];
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function record(): ExperimentRecord {
  return {
    id: "exp-source",
    experimentId: "20260912-01",
    testMode: "constant_time",
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: "Cu-1",
    potentialV: -1.2,
    durationSeconds: 3600,
    chargeC: 120,
    signalValues: [0.42],
    signalValue: 0.42,
    signalType: template.signalType,
    createdAt: "2026-09-12T00:00:00.000Z",
    updatedAt: "2026-09-12T00:00:00.000Z",
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: {
      reactionTemplateId: template.id,
      testMode: "constant_time",
      catalystName: "Cu-1",
      potentialV: -1.2,
      durationSeconds: 3600,
      chargeC: 120,
      signalValues: [0.42],
      signalValue: 0.42,
    },
    parameterSnapshot: { template, standardCurve: curve },
    revisionCount: 0,
  };
}

describe("application experiment draft commands", () => {
  it("creates a derived draft without mutating the source record", () => {
    const source = record();
    const draft = createDerivedExperimentDraft(source);
    expect(draft.sourceExperimentId).toBe(source.id);
    expect(draft.signalValues).toEqual([0.42]);
    expect(source.inputSnapshot.sourceExperimentId).toBeUndefined();
  });

  it("creates a continuation draft with measured values cleared", () => {
    const draft = createContinuationExperimentDraft(record(), "constant_charge");
    expect(draft.catalystName).toBe("Cu-1");
    expect(draft.potentialV).toBeNull();
    expect(draft.signalValues).toEqual([null]);
    expect(draft.chargeC).toBe(120);
    expect(draft.durationSeconds).toBeNull();
  });

  it("retains NH3 condition snapshots in derived and continuation drafts without sharing mutable objects", () => {
    const source = record();
    source.experimentalConditions = { electrolyte: "氨实验的实际条件" };
    source.inputSnapshot.experimentalConditions = { ...source.experimentalConditions };
    const derived = createDerivedExperimentDraft(source);
    const continuation = createContinuationExperimentDraft(source, "constant_time");
    expect(derived.experimentalConditions).toEqual(source.experimentalConditions);
    expect(continuation.experimentalConditions).toEqual(source.experimentalConditions);
    derived.experimentalConditions!.electrolyte = "新的本次条件";
    continuation.experimentalConditions!.electrolyte = "另一条件";
    expect(source.experimentalConditions.electrolyte).toBe("氨实验的实际条件");
  });
});
