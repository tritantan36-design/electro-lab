import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { TemplateDetailPage } from "@/src/ui/settings/reaction-templates/ReactionTemplateDetailPage";
import { describe, expect, it } from "vitest";
import type { BackupPayload } from "@/src/features/backup/backup";
import { defaultTemplates } from "@/src/features/templates/templates";
import {
  initialSettingsPageUiState,
  settingsPageUiReducer,
} from "@/src/hooks/useSettingsPageState";

describe("settings page UI state", () => {
  it("owns Settings-only home, section, and detail navigation", () => {
    const templates = settingsPageUiReducer(initialSettingsPageUiState, { type: "open-section", section: "templates" });
    const detail = settingsPageUiReducer(templates, { type: "open-template", template: defaultTemplates[0] });
    const list = settingsPageUiReducer(detail, { type: "close-template" });
    const home = settingsPageUiReducer(list, { type: "back-home" });

    expect(templates.section).toBe("templates");
    expect(detail.editingTemplate?.id).toBe("no3-to-nh3");
    expect(list).toMatchObject({ section: "templates", editingTemplate: null });
    expect(home).toMatchObject({ section: "home", editingTemplate: null });
  });

  it("owns template editor open and cancel state", () => {
    const template = defaultTemplates[0];
    const opened = settingsPageUiReducer(initialSettingsPageUiState, { type: "open-template", template });
    const closed = settingsPageUiReducer(opened, { type: "close-template" });

    expect(opened.editingTemplate).toBe(template);
    expect(closed.editingTemplate).toBeNull();
  });

  it("owns curve manager and export sheet visibility independently", () => {
    const curvesOpen = settingsPageUiReducer(initialSettingsPageUiState, { type: "open-curve-manager" });
    const bothOpen = settingsPageUiReducer(curvesOpen, { type: "open-export" });
    const exportClosed = settingsPageUiReducer(bothOpen, { type: "close-export" });
    const allClosed = settingsPageUiReducer(exportClosed, { type: "close-curve-manager" });

    expect(bothOpen).toMatchObject({ showCurveManager: true, showExportSheet: true });
    expect(exportClosed).toMatchObject({ showCurveManager: true, showExportSheet: false });
    expect(allClosed).toMatchObject({ showCurveManager: false, showExportSheet: false });
  });

  it("owns backup preview and validation UI without performing restore", () => {
    const preview = { appVersion: "test" } as BackupPayload;
    const withMessage = settingsPageUiReducer(initialSettingsPageUiState, {
      type: "set-backup-validation",
      message: "校验提示",
    });
    const withPreview = settingsPageUiReducer(withMessage, { type: "set-backup-preview", preview });
    const cleared = settingsPageUiReducer(withPreview, { type: "clear-backup-ui" });

    expect(withPreview.backupValidationMessage).toBe("校验提示");
    expect(withPreview.backupPreview).toBe(preview);
    expect(cleared.backupValidationMessage).toBeNull();
    expect(cleared.backupPreview).toBeNull();
  });

  it("keeps defaults, curves, backup services, and persistence outside the UI hook", () => {
    const hookSource = readFileSync("src/hooks/useSettingsPageState.ts", "utf8");
    const pageSource = readFileSync("src/ui/settings/SettingsPageContent.tsx", "utf8");

    expect(hookSource).not.toContain("createBackup");
    expect(hookSource).not.toContain("importBackup");
    expect(hookSource).not.toContain("updateTemplate");
    expect(hookSource).not.toContain("downloadText");
    expect(pageSource).toContain("lab.createBackup");
    expect(pageSource).toContain("lab.importBackup");
    const backupUi = readFileSync("src/ui/settings/backup/BackupRestorePresentation.tsx", "utf8");
    expect(pageSource).toContain("<BackupRestoreSection");
    expect(pageSource).toContain("<BackupPreviewContent");
    expect(pageSource).toContain("const fileRef = useRef<HTMLInputElement>(null)");
    expect(pageSource).toContain("const [confirmRestore, setConfirmRestore] = useState(false)");
    expect(pageSource).toContain("await deliverBackup(lab.createBackup");
    expect(pageSource).toContain("const report = await lab.importBackup(backupPreview)");
    for (const forbidden of ["useElectroLab", "localStorage", "RestoreCoordinator", "replaceDatabaseFromBackup", "validateBackup(", "useState(", "<BottomSheet", "useBackLayer"]) {
      expect(backupUi).not.toContain(forbidden);
    }
    const templateUi = readFileSync("src/ui/settings/reaction-templates/ReactionTemplateDetailPage.tsx", "utf8");
    expect(templateUi).toContain("lab.updateTemplateSettings");
    expect(templateUi).not.toContain("localStorage");
    expect(templateUi).not.toContain("@/src/database");
    expect(templateUi).not.toContain("useElectroLab(");
    expect(pageSource).toContain("lab.restoreTemplateDefaults");
    expect(pageSource).toContain("lab.resetUiPreferences");
  });

  it("renders electron numbers as read-only definitions and keeps curves out of template details", () => {
    const detailSource = readFileSync("src/ui/settings/reaction-templates/ReactionTemplateDetailPage.tsx", "utf8");
    for (const template of defaultTemplates) {
      const html = renderToStaticMarkup(createElement(TemplateDetailPage, {
        lab: { updateTemplateSettings: async () => ({ ok: true, message: "" }) }, template,
        onClose: () => {}, onToast: () => {}, readFeRangeThreshold: () => 2, saveFeRangeThreshold: () => true,
      }));
      expect(html).toContain("data-readonly-electron-definition");
      expect(html).toContain(`n = ${template.electronNumber}</strong>`);
      expect(html).not.toMatch(/<input[^>]*aria-label="电子/);
    }
    expect(detailSource).not.toContain("setElectronNumber");
    expect(detailSource).not.toContain('NumericRow label="电子');
    expect(detailSource).not.toContain("标曲斜率");
    expect(detailSource).not.toContain("标曲截距");
    expect(detailSource).not.toContain("curvePatch");
  });
});
