import { describe, expect, it } from "vitest";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { recordsToXlsxBlob, catalystSheetNames, buildResearchWorkbook } from "@/src/features/export/recordsExport";
import { buildResearchExportRows, RESEARCH_EXPORT_HEADERS, SUMMARY_EXPORT_HEADERS } from "@/src/features/export/researchRows";
import { researchColumnIndex, RESEARCH_COLUMNS, SUMMARY_COLUMNS, type ResearchColumnKey } from "@/src/features/export/researchColumns";
import { researchRecord, researchMultiProductRecord } from "./helpers/researchExportFixture";
import { readResearchXlsx } from "./helpers/readResearchXlsx";
import type { ExperimentRecord } from "@/src/types/domain";

const col = researchColumnIndex;
const get = (row: (string | number)[], key: ResearchColumnKey) => row[col(key)];
const values = (row: (string | number)[], ...keys: ResearchColumnKey[]) => keys.map(key => get(row, key));
async function read(records: ExperimentRecord[]) {
  const workbook = await readResearchXlsx(await recordsToXlsxBlob(records));
  const [total] = workbook.sheets;
  const materials = workbook.sheets.slice(1).filter(sheet => sheet.name !== "仅汇总记录");
  expect(total.name).toBe("总表");
  expect(total.rows.length - 1).toBe(materials.reduce((sum, sheet) => sum + sheet.rows.length - 1, 0));
  for (const sheet of workbook.sheets) {
    expect(sheet.rows[0]).toEqual(sheet.name === "仅汇总记录" ? SUMMARY_EXPORT_HEADERS : RESEARCH_EXPORT_HEADERS);
    expect(sheet.formulaCount).toBe(0);
    expect(sheet.frozenRows).toBe("1");
    expect(sheet.filter).toBe(`A1:${sheet.name === "仅汇总记录" ? "BF" : "AW"}${sheet.rows.length}`);
    expect(sheet.xml).not.toContain("mergeCell");
    const width = sheet.rows[0].length;
    sheet.rows = sheet.rows.map(row => [...row, ...Array(Math.max(0, width - row.length)).fill("")]);
  }
  expect(materials.flatMap(sheet => sheet.rows.slice(1)).sort()).toEqual(total.rows.slice(1).sort());
  return workbook;
}

