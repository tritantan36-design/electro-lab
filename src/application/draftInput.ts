import type { ExperimentDraft, ExperimentInput } from "@/src/types/domain";
function normalizeDraft(draft: ExperimentDraft): ExperimentDraft {
  const signalValues =
    Array.isArray(draft.signalValues)
      ? draft.signalValues
      : draft.signalValue === null || draft.signalValue === undefined
        ? [null]
        : [draft.signalValue];
  const firstSignal = signalValues.find(
    (value): value is number => typeof value === "number" && Number.isFinite(value),
  );
  return {
    ...draft,
    standardCurveId: draft.standardCurveId,
    nitriteByproduct: draft.nitriteByproduct
      ? {
          ...draft.nitriteByproduct,
          signalValues: draft.nitriteByproduct.signalValues ?? (
            draft.nitriteByproduct.signalValue === null || draft.nitriteByproduct.signalValue === undefined
              ? []
              : [draft.nitriteByproduct.signalValue]
          ),
        }
      : undefined,
    additionalAnalytes: draft.additionalAnalytes?.map((item) => ({
      ...item,
      signalValues: item.signalValues ?? (
        item.signalValue === null || item.signalValue === undefined ? [] : [item.signalValue]
      ),
    })),
    signalValues,
    signalValue: firstSignal ?? null,
  };
}

export function inputFromDraft(draft: ExperimentDraft): ExperimentInput {
  return {
    reactionTemplateId: draft.reactionTemplateId,
    testMode: draft.testMode ?? "constant_time",
    standardCurveId: draft.standardCurveId,
    nitriteByproduct: normalizeDraft(draft).nitriteByproduct,
    additionalAnalytes: normalizeDraft(draft).additionalAnalytes,
    catalystName: draft.catalystName,
    potentialV: draft.potentialV,
    durationSeconds: draft.durationSeconds,
    chargeC: draft.chargeC,
    signalValues: draft.signalValues ?? (draft.signalValue === null || draft.signalValue === undefined ? [null] : [draft.signalValue]),
    signalValue: draft.signalValue ?? draft.signalValues?.[0] ?? null,
    sourceExperimentId: draft.sourceExperimentId,
    parameterOverrides: draft.parameterOverrides,
    experimentalConditions: draft.experimentalConditions,
    testNote: draft.testNote,
    pulseConfig: draft.pulseConfig ? { ...draft.pulseConfig } : draft.pulseConfig,
  };
}

/** No-draft backups preserve editing state; explicit empty draft domains start fresh.
 * This function only selects UI state, and never creates a database draft. */
export function inputAfterRestore(includeDrafts: boolean, draft: ExperimentDraft | undefined, current: ExperimentInput, defaults: ExperimentInput): ExperimentInput {
  return includeDrafts ? (draft ? inputFromDraft(draft) : { ...defaults }) : { ...current };
}
