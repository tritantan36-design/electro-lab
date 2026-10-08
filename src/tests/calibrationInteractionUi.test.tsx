import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import { CalibrationSummaryCard, curveForDisplay, curveRange } from "@/src/ui/settings/CalibrationSummaryCard";
import { StandardCurveDetailPage } from "@/src/ui/settings/StandardCurveDetailPage";
import { StandardCurveEditorPage } from "@/src/ui/settings/SettingsPageContent";
import type { StandardCurve } from "@/src/types/domain";

const source = defaultStandardCurves[0];
const renderDetail = (curve: StandardCurve, curves = [curve]) => renderToStaticMarkup(<StandardCurveDetailPage curve={curve} curves={curves} onBack={vi.fn()} onEdit={vi.fn()} onSetCurrent={vi.fn()} onToast={vi.fn()} />);
const renderEditor = (sourceMode: "manual" | "fitted", curve?: StandardCurve) => renderToStaticMarkup(<StandardCurveEditorPage lab={{ records: [], curveR2WarningThreshold: .99 } as never} type={curve?.type ?? "ammonia"} mode={curve ? "edit" : "new"} sourceMode={sourceMode} sourceCurve={curve} onBack={vi.fn()} onToast={vi.fn()} />);

describe("calibration summary / independent detail / creation information contract", () => {
  it.each(defaultStandardCurves)("uses the same three summary rows for $id without actions, IDs, tags or source explanations", (curve) => {
    const html = renderToStaticMarkup(<CalibrationSummaryCard curve={curve} onOpen={vi.fn()} />);
    expect(html).toContain("calibration-summary-heading");
    expect(html).toContain("calibration-summary-equation");
    expect(html).toContain("calibration-summary-quality");
    expect(html).toContain("R²");
    expect(html).toContain("范围");
    for (const forbidden of ["设为当前", "基于此", "标曲详情", "数据来源", "status-chip", curve.id, curve.createdAt]) expect(html).not.toContain(forbidden);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toContain("<details");
  });
  it("does not synthesize persisted R² or limits from builtin defaults", () => {
    const raw = { ...source, rSquared: undefined, validMin: undefined, validMax: undefined };
    expect(curveForDisplay(raw).rSquared).toBeNull();
    expect(curveRange(curveForDisplay(raw))).toBe("—");
    const html = renderToStaticMarkup(<CalibrationSummaryCard curve={raw} onOpen={vi.fn()} />);
    expect(html).toContain("R² <strong>—</strong>");
    expect(html).toContain("范围 <strong>—</strong>");
  });
  it("detail keeps summary once, science, source and version; historical actions remain outside the list", () => {
    const curve = { ...source, isDefault: false, parentCurveId: "unavailable-parent", rSquared: .98765, establishedAt: undefined, note: "" };
    const html = renderDetail(curve);
    expect(html.match(/class="muted-copy calibration-rules-note"/g)).toHaveLength(1);
    expect(html).toMatch(/calibration-rules-note">[^<]+<\/p><\/main>$/);
    for (const label of ["基本信息", "科学参数", "来源与版本", "基于此创建新版本", "设为当前", "来源版本不可用"]) expect(html).toContain(label);
    expect(html).not.toContain("unavailable-parent");
    expect(html).not.toContain("基于此修改");
    expect(html.match(/0.98765/g)).toHaveLength(1);
    const summary = html.match(/aria-label="标曲摘要">([\s\S]*?)<\/section>/)![1];
    expect(summary).not.toContain("calibration-summary-quality");
    expect(summary).not.toContain("R²");
    expect(summary).not.toContain("范围");
    expect(summary).toContain("calibration-summary-heading");
    expect(summary).toContain("calibration-summary-equation");
    expect(html).toContain("R²</span><strong>0.98765");
    expect(renderDetail({ ...source, isDefault: true })).toContain("基于此修改");
  });
  it("fitted detail folds saved points and preserves blank / parent version information", () => {
    const curve = { ...source, version: 2, parentCurveId: source.id, sourceType: "fitted" as const, points: [{ id: "p", concentration: 0, signal: .12, isBlank: true }] };
    const html = renderDetail(curve, [source, curve]);
    expect(html).toContain("父版本</span><strong>v1");
    expect(html).toContain("标准点数据");
    expect(html).toContain("1 空白");
    expect(html).toContain("calibration-point-details");
    expect(html).not.toContain("<details open");
  });
  it.each(["manual", "fitted"] as const)("new %s creation omits historical/default behavior and duplicate result explanations", (mode) => {
    const html = renderEditor(mode);
    expect(html.match(/class="muted-copy calibration-rules-note"/g)).toHaveLength(1);
    expect(html).toMatch(/calibration-rules-note">[^<]+<\/p><\/main>$/);
    expect(html).toContain(`class="page-title compact-title">${mode === "manual" ? "手动输入参数" : "标准点拟合"}</h1>`);
    expect(html).not.toContain("calibration-version-note");
    for (const forbidden of ["保存后自动成为当前标曲", "原当前标曲转为以往标曲", "历史实验不变", "参数结果", "标准点详情"]) expect(html).not.toContain(forbidden);
    if (mode === "manual") expect(html.match(/<section class="card"/g)).toHaveLength(2);
    else {
      expect(html.match(/<h2>拟合结果/g)).toHaveLength(1);
      expect(html).toContain("拟合图");
      expect(html.match(/class="curve-point-row"/g)).toHaveLength(5);
      expect(html).not.toContain("适用范围");
      expect(html).not.toContain("有效下限");
      expect(html).not.toContain("有效上限");
      expect(html).toContain('class="calibration-add-point" aria-label="添加标准点"');
      expect(html).not.toContain('type="checkbox"');
      expect(html.match(/class="curve-point-column-header"/g)).toHaveLength(1);
      expect(html).toContain('aria-label="标准点 1 浓度"');
      expect(html).toContain('aria-label="标准点 1 吸光度"');
      const oximeHtml = renderEditor("fitted", defaultStandardCurves.find((curve) => curve.type === "oxime")!);
      expect(oximeHtml).toContain('<span>浓度</span><span>相对积分面积</span>');
      expect(oximeHtml).toContain('aria-label="标准点 1 相对积分面积"');
    }
  });
  it("editing has one short versioning hint and the requested title, with no source warning duplication", () => {
    const html = renderEditor("manual", source);
    expect(html).toMatch(/calibration-rules-note">[^<]+<\/p><\/main>$/);
    expect(html).toContain("修改标曲");
    expect(html.match(/历史实验不变/g)).toHaveLength(1);
    expect(html).toContain("保存为新版本");
    expect(html).not.toContain("该标曲已被历史实验引用");
  });
});
