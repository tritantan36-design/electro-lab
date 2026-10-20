import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import {
  buildRecordExportRows,
  buildRecordExportSheet,
  recordExportFilename,
  RECORD_EXPORT_HEADERS,
  RECORDS_WORKSHEET_NAME,
  recordsToFlatCsv,
  recordsToXlsxBlob,
} from "@/src/features/export/recordsExport";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { buildRecordsViewModel } from "@/src/viewmodels/recordsViewModel";
import { RESEARCH_EXPORT_HEADERS } from "@/src/features/export/researchRows";
import { researchColumnIndex } from "@/src/features/export/researchColumns";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function makeRecord(id: string, material: string, createdAt: string, note?: string, signalValue = 0.2): ExperimentRecord {
  const input: ExperimentInput = { reactionTemplateId: template.id, catalystName: material, potentialV: -1, durationSeconds: 3600, chargeC: 120, signalValues: [signalValue], signalValue };
  const result = calculateExperiment({ input, template, standardCurve: curve })!;
  return {
    id, experimentId: `20260822-${id.toUpperCase()}`, reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: material,
    potentialV: -1, durationSeconds: 3600, chargeC: 120, signalValues: [signalValue], signalValue,
    signalType: template.signalType, createdAt, updatedAt: createdAt, status: "normal", anomalyFlags: [],
    anomalyNote: note, deletedAt: null, inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve, electrodeAreaCm2: template.electrodeAreaCm2 },
    resultSnapshot: result, revisionCount: 0,
  };
}

function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const text = csv.replace(/^\uFEFF/, "");
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted && char === '"' && text[index + 1] === '"') { cell += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  row.push(cell); rows.push(row);
  return rows;
}

describe("Phase 4B flat record export", () => {
  const records = [
    makeRecord("a", "中文材料", "2026-08-20T01:02:03.000Z", "含逗号, 双引号\"\n和换行"),
    makeRecord("b", "Other", "2026-08-21T01:02:03.000Z", undefined, 0.22),
    makeRecord("c", "中文材料", "2026-08-22T01:02:03.000Z", "", 0.24),
  ];

  it("exports one CSV row per record with BOM, Chinese and correct quoting", () => {
    const csv = recordsToFlatCsv(records), parsed = parseCsv(csv);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(parsed).toHaveLength(4);
    expect(parsed[0]).toEqual(RECORD_EXPORT_HEADERS);
    expect(parsed[1][1]).toBe("20260822-A");
    expect(parsed[1][3]).toBe("中文材料");
    expect(parsed[1][19]).toBe("含逗号, 双引号\"\n和换行");
  });

  it("exports missing values as blank and keeps numeric data unformatted", () => {
    const rows = buildRecordExportRows(records);
    expect(rows[1][19]).toBe("");
    expect(typeof rows[0][4]).toBe("number");
    expect(typeof rows[0][5]).toBe("number");
    expect(typeof rows[0][13]).toBe("number");
    expect(rows[0][18]).toBe("2026-08-20T01:02:03.000Z");
  });

  it("neutralizes spreadsheet formulas in user-authored CSV cells", () => {
    const hostile = makeRecord(
      "formula",
      '=HYPERLINK("https://example.invalid","open")',
      "2026-08-22T01:02:03.000Z",
      "  @SUM(1,1)",
    );
    const parsed = parseCsv(recordsToFlatCsv([hostile]));

    expect(parsed[1][3]).toBe(`'=HYPERLINK("https://example.invalid","open")`);
    expect(parsed[1][19]).toBe("'  @SUM(1,1)");
  });

  it("uses the Records ViewModel filtered and sorted order for Current Results", () => {
    const viewModel = buildRecordsViewModel({ records, templates: defaultTemplates, filters: {
      query: "", materialName: "中文材料", reactionTemplateId: "all", timeFilter: "all", customStart: "", customEnd: "",
      quickFilter: "all", sort: "createdDesc", showTrash: false,
    } });
    expect(viewModel.filteredRecords.map((record) => record.id)).toEqual(["c", "a"]);
    expect(buildRecordExportRows(viewModel.filteredRecords).map((row) => row[0])).toEqual(["c", "a"]);
  });

  it("generates research XLSX with a total sheet and numeric cells", async () => {
    const sheet = buildRecordExportSheet(records), blob = await recordsToXlsxBlob(records);
    const signature = Array.from(new Uint8Array(await blob.slice(0, 2).arrayBuffer()));
    expect(RECORDS_WORKSHEET_NAME).toBe("总表");
    expect(sheet).toHaveLength(4);
    expect(sheet[0].map((cell) => typeof cell === "object" && cell !== null && "value" in cell ? cell.value : cell)).toEqual(RESEARCH_EXPORT_HEADERS);
    expect(sheet[1][researchColumnIndex("duration")]).toEqual(expect.objectContaining({ type: Number, value: 3600 }));
    expect(sheet[1][0]).toEqual(expect.objectContaining({ value: "Other" }));
    expect(signature).toEqual([0x50, 0x4b]);
    expect(blob.size).toBeGreaterThan(1000);
  });

  it("uses stable filtered/all filenames", () => {
    const date = new Date("2026-08-22T12:00:00.000Z");
    expect(recordExportFilename("filtered", date)).toBe("electro-lab-records-filtered-2026-08-22.xlsx");
    expect(recordExportFilename("all", date)).toBe("electro-lab-records-2026-08-22.xlsx");
  });
});
