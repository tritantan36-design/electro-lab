"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  additionalAnalyteSnapshot,
  calculateAmmoniaAdditionalAnalyte,
  getAdditionalAnalyteInput,
  getAdditionalAnalyteSignalValues,
} from "@/src/calculations/additionalAnalytes";
import { calculateNitriteByproduct, nitriteSnapshotFromCurve } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates, getInputSignalValues, normalizeLegacyRecord, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import { db, ensureSeedData, getActiveRecords, getCatalystSuggestions, getCurves, getTemplates } from "@/src/database/db";
import { persistNewExperimentRecord } from "@/src/database/experimentRecords";
import {
  OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY,
  REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY,
  defaultElectrolyteForReaction,
  defaultReactionElectrolyteTemplates,
  normalizeElectrolyte,
  normalizeReactionElectrolyteTemplates,
  type ElectrolyteTemplateOwnerId,
  type OximeElectrolyteTemplate,
  type ReactionElectrolyteTemplateMap,
} from "@/src/features/experiments/electrolytes";
import { buildExperimentParallelGroup, clearExperimentParallelGroup } from "@/src/features/experiments/parallelGroups";
import { buildContinuationExperimentInput, buildDerivedExperimentInput, buildRevision, changedExperimentFields, cloneExperimentSnapshot, revisionBelongsToExperiment, validateCompleteInput } from "@/src/features/experiments/records";
import { buildCalculationSnapshot, buildParameterSnapshot, buildSourceSnapshot } from "@/src/features/experiments/snapshots";
import {
  applyDefaultCurveSelection,
  archivedCurvePatch,
  canDeleteCurve,
  curveReferencedCount,
  reactivatedCurvePatch,
} from "@/src/features/standardCurves/lifecycle";
import {
  buildStandardCurveSnapshot,
  curveForTemplateType,
  defaultCurveForType,
  normalizeStandardCurve,
  oximeCalibrationForPeak,
  oximeNmrPeakForCurve,
  resolveSelectedOximeNmrPeak,
} from "@/src/features/standardCurves/curves";
import { defaultTemplates, findCurve, findTemplate } from "@/src/features/templates/templates";
import {
  buildRestoredTemplateDefaults,
  buildUpdatedTemplateDefaults,
  freezeExistingDraftDefaults,
  UI_PREFERENCE_KEYS,
  type TemplateDefaultsPatch,
} from "@/src/features/templates/settings";
import type {
  CalculationResult,
  AnomalyFlag,
  ExperimentDraft,
  ExperimentInput,
  ExperimentRecord,
  ExperimentRevision,
  NitriteByproductResult,
  ReactionTemplate,
  StandardCurve,
  ThemeMode,
  ExperimentTestMode,
} from "@/src/types/domain";
import { createId } from "@/src/utils/id";
import {
  createBackupPayload,
  type BackupPayload,
} from "@/src/features/backup/backup";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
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
  testMode: "constant_time",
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
    additionalAnalytes: draft.additionalAnalytes?.map((item) => ({
      ...item,
      signalValues: item.signalValues ?? (
        item.signalValue === null || item.signalValue === undefined ? [] : [item.signalValue]
      ),
    })),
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
  const hasAmmoniaSignal = template.id === "no3-to-oxime" && getAdditionalAnalyteSignalValues(getAdditionalAnalyteInput(input, "ammonia")).length > 0;
  return hasPrimarySignal || hasNitriteSignal || hasAmmoniaSignal;
}

function uniqueFlags<T extends string>(flags: T[]): T[] {
  return Array.from(new Set(flags));
}

