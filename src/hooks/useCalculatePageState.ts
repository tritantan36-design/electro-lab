"use client";

import { useReducer } from "react";
import { getAdditionalAnalyteInput, upsertAdditionalAnalyteInput } from "@/src/calculations/additionalAnalytes";
import type { ExperimentInput, ReactionTemplate } from "@/src/types/domain";

export type CalculateAdvancedModuleKey = "primary" | "nitrite" | "ammonia";

export interface CalculateAdvancedDraft {
  curveId: string;
  dilutionFactor: number | null;
}

export interface CalculatePageUiState {
  editingAdvancedModule: CalculateAdvancedModuleKey | null;
  selectingCurveFor: CalculateAdvancedModuleKey | null;
  drafts: Partial<Record<CalculateAdvancedModuleKey, CalculateAdvancedDraft>>;
}

export const initialCalculatePageUiState: CalculatePageUiState = {
  editingAdvancedModule: null,
  selectingCurveFor: null,
  drafts: {},
};

export type CalculatePageUiAction =
  | { type: "open-advanced"; module: CalculateAdvancedModuleKey; draft: CalculateAdvancedDraft }
  | { type: "close-advanced" }
  | { type: "open-curve-selector"; module: CalculateAdvancedModuleKey }
  | { type: "close-curve-selector" }
  | { type: "set-curve"; module: CalculateAdvancedModuleKey; curveId: string }
  | { type: "set-dilution"; module: CalculateAdvancedModuleKey; dilutionFactor: number | null };

export function calculatePageUiReducer(
  state: CalculatePageUiState,
  action: CalculatePageUiAction,
): CalculatePageUiState {
  switch (action.type) {
    case "open-advanced":
      return {
        editingAdvancedModule: action.module,
        selectingCurveFor: null,
        drafts: { ...state.drafts, [action.module]: action.draft },
      };
    case "close-advanced":
      return {
        ...state,
        editingAdvancedModule: null,
        selectingCurveFor: null,
      };
    case "open-curve-selector":
      if (state.editingAdvancedModule !== action.module) return state;
      return { ...state, selectingCurveFor: action.module };
    case "close-curve-selector":
      return { ...state, selectingCurveFor: null };
    case "set-curve": {
      const draft = state.drafts[action.module];
      if (!draft) return state;
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.module]: { ...draft, curveId: action.curveId },
        },
      };
    }
    case "set-dilution": {
      const draft = state.drafts[action.module];
      if (!draft) return state;
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.module]: { ...draft, dilutionFactor: action.dilutionFactor },
        },
      };
    }
  }
}

export function buildCalculateAdvancedInputPatch(
  module: CalculateAdvancedModuleKey,
  draft: CalculateAdvancedDraft,
  input: ExperimentInput,
  template: ReactionTemplate,
): Partial<ExperimentInput> {
  if (module === "primary") {
    if (template.product === "oxime") return { standardCurveId: draft.curveId };
    return {
      standardCurveId: draft.curveId,
      parameterOverrides: {
        ...input.parameterOverrides,
        dilutionFactor: draft.dilutionFactor ?? template.dilutionFactor,
      },
    };
  }
  if (module === "ammonia") {
    const ammonia = getAdditionalAnalyteInput(input, "ammonia");
    if (!ammonia) return {};
    return {
      additionalAnalytes: upsertAdditionalAnalyteInput(input.additionalAnalytes, {
        ...ammonia,
        standardCurveId: draft.curveId,
        dilutionFactor: draft.dilutionFactor,
      }),
    };
  }
  if (!input.nitriteByproduct) return {};
  return {
    nitriteByproduct: {
      ...input.nitriteByproduct,
      standardCurveId: draft.curveId,
      dilutionFactor: draft.dilutionFactor,
    },
  };
}

export function useCalculatePageState() {
  const [state, dispatch] = useReducer(calculatePageUiReducer, initialCalculatePageUiState);

  return {
    state,
    openAdvancedEditor: (module: CalculateAdvancedModuleKey, draft: CalculateAdvancedDraft) =>
      dispatch({ type: "open-advanced", module, draft }),
    closeAdvancedEditor: () => dispatch({ type: "close-advanced" }),
    openCurveSelector: (module: CalculateAdvancedModuleKey) =>
      dispatch({ type: "open-curve-selector", module }),
    closeCurveSelector: () => dispatch({ type: "close-curve-selector" }),
    setCurve: (module: CalculateAdvancedModuleKey, curveId: string) =>
      dispatch({ type: "set-curve", module, curveId }),
    setDilution: (module: CalculateAdvancedModuleKey, dilutionFactor: number | null) =>
      dispatch({ type: "set-dilution", module, dilutionFactor }),
  };
}
