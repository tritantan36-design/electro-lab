import { describe, expect, it } from "vitest";
import {
  BACKUP_APP,
  BACKUP_FORMAT,
  BACKUP_VERSION,
  createBackupPayload,
  summarizeBackup,
  validateBackup,
} from "@/src/features/backup/backup";
import type { ExperimentRecord, ExperimentRevision } from "@/src/types/domain";

const template = {
  id: "template-1",
  name: "测试模板",
  shortName: "测试",
  substrate: "NO3-",
  product: "ammonia",
  signalType: "absorbance",
  electronNumber: 8,
  standardCurveId: "curve-1",
  electrolyteVolumeMl: 30,
  electrodeAreaCm2: 1,
  dilutionFactor: 1,
  voltageReference: "V vs RHE",
  yieldUnit: "mg-N·h⁻¹·cm⁻²",
  concentrationUnit: "mmol-N/L",
  decimalPlaces: 2,
  isElectronNumberLocked: true,
  version: 1,
  accentColor: "#2F8F83",
  createdAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-01T00:00:00.000Z",
} as const;

const curve = {
  id: "curve-1",
  type: "ammonia",
  sourceType: "manual",
  status: "active",
  name: "测试标曲",
  analyte: "NH3-N",
  signalType: "absorbance",
  slope: 1,
  intercept: 0,
  concentrationUnit: "mg-N/L",
  points: [],
  version: 1,
  isDefault: true,
  isActive: true,
  createdAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-01T00:00:00.000Z",
} as const;

function buildFixture() {
  return createBackupPayload({
    appVersion: "1.0.8",
    versionCode: 9,
    buildId: "test-build",
    records: [],
    curves: [structuredClone(curve)],
    revisions: [],
    templates: [structuredClone(template)],
    settings: { theme: "dark", curveR2WarningThreshold: 0.99 },
  });
}

