import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildMaterialComparison, materialComparisonReferenceIssue } from "@/src/features/insights/materialComparison";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function makeRecord({
  id,
  catalystName = "A",
  potentialV = -1.2,
  fe = 50,
  createdAt = "2026-09-01T00:00:00.000Z",
  electrolyte = "0.5 M NaOH",
}: {
  id: string;
  catalystName?: string;
  potentialV?: number;
  fe?: number;
  createdAt?: string;
  electrolyte?: string;
}): ExperimentRecord {
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    catalystName,
    potentialV,
    durationSeconds: 3600,
    chargeC: 100,
    signalValue: 0.4,
    experimentalConditions: { electrolyte },
  };
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result) throw new Error("fixture calculation failed");
  return {
    id,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName,
    potentialV,
    durationSeconds: 3600,
    chargeC: 100,
    signalValue: 0.4,
    signalType: template.signalType,
    createdAt,
    updatedAt: createdAt,
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: { ...result, faradaicEfficiencyPercent: fe },
    revisionCount: 0,
  };
}

function withFe(record: ExperimentRecord, fe: number): ExperimentRecord {
  return {
    ...record,
    resultSnapshot: record.resultSnapshot
      ? { ...record.resultSnapshot, faradaicEfficiencyPercent: fe }
      : null,
    resultSummary: undefined,
  };
}

function comparison(records: ExperimentRecord[], materials = ["A", "B"], expectedProduct: "ammonia" | "oxime" | null = "ammonia") {
  return buildMaterialComparison({ records, templates: defaultTemplates, materials, expectedProduct });
}

