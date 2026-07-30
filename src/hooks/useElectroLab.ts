"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { calculateExperiment } from "@/src/calculations";
import { db, ensureSeedData, getActiveRecords, getCatalystSuggestions, getCurves, getTemplates } from "@/src/database/db";
import { buildUpdatedRecord, validateCompleteInput } from "@/src/features/experiments/records";
import { findCurve, findTemplate } from "@/src/features/templates/templates";
import type {
  CalculationResult,
  ExperimentDraft,
  ExperimentInput,
  ExperimentRecord,
  ExperimentRevision,
  ReactionTemplate,
  StandardCurve,
  ThemeMode,
} from "@/src/types/domain";
import { createId } from "@/src/utils/id";

const DRAFT_ID = "active";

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
  signalValue: null,
};

export function useElectroLab() {
  const [ready, setReady] = useState(false);
  const [templates, setTemplates] = useState<ReactionTemplate[]>([]);
  const [curves, setCurves] = useState<StandardCurve[]>([]);
  const [records, setRecords] = useState<ExperimentRecord[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState<ExperimentInput>(defaultInput);
  const [theme, setTheme] = useState<ThemeMode>("system");

  const refreshRecords = useCallback(async () => {
    setRecords(await getActiveRecords(true));
    setSuggestions(await getCatalystSuggestions());
  }, []);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      await ensureSeedData();
      const [loadedTemplates, loadedCurves] = await Promise.all([getTemplates(), getCurves()]);
      const draft = await db.experimentDrafts.get(DRAFT_ID);
      if (!mounted) return;
      setTemplates(loadedTemplates);
      setCurves(loadedCurves);
      if (draft) {
        setInput({
          reactionTemplateId: draft.reactionTemplateId,
          catalystName: draft.catalystName,
          potentialV: draft.potentialV,
          durationSeconds: draft.durationSeconds,
          chargeC: draft.chargeC,
          signalValue: draft.signalValue,
        });
      }
      await refreshRecords();
      setReady(true);
    }
    boot();
    return () => {
      mounted = false;
    };
  }, [refreshRecords]);

  useEffect(() => {
    if (!ready) return;
    const draft: ExperimentDraft = {
      id: DRAFT_ID,
      reactionTemplateId: input.reactionTemplateId,
      catalystName: input.catalystName,
      potentialV: input.potentialV,
      durationSeconds: input.durationSeconds,
      chargeC: input.chargeC,
      signalValue: input.signalValue,
      updatedAt: new Date().toISOString(),
    };
    db.experimentDrafts.put(draft);
  }, [input, ready]);

  useEffect(() => {
    const saved = window.localStorage.getItem("electro-theme") as ThemeMode | null;
    if (saved === "light" || saved === "dark" || saved === "system") {
      setTheme(saved);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("electro-theme", theme);
    const root = document.documentElement;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
  }, [theme]);

  useEffect(() => {
    const canUseServiceWorker =
      window.location.protocol === "https:" || window.location.hostname === "localhost";
    if ("serviceWorker" in navigator && canUseServiceWorker) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  const template = useMemo(
    () => templates.find((item) => item.id === input.reactionTemplateId) ?? findTemplate(input.reactionTemplateId),
    [input.reactionTemplateId, templates],
  );

  const curve = useMemo(
    () => curves.find((item) => item.id === template.standardCurveId) ?? findCurve(template.standardCurveId),
    [curves, template.standardCurveId],
  );

  const result = useMemo<CalculationResult | null>(() => {
    try {
      return calculateExperiment({ input, template, standardCurve: curve });
    } catch {
      return null;
    }
  }, [curve, input, template]);

  const calculationError = useMemo(() => {
    try {
      calculateExperiment({ input, template, standardCurve: curve });
      return "";
    } catch (error) {
      return error instanceof Error ? error.message : "计算失败";
    }
  }, [curve, input, template]);

  const updateInput = useCallback((patch: Partial<ExperimentInput>) => {
    setInput((current) => ({ ...current, ...patch }));
  }, []);

  const switchTemplate = useCallback((templateId: string) => {
    setInput((current) => {
      const nextTemplate = findTemplate(templateId);
      const currentTemplate = findTemplate(current.reactionTemplateId);
      return {
        ...current,
        reactionTemplateId: templateId,
        signalValue:
          nextTemplate.signalType === currentTemplate.signalType ? current.signalValue : null,
      };
    });
  }, []);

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

  const copyLatestRecord = useCallback(() => {
    const latest = records.find((record) => !record.deletedAt);
    if (!latest) return false;
    setInput({
      reactionTemplateId: latest.reactionTemplateId,
      catalystName: latest.catalystName,
      potentialV: latest.potentialV,
      durationSeconds: latest.durationSeconds,
      chargeC: null,
      signalValue: null,
    });
    return true;
  }, [records]);

  const duplicateRecord = useCallback((record: ExperimentRecord) => {
    setInput({
      reactionTemplateId: record.reactionTemplateId,
      catalystName: record.catalystName,
      potentialV: record.potentialV,
      durationSeconds: record.durationSeconds,
      chargeC: record.chargeC,
      signalValue: record.signalValue,
    });
  }, []);

  const saveRecord = useCallback(async (): Promise<SaveResult> => {
    const validationError = validateCompleteInput(input);
    const catalystName = input.catalystName.trim();
    if (validationError) return { ok: false, message: validationError };
    if (input.potentialV === null) return { ok: false, message: "请输入测试电压" };
    if (input.durationSeconds === null) return { ok: false, message: "请输入测试时间" };
    if (input.chargeC === null) return { ok: false, message: "请输入总电荷量" };
    if (input.signalValue === null) return { ok: false, message: "请输入检测信号" };
    if (!result) return { ok: false, message: calculationError || "请检查输入参数" };

    const now = new Date().toISOString();
    const record: ExperimentRecord = {
      id: createId("exp"),
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName,
      potentialV: input.potentialV,
      durationSeconds: input.durationSeconds,
      chargeC: input.chargeC,
      signalValue: input.signalValue,
      signalType: template.signalType,
      createdAt: now,
      updatedAt: now,
      status: result.anomalyFlags.length ? "needsReview" : "normal",
      anomalyFlags: result.anomalyFlags,
      deletedAt: null,
      inputSnapshot: { ...input, catalystName },
      parameterSnapshot: { template: { ...template }, standardCurve: { ...curve } },
      resultSnapshot: result,
      revisionCount: 0,
    };

    await db.experimentRecords.add(record);
    await db.experimentDrafts.delete(DRAFT_ID);
    setInput((current) => ({
      ...defaultInput,
      reactionTemplateId: current.reactionTemplateId,
      catalystName,
      durationSeconds: current.durationSeconds,
    }));
    await refreshRecords();
    return { ok: true, message: "实验记录已保存", record };
  }, [calculationError, curve, input, refreshRecords, result, template]);

  const updateRecord = useCallback(
    async (id: string, nextInput: ExperimentInput): Promise<SaveResult> => {
      const previous = await db.experimentRecords.get(id);
      if (!previous) return { ok: false, message: "记录不存在" };

      let updated: ExperimentRecord;
      let revision: ExperimentRevision;
      try {
        const built = buildUpdatedRecord({
          previous,
          nextInput,
          now: new Date().toISOString(),
          revisionId: createId("rev"),
        });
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
        await db.experimentRevisions.add(revision);
      });
      await refreshRecords();
      return { ok: true, message: "实验记录已更新", record: updated };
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

  const updateTemplateSettings = useCallback(
    async (params: {
      templateId: string;
      templatePatch: Pick<
        Partial<ReactionTemplate>,
        "dilutionFactor" | "electrolyteVolumeMl" | "electrodeAreaCm2" | "voltageReference"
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

  const importBackup = useCallback(
    async (payload: {
      records?: ExperimentRecord[];
      templates?: ReactionTemplate[];
      curves?: StandardCurve[];
      drafts?: ExperimentDraft[];
      revisions?: ExperimentRevision[];
    }) => {
      if (payload.templates?.length) await db.reactionTemplates.bulkPut(payload.templates);
      if (payload.curves?.length) await db.standardCurves.bulkPut(payload.curves);
      if (payload.records?.length) await db.experimentRecords.bulkPut(payload.records);
      if (payload.drafts?.length) await db.experimentDrafts.bulkPut(payload.drafts);
      if (payload.revisions?.length) await db.experimentRevisions.bulkPut(payload.revisions);
      setTemplates(await getTemplates());
      setCurves(await getCurves());
      await refreshRecords();
    },
    [refreshRecords],
  );

  const createBackup = useCallback(async () => {
    return {
      dataVersion: 1,
      exportedAt: new Date().toISOString(),
      records: await db.experimentRecords.toArray(),
      drafts: await db.experimentDrafts.toArray(),
      revisions: await db.experimentRevisions.toArray(),
      templates: await db.reactionTemplates.toArray(),
      curves: await db.standardCurves.toArray(),
    };
  }, []);

  return {
    ready,
    input,
    template,
    templates,
    curve,
    curves,
    result,
    calculationError,
    records,
    suggestions,
    theme,
    setTheme,
    updateInput,
    switchTemplate,
    clearInput,
    resetInput,
    saveRecord,
    updateRecord,
    softDelete,
    restoreRecord,
    updateTemplateSettings,
    duplicateRecord,
    copyLatestRecord,
    importBackup,
    createBackup,
  };
}
