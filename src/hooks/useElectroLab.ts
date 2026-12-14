"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  calculateAmmoniaAdditionalAnalyte,
  getAdditionalAnalyteInput,
} from "@/src/calculations/additionalAnalytes";
import { calculateNitriteByproduct } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates, getInputSignalValues, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import {
  createContinuationExperimentDraft,
  createDerivedExperimentDraft,
  restoreExperimentRevision,
  saveExperiment,
  saveExperimentTestNote,
  type ApplicationCommandResult,
} from "@/src/application/experiments/experimentCommands";
import {
  activateStandardCurveCommand,
  deactivateStandardCurveCommand,
  deleteStandardCurveCommand,
  saveStandardCurveCommand,
  setDefaultStandardCurveCommand,
} from "@/src/application/standardCurves/standardCurveCommands";
import { ensureSeedData, getActiveRecords, getCatalystSuggestions, getCurves, getTemplates } from "@/src/database/db";
import {
  deleteExperimentDraft,
  deleteLocalExperimentDatabase,
  getExperimentDraft,
  getExperimentRecord,
  getExperimentRecordsByIds,
  listAllExperimentRevisions,
  persistExperimentDraft,
  persistExperimentRecord,
  persistExperimentRecords,
  setExperimentDeletedAt,
} from "@/src/database/repositories/experimentRepository";
import { persistReactionTemplate } from "@/src/database/repositories/reactionTemplateRepository";
import { replaceReactionElectrolyteTemplates, restoreReactionElectrolyteDefaults } from "@/src/application/electrolyteTemplates/electrolyteTemplateCommands";
import {
  OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY,
  REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY,
  AMMONIA_ELECTROLYTE_DEFAULTS_SEEDED_KEY,
  electrolyteConditionsForReaction,
  defaultReactionElectrolyteTemplates,
  normalizeReactionElectrolyteTemplates,
  seedAmmoniaElectrolyteDefaults,
  type ElectrolyteTemplateOwnerId,
  type OximeElectrolyteTemplate,
  type ReactionElectrolyteTemplateMap,
} from "@/src/features/experiments/electrolytes";
import { buildExperimentParallelGroup, clearExperimentParallelGroup } from "@/src/features/experiments/parallelGroups";
import {
  buildStandardCurveSnapshot,
  curveForTemplateType,
  normalizeStandardCurve,
  oximeNmrPeakForCurve,
  resolveCalculationCurve,
} from "@/src/features/standardCurves/curves";
import { defaultTemplates, findTemplate } from "@/src/features/templates/templates";
import {
  buildRestoredTemplateDefaults,
  buildUpdatedTemplateDefaults,
  freezeExistingDraftDefaults,
  SHOW_TEST_NOTE_KEY,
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
import {
  createBackupPayload,
  type BackupSettings,
  type BackupPayload,
} from "@/src/features/backup/backup";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { normalizeExperimentRecord } from "@/src/compatibility/experimentRecord";
import { DraftPersistence } from "@/src/application/draftPersistence";
import { inputFromDraft, inputAfterRestore } from "@/src/application/draftInput";
import { recentTestNotes } from "@/src/features/experiments/pulse";
import { patchEditableInput, pendingPulseFields, carryPulseEditor, continuationNoteConfig } from "@/src/application/pulseDraft";
import type { PulseConfig } from "@/src/types/domain";
import { RestoreCoordinator } from "@/src/features/backup/orchestration";
import { lockPreferenceWrites, readPreference, readJsonPreference, writePreference, writeJsonPreference, removePreference, reportPersistenceFailure } from "@/src/platform/preferences";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { snapshotBackupSettings, restoreSettingsSnapshot, restoreBackupSettings } from "@/src/features/backup/settingsRestore";
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import { BUILD_ID } from "@/src/config/buildInfo";

const DRAFT_ID = "active";
const DEFAULT_CURVE_R2_WARNING_THRESHOLD = 0.99;

export type SaveResult = ApplicationCommandResult;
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


function getNitriteSignalValues(input: ExperimentInput): number[] {
  const nitrite = input.nitriteByproduct;
  if (!nitrite?.enabled) return [];
  const values = validSignalValues(nitrite.signalValues);
  if (values.length) return values;
  return nitrite.signalValue === null || nitrite.signalValue === undefined ? [] : [nitrite.signalValue];
}

export function useElectroLab() {
  const saveInFlightRef = useRef(false);
  const restoreRef = useRef(new RestoreCoordinator());
  const [draftQueue] = useState(() => new DraftPersistence<ExperimentDraft>(persistExperimentDraft, (error) => reportPersistenceFailure("草稿保存失败，当前输入仍保留，请继续编辑重试", error)));
  const [isRestoreInProgress, setIsRestoreInProgress] = useState(false);
  const [autosaveBlocked, setAutosaveBlocked] = useState(false);
  const inputRef = useRef<ExperimentInput>(defaultInput);
  const synchronizedInputRef = useRef<ExperimentInput | null>(null);
  const inputCommitRef = useRef<{ input: ExperimentInput; resolve: () => void } | null>(null);
  const [restoreEpoch, setRestoreEpoch] = useState(0);
  useEffect(() => { draftQueue.resume(); return () => { void draftQueue.pause(); }; }, [draftQueue]);
  const [ready, setReady] = useState(false);
  const [templates, setTemplates] = useState<ReactionTemplate[]>([]);
  const [curves, setCurves] = useState<StandardCurve[]>([]);
  const [records, setRecords] = useState<ExperimentRecord[]>([]);
  const [revisions, setRevisions] = useState<ExperimentRevision[]>([]);
  const recentNotes = useMemo(() => recentTestNotes(revisions), [revisions]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState<ExperimentInput>(defaultInput);
  const [showTestNote, setShowTestNoteState] = useState(() => readPreference(SHOW_TEST_NOTE_KEY) === "1");
  const setShowTestNote = useCallback((visible: boolean) => {
    if (restoreRef.current.busy) return;
    setShowTestNoteState(visible);
    writePreference(SHOW_TEST_NOTE_KEY, visible ? "1" : "0");
  }, []);
  useLayoutEffect(() => {
    inputRef.current = input;
    if (inputCommitRef.current?.input === input) {
      inputCommitRef.current.resolve();
      inputCommitRef.current = null;
    }
  });
  useEffect(() => () => { inputCommitRef.current?.resolve(); }, []);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [bootNonce, setBootNonce] = useState(0);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "system";
    const saved = readPreference("electro-theme") as ThemeMode | null;
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
  });
  const [curveR2WarningThreshold, setCurveR2WarningThresholdState] = useState(() => {
    if (typeof window === "undefined") return DEFAULT_CURVE_R2_WARNING_THRESHOLD;
    const saved = Number(readPreference("curve-r2-warning-threshold"));
    return Number.isFinite(saved) && saved > 0 && saved <= 1 ? saved : DEFAULT_CURVE_R2_WARNING_THRESHOLD;
  });
  const [electrolyteTemplates, setElectrolyteTemplates] = useState<ReactionElectrolyteTemplateMap>(() => {
    if (typeof window === "undefined") return defaultReactionElectrolyteTemplates();
    try {
      const stored = readJsonPreference(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, null);
      const legacy = readJsonPreference(OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY, null);
      const normalized = normalizeReactionElectrolyteTemplates(stored, legacy);
      return readPreference(AMMONIA_ELECTROLYTE_DEFAULTS_SEEDED_KEY) === "1"
        ? normalized : seedAmmoniaElectrolyteDefaults(normalized);
    } catch {
      return defaultReactionElectrolyteTemplates();
    }
  });
  const backupSettingsRef = useRef<BackupSettings>({ theme, curveR2WarningThreshold, reactionElectrolyteTemplates: electrolyteTemplates });
  useEffect(() => {
    // Seed once per installation; later deletes and restored empty lists must remain empty.
    try {
      if (readPreference(AMMONIA_ELECTROLYTE_DEFAULTS_SEEDED_KEY) === "1") return;
      if (restoreRef.current.busy) return;
      if (writeJsonPreference(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, electrolyteTemplates)) writePreference(AMMONIA_ELECTROLYTE_DEFAULTS_SEEDED_KEY, "1");
    } catch (error) {
      console.warn("氨电解液默认母版未能持久化，将在下次启动重试", error);
    }
  }, [electrolyteTemplates]);
  useLayoutEffect(() => {
    backupSettingsRef.current = { theme, curveR2WarningThreshold, reactionElectrolyteTemplates: electrolyteTemplates };
  }, [theme, curveR2WarningThreshold, electrolyteTemplates]);

  const refreshRecords = useCallback(async () => {
    setRecords(await getActiveRecords(true));
    setSuggestions(await getCatalystSuggestions());
    setRevisions(await listAllExperimentRevisions());
  }, []);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      try {
        await ensureSeedData();
        const [loadedTemplates, loadedCurves] = await Promise.all([getTemplates(), getCurves()]);
        const draft = await getExperimentDraft(DRAFT_ID);
        if (!mounted) return;
        setTemplates(loadedTemplates);
        setCurves(loadedCurves);
        if (draft) {
          setInput(inputFromDraft(draft));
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
    if (!ready || startupError || isRestoreInProgress || autosaveBlocked || restoreRef.current.busy || saveInFlightRef.current) return;
    if (input === synchronizedInputRef.current) return;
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
      testNote: input.testNote,
      pulseConfig: input.pulseConfig,
      updatedAt: new Date().toISOString(),
    };
    draftQueue.resume();
    draftQueue.enqueue(draft);
  }, [input, ready, startupError, isRestoreInProgress, autosaveBlocked, draftQueue, restoreEpoch]);

  useEffect(() => {
    writePreference("electro-theme", theme);
    const root = document.documentElement;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
  }, [theme]);

  const setCurveR2WarningThreshold = useCallback((value: number) => {
    if (restoreRef.current.busy) return;
    const normalized = Number.isFinite(value) && value > 0 && value <= 1 ? value : DEFAULT_CURVE_R2_WARNING_THRESHOLD;
    setCurveR2WarningThresholdState(normalized);
    writePreference("curve-r2-warning-threshold", String(normalized));
  }, []);

  const updateElectrolyteTemplates = useCallback((ownerId: ElectrolyteTemplateOwnerId, value: OximeElectrolyteTemplate[]) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    try {
      const next = replaceReactionElectrolyteTemplates(electrolyteTemplates, ownerId, value);
      const persisted = writeJsonPreference(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, next);
      setElectrolyteTemplates(next);
      if (!persisted) return { ok: false, message: "设置未能保存，当前页面修改仍保留" };
      return { ok: true, message: "电解液母版已更新，仅影响以后选择的实验条件" };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : "电解液母版保存失败" };
    }
  }, [electrolyteTemplates]);

  const restoreDefaultElectrolyteTemplates = useCallback((ownerId: ElectrolyteTemplateOwnerId) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    try {
      const next = restoreReactionElectrolyteDefaults(electrolyteTemplates, ownerId);
      const persisted = writeJsonPreference(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, next);
      setElectrolyteTemplates(next);
      if (!persisted) return { ok: false, message: "设置未能保存，当前页面修改仍保留" };
      return { ok: true, message: "当前反应默认母版已恢复，自定义母版已保留" };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : "电解液母版恢复失败" };
    }
  }, [electrolyteTemplates]);

  const retryStartup = useCallback(() => {
    setReady(false);
    setStartupError(null);
    setBootNonce((current) => current + 1);
  }, []);

  const clearLocalDataAndReload = useCallback(async () => {
    await deleteLocalExperimentDatabase();
    removePreference("electro-record-filters");
    removePreference("electro-insight-catalyst");
    removePreference("electro-insight-reaction");
    removePreference("electro-insight-range");
    window.location.reload();
  }, []);

  const derivedSource = useMemo(() => input.sourceExperimentId ? records.find(item => item.id === input.sourceExperimentId) : undefined, [input.sourceExperimentId, records]);
  const baseTemplate = useMemo(
    () => derivedSource?.parameterSnapshot.template.id === input.reactionTemplateId
      ? derivedSource.parameterSnapshot.template
      : templates.find((item) => item.id === input.reactionTemplateId) ?? findTemplate(input.reactionTemplateId),
    [input.reactionTemplateId, templates, derivedSource],
  );

  const template = useMemo(
    () => (input.parameterOverrides ? { ...baseTemplate, ...input.parameterOverrides } : baseTemplate),
    [baseTemplate, input.parameterOverrides],
  );

  const curve = useMemo(
    () => {
      const type = curveForTemplateType(template.product);
      if (input.sourceExperimentId && (!derivedSource || derivedSource.parameterSnapshot.template.id !== input.reactionTemplateId || !input.standardCurveId)) return null;
      const saved = derivedSource?.parameterSnapshot;
      const savedId = saved?.standardCurveSnapshot?.standardCurveId ?? saved?.standardCurveId ?? saved?.standardCurve.id;
      const expectedPeak = saved && input.standardCurveId === savedId
        ? saved.standardCurveSnapshot?.oximeNmrPeak ?? oximeNmrPeakForCurve(saved.standardCurve) ?? undefined
        : undefined;
      return resolveCalculationCurve(curves, type, input.standardCurveId, expectedPeak);
    },
    [curves, input.standardCurveId, input.sourceExperimentId, input.reactionTemplateId, template.product, derivedSource],
  );

  const replicateCalculation = useMemo(() => {
    try {
      if (!curve || pendingPulseFields(input)) return null;
      return calculateExperimentReplicates({ input, template, standardCurve: curve });
    } catch {
      return null;
    }
  }, [curve, input, template]);

  const result = useMemo<CalculationResult | null>(() => replicateCalculation?.result ?? null, [replicateCalculation]);

  const isNitriteByproductApplicable = template.id === "no3-to-nh3";
  const nitriteCurve = useMemo(() => {
    const selectedId = input.nitriteByproduct?.standardCurveId;
    if (input.sourceExperimentId && input.nitriteByproduct?.enabled && !selectedId) return null;
    return resolveCalculationCurve(curves, "nitrite", selectedId);
  }, [curves, input.nitriteByproduct?.standardCurveId, input.nitriteByproduct?.enabled, input.sourceExperimentId]);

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

  const isAmmoniaAdditionalAnalyteApplicable = template.product === "oxime";
  const ammoniaTemplate = useMemo(
    () => { const id = template.substrate === "NO2-" ? "no2-to-nh3" : "no3-to-nh3"; return templates.find((item) => item.id === id) ?? findTemplate(id); },
    [template.substrate, templates],
  );
  const ammoniaAdditionalInput = getAdditionalAnalyteInput(input, "ammonia");
  const ammoniaCurve = useMemo(() => {
    const selectedId = ammoniaAdditionalInput?.standardCurveId;
    if (input.sourceExperimentId && ammoniaAdditionalInput?.enabled && !selectedId) return null;
    return resolveCalculationCurve(curves, "ammonia", selectedId);
  }, [ammoniaAdditionalInput?.standardCurveId, ammoniaAdditionalInput?.enabled, input.sourceExperimentId, curves]);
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
      if (pendingPulseFields(input)) return "请补全脉冲还原电位";
      if (input.sourceExperimentId && !derivedSource) return "原实验的保存时模板不可用，请重新选择参数创建实验";
      if (!curve && (input.standardCurveId || input.sourceExperimentId)) return "原实验所选标曲不可用或类型/峰位不匹配，请在本次高级参数中重新选择标曲";
      if (!curve) return "NO_ACTIVE_CALIBRATION：请先设置或启用当前标曲";
      calculateExperimentReplicates({ input, template, standardCurve: curve });
      return "";
    } catch (error) {
      return error instanceof Error ? error.message : "计算失败";
    }
  }, [curve, input, template, derivedSource]);

  const updateInput = useCallback((patch: Partial<ExperimentInput>) => {
    if (restoreRef.current.busy) return;
    setInput((current) => {
      const next = patchEditableInput(current, patch);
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
    if (restoreRef.current.busy) return;
    setInput((current) => {
      const nextTemplate = findTemplate(templateId);
      const currentTemplate = findTemplate(current.reactionTemplateId);
      const nextCurveType = curveForTemplateType(nextTemplate.product);
      const selectedCurve = current.standardCurveId
        ? curves.map(normalizeStandardCurve).find((item) => item.id === current.standardCurveId)
        : null;
      const keepSelectedCurve = selectedCurve?.type === nextCurveType && selectedCurve.isActive;
      return carryPulseEditor(current, {
        ...current,
        reactionTemplateId: templateId,
        standardCurveId: keepSelectedCurve ? current.standardCurveId : undefined,
        parameterOverrides: undefined,
        nitriteByproduct: templateId === "no3-to-nh3" ? current.nitriteByproduct : undefined,
        additionalAnalytes: templates.find((item) => item.id === templateId)?.product === "oxime" ? current.additionalAnalytes : undefined,
        experimentalConditions: electrolyteConditionsForReaction(electrolyteTemplates, templateId),
        signalValues:
          nextTemplate.signalType === currentTemplate.signalType ? current.signalValues : [null],
        signalValue:
          nextTemplate.signalType === currentTemplate.signalType ? getInputSignalValues(current)[0] ?? null : null,
      });
    });
  }, [curves, electrolyteTemplates, templates]);

  const clearInput = useCallback(() => {
    if (restoreRef.current.busy) return;
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      catalystName: current.catalystName,
      durationSeconds: current.durationSeconds,
      experimentalConditions: electrolyteConditionsForReaction(electrolyteTemplates, current.reactionTemplateId),
    }));
  }, [electrolyteTemplates]);

  const resetInput = useCallback(() => {
    if (restoreRef.current.busy) return;
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      experimentalConditions: electrolyteConditionsForReaction(electrolyteTemplates, current.reactionTemplateId),
    }));
  }, [electrolyteTemplates]);

  const prepareDerivedRecord = useCallback((record: ExperimentRecord) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    try {
      setInput(createDerivedExperimentDraft(record));
      return { ok: true, message: "已载入为新实验草稿；保存后不会修改原记录" };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : "无法恢复原实验参数，请重新选择" };
    }
  }, []);

  const prepareContinuation = useCallback((record: ExperimentRecord, testMode: ExperimentTestMode) => {
    if (restoreRef.current.busy) return;
    setInput(createContinuationExperimentDraft(record, testMode));
  }, []);

  const performSaveRecord = useCallback(async (): Promise<SaveResult> => {
    if (!curve) return { ok: false, message: calculationError || "NO_ACTIVE_CALIBRATION：请先设置或启用当前标曲" };
    const saved = await saveExperiment({
      input,
      template,
      curve,
      nitriteCurve,
      records,
      replicateCalculation,
      result,
      calculationError,
      nitriteByproductCalculation,
      ammoniaAdditionalInput,
      ammoniaAdditionalCalculation,
      isNitriteByproductApplicable,
      isAmmoniaAdditionalAnalyteApplicable,
      appVersion: APP_VERSION,
      buildId: BUILD_ID,
      draftId: DRAFT_ID,
    });
    if (!saved.ok) return saved;
    await deleteExperimentDraft(DRAFT_ID);
    // Keep the successful input until the owner explicitly chooses a continuation/reset.
    await refreshRecords();
    return saved;
  }, [ammoniaAdditionalCalculation, ammoniaAdditionalInput, calculationError, curve, input, isAmmoniaAdditionalAnalyteApplicable, isNitriteByproductApplicable, nitriteByproductCalculation, nitriteCurve, records, refreshRecords, replicateCalculation, result, template]);

  const saveRecord = useCallback(async (): Promise<SaveResult> => {
    if (restoreRef.current.busy || autosaveBlocked) return { ok: false, message: "恢复期间或部分回退后暂不能保存，请先完成恢复" };
    if (saveInFlightRef.current) return { ok: false, message: "正在保存，请稍候" };
    saveInFlightRef.current = true;
    try {
      await draftQueue.pause();
      return await performSaveRecord();
    } catch (error) {
      reportPersistenceFailure("实验记录保存失败，当前输入已保留，请重试", error);
      return { ok: false, message: "实验记录保存失败，当前输入已保留，请重试" };
    } finally {
      saveInFlightRef.current = false;
      draftQueue.resume();
      setRestoreEpoch((value) => value + 1);
    }
  }, [performSaveRecord, autosaveBlocked, draftQueue]);

  const saveTestNote = useCallback(async (recordId: string, value: string, expectedNote: string | undefined, pulseEdit?: { pulseConfig?: PulseConfig; expectedPulseConfig?: PulseConfig }): Promise<SaveResult> => {
    if (restoreRef.current.busy || autosaveBlocked) return { ok: false, message: "恢复期间暂不能保存备注" };
    const result = await saveExperimentTestNote({ recordId, value, expectedNote, ...pulseEdit, appVersion: APP_VERSION, buildId: BUILD_ID });
    if (result.ok) await refreshRecords();
    return result;
  }, [autosaveBlocked, refreshRecords]);

  const restoreRevision = useCallback(
    async (experimentId: string, revisionId: string, changeReason: string): Promise<SaveResult> => {
      const restored = await restoreExperimentRevision({ experimentId, revisionId, changeReason, appVersion: APP_VERSION, buildId: BUILD_ID });
      if (!restored.ok) return restored;
      await refreshRecords();
      return restored;
    },
    [refreshRecords],
  );

  const softDelete = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      await setExperimentDeletedAt(id, now, now);
      await refreshRecords();
    },
    [refreshRecords],
  );

  const restoreRecord = useCallback(
    async (id: string) => {
      await setExperimentDeletedAt(id, null, new Date().toISOString());
      await refreshRecords();
    },
    [refreshRecords],
  );

  const setExperimentParallelGroup = useCallback(
    async (recordIds: string[], label?: string) => {
      const selected = (await getExperimentRecordsByIds(recordIds)).filter(
        (record): record is ExperimentRecord => Boolean(record),
      );
      if (selected.length < 2) return { ok: false, message: "至少选择 2 条独立实验记录" };
      const grouped = buildExperimentParallelGroup({
        records: selected,
        label,
        now: new Date().toISOString(),
      });
      await persistExperimentRecords(grouped);
      await refreshRecords();
      return { ok: true, message: `已创建实验平行组 n=${grouped.length}` };
    },
    [refreshRecords],
  );

  const clearRecordParallelGroup = useCallback(
    async (recordId: string) => {
      const record = await getExperimentRecord(recordId);
      if (!record) return { ok: false, message: "记录不存在" };
      await persistExperimentRecord(clearExperimentParallelGroup(record, new Date().toISOString()));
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
      if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
      const targetTemplate = templates.find((item) => item.id === params.templateId);
      if (!targetTemplate) return { ok: false, message: "模板不存在" };

      const nextTemplate = buildUpdatedTemplateDefaults(targetTemplate, params.templatePatch, new Date().toISOString());
      const deviation = nextTemplate.parallelFeAllowedDeviation;
      if (deviation !== undefined && (!Number.isFinite(deviation) || deviation < 0 || deviation > 100)) return { ok: false, message: "平行 FE 允许偏差必须在 0–100 个百分点之间" };
      if (nextTemplate.dilutionFactor <= 0) return { ok: false, message: "稀释倍数必须大于0" };
      if (nextTemplate.electrolyteVolumeMl <= 0) return { ok: false, message: "电解液体积必须大于0" };
      if (nextTemplate.electrodeAreaCm2 <= 0) return { ok: false, message: "电极面积必须大于0" };
      if ((nextTemplate.replicateRsdWarningPercent ?? 5) <= 0) return { ok: false, message: "RSD 阈值必须大于0" };
      if ((nextTemplate.nitriteByproductDilutionFactor ?? 1) <= 0) return { ok: false, message: "NO₂⁻稀释倍数必须大于0" };
      setInput((current) => carryPulseEditor(current, freezeExistingDraftDefaults(current, targetTemplate)));
      await persistReactionTemplate(nextTemplate);
      setTemplates(await getTemplates());
      return { ok: true, message: "模板参数已更新，平行 FE 偏差按当前阈值评估" };
    },
    [templates],
  );

  const restoreTemplateDefaults = useCallback(async (templateId: string) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    const targetTemplate = templates.find((item) => item.id === templateId);
    const defaults = defaultTemplates.find((item) => item.id === templateId);
    if (!targetTemplate || !defaults) return { ok: false, message: "模板不存在" };
    const restored = buildRestoredTemplateDefaults(targetTemplate, defaults, new Date().toISOString());
    setInput((current) => carryPulseEditor(current, freezeExistingDraftDefaults(current, targetTemplate)));
    await persistReactionTemplate(restored);
    setTemplates(await getTemplates());
    return { ok: true, message: `${targetTemplate.shortName} 默认参数已恢复` };
  }, [templates]);

  const resetUiPreferences = useCallback(() => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    const persisted = UI_PREFERENCE_KEYS.map((key) => removePreference(key)).every(Boolean);
    setTheme("system");
    setShowTestNoteState(false);
    setCurveR2WarningThresholdState(DEFAULT_CURVE_R2_WARNING_THRESHOLD);
    return { ok: persisted, message: persisted ? "界面偏好已重置，实验与标曲数据未更改" : "设置未能保存，当前页面修改仍保留" };
  }, []);

  const saveStandardCurve = useCallback(
    async (curve: StandardCurve, setAsDefault: boolean) => {
      if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
      const saved = await saveStandardCurveCommand(curve, setAsDefault);
      if (!saved.ok) return saved;
      setCurves(await getCurves());
      return saved;
    },
    [],
  );

  const setDefaultStandardCurve = useCallback(async (curveId: string) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    const saved = await setDefaultStandardCurveCommand(curveId);
    if (!saved.ok) return saved;
    setCurves(await getCurves());
    return saved;
  }, []);

  const deactivateStandardCurve = useCallback(async (curveId: string) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    const saved = await deactivateStandardCurveCommand(curveId);
    if (!saved.ok) return saved;
    setCurves(await getCurves());
    return saved;
  }, []);

  const activateStandardCurve = useCallback(async (curveId: string) => {
    if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
    const saved = await activateStandardCurveCommand(curveId);
    if (!saved.ok) return saved;
    setCurves(await getCurves());
    return saved;
  }, []);

  const deleteStandardCurve = useCallback(
    async (curveId: string) => {
      if (restoreRef.current.busy) return { ok: false, message: "正在恢复，请稍候" };
      const saved = await deleteStandardCurveCommand(curveId);
      if (!saved.ok) return saved;
      setCurves(await getCurves());
      return saved;
    },
    [],
  );

  const importBackup = useCallback(
    async (payload: BackupPayload) => {
      if (saveInFlightRef.current) throw new Error("正在保存实验，请稍候再恢复");
      return restoreRef.current.run({
        pause: async () => {
          setIsRestoreInProgress(true);
          lockPreferenceWrites(true);
          await draftQueue.pause();
        },
        snapshot: async () => {
          const database = await readDatabaseSnapshot();
          const settings = { ...backupSettingsRef.current };
          const storage = snapshotBackupSettings(window.localStorage);
          return {
            input: structuredClone(inputRef.current), settings, storage,
            payload: createBackupPayload({
              appVersion: APP_VERSION, versionCode: APP_VERSION_CODE, buildId: BUILD_ID,
              records: database.records.map(normalizeExperimentRecord),
              curves: database.curves, revisions: database.revisions,
              templates: database.templates, drafts: database.drafts, settings, includeDrafts: true,
            }),
          };
        },
        replace: () => replaceDatabaseFromBackup(payload),
        settings: () => {
          const restored = restoreBackupSettings(payload.data.settings, window.localStorage);
          if (restored.theme) setTheme(restored.theme);
          if (typeof restored.curveR2WarningThreshold === "number") setCurveR2WarningThresholdState(restored.curveR2WarningThreshold);
          setElectrolyteTemplates(restored.electrolyteTemplates);
        },
        synchronize: async () => {
          const [loadedTemplates, loadedCurves, draft] = await Promise.all([getTemplates(), getCurves(), getExperimentDraft(DRAFT_ID)]);
          await refreshRecords();
          setTemplates(loadedTemplates);
          setCurves(loadedCurves);
          const restoredInput = inputAfterRestore(payload.includeDrafts, draft, inputRef.current, defaultInput);
          synchronizedInputRef.current = restoredInput;
          await new Promise<void>((resolve) => {
            inputCommitRef.current = { input: restoredInput, resolve };
            setInput(restoredInput);
          });
        },
        rollbackDatabase: (snapshot) => replaceDatabaseFromBackup(snapshot.payload),
        rollbackSettings: (snapshot) => {
          restoreSettingsSnapshot(snapshot.storage, window.localStorage);
          setTheme(snapshot.settings.theme ?? "system");
          setCurveR2WarningThresholdState(snapshot.settings.curveR2WarningThreshold ?? DEFAULT_CURVE_R2_WARNING_THRESHOLD);
          setElectrolyteTemplates(snapshot.settings.reactionElectrolyteTemplates ?? defaultReactionElectrolyteTemplates());
        },
        rollbackUi: async (snapshot) => {
          inputRef.current = snapshot.input;
          synchronizedInputRef.current = snapshot.input;
          setInput(snapshot.input);
          setTemplates(await getTemplates());
          setCurves(await getCurves());
          await refreshRecords();
        },
        finish: (safe) => {
          // Resume from the effect for committed UI state, never the old closure.
          setAutosaveBlocked(!safe);
          lockPreferenceWrites(false);
          setIsRestoreInProgress(false);
          setRestoreEpoch((value) => value + 1);
        },
      });
    },
    [refreshRecords, draftQueue],
  );

  const createBackup = useCallback(async () => {
    if (restoreRef.current.busy) throw new Error("恢复期间暂不能导出备份");
    const snapshot = await readDatabaseSnapshot();
    // IndexedDB is a consistent transaction snapshot; local settings are sampled afterward
    // and are intentionally not represented as part of the IndexedDB atomic boundary.
    const settings = { ...backupSettingsRef.current };
    return createBackupPayload({
      appVersion: APP_VERSION,
      versionCode: APP_VERSION_CODE,
      buildId: BUILD_ID,
      // Preserve the established backup contract: legacy records are serialized through
      // the shared compatibility boundary, not as byte-for-byte raw database rows.
      records: snapshot.records.map(normalizeExperimentRecord),
      curves: snapshot.curves,
      revisions: snapshot.revisions,
      templates: snapshot.templates,
      settings,
    });
  }, []);

  const refreshCalculationSource = useCallback(async (source: "templates" | "curves" | "electrolytes") => {
    if (restoreRef.current.busy) throw new Error("恢复期间暂不能刷新计算数据源");
    if (source === "templates") setTemplates(await getTemplates());
    else if (source === "curves") setCurves(await getCurves());
    else setElectrolyteTemplates(normalizeReactionElectrolyteTemplates(
      readJsonPreference(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, null),
      readJsonPreference(OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY, null),
    ));
    // Never setInput: collection edits must not overwrite the experiment snapshot.
  }, []);

  return {
    refreshCalculationSource,
    ready,
    isRestoreInProgress,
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
    pendingPulseFields: pendingPulseFields(input),
    continuationNoteConfig: continuationNoteConfig(input),
    records,
    revisions,
    suggestions,
    theme,
    showTestNote,
    setShowTestNote,
    curveR2WarningThreshold,
    electrolyteTemplates,
    setCurveR2WarningThreshold,
    updateElectrolyteTemplates,
    restoreDefaultElectrolyteTemplates,
    setTheme: (value: ThemeMode) => { if (!restoreRef.current.busy) setTheme(value); },
    updateInput,
    switchTemplate,
    clearInput,
    resetInput,
    saveRecord,
    saveTestNote,
    recentNotes,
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
