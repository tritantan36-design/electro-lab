"use client";

import { useReducer } from "react";
import type { BackupPayload } from "@/src/features/backup/backup";
import type { ReactionTemplate } from "@/src/types/domain";
import type { ExperimentReferenceModule } from "@/src/features/experiment-reference/experimentReferenceData";

export interface SettingsPageUiState {
  section: "home" | "templates" | "electrolytes" | "data" | "advanced" | "about" | "diagnostics" | "experiment-reference";
  referenceModule: ExperimentReferenceModule | null;
  editingTemplate: ReactionTemplate | null;
  showCurveManager: boolean;
  showExportSheet: boolean;
  backupPreview: BackupPayload | null;
  backupValidationMessage: string | null;
}

export type SettingsPageUiAction =
  | { type: "open-section"; section: Exclude<SettingsPageUiState["section"], "home"> }
  | { type: "back-home" }
  | { type: "open-reference-module"; module: ExperimentReferenceModule }
  | { type: "back-reference-index" }
  | { type: "open-template"; template: ReactionTemplate }
  | { type: "close-template" }
  | { type: "open-curve-manager" }
  | { type: "close-curve-manager" }
  | { type: "open-export" }
  | { type: "close-export" }
  | { type: "set-backup-preview"; preview: BackupPayload | null }
  | { type: "set-backup-validation"; message: string | null }
  | { type: "clear-backup-ui" };

export const initialSettingsPageUiState: SettingsPageUiState = {
  section: "home",
  referenceModule: null,
  editingTemplate: null,
  showCurveManager: false,
  showExportSheet: false,
  backupPreview: null,
  backupValidationMessage: null,
};

export function settingsPageUiReducer(
  state: SettingsPageUiState,
  action: SettingsPageUiAction,
): SettingsPageUiState {
  switch (action.type) {
    case "open-section":
      return { ...state, section: action.section, editingTemplate: null, referenceModule: null };
    case "back-home":
      return { ...state, section: "home", editingTemplate: null, referenceModule: null };
    case "open-reference-module":
      return { ...state, section: "experiment-reference", referenceModule: action.module };
    case "back-reference-index":
      return { ...state, section: "experiment-reference", referenceModule: null };
    case "open-template":
      return { ...state, editingTemplate: action.template };
    case "close-template":
      return { ...state, editingTemplate: null };
    case "open-curve-manager":
      return { ...state, showCurveManager: true };
    case "close-curve-manager":
      return { ...state, showCurveManager: false };
    case "open-export":
      return { ...state, showExportSheet: true };
    case "close-export":
      return { ...state, showExportSheet: false };
    case "set-backup-preview":
      return { ...state, backupPreview: action.preview };
    case "set-backup-validation":
      return { ...state, backupValidationMessage: action.message };
    case "clear-backup-ui":
      return { ...state, backupPreview: null, backupValidationMessage: null };
  }
}

export function useSettingsPageState() {
  const [state, dispatch] = useReducer(settingsPageUiReducer, initialSettingsPageUiState);

  return {
    ...state,
    openReferenceModule: (module: ExperimentReferenceModule) => dispatch({ type: "open-reference-module", module }),
    backReferenceIndex: () => dispatch({ type: "back-reference-index" }),
    openSection: (section: Exclude<SettingsPageUiState["section"], "home">) => dispatch({ type: "open-section", section }),
    backHome: () => dispatch({ type: "back-home" }),
    openTemplateEditor: (template: ReactionTemplate) => dispatch({ type: "open-template", template }),
    closeTemplateEditor: () => dispatch({ type: "close-template" }),
    openCurveManager: () => dispatch({ type: "open-curve-manager" }),
    closeCurveManager: () => dispatch({ type: "close-curve-manager" }),
    openExportSheet: () => dispatch({ type: "open-export" }),
    closeExportSheet: () => dispatch({ type: "close-export" }),
    setBackupPreview: (preview: BackupPayload | null) => dispatch({ type: "set-backup-preview", preview }),
    setBackupValidationMessage: (message: string | null) => dispatch({ type: "set-backup-validation", message }),
    clearBackupUi: () => dispatch({ type: "clear-backup-ui" }),
  };
}
