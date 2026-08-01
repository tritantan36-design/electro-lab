import { describe, expect, it } from "vitest";
import {
  BACKUP_FORMAT,
  createBackupPayload,
  summarizeBackup,
  validateBackup,
} from "@/src/features/backup/backup";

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
    expect(payload.data.settings.theme).toBe("dark");
    expect(payload.includeDrafts).toBe(false);
    expect(summarizeBackup(payload)).toMatchObject({ standardCurves: 1, experiments: 0, databaseVersion: 4 });
    expect(validateBackup(payload)).toMatchObject({ ok: true });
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
});
