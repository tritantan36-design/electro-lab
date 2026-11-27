import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import { buildCalculateViewModel } from "@/src/viewmodels/calculateViewModel";
import { evaluateFeReliability, readFeRangeThreshold, saveFeRangeThreshold, FE_RANGE_PREFERENCE_KEY } from "@/src/features/experiments/reliability";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { calculateAmmoniaAdditionalAnalyte, enableAdditionalAnalyteInput } from "@/src/calculations/additionalAnalytes";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { resolveCalculationCurve } from "@/src/features/standardCurves/curves";
import { FormulaCard, AdvancedParameterEditorSheet } from "@/src/ui/pages/CalculatePage";
import { buildCalculateAdvancedInputPatch } from "@/src/hooks/useCalculatePageState";
import { experimentInput, insightFixture, insightFixtures, oximeTemplate, oximeCurve } from "./fixtures/phase7eData";

afterEach(() => vi.unstubAllGlobals());
function insights(material = "A") { return buildInsightsViewModel({ records: insightFixtures(), templates: defaultTemplates, filters: { catalystName: material, reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "" } }); }
describe("Phase 7E product selectors and scientific boundaries", () => {
  it("one potential selects highest complete-group Mean FE, not max single FE, and exposes accurate best/all IDs", () => {
    const model = insights(); const point = model.potentialExperiments[0];
    expect(point.best.mean).toBe(65); expect(point.best.count).toBe(2);
    expect(point.best.rawRecords.map((row) => row.id)).toEqual(["c", "d"]);
    expect(point.allRecords.map((row) => row.id)).toEqual(["a", "b", "c", "d"]);
    expect(model).not.toHaveProperty("calendarRecordGroups");
  });
  it("electrolyte and all-material IDs belong to their best complete conditions", () => {
    const model = insights();
    expect(model.electrolyteComparison?.groups[0].rows[0]).toMatchObject({ meanFe: 65, recordIds: ["c", "d"], n: 2 });
    const changed = insightFixtures(); changed[1].durationSeconds = 7200;
    const split = buildInsightsViewModel({ records: changed, templates: defaultTemplates, filters: { catalystName: "A", reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "" } });
    expect(split.electrolyteComparison?.groups[0].rows[0]).toMatchObject({ meanFe: 80, recordIds: ["b"], allRecordIds: ["a", "b"], n: 1 });
    expect(insights("").materialRanking.map((row) => row.recordIds)).toEqual([["c", "d"], ["e"]]);
  });
  it.each([["no2-to-oxime", "no2-to-nh3", 6], ["no3-to-oxime", "no3-to-nh3", 8]] as const)("supports NH3 detection for %s with corresponding %s parameters", (id, ammoniaId, electrons) => {
    const template = defaultTemplates.find((item) => item.id === id)!;
    const ammoniaTemplate = defaultTemplates.find((item) => item.id === ammoniaId)!;
    const additional = enableAdditionalAnalyteInput({ current: undefined, analyte: "ammonia", dilutionFactor: 1 });
    const result = calculateAmmoniaAdditionalAnalyte({ input: { ...additional[0], signalValues: [0.4] }, experimentInput, experimentTemplate: template, ammoniaTemplate, curve: defaultStandardCurves.find((item) => item.type === "ammonia")! });
    expect(result.electronNumber).toBe(electrons); expect(result.result).toBeDefined();
    const model = buildCalculateViewModel({ input: { ...experimentInput, additionalAnalytes: undefined }, template, curve: oximeCurve, result: null, resultSummary: null, calculationError: null, nitrite: null, nitriteCurve: null });
    expect(model.canAddAmmoniaDetection).toBe(true);
  });
  it("two peak rows use supplied real formulas and exact historical ID patch; missing peak has no fallback", () => {
    const historical = { ...oximeCurve, id: "historical", slope: 0.12345, name: "historical", isDefault: false, isActive: true };
    expect(resolveCalculationCurve([oximeCurve, historical], "oxime", historical.id)?.id).toBe(historical.id);
    expect(buildCalculateAdvancedInputPatch("primary", { curveId: historical.id, dilutionFactor: null }, experimentInput, oximeTemplate)).toEqual({ standardCurveId: historical.id });
    expect(resolveCalculationCurve([historical], "oxime", undefined, "1.95")).toBeNull();
    const html = renderToStaticMarkup(<AdvancedParameterEditorSheet module="primary" title="肟" draft={{ curveId: historical.id, dilutionFactor: null }} curveSummary="" showDilution={false} onCancel={() => {}} onSave={() => {}} onSetDilution={() => {}} onOpenCurveSelector={() => {}} peakCurves={[{ peak: "1.35", description: "I = 0.12345C · R² 0.9", selected: true, onSelect: () => {} }, { peak: "1.95", description: "暂无可用标曲", selected: false, onSelect: () => {} }]} />);
    expect(html).toContain("0.12345"); expect(html).toContain("1.95 ppm"); expect(html).toContain("暂无可用标曲");
  });
  it("formula flow is SVG/HTML presentation with correct units and product-specific dilution", () => {
    const oxime = renderToStaticMarkup(<FormulaCard template={oximeTemplate} />);
    const ammonia = renderToStaticMarkup(<FormulaCard template={defaultTemplates[0]} />);
    expect(oxime).toContain("<svg"); expect(oxime).toContain("<sub>0</sub>"); expect(oxime).toContain("不应用稀释倍数");
    expect(ammonia).toContain("mg-N/L"); expect(ammonia).toContain("× D");
    const source = readFileSync("src/ui/pages/CalculatePage.tsx", "utf8").split("export function FormulaCard")[1].split("export function AdvancedParameterEditorSheet")[0];
    expect(source).not.toMatch(/calculateExperiment|eval\(|new Function/);
  });
  it("detail uses historical curve, conditions and stored results; no mutation/recalculation", () => {
    const record = insightFixture("detail", 65); const before = JSON.stringify(record);
    record.replicateResults = [60, 70].map((fe, index) => ({ index: index + 1, signalValue: record.signalValues![0], result: { ...record.resultSnapshot!, faradaicEfficiencyPercent: fe } }));
    const saved = JSON.stringify(record); const model = buildRecordDetailViewModel(record, [record]);
    expect(model.metaRows.some((row) => row.label === "相对积分")).toBe(false);
    expect(model.traceability.rows.find((row) => row.label === "实际使用标曲")?.value).toBe(oximeCurve.name);
    expect(model.scientificIssues).toEqual([]);
    expect(model.analyteSections[0].resultRows[0].value).toContain("65");
    expect(JSON.stringify(record)).toBe(saved); expect(before).not.toBe(saved);
    expect(model.parallel.grouped).toBe(false);
  });
});
describe("record information hierarchy contracts", () => {
  it("record card internal CSS remains frozen while external gaps are compact", () => {
    const css = readFileSync("app/globals.css", "utf8").replace(/\r/g, "");
    const block = css.slice(css.indexOf(".record-card {"), css.indexOf(".button-row {", css.indexOf(".record-card {"))).trim();
    expect(block).toBe(readFileSync("src/tests/fixtures/frozenRecordCard.css", "utf8").replace(/\r/g, "").trim());
    expect(css).toContain(".records-page { --page-stack-gap: 12px; gap: var(--page-stack-gap); }");
    expect(css).toContain(".records-page .records-filter-grid { gap: 7px; }");
  });
  it("detail has merged sections and compact disclosures", () => {
    const page = readFileSync("src/ui/pages/RecordDetailPage.tsx", "utf8");
    for (const title of ["实验条件", "检测与结果", "实验平行", "计算与追溯", "高级追溯", "修订历史"]) expect(page).toContain(title);
    expect(page).not.toContain(">原始数据<");
    expect(page).not.toContain(">计算追溯<");
    expect(page).toContain('className="card detail-disclosure"');
    expect(page).toContain("section.measurementRows");
    expect(page).toContain("section.resultRows");
  });
});
describe("FE range reliability", () => {
  it("n=1 is unassessed", () => { expect(evaluateFeReliability([8.12], 2).state).toBe("unassessed"); });
  it("8.12/6.78 produces 1.34 percentage points", () => { expect(evaluateFeReliability([8.12, 6.78], 2).range).toBeCloseTo(1.34); });
  it.each([[1.34, "normal"], [2, "normal"], [1, "needsReview"]] as const)("threshold %s yields %s, including equality", (threshold, state) => { expect(evaluateFeReliability([8.12, 6.78], threshold).state).toBe(state); });
  it("3+ samples max-min and order independence", () => { expect(evaluateFeReliability([8, 6, 7], 2)).toEqual(evaluateFeReliability([7, 8, 6], 2)); });
  it("scientific anomalies/invalid values/errors outrank a small range", () => {
    expect(evaluateFeReliability([8, 8], 2, ["SIGNAL_OUT_OF_RANGE"]).state).toBe("needsReview");
    expect(evaluateFeReliability([101], 2).state).toBe("needsReview");
    expect(evaluateFeReliability([8, NaN], 2).state).toBe("needsReview");
    expect(evaluateFeReliability([], 2, [], "missing curve").state).toBe("needsReview");
  });
  it("new safe preference is independent of legacy RSD and handles unavailable storage", () => {
    const settings = new Map([["replicateRsdWarningPercent", "10"]]);
    vi.stubGlobal("window", { localStorage: { getItem: (key: string) => settings.get(key) ?? null, setItem: (key: string, value: string) => settings.set(key, value) } });
    expect(readFeRangeThreshold()).toBe(2); expect(saveFeRangeThreshold(1.5)).toBe(true); expect(settings.get(FE_RANGE_PREFERENCE_KEY)).toBe("1.5");
    expect(settings.get("replicateRsdWarningPercent")).toBe("10"); expect(readFeRangeThreshold()).toBe(1.5); expect(saveFeRangeThreshold(-1)).toBe(false);
    vi.stubGlobal("window", { get localStorage() { throw Error("denied"); } });
    expect(readFeRangeThreshold()).toBe(2); expect(saveFeRangeThreshold(2)).toBe(false);
  });
  it("new calculations no longer use raw-signal RSD to flag reliability", () => {
    const c = calculateExperimentReplicates({ input: { ...experimentInput, chargeC: 1000000, signalValues: [0.02, 0.04] }, template: { ...oximeTemplate, replicateRsdWarningPercent: 0.01 }, standardCurve: oximeCurve })!;
    expect(c.signalStatistics.rsdPercent).toBeGreaterThan(0.01);
    expect(c.result.anomalyFlags).not.toContain("RSD_OVER_THRESHOLD");
    expect(c.result.anomalyFlags).not.toContain("PARALLEL_VARIATION");
  });
});
