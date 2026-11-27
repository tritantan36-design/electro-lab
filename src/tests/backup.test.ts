import { describe, expect, it } from "vitest";
import {
  BACKUP_APP,
  BACKUP_FORMAT,
  BACKUP_VERSION,
  createBackupPayload,
  summarizeBackup,
  validateBackup,
} from "@/src/features/backup/backup";
import { restoreBackupSettings } from "@/src/features/backup/settingsRestore";
import type { ExperimentRecord, ExperimentRevision, StandardCurve } from "@/src/types/domain";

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

const curve: StandardCurve = {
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
};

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
  it("preserves the optional reaction-scoped FE deviation through JSON and rejects invalid values", () => {
    const payload = buildFixture();
    expect(validateBackup(payload).ok).toBe(true);
    payload.data.reactionTemplates[0].parallelFeAllowedDeviation = 9.75;
    expect(validateBackup(JSON.parse(JSON.stringify(payload)))).toMatchObject({
      ok: true, payload: { data: { reactionTemplates: [expect.objectContaining({ parallelFeAllowedDeviation: 9.75 })] } },
    });
    payload.data.reactionTemplates[0].parallelFeAllowedDeviation = 101;
    expect(validateBackup(payload).errors.join(" ")).toContain("parallelFeAllowedDeviation");
  });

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

  it("accepts same-format backups from early builds without explicit app markers", () => {
    const payload = buildFixture();
    const earlyPayload = { ...payload, app: undefined, backupVersion: undefined } as unknown;
    const validation = validateBackup(earlyPayload);
    expect(validation.ok).toBe(true);
    expect(validation.payload?.app).toBe(BACKUP_APP);
    expect(validation.payload?.backupVersion).toBe(BACKUP_VERSION);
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
      inputSnapshot: { reactionTemplateId: template.id, catalystName: "Bi-CeOx", potentialV: -1.2, durationSeconds: 5400, chargeC: 320, signalValue: 0.426 },
      parameterSnapshot: { template, standardCurve: curve },
      resultSnapshot: { concentration: 1, concentrationUnit: "mg-N/L", amount: 1, amountLabel: "质量", amountUnit: "mg-N", theoreticalChargeC: 1, faradaicEfficiencyPercent: 74.3, yieldRate: 30.8, yieldUnit: template.yieldUnit, anomalyFlags: [] },
      revisionCount: 2,
      sourceExperimentId: "exp-original",
      derivedFromRecordId: "exp-original",
      provenance: {
        appVersion: "1.0.10",
        recordSchemaVersion: 1,
        snapshotVersion: 1,
        calculationVersion: "ammonia-v1",
        formulaVersion: "formula-legacy",
      },
      creationProvenance: {
        appVersion: "1.0.10",
        recordSchemaVersion: 1,
        snapshotVersion: 1,
        calculationVersion: "ammonia-v1",
        formulaVersion: "formula-legacy",
      },
      calculationProvenance: {
        appVersion: "1.0.20",
        recordSchemaVersion: 1,
        snapshotVersion: 1,
        calculationVersion: "ammonia-v1",
        formulaVersion: "formula-current-result",
      },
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
      records: [{ ...record, testNote: "预活化，1 h\n−1.2 V / 10 s" }],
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
    expect(restored.payload?.data.experiments[0].testNote).toBe("预活化，1 h\n−1.2 V / 10 s");
    expect(restored.payload?.data.experimentRevisions[0].afterSnapshot?.testNote).toBeUndefined();
    expect(restored.payload?.data.experiments[0].sourceExperimentId).toBe("exp-original");
    expect(restored.payload?.data.experiments[0].derivedFromRecordId).toBe("exp-original");
    expect(restored.payload?.data.experiments[0].experimentId).toBe("20260801-01");
    expect(restored.payload?.data.experiments[0].creationProvenance).toEqual(record.creationProvenance);
    expect(restored.payload?.data.experiments[0].calculationProvenance).toEqual(record.calculationProvenance);
    expect(restored.payload?.data.experimentRevisions[0].beforeSnapshot?.creationProvenance).toEqual(record.creationProvenance);
    expect(restored.payload?.data.experimentRevisions[0].afterSnapshot?.calculationProvenance).toEqual(record.calculationProvenance);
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

  it.each([
    ["settings 为 null", (payload: ReturnType<typeof buildFixture>) => ({ ...payload, data: { ...payload.data, settings: null } })],
    ["缺少标准曲线数组", (payload: ReturnType<typeof buildFixture>) => ({ ...payload, data: { ...payload.data, standardCurves: undefined } })],
    ["标准曲线数组被对象替换", (payload: ReturnType<typeof buildFixture>) => ({ ...payload, data: { ...payload.data, standardCurves: {} } })],
    ["记录数组为 null", (payload: ReturnType<typeof buildFixture>) => ({ ...payload, data: { ...payload.data, experiments: null } })],
  ])("拒绝外部输入：%s，且校验器不抛异常", (_label, mutate) => {
    const validation = validateBackup(mutate(buildFixture()));
    expect(validation.ok).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
  });

  it("rejects malformed business objects and required null numbers", () => {
    const payload = buildFixture();
    payload.data.standardCurves[0].slope = null as unknown as number;
    payload.data.reactionTemplates[0].name = null as unknown as string;
    const validation = validateBackup(payload);
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(" ")).toContain("slope");
    expect(validation.errors.join(" ")).toContain("name");
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])("rejects non-finite required numbers: %s", (value) => {
    const payload = buildFixture();
    payload.data.standardCurves[0].slope = value;
    const validation = validateBackup(payload);
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(" ")).toContain("非有限数值");
  });

  it("rejects a backup from a future database version", () => {
    const payload = buildFixture();
    payload.databaseVersion = 7;
    const validation = validateBackup(payload);
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(" ")).toContain("更高版本");
  });

  it("rolls settings storage back when a later settings write fails", () => {
    const values = new Map<string, string>([
      ["electro-theme", "dark"],
      ["curve-r2-warning-threshold", "0.99"],
      ["electro-reaction-electrolyte-templates", "before"],
    ]);
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (key === "electro-reaction-electrolyte-templates") throw new Error("模拟 localStorage 写入失败");
        values.set(key, value);
      },
      removeItem: (key: string) => values.delete(key),
    };
    expect(() => restoreBackupSettings({ theme: "light", curveR2WarningThreshold: 0.98 }, storage)).toThrow("模拟 localStorage 写入失败");
    expect(values.get("electro-theme")).toBe("dark");
    expect(values.get("curve-r2-warning-threshold")).toBe("0.99");
    expect(values.get("electro-reaction-electrolyte-templates")).toBe("before");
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
        inputSnapshot: { reactionTemplateId: template.id, catalystName: "Bi-CeOx", potentialV: -1.2, durationSeconds: 5400, chargeC: 320 },
        parameterSnapshot: { template, standardCurve: curve },
        revisionCount: 0,
        derivedFromRecordId: "missing-source",
      } as unknown as ExperimentRecord,
    ];
    const restored = validateBackup(JSON.parse(JSON.stringify(payload)));
    expect(restored.ok).toBe(true);
    expect(restored.payload?.data.experiments[0].derivedFromRecordId).toBe("missing-source");
    expect(restored.payload?.data.experiments[0].creationProvenance).toBeUndefined();
    expect(restored.payload?.data.experiments[0].calculationProvenance).toBeUndefined();
  });
});
