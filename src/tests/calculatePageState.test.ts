import { describe, expect, it } from "vitest";
import {
  buildCalculateAdvancedInputPatch,
  calculatePageUiReducer,
  initialCalculatePageUiState,
} from "@/src/hooks/useCalculatePageState";
import { defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput } from "@/src/types/domain";

const input: ExperimentInput = {
  reactionTemplateId: "no3-to-nh3",
  standardCurveId: "curve-primary-old",
  catalystName: "Bi",
  potentialV: -1.2,
  durationSeconds: 5400,
  chargeC: 100,
  signalValues: [0.4],
  nitriteByproduct: {
    enabled: true,
    signalValues: [0.1, 0.11],
    signalValue: 0.1,
    standardCurveId: "curve-no2-old",
    dilutionFactor: 1000,
  },
  parameterOverrides: {
    dilutionFactor: 500,
    electrodeAreaCm2: 2,
  },
};

describe("calculate page UI state", () => {
  it("uses one active advanced module and one curve selector", () => {
    const opened = calculatePageUiReducer(initialCalculatePageUiState, {
      type: "open-advanced",
      module: "primary",
      draft: { curveId: "curve-primary-old", dilutionFactor: 500 },
    });
    const selecting = calculatePageUiReducer(opened, {
      type: "open-curve-selector",
      module: "primary",
    });
    const ignoredOtherModule = calculatePageUiReducer(selecting, {
      type: "open-curve-selector",
      module: "nitrite",
    });

    expect(selecting).toMatchObject({
      editingAdvancedModule: "primary",
      selectingCurveFor: "primary",
    });
    expect(ignoredOtherModule).toBe(selecting);
  });

  it("keeps primary and NO₂⁻ drafts isolated", () => {
    const primary = calculatePageUiReducer(initialCalculatePageUiState, {
      type: "open-advanced",
      module: "primary",
      draft: { curveId: "curve-primary-old", dilutionFactor: 500 },
    });
    const changedPrimary = calculatePageUiReducer(primary, {
      type: "set-dilution",
      module: "primary",
      dilutionFactor: 750,
    });
    const nitrite = calculatePageUiReducer(changedPrimary, {
      type: "open-advanced",
      module: "nitrite",
      draft: { curveId: "curve-no2-old", dilutionFactor: 1000 },
    });
    const changedNitrite = calculatePageUiReducer(nitrite, {
      type: "set-curve",
      module: "nitrite",
      curveId: "curve-no2-new",
    });

    expect(changedNitrite.drafts.primary).toEqual({
      curveId: "curve-primary-old",
      dilutionFactor: 750,
    });
    expect(changedNitrite.drafts.nitrite).toEqual({
      curveId: "curve-no2-new",
      dilutionFactor: 1000,
    });
  });

  it("cancel closes editor and selector without creating an input patch", () => {
    const opened = calculatePageUiReducer(initialCalculatePageUiState, {
      type: "open-advanced",
      module: "nitrite",
      draft: { curveId: "curve-no2-old", dilutionFactor: 1000 },
    });
    const selecting = calculatePageUiReducer(opened, {
      type: "open-curve-selector",
      module: "nitrite",
    });
    const cancelled = calculatePageUiReducer(selecting, { type: "close-advanced" });

    expect(cancelled.editingAdvancedModule).toBeNull();
    expect(cancelled.selectingCurveFor).toBeNull();
    expect(input.nitriteByproduct?.standardCurveId).toBe("curve-no2-old");
    expect(input.nitriteByproduct?.dilutionFactor).toBe(1000);
  });

  it("primary save patch changes only primary curve and dilution", () => {
    const patch = buildCalculateAdvancedInputPatch(
      "primary",
      { curveId: "curve-primary-new", dilutionFactor: 750 },
      input,
      defaultTemplates[0],
    );

    expect(patch).toEqual({
      standardCurveId: "curve-primary-new",
      parameterOverrides: {
        dilutionFactor: 750,
        electrodeAreaCm2: 2,
      },
    });
    expect(patch).not.toHaveProperty("nitriteByproduct");
  });

  it("NO₂⁻ save patch preserves signals and changes only its curve and dilution", () => {
    const patch = buildCalculateAdvancedInputPatch(
      "nitrite",
      { curveId: "curve-no2-new", dilutionFactor: 1200 },
      input,
      defaultTemplates[0],
    );

    expect(patch).toEqual({
      nitriteByproduct: {
        enabled: true,
        signalValues: [0.1, 0.11],
        signalValue: 0.1,
        standardCurveId: "curve-no2-new",
        dilutionFactor: 1200,
      },
    });
    expect(patch).not.toHaveProperty("standardCurveId");
    expect(patch).not.toHaveProperty("parameterOverrides");
  });

  it("NH₃ additional-analyte save patch preserves signals and changes only its curve and dilution", () => {
    const oximeInput: ExperimentInput = {
      ...input,
      reactionTemplateId: "no3-to-oxime",
      nitriteByproduct: undefined,
      additionalAnalytes: [{
        analyte: "ammonia",
        enabled: true,
        signalValues: [0.4, 0.41],
        signalValue: 0.4,
        standardCurveId: "curve-nh3-old",
        dilutionFactor: 500,
      }],
    };
    const patch = buildCalculateAdvancedInputPatch(
      "ammonia",
      { curveId: "curve-nh3-new", dilutionFactor: 750 },
      oximeInput,
      defaultTemplates[2],
    );

    expect(patch).toEqual({
      additionalAnalytes: [{
        analyte: "ammonia",
        enabled: true,
        signalValues: [0.4, 0.41],
        signalValue: 0.4,
        standardCurveId: "curve-nh3-new",
        dilutionFactor: 750,
      }],
    });
    expect(patch).not.toHaveProperty("standardCurveId");
    expect(patch).not.toHaveProperty("parameterOverrides");
  });
});