describe("material performance comparison data", () => {
  it("checks only selected eligible reference scales without converting values or rejecting harmless prefixes", () => {
    const a = makeRecord({ id: "a" }), b = makeRecord({ id: "b", catalystName: "B" }), c = makeRecord({ id: "c", catalystName: "C" });
    a.parameterSnapshot.voltageReference = "V vs Hg/HgO";
    b.parameterSnapshot.voltageReference = "  vs Hg/HgO  ";
    c.parameterSnapshot.voltageReference = "V vs Ag/AgCl";
    const before = JSON.stringify([a, b, c]), result = comparison([a, b, c], ["A", "B", "C"]);
    expect(materialComparisonReferenceIssue(result.materials[0], result.materials[1])).toBeNull();
    expect(materialComparisonReferenceIssue(result.materials[0], result.materials[2])).toContain("电位参比不一致");
    expect(result.materials[0].points[0].potential).toBe(-1.2);
    expect(JSON.stringify([a, b, c])).toBe(before);
    const empty = comparison([], ["B"]).materials[0];
    expect(materialComparisonReferenceIssue(result.materials[0], empty)).toBeNull();
  });
  it("preserves reference identity and rejects a material mixing reference scales before best-point selection", () => {
    const a = makeRecord({ id: "a" }), b = makeRecord({ id: "b" });
    a.parameterSnapshot.voltageReference = "V vs Hg/HgO";
    b.parameterSnapshot.voltageReference = "V vs Ag/AgCl";
    const material = comparison([a, b], ["A"]).materials[0];
    expect(material.referenceStatus).toBe("mixed");
    expect(material.points).toEqual([]);
    expect(material.history.map(row => row.id)).toEqual(["a", "b"]);
  });
  it("refuses unknown saved reference scales without treating missing FE as a comparison blocker", () => {
    const unknown = makeRecord({ id: "unknown" }); unknown.parameterSnapshot.voltageReference = "未知";
    expect(comparison([unknown], ["A"]).materials[0].referenceStatus).toBe("unknown");
    expect(comparison([unknown], ["A"]).materials[0].points).toEqual([]);
    unknown.resultSnapshot = null; unknown.resultSummary = undefined;
    expect(comparison([unknown], ["A"]).materials[0].referenceStatus).toBe("not-applicable");
  });
  it("retains unreachable mixed-history records separately without fabricating plotted points", () => {
    const valid = makeRecord({ id: "valid" }), missing = makeRecord({ id: "missing", potentialV: -1.5 });
    missing.resultSnapshot = null; missing.resultSummary = undefined;
    const invalid = makeRecord({ id: "invalid", potentialV: Number.NaN });
    const material = comparison([valid, missing, invalid], ["A"]).materials[0];
    expect(material.points.map(point => point.recordIds)).toEqual([["valid"]]);
    expect(material.unplottedHistory.map(row => row.id)).toEqual(["missing", "invalid"]);
    expect(new Set([...material.potentialExperiments.flatMap(point => point.allRecords.map(row => row.id)),
      ...material.unplottedHistory.map(row => row.id)])).toEqual(new Set(["valid", "missing", "invalid"]));
  });
  it("shares single-material best-condition details while keeping all independent same-potential records", () => {
    const records = [withFe(makeRecord({ id: "a", fe: 50, electrolyte: "KOH" }), 50),
      withFe(makeRecord({ id: "b", fe: 0, electrolyte: "KOH" }), 0),
      withFe(makeRecord({ id: "c", fe: 36, electrolyte: "NaOH" }), 36),
      withFe(makeRecord({ id: "d", fe: 40, electrolyte: "NaOH" }), 40)];
    records[2].chargeC = 200; records[3].chargeC = 250;
    records[2].durationSeconds = records[3].durationSeconds = 7200;
    const before = JSON.stringify(records), material = comparison(records, ["A"]).materials[0];
    const single = buildInsightsViewModel({ records, templates: defaultTemplates,
      filters: { catalystName: "A", reactionTemplateId: template.id, timeRange: "all", customStart: "", customEnd: "" } });
    expect(material.points[0]).toMatchObject({ mean: 38, count: 2, recordIds: ["c", "d"] });
    expect(material.potentialExperiments[0].best.mean).toBe(single.potentialExperiments[0].best.mean);
    expect(material.potentialExperiments[0].best.conditionRows).toEqual(single.potentialExperiments[0].best.conditionRows);
    expect(material.potentialExperiments[0].best.rawRecords.map(row => row.id)).toEqual(["c", "d"]);
    expect(material.potentialExperiments[0].allRecords.map(row => row.id)).toEqual(["a", "b", "c", "d"]);
    expect(material.sourceRecords.map(row => row.chargeC)).toEqual([100, 100, 200, 250]);
    expect(JSON.stringify(records)).toBe(before);
  });
  it("keeps invalid saved FE in all-record details but not in the plotted/best group", () => {
    const valid = makeRecord({ id: "valid", fe: 30 }), missing = makeRecord({ id: "missing" });
    missing.resultSnapshot = null; missing.resultSummary = undefined;
    const material = comparison([valid, missing], ["A"]).materials[0];
    expect(material.potentialExperiments[0].best.recordIds).toEqual(["valid"]);
    expect(material.potentialExperiments[0].allRecords.map(row => row.id)).toEqual(["missing", "valid"]);
    expect(material.potentialExperiments[0].allRecords[0].valueLabel).toBe("—");
  });
  it("uses the existing per-potential best complete-condition mean instead of the highest single record", () => {
    const records = [
      withFe(makeRecord({ id: "a-1", fe: 80 }), 80),
      withFe(makeRecord({ id: "a-2", fe: 20, createdAt: "2026-09-02T00:00:00.000Z" }), 20),
      withFe(makeRecord({ id: "a-3", fe: 60, electrolyte: "0.5 M NaOH + 30 mM CYC", createdAt: "2026-09-03T00:00:00.000Z" }), 60),
      withFe(makeRecord({ id: "a-4", potentialV: -1.3, fe: 40, createdAt: "2026-09-04T00:00:00.000Z" }), 40),
      withFe(makeRecord({ id: "b-1", catalystName: "B", fe: 30 }), 30),
      withFe(makeRecord({ id: "b-2", catalystName: "B", potentialV: -1.3, fe: 70 }), 70),
    ];
    const before = JSON.stringify(records);
    const result = comparison(records);
    const materialA = result.materials.find((item) => item.material === "A")!;
    const materialB = result.materials.find((item) => item.material === "B")!;

    expect(materialA.points.map((point) => [point.potential, point.mean, point.count])).toEqual([
      [-1.3, 40, 1],
      [-1.2, 60, 1],
    ]);
    expect(materialB.points.map((point) => [point.potential, point.mean])).toEqual([
      [-1.3, 70],
      [-1.2, 30],
    ]);
    expect(result.defaultA).toBe("B");
    expect(result.defaultB).toBe("A");
    expect(JSON.stringify(records)).toBe(before);
  });

  it("keeps every independent saved experiment in history, including repeated potentials", () => {
    const records = [
      withFe(makeRecord({ id: "a-late", fe: 40, createdAt: "2026-09-03T00:00:00.000Z" }), 40),
      withFe(makeRecord({ id: "a-early-b", fe: 20, createdAt: "2026-09-01T00:00:00.000Z" }), 20),
      withFe(makeRecord({ id: "a-early-a", fe: 90, createdAt: "2026-09-01T00:00:00.000Z" }), 90),
    ];
    const materialA = comparison(records, ["A"]).materials[0];

    expect(materialA.recordCount).toBe(3);
    expect(materialA.points).toHaveLength(1);
    expect(materialA.points[0].mean).toBe(50);
    expect(materialA.history.map((row) => row.id)).toEqual(["a-early-a", "a-early-b", "a-late"]);
    expect(materialA.history.map((row) => row.feLabel)).toEqual(["90.00%", "20.00%", "40.00%"]);
  });

  it("drops deleted and invalid chart points without hiding saved history values", () => {
    const complete = withFe(makeRecord({ id: "complete", fe: 40 }), 40);
    const missing = withFe(makeRecord({ id: "missing", fe: 20 }), 20);
    missing.resultSnapshot = null;
    missing.resultSummary = undefined;
    const invalidPotential = withFe(makeRecord({ id: "invalid-potential", potentialV: Number.NaN }), 30);
    const deleted = { ...complete, id: "deleted", deletedAt: "2026-09-02T00:00:00.000Z" };
    const result = comparison([complete, missing, invalidPotential, deleted], ["A"]).materials[0];

    expect(result.recordCount).toBe(3);
    expect(result.points.map((point) => point.potential)).toEqual([-1.2]);
    expect(result.points[0].mean).toBe(40);
    expect(result.history.map((row) => row.id)).toEqual(["complete", "missing", "invalid-potential"]);
    expect(result.history.find((row) => row.id === "missing")?.feLabel).toBe("—");
    expect(result.history.find((row) => row.id === "invalid-potential")?.potentialLabel).toBe("—");
    expect(result.history.some((row) => row.id === "deleted")).toBe(false);
    expect(result.emptyReason).toBeNull();
  });

  it("reports an explicit empty reason instead of plotting zero for materials without usable data", () => {
    const noRecords = comparison([withFe(makeRecord({ id: "b-1", catalystName: "B" }), 20)], ["A", "B"]).materials
      .find((item) => item.material === "A")!;
    const invalid = withFe(makeRecord({ id: "a-1" }), 20);
    invalid.resultSnapshot = null;
    invalid.resultSummary = undefined;
    const noValidData = comparison([invalid], ["A"]).materials[0];

    expect(noRecords.emptyReason).toBe("no-records");
    expect(noRecords.points).toEqual([]);
    expect(noValidData.emptyReason).toBe("no-valid-data");
    expect(noValidData.points).toEqual([]);
    expect(noValidData.history[0].feLabel).toBe("—");
  });

  it("keeps A and B identity separate and trims the saved catalyst name", () => {
    const records = [
      withFe(makeRecord({ id: "a", catalystName: " A ", fe: 50 }), 50),
      withFe(makeRecord({ id: "a2", catalystName: "A2", fe: 60 }), 60),
    ];
    const result = comparison(records, ["A", "A2"]);
    const materialA = result.materials.find((item) => item.material === "A")!;
    const materialA2 = result.materials.find((item) => item.material === "A2")!;

    expect(materialA.history.map((row) => row.id)).toEqual(["a"]);
    expect(materialA2.history.map((row) => row.id)).toEqual(["a2"]);
    expect(result.defaultA).not.toBe(result.defaultB);
  });

  it("extends the saved product dimension and flags a legacy product mismatch", () => {
    const legacy = withFe(makeRecord({ id: "legacy", fe: 30 }), 30);
    legacy.parameterSnapshot = { ...legacy.parameterSnapshot, reactionTemplateProduct: "ammonia" };
    const expectedOxime = comparison([legacy], ["A"], "oxime").materials[0];

    expect(expectedOxime.products).toEqual(["oxime", "ammonia"]);
    const current = withFe(makeRecord({ id: "a" }), 30);
    current.parameterSnapshot = { ...current.parameterSnapshot, reactionTemplateProduct: "oxime" };
    expect(comparison([current], ["A"], "oxime").materials[0].products).toEqual(["oxime"]);
  });

  it("keeps a saved FE of zero as a real point and never substitutes an average", () => {
    const material = comparison([withFe(makeRecord({ id: "zero", fe: 0 }), 0)], ["A"]).materials[0];
    expect(material.points).toHaveLength(1);
    expect(material.points[0].mean).toBe(0);
    expect(material.history[0].feLabel).toBe("0.00%");
    expect(material.emptyReason).toBeNull();
  });

  it("follows the current material name instead of a renamed or stale option", () => {
    const records = [withFe(makeRecord({ id: "renamed", catalystName: "A-new", fe: 30 }), 30)];
    const stale = comparison(records, ["A-old"]).materials[0];
    const current = comparison(records, ["A-new"]).materials[0];

    expect(stale.emptyReason).toBe("no-records");
    expect(stale.history).toEqual([]);
    expect(current.history.map((row) => row.id)).toEqual(["renamed"]);
    expect(current.points).toHaveLength(1);
  });

  it("chooses two different defaults and leaves the second empty when only one material exists", () => {
    const three = comparison([
      withFe(makeRecord({ id: "a", catalystName: "A", fe: 10 }), 10),
      withFe(makeRecord({ id: "b", catalystName: "B", fe: 30 }), 30),
      withFe(makeRecord({ id: "c", catalystName: "C", fe: 20 }), 20),
    ], ["A", "B", "C"]);
    const single = comparison([withFe(makeRecord({ id: "a", catalystName: "A" }), 10)], ["A"]);

    expect(three.defaultA).toBe("B");
    expect(three.defaultB).toBe("C");
    expect(three.defaultA).not.toBe(three.defaultB);
    expect(single.defaultA).toBe("A");
    expect(single.defaultB).toBe("");
  });

  it("uses only the current insight filter scope and is absent in single-material mode", () => {
    const records = [
      withFe(makeRecord({ id: "a-july", fe: 30, createdAt: "2026-07-15T00:00:00.000Z" }), 30),
      withFe(makeRecord({ id: "a-august", fe: 40, createdAt: "2026-08-15T00:00:00.000Z" }), 40),
      withFe(makeRecord({ id: "b-july", catalystName: "B", fe: 60, createdAt: "2026-07-16T00:00:00.000Z" }), 60),
    ];
    const filters = { reactionTemplateId: template.id, timeRange: "custom" as const, customStart: "2026-07-01", customEnd: "2026-07-31" };
    const all = buildInsightsViewModel({ records, templates: defaultTemplates, filters: { ...filters, catalystName: "" } });
    const single = buildInsightsViewModel({ records, templates: defaultTemplates, filters: { ...filters, catalystName: "A" } });

    expect(all.materialComparison?.materials.map((item) => [item.material, item.recordCount])).toEqual([["A", 1], ["B", 1]]);
    expect(all.materialComparison?.materials.find((item) => item.material === "A")?.history.map((row) => row.id)).toEqual(["a-july"]);
    expect(single.materialComparison).toBeNull();
  });
});
