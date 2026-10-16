import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { experimentReferenceModules, type ExperimentReferenceContent } from "@/src/features/experiment-reference/experimentReferenceData";
import { ExperimentQuickReferencePage } from "@/src/ui/settings/experiment-reference/ExperimentQuickReferencePage";
import { initialSettingsPageUiState, settingsPageUiReducer } from "@/src/hooks/useSettingsPageState";

const [calibration, detection, sample, protocol]: readonly ExperimentReferenceContent[] = experimentReferenceModules;
const rows = (content: ExperimentReferenceContent) => content.sections.flatMap(section => section.rows ?? []);

describe("owner supplied experiment quick reference content", () => {
  it("defines exactly four ordered read-only modules", () => {
    expect(experimentReferenceModules.map(item => item.id)).toEqual(["calibration-preparation", "detection-reagents", "nmr-sample", "nmr-protocol"]);
    expect(new Set(experimentReferenceModules.map(item => item.title)).size).toBe(4);
  });
  it("keeps all five theoretical masses explicitly tied to 100 ppm-N and 50 mL", () => {
    const stock = calibration.sections.find(section => section.title === "100 ppm-N 母液 · 配制 50 mL")!;
    expect(stock.subtitle).toBe("50 mL × 100 mg-N·L⁻¹ = 5.000 mg N");
    expect(stock.rows).toEqual([
      { label: "NH₄Cl", value: "19.10", unit: "mg" }, { label: "KNO₃", value: "36.09", unit: "mg" },
      { label: "NaNO₃", value: "30.34", unit: "mg" }, { label: "KNO₂", value: "30.38", unit: "mg" },
      { label: "NaNO₂", value: "24.63", unit: "mg" },
    ]);
    expect(calibration.intro).toBe("浓度均以 N 计 · ppm = mg-N·L⁻¹");
    expect(stock.note).toContain("按实际纯度修正称量");
    expect(stock.note).toContain("不表示其他实验条件中完全等价");
  });
  it("retains default and spare ranges without inventing spare nitrite points", () => {
    expect(calibration.sections[0].rows?.[0].value).toBe("0–2.00");
    expect(calibration.sections[1].rows?.[0].value).toBe("0–2.00");
    expect(calibration.sections[2].rows?.map(row => row.value)).toEqual(["0–0.20", "0 / 0.025 / 0.050 / 0.100 / 0.150 / 0.200", "0–0.50"]);
    expect(calibration.sections[2].note).toContain("暂不固定");
  });
  it("uses anhydrous citrate and the confirmed NH3 working solution, amounts and wavelength", () => {
    const a = detection.sections[0];
    expect(a.rows).toContainEqual({ label: "Na₃C₆H₅O₇", detail: "无水柠檬酸三钠", value: "5.00", unit: "g" });
    expect(rows(detection).filter(row => row.label.includes("C₆H₅O₇"))).toHaveLength(1);
    expect(a.rows?.some(row => row.label.includes("·2H₂O"))).toBe(false);
    expect(rows(detection)).toContainEqual({ label: "Na₂[Fe(CN)₅NO]·2H₂O", detail: "硝普钠二水合物", value: "1.00", unit: "g" });
    expect(detection.sections[2].rows).toEqual([{ label: "NaClO", value: "0.050 M 工作液" }]);
    expect(detection.sections[3].steps).toEqual(["样品先稀释至标曲范围", "加入 200 μL 溶液 B", "加入 2.00 mL 溶液 A", "加入 1.00 mL 0.050 M NaClO", "室温静置 20 min", "以水为参比，655 nm 检测"]);
  });
  it("keeps Griess and nitrate pretreatment instructions without a guessed sample volume", () => {
    expect(detection.sections[4].rows?.map(row => [row.label, row.value, row.unit])).toEqual([
      ["C₆H₈N₂O₂S", "4.00", "g"], ["C₁₂H₁₆Cl₂N₂", "0.20", "g"], ["H₃PO₄", "10.0", "mL"], ["去离子水", "定容至 50", "mL"],
    ]);
    expect(detection.sections[5].steps).toEqual(["取一定量样品并稀释至标曲范围", "加入 100 μL Griess 显色剂", "室温静置 20 min", "以水为参比，540 nm 检测"]);
    expect(detection.sections[6].rows).toContainEqual({ label: "HCl", value: "1.0 M 工作液" });
    expect(detection.sections[7].steps).toEqual(["样品先稀释至标曲范围", "加入 100 μL 1.0 M HCl", "加入 10 μL 0.8 wt% NH₂SO₃H", "室温静置 20 min", "以水为参比，分别测定 220 nm、275 nm"]);
    expect(detection.sections[7].rows).toEqual([{ label: "校正吸光度", value: "A = A₂₂₀ − 2A₂₇₅" }]);
  });
  it("keeps 10 mM DMSO and 200+200+200 μL = 600 μL without a fixed NMR range", () => {
    expect(sample.sections[0].rows).toEqual([
      { label: "电解液", value: "200", unit: "μL" }, { label: "D₂O", value: "200", unit: "μL" },
      { label: "10 mM DMSO 内标溶液", value: "200", unit: "μL" }, { label: "最终体积", value: "600", unit: "μL" },
    ]);
    expect(sample.sections[0].rows?.slice(0, 3).reduce((sum, row) => sum + Number(row.value), 0)).toBe(600);
    expect(sample.sections[1].rows?.map(row => row.value)).toEqual(["2.50", "1.35", "1.95"]);
    expect(sample.sections[1].note).toBe("NMR 标曲范围暂不固定。");
  });
  it("repeats confirmed peaks in the protocol and adds no unconfirmed acquisition parameters", () => {
    expect(rows(protocol).map(row => row.value)).toEqual(["¹H NMR", "按“NMR 样品配置”制样", "DMSO 2.50", "1.35", "1.95"]);
    expect(protocol.sections[1].steps).toEqual(["相位校正", "基线校正", "DMSO 定参考至 2.50 ppm", "预定义固定积分区间", "相对积分"]);
    for (const forbidden of ["38 μL", "100 μL DMSO", "80 mL", "receiver gain", "pulse program", "spectral width"]) expect(JSON.stringify(experimentReferenceModules)).not.toContain(forbidden);
  });
  it("renders complete static details without input, nested pages or mutation controls", () => {
    for (const content of experimentReferenceModules) {
      const html = renderToStaticMarkup(<ExperimentQuickReferencePage moduleId={content.id} onOpenModule={() => {}} onBack={() => {}} />);
      expect(html).toContain(content.title);
      for (const section of content.sections) expect(html).toContain(section.title);
      expect((html.match(/<button/g) ?? [])).toHaveLength(1); // Shared Back only.
      expect(html).not.toMatch(/<input|<textarea|<select|<details/);
    }
    for (const file of ["src/features/experiment-reference/experimentReferenceData.ts", "src/ui/settings/experiment-reference/ExperimentQuickReferencePage.tsx"]) {
      const source = readFileSync(file, "utf8");
      for (const forbidden of ["localStorage", "Dexie", "repository", "useElectroLab", "RestoreCoordinator", "LabApi", "useState("]) expect(source).not.toContain(forbidden);
    }
  });
  it("uses the existing Settings reducer for two levels and clears detail selection on exit", () => {
    const index = settingsPageUiReducer(initialSettingsPageUiState, { type: "open-section", section: "experiment-reference" });
    const detail = settingsPageUiReducer(index, { type: "open-reference-module", module: "nmr-sample" });
    const back = settingsPageUiReducer(detail, { type: "back-reference-index" });
    expect(index.referenceModule).toBeNull();
    expect(detail).toMatchObject({ section: "experiment-reference", referenceModule: "nmr-sample" });
    expect(back).toEqual(index);
    expect(settingsPageUiReducer(detail, { type: "back-home" })).toEqual(initialSettingsPageUiState);
    expect(settingsPageUiReducer(detail, { type: "open-section", section: "data" }).referenceModule).toBeNull();
  });
});