describe("Research XLSX actual saved-point contract", () => {
  it("round-trips a pulse summary in the existing note column while leaving raw scientific numbers intact", async () => {
    const original = researchRecord("pulse-xlsx");
    const pulseConfig = { reductionPotentialV: original.potentialV, reductionDurationS: 300, recoveryPotentialV: 0, recoveryDurationS: 40 };
    const configured = { ...original, pulseConfig, inputSnapshot: { ...original.inputSnapshot, pulseConfig }, testNote: "独立自由备注" };
    const ordinary = await read([original]), pulsed = await read([configured]);
    for (const [i, sheet] of pulsed.sheets.entries()) for (const [j, row] of sheet.rows.slice(1).entries()) {
      expect(row.slice(0, -1)).toEqual(ordinary.sheets[i].rows[j + 1].slice(0, -1));
      expect(String(row.at(-1))).toContain(" V 300 s / 0 V 40 s；独立自由备注");
    }
    expect(configured.testNote).toBe("独立自由备注");
  });
  it("appends the test note to each worksheet and round-trips multiline text", async () => {
    const sample = researchRecord("note");
    const testNote = "脉冲：−1.2 V, 10 s\n补加，50 μL / 5%";
    const old = { ...sample, id: "legacy-note", replicateResults: [], signalValues: [], inputSnapshot: { ...sample.inputSnapshot, signalValues: [], signalValue: null }, signalValue: undefined };
    const workbook = await read([{ ...sample, testNote }, old]);
    for (const sheet of workbook.sheets) {
      expect(sheet.rows[0].at(-1)).toBe("测试备注");
      for (const row of sheet.rows.slice(1)) {
        expect(row.at(-1)).toBe(get(row, "recordId") === "note" ? testNote : "");
      }
    }
    expect(workbook.sheets.some(sheet => sheet.name === "仅汇总记录")).toBe(true);
  });
  it("round-trips three unequal measurements and their own saved FE/yield as numeric cells", async () => {
    const record = researchRecord();
    const before = structuredClone(record);
    const { sheets } = await read([record]);
    expect(sheets).toHaveLength(2);
    expect(sheets[0].rows).toHaveLength(4);
    for (const [index, row] of sheets[0].rows.slice(1).entries()) {
      expect(row.slice(0, 4)).toEqual([record.catalystName, record.reactionTemplateName, "NH₃（氨）", -1.2]);
      expect(values(row, "detectionOrdinal", "rawMeasurement", "pointFE", "pointYield")).toEqual([index + 1, record.signalValues![index], record.replicateResults![index].result.faradaicEfficiencyPercent, record.replicateResults![index].result.yieldRate]);
      for (const header of ["potential", "charge", "duration", "rawMeasurement", "pointFE", "pointYield"] as const) expect(typeof get(row, header)).toBe("number");
    }
    expect(new Set(sheets[0].rows.slice(1).map(row => get(row, "pointFE"))).size).toBe(3);
    expect(record).toEqual(before);
  });

  it("keeps products, peaks, electrolyte experiments and point results distinct", async () => {
    const a = researchRecord("a"), b = researchRecord("b", a.catalystName, a.potentialV, true);
    b.experimentalConditions = { electrolyte: "原始 μL / NO₂⁻ / cm²" };
    const workbook = await read([b, a]);
    const rows = workbook.sheets[0].rows.slice(1);
    for (const record of [a, b]) {
      const own = rows.filter(row => get(row, "recordId") === record.id);
      expect(own).toHaveLength(3);
      expect(own.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3]);
      expect(get(own[0], "yieldUnit")).toBe(record.resultSummary?.yieldUnit);
      expect(own.map(row => get(row, "pointFE"))).toEqual(record.replicateResults!.map(point => point.result.faradaicEfficiencyPercent));
    }
    expect(get(rows.find(row => get(row, "recordId") === "b")!, "detectionItem")).toContain("ppm");
    expect(rows.filter(row => get(row, "recordId") === "b").every(row => get(row, "electrolyte") === b.experimentalConditions?.electrolyte)).toBe(true);
    expect(a.resultSummary?.yieldUnit).not.toBe(b.resultSummary?.yieldUnit);
  });

  it("does not merge same-potential experiments with different electrolytes", async () => {
    const a = researchRecord("a"), b = researchRecord("b"); b.experimentalConditions = { electrolyte: "different" };
    const rows = (await read([b, a])).sheets[1].rows.slice(1);
    expect(rows).toHaveLength(6);
    expect(new Set(rows.map(row => get(row, "electrolyte"))).size).toBe(2);
    expect(rows.map(row => get(row, "recordId"))).toEqual(["a", "a", "a", "b", "b", "b"]);
  });

  it("separates frozen 1.35 and 1.95 ppm oxime peak identities and saved results", async () => {
    const records = [researchRecord("peak135", "A", -1.2, true, "1.35"), researchRecord("peak195", "A", -1.2, true, "1.95")];
    const rows = (await read(records)).sheets[0].rows.slice(1);
    for (const record of records) {
      const own = rows.filter(row => get(row, "recordId") === record.id);
      expect(own).toHaveLength(3);
      expect(own.every(row => get(row, "nmrPeak") === record.parameterSnapshot.standardCurve.oximeNmrPeak)).toBe(true);
      expect(own.map(row => get(row, "pointFE"))).toEqual(record.replicateResults!.map(point => point.result.faradaicEfficiencyPercent));
    }
    expect(get(rows[0], "pointFE")).not.toBe(get(rows[3], "pointFE"));
  });

  it("exports two actual points when saved n is three, with explicit mismatch", async () => {
    const record = researchRecord(); record.signalValues = record.signalValues!.slice(0, 2);
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows).toHaveLength(2);
    expect(rows.every(row => String(get(row, "dataStatus")).includes("平行数不一致"))).toBe(true);
    expect(get(rows[0], "statisticsCount")).toBe(3);
  });

  it("retains only one honest summary-only row, never three invented points", async () => {
    const record = researchRecord();
    delete record.signalValues; delete record.signalValue; delete record.replicateResults;
    delete record.inputSnapshot.signalValues; delete record.inputSnapshot.signalValue;
    const workbook = await read([record]);
    expect(workbook.sheets[0].rows).toHaveLength(1);
    const rows = workbook.sheets.find(sheet => sheet.name === "仅汇总记录")!.rows.slice(1);
    expect(rows).toHaveLength(1); expect(values(rows[0], "detectionOrdinal", "rawMeasurement", "pointFE", "pointYield")).toEqual(["", "", "", ""]);
    expect(get(rows[0], "pointStatus")).toBe("仅有汇总/无原始平行数据");
    expect(get(rows[0], "feMean")).toBe(record.resultSummary!.faradaicEfficiencyMean);
  });

  it("rejects historical compatibility copies and never assigns mean FE to raw points", async () => {
    const record = researchRecord(); delete record.replicateResults;
    const migrated = normalizeLegacyRecord(record);
    const rows = (await read([migrated])).sheets[0].rows.slice(1);
    expect(rows).toHaveLength(3);
    expect(rows.every(row => get(row, "pointFE") === "" && get(row, "pointYield") === "" && get(row, "pointStatus") === "不可逐点恢复")).toBe(true);
  });

  it("never recalculates missing point results from any calibration", async () => {
    const record = researchRecord(); record.replicateResults = [];
    record.parameterSnapshot.standardCurve.slope = 999;
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.every(row => get(row, "pointFE") === "" && get(row, "pointYield") === "")).toBe(true);
    expect(rows.every(row => get(row, "pointStatus") === "不可逐点恢复")).toBe(true);
    expect(record.resultSummary!.faradaicEfficiencyMean).toBeGreaterThan(0);
  });

  it("matches by ordinal AND raw signal, rejecting duplicate or shifted result identities", async () => {
    const record = researchRecord();
    record.replicateResults = [record.replicateResults![2], { ...record.replicateResults![0], index: 2 }, { ...record.replicateResults![0], index: 2 }];
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.map(row => get(row, "pointFE"))).toEqual(["", "", record.replicateResults[0].result.faradaicEfficiencyPercent]);
  });

  it("preserves zero and flags missing/NaN/Infinity instead of converting them to zero", async () => {
    const record = researchRecord(); record.signalValues = [0, NaN, Infinity]; record.replicateResults = [];
    record.chargeC = undefined as unknown as number; record.durationSeconds = Infinity;
    record.experimentalConditions = { electrolyte: "" };
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.map(row => get(row, "rawMeasurement"))).toEqual([0, "", ""]);
    expect(get(rows[0], "charge")).toBe(""); expect(get(rows[0], "duration")).toBe(""); expect(get(rows[0], "electrolyte")).toBe("");
    expect(get(rows[0], "rawState")).toBe("零值");
    expect(get(rows[1], "rawState")).toContain("NaN");
    expect(get(rows[2], "rawState")).toContain("Infinity");
  });

  it("sorts numeric descending and invalid potentials last without disturbing point order", async () => {
    const voltages = [-1.6, -1, -1.45, -1.2, -1.05, NaN];
    const records = voltages.map((v, i) => ({ ...researchRecord(String(i)), potentialV: v }));
    const rows = (await read(records)).sheets[1].rows.slice(1);
    expect(rows.filter(row => get(row, "detectionOrdinal") === 1).map(row => get(row, "potential"))).toEqual([-1, -1.05, -1.2, -1.45, -1.6, ""]);
    expect(get(rows.at(-1)!, "potentialState")).toContain("NaN");
  });

  it("retains saved zero point results and exposes nonfinite results without coercing them to zero", async () => {
    const record = researchRecord();
    record.replicateResults![0].result.faradaicEfficiencyPercent = 0;
    record.replicateResults![0].result.yieldRate = 0;
    record.replicateResults![1].result.faradaicEfficiencyPercent = NaN;
    record.replicateResults![1].result.yieldRate = Infinity;
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(values(rows[0], "pointFE", "pointYield")).toEqual([0, 0]);
    expect(values(rows[1], "pointFE", "pointYield")).toEqual(["", ""]);
    expect(get(rows[1], "dataStatus")).toContain("NaN");
    expect(get(rows[1], "dataStatus")).toContain("Infinity");
  });

  it("sanitizes and de-duplicates sheets without merging exact catalyst names", async () => {
    const names = ["总表", "仅汇总记录", "a/b", "a?b", "ABC", "abc", "x".repeat(40), "x".repeat(39) + "Y", "", "未命名催化剂", "'edge'", "😀".repeat(20)];
    const workbook = await read(names.map((name, i) => researchRecord(String(i), name)));
    expect(workbook.sheets).toHaveLength(names.length + 1);
    expect(new Set(workbook.sheets.map(sheet => sheet.name.toLowerCase())).size).toBe(names.length + 1);
    expect(workbook.sheets.every(sheet => sheet.name.length <= 31 && !/[\\/?*\[\]:]/.test(sheet.name))).toBe(true);
    expect(workbook.sheets[0].rows.slice(1).some(row => get(row, "rawCatalyst") === "" && row[0] === "未命名催化剂")).toBe(true);
    expect(catalystSheetNames(names)).toEqual(catalystSheetNames(names));
  });

  it("escapes hostile text but keeps negative voltage numeric, Unicode and raw text intact", async () => {
    const record = researchRecord("hostile", '=HYPERLINK("bad")');
    record.anomalyNote = "  @SUM(1,2)\n中文μ⁻²"; record.experimentalConditions = { electrolyte: "+2+2" };
    const row = (await read([record])).sheets[0].rows[1];
    expect(row[0]).toBe(`'${record.catalystName}`); expect(get(row, "potential")).toBe(-1.2); expect(get(row, "electrolyte")).toBe("'+2+2");
    expect(get(row, "notes")).toBe(`'${record.anomalyNote}`);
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
    expect(rows.filter(row => get(row, "channel") === "nitriteByproduct").map(row => values(row, "detectionOrdinal", "rawMeasurement", "pointFE", "pointYield"))).toEqual([[1, 0.8, 10, 20], [2, 0.9, 11, 21]]);
    expect(rows.filter(row => get(row, "channel") === "additional:ammonia")).toHaveLength(1);
    expect(new Set(rows.map(row => get(row, "groupId")))).toEqual(new Set([`electrolysis:${record.id}`]));
    expect(rows.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3, 1, 2, 1]);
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
    expect(new Set(rows.map(row => `${get(row, "recordId")}/${get(row, "detectionOrdinal")}`)).size).toBe(3000);
  }, 30000); // Real 1000-record ZIP + independent 336k-cell XML decode; not an interaction timeout.

  it("pure projection preserves numeric potential priority independently of input order", () => {
    const records = [researchRecord("a", "A", -1.5), researchRecord("b", "A", -1)];
    expect(buildResearchExportRows(records).map(row => get(row, "potential"))).toEqual([-1, -1, -1, -1.5, -1.5, -1.5]);
  });

  it("keeps identical-condition/date independent electrolyses separate without display repeat counters or summaries", async () => {
    const a = researchRecord("same-day-a"), b = researchRecord("same-day-b");
    a.parallelGroupId = b.parallelGroupId = "same-legacy-parallel-tag";
    b.resultSummary!.faradaicEfficiencyMean = 44;
    b.chargeC = 240; b.durationSeconds = 7200;
    b.signalValues = [0.51, 0.61, 0.71];
    b.replicateResults = b.replicateResults!.map((point, index) => ({ ...point, signalValue: b.signalValues![index],
      result: { ...point.result, faradaicEfficiencyPercent: 33 + 11 * index, yieldRate: 4 + index } }));
    const before = structuredClone([a, b]);
    const sheets = (await read([b, a])).sheets;
    for (const sheet of sheets) {
      const rows = sheet.rows.slice(1);
      expect(sheet.rows[0]).not.toContain("电解重复编号");
      expect(rows.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3, 1, 2, 3]);
      expect(rows.map(row => get(row, "groupId"))).toEqual([
        ...Array(3).fill("electrolysis:same-day-a"), ...Array(3).fill("electrolysis:same-day-b"),
      ]);
      expect(rows.map(row => get(row, "statisticsCount"))).toEqual(Array(6).fill(3)); // Not n=6 independent samples.
      expect(rows.slice(0, 3).map(row => [get(row, "charge"), get(row, "duration")])).toEqual(Array(3).fill([a.chargeC, a.durationSeconds]));
      expect(rows.slice(3).map(row => [get(row, "charge"), get(row, "duration")])).toEqual(Array(3).fill([240, 7200]));
      expect(rows.slice(3).map(row => [get(row, "rawMeasurement"), get(row, "pointFE"), get(row, "pointYield")])).toEqual([[0.51, 33, 4], [0.61, 44, 5], [0.71, 55, 6]]);
    }
    expect([a, b]).toEqual(before);
    expect(buildResearchExportRows([a, b])).toEqual(buildResearchExportRows([b, a]));
  });

  it("sorts potential first, then chronological experiment date and unique ID, not reaction/electrolyte/input order", async () => {
    const early = researchRecord("z-early"), tieA = researchRecord("a-tie", "催化剂 A", -1.2, true), tieB = researchRecord("b-tie"), late = researchRecord("late");
    early.createdAt = "2026-10-19T23:00:00Z"; early.updatedAt = "2099-01-01T00:00:00Z";
    tieA.createdAt = "2026-10-20T00:00:00Z"; tieA.experimentalConditions = { electrolyte: "Z last alphabetically" };
    tieB.createdAt = "2026-10-20T08:00:00+08:00"; tieB.experimentalConditions = { electrolyte: "A first alphabetically" };
    late.createdAt = "2026-10-21T00:00:00Z";
    const high = researchRecord("high", "催化剂 A", -1), low = researchRecord("low", "催化剂 A", -1.6);
    low.createdAt = "2000-01-01T00:00:00Z";
    const records = [late, low, tieB, tieA, early, high];
    const rows = (await read(records)).sheets[0].rows.slice(1);
    expect(rows.filter(row => get(row, "detectionOrdinal") === 1).map(row => get(row, "recordId"))).toEqual(["high", "z-early", "a-tie", "b-tie", "late", "low"]);
    for (let index = 0; index < rows.length; index += 3) {
      expect(new Set(rows.slice(index, index + 3).map(row => get(row, "groupId"))).size).toBe(1);
      expect(rows.slice(index, index + 3).map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3]);
    }
    expect(buildResearchExportRows(records)).toEqual(buildResearchExportRows([...records].reverse()));
  });

  it("never treats different reactions or electrolytes as one experiment and emits no condition-based repeat counter", async () => {
    const a = researchRecord("a"), b = researchRecord("b", "催化剂 A", -1.2, true), c = researchRecord("c"), d = researchRecord("d"), e = researchRecord("e"), otherMaterial = researchRecord("f", "另一材料"), otherPotential = researchRecord("g", "催化剂 A", -1.1);
    c.experimentalConditions = { electrolyte: "PBS" };
    e.createdAt = "2026-10-21T00:00:00Z";
    const rows = (await read([e, d, c, b, a, otherMaterial, otherPotential])).sheets[0].rows.slice(1);
    const first = rows.filter(row => get(row, "detectionOrdinal") === 1);
    expect(first.map(row => get(row, "recordId")).sort()).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(RESEARCH_EXPORT_HEADERS).not.toContain("电解重复编号");
    expect(new Set(first.map(row => get(row, "groupId"))).size).toBe(7);
  });

  it("keeps permanent group identity and original detection order across all/filtered/single scopes", async () => {
    const a = researchRecord("a"), b = researchRecord("b");
    const all = (await read([a, b])).sheets[0].rows.slice(1).filter(row => get(row, "recordId") === "b");
    const single = (await read([b])).sheets[0].rows.slice(1);
    expect(all.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3]);
    expect(single.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3]);
    expect(all.map(row => get(row, "groupId"))).toEqual(single.map(row => get(row, "groupId")));
    expect(col("recordId")).toBeGreaterThan(col("yieldUnit"));
    expect(col("experimentId")).toBeGreaterThan(col("yieldUnit"));
    expect(col("createdAt")).toBeGreaterThan(col("yieldUnit"));
  });

  it("keeps a summary-only electrolysis identifiable without fabricating detection parallel numbers", async () => {
    const record = researchRecord("summary-only"); record.signalValues = []; record.replicateResults = [];
    const workbook = await read([record]);
    const rows = workbook.sheets.find(sheet => sheet.name === "仅汇总记录")!.rows.slice(1);
    expect(workbook.sheets.map(sheet => sheet.name)).toEqual(["总表", "仅汇总记录"]);
    expect(rows).toHaveLength(1);
    expect(get(rows[0], "detectionOrdinal")).toBe("");
    expect(get(rows[0], "groupId")).toBe("electrolysis:summary-only");
  });

  it("places invalid/missing dates last within potential, flagged and ordered by permanent ID", async () => {
    const valid = researchRecord("z-valid"), invalid = researchRecord("b-invalid"), missing = researchRecord("a-missing");
    invalid.createdAt = "not-a-date"; missing.createdAt = "";
    const rows = (await read([invalid, valid, missing])).sheets[0].rows.slice(1).filter(row => get(row, "detectionOrdinal") === 1);
    expect(rows.map(row => get(row, "recordId"))).toEqual(["z-valid", "a-missing", "b-invalid"]);
    expect(get(rows[1], "dataStatus")).toContain("实验日期缺失或无效");
  });

  it("rejects missing/duplicate permanent IDs rather than merging records or inventing IDs", async () => {
    const a = researchRecord("a");
    await expect(recordsToXlsxBlob([a, structuredClone(a)])).rejects.toThrow("重复记录 ID");
    await expect(recordsToXlsxBlob([{ ...a, id: "" }])).rejects.toThrow("永久记录 ID");
  });

  it("removes all aggregate result columns and the electrolysis display counter from every plotting sheet", async () => {
    const workbook = await read([researchRecord("a"), researchRecord("b", "B")]);
    for (const sheet of workbook.sheets) {
      expect(sheet.rows[0]).toHaveLength(49);
      for (const name of ["电解重复编号", "Signal Mean", "Signal SD", "Saved n", "FE Mean (%)", "FE SD (%)", "Yield Mean", "Yield SD", "Saved Aggregate FE (%)", "Saved Aggregate Yield", ...SUMMARY_EXPORT_HEADERS.slice(48, -1)]) expect(sheet.rows[0]).not.toContain(name);
      expect(sheet.rows.slice(1).every(row => row.length === 49)).toBe(true);
      expect(sheet.rows[0].filter(name => name === "记录ID")).toHaveLength(1);
      expect(sheet.rows[0].filter(name => name === "电解实验分组ID")).toHaveLength(1);
    }
  });

  it("separates mixed raw and summary-only channels, preserving original historical results and sorted identities", async () => {
    const raw = researchRecord("raw"), old = researchRecord("old", "仅汇总记录");
    old.signalValues = []; old.replicateResults = [];
    old.signalStatistics!.mean = 0; old.resultSummary!.faradaicEfficiencyMean = 0;
    raw.nitriteByproduct = { enabled: true, signalValues: [], dilutionFactor: 10, electronNumber: 2,
      signalStatistics: { count: 3, mean: 0.7, sd: 0.1, rsdPercent: null },
      resultSummary: { replicateCount: 3, concentrationMean: 1, concentrationSD: 0.1, amountMolMean: 1e-6,
        amountMicromolMean: 1, amountMassMgMean: null, amountMassUnit: null, theoreticalChargeCMean: 2,
        detectedProductsTotalFE: null, concentrationUnit: "mg-N/L", faradaicEfficiencyMean: 7.123456789,
        faradaicEfficiencySD: 0.2, yieldRateMean: 2.3456789, yieldRateSD: 0.3, yieldUnit: "μmol·h⁻¹·cm⁻²" } };
    const before = structuredClone([raw, old]);
    const workbook = await read([old, raw]);
    expect(workbook.sheets.map(sheet => sheet.name)).toEqual(["总表", raw.catalystName, "仅汇总记录"]);
    expect(workbook.sheets[0].rows.slice(1).map(row => get(row, "recordId"))).toEqual(["raw", "raw", "raw"]);
    const summary = workbook.sheets.at(-1)!;
    expect(summary.rows).toHaveLength(3);
    const rawSummary = summary.rows.slice(1).find(row => get(row, "recordId") === "raw")!;
    expect(get(rawSummary, "channel")).toBe("nitriteByproduct");
    expect(get(rawSummary, "feMean")).toBe(7.123456789);
    expect(get(rawSummary, "yieldMean")).toBe(2.3456789);
    const oldRow = summary.rows.slice(1).find(row => get(row, "recordId") === "old")!;
    expect(get(oldRow, "signalMean")).toBe(0); expect(get(oldRow, "feMean")).toBe(0);
    expect(get(oldRow, "signalSD")).toBe(old.signalStatistics!.sd);
    expect(get(oldRow, "savedCount")).toBe(old.signalStatistics!.count);
    expect(get(oldRow, "feSD")).toBe(old.resultSummary!.faradaicEfficiencySD);
    expect(get(oldRow, "yieldMean")).toBe(old.resultSummary!.yieldRateMean);
    expect(get(oldRow, "yieldSD")).toBe(old.resultSummary!.yieldRateSD);
    expect(get(oldRow, "aggregateFE")).toBe(old.resultSnapshot!.faradaicEfficiencyPercent);
    expect(get(oldRow, "aggregateYield")).toBe(old.resultSnapshot!.yieldRate);
    for (const row of summary.rows.slice(1)) {
      expect(values(row, "detectionOrdinal", "rawMeasurement", "pointFE", "pointYield")).toEqual(["", "", "", ""]);
      expect(get(row, "pointStatus")).toBe("仅有汇总/无原始平行数据");
      expect(get(row, "dataStatus")).toContain("仅有汇总");
    }
    expect([raw, old]).toEqual(before);
    const sync = buildResearchWorkbook(buildResearchExportRows([old, raw]));
    expect(sync.map(sheet => sheet.sheet)).toEqual(workbook.sheets.map(sheet => sheet.name));
    for (const [index, sheet] of sync.entries()) expect(sheet.data.map(row => row.map(cell => {
      const value = typeof cell === "object" && cell !== null && "value" in cell ? cell.value : cell;
      return value instanceof Date ? value.getTime() / 86400000 + 25569 : value;
    }))).toEqual(workbook.sheets[index].rows);
  });

  it("limits displayed decimals to four with Excel formats only, preserving exact numeric values and integer ordinals", async () => {
    const raw = researchRecord("raw"), summary = researchRecord("summary");
    raw.signalValues![0] = 0.123456789012345; raw.replicateResults![0].signalValue = raw.signalValues![0];
    raw.replicateResults![0].result.faradaicEfficiencyPercent = 12.3456789012345;
    raw.replicateResults![0].result.yieldRate = 1.23456789012345e-9;
    raw.chargeC = 123456789012.345; raw.potentialV = -1.23456789;
    summary.signalValues = []; summary.replicateResults = [];
    const workbook = await read([summary, raw]);
    for (const sheet of workbook.sheets.filter(sheet => sheet.name !== "仅汇总记录")) {
      expect(get(sheet.rows[1], "rawMeasurement")).toBe(raw.signalValues![0]);
      expect(get(sheet.rows[1], "pointFE")).toBe(raw.replicateResults![0].result.faradaicEfficiencyPercent);
      expect(get(sheet.rows[1], "pointYield")).toBe(1.23456789012345e-9);
      expect(sheet.formats.get("I2")).toBe("0");
      expect(sheet.formats.get("J2")).toBe("0.####");
      expect(sheet.formats.get("L2")).toBe("0.####");
      expect(sheet.formats.get("M2")).toBe("0.####E+00");
      expect(sheet.formats.get("E2")).toBe("0.####E+00");
      expect(sheet.formats.get("D2")).toBe("0.####");
    }
    const history = workbook.sheets.at(-1)!;
    expect(history.formats.get("AW2")).toBe("0.####"); // saved signal mean
    expect(history.formats.get("AY2")).toBe("0"); // saved n
    expect(get(history.rows[1], "feMean")).toBe(summary.resultSummary!.faradaicEfficiencyMean);
    expect(history.formats.get("AZ2")).toBe("0.####");
  });

  it("sorts independent summary-only channels by potential, creation date and permanent ID without merging", async () => {
    const a = researchRecord("a"), b = researchRecord("b"), early = researchRecord("early"), high = researchRecord("high", "催化剂 A", -1);
    early.createdAt = "2026-10-19T00:00:00Z";
    const records = [b, a, early, high];
    for (const record of records) { record.signalValues = []; record.replicateResults = []; }
    const workbook = await read(records);
    expect(workbook.sheets.map(sheet => sheet.name)).toEqual(["总表", "仅汇总记录"]);
    const rows = workbook.sheets[1].rows.slice(1);
    expect(rows.map(row => get(row, "recordId"))).toEqual(["high", "early", "a", "b"]);
    expect(new Set(rows.map(row => get(row, "groupId"))).size).toBe(4);
    expect(rows.every(row => get(row, "detectionOrdinal") === "" && get(row, "rawMeasurement") === "")).toBe(true);
    expect(buildResearchExportRows(records)).toEqual(buildResearchExportRows([...records].reverse()));
  });

  it("uses the independently specified 49 Chinese headers in exact semantic order, including all historical headers", async () => {
    const expected = ["催化剂名称", "反应类型", "检测产物", "电压（V）", "库伦量（C）", "电解时间（s）", "电解液", "检测项目", "检测平行编号", "原始检测值", "原始检测值单位", "法拉第效率（%）", "产率", "产率单位", "电极面积（cm²）", "记录ID", "实验编号", "记录创建时间", "备注", "检测通道", "核磁峰位（ppm）", "原始催化剂名称", "原始数据来源", "逐点计算结果状态", "数据完整性状态", "实际原始点数", "参与统计点数", "历史汇总点数", "原始检测值状态", "电压数据状态", "电压参比基准", "标准曲线ID", "标准曲线版本", "标准曲线斜率", "标准曲线截距", "浓度单位", "稀释倍数", "电解液体积（mL）", "反应电子数", "公式版本", "计算时软件版本", "结果计算时间", "实验记录状态", "异常标记", "计算规则版本", "记录数据结构版本", "计算快照版本", "电解实验分组ID", "测试备注"];
    expect(RESEARCH_EXPORT_HEADERS).toEqual(expected);
    expect(new Set(SUMMARY_COLUMNS.map(column => column.key)).size).toBe(58);
    expect(SUMMARY_EXPORT_HEADERS.every(title => /[\u4e00-\u9fff]/.test(title))).toBe(true);
    const workbook = await read([researchMultiProductRecord(), researchRecord("other", "B")]);
    for (const sheet of workbook.sheets) expect(sheet.rows[0]).toEqual(expected);
    expect(RESEARCH_COLUMNS.map(column => column.title)).toEqual(expected);
  });

  it("exports persisted NH3 x2 and NO2 x3 from one electrolysis with channel-specific product, signal, FE, yield and unit", async () => {
    const record = researchMultiProductRecord(), before = structuredClone(record);
    const workbook = await read([record]);
    for (const sheet of workbook.sheets) {
      const rows = sheet.rows.slice(1); expect(rows).toHaveLength(5);
      expect(rows.map(row => get(row, "product"))).toEqual(["NH₃（氨）", "NH₃（氨）", "NO₂⁻（亚硝酸根）", "NO₂⁻（亚硝酸根）", "NO₂⁻（亚硝酸根）"]);
      expect(rows.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 1, 2, 3]);
      expect(rows.slice(0, 2).map(row => values(row, "rawMeasurement", "pointFE", "pointYield", "yieldUnit"))).toEqual(record.replicateResults!.map(point => [point.signalValue, point.result.faradaicEfficiencyPercent, point.result.yieldRate, point.result.yieldUnit]));
      expect(rows.slice(2).map(row => values(row, "rawMeasurement", "pointFE", "pointYield", "yieldUnit"))).toEqual(record.nitriteByproduct!.replicateResults!.map(point => [point.signalValue, point.faradaicEfficiencyPercent, point.yieldRate, point.yieldUnit]));
      expect(rows.slice(2).every(row => get(row, "detectionItem") === "NO₂⁻ 吸光度" && get(row, "signalUnit") === "Abs")).toBe(true);
      expect(rows.every(row => get(row, "recordId") === record.id && get(row, "groupId") === `electrolysis:${record.id}` && get(row, "charge") === record.chargeC && get(row, "duration") === record.durationSeconds)).toBe(true);
      expect(sheet.formats.get("L4")).toBe("0.####");
      expect(get(rows[2], "pointFE")).toBe(13.6588942045);
    }
    expect(record).toEqual(before);
  });

  it("keeps complete multi-product experiments adjacent at each potential without merging same-condition independent electrolyses", async () => {
    const a = researchMultiProductRecord("a"), b = researchMultiProductRecord("b"), high = researchMultiProductRecord("high");
    b.chargeC = 999; b.durationSeconds = 6666; high.potentialV = -1;
    const rows = (await read([b, high, a])).sheets[0].rows.slice(1);
    expect(rows.map(row => get(row, "recordId"))).toEqual([...Array(5).fill("high"), ...Array(5).fill("a"), ...Array(5).fill("b")]);
    expect(rows.slice(10).map(row => values(row, "charge", "duration", "detectionOrdinal"))).toEqual([[999, 6666, 1], [999, 6666, 2], [999, 6666, 1], [999, 6666, 2], [999, 6666, 3]]);
  });

  it("does not infer a measured nitrite product from nitrite-to-oxime reaction names and maps additional ammonia separately", async () => {
    const record = researchRecord("oxime", "A", -1.2, true);
    const ammonia = researchRecord("ammonia");
    record.additionalAnalytes = [{ analyte: "ammonia", enabled: true, signalValues: [...ammonia.signalValues!],
      signalStatistics: ammonia.signalStatistics!, dilutionFactor: 500, electronNumber: 6,
      replicateResults: ammonia.replicateResults, resultSummary: ammonia.resultSummary, anomalies: [] }];
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.map(row => get(row, "product"))).toEqual([...Array(3).fill("环己酮肟"), ...Array(3).fill("NH₃（氨）")]);
    expect(rows.map(row => get(row, "detectionOrdinal"))).toEqual([1, 2, 3, 1, 2, 3]);
    expect(rows.slice(0, 3).every(row => get(row, "nmrPeak") === "1.35")).toBe(true);
    expect(rows.slice(3).every(row => get(row, "signalUnit") === "Abs" && get(row, "channel") === "additional:ammonia")).toBe(true);
    expect(rows.some(row => get(row, "product") === "NO₂⁻（亚硝酸根）")).toBe(false);
    expect(rows.slice(3).map(row => get(row, "pointFE"))).toEqual(ammonia.replicateResults!.map(point => point.result.faradaicEfficiencyPercent));
  });

  it("can export only a saved byproduct without inventing a primary product detection", async () => {
    const record = researchMultiProductRecord(); record.signalValues = []; record.inputSnapshot.signalValues = [];
    delete record.signalValue; delete record.inputSnapshot.signalValue; delete record.resultSnapshot;
    delete record.resultSummary; delete record.signalStatistics; record.replicateResults = [];
    const workbook = await read([record]), rows = workbook.sheets[0].rows.slice(1);
    expect(workbook.sheets).toHaveLength(2); expect(rows).toHaveLength(3);
    expect(rows.every(row => get(row, "product") === "NO₂⁻（亚硝酸根）")).toBe(true);
  });

  it("does not borrow main-product point results for absent byproduct FE/yield or crossed duplicate identities", async () => {
    const record = researchMultiProductRecord();
    record.nitriteByproduct!.errorMessage = "副产物部分结果未保存";
    record.nitriteByproduct!.replicateResults![0].faradaicEfficiencyPercent = undefined as unknown as number;
    record.nitriteByproduct!.replicateResults![1].yieldRate = undefined as unknown as number;
    const all = (await read([record])).sheets[0].rows.slice(1), rows = all.slice(2);
    expect(rows.every(row => String(get(row, "dataStatus")).includes("检测通道计算错误:副产物部分结果未保存"))).toBe(true);
    expect(all.slice(0, 2).every(row => !String(get(row, "dataStatus")).includes("副产物部分结果未保存"))).toBe(true);
    expect(values(rows[0], "pointFE", "pointYield")).toEqual(["", record.nitriteByproduct!.replicateResults![0].yieldRate]);
    expect(values(rows[1], "pointFE", "pointYield")).toEqual([record.nitriteByproduct!.replicateResults![1].faradaicEfficiencyPercent, ""]);
    expect(rows.slice(0, 2).every(row => get(row, "pointStatus") === "不可逐点恢复")).toBe(true);
    record.nitriteByproduct!.replicateResults!.push(structuredClone(record.nitriteByproduct!.replicateResults![2]));
    const duplicateRows = (await read([record])).sheets[0].rows.slice(3);
    expect(values(duplicateRows[2], "pointFE", "pointYield")).toEqual(["", ""]);
  });

  it("retains multi-product summary-only history with Chinese headers and no fake raw points", async () => {
    const record = researchMultiProductRecord(); record.signalValues = []; record.replicateResults = [];
    record.nitriteByproduct!.signalValues = []; record.nitriteByproduct!.replicateResults = [];
    record.nitriteByproduct!.resultSummary = { replicateCount: 3, concentrationMean: 1, concentrationSD: 0.1,
      amountMolMean: 1e-6, amountMicromolMean: 1, amountMassMgMean: 0.014, amountMassUnit: "mg-N", theoreticalChargeCMean: 0.193,
      detectedProductsTotalFE: null, concentrationUnit: "mg-N/L", faradaicEfficiencyMean: 22.123456789,
      faradaicEfficiencySD: 2, yieldRateMean: 5.123456789, yieldRateSD: 1, yieldUnit: "μmol·h⁻¹·cm⁻²" };
    const workbook = await read([record]); expect(workbook.sheets.map(sheet => sheet.name)).toEqual(["总表", "仅汇总记录"]);
    const summary = workbook.sheets[1], rows = summary.rows.slice(1); expect(rows).toHaveLength(2);
    expect(rows.map(row => get(row, "product"))).toEqual(["NH₃（氨）", "NO₂⁻（亚硝酸根）"]);
    expect(get(rows[1], "feMean")).toBe(22.123456789);
    expect(get(rows[1], "yieldMean")).toBe(5.123456789);
    expect(get(rows[1], "savedCount")).toBe(3);
    expect(rows.every(row => values(row, "detectionOrdinal", "rawMeasurement", "pointFE", "pointYield").every(value => value === ""))).toBe(true);
    expect(summary.rows[0].slice(48)).toEqual(["信号均值", "信号标准差", "历史保存点数", "法拉第效率均值（%）", "法拉第效率标准差（%）", "产率均值", "产率标准差", "历史保存法拉第效率（%）", "历史保存产率", "测试备注"]);
  });

  it("keeps unrecognized raw product identifiers traceable instead of substituting the primary product", async () => {
    const record = researchRecord("unknown");
    record.parameterSnapshot.template.product = "future-product" as typeof record.parameterSnapshot.template.product;
    const rows = (await read([record])).sheets[0].rows.slice(1);
    expect(rows.every(row => get(row, "product") === "future-product" && String(get(row, "dataStatus")).includes("检测产物未识别:future-product"))).toBe(true);
    const missing = researchRecord("missing");
    missing.parameterSnapshot.template.product = undefined as unknown as typeof missing.parameterSnapshot.template.product;
    expect(get((await read([missing])).sheets[0].rows[1], "product")).toBe("未记录产物");
    const additional = researchRecord("additional");
    additional.additionalAnalytes = [{ analyte: "future-analyte" as "ammonia", enabled: true, signalValues: [0.9],
      signalStatistics: { count: 1, mean: 0.9, sd: null, rsdPercent: null }, dilutionFactor: 1, electronNumber: 1, anomalies: [] }];
    const future = (await read([additional])).sheets[0].rows.at(-1)!;
    expect(values(future, "product", "pointFE", "pointYield", "signalUnit")).toEqual(["future-analyte", "", "", ""]);
    expect(get(future, "dataStatus")).toContain("检测产物未识别");
  });

  it("preserves saved detection data even when its historical enabled flag is false and rejects duplicate channel identities", async () => {
    const record = researchMultiProductRecord(); record.nitriteByproduct!.enabled = false;
    expect((await read([record])).sheets[0].rows).toHaveLength(6);
    const saved = { analyte: "ammonia" as const, enabled: true, signalValues: [0.2], signalStatistics: { count: 1, mean: 0.2, sd: null, rsdPercent: null }, dilutionFactor: 1, electronNumber: 1, anomalies: [] };
    record.additionalAnalytes = [saved, structuredClone(saved)];
    await expect(recordsToXlsxBlob([record])).rejects.toThrow("通道身份重复");
  });

  it("writes valid UTC dates as numeric Excel dates with a date format and preserves long identifiers as text", async () => {
    const record = researchRecord("000123456789012345678901234567890"); record.experimentId = "000987654321098765432109876543210";
    record.createdAt = "2026-10-20T08:00:00+08:00";
    for (const sheet of (await read([record])).sheets) {
      expect(get(sheet.rows[1], "recordId")).toBe(record.id); expect(get(sheet.rows[1], "experimentId")).toBe(record.experimentId);
      expect(get(sheet.rows[1], "createdAt")).toBe(Date.parse(record.createdAt) / 86400000 + 25569);
      expect(sheet.formats.get("R2")).toBe('yyyy-mm-dd hh:mm:ss" UTC"');
      expect(typeof get(sheet.rows[1], "calculatedAt")).toBe("number");
    }
    record.createdAt = "invalid-date";
    const invalid = (await read([record])).sheets[0].rows[1];
    expect(get(invalid, "createdAt")).toBe("invalid-date"); expect(get(invalid, "dataStatus")).toContain("实验日期缺失或无效");
  });
});
