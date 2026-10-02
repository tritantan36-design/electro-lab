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
import { normalizeStandardCurve, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import type { StandardCurve } from "@/src/types/domain";

export interface StandardCurveCommandResult {
  ok: boolean;
  message: string;
}

/** Standard-curve lifecycle commands. UI refresh and notifications remain with the caller. */
export async function saveStandardCurveCommand(curve: StandardCurve, setAsDefault: boolean): Promise<StandardCurveCommandResult> {
  const now = new Date().toISOString();
  const normalized = normalizeStandardCurve({
    ...curve,
    isDefault: setAsDefault ? true : curve.isDefault,
    isActive: true,
    status: "active",
    updatedAt: now,
  });

  return runStandardCurveTransaction(async (repository) => {
    if (normalized.qualityStatus === "invalid" && setAsDefault) return { ok: false, message: "无效标曲不能设为当前" };
    if (setAsDefault && normalized.type === "oxime" && !oximeNmrPeakForCurve(normalized)) {
      return { ok: false, message: "旧版肟标曲未记录 NMR 峰位，不能设为当前标曲" };
    }

    let relatedCurves: StandardCurve[] | undefined;
    if (setAsDefault && normalized.type) {
      const sameType = (await repository.list())
        .map(normalizeStandardCurve)
        .filter((item) => item.type === normalized.type);
      relatedCurves = applyDefaultCurveSelection({
        curves: sameType.some((item) => item.id === normalized.id) ? sameType : [...sameType, normalized],
        targetId: normalized.id,
        now,
      }).filter((item) => item.id !== normalized.id);
    }

    let parentChanges: Partial<StandardCurve> | undefined;
    if (normalized.parentCurveId && await repository.get(normalized.parentCurveId)) {
      parentChanges = {
        supersededByCurveId: normalized.id,
        isDefault: false,
        isActive: false,
        status: "archived",
        archivedAt: now,
        updatedAt: now,
      };
    }

    if (relatedCurves?.length) await repository.putMany(relatedCurves);
    if (normalized.parentCurveId && parentChanges) await repository.update(normalized.parentCurveId, parentChanges);
    await repository.put(normalized);
    return { ok: true, message: setAsDefault ? "标曲已保存并设为当前" : "标曲已保存" };
  });
}

export async function setDefaultStandardCurveCommand(curveId: string): Promise<StandardCurveCommandResult> {
  return runStandardCurveTransaction(async (repository) => {
    const source = await repository.get(curveId);
    if (!source) return { ok: false, message: "标曲不存在" };
    const target = normalizeStandardCurve(source);
    if (target.qualityStatus === "invalid") return { ok: false, message: "无效标曲不能设为当前" };
    if (target.type === "oxime" && !oximeNmrPeakForCurve(target)) {
      return { ok: false, message: "旧版肟标曲未记录 NMR 峰位，不能设为当前标曲" };
    }
    const sameType = (await repository.list()).map(normalizeStandardCurve).filter((item) => item.type === target.type);
    await repository.putMany(applyDefaultCurveSelection({ curves: sameType, targetId: curveId, now: new Date().toISOString() }));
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