export function useElectroLab() {
  const saveInFlightRef = useRef(false);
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
  const [electrolyteTemplates, setElectrolyteTemplates] = useState<ReactionElectrolyteTemplateMap>(() => {
    if (typeof window === "undefined") return defaultReactionElectrolyteTemplates();
    try {
      const stored = JSON.parse(window.localStorage.getItem(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY) ?? "null");
      const legacy = JSON.parse(window.localStorage.getItem(OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY) ?? "null");
      return normalizeReactionElectrolyteTemplates(stored, legacy);
    } catch {
      return defaultReactionElectrolyteTemplates();
    }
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
            testMode: draft.testMode ?? "constant_time",
            standardCurveId: draft.standardCurveId,
            nitriteByproduct: normalizeDraft(draft).nitriteByproduct,
            additionalAnalytes: normalizeDraft(draft).additionalAnalytes,
            catalystName: draft.catalystName,
            potentialV: draft.potentialV,
            durationSeconds: draft.durationSeconds,
            chargeC: draft.chargeC,
            signalValues: draft.signalValues ?? (draft.signalValue === null || draft.signalValue === undefined ? [null] : [draft.signalValue]),
            signalValue: draft.signalValue ?? draft.signalValues?.[0] ?? null,
            sourceExperimentId: draft.sourceExperimentId,
            parameterOverrides: draft.parameterOverrides,
            experimentalConditions: draft.experimentalConditions,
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
      testMode: input.testMode,
      standardCurveId: input.standardCurveId,
      nitriteByproduct: input.nitriteByproduct,
      additionalAnalytes: input.additionalAnalytes,
      catalystName: input.catalystName,
      potentialV: input.potentialV,
      durationSeconds: input.durationSeconds,
      chargeC: input.chargeC,
      signalValues: input.signalValues ?? (input.signalValue === null || input.signalValue === undefined ? [] : [input.signalValue]),
      signalValue: getInputSignalValues(input)[0] ?? null,
      sourceExperimentId: input.sourceExperimentId,
      parameterOverrides: input.parameterOverrides,
      experimentalConditions: input.experimentalConditions,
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

  const updateElectrolyteTemplates = useCallback((ownerId: ElectrolyteTemplateOwnerId, value: OximeElectrolyteTemplate[]) => {
    const normalized = normalizeReactionElectrolyteTemplates({ [ownerId]: value }, electrolyteTemplates);
    const next = { ...electrolyteTemplates, [ownerId]: normalized[ownerId] };
    setElectrolyteTemplates(next);
    window.localStorage.setItem(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    return { ok: true, message: "电解液母版已更新，仅影响以后选择的实验条件" };
  }, [electrolyteTemplates]);

  const restoreDefaultElectrolyteTemplates = useCallback((ownerId: ElectrolyteTemplateOwnerId) => {
    const defaults = defaultReactionElectrolyteTemplates();
    const next = { ...electrolyteTemplates, [ownerId]: defaults[ownerId] };
    setElectrolyteTemplates(next);
    window.localStorage.setItem(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    return { ok: true, message: "电解液母版已恢复默认" };
  }, [electrolyteTemplates]);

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
      if (type === "oxime") {
        return oximeCalibrationForPeak(curves, resolveSelectedOximeNmrPeak(curves, input.standardCurveId));
      }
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

  const nitriteByproductCalculation = useMemo<NitriteByproductResult | null>(() => {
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
        durationSeconds: input.durationSeconds ?? undefined,
      template,
      curve: nitriteCurve,
      dilutionFactor,
      nh3FaradaicEfficiencyPercent: result?.faradaicEfficiencyPercent ?? null,
    });
  }, [input, isNitriteByproductApplicable, nitriteCurve, result, template]);

  const isAmmoniaAdditionalAnalyteApplicable = template.id === "no3-to-oxime";
  const ammoniaTemplate = useMemo(
    () => templates.find((item) => item.id === "no3-to-nh3") ?? findTemplate("no3-to-nh3"),
    [templates],
  );
  const ammoniaAdditionalInput = getAdditionalAnalyteInput(input, "ammonia");
  const ammoniaCurve = useMemo(() => {
    const activeAmmoniaCurves = curves.map(normalizeStandardCurve).filter((item) => item.type === "ammonia" && item.isActive);
    const selectedId = ammoniaAdditionalInput?.standardCurveId;
    return (
      (selectedId ? activeAmmoniaCurves.find((item) => item.id === selectedId) : null) ??
      activeAmmoniaCurves.find((item) => item.isDefault) ??
      null
    );
  }, [ammoniaAdditionalInput?.standardCurveId, curves]);
  const ammoniaAdditionalCalculation = useMemo(() => {
    if (!isAmmoniaAdditionalAnalyteApplicable || !ammoniaAdditionalInput?.enabled) return null;
    return calculateAmmoniaAdditionalAnalyte({
      input: ammoniaAdditionalInput,
      experimentInput: input,
      experimentTemplate: template,
      ammoniaTemplate,
      curve: ammoniaCurve,
    });
  }, [ammoniaAdditionalInput, ammoniaCurve, ammoniaTemplate, input, isAmmoniaAdditionalAnalyteApplicable, template]);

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
        additionalAnalytes: templateId === "no3-to-oxime" ? current.additionalAnalytes : undefined,
        experimentalConditions: defaultElectrolyteForReaction(electrolyteTemplates, templateId)
          ? { electrolyte: defaultElectrolyteForReaction(electrolyteTemplates, templateId) }
          : {},
        signalValues:
          nextTemplate.signalType === currentTemplate.signalType ? current.signalValues : [null],
        signalValue:
          nextTemplate.signalType === currentTemplate.signalType ? getInputSignalValues(current)[0] ?? null : null,
      };
    });
  }, [curves, electrolyteTemplates]);

  const clearInput = useCallback(() => {
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      catalystName: current.catalystName,
      durationSeconds: current.durationSeconds,
      experimentalConditions: defaultElectrolyteForReaction(electrolyteTemplates, current.reactionTemplateId)
        ? { electrolyte: defaultElectrolyteForReaction(electrolyteTemplates, current.reactionTemplateId) }
        : {},
    }));
  }, [electrolyteTemplates]);

  const resetInput = useCallback(() => {
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      experimentalConditions: defaultElectrolyteForReaction(electrolyteTemplates, current.reactionTemplateId)
        ? { electrolyte: defaultElectrolyteForReaction(electrolyteTemplates, current.reactionTemplateId) }
        : {},
    }));
  }, [electrolyteTemplates]);

  const prepareDerivedRecord = useCallback((record: ExperimentRecord) => {
    setInput(buildDerivedExperimentInput(record));
  }, []);

  const prepareContinuation = useCallback((record: ExperimentRecord, testMode: ExperimentTestMode) => {
    setInput(buildContinuationExperimentInput(record, testMode));
  }, []);

  const performSaveRecord = useCallback(async (): Promise<SaveResult> => {
    const validationError = validateCompleteInput(input);
    const catalystName = input.catalystName.trim();
    if (validationError) return { ok: false, message: validationError };
    if (input.potentialV === null) return { ok: false, message: "请输入测试电压" };
    if (input.durationSeconds === null) return { ok: false, message: "请输入测试时间" };
    if (input.chargeC === null) return { ok: false, message: "请输入总电荷量" };
    if (!hasAnyDetectedProductSignal(input, template)) return { ok: false, message: "请至少输入一种产物检测信号" };
    const hasPrimarySignal = getInputSignalValues(input).length > 0;
    const nitriteHasSignal = getNitriteSignalValues(input).length > 0;
    const ammoniaHasSignal = getAdditionalAnalyteSignalValues(ammoniaAdditionalInput).length > 0;
    if (hasPrimarySignal && (!replicateCalculation || !result)) return { ok: false, message: calculationError || "请检查主产物检测输入" };
    if (nitriteHasSignal && input.nitriteByproduct?.enabled && !nitriteByproductCalculation?.resultSummary) {
      return { ok: false, message: nitriteByproductCalculation?.errorMessage || "请检查 NO₂⁻检测输入" };
    }
    if (ammoniaHasSignal && ammoniaAdditionalInput?.enabled && !ammoniaAdditionalCalculation?.resultSummary) {
      return { ok: false, message: ammoniaAdditionalCalculation?.errorMessage || "请检查 NH₃ 检测输入" };
    }

    const nitriteAnomalies = nitriteByproductCalculation?.anomalies ?? [];
    const ammoniaAnomalies = ammoniaAdditionalCalculation?.anomalies ?? [];
    const allAnomalyFlags = uniqueFlags([...(result?.anomalyFlags ?? []), ...nitriteAnomalies, ...ammoniaAnomalies]);
    const nitriteEnabled = Boolean(isNitriteByproductApplicable && input.nitriteByproduct?.enabled);
    const ammoniaEnabled = Boolean(isAmmoniaAdditionalAnalyteApplicable && ammoniaAdditionalInput?.enabled);
    const now = new Date().toISOString();
    const nitriteParameterSnapshot = nitriteEnabled
      ? nitriteSnapshotFromCurve({
          enabled: true,
          dilutionFactor: nitriteByproductCalculation?.dilutionFactor ?? template.nitriteByproductDilutionFactor ?? 1,
          curve: nitriteCurve,
        })
      : undefined;
    const sourceRecord = input.sourceExperimentId
      ? records.find((item) => item.id === input.sourceExperimentId)
      : undefined;
    const sourceSnapshot = sourceRecord ? buildSourceSnapshot(sourceRecord, now) : undefined;
    const inputSnapshot: ExperimentInput = {
      ...input,
      testMode: input.testMode ?? "constant_time",
      standardCurveId: curve.id,
      catalystName,
      signalValues: replicateCalculation?.signalValues ?? [],
      signalValue: replicateCalculation?.signalValues[0] ?? null,
      additionalAnalytes: ammoniaEnabled && ammoniaAdditionalCalculation
        ? [{
            ...ammoniaAdditionalInput!,
            signalValues: ammoniaAdditionalCalculation.signalValues,
            signalValue: ammoniaAdditionalCalculation.signalValues[0] ?? null,
          }]
        : undefined,
      experimentalConditions: template.product === "oxime"
        ? { electrolyte: normalizeElectrolyte(input.experimentalConditions?.electrolyte) }
        : {},
    };
    const parameterSnapshot = buildParameterSnapshot({
      template,
      standardCurve: curve,
      calculatedAt: now,
      nitriteCurve,
      nitriteByproductSnapshot: nitriteParameterSnapshot,
      additionalAnalyteSnapshots: ammoniaEnabled && ammoniaAdditionalCalculation
        ? [additionalAnalyteSnapshot(ammoniaAdditionalCalculation)]
        : undefined,
    });
    const calculationSnapshot = buildCalculationSnapshot({
      inputSnapshot,
      parameterSnapshot,
      resultSnapshot: result ?? null,
      resultSummary: replicateCalculation?.resultSummary,
      nitriteByproduct: nitriteEnabled ? nitriteByproductCalculation ?? undefined : undefined,
      additionalAnalytes: ammoniaEnabled && ammoniaAdditionalCalculation ? [ammoniaAdditionalCalculation] : undefined,
      sourceSnapshot,
      calculatedAt: now,
    });
    const unsavedRecord: ExperimentRecord = {
      id: createId("exp"),
      testMode: input.testMode ?? "constant_time",
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      experimentalConditions: inputSnapshot.experimentalConditions,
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
      inputSnapshot,
      parameterSnapshot,
      resultSnapshot: result ?? null,
      calculationSnapshot,
      nitriteByproduct: nitriteEnabled ? nitriteByproductCalculation ?? undefined : undefined,
      additionalAnalytes: ammoniaEnabled && ammoniaAdditionalCalculation ? [ammoniaAdditionalCalculation] : undefined,
      revisionCount: 0,
      sourceExperimentId: input.sourceExperimentId,
      derivedFromRecordId: input.sourceExperimentId,
      sourceSnapshot,
    };

    const record = await persistNewExperimentRecord({
      record: unsavedRecord,
      revisionId: createId("rev"),
      appVersion: APP_VERSION,
      buildId: BUILD_ID,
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
  }, [ammoniaAdditionalCalculation, ammoniaAdditionalInput, calculationError, curve, input, isAmmoniaAdditionalAnalyteApplicable, isNitriteByproductApplicable, nitriteByproductCalculation, nitriteCurve, records, refreshRecords, replicateCalculation, result, template]);

  const saveRecord = useCallback(async (): Promise<SaveResult> => {
    if (saveInFlightRef.current) return { ok: false, message: "正在保存，请稍候" };
    saveInFlightRef.current = true;
    try {
      return await performSaveRecord();
    } finally {
      saveInFlightRef.current = false;
    }
  }, [performSaveRecord]);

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
        experimentId: current.experimentId ?? targetSnapshot.experimentId,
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
      templatePatch: TemplateDefaultsPatch;
    }) => {
      const targetTemplate = templates.find((item) => item.id === params.templateId);
      if (!targetTemplate) return { ok: false, message: "模板不存在" };

      const nextTemplate = buildUpdatedTemplateDefaults(targetTemplate, params.templatePatch, new Date().toISOString());
      if (nextTemplate.dilutionFactor <= 0) return { ok: false, message: "稀释倍数必须大于0" };
      if (nextTemplate.electrolyteVolumeMl <= 0) return { ok: false, message: "电解液体积必须大于0" };
      if (nextTemplate.electrodeAreaCm2 <= 0) return { ok: false, message: "电极面积必须大于0" };
      if ((nextTemplate.replicateRsdWarningPercent ?? 5) <= 0) return { ok: false, message: "RSD 阈值必须大于0" };
      if ((nextTemplate.nitriteByproductDilutionFactor ?? 1) <= 0) return { ok: false, message: "NO₂⁻稀释倍数必须大于0" };
      setInput((current) => freezeExistingDraftDefaults(current, targetTemplate));
      await db.reactionTemplates.put(nextTemplate);
      setTemplates(await getTemplates());
      return { ok: true, message: "模板默认参数已更新，仅影响以后新建实验" };
    },
    [templates],
  );

  const restoreTemplateDefaults = useCallback(async (templateId: string) => {
    const targetTemplate = templates.find((item) => item.id === templateId);
    const defaults = defaultTemplates.find((item) => item.id === templateId);
    if (!targetTemplate || !defaults) return { ok: false, message: "模板不存在" };
    const restored = buildRestoredTemplateDefaults(targetTemplate, defaults, new Date().toISOString());
    setInput((current) => freezeExistingDraftDefaults(current, targetTemplate));
    await db.reactionTemplates.put(restored);
    setTemplates(await getTemplates());
    return { ok: true, message: `${targetTemplate.shortName} 默认参数已恢复` };
  }, [templates]);

  const resetUiPreferences = useCallback(() => {
    UI_PREFERENCE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    setTheme("system");
    setCurveR2WarningThresholdState(DEFAULT_CURVE_R2_WARNING_THRESHOLD);
    return { ok: true, message: "界面偏好已重置，实验与标曲数据未更改" };
  }, []);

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
        return { ok: false, message: "无效标曲不能设为当前" };
      }
      if (setAsDefault && normalized.type === "oxime" && !oximeNmrPeakForCurve(normalized)) {
        return { ok: false, message: "旧版肟标曲未记录 NMR 峰位，不能设为当前标曲" };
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
      return { ok: true, message: setAsDefault ? "标曲已保存并设为当前" : "标曲已保存" };
    },
    [],
  );

  const setDefaultStandardCurve = useCallback(async (curveId: string) => {
    const source = await db.standardCurves.get(curveId);
    if (!source) return { ok: false, message: "标曲不存在" };
    const target = normalizeStandardCurve(source);
    if (target.qualityStatus === "invalid") return { ok: false, message: "无效标曲不能设为当前" };
    if (target.type === "oxime" && !oximeNmrPeakForCurve(target)) {
      return { ok: false, message: "旧版肟标曲未记录 NMR 峰位，不能设为当前标曲" };
    }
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
    if (target.isDefault) return { ok: false, message: "当前标曲不能停用，请先设置其他当前标曲" };
    await db.standardCurves.update(curveId, archivedCurvePatch(new Date().toISOString()));
    setCurves(await getCurves());
    return { ok: true, message: "标曲已转为以往" };
  }, []);

  const activateStandardCurve = useCallback(async (curveId: string) => {
    const target = await db.standardCurves.get(curveId);
    if (!target) return { ok: false, message: "标曲不存在" };
    await db.standardCurves.update(curveId, reactivatedCurvePatch(new Date().toISOString()));
    setCurves(await getCurves());
    return { ok: true, message: "该标曲已恢复为以往标曲。" };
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
    async (payload: BackupPayload) => {
      const incoming = payload.data;
      const report = await replaceDatabaseFromBackup(payload);
      if (incoming.settings.theme && typeof window !== "undefined") {
        window.localStorage.setItem("electro-theme", incoming.settings.theme);
        setTheme(incoming.settings.theme);
      }
      if (typeof incoming.settings.curveR2WarningThreshold === "number" && Number.isFinite(incoming.settings.curveR2WarningThreshold)) {
        window.localStorage.setItem("curve-r2-warning-threshold", String(incoming.settings.curveR2WarningThreshold));
        setCurveR2WarningThresholdState(incoming.settings.curveR2WarningThreshold);
      }
      const restoredElectrolytes = normalizeReactionElectrolyteTemplates(
        incoming.settings.reactionElectrolyteTemplates,
        incoming.settings.oximeElectrolyteTemplates,
      );
      window.localStorage.setItem(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, JSON.stringify(restoredElectrolytes));
      setElectrolyteTemplates(restoredElectrolytes);
      setTemplates(await getTemplates());
      setCurves(await getCurves());
      await refreshRecords();
      return report;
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
        reactionElectrolyteTemplates: electrolyteTemplates,
      },
    });
  }, [curveR2WarningThreshold, electrolyteTemplates, theme]);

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
    ammoniaCurve,
    ammoniaAdditionalCalculation,
    isAmmoniaAdditionalAnalyteApplicable,
    ammoniaTemplate,
    curves,
    result,
    replicateCalculation,
    calculationError,
    records,
    revisions,
    suggestions,
    theme,
    curveR2WarningThreshold,
    electrolyteTemplates,
    setCurveR2WarningThreshold,
    updateElectrolyteTemplates,
    restoreDefaultElectrolyteTemplates,
    setTheme,
    updateInput,
    switchTemplate,
    clearInput,
    resetInput,
    saveRecord,
    restoreRevision,
    softDelete,
    restoreRecord,
    setExperimentParallelGroup,
    clearRecordParallelGroup,
    updateTemplateSettings,
    restoreTemplateDefaults,
    resetUiPreferences,
    saveStandardCurve,
    setDefaultStandardCurve,
    deactivateStandardCurve,
    activateStandardCurve,
    deleteStandardCurve,
    prepareDerivedRecord,
    prepareContinuation,
    importBackup,
    createBackup,
  };
}
