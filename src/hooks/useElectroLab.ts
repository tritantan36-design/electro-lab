"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { calculateNitriteByproduct, nitriteSnapshotFromCurve } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates, getInputSignalValues, normalizeLegacyRecord, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import { db, ensureSeedData, getActiveRecords, getCatalystSuggestions, getCurves, getTemplates } from "@/src/database/db";
import { buildExperimentParallelGroup, clearExperimentParallelGroup } from "@/src/features/experiments/parallelGroups";
import { buildCopiedExperimentInput, buildRevision, buildUpdatedRecord, changedExperimentFields, cloneExperimentSnapshot, displayChangedFields, requiresRevisionReason, revisionBelongsToExperiment, validateCompleteInput } from "@/src/features/experiments/records";
import { buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import {
  applyDefaultCurveSelection,
  archivedCurvePatch,
  canDeleteCurve,
  curveReferencedCount,
  reactivatedCurvePatch,
} from "@/src/features/standardCurves/lifecycle";
import { buildStandardCurveSnapshot, curveForTemplateType, defaultCurveForType, normalizeStandardCurve } from "@/src/features/standardCurves/curves";
import { findCurve, findTemplate } from "@/src/features/templates/templates";
import type {
  CalculationResult,
  AnomalyFlag,
  ExperimentDraft,
  ExperimentInput,
  ExperimentRecord,
  ExperimentRevision,
  ReactionTemplate,
  StandardCurve,
  ThemeMode,
} from "@/src/types/domain";
import { createId } from "@/src/utils/id";
import {
  createBackupPayload,
  sameJson,
  type BackupMergeReport,
  type BackupPayload,
} from "@/src/features/backup/backup";
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import { BUILD_ID } from "@/src/config/buildInfo";
import { Capacitor } from "@capacitor/core";

const DRAFT_ID = "active";
const DEFAULT_CURVE_R2_WARNING_THRESHOLD = 0.99;

export interface SaveResult {
  ok: boolean;
  message: string;
  record?: ExperimentRecord;
}

const defaultInput: ExperimentInput = {
  reactionTemplateId: "no3-to-nh3",
  catalystName: "",
  potentialV: null,
  durationSeconds: null,
  chargeC: null,
  signalValues: [null],
  signalValue: null,
};

function normalizeDraft(draft: ExperimentDraft): ExperimentDraft {
  const signalValues =
    Array.isArray(draft.signalValues)
      ? draft.signalValues
      : draft.signalValue === null || draft.signalValue === undefined
        ? [null]
        : [draft.signalValue];
  const firstSignal = signalValues.find(
    (value): value is number => typeof value === "number" && Number.isFinite(value),
  );
  return {
    ...draft,
    standardCurveId: draft.standardCurveId,
    nitriteByproduct: draft.nitriteByproduct
      ? {
          ...draft.nitriteByproduct,
          signalValues: draft.nitriteByproduct.signalValues ?? (
            draft.nitriteByproduct.signalValue === null || draft.nitriteByproduct.signalValue === undefined
              ? []
              : [draft.nitriteByproduct.signalValue]
          ),
        }
      : undefined,
    signalValues,
    signalValue: firstSignal ?? null,
  };
}

function getNitriteSignalValues(input: ExperimentInput): number[] {
  const nitrite = input.nitriteByproduct;
  if (!nitrite?.enabled) return [];
  const values = validSignalValues(nitrite.signalValues);
  if (values.length) return values;
  return nitrite.signalValue === null || nitrite.signalValue === undefined ? [] : [nitrite.signalValue];
}

function hasAnyDetectedProductSignal(input: ExperimentInput, template: ReactionTemplate): boolean {
  const hasPrimarySignal = getInputSignalValues(input).length > 0;
  const hasNitriteSignal = template.id === "no3-to-nh3" && getNitriteSignalValues(input).length > 0;
  return hasPrimarySignal || hasNitriteSignal;
}

function uniqueFlags<T extends string>(flags: T[]): T[] {
  return Array.from(new Set(flags));
}

export function useElectroLab() {
  const [ready, setReady] = useState(false);
  const [templates, setTemplates] = useState<ReactionTemplate[]>([]);
  const [curves, setCurves] = useState<StandardCurve[]>([]);
  const [records, setRecords] = useState<ExperimentRecord[]>([]);
  const [revisions, setRevisions] = useState<ExperimentRevision[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState<ExperimentInput>(defaultInput);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [bootNonce, setBootNonce] = useState(0);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "system";
    const saved = window.localStorage.getItem("electro-theme") as ThemeMode | null;
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
  });
  const [curveR2WarningThreshold, setCurveR2WarningThresholdState] = useState(() => {
    if (typeof window === "undefined") return DEFAULT_CURVE_R2_WARNING_THRESHOLD;
    const saved = Number(window.localStorage.getItem("curve-r2-warning-threshold"));
    return Number.isFinite(saved) && saved > 0 && saved <= 1 ? saved : DEFAULT_CURVE_R2_WARNING_THRESHOLD;
  });

  const refreshRecords = useCallback(async () => {
    setRecords(await getActiveRecords(true));
    setSuggestions(await getCatalystSuggestions());
    setRevisions(await db.experimentRevisions.orderBy("changedAt").toArray());
  }, []);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      try {
        await ensureSeedData();
        const [loadedTemplates, loadedCurves] = await Promise.all([getTemplates(), getCurves()]);
        const draft = await db.experimentDrafts.get(DRAFT_ID);
        if (!mounted) return;
        setTemplates(loadedTemplates);
        setCurves(loadedCurves);
        if (draft) {
          setInput({
            reactionTemplateId: draft.reactionTemplateId,
            standardCurveId: draft.standardCurveId,
            nitriteByproduct: normalizeDraft(draft).nitriteByproduct,
            catalystName: draft.catalystName,
            potentialV: draft.potentialV,
            durationSeconds: draft.durationSeconds,
            chargeC: draft.chargeC,
            signalValues: draft.signalValues ?? (draft.signalValue === null || draft.signalValue === undefined ? [null] : [draft.signalValue]),
            signalValue: draft.signalValue ?? draft.signalValues?.[0] ?? null,
            sourceExperimentId: draft.sourceExperimentId,
            parameterOverrides: draft.parameterOverrides,
          });
        }
        await refreshRecords();
        setStartupError(null);
      } catch (error) {
        if (!mounted) return;
        setStartupError(error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ""}` : "未知启动错误");
      } finally {
        if (mounted) setReady(true);
      }
    }
    boot();
    return () => {
      mounted = false;
    };
  }, [bootNonce, refreshRecords]);

  useEffect(() => {
    if (!ready || startupError) return;
    const draft: ExperimentDraft = {
      id: DRAFT_ID,
      reactionTemplateId: input.reactionTemplateId,
      standardCurveId: input.standardCurveId,
      nitriteByproduct: input.nitriteByproduct,
      catalystName: input.catalystName,
      potentialV: input.potentialV,
      durationSeconds: input.durationSeconds,
      chargeC: input.chargeC,
      signalValues: input.signalValues ?? (input.signalValue === null || input.signalValue === undefined ? [] : [input.signalValue]),
      signalValue: getInputSignalValues(input)[0] ?? null,
      sourceExperimentId: input.sourceExperimentId,
      parameterOverrides: input.parameterOverrides,
      updatedAt: new Date().toISOString(),
    };
    db.experimentDrafts.put(draft);
  }, [input, ready, startupError]);

  useEffect(() => {
    window.localStorage.setItem("electro-theme", theme);
    const root = document.documentElement;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
  }, [theme]);

  const setCurveR2WarningThreshold = useCallback((value: number) => {
    const normalized = Number.isFinite(value) && value > 0 && value <= 1 ? value : DEFAULT_CURVE_R2_WARNING_THRESHOLD;
    setCurveR2WarningThresholdState(normalized);
    window.localStorage.setItem("curve-r2-warning-threshold", String(normalized));
  }, []);

  const retryStartup = useCallback(() => {
    setReady(false);
    setStartupError(null);
    setBootNonce((current) => current + 1);
  }, []);

  const clearLocalDataAndReload = useCallback(async () => {
    await db.delete();
    window.localStorage.removeItem("electro-record-filters");
    window.localStorage.removeItem("electro-insight-catalyst");
    window.localStorage.removeItem("electro-insight-reaction");
    window.localStorage.removeItem("electro-insight-range");
    window.location.reload();
  }, []);

  useEffect(() => {
    const canUseServiceWorker =
      window.location.protocol === "https:" || window.location.hostname === "localhost";
    if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator && canUseServiceWorker) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  const baseTemplate = useMemo(
    () => templates.find((item) => item.id === input.reactionTemplateId) ?? findTemplate(input.reactionTemplateId),
    [input.reactionTemplateId, templates],
  );

  const template = useMemo(
    () => (input.parameterOverrides ? { ...baseTemplate, ...input.parameterOverrides } : baseTemplate),
    [baseTemplate, input.parameterOverrides],
  );

  const curve = useMemo(
    () => {
      const type = curveForTemplateType(template.product);
      const selectedCurve = input.standardCurveId
        ? curves.map(normalizeStandardCurve).find((item) => item.id === input.standardCurveId && item.type === type && item.isActive)
        : null;
      if (selectedCurve) return selectedCurve;
      return defaultCurveForType(curves, type) ?? findCurve(template.standardCurveId);
    },
    [curves, input.standardCurveId, template.product, template.standardCurveId],
  );

  const replicateCalculation = useMemo(() => {
    try {
      return calculateExperimentReplicates({ input, template, standardCurve: curve });
    } catch {
      return null;
    }
  }, [curve, input, template]);

  const result = useMemo<CalculationResult | null>(() => replicateCalculation?.result ?? null, [replicateCalculation]);

  const isNitriteByproductApplicable = template.id === "no3-to-nh3";
  const nitriteCurve = useMemo(() => {
    const activeNitriteCurves = curves.map(normalizeStandardCurve).filter((item) => item.type === "nitrite" && item.isActive);
    const selectedId = input.nitriteByproduct?.standardCurveId;
    return (
      (selectedId ? activeNitriteCurves.find((item) => item.id === selectedId) : null) ??
      activeNitriteCurves.find((item) => item.isDefault) ??
      null
    );
  }, [curves, input.nitriteByproduct?.standardCurveId]);

  const nitriteByproductCalculation = useMemo(() => {
    if (!isNitriteByproductApplicable || !input.nitriteByproduct?.enabled) return null;
    const signalValues = getNitriteSignalValues(input);
    const stats = signalStatistics(signalValues);
    const dilutionFactor =
      input.nitriteByproduct.dilutionFactor ??
      template.nitriteByproductDilutionFactor ??
      1;
    if (!signalValues.length || input.chargeC === null) {
      return {
        enabled: true,
        signalValues,
        signalStatistics: stats,
        dilutionFactor,
        electronNumber: 2,
        standardCurveId: nitriteCurve?.id,
        standardCurveSnapshot: nitriteCurve ? buildStandardCurveSnapshot(nitriteCurve) : undefined,
        anomalies: nitriteCurve ? [] : (["NO2_CURVE_MISSING"] as AnomalyFlag[]),
        errorMessage: nitriteCurve ? undefined : "尚未设置默认亚硝酸根标曲",
      } as const;
    }
    return calculateNitriteByproduct({
      signalValues,
      signalStatistics: stats,
      chargeC: input.chargeC,
      template,
      curve: nitriteCurve,
      dilutionFactor,
      nh3FaradaicEfficiencyPercent: result?.faradaicEfficiencyPercent ?? null,
    });
  }, [input, isNitriteByproductApplicable, nitriteCurve, result, template]);

  const calculationError = useMemo(() => {
    try {
      calculateExperimentReplicates({ input, template, standardCurve: curve });
      return "";
    } catch (error) {
      return error instanceof Error ? error.message : "计算失败";
    }
  }, [curve, input, template]);

  const updateInput = useCallback((patch: Partial<ExperimentInput>) => {
    setInput((current) => {
      const next = { ...current, ...patch };
      if ("signalValues" in patch) {
        next.signalValue = getInputSignalValues(next)[0] ?? null;
      }
      if ("signalValue" in patch && !("signalValues" in patch)) {
        next.signalValues = patch.signalValue === null || patch.signalValue === undefined ? [null] : [patch.signalValue];
      }
      return next;
    });
  }, []);

  const switchTemplate = useCallback((templateId: string) => {
    setInput((current) => {
      const nextTemplate = findTemplate(templateId);
      const currentTemplate = findTemplate(current.reactionTemplateId);
      const nextCurveType = curveForTemplateType(nextTemplate.product);
      const selectedCurve = current.standardCurveId
        ? curves.map(normalizeStandardCurve).find((item) => item.id === current.standardCurveId)
        : null;
      const keepSelectedCurve = selectedCurve?.type === nextCurveType && selectedCurve.isActive;
      return {
        ...current,
        reactionTemplateId: templateId,
        standardCurveId: keepSelectedCurve ? current.standardCurveId : undefined,
        parameterOverrides: undefined,
        nitriteByproduct: templateId === "no3-to-nh3" ? current.nitriteByproduct : undefined,
        signalValues:
          nextTemplate.signalType === currentTemplate.signalType ? current.signalValues : [null],
        signalValue:
          nextTemplate.signalType === currentTemplate.signalType ? getInputSignalValues(current)[0] ?? null : null,
      };
    });
  }, [curves]);

  const clearInput = useCallback(() => {
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      catalystName: current.catalystName,
      durationSeconds: current.durationSeconds,
    }));
  }, []);

  const resetInput = useCallback(() => {
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
    }));
  }, []);

  const duplicateRecord = useCallback((record: ExperimentRecord) => {
    const normalized = normalizeLegacyRecord(record);
    const selectedCurve = curves.map(normalizeStandardCurve).find((item) => item.id === normalized.parameterSnapshot.standardCurveId);
    const usableCurve = selectedCurve?.isActive && selectedCurve.status !== "archived" ? selectedCurve : defaultCurveForType(curves, normalized.parameterSnapshot.standardCurveType ?? curveForTemplateType(normalized.parameterSnapshot.template.product));
    setInput(buildCopiedExperimentInput(normalized, usableCurve?.id));
  }, [curves]);

  const saveRecord = useCallback(async (): Promise<SaveResult> => {
    const validationError = validateCompleteInput(input);
    const catalystName = input.catalystName.trim();
    if (validationError) return { ok: false, message: validationError };
    if (input.potentialV === null) return { ok: false, message: "请输入测试电压" };
    if (input.durationSeconds === null) return { ok: false, message: "请输入测试时间" };
    if (input.chargeC === null) return { ok: false, message: "请输入总电荷量" };
    if (!hasAnyDetectedProductSignal(input, template)) return { ok: false, message: "请至少输入 NH₃或NO₂⁻检测信号" };
    const hasPrimarySignal = getInputSignalValues(input).length > 0;
    const nitriteHasSignal = getNitriteSignalValues(input).length > 0;
    if (hasPrimarySignal && (!replicateCalculation || !result)) return { ok: false, message: calculationError || "请检查 NH₃检测输入" };
    if (nitriteHasSignal && input.nitriteByproduct?.enabled && !nitriteByproductCalculation?.resultSummary) {
      return { ok: false, message: nitriteByproductCalculation?.errorMessage || "请检查 NO₂⁻检测输入" };
    }

    const nitriteAnomalies = nitriteByproductCalculation?.anomalies ?? [];
    const allAnomalyFlags = uniqueFlags([...(result?.anomalyFlags ?? []), ...nitriteAnomalies]);
    const nitriteEnabled = Boolean(isNitriteByproductApplicable && input.nitriteByproduct?.enabled);
    const now = new Date().toISOString();
    const nitriteParameterSnapshot = nitriteEnabled
      ? nitriteSnapshotFromCurve({
          enabled: true,
          dilutionFactor: nitriteByproductCalculation?.dilutionFactor ?? template.nitriteByproductDilutionFactor ?? 1,
          curve: nitriteCurve,
        })
      : undefined;
    const record: ExperimentRecord = {
      id: createId("exp"),
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName,
      potentialV: input.potentialV,
      durationSeconds: input.durationSeconds,
      chargeC: input.chargeC,
      signalValues: replicateCalculation?.signalValues ?? [],
      signalValue: replicateCalculation?.signalValues[0],
      signalStatistics: replicateCalculation?.signalStatistics ?? signalStatistics([]),
      replicateResults: replicateCalculation?.replicateResults ?? [],
      resultSummary: replicateCalculation?.resultSummary,
      signalType: template.signalType,
      createdAt: now,
      updatedAt: now,
      status: allAnomalyFlags.length ? "needsReview" : "normal",
      anomalyFlags: allAnomalyFlags,
      deletedAt: null,
      inputSnapshot: {
        ...input,
        catalystName,
        signalValues: replicateCalculation?.signalValues ?? [],
        signalValue: replicateCalculation?.signalValues[0] ?? null,
      },
      parameterSnapshot: buildParameterSnapshot({
        template,
        standardCurve: curve,
        calculatedAt: now,
        nitriteCurve,
        nitriteByproductSnapshot: nitriteParameterSnapshot,
      }),
      resultSnapshot: result ?? null,
      nitriteByproduct: nitriteEnabled ? nitriteByproductCalculation ?? undefined : undefined,
      revisionCount: 0,
      sourceExperimentId: input.sourceExperimentId,
    };

    const initialRevision = buildRevision({
      id: createId("rev"),
      experimentId: record.id,
      revisionNumber: 1,
      actionType: "created",
      changedAt: now,
      changedFields: ["initial"],
      afterSnapshot: record,
      appVersion: APP_VERSION,
      buildId: BUILD_ID,
    });
    await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
      await db.experimentRecords.add(record);
      await db.experimentRevisions.add(initialRevision);
    });
    await db.experimentDrafts.delete(DRAFT_ID);
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      catalystName,
      durationSeconds: current.durationSeconds,
    }));
    await refreshRecords();
    return { ok: true, message: "实验记录已保存", record };
  }, [calculationError, curve, input, isNitriteByproductApplicable, nitriteByproductCalculation, nitriteCurve, refreshRecords, replicateCalculation, result, template]);

  const updateRecord = useCallback(
    async (id: string, nextInput: ExperimentInput, changeReason = ""): Promise<SaveResult> => {
      const previous = await db.experimentRecords.get(id);
      if (!previous) return { ok: false, message: "记录不存在" };

      let updated: ExperimentRecord;
      let revision: ExperimentRevision;
      let legacyInitialRevision: ExperimentRevision | undefined;
      try {
        const existingRevisions = await db.experimentRevisions.where("experimentId").equals(id).toArray();
        const revisionNumber = Math.max(0, ...existingRevisions.map((item) => item.revisionNumber ?? 0)) + 1;
        if (existingRevisions.length === 0) {
          legacyInitialRevision = buildRevision({
            id: createId("rev"),
            experimentId: id,
            revisionNumber: 1,
            actionType: "created",
            changedAt: previous.createdAt ?? previous.updatedAt ?? new Date().toISOString(),
            changedFields: ["initial"],
            afterSnapshot: previous,
            appVersion: APP_VERSION,
            buildId: BUILD_ID,
          });
        }
        const built = buildUpdatedRecord({
          previous,
          nextInput,
          now: new Date().toISOString(),
          revisionId: createId("rev"),
          revisionNumber: legacyInitialRevision ? 2 : revisionNumber,
          changeReason,
          appVersion: APP_VERSION,
          buildId: BUILD_ID,
        });
        if (requiresRevisionReason(built.revision.changedFields) && !changeReason.trim()) {
          return { ok: false, message: `本次修改涉及${displayChangedFields(built.revision.changedFields).join("、") || "计算参数"}，请填写修改原因` };
        }
        updated = built.updated;
        revision = built.revision;
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : "请检查输入参数",
        };
      }

      await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
        await db.experimentRecords.put(updated);
        if (legacyInitialRevision) await db.experimentRevisions.add(legacyInitialRevision);
        await db.experimentRevisions.add(revision);
      });
      await refreshRecords();
      return { ok: true, message: "实验记录已更新", record: updated };
    },
    [refreshRecords],
  );

  const restoreRevision = useCallback(
    async (experimentId: string, revisionId: string, changeReason: string): Promise<SaveResult> => {
      if (!changeReason.trim()) return { ok: false, message: "恢复历史版本需要填写恢复原因" };
      const current = await db.experimentRecords.get(experimentId);
      const target = await db.experimentRevisions.get(revisionId);
      const targetSnapshot = target?.afterSnapshot ?? target?.newData;
      if (!current || !target || !revisionBelongsToExperiment(target, experimentId) || !targetSnapshot) return { ok: false, message: "历史版本不存在或无法恢复" };
      const now = new Date().toISOString();
      const restored: ExperimentRecord = {
        ...cloneExperimentSnapshot(targetSnapshot),
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: now,
        revisionCount: current.revisionCount + 1,
      };
      const existingRevisions = await db.experimentRevisions.where("experimentId").equals(experimentId).toArray();
      const revision = buildRevision({
        id: createId("rev"),
        experimentId,
        revisionNumber: Math.max(0, ...existingRevisions.map((item) => item.revisionNumber ?? 0)) + 1,
        actionType: "restored",
        changedAt: now,
        changeReason,
        beforeSnapshot: current,
        afterSnapshot: restored,
        changedFields: changedExperimentFields(current, restored),
        appVersion: APP_VERSION,
        buildId: BUILD_ID,
      });
      await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
        await db.experimentRecords.put(restored);
        await db.experimentRevisions.add(revision);
      });
      await refreshRecords();
      return { ok: true, message: `已恢复版本 ${target.revisionNumber ?? "历史"}，并创建当前版本 ${revision.revisionNumber}`, record: restored };
    },
    [refreshRecords],
  );

  const softDelete = useCallback(
    async (id: string) => {
      await db.experimentRecords.update(id, {
        deletedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      await refreshRecords();
    },
    [refreshRecords],
  );

  const restoreRecord = useCallback(
    async (id: string) => {
      await db.experimentRecords.update(id, {
        deletedAt: null,
        updatedAt: new Date().toISOString(),
      });
      await refreshRecords();
    },
    [refreshRecords],
  );

  const setExperimentParallelGroup = useCallback(
    async (recordIds: string[], label?: string) => {
      const selected = (await db.experimentRecords.bulkGet(recordIds)).filter(
        (record): record is ExperimentRecord => Boolean(record),
      );
      if (selected.length < 2) return { ok: false, message: "至少选择 2 条独立实验记录" };
      const grouped = buildExperimentParallelGroup({
        records: selected,
        label,
        now: new Date().toISOString(),
      });
      await db.experimentRecords.bulkPut(grouped);
      await refreshRecords();
      return { ok: true, message: `已创建实验平行组 n=${grouped.length}` };
    },
    [refreshRecords],
  );

  const clearRecordParallelGroup = useCallback(
    async (recordId: string) => {
      const record = await db.experimentRecords.get(recordId);
      if (!record) return { ok: false, message: "记录不存在" };
      await db.experimentRecords.put(clearExperimentParallelGroup(record, new Date().toISOString()));
      await refreshRecords();
      return { ok: true, message: "已清除实验平行标记" };
    },
    [refreshRecords],
  );

  const updateTemplateSettings = useCallback(
    async (params: {
      templateId: string;
      templatePatch: Pick<
        Partial<ReactionTemplate>,
        | "dilutionFactor"
        | "nitriteByproductDilutionFactor"
        | "electrolyteVolumeMl"
        | "electrodeAreaCm2"
        | "voltageReference"
        | "replicateRsdWarningPercent"
      >;
      curvePatch: Pick<Partial<StandardCurve>, "slope" | "intercept" | "validMin" | "validMax">;
    }) => {
      const targetTemplate = templates.find((item) => item.id === params.templateId);
      if (!targetTemplate) return { ok: false, message: "模板不存在" };
      const targetCurve = curves.find((item) => item.id === targetTemplate.standardCurveId);
      if (!targetCurve) return { ok: false, message: "标曲不存在" };

      const nextTemplate = {
        ...targetTemplate,
        ...params.templatePatch,
        version: targetTemplate.version + 1,
        updatedAt: new Date().toISOString(),
      };
      const nextCurve = {
        ...targetCurve,
        ...params.curvePatch,
        version: targetCurve.version + 1,
        updatedAt: new Date().toISOString(),
      };
      if (nextTemplate.dilutionFactor <= 0) return { ok: false, message: "稀释倍数必须大于0" };
      if (nextTemplate.electrolyteVolumeMl <= 0) return { ok: false, message: "电解液体积必须大于0" };
      if (nextTemplate.electrodeAreaCm2 <= 0) return { ok: false, message: "电极面积必须大于0" };
      if ((nextTemplate.replicateRsdWarningPercent ?? 5) <= 0) return { ok: false, message: "RSD 阈值必须大于0" };
      if ((nextTemplate.nitriteByproductDilutionFactor ?? 1) <= 0) return { ok: false, message: "NO₂⁻稀释倍数必须大于0" };
      if (nextCurve.slope === 0) return { ok: false, message: "标曲斜率不能为0" };

      await db.transaction("rw", db.reactionTemplates, db.standardCurves, async () => {
        await db.reactionTemplates.put(nextTemplate);
        await db.standardCurves.put(nextCurve);
      });
      setTemplates(await getTemplates());
      setCurves(await getCurves());
      return { ok: true, message: "模板参数已更新" };
    },
    [curves, templates],
  );

  const saveStandardCurve = useCallback(
    async (curve: StandardCurve, setAsDefault: boolean) => {
      const now = new Date().toISOString();
      const normalized = normalizeStandardCurve({
        ...curve,
        isDefault: setAsDefault ? true : curve.isDefault,
        isActive: true,
        status: "active",
        updatedAt: now,
      });
      if (normalized.qualityStatus === "invalid" && setAsDefault) {
        return { ok: false, message: "无效标曲不能设为默认" };
      }
      await db.transaction("rw", db.standardCurves, async () => {
        if (setAsDefault && normalized.type) {
          const sameType = (await db.standardCurves.toArray())
            .map(normalizeStandardCurve)
            .filter((item) => item.type === normalized.type);
          await db.standardCurves.bulkPut(
            applyDefaultCurveSelection({
              curves: sameType.some((item) => item.id === normalized.id) ? sameType : [...sameType, normalized],
              targetId: normalized.id,
              now,
            }).filter((item) => item.id !== normalized.id),
          );
        }
        if (normalized.parentCurveId) {
          const parent = await db.standardCurves.get(normalized.parentCurveId);
          if (parent) {
            await db.standardCurves.update(parent.id, {
              supersededByCurveId: normalized.id,
              isDefault: false,
              isActive: false,
              status: "archived",
              archivedAt: now,
              updatedAt: now,
            });
          }
        }
        await db.standardCurves.put(normalized);
      });
      setCurves(await getCurves());
      return { ok: true, message: setAsDefault ? "标曲已保存并设为默认" : "标曲已保存" };
    },
    [],
  );

  const setDefaultStandardCurve = useCallback(async (curveId: string) => {
    const source = await db.standardCurves.get(curveId);
    if (!source) return { ok: false, message: "标曲不存在" };
    const target = normalizeStandardCurve(source);
    if (!target.isActive || target.status === "archived") return { ok: false, message: "历史标曲需重新启用后才能设为默认" };
    if (target.qualityStatus === "invalid") return { ok: false, message: "无效标曲不能设为默认" };
    const sameType = (await db.standardCurves.toArray())
      .map(normalizeStandardCurve)
      .filter((item) => item.type === target.type);
    await db.transaction("rw", db.standardCurves, async () => {
      await db.standardCurves.bulkPut(applyDefaultCurveSelection({ curves: sameType, targetId: curveId, now: new Date().toISOString() }));
    });
    setCurves(await getCurves());
    return { ok: true, message: `${target.name} 已设为当前${target.type === "ammonia" ? "氨" : target.type === "nitrite" ? "亚硝酸根" : "肟"}标曲，后续新实验将使用该标曲` };
  }, []);

  const deactivateStandardCurve = useCallback(async (curveId: string) => {
    const target = await db.standardCurves.get(curveId);
    if (!target) return { ok: false, message: "标曲不存在" };
    if (target.isDefault) return { ok: false, message: "默认标曲不能停用，请先设置其他默认标曲" };
    await db.standardCurves.update(curveId, archivedCurvePatch(new Date().toISOString()));
    setCurves(await getCurves());
    return { ok: true, message: "标曲已归档" };
  }, []);

  const activateStandardCurve = useCallback(async (curveId: string) => {
    const target = await db.standardCurves.get(curveId);
    if (!target) return { ok: false, message: "标曲不存在" };
    await db.standardCurves.update(curveId, reactivatedCurvePatch(new Date().toISOString()));
    setCurves(await getCurves());
    return { ok: true, message: "该标曲已重新启用，现在可以在可用标曲中选择。" };
  }, []);

  const deleteStandardCurve = useCallback(
    async (curveId: string) => {
      const target = await db.standardCurves.get(curveId);
      if (!target) return { ok: false, message: "标曲不存在" };
      const referenced = curveReferencedCount(normalizeStandardCurve(target), records);
      const allowed = canDeleteCurve(target, referenced);
      if (!allowed.ok) return allowed;
      await db.standardCurves.delete(curveId);
      setCurves(await getCurves());
      return { ok: true, message: "标曲已永久删除" };
    },
    [records],
  );

  const importBackup = useCallback(
    async (payload: BackupPayload, mode: "merge" | "replace" = "merge"): Promise<BackupMergeReport> => {
      const report: BackupMergeReport = { added: 0, replaced: 0, skipped: 0, conflicts: 0, failed: 0 };
      const incoming = payload.data;
      const tables = [db.reactionTemplates, db.standardCurves, db.experimentRecords, db.experimentDrafts, db.experimentRevisions];
      await db.transaction("rw", tables, async () => {
        if (mode === "replace") {
          await Promise.all(tables.map((table) => table.clear()));
        }
        async function putCollection<T extends { id: string }>(table: { get: (id: string) => Promise<T | undefined>; put: (value: T) => Promise<unknown> }, values: T[]) {
          for (const value of values) {
            const existing = mode === "replace" ? undefined : await table.get(value.id);
            if (!existing) {
              await table.put(value);
              report.added += 1;
            } else if (sameJson(existing, value)) {
              report.skipped += 1;
            } else {
              report.conflicts += 1;
            }
          }
        }
        await putCollection(db.reactionTemplates, incoming.reactionTemplates);
        await putCollection(db.standardCurves, incoming.standardCurves);
        await putCollection(db.experimentRecords, incoming.experiments.map(normalizeLegacyRecord));
        if (payload.includeDrafts && incoming.drafts) await putCollection(db.experimentDrafts, incoming.drafts.map(normalizeDraft));
        await putCollection(db.experimentRevisions, incoming.experimentRevisions);
      });
      if (incoming.settings.theme && typeof window !== "undefined") {
        window.localStorage.setItem("electro-theme", incoming.settings.theme);
        setTheme(incoming.settings.theme);
      }
      if (typeof incoming.settings.curveR2WarningThreshold === "number" && Number.isFinite(incoming.settings.curveR2WarningThreshold)) {
        window.localStorage.setItem("curve-r2-warning-threshold", String(incoming.settings.curveR2WarningThreshold));
        setCurveR2WarningThresholdState(incoming.settings.curveR2WarningThreshold);
      }
      setTemplates(await getTemplates());
      setCurves(await getCurves());
      await refreshRecords();
      return mode === "replace" ? { ...report, replaced: report.added, added: 0 } : report;
    },
    [refreshRecords],
  );

  const createBackup = useCallback(async () => {
    return createBackupPayload({
      appVersion: APP_VERSION,
      versionCode: APP_VERSION_CODE,
      buildId: BUILD_ID,
      records: (await db.experimentRecords.toArray()).map(normalizeLegacyRecord),
      curves: await db.standardCurves.toArray(),
      revisions: await db.experimentRevisions.toArray(),
      templates: await db.reactionTemplates.toArray(),
      settings: {
        theme,
        curveR2WarningThreshold,
      },
    });
  }, [curveR2WarningThreshold, theme]);

  return {
    ready,
    startupError,
    retryStartup,
    clearLocalDataAndReload,
    input,
    template,
    templates,
    curve,
    nitriteCurve,
    nitriteByproductCalculation,
    isNitriteByproductApplicable,
    curves,
    result,
    replicateCalculation,
    calculationError,
    records,
    revisions,
    suggestions,
    theme,
    curveR2WarningThreshold,
    setCurveR2WarningThreshold,
    setTheme,
    updateInput,
    switchTemplate,
    clearInput,
    resetInput,
    saveRecord,
    updateRecord,
    restoreRevision,
    softDelete,
    restoreRecord,
    setExperimentParallelGroup,
    clearRecordParallelGroup,
    updateTemplateSettings,
    saveStandardCurve,
    setDefaultStandardCurve,
    deactivateStandardCurve,
    activateStandardCurve,
    deleteStandardCurve,
    duplicateRecord,
    importBackup,
    createBackup,
  };
}
