import {
  runStandardCurveAndRecordsTransaction,
  runStandardCurveTransaction,
} from "@/src/database/repositories/standardCurveRepository";
import {
  applyDefaultCurveSelection,
  archivedCurvePatch,
  canDeleteCurve,
  curveReferencedCount,
  reactivatedCurvePatch,
} from "@/src/features/standardCurves/lifecycle";
import { nextCurveVersion, normalizeStandardCurve, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import type { StandardCurve } from "@/src/types/domain";
import { assertCalibrationUnit } from "@/src/calculations/calibrationUnits";

export interface StandardCurveCommandResult {
  ok: boolean;
  message: string;
}

/** Standard-curve lifecycle commands. UI refresh and notifications remain with the caller. */
export async function saveStandardCurveCommand(curve: StandardCurve, setAsDefault: boolean): Promise<StandardCurveCommandResult> {
  const now = new Date().toISOString();
  const normalized = normalizeStandardCurve({
    ...curve,
    isDefault: setAsDefault,
    isActive: true,
    status: "active",
    updatedAt: now,
  });
  // Optional limits are user/source data, not implicit built-in display defaults.
  normalized.validMin = curve.validMin;
  normalized.validMax = curve.validMax;

  try { assertCalibrationUnit(normalized.type!, normalized.concentrationUnit); }
  catch (error) { return { ok: false, message: (error as Error).message }; }

  return runStandardCurveTransaction(async (repository) => {
    // Save is insert-only. Explicit current selection remains a separate command.
    if (await repository.get(normalized.id)) return { ok: false, message: "该版本已保存，请基于它创建新版本" };
    if (!normalized.name.trim() || !Number.isFinite(normalized.slope) || Math.abs(normalized.slope) <= 1e-12 || !Number.isFinite(normalized.intercept)) {
      return { ok: false, message: "请填写有效的标曲名称、斜率和截距" };
    }
    if (normalized.qualityStatus === "invalid" && setAsDefault) return { ok: false, message: "无效标曲不能设为当前" };
    if (setAsDefault && normalized.type === "oxime" && !oximeNmrPeakForCurve(normalized)) {
      return { ok: false, message: "旧版肟标曲未记录 NMR 峰位，不能设为当前标曲" };
    }

    const existing = await repository.list();
    if (normalized.parentCurveId) {
      const parent = existing.find((item) => item.id === normalized.parentCurveId);
      if (!parent || normalizeStandardCurve(parent).type !== normalized.type ||
        (normalized.type === "oxime" && oximeNmrPeakForCurve(parent) !== oximeNmrPeakForCurve(normalized))) {
        return { ok: false, message: "来源标曲不可用或类型/峰位不匹配" };
      }
    }
    // Allocate inside the transaction: parallel creators cannot reuse a version.
    normalized.version = nextCurveVersion(existing, normalized.type ?? "ammonia");
    if (setAsDefault) {
      for (const original of existing) {
        const item = normalizeStandardCurve(original);
        if (item.isDefault && item.type === normalized.type &&
          (item.type !== "oxime" || oximeNmrPeakForCurve(item) === oximeNmrPeakForCurve(normalized))) {
          await repository.update(original.id, { isDefault: false });
        }
      }
    }
    await repository.put(normalized);
    return { ok: true, message: setAsDefault ? "标曲已保存并设为当前" : "标曲已保存" };
  });
}

export async function setDefaultStandardCurveCommand(curveId: string): Promise<StandardCurveCommandResult> {
  return runStandardCurveTransaction(async (repository) => {
    const source = await repository.get(curveId);
    if (!source) return { ok: false, message: "标曲不存在" };
    const target = normalizeStandardCurve(source);
    try { assertCalibrationUnit(target.type!, target.concentrationUnit); }
    catch (error) { return { ok: false, message: (error as Error).message }; }
    if (target.qualityStatus === "invalid") return { ok: false, message: "无效标曲不能设为当前" };
    if (target.type === "oxime" && !oximeNmrPeakForCurve(target)) {
      return { ok: false, message: "旧版肟标曲未记录 NMR 峰位，不能设为当前标曲" };
    }
    const sameType = (await repository.list()).filter((item) => normalizeStandardCurve(item).type === target.type);
    const selected = applyDefaultCurveSelection({ curves: sameType, targetId: curveId, now: new Date().toISOString() });
    for (const original of sameType) {
      const next = selected.find((item) => item.id === original.id)!;
      if (original.id === curveId || normalizeStandardCurve(original).isDefault !== next.isDefault) {
        await repository.update(original.id, { isDefault: next.isDefault, isActive: next.isActive, status: next.status, archivedAt: next.archivedAt });
      }
    }
    const label = target.type === "ammonia" ? "氨" : target.type === "nitrite" ? "亚硝酸根" : "肟";
    return { ok: true, message: `${target.name} 已设为当前${label}标曲，后续新实验将使用该标曲` };
  });
}

export async function deactivateStandardCurveCommand(curveId: string): Promise<StandardCurveCommandResult> {
  return runStandardCurveTransaction(async (repository) => {
    const target = await repository.get(curveId);
    if (!target) return { ok: false, message: "标曲不存在" };
    if (normalizeStandardCurve(target).isDefault) return { ok: false, message: "当前标曲不能停用，请先设置其他当前标曲" };
    await repository.update(curveId, archivedCurvePatch(new Date().toISOString()));
    return { ok: true, message: "标曲已转为以往" };
  });
}

export async function activateStandardCurveCommand(curveId: string): Promise<StandardCurveCommandResult> {
  return runStandardCurveTransaction(async (repository) => {
    const target = await repository.get(curveId);
    if (!target) return { ok: false, message: "标曲不存在" };
    await repository.update(curveId, reactivatedCurvePatch(new Date().toISOString()));
    return { ok: true, message: "该标曲已恢复为以往标曲。" };
  });
}

export async function deleteStandardCurveCommand(curveId: string): Promise<StandardCurveCommandResult> {
  return runStandardCurveAndRecordsTransaction(async (repository) => {
    const target = await repository.get(curveId);
    if (!target) return { ok: false, message: "标曲不存在" };
    const records = await repository.listRecords();
    const allowed = canDeleteCurve(target, curveReferencedCount(normalizeStandardCurve(target), records));
    if (!allowed.ok) return allowed;
    await repository.delete(curveId);
    return { ok: true, message: "标曲已永久删除" };
  });
}
