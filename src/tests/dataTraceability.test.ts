import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { resolveSourceRecord } from "@/src/features/experiments/records";
import {
  buildCalculationSnapshot,
  buildParameterSnapshot,
  buildSourceSnapshot,
  CALCULATION_SNAPSHOT_SCHEMA_VERSION,
} from "@/src/features/experiments/snapshots";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord, ReactionTemplate, SourceSnapshot } from "@/src/types/domain";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";

const baseTemplate = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === baseTemplate.standardCurveId)!;
const now = "2026-08-22T10:00:00.000Z";

function makeRecord(params: {
  id: string;
  template?: ReactionTemplate;
  sourceSnapshot?: SourceSnapshot;
  derivedFromRecordId?: string;
  withCalculationSnapshot?: boolean;
  chargeC?: number;
}): ExperimentRecord {
  const template = params.template ?? baseTemplate;
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    catalystName: `Catalyst-${params.id}`,
    potentialV: -1,
    durationSeconds: 3600,
    chargeC: params.chargeC ?? 100,
    signalValues: [0.4],
    signalValue: 0.4,
    sourceExperimentId: params.derivedFromRecordId,
  };
  const result = calculateExperiment({ input, template, standardCurve: curve })!;
  const parameterSnapshot = buildParameterSnapshot({ template, standardCurve: curve, calculatedAt: now });
  const base: ExperimentRecord = {
    id: params.id,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV!,
    durationSeconds: input.durationSeconds!,
    chargeC: input.chargeC!,
    signalValues: [0.4],
    signalValue: 0.4,
    signalType: template.signalType,
    createdAt: now,
    updatedAt: now,
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot,
    resultSnapshot: result,
    revisionCount: 0,
    sourceExperimentId: params.derivedFromRecordId,
    derivedFromRecordId: params.derivedFromRecordId,
    sourceSnapshot: params.sourceSnapshot,
  };
  if (params.withCalculationSnapshot === false) return base;
  return {
    ...base,
    calculationSnapshot: buildCalculationSnapshot({
      inputSnapshot: input,
      parameterSnapshot,
      resultSnapshot: result,
      sourceSnapshot: params.sourceSnapshot,
      calculatedAt: now,
    }),
  };
}

describe("Phase 4A data integrity and traceability", () => {
  it("creates a versioned calculation snapshot with matching parameters and outputs", () => {
    const record = makeRecord({ id: "A" });
    expect(record.calculationSnapshot?.schemaVersion).toBe(CALCULATION_SNAPSHOT_SCHEMA_VERSION);
    expect(record.calculationSnapshot?.parameters.electronNumber).toBe(baseTemplate.electronNumber);
    expect(record.calculationSnapshot?.outputs.primaryResult?.faradaicEfficiencyPercent).toBe(
      record.resultSnapshot?.faradaicEfficiencyPercent,
    );
    expect(record.calculationSnapshot?.outputs.primaryResult?.yieldRate).toBe(record.resultSnapshot?.yieldRate);
  });

  it("keeps historical parameters and results stable while new records use changed parameters", () => {
    const templateN4 = { ...baseTemplate, electronNumber: 4, version: baseTemplate.version + 1 };
    const recordA = makeRecord({ id: "A", template: templateN4 });
    const historicalFe = recordA.resultSnapshot!.faradaicEfficiencyPercent;
    const historicalYield = recordA.resultSnapshot!.yieldRate;

    const templateN6 = { ...templateN4, electronNumber: 6, version: templateN4.version + 1 };
    const recordB = makeRecord({ id: "B", template: templateN6 });

    expect(recordA.calculationSnapshot?.parameters.electronNumber).toBe(4);
    expect(recordA.resultSnapshot?.faradaicEfficiencyPercent).toBe(historicalFe);
    expect(recordA.resultSnapshot?.yieldRate).toBe(historicalYield);
    expect(recordB.calculationSnapshot?.parameters.electronNumber).toBe(6);
    expect(recordB.resultSnapshot?.faradaicEfficiencyPercent).not.toBe(historicalFe);
  });

  it("keeps the historical source title when the live source is renamed", () => {
    const source = makeRecord({ id: "source" });
    const sourceSnapshot = buildSourceSnapshot(source, now);
    const derived = makeRecord({ id: "derived", sourceSnapshot, derivedFromRecordId: source.id });
    const renamedSource = { ...source, catalystName: "Renamed Catalyst" };
    const detail = buildRecordDetailViewModel(derived, [renamedSource, derived]);

    expect(derived.sourceSnapshot?.title).toBe(`Catalyst-source · ${baseTemplate.name}`);
    expect(detail.sourceInfo.state).toBe("available");
    expect(detail.sourceInfo.state === "available" && detail.sourceInfo.label).toContain("Renamed Catalyst");
    expect(detail.advancedTraceRows.find((row) => row.label === "历史来源")?.value).toBe(sourceSnapshot.title);
  });

  it("retains source snapshot and saved results after the live source is deleted", () => {
    const source = makeRecord({ id: "source" });
    const sourceSnapshot = buildSourceSnapshot(source, now);
    const derived = makeRecord({ id: "derived", sourceSnapshot, derivedFromRecordId: source.id });
    const deletedSource = { ...source, deletedAt: "2026-08-22T11:00:00.000Z" };
    const detail = buildRecordDetailViewModel(derived, [deletedSource, derived]);

    expect(resolveSourceRecord(derived, [deletedSource, derived])).toEqual({ state: "missing" });
    expect(detail.sourceInfo).toMatchObject({ state: "missing" });
    expect(detail.advancedTraceRows.find((row) => row.label === "历史来源")?.value).toBe(sourceSnapshot.title);
    expect(derived.resultSnapshot?.faradaicEfficiencyPercent).toBeGreaterThan(0);
  });

  it("treats records without calculationSnapshot as legacy without fabricating one", () => {
    const legacy = makeRecord({ id: "legacy", withCalculationSnapshot: false });
    const normalized = normalizeLegacyRecord(legacy);
    const detail = buildRecordDetailViewModel(legacy, [legacy]);

    expect(normalized.calculationSnapshot).toBeUndefined();
    expect(detail.traceability.state).toBe("legacy");
    expect(detail.traceability.notice).toContain("未保存完整计算快照");
  });

  it("builds Insights from saved historical results instead of current template settings", () => {
    const historicalTemplate = { ...baseTemplate, electronNumber: 4 };
    const record = makeRecord({ id: "historical", template: historicalTemplate, chargeC: 1000 });
    const savedFe = record.resultSnapshot!.faradaicEfficiencyPercent;
    const currentTemplate = { ...historicalTemplate, electronNumber: 99 };
    const viewModel = buildInsightsViewModel({
      records: [record],
      templates: [currentTemplate],
      filters: {
        catalystName: record.catalystName,
        reactionTemplateId: record.reactionTemplateId,
        timeRange: "custom",
        customStart: "2026-01-01",
        customEnd: "2026-12-31",
      },
    });

    expect(viewModel.summary.avgFe).toBe(savedFe);
    expect(viewModel.primaryRawRecords[0]?.valueLabel).toContain(savedFe.toFixed(2));
    expect(record.calculationSnapshot?.parameters.electronNumber).toBe(4);
  });
});
