import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import { AdditionalDetectionAction, DetectionInputPanel, ResultCard } from "@/src/ui/pages/CalculatePage";
import { DetectionResultSection } from "@/src/ui/pages/RecordDetailPage";
import { MaterialPerformanceRanking } from "@/src/ui/pages/InsightsPage";
import { ExpandableListRow } from "@/src/ui/shared/ExpandableListRow";
import { buildCalculateViewModel } from "@/src/viewmodels/calculateViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { calculateExperimentReplicates, signalStatistics } from "@/src/calculations/replicates";
import { calculateNitriteByproduct } from "@/src/calculations/nitriteByproduct";
import { calculateAmmoniaAdditionalAnalyte } from "@/src/calculations/additionalAnalytes";
import { evaluateFeReliability } from "@/src/features/experiments/reliability";
import { defaultTemplates, defaultStandardCurves } from "@/src/features/templates/templates";
import type { ExperimentRecord, ReactionTemplate, NitriteByproductReplicateResult } from "@/src/types/domain";
import { experimentInput, insightFixture, insightFixtures, oximeTemplate } from "./fixtures/phase7eData";

type Lab = ComponentProps<typeof DetectionInputPanel>["lab"];
const reactionIds = ["no2-to-oxime", "no3-to-oxime", "no2-to-nh3", "no3-to-nh3"];
function setup(id: string, values = [0.3]) {
  const template = defaultTemplates.find((item) => item.id === id)!;
  const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
  const input = { ...experimentInput, reactionTemplateId: id, signalValues: values };
  const lab = { template, input, curve, curves: defaultStandardCurves, ammoniaTemplate: defaultTemplates.find((item) => item.id === "no2-to-nh3")!, updateInput: () => {} } as unknown as Lab;
  const model = buildCalculateViewModel({ template, input, curve, result: null, resultSummary: null, calculationError: null, nitrite: null, nitriteCurve: null });
  return { template, curve, input, lab, model };
}
function recordFor(template: ReactionTemplate): ExperimentRecord {
  const { input, curve } = setup(template.id, [0.3, 0.4]);
  const calc = calculateExperimentReplicates({ template, input, standardCurve: curve })!;
  return { ...insightFixture("consistency", 60), reactionTemplateId: template.id,
    inputSnapshot: input, parameterSnapshot: { template, standardCurve: curve }, signalType: template.signalType,
    signalValues: input.signalValues, replicateResults: calc.replicateResults, resultSummary: calc.resultSummary, resultSnapshot: calc.result };
}
const css = readFileSync("app/globals.css", "utf8").replace(/\r/g, "");

