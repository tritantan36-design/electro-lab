import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { applyRecordFilters, buildRecordDateRange, hasActiveRecordFilters, type RecordFilterState } from "@/src/features/experiments/filters";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

const defaultFilters: RecordFilterState = {
  query: "",
  materialName: "",
  reactionTemplateId: "all",
  timeFilter: "all",
  customStart: "",
  customEnd: "",
  sort: "createdDesc",
  quickFilter: "all",
  showTrash: false,
};

function makeRecord(id: string, patch: Partial<ExperimentInput> & { createdAt: string }): ExperimentRecord {
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    catalystName: "Bi-CeOx",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC: 320,
    signalValue: 0.426,
    ...patch,
  };
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null || input.signalValue === null) {
    throw new Error("invalid fixture");
  }
  return {
    id,
    reactionTemplateId: input.reactionTemplateId,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValue: input.signalValue,
    signalType: template.signalType,
    createdAt: patch.createdAt,
    updatedAt: patch.createdAt,
    status: result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: result.anomalyFlags,
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

describe("record filters", () => {
  it("filters by reaction, time range and query", () => {
    const records = [
      makeRecord("a", { catalystName: "Bi-CeOx", createdAt: "2026-07-30T08:00:00.000Z" }),
      makeRecord("b", { catalystName: "Cu/N-C", createdAt: "2026-07-29T08:00:00.000Z" }),
      makeRecord("c", { catalystName: "Bi-CeOx", reactionTemplateId: "no2-to-nh3", createdAt: "2026-06-15T08:00:00.000Z" }),
    ];

    const filtered = applyRecordFilters(
      records,
      {
        ...defaultFilters,
        query: "bi",
        reactionTemplateId: "no3-to-nh3",
        timeFilter: "last30",
      },
      new Date("2026-07-31T12:00:00.000Z"),
    );

    expect(filtered.map((record) => record.id)).toEqual(["a"]);
  });

  it("filters by an exact shared material selection", () => {
    const records = [
      makeRecord("a", { catalystName: "Bi-CeOx", createdAt: "2026-07-30T08:00:00.000Z" }),
      makeRecord("b", { catalystName: "Bi-CeOx-2", createdAt: "2026-07-30T09:00:00.000Z" }),
    ];
    expect(applyRecordFilters(records, { ...defaultFilters, materialName: "Bi-CeOx" }).map((record) => record.id)).toEqual(["a"]);
  });

  it("sorts records with the selected custom sort option", () => {
    const records = [
      makeRecord("low", { potentialV: -1.4, signalValue: 0.3, createdAt: "2026-07-29T08:00:00.000Z" }),
      makeRecord("high", { potentialV: -1.0, signalValue: 0.8, createdAt: "2026-07-30T08:00:00.000Z" }),
    ];

    expect(applyRecordFilters(records, { ...defaultFilters, sort: "potentialAsc" }).map((record) => record.id)).toEqual(["low", "high"]);
    expect(applyRecordFilters(records, { ...defaultFilters, sort: "feDesc" }).map((record) => record.id)).toEqual(["high", "low"]);
  });

  it("builds custom and preset date ranges", () => {
    const today = buildRecordDateRange("today", new Date("2026-07-31T12:00:00.000"));
    const custom = buildRecordDateRange("custom", new Date("2026-07-31T12:00:00.000"), {
      start: "2026-07-01",
      end: "2026-07-20",
    });

    expect(today?.start.getFullYear()).toBe(2026);
    expect(today?.start.getMonth()).toBe(6);
    expect(today?.start.getDate()).toBe(31);
    expect(custom?.end.getFullYear()).toBe(2026);
    expect(custom?.end.getMonth()).toBe(6);
    expect(custom?.end.getDate()).toBe(20);
  });

  it("detects active filters and reset-compatible default state", () => {
    expect(hasActiveRecordFilters(defaultFilters)).toBe(false);
    expect(hasActiveRecordFilters({ ...defaultFilters, reactionTemplateId: "no3-to-nh3" })).toBe(true);
  });

  it("does not use browser native select, alert or confirm in the app component", () => {
    const source = readFileSync("src/app/ElectroCatalysisApp.tsx", "utf8");

    expect(source).not.toContain("<select");
    expect(source).not.toContain("alert(");
    expect(source).not.toContain("confirm(");
  });
});
