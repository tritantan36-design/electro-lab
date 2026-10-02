import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { InsightCoreSummary } from "@/src/ui/shared/InsightCoreSummary";

describe("core analysis presentation", () => {
  it("omits duplicate coverage and headline in all-material mode", () => {
    const html = renderToStaticMarkup(<InsightCoreSummary summary={{ mode: "all-materials", materialCount: 4, potentialCount: 3, parallelGroupCount: 1, coverageLabel: "4 种材料 · 最佳条件性能排序", bestPotentialLabel: "-1.30 V", feLabel: "FE 12.00% · n=1" }} />);
    expect(html).toBe("");
    expect(html).not.toContain("最佳材料");
    expect(html).not.toContain("FE 12.00%");
    expect(html).not.toContain("-1.30 V");
  });

  it("separates best potential, secondary FE and coverage in single-material mode", () => {
    const html = renderToStaticMarkup(<InsightCoreSummary summary={{ mode: "single-material", materialCount: 1, potentialCount: 3, parallelGroupCount: 1, coverageLabel: "3 个电位 · 1 组平行实验", bestPotentialLabel: "-1.30 V", feLabel: "FE 11.47% ± 3.88% · n=2" }} />);
    expect(html).toContain("<span>最佳电位</span><strong>-1.30 V</strong>");
    expect(html).toContain('class="insight-best-fe"');
    expect(html).toContain('class="insight-core-result-row"');
    expect(html).toContain("FE 11.47% ± 3.88% · n=2");
    expect(html).toContain("3 个电位 · 1 组平行实验");
    expect(html).not.toContain("FE vs");
  });

  it("retains single-point chart and error bars while using one best complete-condition representative per potential", () => {
    const page = readFileSync("src/ui/pages/InsightsPage.tsx", "utf8");
    expect(page).toContain("viewModel.chartSeries.feByPotential.length ? (");
    expect(page).not.toContain("viewModel.chartSeries.feByPotential.length > 1");
    expect(page).toContain('<Scatter data={viewModel.potentialExperiments.map((point) => point.best)}');
    expect(page).toContain('<ErrorBar dataKey="sd"');
    expect(page).not.toContain("暂无趋势");
  });
});
