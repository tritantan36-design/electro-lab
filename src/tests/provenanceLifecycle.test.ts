import { beforeEach, describe, expect, it, vi } from "vitest";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { restoreExperimentRevision, saveExperiment, type SaveExperimentCommand } from "@/src/application/experiments/experimentCommands";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord, ExperimentRevision, ExperimentProvenance } from "@/src/types/domain";
import { buildExperimentProvenance } from "@/src/versioning/provenance";
import { defaultReactionElectrolyteTemplates, recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { saveElectrolyteTemplate } from "@/src/application/electrolyteTemplates/electrolyteTemplateCommands";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import { buildRecordExportRows, RECORD_EXPORT_HEADERS } from "@/src/features/export/recordsExport";
import { recordsToCsv } from "@/src/utils/export";

const repositoryMocks = vi.hoisted(() => ({
  persistNewExperimentRecord: vi.fn(),
  getExperimentRestoreSource: vi.fn(),
  listExperimentRevisions: vi.fn(),
  persistRestoredExperimentRevision: vi.fn(),
  runExperimentRestoreTransaction: vi.fn(),
}));

vi.mock("@/src/database/repositories/experimentRepository", () => repositoryMocks);

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function saveCommand(): SaveExperimentCommand {
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    standardCurveId: curve.id,
    catalystName: "Bi-CeOx",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC: 320,
    signalValues: [0.426],
    signalValue: 0.426,
  };
  const replicateCalculation = calculateExperimentReplicates({ input, template, standardCurve: curve });
  if (!replicateCalculation) throw new Error("fixture calculation failed");
  return {
    input,
    template,
    curve,
    nitriteCurve: null,
    records: [],
    replicateCalculation,
    result: replicateCalculation.result,
    calculationError: null,
    nitriteByproductCalculation: null,
    ammoniaAdditionalInput: undefined,
    ammoniaAdditionalCalculation: null,
    isNitriteByproductApplicable: false,
    isAmmoniaAdditionalAnalyteApplicable: false,
    appVersion: "test-version",
    buildId: "test-build",
    draftId: "test-draft",
  };
}

function historicalRecord(provenance: ExperimentProvenance): ExperimentRecord {
  const command = saveCommand();
  const calculation = command.replicateCalculation!;
  const now = "2026-09-01T00:00:00.000Z";
  return {
    id: "exp-provenance",
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: command.input.catalystName,
    potentialV: command.input.potentialV!,
    durationSeconds: command.input.durationSeconds!,
    chargeC: command.input.chargeC!,
    signalValues: calculation.signalValues,
    signalValue: calculation.signalValues[0],
    signalStatistics: calculation.signalStatistics,
    replicateResults: calculation.replicateResults,
    resultSummary: calculation.resultSummary,
    signalType: template.signalType,
    createdAt: now,
    updatedAt: now,
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: command.input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: calculation.result,
    revisionCount: 0,
    provenance,
    creationProvenance: provenance,
    calculationProvenance: provenance,
  };
}

