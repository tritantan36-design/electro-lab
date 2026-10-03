import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ExpandedConditionRows, ExperimentRows, MaterialPerformanceRanking } from "@/src/ui/pages/InsightsPage";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { defaultTemplates } from "@/src/features/templates/templates";
import { insightFixture, insightFixtures, oximeTemplate } from "./fixtures/phase7eData";

describe("Insights expanded experiment display contract", () => {
  it("shows only four saved condition fields without a parallel-count row, keeping existing group n", () => {
    const records = insightFixtures();
    const before = JSON.stringify(records);
    const model = buildInsightsViewModel({ records, templates: defaultTemplates, filters: { catalystName: "A", reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "" } });
    const { best, allRecords } = model.potentialExperiments[0];
    expect(best.count).toBe(2);
    expect(allRecords).toHaveLength(4);
    const html = renderToStaticMarkup(<ExpandedConditionRows rows={best.conditionRows} records={records.filter((r) => best.recordIds.includes(r.id))} />);
    const labels = ["电位", "电解液", "库伦量", "测试时间"];
    labels.forEach((label, i) => { expect(html).toContain(label); if (i) expect(html.indexOf(label)).toBeGreaterThan(html.indexOf(labels[i - 1])); });
    expect(html).toContain("100 C"); expect(html).toContain("3600 s");
    expect(html).not.toContain("平行样数量");
    for (const text of ["Mean FE", "n=", "电解液体积", "电极面积"]) expect(html).not.toContain(text);
    expect(JSON.stringify(records)).toBe(before);
  });
  it("missing or invalid saved measurements are explicit and never inferred from snapshots", () => {
    const record = insightFixture("missing", 20);
    const missing = { ...record, chargeC: undefined, durationSeconds: undefined } as unknown as typeof record;
    const html = renderToStaticMarkup(<ExpandedConditionRows rows={[]} records={[missing]} />);
    expect(html).toContain("库伦量</span><strong>—</strong>");
    expect(html).toContain("测试时间</span><strong>—</strong>");
    expect(html).not.toContain("100 C"); expect(html).not.toContain("3600 s");
    expect(html).not.toContain("undefined");
  });
  it("does not invent a single charge or average for differing measured charges in one group", () => {
    const a = insightFixture("a", 20), b = { ...insightFixture("b", 30), chargeC: 200 };
    const html = renderToStaticMarkup(<ExpandedConditionRows rows={[]} records={[a, b]} />);
    expect(html).toContain("100 C / 200 C"); expect(html).not.toContain("150 C");
  });
  it("record links contain date, FE and chevron but no potential", () => {
    const html = renderToStaticMarkup(<ExperimentRows records={[{ id: "same-id", dateLabel: "09/30 11:07", materialLabel: "A", potentialLabel: "-1.3 V", valueLabel: "14.21%" }]} onOpenRecord={() => {}} />);
    expect(html).toContain("对应实验（1）"); expect(html).toContain("09/30 11:07");
    expect(html).toContain("14.21%"); expect(html).toContain("lucide-chevron-right");
    expect(html).toContain('data-record-id="same-id"'); expect(html).not.toContain("-1.3 V");
  });
  it("material ranking uses the same fields and no duplicated Mean FE", () => {
    const records = insightFixtures();
    const model = buildInsightsViewModel({ records, templates: defaultTemplates, filters: { catalystName: "", reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "" } });
    const html = renderToStaticMarkup(<MaterialPerformanceRanking items={model.materialRanking} sourceRecords={records} expandedMaterial="A" onToggle={() => {}} onOpenRecord={() => {}} />);
    expect(html).toContain("库伦量"); expect(html).toContain("测试时间");
    expect(html).not.toContain("平行样数量");
    expect(html).toContain("对应实验（2）"); expect(html).not.toContain("Mean FE"); expect(html.replace(/<[^>]*>/g, "")).not.toContain("n=");
  });
});