describe("Phase 7E supplement shared detection actions", () => {
  it.each(reactionIds)("%s places parallel and business-allowed additional action at the same bottom location", (id) => {
    const { model, lab } = setup(id);
    const html = renderToStaticMarkup(<DetectionInputPanel section={model.detectionSections[0]} lab={lab} onToast={() => {}} additionalAction={<AdditionalDetectionAction viewModel={model} lab={lab} />} />);
    const actions = html.split('class="detection-input-actions"')[1];
    expect(actions).toContain("＋平行检测");
    if (id.includes("oxime")) expect(actions).toContain("＋NH₃ 检测");
    else if (id === "no3-to-nh3") expect(actions).toContain("＋NO₂⁻ 检测");
    else { expect(actions).not.toContain("NH₃ 检测"); expect(actions).not.toContain("NO₂⁻ 检测"); }
    expect(html).not.toContain("inline-add-row");
    expect(html).not.toContain("replicate-count");
    expect(actions).not.toContain("inline-link");
  });
  it.each(reactionIds)("%s replaces bottom parallel action with count, never the signal row", (id) => {
    const { model, lab } = setup(id, [0.3, 0.4]);
    const html = renderToStaticMarkup(<DetectionInputPanel section={model.detectionSections[0]} lab={lab} onToast={() => {}} />);
    expect(html.split('class="detection-input-actions"')[0]).not.toContain("个平行样");
    expect(html.split('class="detection-input-actions"')[1]).toContain("2 个平行样");
    expect(html).not.toContain("＋平行检测");
  });
  it.each(["nitrite", "ammonia"] as const)("%s uses the same bottom count and removal action", (key) => {
    const { model, lab } = setup("no3-to-nh3", [0.3, 0.4]);
    const html = renderToStaticMarkup(<DetectionInputPanel section={{ ...model.detectionSections[0], key, removable: true }} lab={lab} onToast={() => {}} />);
    expect(html.split('class="detection-input-actions"')[1]).toContain("2 个平行样");
    expect(html).toContain('class="detection-action danger"');
    expect(html).not.toContain("replicate-count");
  });
  it.each(["primary", "ammonia", "nitrite"] as const)("%s summary omits range explanation without losing needs-review state", (key) => {
    const reliability = evaluateFeReliability([6, 9], 2);
    const html = renderToStaticMarkup(<ResultCard viewModel={{ hasResult: true, emptyMessage: "", needsReview: true, reliabilityLabel: "需检查",
      sections: [{ key, label: key, replicateCount: 2, feLabel: "FE", feValue: "7.50%", yieldLabel: "Yield", yieldValue: "2.00", yieldUnit: "mg", reliability }],
      anomalies: [{ flag: "PARALLEL_VARIATION", title: "FE 极差", description: "FE 极差", checks: "FE 极差" }] }} />);
    expect(html).toContain("需检查"); expect(html).toContain("7.50%"); expect(html).toContain("n = 2");
    expect(html).not.toContain("FE 极差"); expect(html).not.toContain("允许最大");
    expect(reliability.needsReview).toBe(true);
  });
});

describe("Phase 7E supplement stored individual results and common aggregate hierarchy", () => {
  const oxime = recordFor(oximeTemplate);
  oxime.additionalAnalytes = [calculateAmmoniaAdditionalAnalyte({ input: { analyte: "ammonia", enabled: true, signalValues: [0.3, 0.4], dilutionFactor: 1 },
    experimentInput: oxime.inputSnapshot, experimentTemplate: oximeTemplate, ammoniaTemplate: defaultTemplates.find((item) => item.id === "no2-to-nh3")!,
    curve: defaultStandardCurves.find((item) => item.type === "ammonia")! })];
  const ammonia = recordFor(defaultTemplates.find((item) => item.id === "no3-to-nh3")!);
  ammonia.nitriteByproduct = calculateNitriteByproduct({ signalValues: [0.3, 0.4], signalStatistics: signalStatistics([0.3, 0.4]), chargeC: ammonia.chargeC,
    template: ammonia.parameterSnapshot.template, curve: defaultStandardCurves.find((item) => item.type === "nitrite")!, dilutionFactor: 1 });
  const sections = [...buildRecordDetailViewModel(oxime).analyteSections, ...buildRecordDetailViewModel(ammonia).analyteSections];
  it.each(sections)("stored $title detection has no redundant title and exactly one aggregate boundary", (section) => {
    const html = renderToStaticMarkup(<DetectionResultSection section={section} />);
    expect(html).not.toContain("<h3>"); expect(html).not.toContain("汇总结果");
    expect((html.match(/role="separator"/g) ?? []).length).toBe(1);
    expect(html).toContain("原始检测值"); expect(html).toContain("单次 FE"); expect(html).toContain("单次 Yield");
    expect(html.indexOf("单次 FE")).toBeLessThan(html.indexOf('role="separator"'));
    expect(html.indexOf('role="separator"')).toBeLessThan(html.indexOf("可靠性（当前规则）"));
    expect(html).toContain("FE 极差"); expect(html).toContain("允许最大极差（当前设置）");
    expect(section.measurementRows[0].yieldValue).not.toContain("undefined");
  });
  it("legacy NO2 missing single yield is explicit and never inferred or rewritten", () => {
    const legacy = structuredClone(ammonia);
    const detection = legacy.nitriteByproduct!.replicateResults![0] as Partial<NitriteByproductReplicateResult>;
    delete detection.yieldRate; delete detection.yieldUnit;
    const before = JSON.stringify(legacy);
    const section = buildRecordDetailViewModel(legacy).analyteSections.find((item) => item.key === "no2")!;
    expect(section.measurementRows[0].yieldValue).toBe("未记录");
    expect(renderToStaticMarkup(<DetectionResultSection section={section} />)).not.toContain("undefined");
    expect(JSON.stringify(legacy)).toBe(before);
  });
  it("building current detail never changes the stored record", () => {
    const before = JSON.stringify(ammonia); buildRecordDetailViewModel(ammonia);
    expect(JSON.stringify(ammonia)).toBe(before);
  });
});

