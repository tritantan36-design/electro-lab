import { describe, expect, it } from "vitest";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { recordsToXlsxBlob, catalystSheetNames } from "@/src/features/export/recordsExport";
import { buildResearchExportRows, RESEARCH_EXPORT_HEADERS } from "@/src/features/export/researchRows";
import { researchRecord } from "./helpers/researchExportFixture";
import { readResearchXlsx } from "./helpers/readResearchXlsx";
import type { ExperimentRecord } from "@/src/types/domain";

const col = (header: typeof RESEARCH_EXPORT_HEADERS[number]) => RESEARCH_EXPORT_HEADERS.indexOf(header);
const get = (row: (string | number)[], header: typeof RESEARCH_EXPORT_HEADERS[number]) => row[col(header)];
async function read(records: ExperimentRecord[]) {
  const workbook = await readResearchXlsx(await recordsToXlsxBlob(records));
  const [total, ...materials] = workbook.sheets;
  expect(total.name).toBe("总表");
  expect(total.rows.length - 1).toBe(materials.reduce((sum, sheet) => sum + sheet.rows.length - 1, 0));
  for (const sheet of workbook.sheets) {
    expect(sheet.rows[0]).toEqual(RESEARCH_EXPORT_HEADERS);
    expect(sheet.formulaCount).toBe(0);
    expect(sheet.frozenRows).toBe("1");
    expect(sheet.filter).toBe(`A1:BD${sheet.rows.length}`);
    expect(sheet.xml).not.toContain("mergeCell");
    const width = sheet.rows[0].length;
    sheet.rows = sheet.rows.map(row => [...row, ...Array(Math.max(0, width - row.length)).fill("")]);
  }
  expect(materials.flatMap(sheet => sheet.rows.slice(1)).sort()).toEqual(total.rows.slice(1).sort());
  return workbook;
}

