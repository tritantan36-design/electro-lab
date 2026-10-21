import { describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import writeXlsxFile from "write-excel-file/browser";
import { buildResearchWorkbook, recordsToXlsxBlob, researchAutoFilter } from "@/src/features/export/recordsExport";
import { buildResearchExportRows } from "@/src/features/export/researchRows";
import { researchColumnIndex } from "@/src/features/export/researchColumns";
import { researchRecord, researchMultiProductRecord } from "./helpers/researchExportFixture";
import { readResearchXlsx } from "./helpers/readResearchXlsx";

function fixtures() {
  const a = researchMultiProductRecord("a"); a.catalystName = "A";
  a.nitriteByproduct!.signalValues = a.nitriteByproduct!.signalValues.slice(0, 1);
  a.nitriteByproduct!.replicateResults = a.nitriteByproduct!.replicateResults!.slice(0, 1);
  const b = structuredClone(a); b.id = "b"; b.experimentId = "TEST-b"; delete b.nitriteByproduct;
  const c = structuredClone(b); c.id = "c"; c.experimentId = "TEST-c";
  c.signalValues = c.signalValues!.slice(0, 1); c.inputSnapshot.signalValues = [...c.signalValues];
  c.replicateResults = c.replicateResults!.slice(0, 1);
  c.signalStatistics!.count = 1; c.resultSummary!.replicateCount = 1;
  const summary = researchRecord("summary", "辅助表材料");
  delete summary.signalValues; delete summary.signalValue; delete summary.replicateResults;
  delete summary.inputSnapshot.signalValues; delete summary.inputSnapshot.signalValue;
  return [researchRecord("other-c", "C"), b, summary, researchRecord("other-b", "B"), c, a];
}

describe("material worksheet fills in actual XLSX", () => {
  it("alternates immutable records within each sheet, preserving all non-fill content", async () => {
    const records = fixtures(), before = structuredClone(records);
    const sheets = buildResearchWorkbook(buildResearchExportRows(records));
    // Pre-change layout: same writer/settings and cells, but no body fill on any sheet.
    const legacy = sheets.map(sheet => ({ ...sheet, data: sheet.data.map((row, index) => row.map(cell => {
      if (index === 0 || !cell || typeof cell !== "object") return cell;
      const copy = { ...cell }; if ("backgroundColor" in copy) delete copy.backgroundColor; return copy;
    })) }));
    const baselineBlob = await writeXlsxFile(legacy, { features: [researchAutoFilter], fontFamily: "Arial", fontSize: 11 }).toBlob();
    const actualBlob = await recordsToXlsxBlob(records);
    if (process.env.XLSX_COLOR_EVIDENCE_DIR) {
      const directory = resolve(process.env.XLSX_COLOR_EVIDENCE_DIR), part = relative(resolve("outputs"), directory);
      if (!part || part.startsWith("..") || isAbsolute(part)) throw Error("Evidence must stay inside project outputs");
      mkdirSync(directory, { recursive: true });
      for (const [name, blob] of [["baseline", baselineBlob], ["actual", actualBlob]] as const) {
        writeFileSync(resolve(directory, `${name}.xlsx`), Buffer.from(await blob.arrayBuffer()));
      }
    }
    const baseline = await readResearchXlsx(baselineBlob);
    const actual = await readResearchXlsx(actualBlob);
    if (process.env.XLSX_COLOR_BASELINE_FILE) {
      // Optional retained pre-edit bytes, in addition to the reproducible legacy layout above.
      const original = await readResearchXlsx(new Blob([readFileSync(process.env.XLSX_COLOR_BASELINE_FILE)]));
      const preserved = (book: typeof original) => book.sheets.map(({ name, rows, xml, formats, cellAppearance }) => ({
        name, rows, xml: xml.replace(/ s="\d+"/g, ""), formats,
        styles: [...cellAppearance].map(([address, style]) => [address, style.other,
          name === "总表" || name === "仅汇总记录" || /\D1$/.test(address) ? style.fill : null]),
      }));
      expect(preserved(actual)).toEqual(preserved(original));
    }
    expect(actual.sheets.map(s => s.name)).toEqual(["总表", "A", "B", "C", "仅汇总记录"]);
    for (const [index, sheet] of actual.sheets.entries()) {
      const previous = baseline.sheets[index];
      expect(sheet.rows).toEqual(previous.rows);
      expect(sheet.formats).toEqual(previous.formats);
      expect(sheet.xml.replace(/ s="\d+"/g, "")).toBe(previous.xml.replace(/ s="\d+"/g, ""));
      expect(sheet.formulaCount).toBe(0);
      for (const [address, style] of sheet.cellAppearance) {
        const old = previous.cellAppearance.get(address)!;
        expect(style.other).toBe(old.other);
        if (index === 0 || index === 4 || /\D1$/.test(address)) {
          expect(style.fill).toBe(old.fill);
        } else {
          const rowNumber = Number(address.replace(/\D/g, ""));
          const id = sheet.rows[rowNumber - 1][researchColumnIndex("recordId")];
          expect(style.fill).toContain(id === "b" ? "EAF3FA" : "EAF5EC");
          expect(style.fill).toContain('patternType="solid"');
        }
      }
    }
    const ownRows = actual.sheets[1].rows.slice(1);
    expect(ownRows.map(row => row[researchColumnIndex("recordId")])).toEqual(["a", "a", "a", "b", "b", "c"]);
    expect(ownRows.map(row => row[researchColumnIndex("detectionOrdinal")])).toEqual([1, 2, 1, 1, 2, 1]);
    expect(ownRows.map(row => row[researchColumnIndex("product")])).toEqual(["NH₃（氨）", "NH₃（氨）", "NO₂⁻（亚硝酸根）", "NH₃（氨）", "NH₃（氨）", "NH₃（氨）"]);
    expect(ownRows[0][researchColumnIndex("pointFE")]).toBe(ownRows[3][researchColumnIndex("pointFE")]);
    expect(records).toEqual(before);
  });

  it("starts filtered single-material export at green and safely names long/special materials", async () => {
    const name = "特殊/材料:*?[]".repeat(9);
    const { sheets } = await readResearchXlsx(await recordsToXlsxBlob([researchRecord("one", name)]));
    expect(sheets).toHaveLength(2);
    expect(sheets[1].name.length).toBeLessThanOrEqual(31);
    expect(sheets[1].name).not.toMatch(/[\\/?*\[\]:]/);
    expect(sheets[1].cellAppearance.get("A2")!.fill).toContain("EAF5EC");
    expect(sheets[0].cellAppearance.get("A2")!.fill).not.toContain("EAF5EC");
  });

  it("keeps total-only/summary exports uncolored and empty exports empty", async () => {
    const summary = fixtures()[2];
    const { sheets } = await readResearchXlsx(await recordsToXlsxBlob([summary]));
    expect(sheets.map(s => s.name)).toEqual(["总表", "仅汇总记录"]);
    expect(sheets[0].rows).toHaveLength(1);
    expect(sheets[1].cellAppearance.get("A2")!.fill).not.toMatch(/EAF5EC|EAF3FA/);
    expect(buildResearchWorkbook([])[0].data).toHaveLength(1);
    await expect(recordsToXlsxBlob([])).rejects.toThrow("没有可导出的实验记录");
  });

  it("preserves an independently written total-only worksheet", async () => {
    const total = buildResearchWorkbook(buildResearchExportRows(fixtures()))[0];
    const { sheets } = await readResearchXlsx(await writeXlsxFile([total], { features: [researchAutoFilter], fontFamily: "Arial", fontSize: 11 }).toBlob());
    expect(sheets).toHaveLength(1);
    expect(sheets[0].name).toBe("总表");
    for (const [address, style] of sheets[0].cellAppearance) {
      expect(style.fill).not.toMatch(/EAF5EC|EAF3FA/);
      if (/\D1$/.test(address)) expect(style.fill).toContain("E6F0EF");
    }
  });

  it("restarts filtered records at green without condition-based merging", async () => {
    const records = fixtures().filter(record => ["b", "c"].includes(record.id));
    const { sheets } = await readResearchXlsx(await recordsToXlsxBlob(records));
    expect(sheets[1].rows.slice(1).map(row => row[researchColumnIndex("recordId")])).toEqual(["b", "b", "c"]);
    for (const address of ["A2", "AV2", "A3", "AV3"]) expect(sheets[1].cellAppearance.get(address)!.fill).toContain("EAF5EC");
    for (const address of ["A4", "AV4"]) expect(sheets[1].cellAppearance.get(address)!.fill).toContain("EAF3FA");
  });

  it("preserves missing and duplicate permanent-ID rejection", async () => {
    const record = researchRecord();
    await expect(recordsToXlsxBlob([record, structuredClone(record)])).rejects.toThrow("重复记录 ID");
    await expect(recordsToXlsxBlob([{ ...record, id: "" }])).rejects.toThrow("缺少永久记录 ID");
  });

  it("uses raw immutable IDs even when formula-safe display strings collide", async () => {
    const a = researchRecord("=id", "A"), b = researchRecord("'=id", "A");
    const { sheets } = await readResearchXlsx(await recordsToXlsxBlob([a, b]));
    // '=id sorts first; both display safely as '=id, but their independent IDs must not merge.
    expect(sheets[1].rows.slice(1).map(row => row[researchColumnIndex("recordId")])).toEqual(Array(6).fill("'=id"));
    for (let row = 2; row <= 7; row++) expect(sheets[1].cellAppearance.get(`A${row}`)!.fill).toContain(row < 5 ? "EAF5EC" : "EAF3FA");
  });
});
