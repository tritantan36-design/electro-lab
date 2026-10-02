import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { FilterChip } from "@/src/ui/shared/FilterChip";
import { CurveSummary } from "@/src/ui/shared/CurveSummary";
import { MaterialFilter } from "@/src/components/filters/MaterialFilter";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { ConfirmSheet, SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("shared UI consistency", () => {
  it("keeps contextual overview at three columns without dividers and with secondary-row typography", () => {
    const css = source("app/globals.css");
    const summary = css.slice(css.indexOf(".insights-summary-card {"), css.indexOf(".chart-box {"));
    expect(css).toMatch(/\.insights-summary-metrics\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
    expect(css).toMatch(/\.insights-summary-cell\s*\{[^}]*min-width: 0;[^}]*padding-inline-start: clamp\(12px, 3vw, 20px\);/);
    expect(summary).not.toContain("border-right:");
    expect(summary).not.toContain("border-bottom:");
    expect(css).toMatch(/\.insights-summary-cell:nth-child\(n \+ 4\) strong\s*\{[^}]*font-size: 16px;/);
    expect(source("src/ui/pages/InsightsPage.tsx")).toContain("{metric.unit ? <small>{metric.unit}</small> : null}");
  });
  it("shares content-fit shells with a separate body for compact, list and confirmation sheets", () => {
    const html = renderToStaticMarkup(<BottomSheet title="测试" onClose={() => {}}><p>短内容</p></BottomSheet>);
    expect(html).toContain("sheet-compact");
    expect(html).toContain('class="sheet-header"');
    expect(html).toContain('class="sheet-body ');
    expect(html).toContain('class="sheet-close"');
    const confirm = renderToStaticMarkup(<ConfirmSheet title="确认" message="测试" confirmText="执行" onConfirm={() => {}} onCancel={() => {}} />);
    expect(confirm).toContain("sheet-compact confirm-sheet");
    expect(confirm).toContain('aria-label="取消"');
    const list = renderToStaticMarkup(<SingleSelectSheet title="电解液" options={[{value:"all",label:"全部电解液"}]} value="all" onSelect={() => {}} onClose={() => {}} hideSelectionIndicator rowClassName="electrolyte-option-row" copyClassName="select-row-copy" />);
    expect(list).toContain("sheet-list");
    expect(list).toContain("electrolyte-option-row active");
    expect(list).not.toContain("select-check");
    const css = source("app/globals.css");
    expect(css).toMatch(/\.sheet-body\s*\{[^}]*min-height: 0;[^}]*overflow-y: auto;[^}]*22px \+ var\(--app-bottom-safe-space\)/);
    expect(css).toMatch(/\.sheet-list\s*\{[^}]*78dvh/);
    expect(css).toMatch(/\.sheet-close\s*\{[^}]*width: 44px;[^}]*height: 44px;/);
  });
  it("keeps electrolyte overflow inside single-line text rather than increasing row height", () => {
    const css = source("app/globals.css");
    expect(css).toMatch(/\.electrolyte-option-row strong,\s*\.electrolyte-option-row em\s*\{[^}]*white-space: nowrap;[^}]*overflow-x: auto;[^}]*scrollbar-width: none;/);
    expect(css).toMatch(/\.electrolyte-option-row strong\s*\{[^}]*font-size: 13px;[^}]*font-weight: 650;/);
    expect(css).toMatch(/\.select-list\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.bottom-sheet\s*\{[^}]*min-width: 0;/);
    expect(source("src/components/filters/MaterialFilter.tsx")).toContain('<BottomSheet title="选择材料"');
    expect(source("src/ui/pages/CalculatePage.tsx")).not.toContain('className="sheet-backdrop"');
  });
  it("moves the whole calculate input area without changing row or touch heights", () => {
    const css = source("app/globals.css");
    expect(css).toMatch(/\.calculate-page\s*\{[^}]*--page-header-content-gap: 8px;/);
    expect(css).toMatch(/\.calculate-page > \.compact-input-card\s*\{[^}]*padding-top: 4px;/);
    expect(css).toMatch(/\.compact-input-card > \.form-list > \.form-row\s*\{[^}]*min-height: 56px;/);
    expect(css).toMatch(/\.detection-action\s*\{[^}]*min-height: 44px;/);
  });
  it("limits ranking details to saved conditions, highlighting only the expanded item", () => {
    const page = source("src/ui/pages/InsightsPage.tsx");
    const ranking = page.slice(page.indexOf("function MaterialPerformanceRanking("), page.indexOf("function ComparisonContext("));
    expect(ranking).not.toContain("当前筛选范围内最佳条件");
    expect(ranking).toContain("Mean FE");
    expect(ranking).toContain("replicateCount");
    expect(ranking).not.toContain('item.rank === 1 ? "best" : ""');
    expect(ranking).toContain("aria-expanded={expanded}");
    expect(ranking).not.toContain("最佳完整条件");
    expect(ranking).toContain('row.label === "电位" || row.label === "电解液 / 反应物条件"');
    expect(ranking).toContain('? "电解液" : row.label');
    expect(ranking).not.toContain('? "电解液 / 反应物"');
    expect(page).not.toContain("种电解液条件");
    expect(ranking).toContain("formatNumber(item.meanFE, 2)");
    const css = source("app/globals.css");
    expect(css).toMatch(/\.material-ranking-summary\s*\{[^}]*border-radius: 0;[^}]*background: var\(--card\);/);
    expect(css).not.toContain(".material-ranking-item.active .material-ranking-summary");
  });
  it("renders material and ordinary neutral filters through the same primitive", () => {
    const chip = renderToStaticMarkup(<FilterChip label="全部材料" onClick={() => {}} />);
    const material = renderToStaticMarkup(<MaterialFilter materials={[]} value="" onChange={() => {}} onClear={() => {}} />);
    expect(material).toBe(chip);
    for (const page of ["InsightsPage", "RecordsPage"]) {
      const text = source(`src/ui/pages/${page}.tsx`);
      expect(text).toContain('@/src/ui/shared/FilterChip');
      expect(text).not.toContain("function FilterChip(");
    }
  });
  it("retains active and clear affordances", () => {
    const html = renderToStaticMarkup(<FilterChip label="材料A" active onClick={() => {}} onClear={() => {}} />);
    expect(html).toContain("active");
    expect(html).toContain("lucide-x");
  });
  it("renders equation and R2 as independent levels including unknown R2", () => {
    const html = renderToStaticMarkup(<CurveSummary description="A = 0.27512C + 0.01197 · R² 0.99997" />);
    expect(html).toContain('class="curve-equation"');
    expect(html).toContain('class="curve-r-squared">R² = 0.99997</small>');
    expect(html).not.toContain(" · R²");
    expect(renderToStaticMarkup(<CurveSummary description="A = 1C + 0 · R² —" />)).toContain("R² = —");
    expect(renderToStaticMarkup(<CurveSummary description="请选择标曲" />)).not.toContain("R²");
  });
  it("keeps detection actions below the shared primary row and removes duplicate peak divider", () => {
    const page = source("src/ui/pages/CalculatePage.tsx");
    const css = source("app/globals.css");
    expect(page).toContain('className="detection-input-actions"');
    expect(css).toMatch(/\.detection-action\s*\{[^}]*font-size: 12px;/);
    expect(css).toMatch(/\.detection-action\s*\{[^}]*font-weight: 850;/);
    expect(css).toMatch(/\.inline-link,\s*\.link-action\s*\{[^}]*font-weight: 850;/);
    expect(page).not.toContain('className="form-label signal-label"');
    expect(page).not.toContain("inline-remove");
    expect(css).toMatch(/\.compact-input-card \.signal-row\s*\{[^}]*border-top: 0;/);
    expect(css).toMatch(/\.app-topbar\s*\{[^}]*align-items: center;/);
    expect(css).toMatch(/\.current-curve-row \.curve-r-squared\s*\{[^}]*white-space: nowrap;/);
    expect(page).toContain('filter((module) => module.key !== "common")');
    expect(page.indexOf('filter((module) => module.key !== "common")')).toBeLessThan(page.indexOf('filter((module) => module.key === "common")'));
  });
});
