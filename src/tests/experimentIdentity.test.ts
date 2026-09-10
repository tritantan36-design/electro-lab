import { describe, expect, it } from "vitest";
import {
  localExperimentDateKey,
  nextExperimentId,
  recommendedExperimentFilename,
  sanitizeFilenamePart,
} from "@/src/features/experiments/experimentIdentity";
import { defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentRecord } from "@/src/types/domain";

const oximeTemplate = defaultTemplates.find((template) => template.id === "no3-to-oxime")!;

function record(patch: Partial<ExperimentRecord> = {}): ExperimentRecord {
  return {
    id: "record-1",
    experimentId: "20260823-03",
    catalystName: "BiCe",
    potentialV: -0.8,
    parameterSnapshot: { template: oximeTemplate },
    ...patch,
  } as ExperimentRecord;
}

describe("Phase 5A experiment identity", () => {
  it("starts at 01, increments the same local day and never fills a gap", () => {
    const date = new Date(2026, 7, 23, 23, 30);
    expect(localExperimentDateKey(date)).toBe("20260823");
    expect(nextExperimentId([], date)).toBe("20260823-01");
    expect(nextExperimentId([{ experimentId: "20260823-01" }, { experimentId: "20260823-02" }], date)).toBe("20260823-03");
    expect(nextExperimentId([{ experimentId: "20260823-01" }, { experimentId: "20260823-02" }, { experimentId: "20260823-04" }], date)).toBe("20260823-05");
  });

  it("restarts the sequence on the next local day and ignores legacy records", () => {
    const nextDay = new Date(2026, 7, 24, 0, 5);
    expect(nextExperimentId([{ experimentId: "20260823-09" }, {}], nextDay)).toBe("20260824-01");
  });

  it("builds the compact Oxime filename and sanitizes Windows/Android-invalid characters", () => {
    expect(recommendedExperimentFilename(record())).toBe("BiCe_-0.8V_Oxime_20260823-03");
    expect(recommendedExperimentFilename(record({ catalystName: "Bi/Ce 1:1" }))).toBe("Bi-Ce_1-1_-0.8V_Oxime_20260823-03");
    expect(sanitizeFilenamePart('  A\\B/C:*?"<>|  ')).toBe("A-B-C");
  });

  it("updates the derived filename after an edit while retaining the stable experiment ID", () => {
    const before = record();
    const after = { ...before, catalystName: "BiCe2", potentialV: -1 };
    expect(after.experimentId).toBe(before.experimentId);
    expect(recommendedExperimentFilename(after)).toBe("BiCe2_-1V_Oxime_20260823-03");
  });

  it("does not fabricate a filename for a legacy record without an experiment ID", () => {
    expect(recommendedExperimentFilename(record({ experimentId: undefined }))).toBeNull();
  });
});
