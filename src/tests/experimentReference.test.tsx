import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { experimentReferenceModules, nmrPeakReferenceSection, commonElectrolyteReference, commonElectrolyteRecipeContract, type ExperimentReferenceContent } from "@/src/features/experiment-reference/experimentReferenceData";
import { ExperimentQuickReferencePage } from "@/src/ui/settings/experiment-reference/ExperimentQuickReferencePage";
import { initialSettingsPageUiState, settingsPageUiReducer } from "@/src/hooks/useSettingsPageState";

const [calibration, detection, electrolytes, protocol]: readonly ExperimentReferenceContent[] = experimentReferenceModules;
const sample = protocol;
const commandSection = protocol.sections[1];
const processingSection = protocol.sections[2];
const rows = (content: ExperimentReferenceContent) => content.sections.flatMap(section => section.rows ?? []);

describe("owner supplied experiment quick reference content", () => {
  it("defines four ordered modules with one consolidated NMR detail and one peak reference", () => {
    expect(experimentReferenceModules.map(item => item.id)).toEqual(["calibration-preparation", "detection-reagents", "common-electrolytes", "nmr-protocol"]);
    expect(new Set(experimentReferenceModules.map(item => item.title)).size).toBe(4);
    expect(protocol.title).toBe("环己酮肟NMR定量");
    expect(protocol.sections.map(section => section.title)).toEqual(["¹H NMR 样品", "核磁操作命令", "数据处理流程", "峰位速查"]);
    expect(experimentReferenceModules.flatMap((item: ExperimentReferenceContent) => item.sections).filter(section => section.title === "峰位速查")).toHaveLength(1);
  });
  it("preserves original recipes, points, methods and NMR content while allowing the authorized dilution/volume additions", () => {
    const original = experimentReferenceModules.filter(item => item.id !== "common-electrolytes").map(item => ({
      ...item, sections: item.sections.map(section => Object.fromEntries(Object.entries(section).filter(([key]) => key !== "dilution" && key !== "detectionVolume"))),
    }));
    expect(createHash("sha256").update(JSON.stringify(original)).digest("hex")).toBe("ab36e964be4d7af815fea1b7e0346c8ac9b27ca362c0cb4c7b3d2e29e9c4f284");
  });
  it("provides fixed 500 mL pure-reagent recipes with all masses rounded half-up to two decimals", () => {
    expect(electrolytes).toBe(commonElectrolyteReference);
    expect(commonElectrolyteRecipeContract.volumeMl).toBe(500);
    expect(commonElectrolyteRecipeContract.purity).toBe(1);
    expect(commonElectrolyteRecipeContract.molarMassGPerMol).toEqual({ NaOH: 40, KOH: 56.11, "NaNO₂": 69, "NaNO₃": 85, "KNO₂": 85.1, "KNO₃": 101.1 });
    expect(electrolytes.intro).toContain("默认试剂纯度：100%");
    expect(electrolytes.intro).toContain("V = 0.500 L");
    expect(electrolytes.sections.map(section => section.groups?.flatMap(group => group.rows.map(row => row.value)))).toEqual([
      ["20.00", "17.25", "21.25", "28.06", "21.28", "25.28"],
      ["10.00", "17.25", "21.25", "14.03", "21.28", "25.28"],
      ["20.00", "3.45", "4.25", "28.06", "4.26", "5.06"],
    ]);
    for (const [index, section] of electrolytes.sections.entries()) {
      const [base, salt] = commonElectrolyteRecipeContract.concentrationsMolPerL[index];
      for (const group of section.groups ?? []) for (const [rowIndex, row] of group.rows.entries()) {
        const formula = row.label as keyof typeof commonElectrolyteRecipeContract.molarMassGPerMol;
        // Audit only: integer arithmetic avoids binary rounding errors at 28.055 / 21.275 / 25.275.
        const mrHundredths = Math.round(commonElectrolyteRecipeContract.molarMassGPerMol[formula] * 100);
        const concentrationTenths = Math.round((rowIndex === 0 ? base : salt) * 10);
        const cents = Math.floor((mrHundredths * concentrationTenths * 500 + 5000) / 10000);
        expect(row.value).toBe((cents / 100).toFixed(2));
        expect(row.unit).toBe("g");
        expect(row.value).toMatch(/^\d+\.\d{2}$/);
        expect(row.detail).toBeUndefined();
      }
    }
    const notes = electrolytes.footer!.join(" ");
    for (const text of ["二选一", "不是同时加入", "÷ 试剂纯度", "98% = 0.98", "冷却至接近室温", "定容至 500 mL", "不表示两种反应体系实验条件等价"]) expect(notes).toContain(text);
  });
  it("renders three electrolyte cards with Na and K subdivisions, no extra cards or interactive fields", () => {
    const html = renderToStaticMarkup(<ExperimentQuickReferencePage moduleId="common-electrolytes" onOpenModule={() => {}} onBack={() => {}} />);
    expect((html.match(/experiment-reference-electrolyte-card/g) ?? [])).toHaveLength(3);
    expect([...html.matchAll(/<h3>(.*?)<\/h3>/g)].map(match => match[1])).toEqual(["Na 体系", "K 体系", "Na 体系", "K 体系", "Na 体系", "K 体系"]);
    expect((html.match(/<dd>/g) ?? [])).toHaveLength(18);
    expect(html).not.toMatch(/<input|<select|<textarea|<details/);
    expect((html.match(/<button/g) ?? [])).toHaveLength(1);
    const index = settingsPageUiReducer(initialSettingsPageUiState, { type: "open-section", section: "experiment-reference" });
    const detail = settingsPageUiReducer(index, { type: "open-reference-module", module: "common-electrolytes" });
    expect(detail.referenceModule).toBe("common-electrolytes");
    expect(settingsPageUiReducer(detail, { type: "back-reference-index" })).toEqual(index);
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
    expect(sample.sections[3]).toBe(nmrPeakReferenceSection);
    expect(sample.sections[3].note).toContain("NMR 标曲范围暂不固定。");
  });
  it("shares conventional peak ranges without confusing them with calibrated integration limits", () => {
    expect(protocol.sections[3]).toBe(nmrPeakReferenceSection);
    expect(nmrPeakReferenceSection.rows.map(row => row.value)).toEqual(["约 2.6–2.8", "约 2.1–2.6", "约 1.5–1.8", "约 2.3–2.5", "约 1.7–2.0"]);
    expect(nmrPeakReferenceSection.subtitle).toContain("非定参考后的坐标");
    expect(nmrPeakReferenceSection.note).toContain("不能直接把 CDCl₃ 示例用于电解液 / D₂O 定量");
    expect(JSON.stringify(nmrPeakReferenceSection)).not.toMatch(/1\.35|1\.95|2\.500|2\.121/);
  });
  it("uses supplied acquisition commands and preserves the updated processing workflow", () => {
    expect(commandSection.title).toBe("核磁操作命令");
    const commands = commandSection.steps!.join(" ");
    for (const command of ["new", "lock D2O", "atma", "topshim", "pulprog", "getprosol", "ased", "rga", "zg"]) expect(commands).toContain(command);
    for (const setting of ["TD=65536", "SW=20.025 ppm", "O1P=6.175 ppm", "AQ≈4.089 s", "NS=16", "DS=2", "D1=5 s"]) expect(commands).toContain(setting);
    expect(commandSection.note).not.toContain("D1 未给出");
    expect(commandSection.steps?.slice(1).map(step => step.split("：")[0])).toEqual(["new", "lock D2O", "atma", "topshim", "pulprog", "getprosol", "ased", "rga", "zg"]);
    expect(processingSection.steps).toEqual([
      "放大至 1.1–2.9 ppm。",
      "局部三阶多项式基线校正：约 1.30137–2.87650 ppm，Filter/Smooth = 0；与显示范围分别设置。",
      "执行 Mnova 自动相位校正。",
      "将 DMSO 峰顶定参考至 2.500 ppm；积分前后检查为 2.500 ± 0.001 ppm。",
      "按定参考后的固定区间积分，不随峰移动：DMSO 2.448–2.523；2.16 ppm 附近 2.121–2.198；1.95 ppm 附近 1.903–1.982；1.35 ppm 附近 1.260–1.420 ppm。",
      "整个 DMSO 区间面积归一化为 1，其他区域相对积分 = 该区域绝对积分 ÷ DMSO 绝对积分。",
      "保存处理结果。",
    ]);
    expect(processingSection.note).toBe("使用明确的原生处理参数，不调用旧处理模板，不使用视觉、OCR 或鼠标坐标自动化。");
    for (const forbidden of ["38 μL", "100 μL DMSO", "80 mL", "receiver gain", "pulse program", "spectral width"]) expect(JSON.stringify(experimentReferenceModules)).not.toContain(forbidden);
  });
  it("renders complete static details without input, nested pages or mutation controls", () => {
    for (const content of experimentReferenceModules) {
      const html = renderToStaticMarkup(<ExperimentQuickReferencePage moduleId={content.id} onOpenModule={() => {}} onBack={() => {}} />);
      expect(html).toContain(content.title);
      expect(html.includes("experiment-reference-nmr-protocol")).toBe(content.id === "nmr-protocol");
      if (content.id !== "detection-reagents") for (const section of content.sections) expect(html).toContain(section.title);
      expect((html.match(/<button/g) ?? [])).toHaveLength(1); // Shared Back only.
      expect(html).not.toMatch(/<input|<textarea|<select/);
      expect((html.match(/<details/g) ?? [])).toHaveLength(content.id === "calibration-preparation" ? 3 : 0);
      expect(html).not.toMatch(/<details[^>]*\sopen(?:\s|>|=)/);
    }
    for (const file of ["src/features/experiment-reference/experimentReferenceData.ts", "src/ui/settings/experiment-reference/ExperimentQuickReferencePage.tsx"]) {
      const source = readFileSync(file, "utf8");
      for (const forbidden of ["localStorage", "Dexie", "repository", "useElectroLab", "RestoreCoordinator", "LabApi", "useState("]) expect(source).not.toContain(forbidden);
    }
  });
  it("groups detection into three cards with ordered subheadings and unchanged source content", () => {
    const html = renderToStaticMarkup(<ExperimentQuickReferencePage moduleId="detection-reagents" onOpenModule={() => {}} onBack={() => {}} />);
    expect((html.match(/class="card experiment-reference-section experiment-reference-detection-card"/g) ?? [])).toHaveLength(3);
    expect([...html.matchAll(/<h2>(.*?)<\/h2>/g)].map(match => match[1])).toEqual(["NH₃ / NH₄⁺", "NO₂⁻", "NO₃⁻"]);
    expect([...html.matchAll(/<h3>(.*?)<\/h3>/g)].map(match => match[1])).toEqual(["溶液 A", "溶液 B", "溶液 C", "检测步骤", "显色剂配置", "检测步骤", "检测试剂", "检测步骤"]);
    expect(detection.sections).toHaveLength(8);
    for (const section of detection.sections) {
      for (const step of section.steps ?? []) expect(html).toContain(step);
      for (const row of section.rows ?? []) {
        expect(html).toContain(row.label);
        expect(html).toContain(row.value);
        if (row.detail) expect(html).toContain(row.detail);
        if (row.unit) expect(html).toContain(row.unit);
      }
      if (section.subtitle) expect(html).toContain(section.subtitle);
      if (section.note) expect(html).toContain(section.note);
    }
  });
  it("uses the existing Settings reducer for two levels and clears detail selection on exit", () => {
    const index = settingsPageUiReducer(initialSettingsPageUiState, { type: "open-section", section: "experiment-reference" });
    const detail = settingsPageUiReducer(index, { type: "open-reference-module", module: "nmr-protocol" });
    const back = settingsPageUiReducer(detail, { type: "back-reference-index" });
    expect(index.referenceModule).toBeNull();
    expect(detail).toMatchObject({ section: "experiment-reference", referenceModule: "nmr-protocol" });
    expect(back).toEqual(index);
    expect(settingsPageUiReducer(detail, { type: "back-home" })).toEqual(initialSettingsPageUiState);
    expect(settingsPageUiReducer(detail, { type: "open-section", section: "data" }).referenceModule).toBeNull();
  });
});