describe("JSON backup validation", () => {
  it("creates a complete versioned payload and summary", () => {
    const payload = buildFixture();
    expect(payload.format).toBe(BACKUP_FORMAT);
    expect(payload.app).toBe(BACKUP_APP);
    expect(payload.backupVersion).toBe(BACKUP_VERSION);
    expect(payload.data.settings.theme).toBe("dark");
    expect(payload.includeDrafts).toBe(false);
    expect(summarizeBackup(payload)).toMatchObject({ standardCurves: 1, experiments: 0, databaseVersion: 6 });
    expect(validateBackup(payload)).toMatchObject({ ok: true });
  });

  it("rejects a wrong app or unsupported backupVersion", () => {
    const payload = buildFixture();
    expect(validateBackup({ ...payload, app: "other-app" }).ok).toBe(false);
    expect(validateBackup({ ...payload, backupVersion: 99 }).ok).toBe(false);
  });

  it("rejects broken references and non-finite values before writing", () => {
    const payload = buildFixture();
    payload.data.reactionTemplates[0].standardCurveId = "missing-curve";
    payload.data.standardCurves[0].slope = Number.NaN;
    const validation = validateBackup(payload);
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(" ")).toContain("不存在的标曲");
    expect(validation.errors.join(" ")).toContain("非有限数值");
  });

  it("accepts the legacy export shape", () => {
    const validation = validateBackup({
      dataVersion: 4,
      exportedAt: "2026-08-01T00:00:00.000Z",
      records: [],
      templates: [template],
      curves: [curve],
      revisions: [],
    });
    expect(validation.errors).toEqual([]);
    expect(validation.ok).toBe(true);
    expect(validation.payload?.format).toBe(BACKUP_FORMAT);
  });

  it("round-trips complete revision snapshots and copied-experiment provenance", () => {
    const record = {
      id: "exp-1",
      experimentId: "20260801-01",
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
      signalType: "absorbance",
      createdAt: "2026-08-01T00:00:00.000Z",
      updatedAt: "2026-08-01T00:00:00.000Z",
      status: "normal",
      anomalyFlags: [],
      deletedAt: null,
      inputSnapshot: { catalystName: "Bi-CeOx" },
      parameterSnapshot: { template, standardCurve: curve },
      resultSnapshot: { faradaicEfficiencyPercent: 74.3, yieldRate: 30.8 },
      revisionCount: 2,
      sourceExperimentId: "exp-original",
      derivedFromRecordId: "exp-original",
    } as unknown as ExperimentRecord;
    const revision = {
      id: "rev-2",
      experimentId: record.id,
      revisionNumber: 2,
      actionType: "edited",
      changedAt: "2026-08-01T01:00:00.000Z",
      changeReason: "复核电荷量",
      changedFields: ["chargeC"],
      beforeSnapshot: { ...record, chargeC: 320 },
      afterSnapshot: { ...record, chargeC: 360 },
    } as unknown as ExperimentRevision;
    const payload = createBackupPayload({
      appVersion: "1.0.9",
      versionCode: 10,
      buildId: "test-build-revisions",
      records: [record],
      curves: [structuredClone(curve)],
      revisions: [revision],
      templates: [structuredClone(template)],
      settings: { theme: "dark" },
    });
    const json = JSON.parse(JSON.stringify(payload));
    const restored = validateBackup(json);

    expect(restored.ok).toBe(true);
    expect(restored.payload?.data.experimentRevisions[0]).toMatchObject({
      experimentId: "exp-1",
      revisionNumber: 2,
      actionType: "edited",
      changeReason: "复核电荷量",
      changedFields: ["chargeC"],
    });
    expect(restored.payload?.data.experimentRevisions[0].beforeSnapshot?.chargeC).toBe(320);
    expect(restored.payload?.data.experimentRevisions[0].afterSnapshot?.chargeC).toBe(360);
    expect(restored.payload?.data.experiments[0].sourceExperimentId).toBe("exp-original");
    expect(restored.payload?.data.experiments[0].derivedFromRecordId).toBe("exp-original");
    expect(restored.payload?.data.experiments[0].experimentId).toBe("20260801-01");
  });

  it("rejects duplicate non-empty experiment IDs before restore", () => {
    const payload = buildFixture();
    const base = {
      id: "exp-a",
      experimentId: "20260823-01",
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName: "Bi",
      potentialV: -0.8,
      durationSeconds: 3600,
      chargeC: 100,
      signalType: "absorbance",
      createdAt: "2026-08-23T01:00:00.000Z",
      updatedAt: "2026-08-23T01:00:00.000Z",
      status: "normal",
      anomalyFlags: [],
      inputSnapshot: {},
      parameterSnapshot: { template, standardCurve: curve },
      revisionCount: 0,
    } as unknown as ExperimentRecord;
    payload.data.experiments = [base, { ...base, id: "exp-b" }];

    const validation = validateBackup(payload);
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(" ")).toContain("重复实验编号");
  });

  it("accepts old and orphaned derived provenance without altering backup records", () => {
    const payload = buildFixture();
    payload.data.experiments = [
      {
        id: "orphaned-derived",
        reactionTemplateId: template.id,
        reactionTemplateName: template.name,
        catalystName: "Bi-CeOx",
        potentialV: -1.2,
        durationSeconds: 5400,
        chargeC: 320,
        signalType: "absorbance",
        createdAt: "2026-08-01T00:00:00.000Z",
        updatedAt: "2026-08-01T00:00:00.000Z",
        status: "normal",
        anomalyFlags: [],
        inputSnapshot: { catalystName: "Bi-CeOx" },
        parameterSnapshot: { template, standardCurve: curve },
        revisionCount: 0,
        derivedFromRecordId: "missing-source",
      } as unknown as ExperimentRecord,
    ];
    const restored = validateBackup(JSON.parse(JSON.stringify(payload)));
    expect(restored.ok).toBe(true);
    expect(restored.payload?.data.experiments[0].derivedFromRecordId).toBe("missing-source");
  });
});
