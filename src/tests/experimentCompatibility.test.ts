import { describe, expect, it } from "vitest";
import { normalizeExperimentRecord } from "@/src/compatibility/experimentRecord";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates[0];
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
const legacy: ExperimentRecord = { id: "legacy", reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: "Cu", potentialV: -1, durationSeconds: 60, chargeC: 1, signalValue: 0.2, signalType: template.signalType, createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z", status: "normal", anomalyFlags: [], deletedAt: null, inputSnapshot: { reactionTemplateId: template.id, catalystName: "Cu", potentialV: -1, durationSeconds: 60, chargeC: 1, signalValue: 0.2 }, parameterSnapshot: { template, standardCurve: curve }, revisionCount: 0 };

describe("experiment record compatibility", () => {
  it("normalizes legacy signals deterministically without changing saved results", () => {
    const first = normalizeExperimentRecord(legacy);
    const second = normalizeExperimentRecord(legacy);
    expect(first.signalValues).toEqual([0.2]);
    expect(first.signalStatistics).toEqual(second.signalStatistics);
    expect(first.resultSnapshot).toBeUndefined();
  });
});