describe("experiment provenance lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repositoryMocks.runExperimentRestoreTransaction.mockImplementation(async (operation) => operation({
      getSource: repositoryMocks.getExperimentRestoreSource,
      listRevisions: repositoryMocks.listExperimentRevisions,
      persist: repositoryMocks.persistRestoredExperimentRevision,
    }));
  });

  it("B8: snapshots NH3 electrolyte conditions on save and preserves history after mother-template edits", async () => {
    repositoryMocks.persistNewExperimentRecord.mockImplementation(async (params: { record: ExperimentRecord }) => params.record);
    const original = "用户的氨配方";
    const state = saveElectrolyteTemplate(defaultReactionElectrolyteTemplates(), "no3-to-nh3", { id: "custom-nh3", name: "NH3", text: original });
    const command = saveCommand();
    command.input.experimentalConditions = { electrolyte: state["no3-to-nh3"].find((item) => item.id === "custom-nh3")!.text };
    const result = await saveExperiment(command);
    expect(result.ok).toBe(true);
    const saved = result.record!;
    const before = JSON.stringify(saved);
    const edited = saveElectrolyteTemplate(state, "no3-to-nh3", { id: "custom-nh3", name: "NH3", text: "新的配方" });
    expect(edited["no3-to-nh3"].find((item) => item.id === "custom-nh3")!.text).toBe("新的配方");
    expect(JSON.stringify(saved)).toBe(before);
    expect(recordElectrolyte(saved)).toBe(original);
    expect(saved.inputSnapshot.experimentalConditions?.electrolyte).toBe(original);
    expect(saved.calculationSnapshot?.inputs.experimentalConditions?.electrolyte).toBe(original);
    expect(buildRecordDetailViewModel(saved).metaRows).toContainEqual({ label: "电解液", value: original });
    expect(buildRecordExportRows([saved])[0][RECORD_EXPORT_HEADERS.indexOf("Electrolyte")]).toBe(original);
    expect(recordsToCsv([saved])).toContain(original);
  });

  it("F07-1: assigns current creation and calculation provenance when saving a new record", async () => {
    repositoryMocks.persistNewExperimentRecord.mockImplementation(
      async (params: { record: ExperimentRecord }) => params.record,
    );

    const result = await saveExperiment(saveCommand());
    const savedRecord = repositoryMocks.persistNewExperimentRecord.mock.calls[0][0].record as ExperimentRecord;
    const currentProvenance = buildExperimentProvenance("ammonia");

    expect(result.ok).toBe(true);
    expect(result.record?.creationProvenance).toEqual(currentProvenance);
    expect(result.record?.calculationProvenance).toEqual(currentProvenance);
    expect(result.record?.provenance).toEqual(currentProvenance);
    expect(savedRecord.creationProvenance).toEqual(currentProvenance);
    expect(savedRecord.calculationProvenance).toEqual(currentProvenance);
  });

  it("F07-5: restores the historical calculation provenance without recalculating and retains original creation provenance", async () => {
    const creationProvenance = {
      appVersion: "1.0.10",
      recordSchemaVersion: 1,
      snapshotVersion: 1,
      calculationVersion: "ammonia-v1",
      formulaVersion: "formula-original",
    };
    const historicalCalculation = { ...creationProvenance, appVersion: "1.0.20", formulaVersion: "formula-historical" };
    const currentCalculation = buildExperimentProvenance("ammonia");
    const targetSnapshot: ExperimentRecord = {
      ...historicalRecord(creationProvenance),
      calculationProvenance: historicalCalculation,
      resultSnapshot: { ...historicalRecord(creationProvenance).resultSnapshot!, yieldRate: 12.5 },
    };
    const current: ExperimentRecord = {
      ...targetSnapshot,
      calculationProvenance: currentCalculation,
      updatedAt: "2026-09-03T00:00:00.000Z",
      revisionCount: 2,
    };
    const target: ExperimentRevision = {
      id: "rev-historical",
      experimentId: current.id,
      revisionNumber: 1,
      actionType: "created",
      changedAt: targetSnapshot.createdAt,
      afterSnapshot: targetSnapshot,
    };
    repositoryMocks.getExperimentRestoreSource.mockResolvedValue({ current, target });
    repositoryMocks.listExperimentRevisions.mockResolvedValue([target]);
    repositoryMocks.persistRestoredExperimentRevision.mockResolvedValue(undefined);

    const result = await restoreExperimentRevision({
      experimentId: current.id,
      revisionId: target.id,
      changeReason: "恢复历史计算结果",
      appVersion: "test-version",
      buildId: "test-build",
    });
    const [restoredRecord, restoreRevision] = repositoryMocks.persistRestoredExperimentRevision.mock.calls[0] as [ExperimentRecord, ExperimentRevision];

    expect(result.ok).toBe(true);
    expect(result.record?.creationProvenance).toEqual(creationProvenance);
    expect(result.record?.calculationProvenance).toEqual(historicalCalculation);
    expect(result.record?.resultSnapshot?.yieldRate).toBe(12.5);
    expect(restoredRecord.calculationProvenance).toEqual(historicalCalculation);
    expect(restoreRevision.beforeSnapshot?.calculationProvenance).toEqual(currentCalculation);
    expect(restoreRevision.afterSnapshot?.calculationProvenance).toEqual(historicalCalculation);
  });

  it("does not fabricate calculation provenance when restoring a legacy snapshot that only has the old creation field", async () => {
    const legacyCreation = {
      appVersion: "1.0.10",
      recordSchemaVersion: 1,
      snapshotVersion: 1,
      calculationVersion: "ammonia-v1",
      formulaVersion: "formula-legacy",
    };
    const legacySnapshot: ExperimentRecord = {
      ...historicalRecord(legacyCreation),
      creationProvenance: undefined,
      calculationProvenance: undefined,
    };
    const current: ExperimentRecord = {
      ...legacySnapshot,
      creationProvenance: undefined,
      calculationProvenance: buildExperimentProvenance("ammonia"),
      updatedAt: "2026-09-03T00:00:00.000Z",
      revisionCount: 1,
    };
    const target: ExperimentRevision = {
      id: "rev-legacy-history",
      experimentId: current.id,
      revisionNumber: 1,
      actionType: "created",
      changedAt: legacySnapshot.createdAt,
      afterSnapshot: legacySnapshot,
    };
    repositoryMocks.getExperimentRestoreSource.mockResolvedValue({ current, target });
    repositoryMocks.listExperimentRevisions.mockResolvedValue([target]);
    repositoryMocks.persistRestoredExperimentRevision.mockResolvedValue(undefined);

    const result = await restoreExperimentRevision({
      experimentId: current.id,
      revisionId: target.id,
      changeReason: "恢复旧版快照",
      appVersion: "test-version",
      buildId: "test-build",
    });

    expect(result.record?.creationProvenance).toEqual(legacyCreation);
    expect(result.record?.provenance).toEqual(legacyCreation);
    expect(result.record?.calculationProvenance).toBeUndefined();
  });
});
