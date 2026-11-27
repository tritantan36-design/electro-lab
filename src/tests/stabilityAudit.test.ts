import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { recordsToFlatCsv } from "@/src/features/export/recordsExport";
import { quoteCsvCell, sanitizeSpreadsheetText } from "@/src/features/export/spreadsheetSafety";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";

const template = { ...defaultTemplates.find((item) => item.id === "no3-to-nh3")!, dilutionFactor: 50 };
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
const input: ExperimentInput = {
  reactionTemplateId: template.id,
  catalystName: "Audit-Material",
  potentialV: -1.1,
  durationSeconds: 3600,
  chargeC: 120,
  signalValues: [0.2],
  signalValue: 0.2,
};
const result = calculateExperiment({ input, template, standardCurve: curve })!;

function makeRecords(count: number): ExperimentRecord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `audit-${index}`,
    experimentId: `20260827-${String(index + 1).padStart(4, "0")}`,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: `Material-${index % 20}`,
    potentialV: -0.8 - (index % 8) * 0.1,
    durationSeconds: 3600,
    chargeC: 120,
    signalValues: [0.2],
    signalValue: 0.2,
    signalType: template.signalType,
    createdAt: `2026-08-${String((index % 27) + 1).padStart(2, "0")}T08:00:00.000Z`,
    updatedAt: "2026-08-27T08:00:00.000Z",
    status: "normal" as const,
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: { ...input, catalystName: `Material-${index % 20}`, potentialV: -0.8 - (index % 8) * 0.1 },
    parameterSnapshot: { template, standardCurve: curve, electrodeAreaCm2: template.electrodeAreaCm2 },
    resultSnapshot: result,
    revisionCount: 0,
  }));
}

describe("Phase 5H stability contracts", () => {
  it("neutralizes all spreadsheet formula prefixes while preserving normal text", () => {
    expect(sanitizeSpreadsheetText("=1+1")).toBe("'=1+1");
    expect(sanitizeSpreadsheetText(" +cmd")).toBe("' +cmd");
    expect(sanitizeSpreadsheetText("\t-2+3")).toBe("'\t-2+3");
    expect(sanitizeSpreadsheetText("@SUM(1,1)")).toBe("'@SUM(1,1)");
    expect(sanitizeSpreadsheetText("ordinary text")).toBe("ordinary text");
    expect(quoteCsvCell('=1+"2"')).toBe('"\'=1+""2"""');
  });

  it("keeps a synchronous single-flight guard around record creation", () => {
    const source = readFileSync(resolve(process.cwd(), "src/hooks/useElectroLab.ts"), "utf8");
    expect(source).toContain("if (saveInFlightRef.current)");
    expect(source).toContain("saveInFlightRef.current = true");
    expect(source).toContain("finally {");
    expect(source).toContain("saveInFlightRef.current = false");
  });

  it.each([500, 1000])("aggregates and exports %i saved records without failure", (count) => {
    const records = makeRecords(count);
    const startedAt = performance.now();
    const viewModel = buildInsightsViewModel({
      records,
      templates: defaultTemplates,
      filters: {
        catalystName: "",
        reactionTemplateId: template.id,
        timeRange: "all",
        customStart: "",
        customEnd: "",
      },
    });
    const csv = recordsToFlatCsv(records);
    const elapsedMs = performance.now() - startedAt;

    expect(viewModel.filteredRecords).toHaveLength(count);
    expect(viewModel.materialRanking).toHaveLength(20);
    expect(csv.split("\r\n")).toHaveLength(count + 1);
    expect(elapsedMs).toBeLessThan(5000);
  });
});