describe("Phase 7E supplement shared lists and frozen internal spacing", () => {
  const model = buildInsightsViewModel({ records: insightFixtures(), templates: defaultTemplates, filters: { catalystName: "", reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "" } });
  it("ranking is unselected by default, only expanded entry is selected, and has no extra condition heading", () => {
    const defaults = renderToStaticMarkup(<MaterialPerformanceRanking items={model.materialRanking} expandedMaterial={null} onToggle={() => {}} onOpenRecord={() => {}} />);
    expect(defaults).not.toContain('aria-expanded="true"'); expect(defaults).not.toContain('summary best');
    const expanded = renderToStaticMarkup(<MaterialPerformanceRanking items={model.materialRanking} expandedMaterial="A" onToggle={() => {}} onOpenRecord={() => {}} />);
    expect((expanded.match(/aria-expanded="true"/g) ?? []).length).toBe(1);
    expect(expanded).not.toContain("最佳完整条件");
    expect(expanded).toContain('data-record-id="c"'); expect(expanded).toContain('data-record-id="d"');
    expect(expanded).not.toContain('data-record-id="b"');
  });
  it("potential keeps only best representative at top level and other conditions with exact IDs", () => {
    const point = model.potentialExperiments[0];
    expect(point.best.mean).toBe(65); expect(point.otherConditions).toHaveLength(2); // all materials here: KOH A and NaOH B
    expect(point.otherConditions.flatMap((item) => item.recordIds).sort()).toEqual(["a", "b", "e"]);
  });
  it("shared disclosure and row lists have one owner for dividers and expanded-only highlight", () => {
    const html = renderToStaticMarkup(<ExpandableListRow open={false} onToggle={() => {}} summary="row"><span>details</span></ExpandableListRow>);
    expect(html).toContain('class="selectable-list-summary"'); expect(html).not.toContain('open=""');
    expect(css).toContain(".divider-list > :not(:first-child) { border-top: 1px solid var(--line); }");
    expect(css).toContain('.selectable-list-summary[aria-expanded="true"] { background: var(--accent-soft); }');
    for (const selector of [".electrolyte-comparison-row", ".insight-raw-record-row", ".replicate-detail-row", ".revision-row"]) {
      const block = css.split(selector + " {")[1].split("}")[0];
      expect(block).not.toContain("border-bottom"); expect(block).not.toContain("border-top");
    }
    expect(css).not.toContain(".material-ranking-summary.best");
  });
  it("only count-adjacent external gaps reduce 12.5%; record card block stays byte-identical", () => {
    expect(css).toContain(".records-page .record-count { margin-block: -1.5px; }");
    const block = css.slice(css.indexOf(".record-card {"), css.indexOf(".button-row {", css.indexOf(".record-card {"))).trim();
    expect(block).toBe(readFileSync("src/tests/fixtures/frozenRecordCard.css", "utf8").replace(/\r/g, "").trim());
  });
});
