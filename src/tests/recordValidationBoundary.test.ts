import { describe, expect, it } from "vitest";
import { normalizeHistoricalRecordContainer, validateRecord } from "@/src/features/backup/backup";
import { normalizeHistoricalRecordContainer as sharedNormalize, validateRecord as sharedValidate } from "@/src/validation/recordValidation";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";

function fixture() {
  const template = structuredClone(defaultTemplates[0]);
  const standardCurve = structuredClone(defaultStandardCurves.find(curve => curve.id === template.standardCurveId)!);
  return {
    id: "record", reactionTemplateId: template.id, reactionTemplateName: template.name,
    catalystName: "Cu", potentialV: -1, durationSeconds: 3600, chargeC: 120,
    signalValue: 0.42, signalType: template.signalType, status: "normal",
    createdAt: "2026-10-19T00:00:00Z", updatedAt: "2026-10-19T00:00:00Z",
    anomalyFlags: [], revisionCount: 0,
    inputSnapshot: { reactionTemplateId: template.id, catalystName: "Cu", potentialV: -1, durationSeconds: 3600, chargeC: 120, signalValue: 0.42 },
    parameterSnapshot: { template, standardCurve },
  };
}

describe("record validation boundary: frozen semantics before extraction", () => {
  it("keeps both compatibility exports as the same shared implementation", () => {
    expect(validateRecord).toBe(sharedValidate);
    expect(normalizeHistoricalRecordContainer).toBe(sharedNormalize);
    for (const value of [fixture(), {}, null, { ...fixture(), chargeC: NaN }]) {
      expect(sharedValidate(value, 3, "target", true)).toEqual(validateRecord(value, 3, "target", true));
      expect(sharedNormalize(value)).toEqual(normalizeHistoricalRecordContainer(value));
    }
  });
  it("accepts current records and normalizes supported missing historical containers without mutation", () => {
    const current = fixture();
    expect(validateRecord(current, 0)).toEqual([]);
    const { anomalyFlags: _flags, revisionCount: _count, inputSnapshot: _input, ...old } = current;
    expect([_flags, _count, _input]).toHaveLength(3);
    const before = structuredClone(old);
    expect(validateRecord(normalizeHistoricalRecordContainer(old), 0)).toEqual([]);
    expect(old).toEqual(before);
    expect(normalizeHistoricalRecordContainer({ ...old, anomalyFlags: null, revisionCount: null, inputSnapshot: null })).toMatchObject({ anomalyFlags: null, revisionCount: null, inputSnapshot: null });
  });
  it("preserves exact paths, order and non-object legacy handling", () => {
    expect(validateRecord(null, 2, "target")).toEqual(["target[2] 必须是对象"]);
    expect(validateRecord({ ...fixture(), chargeC: -1 }, 2, "target")).toEqual(["target[2].chargeC 无效（positive）"]);
    expect(normalizeHistoricalRecordContainer(null)).toBeNull();
  });
  it.each([
    ["ownership", (value: ReturnType<typeof fixture>) => { value.inputSnapshot.reactionTemplateId = "other"; }, "inputSnapshot.reactionTemplateId 与记录不匹配"],
    ["nested ownership", (value: ReturnType<typeof fixture>) => { value.parameterSnapshot.template.id = "other"; }, "parameterSnapshot.template.id 与记录不匹配"],
    ["unit", (value: ReturnType<typeof fixture>) => { value.parameterSnapshot.standardCurve.concentrationUnit = ""; }, "concentrationUnit 必须是非空字符串"],
    ["peak", (value: ReturnType<typeof fixture>) => { Object.assign(value.parameterSnapshot.standardCurve, { oximeNmrPeak: "bad" }); }, "oximeNmrPeak 无效"],
    ["nonfinite", (value: ReturnType<typeof fixture>) => { value.chargeC = NaN; }, "chargeC 必须是有限数值"],
    ["nested tampering", (value: ReturnType<typeof fixture>) => { Object.assign(value, { calculationSnapshot: { schemaVersion: 1, calculatedAt: "2026-10-19", inputs: value.inputSnapshot, reaction: { templateId: "other", product: "ammonia" }, formula: { id: "forged", version: "v1" }, parameters: value.parameterSnapshot, outputs: {} } }); }, "calculationSnapshot.reaction 无效"],
  ] as const)("rejects %s without changing input", (_name, mutate, message) => {
    const value = fixture(); mutate(value);
    const before = structuredClone(value);
    expect(validateRecord(value, 0).some(error => error.includes(message))).toBe(true);
    expect(value).toEqual(before);
  });
});