describe("Research XLSX actual saved-point contract", () => {
  it("round-trips three unequal measurements and their own saved FE/yield as numeric cells", async () => {
    const record = researchRecord();
    const before = structuredClone(record);
    const { sheets } = await read([record]);
    expect(sheets).toHaveLength(2);
    expect(sheets[0].rows).toHaveLength(4);
    for (const [index, row] of sheets[0].rows.slice(1).entries()) {
      expect(row.slice(0, 3)).toEqual([record.catalystName, record.reactionTemplateName, -1.2]);
      expect(row.slice(7, 11)).toEqual([index + 1, record.signalValues![index], record.replicateResults![index].result.faradaicEfficiencyPercent, record.replicateResults![index].result.yieldRate]);
      for (const header of ["Potential (V)", "Charge (C)", "Electrolysis Time (s)", "Raw Measurement", "Point FE (%)", "Point Yield"] as const) expect(typeof get(row, header)).toBe("number");
    }
    expect(new Set(sheets[0].rows.slice(1).map(row => row[9])).size).toBe(3);
    expect(record).toEqual(before);
  });

  it("keeps products, peaks, electrolyte experiments and summary fields distinct", async () => {
    const a = researchRecord("a"), b = researchRecord("b", a.catalystName, a.potentialV, true);
    b.experimentalConditions = { electrolyte: "原始 μL / NO₂⁻ / cm²" };
    const workbook = await read([b, a]);
    const rows = workbook.sheets[0].rows.slice(1);
    for (const record of [a, b]) {
      const own = rows.filter(row => get(row, "Record ID") === record.id);
      expect(own).toHaveLength(3);
      expect(own.map(row => row[7])).toEqual([1, 2, 3]);
      expect(own[0][11]).toBe(record.resultSummary?.yieldUnit);
      expect(get(own[0], "FE Mean (%)")).toBe(record.resultSummary?.faradaicEfficiencyMean);
    }
    expect(rows.find(row => get(row, "Record ID") === "b")![6]).toContain("ppm");
    expect(rows.filter(row => get(row, "Record ID") === "b").every(row => row[5] === b.experimentalConditions?.electrolyte)).toBe(true);
    expect(a.resultSummary?.yieldUnit).not.toBe(b.resultSummary?.yieldUnit);
  });

  it("does not merge same-potential experiments with different electrolytes", async () => {
    const a = researchRecord("a"), b = researchRecord("b"); b.experimentalConditions = { electrolyte: "different" };
    const rows = (await read([b, a])).sheets[1].rows.slice(1);
    expect(rows).toHaveLength(6);
    expect(new Set(rows.map(row => row[5])).size).toBe(2);
    expect(rows.map(row => get(row, "Record ID"))).toEqual(["a", "a", "a", "b", "b", "b"]);
  });

  it("separates frozen 1.35 and 1.95 ppm oxime peak identities and saved results", async () => {
    const records = [researchRecord("peak135", "A", -1.2, true, "1.35"), researchRecord("peak195", "A", -1.2, true, "1.95")];
    const rows = (await read(records)).sheets[0].rows.slice(1);
    for (const record of records) {
      const own = rows.filter(row => get(row, "Record ID") === record.id);
      expect(own).toHaveLength(3);
      expect(own.every(row => get(row, "NMR Peak (ppm)") === record.parameterSnapshot.standardCurve.oximeNmrPeak)).toBe(true);
      expect(own.map(row => row[9])).toEqual(record.replicateResults!.map(point => point.result.faradaicEfficiencyPercent));
    }
    expect(rows[0][9]).not.toBe(rows[3][9]);
  });

  it("exports two actual points when saved n is three, with explicit mismatch", async () => {
    const record = researchRecord(); record.signalValues = record.signalValues!.slice(0, 2);
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows).toHaveLength(2);
    expect(rows.every(row => String(get(row, "Data Status")).includes("平行数不一致"))).toBe(true);
    expect(rows[0][14]).toBe(3);
  });

  it("retains only one honest summary-only row, never three invented points", async () => {
    const record = researchRecord();
    delete record.signalValues; delete record.signalValue; delete record.replicateResults;
    delete record.inputSnapshot.signalValues; delete record.inputSnapshot.signalValue;
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows).toHaveLength(1); expect(rows[0].slice(7, 11)).toEqual(["", "", "", ""]);
    expect(get(rows[0], "Point Result Status")).toBe("仅有汇总/无原始平行数据");
    expect(rows[0][15]).toBe(record.resultSummary!.faradaicEfficiencyMean);
  });

  it("rejects historical compatibility copies and never assigns mean FE to raw points", async () => {
    const record = researchRecord(); delete record.replicateResults;
    const migrated = normalizeLegacyRecord(record);
    const rows = (await read([migrated])).sheets[0].rows.slice(1);
    expect(rows).toHaveLength(3);
    expect(rows.every(row => row[9] === "" && row[10] === "" && get(row, "Point Result Status") === "不可逐点恢复")).toBe(true);
  });

  it("never recalculates missing point results from any calibration", async () => {
    const record = researchRecord(); record.replicateResults = [];
    record.parameterSnapshot.standardCurve.slope = 999;
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.every(row => row[9] === "" && row[10] === "")).toBe(true);
    expect(rows[0][15]).toBe(record.resultSummary!.faradaicEfficiencyMean);
  });

  it("matches by ordinal AND raw signal, rejecting duplicate or shifted result identities", async () => {
    const record = researchRecord();
    record.replicateResults = [record.replicateResults![2], { ...record.replicateResults![0], index: 2 }, { ...record.replicateResults![0], index: 2 }];
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.map(row => row[9])).toEqual(["", "", record.replicateResults[0].result.faradaicEfficiencyPercent]);
  });

  it("preserves zero and flags missing/NaN/Infinity instead of converting them to zero", async () => {
    const record = researchRecord(); record.signalValues = [0, NaN, Infinity]; record.replicateResults = [];
    record.chargeC = undefined as unknown as number; record.durationSeconds = Infinity;
    record.experimentalConditions = { electrolyte: "" };
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.map(row => row[8])).toEqual([0, "", ""]);
    expect(rows[0][3]).toBe(""); expect(rows[0][4]).toBe(""); expect(rows[0][5]).toBe("");
    expect(get(rows[0], "Raw Measurement State")).toBe("零值");
    expect(get(rows[1], "Raw Measurement State")).toContain("NaN");
    expect(get(rows[2], "Raw Measurement State")).toContain("Infinity");
  });

  it("sorts numeric descending and invalid potentials last without disturbing point order", async () => {
    const voltages = [-1.6, -1, -1.45, -1.2, -1.05, NaN];
    const records = voltages.map((v, i) => ({ ...researchRecord(String(i)), potentialV: v }));
    const rows = (await read(records)).sheets[1].rows.slice(1);
    expect(rows.filter(row => row[7] === 1).map(row => row[2])).toEqual([-1, -1.05, -1.2, -1.45, -1.6, ""]);
    expect(get(rows.at(-1)!, "Potential State")).toContain("NaN");
  });

  it("retains saved zero point results and exposes nonfinite results without coercing them to zero", async () => {
    const record = researchRecord();
    record.replicateResults![0].result.faradaicEfficiencyPercent = 0;
    record.replicateResults![0].result.yieldRate = 0;
    record.replicateResults![1].result.faradaicEfficiencyPercent = NaN;
    record.replicateResults![1].result.yieldRate = Infinity;
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows[0].slice(9, 11)).toEqual([0, 0]);
    expect(rows[1].slice(9, 11)).toEqual(["", ""]);
    expect(get(rows[1], "Data Status")).toContain("NaN");
    expect(get(rows[1], "Data Status")).toContain("Infinity");
  });

  it("sanitizes and de-duplicates sheets without merging exact catalyst names", async () => {
    const names = ["总表", "a/b", "a?b", "ABC", "abc", "x".repeat(40), "x".repeat(39) + "Y", "", "未命名催化剂", "'edge'", "😀".repeat(20)];
    const workbook = await read(names.map((name, i) => researchRecord(String(i), name)));
    expect(workbook.sheets).toHaveLength(names.length + 1);
    expect(new Set(workbook.sheets.map(sheet => sheet.name.toLowerCase())).size).toBe(names.length + 1);
    expect(workbook.sheets.every(sheet => sheet.name.length <= 31 && !/[\\/?*\[\]:]/.test(sheet.name))).toBe(true);
    expect(workbook.sheets[0].rows.slice(1).some(row => get(row, "Raw Catalyst") === "" && row[0] === "未命名催化剂")).toBe(true);
    expect(catalystSheetNames(names)).toEqual(catalystSheetNames(names));
  });

  it("escapes hostile text but keeps negative voltage numeric, Unicode and raw text intact", async () => {
    const record = researchRecord("hostile", '=HYPERLINK("bad")');
    record.anomalyNote = "  @SUM(1,2)\n中文μ⁻²"; record.experimentalConditions = { electrolyte: "+2+2" };
    const row = (await read([record])).sheets[0].rows[1];
    expect(row[0]).toBe(`'${record.catalystName}`); expect(row[2]).toBe(-1.2); expect(row[5]).toBe("'+2+2");
    expect(get(row, "Notes")).toBe(`'${record.anomalyNote}`);
  });

  it("preserves NO₂ byproduct and additional NH₃ channels, without merging ordinals", async () => {
    const record = researchRecord();
    record.nitriteByproduct = { enabled: true, signalValues: [0.8, 0.9], dilutionFactor: 10, electronNumber: 2,
      replicateResults: [0.8, 0.9].map((value, i) => ({ index: i + 1, signalValue: value, curveConcentration: 1, concentration: 1,
        concentrationUnit: "mg-N/L", amountMol: 1, amountMicromol: 1, amountMassMg: 1, amountMassUnit: "mg", theoreticalChargeC: 1,
        faradaicEfficiencyPercent: 10 + i, yieldRate: 20 + i, yieldUnit: "μmol·h⁻¹·cm⁻²" })) };
    record.additionalAnalytes = [{ analyte: "ammonia", enabled: true, signalValues: [0.2], dilutionFactor: 500, electronNumber: 8,
      signalStatistics: { count: 1, mean: 0.2, sd: null, rsdPercent: null }, replicateResults: [record.replicateResults![0]], anomalies: [] }];
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows).toHaveLength(6);
    expect(rows.filter(row => get(row, "Channel") === "nitriteByproduct").map(row => row.slice(7, 11))).toEqual([[1, 0.8, 10, 20], [2, 0.9, 11, 21]]);
    expect(rows.filter(row => get(row, "Channel") === "additional:ammonia")).toHaveLength(1);
  });

  it("fails clearly on empty data or text beyond Excel's limit rather than corrupting output", async () => {
    await expect(recordsToXlsxBlob([])).rejects.toThrow("没有可导出");
    const record = researchRecord(); record.anomalyNote = "x".repeat(32768);
    await expect(recordsToXlsxBlob([record])).rejects.toThrow("32767");
  });

  it("round-trips 1000 experiments / 3000 points, reconciling all sheets and exact identities", async () => {
    const records = Array.from({ length: 1000 }, (_, i) => researchRecord(`large-${i}`, `材料 ${i % 10}`, -1 - i % 7 / 10));
    const workbook = await read(records);
    const rows = workbook.sheets[0].rows.slice(1);
    expect(rows).toHaveLength(3000); expect(workbook.sheets).toHaveLength(11);
    expect(new Set(rows.map(row => `${get(row, "Record ID")}/${row[7]}`)).size).toBe(3000);
  }, 30000); // Real 1000-record ZIP + independent 336k-cell XML decode; not an interaction timeout.

  it("pure projection stays independent of input order except stable experiment ties", () => {
    const records = [researchRecord("a", "A", -1.5), researchRecord("b", "A", -1)];
    expect(buildResearchExportRows(records).map(row => row[2])).toEqual([-1, -1, -1, -1.5, -1.5, -1.5]);
  });
});
