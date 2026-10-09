import { describe, expect, it } from "vitest";
import { formatDuration } from "@/src/calculations/units";
import { calculateNitriteYieldRate } from "@/src/calculations/nitriteByproduct";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StandardCurveManagerPage } from "@/src/ui/settings/calibration/StandardCurveManagerPage";
import { CalibrationCreationFlow } from "@/src/ui/settings/calibration/CalibrationCreationFlow";
import { StandardCurveEditorPage } from "@/src/ui/settings/SettingsPageContent";
import { defaultStandardCurves } from "@/src/features/templates/templates";

describe("frozen UI calculation contracts", () => {
  it("compacts only Calculate input whitespace and retains accessible detection actions", () => {
    const page = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
    expect(page).toContain('className="card input-card compact-input-card"');
    expect(page).not.toContain("<h2>实验数据</h2>");
    expect(page).not.toContain("<h2>检测数据</h2>");
    expect(page).toContain('className="input-section-divider" role="separator"');
    expect(css).toMatch(/\.compact-input-card > \.form-list > \.form-row\s*\{\s*min-height: 56px;/);
    expect(css).toMatch(/\.compact-input-card \.electrolyte-row\s*\{\s*padding-block: 0;/);
    expect(css).toMatch(/\.compact-input-card > \.input-section-divider\s*\{\s*margin: 7px 0 12px;/);
    expect(css).toMatch(/\.compact-input-card \.product-detection-card\s*\{\s*padding-block: 4px;/);
    expect(css).toMatch(/\.compact-input-card \.inline-link,[\s\S]*?\.compact-input-card \.inline-add-row\s*\{\s*min-height: 44px;/);
    expect(css).toMatch(/\.compact-input-card \.quick-action-row button\s*\{\s*min-height: 44px;/);
    expect(css).toMatch(/\.form-row\s*\{\s*min-height: 66px;/);
    expect(css).not.toMatch(/\.compact-input-card[^{}]*\{[^{}]*font-size:/);
  });

  it("shows electrolyte filtering for every reaction and concise editable advanced summaries", () => {
    const insights = readFileSync(resolve(process.cwd(), "src/ui/pages/InsightsPage.tsx"), "utf8");
    const page = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
    expect(insights).not.toContain('openSheet === "electrolyte" && viewModel.isOximeReaction');
    expect(insights).not.toContain("{viewModel.isOximeReaction ? (");
    expect(page).toContain('<CurveSummary description={module.curveDescription');
    expect(page).not.toContain('<strong>{module.curveName}</strong>');
    expect(page).not.toContain('<strong>{curve.curveName}</strong>');
    expect(page).toContain('<CurveSummary description={curveSummary}');
    expect(page).toContain('resolveCalculationCurve(lab.curves, editingType, editingDraft.curveId || undefined)');
    expect(page).toContain('原选择标曲已不可用，请重新选择');
    expect(page).toContain('curveSummary={editingCurveSummary}');
    expect(page).not.toContain('fallbackCurveName');
    expect(css).toMatch(/\.advanced-edit-action\s*\{[^}]*font-size: 15px;/);
  });

  it("keeps electrolyte mother templates reaction-scoped in Settings and calculation selection", () => {
    const settingsPage = readFileSync(resolve(process.cwd(), "src/ui/settings/SettingsPageContent.tsx"), "utf8");
    const electrolytePage = readFileSync(resolve(process.cwd(), "src/ui/settings/ElectrolyteTemplatesPage.tsx"), "utf8");
    const calculatePage = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const recordsPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordsPage.tsx"), "utf8");
    const detailPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordDetailPage.tsx"), "utf8");
    const electrolyteFeature = readFileSync(resolve(process.cwd(), "src/features/experiments/electrolytes.ts"), "utf8");

    expect(settingsPage).toContain("<ElectrolyteTemplatesPage");
    expect(electrolytePage).toContain('selectedGroup.title : "电解液母版"');
    expect(electrolytePage).toContain('ElectrolyteListContainer');
    expect(electrolytePage).toContain("ELECTROLYTE_TEMPLATE_GROUPS");
    expect(electrolytePage).toContain("electrolyte-reaction-template-card");
    expect(electrolytePage).toContain("selectedOwner");
    expect(electrolyteFeature).toContain("亚硝酸根 → 肟 电解液模板");
    expect(electrolyteFeature).toContain("硝酸根 → 肟 电解液模板");
    expect(electrolyteFeature).toContain("亚硝酸根 → 氨 电解液模板");
    expect(electrolyteFeature).toContain("硝酸根 → 氨 电解液模板");
    expect(electrolyteFeature).toContain('"no2-to-nh3": defaultTemplatesForReaction("no2-to-nh3")');
    expect(electrolyteFeature).toContain('"no3-to-nh3": defaultTemplatesForReaction("no3-to-nh3")');
    expect(electrolytePage).toContain("onUpdateTemplates");
    expect(electrolytePage).toContain("onRestoreDefaults");
    expect(electrolytePage).toContain("electrolyte-template-card");
    expect(electrolytePage).toContain("electrolyte-template-title-row");
    expect(electrolytePage).toContain("electrolyte-template-card-copy");
    expect(electrolytePage).toContain('isDefault ? "默认母版" : defaults ? "已自定义" : "自定义母版"');
    expect(electrolytePage).toContain('"编辑电解液母版"');
    expect(electrolytePage).toContain('aria-label={`编辑 ${item.name}`}');
    expect(electrolytePage).toContain("electrolyte-restore-button");
    expect(electrolytePage).not.toContain("electrolyte-template-edit-button");
    expect(electrolytePage).toContain("ElectrolyteTemplateEditor");
    expect(electrolytePage).not.toContain('<h2 className="card-title">母版 {index + 1}</h2>');
    expect(electrolytePage).not.toContain("electrolyte-template-card-actions");
    expect(readFileSync("src/ui/settings/ElectrolyteTemplateEditor.tsx", "utf8")).toContain("删除母版");
    expect(electrolytePage).toContain("ConfirmSheet");
    expect(electrolytePage).toContain("新建母版");
    expect(calculatePage).toContain("<ElectrolyteSelectSheet");
    expect(calculatePage).toContain("templates.map");
    expect(calculatePage).toContain("常用母版");
    expect(calculatePage).toContain("修改当前电解液");
    expect(calculatePage).toContain("自定义输入");
    expect(calculatePage).toContain('aria-label="本次实验电解液"');
    expect(calculatePage).not.toContain("electrolyte-text-row");
    expect(calculatePage).not.toContain('aria-label="电解液文本"');
    expect(recordsPage).not.toContain("electrolyteTemplates");
    expect(detailPage).not.toContain("electrolyteTemplates");
    expect(calculatePage).toContain("electrolyteTemplatesForReaction");
  });

  it("uses shared Settings primitives and routes platform work through one runtime entry", () => {
    const settingsPage = readFileSync(resolve(process.cwd(), "src/ui/settings/SettingsPageContent.tsx"), "utf8");
    const electrolytePage = readFileSync(resolve(process.cwd(), "src/ui/settings/ElectrolyteTemplatesPage.tsx"), "utf8");
    const app = readFileSync(resolve(process.cwd(), "src/app/ElectroCatalysisApp.tsx"), "utf8");
    const hook = readFileSync(resolve(process.cwd(), "src/hooks/useElectroLab.ts"), "utf8");
    const runtime = readFileSync(resolve(process.cwd(), "src/platform/runtime.ts"), "utf8");
    const recordsPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordsPage.tsx"), "utf8");
    const calculatePage = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const insightsPage = readFileSync(resolve(process.cwd(), "src/ui/pages/InsightsPage.tsx"), "utf8");
    const interactionPrimitives = readFileSync(resolve(process.cwd(), "src/ui/shared/InteractionPrimitives.tsx"), "utf8");
    const oldDeliveryPath = resolve(process.cwd(), "src/utils/fileDelivery.ts");

    expect(settingsPage).toContain("SettingsPrimitives");
    expect(settingsPage).not.toMatch(/function (NumericRow|ConfirmSheet|SingleSelectSheet|SettingsRow|SettingsSubpageHeader)\b/);
    expect(electrolytePage).toContain("SettingsPrimitives");
    expect(app).toContain("registerWebServiceWorker()");
    expect(app).not.toContain("serviceWorker.register");
    expect(hook).not.toContain("registerWebServiceWorker");
    expect(runtime).toContain("navigator.serviceWorker.register");
    expect(recordsPage).toContain("@/src/platform/fileExport");
    expect(settingsPage).toContain("@/src/platform/fileExport");
    for (const [name, page] of [["CalculatePage", calculatePage], ["InsightsPage", insightsPage], ["RecordsPage", recordsPage]] as const) {
      expect(page, name).toContain("@/src/ui/shared/InteractionPrimitives");
      expect(page, name).not.toMatch(/function (NumericRow|ConfirmSheet|SingleSelectSheet)\b/);
    }
    expect(settingsPage).toContain("@/src/ui/shared/InteractionPrimitives");
    expect(electrolytePage).toContain("@/src/ui/shared/InteractionPrimitives");
    expect(interactionPrimitives).toContain("hideSelectionIndicator?: boolean");
    expect(interactionPrimitives).toContain("rowClassName?: string");
    expect(interactionPrimitives).toContain("copyClassName?: string");
    expect(hook).toContain("@/src/database/repositories/experimentRepository");
    expect(hook).toContain("@/src/database/repositories/reactionTemplateRepository");
    expect(hook).not.toMatch(/\bdb\.(?:experimentRecords|experimentDrafts|experimentRevisions|reactionTemplates)\b/);
    expect((runtime.match(/serviceWorker\.register/g) ?? []).length).toBe(1);
    expect(() => readFileSync(oldDeliveryPath, "utf8")).toThrow();
  });

  it("uses background-only selection for electrolyte options without changing other selectors", () => {
    const calculatePage = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const insightsPage = readFileSync(resolve(process.cwd(), "src/ui/pages/InsightsPage.tsx"), "utf8");
    const interactionPrimitives = readFileSync(resolve(process.cwd(), "src/ui/shared/InteractionPrimitives.tsx"), "utf8");
    const styles = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");

    expect(calculatePage).toContain("electrolyte-option-row");
    expect(insightsPage).toContain("electrolyte-option-row");
    expect(calculatePage).not.toContain('className="select-check">{selected ? <Check size={17} /> : null}');
    expect(insightsPage).toContain("hideSelectionIndicator");
    expect(interactionPrimitives).toContain("!hideSelectionIndicator");
    expect(interactionPrimitives).toContain("copyClassName");
    expect(insightsPage).toContain('copyClassName="select-row-copy"');
    expect(styles).toMatch(/\.electrolyte-option-row\s*\{[\s\S]*?display:\s*flex;[\s\S]*?gap:\s*0;/);
    expect(styles).toContain(".select-row.active");
    expect(styles).toContain(".select-row-copy");
    expect(styles).toContain("min-width: 0");
    expect(styles).toContain("overflow-wrap: anywhere");
  });

  it("presents standard curves as calibration profiles with one creation entry", () => {
    const page = readFileSync(resolve(process.cwd(), "src/ui/settings/SettingsPageContent.tsx"), "utf8");
    // Render the real creation component independently at each existing initial step.
    const renderManager = (initialType?: "ammonia" | "oxime", initialPeak?: "1.35" | "1.95") => renderToStaticMarkup(createElement(StandardCurveManagerPage, {
      lab: { curves: defaultStandardCurves } as never, onBack: () => {}, onToast: () => {},
      EditorPage: StandardCurveEditorPage, CreationFlow: CalibrationCreationFlow, initialType, initialPeak,
    }));
    const overview = renderManager();
    const typePage = renderManager("ammonia");
    const renderFlow = (initialType?: "ammonia" | "oxime", initialPeak?: "1.35" | "1.95") => renderToStaticMarkup(createElement(CalibrationCreationFlow, {
      initialType, initialPeak, onComplete: () => {}, onClose: () => {},
    }));
    const chooseType = renderFlow();
    const choosePeak = renderFlow("oxime");
    const chooseMode = renderFlow("oxime", "1.35");
    const lifecycle = readFileSync(resolve(process.cwd(), "src/features/standardCurves/lifecycle.ts"), "utf8");
    const editors = (["manual", "fitted"] as const).map(sourceMode => renderToStaticMarkup(createElement(StandardCurveEditorPage, {
      lab: { curves: defaultStandardCurves, records: [], curveR2WarningThreshold: .99 } as never,
      type: "ammonia", mode: "new", sourceMode, onBack: () => {}, onToast: () => {},
    })));

    const rules = readFileSync(resolve(process.cwd(), "src/ui/settings/CalibrationRulesNote.tsx"), "utf8");
    for (const editor of editors) expect(editor).toMatch(/calibration-rules-note">[^<]+<\/p><\/main>$/);
    expect(rules).toContain("坐标与计算规则");
    expect(page).not.toContain('className="card curve-rule-disclosure"');
    const summary = readFileSync(resolve(process.cwd(), "src/ui/settings/CalibrationSummaryCard.tsx"), "utf8");
    const detail = readFileSync(resolve(process.cwd(), "src/ui/settings/StandardCurveDetailPage.tsx"), "utf8");
    expect(overview.match(/>新建标曲<\/button>/g)).toHaveLength(1);
    expect(typePage.match(/>新建标曲<\/button>/g)).toHaveLength(1);
    expect(typePage).toContain('class="calibration-create-action"');
    expect(chooseType).toContain('aria-label="选择标准曲线类型"');
    expect(chooseType).toContain("氨吸光度标准曲线");
    expect(chooseType).toContain("亚硝酸根吸光度标准曲线");
    expect(chooseType).toContain("NMR 相对积分标准曲线");
    expect(choosePeak).toContain('aria-label="选择 NMR 峰位"');
    expect(choosePeak).toContain("1.35 ppm");
    expect(choosePeak).toContain("1.95 ppm");
    expect(chooseMode).toContain('aria-label="创建方式"');
    expect(chooseMode).toContain("手动输入参数");
    expect(chooseMode).toContain("标准点拟合");
    expect(typePage).toContain("当前标曲");
    expect(typePage).toContain("以往标曲");
    expect(typePage).toContain('class="curve-card calibration-summary-card"');
    expect(page).not.toContain("查看与编辑");
    expect(page).not.toContain("curve-detail-disclosure");
    expect(page).not.toContain("参数结果");
    expect(page).not.toContain("标准点详情");
    expect(page).not.toContain("保存后自动成为当前标曲");
    expect(page).not.toContain("原当前标曲转为以往标曲");
    expect(summary).toContain("calibration-summary-equation");
    expect(summary).not.toContain("设为当前");
    expect(summary).not.toContain("status-chip");
    expect(detail).toContain("基本信息");
    expect(detail).toContain("科学参数");
    expect(detail).toContain("来源与版本");
    expect(detail).toContain("基于此修改");
    expect(detail).toContain("基于此创建新版本");
    expect(detail).toContain("设为当前");
    expect(chooseType).not.toContain('aria-label="创建方式"');
    expect(choosePeak).not.toContain('aria-label="创建方式"');
    expect(chooseMode).not.toContain('aria-label="选择 NMR 峰位"');
    expect(renderFlow("ammonia")).toContain('aria-label="创建方式"');
    for (const peak of ["1.35", "1.95"] as const) {
      const groupPage = renderManager("oxime", peak);
      expect(groupPage).toContain(`data-curve-group="${peak}"`);
      expect(groupPage).not.toContain(`data-curve-group="${peak === "1.35" ? "1.95" : "1.35"}"`);
    }
    // Default activation is verified through production saves in phase7eWorkflow;
    // neither real editor introduces a competing default-selection control.
    for (const editor of editors) {
      expect(editor).not.toContain("设为当前");
      expect(editor).not.toContain('type="checkbox"');
    }
    expect(lifecycle).toMatch(/sameDefaultGroup[\s\S]*?status: "active",[\s\S]*?isActive: true,[\s\S]*?isDefault: false/);
    expect(page).not.toContain('<h2 className="card-title">可用标曲</h2>');
    expect(page).not.toContain('<h2 className="card-title">历史标曲</h2>');
    expect(page).not.toContain('className="curve-create-card"');
  });

  it("keeps the shared duration formatter available outside the Calculate input display", () => {
    expect(formatDuration(5400)).toBe("1 h 30 min");
    expect(formatDuration(45)).toBe("45 s");
  });

  it("keeps nitrite yield tied to duration and electrode area", () => {
    expect(calculateNitriteYieldRate(2, 7200, 2)).toBeCloseTo(0.5, 12);
  });

  it("keeps page header spacing on shared tokens without changing the frozen safe area", () => {
    const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");

    expect(css).toContain("--app-top-safe-space: 32px;");
    expect(css).toContain("--page-header-top-offset: 10px;");
    expect(css).toContain("--page-header-content-gap: 14px;");
    expect(css).toMatch(/\.page-header\s*\{[\s\S]*?margin-top:\s*var\(--page-header-top-offset\);[\s\S]*?margin-bottom:\s*calc\(var\(--page-header-content-gap\) - var\(--page-stack-gap\)\);/);
    expect(css).not.toMatch(/\.page-header\s*\{[\s\S]*?(?:margin-top:\s*-|translateY\()/);
  });

  it("uses the shared page header contract on every primary page", () => {
    const pages = ["CalculatePage.tsx", "RecordsPage.tsx", "InsightsPage.tsx", "RecordDetailPage.tsx"];

    for (const page of pages) {
      const source = readFileSync(resolve(process.cwd(), "src/ui/pages", page), "utf8");
      expect(source, page).toContain("page-header");
    }
    const settingsPage = readFileSync(resolve(process.cwd(), "src/ui/settings/SettingsPageContent.tsx"), "utf8");
    expect(settingsPage, "SettingsPageContent.tsx").toContain("page-header");
  });

  it("keeps Phase 5A identity helpers out of the frozen collapsed Records card", () => {
    const recordsPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordsPage.tsx"), "utf8");
    const detailPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordDetailPage.tsx"), "utf8");
    expect(recordsPage).not.toContain("推荐文件名");
    expect(recordsPage).not.toContain("复制实验编号");
    expect(detailPage).toContain("推荐文件名");
    expect(detailPage).toContain("复制实验编号");
  });

  it("offers both Phase 5D continuation modes without the legacy next-potential action", () => {
    const calculatePage = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const hook = readFileSync(resolve(process.cwd(), "src/hooks/useElectroLab.ts"), "utf8");
    expect(calculatePage).toContain("恒时间测试");
    expect(calculatePage).toContain("恒库伦测试");
    expect(calculatePage).toContain("继续实验");
    expect(calculatePage).not.toContain("下一个电位");
    expect(calculatePage).toContain('lab.prepareContinuation(record, testMode)');
    expect(hook).toContain("createContinuationExperimentDraft(record, testMode)");
  });

  it("scopes Phase 5C template colors to collapsed reaction and result values", () => {
    const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
    const recordsPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordsPage.tsx"), "utf8");
    const detailPage = readFileSync(resolve(process.cwd(), "src/ui/pages/RecordDetailPage.tsx"), "utf8");

    expect(recordsPage).toContain('"--record-template-color": item.reactionAccentColor');
    expect(css).toMatch(/\.record-reaction\s*\{[\s\S]*?color:\s*var\(--record-template-color\);/);
    expect(css).toMatch(/\.record-result-metric strong\s*\{[\s\S]*?color:\s*color-mix\(in srgb, var\(--record-template-color\) 80%, var\(--text\)\);/);
    expect(detailPage).not.toContain("record-template-color");
  });

  it("keeps oxime dual-peak quantitation compact and changes only the selected curve", () => {
    const page = readFileSync(resolve(process.cwd(), "src/ui/pages/CalculatePage.tsx"), "utf8");
    const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");

    expect(page).toContain('aria-label="环己酮肟 NMR 定量峰"');
    expect(page).toContain('{peak} ppm');
    expect(page).toContain('lab.updateInput({ standardCurveId: peakCurve?.id })');
    expect(page).toContain('disabled={!peakCurve}');
    expect(page).toContain('"相对积分"');
    expect(css).toMatch(/\.oxime-peak-row\s*\{[\s\S]*?grid-template-columns:\s*minmax\([^;]+\)\s+minmax\(0,\s*1\.1fr\);/);
    expect(css).toMatch(/@media \(max-width:\s*380px\)[\s\S]*?\.oxime-peak-selector button\s*\{[\s\S]*?font-size:\s*12px;/);
  });
});
