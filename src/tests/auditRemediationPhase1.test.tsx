import "fake-indexeddb/auto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/src/database/db";
import { saveStandardCurveCommand } from "@/src/application/standardCurves/standardCurveCommands";
import { calculateAmmoniaResult } from "@/src/calculations/ammonia";
import { calculateOximeResult } from "@/src/calculations/oxime";
import { buildDerivedExperimentInput } from "@/src/features/experiments/records";
import { buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import { normalizeStandardCurve, resolveCalculationCurve } from "@/src/features/standardCurves/curves";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { StandardCurveEditorPage } from "@/src/ui/settings/SettingsPageContent";
import type { ExperimentRecord, StandardCurve } from "@/src/types/domain";
import { validateCurveRange } from "@/src/features/standardCurves/editorValidation";
import { encodeDateOnly, decodeDateOnly } from "@/src/utils/dateOnly";
import { CALIBRATION_UNITS } from "@/src/calculations/calibrationUnits";

const ammonia = defaultStandardCurves.find(c => c.type === "ammonia")!;
const template = defaultTemplates.find(t => t.id === "no3-to-nh3")!;
const oxime = defaultStandardCurves.find(c => c.oximeNmrPeak === "1.95")!;
const oxime135 = defaultStandardCurves.find(c => c.oximeNmrPeak === "1.35")!;
const backup = (curves = structuredClone(defaultStandardCurves)) => createBackupPayload({ appVersion: "test", versionCode: 62, buildId: "phase1", records: [], revisions: [], curves, templates: structuredClone(defaultTemplates), settings: { theme: "dark" } });
const editor = (mode: "manual" | "fitted", curve?: StandardCurve) => renderToStaticMarkup(<StandardCurveEditorPage lab={{ records: [], curveR2WarningThreshold: .99 } as never} type="ammonia" mode={curve ? "edit" : "new"} sourceMode={mode} sourceCurve={curve} onBack={vi.fn()} onToast={vi.fn()} />);

describe("Phase 1 scientific/data integrity regressions", () => {
  beforeAll(async () => { await db.delete(); await db.open(); });
  beforeEach(async () => { for (const table of db.tables) await table.clear(); await db.standardCurves.bulkPut(structuredClone(defaultStandardCurves)); });
  afterAll(async () => { db.close(); await db.delete(); });

  it("A01 command rejects unsupported NH3 units without writing or demoting current", async () => {
    const before = await db.standardCurves.toArray();
    expect((await saveStandardCurveCommand({ ...ammonia, id: "unsupported-unit", concentrationUnit: "mmol/L" }, true)).ok).toBe(false);
    expect(await db.standardCurves.toArray()).toEqual(before);
  });
  it("A01 calculation rejects imported unsupported NH3 and Oxime units rather than converting silently", () => {
    expect(() => calculateAmmoniaResult({ absorbance: 1, chargeC: 1000, durationSeconds: 3600, template, standardCurve: { ...ammonia, concentrationUnit: "mmol/L" } })).toThrow(/单位/);
    expect(() => calculateOximeResult({ nmrRatio: 1, chargeC: 1000, durationSeconds: 3600, template: defaultTemplates.find(t => t.product === "oxime")!, standardCurve: { ...oxime, concentrationUnit: "mg/L" } })).toThrow(/单位/);
  });
  it.each(["manual", "fitted"] as const)("A01 %s NH3 editor locks the canonical unit", mode => {
    const html = editor(mode);
    expect(html).toContain("mg-N/L");
    expect(html).not.toMatch(/<input[^>]*value="mg-N\/L"/);
  });
  it("A03 derives legacy saved curve and template values without mutating original", () => {
    const saved = { ...template, dilutionFactor: 37, electrolyteVolumeMl: 17, electrodeAreaCm2: 2, voltageReference: "saved reference", replicateRsdWarningPercent: 4 };
    const record: ExperimentRecord = { id: "legacy", reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: "fixture", potentialV: -1, durationSeconds: 3600, chargeC: 100, signalValue: .4, signalValues: [.4], createdAt: "2026-10-01T00:00:00Z", updatedAt: "2026-10-01T00:00:00Z", signalType: "absorbance", status: "normal", anomalyFlags: [], revisionCount: 0, inputSnapshot: { reactionTemplateId: template.id, catalystName: "fixture", potentialV: -1, durationSeconds: 3600, chargeC: 100, signalValue: .4 }, parameterSnapshot: buildParameterSnapshot({ template: saved, standardCurve: ammonia, calculatedAt: "2026-10-01T00:00:00Z" }) };
    const before = structuredClone(record);
    const draft = buildDerivedExperimentInput(record);
    expect(draft.standardCurveId).toBe(ammonia.id);
    expect(draft.parameterOverrides).toMatchObject({ dilutionFactor: 37, electrolyteVolumeMl: 17, electrodeAreaCm2: 2, voltageReference: "saved reference", replicateRsdWarningPercent: 4 });
    const v3 = { ...ammonia, id: "current-v3", version: 3, slope: ammonia.slope * 3, isDefault: true };
    expect(resolveCalculationCurve([{ ...ammonia, isDefault: false }, v3], "ammonia", draft.standardCurveId)?.id).toBe(ammonia.id);
    expect(resolveCalculationCurve([v3], "ammonia", draft.standardCurveId)).toBeNull();
    expect(record).toEqual(before);
  });
  it("A04 fitted editor exposes compact optional bounds for correcting narrowed points", () => {
    expect(editor("fitted", { ...ammonia, sourceType: "fitted", validMin: 0, validMax: 2 })).toContain("有效下限");
    expect(editor("fitted", { ...ammonia, sourceType: "fitted", validMin: 0, validMax: 2 })).toContain("有效上限");
  });
  it("A04 loading/normalization must not invent missing saved bounds from fit or builtin", () => {
    const fitted = { ...ammonia, validMin: undefined, validMax: undefined, sourceType: "fitted" as const, points: [{ id: "0", concentration: 0, signal: .1 }, { id: "1", concentration: 1.5, signal: .55 }] };
    expect(normalizeStandardCurve(fitted).validMin).toBeUndefined();
    expect(normalizeStandardCurve(fitted).validMax).toBeUndefined();
    expect(normalizeStandardCurve({ ...ammonia, validMin: undefined, validMax: undefined }).validMax).toBeUndefined();
  });
  it.each([
    [0, 1.5, 0, 1.5, null], [0, 2, 0, 1.5, "有效上限不能高于标准点最高浓度"],
    [.5, 1.5, 0, 3, null], [0, 2, .5, 1.5, "有效下限不能低于标准点最低浓度"],
    [null, null, 0, 1.5, null], [2, 1, 0, 3, "有效下限不能高于有效上限"],
  ] as const)("A04 optional range %s–%s / point extent %s–%s", (min, max, low, high, error) => {
    expect(validateCurveRange(min, max, low, high)).toBe(error);
  });
  it.each(["2026-10-09", "2026-01-31", "2026-12-31", "2028-02-29"])("A05 canonical date-only round trip %s", date => {
    expect(decodeDateOnly(encodeDateOnly(date))).toBe(date);
    expect(decodeDateOnly(date)).toBe(date);
  });
  it.each(["2026-02-29", "2026-13-01", "2026-01-32", "nonsense"])("A05 rejects invalid calendar date %s", date => {
    expect(() => encodeDateOnly(date)).toThrow(/日期/);
  });
  it.each(Object.entries(CALIBRATION_UNITS))("A01 command accepts only implemented %s units", async (type, units) => {
    const base = defaultStandardCurves.find(c => c.type === type)!;
    for (const [i, concentrationUnit] of units.entries()) expect((await saveStandardCurveCommand({ ...base, id: `supported-${type}-${i}`, concentrationUnit }, false)).ok).toBe(true);
    expect((await saveStandardCurveCommand({ ...base, id: `unsupported-${type}`, concentrationUnit: "unknown/L" }, false)).ok).toBe(false);
  });
  it.each([
    [oxime135, "1.35", true], [oxime, "1.95", true], [oxime, undefined, true],
    [oxime, "1.35", false], [oxime135, "1.95", false],
  ] as const)("A06 explicit $0.id / peak %s has exact matching semantics", (curve, peak, valid) => {
    expect(resolveCalculationCurve(defaultStandardCurves, "oxime", curve.id, peak)?.id ?? null).toBe(valid ? curve.id : null);
  });
  it("A06 no ID + 1.95 still selects the 1.95 current", () => {
    expect(resolveCalculationCurve(defaultStandardCurves, "oxime", undefined, "1.95")?.id).toBe(oxime.id);
  });
  it.each(["ammonia", "nitrite", "oxime"] as const)("A07 rejects duplicate current %s before any database writes", async type => {
    const curves = structuredClone(defaultStandardCurves);
    const base = curves.find(c => c.type === type)!;
    curves.push({ ...base, id: `duplicate-${type}`, isDefault: true });
    const payload = backup(curves);
    const before = await db.standardCurves.toArray();
    const validation = validateBackup(payload);
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(" ")).toMatch(/current|当前/);
    await expect(replaceDatabaseFromBackup(payload)).rejects.toMatchObject({ phase: "validation" });
    expect(await db.standardCurves.toArray()).toEqual(before);
  });
  it("A07 accepts separate Oxime peaks and legitimate parentless history", async () => {
    const curves = structuredClone(defaultStandardCurves);
    curves.push({ ...ammonia, id: "parentless-history", isDefault: false, parentCurveId: undefined, version: 2 });
    const payload = backup(curves);
    expect(validateBackup(payload).ok).toBe(true);
    await replaceDatabaseFromBackup(payload);
    expect(await db.standardCurves.count()).toBe(curves.length);
  });
});
