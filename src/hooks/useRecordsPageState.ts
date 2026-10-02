"use client";
import { readJsonPreference, writeJsonPreference } from "@/src/platform/preferences";

import { useEffect, useReducer } from "react";
import type { RecordFilterState } from "@/src/features/experiments/filters";

export type RecordsSheetKey = "reaction" | "time" | "sort" | "customDate" | null;

export interface RecordsPageUiState {
  filters: RecordFilterState;
  openSheet: RecordsSheetKey;
}
export type RecordsPageUiAction =
  | { type: "patch-filters"; patch: Partial<RecordFilterState> }
  | { type: "clear-filters" }
  | { type: "open-sheet"; sheet: Exclude<RecordsSheetKey, null> }
  | { type: "close-sheet" };

export function defaultRecordFilters(saved: Partial<RecordFilterState> = {}): RecordFilterState {
  return {
    // MaterialFilter owns catalyst lookup; hidden legacy query values must never be restored.
    query: "",
    materialName: saved.materialName ?? "",
    reactionTemplateId: saved.reactionTemplateId ?? "all",
    timeFilter: saved.timeFilter ?? "all",
    customStart: saved.customStart ?? "",
    customEnd: saved.customEnd ?? "",
    sort: saved.sort ?? "createdDesc",
    quickFilter: saved.quickFilter ?? "all",
    showTrash: saved.showTrash ?? false,
  };
}

export function loadRecordFilters(): RecordFilterState {
  if (typeof window === "undefined") return defaultRecordFilters();
  try {
    const saved = readJsonPreference("electro-record-filters", {}) as Partial<RecordFilterState>;
    return defaultRecordFilters(saved);
  } catch {
    return defaultRecordFilters();
  }
}

export function recordsPageUiReducer(
  state: RecordsPageUiState,
  action: RecordsPageUiAction,
): RecordsPageUiState {
  switch (action.type) {
    case "patch-filters":
      return { ...state, filters: { ...state.filters, ...action.patch } };
    case "clear-filters":
      return {
        ...state,
        filters: {
          ...state.filters,
          query: "",
          materialName: "",
          reactionTemplateId: "all",
          timeFilter: "all",
          customStart: "",
          customEnd: "",
          sort: "createdDesc",
          quickFilter: "all",
        },
      };
    case "open-sheet":
      return { ...state, openSheet: action.sheet };
    case "close-sheet":
      return { ...state, openSheet: null };
  }
}

export function useRecordsPageState() {
  const [state, dispatch] = useReducer(
    recordsPageUiReducer,
    undefined,
    (): RecordsPageUiState => ({ filters: loadRecordFilters(), openSheet: null }),
  );

  useEffect(() => {
    writeJsonPreference("electro-record-filters", state.filters);
  }, [state.filters]);

  return {
    filters: state.filters,
    openSheet: state.openSheet,
    patchFilters: (patch: Partial<RecordFilterState>) => dispatch({ type: "patch-filters", patch }),
    clearFilters: () => dispatch({ type: "clear-filters" }),
    openFilterSheet: (sheet: Exclude<RecordsSheetKey, null>) => dispatch({ type: "open-sheet", sheet }),
    closeFilterSheet: () => dispatch({ type: "close-sheet" }),
  };
}
