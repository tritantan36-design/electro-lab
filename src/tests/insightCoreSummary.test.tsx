import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { InsightCoreSummary } from "@/src/ui/shared/InsightCoreSummary";
import { InsightSectionTitle } from "@/src/ui/shared/InsightSectionTitle";
import { MaterialPerformanceRanking } from "@/src/ui/pages/InsightsPage";

describe("core analysis presentation", () => {
  it("omits duplicate coverage and headline in all-material mode", () => {
    const html = renderToStaticMarkup(<InsightCoreSummary summary={{ mode: "all-materials", materialCount: 4, potentialCount: 3, parallelGroupCount: 1, coverageLabel: "4 种材料 · 最佳条件性能排序", bestPotentialLabel: "-1.30 V", feLabel: "FE 12.00% · n=1" }} />);
    expect(html).toBe("");
    expect(html).not.toContain("最佳材料");
    expect(html).not.toContain("FE 12.00%");
    expect(html).not.toContain("-1.30 V");
  });

  it("retains supplied best potential and FE but removes the whole coverage row in single-material mode", () => {
    const html = renderToStaticMarkup(<InsightCoreSummary summary={{ mode: "single-material", materialCount: 1, potentialCount: 3, parallelGroupCount: 1, coverageLabel: "3 个电位 · 1 组平行实验", bestPotentialLabel: "-1.30 V", feLabel: "FE 11.47% ± 3.88% · n=2" }} />);
    expect(html).toContain("<span>最佳电位</span><strong>-1.30 V</strong>");
    expect(html).toContain('class="insight-best-fe"');
    expect(html).toContain('class="insight-core-result-row"');
    expect(html).toContain("FE 11.47% ± 3.88% · n=2");
    expect(html).not.toContain("3 个电位");
    expect(html).not.toContain("insight-core-coverage");
    expect(html).not.toContain("FE vs");
  });

  it("does not substitute auxiliary coverage when no parallel experiments exist", () => {
    const html = renderToStaticMarkup(<InsightCoreSummary summary={{ mode: "single-material", materialCount: 1, potentialCount: 3, parallelGroupCount: 0, coverageLabel: "3 个电位 · 暂无平行实验", bestPotentialLabel: "-1.30 V", feLabel: "FE 14.21% · n=1" }} />);
    expect(html).toContain("FE 14.21% · n=1");
    expect(html).not.toContain("暂无平行实验"); expect(html).not.toContain("3 个电位");
  });

  it("places the ranking heading inside its sole card and shares Level B typography", () => {
    const html = renderToStaticMarkup(<MaterialPerformanceRanking items={[{ rank: 1, material: "BiCe-CNT", bestPotential: -1.3, meanFE: 28.66, sdFE: null, replicateCount: 1, recordIds: [], rawRecords: [], conditionRows: [] }]} expandedMaterial={null} onToggle={() => {}} onOpenRecord={() => {}} />);
    expect(html.indexOf('class="card material-ranking-card"')).toBeLessThan(html.indexOf("核心分析"));
    expect(html).toContain(renderToStaticMarkup(<InsightSectionTitle>核心分析</InsightSectionTitle>));
    expect(html).toContain("BiCe-CNT"); expect(html).toContain("28.66%");
    expect(html).toContain('aria-expanded="false"');
    expect((html.match(/class="card /g) ?? []).length).toBe(1);
    const page = readFileSync("src/ui/pages/InsightsPage.tsx", "utf8");
    expect(page).toContain("<InsightSectionTitle>电解液对比</InsightSectionTitle>");
    expect(page).toContain("<InsightSectionTitle>数据概览</InsightSectionTitle>");
    expect(page).not.toContain("各电位实验"); expect(page).not.toContain("insight-core-intro");
  });

  it("retains single-point chart and error bars while using one best complete-condition representative per potential", () => {
    const page = readFileSync("src/ui/pages/InsightsPage.tsx", "utf8");
    expect(page).toContain("viewModel.chartSeries.feByPotential.length ? (");
    expect(page).not.toContain("viewModel.chartSeries.feByPotential.length > 1");
    expect(page).toContain("<FePotentialChart");
    expect(page).toContain("points: viewModel.potentialExperiments.map(point => point.best)");
    const chart = readFileSync("src/ui/shared/FePotentialChart.tsx", "utf8");
    expect(chart).toContain('<ErrorBar dataKey="sd"');
    expect(chart).toContain('<XAxis type="number"');
    expect(chart).toContain('data={item.points}');
    expect(page).not.toContain("暂无趋势");
  });
});
