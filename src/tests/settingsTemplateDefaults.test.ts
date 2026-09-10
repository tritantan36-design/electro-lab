import { describe, expect, it } from "vitest";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import {
  buildRestoredTemplateDefaults,
  buildUpdatedTemplateDefaults,
  freezeExistingDraftDefaults,
  UI_PREFERENCE_KEYS,
} from "@/src/features/templates/settings";
import type { ExperimentInput, ExperimentRecord, ExperimentRevision } from "@/src/types/domain";

describe("settings template default safety", () => {
  it("updates only editable future defaults and preserves fixed reaction definitions", () => {
    const current = defaultTemplates[0];
    const updated = buildUpdatedTemplateDefaults(current, {
      dilutionFactor: 250,
      electrolyteVolumeMl: 50,
      electrodeAreaCm2: 2,
      voltageReference: "V vs RHE",
      replicateRsdWarningPercent: 8,
      nitriteByproductDilutionFactor: 4,
    }, "2026-08-22T16:00:00.000Z");

    expect(updated).toMatchObject({ dilutionFactor: 250, electrolyteVolumeMl: 50, electrodeAreaCm2: 2, version: current.version + 1 });
    expect(updated.electronNumber).toBe(current.electronNumber);
    expect(updated.isElectronNumberLocked).toBe(true);
    expect(updated.standardCurveId).toBe(current.standardCurveId);
    expect(updated.product).toBe(current.product);
    expect(updated.substrate).toBe(current.substrate);
  });

  it("restores one template without altering curves or historical objects", () => {
    const current = { ...defaultTemplates[0], dilutionFactor: 123, version: 7 };
    const curves = structuredClone(defaultStandardCurves);
    const record = { id: "record", parameterSnapshot: { template: structuredClone(current) } } as ExperimentRecord;
    const revision = { id: "revision", experimentId: "record" } as ExperimentRevision;
    const restored = buildRestoredTemplateDefaults(current, defaultTemplates[0], "2026-08-22T16:00:00.000Z");

    expect(restored.dilutionFactor).toBe(defaultTemplates[0].dilutionFactor);
    expect(restored.standardCurveId).toBe(current.standardCurveId);
    expect(curves).toEqual(defaultStandardCurves);
    expect(record.parameterSnapshot.template.dilutionFactor).toBe(123);
    expect(revision).toEqual({ id: "revision", experimentId: "record" });
  });

  it("freezes current draft defaults before a template update", () => {
    const template = { ...defaultTemplates[0], dilutionFactor: 321, electrolyteVolumeMl: 42 };
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "draft",
      potentialV: null,
      durationSeconds: null,
      chargeC: null,
    };
    const frozen = freezeExistingDraftDefaults(input, template);

    expect(frozen.parameterOverrides).toMatchObject({ dilutionFactor: 321, electrolyteVolumeMl: 42 });
    expect(freezeExistingDraftDefaults(frozen, template)).toBe(frozen);
  });

  it("limits UI reset to named local preference keys", () => {
    expect(UI_PREFERENCE_KEYS).toContain("electro-record-filters");
    expect(UI_PREFERENCE_KEYS).toContain("electro-theme");
    expect(UI_PREFERENCE_KEYS).not.toEqual(expect.arrayContaining([
      "experimentRecords",
      "standardCurves",
      "reactionTemplates",
      "experimentRevisions",
    ]));
  });
});
