"use client";

import { Check, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { assertCalibrationUnit } from "@/src/calculations/calibrationUnits";
import { encodeDateOnly, decodeDateOnly } from "@/src/utils/dateOnly";
import { validateCurveRange } from "@/src/features/standardCurves/editorValidation";
import { curveTypeLabel } from "@/src/calculations/standardCurve";
import { nextCurveVersion, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import { curveInterceptUnit, curveSlopeUnit } from "@/src/features/standardCurves/lifecycle";
import { curveForDisplay } from "@/src/ui/settings/CalibrationSummaryCard";
import { CalibrationRulesNote } from "@/src/ui/settings/CalibrationRulesNote";
import { useCurveEditorSession } from "@/src/ui/settings/useCurveEditorSession";
import { NumericRow } from "@/src/ui/shared/InteractionPrimitives";
import { TextRow, CalibrationUnitRow } from "./CalibrationEditorSharedFields";
import type { CurveEditorProps, CalibrationEditorDependencies } from "./CalibrationUiTypes";
import type { StandardCurve, OximeNmrPeak } from "@/src/types/domain";
import { createId } from "@/src/utils/id";

export function ManualStandardCurveEditorPage({
  lab,
  type,
  sourceCurve,
  mode,
  initialOximeNmrPeak,
  onBack,
  onToast,
  getTypeHelp,
}: CurveEditorProps & CalibrationEditorDependencies) {
  const normalizedSource = sourceCurve ? curveForDisplay(sourceCurve) : null;
  const help = getTypeHelp(type);
  const now = new Date().toISOString();
  const [name, setName] = useState(
    mode === "new" || !normalizedSource
      ? `${curveTypeLabel(type)} · ${new Date().toISOString().slice(0, 7)}`
      : normalizedSource.name,
  );
  const [unit, setUnit] = useState(normalizedSource?.concentrationUnit ?? help.unit);
  const [note, setNote] = useState(normalizedSource?.note ?? "");
  const [establishedAt, setEstablishedAt] = useState(decodeDateOnly(normalizedSource?.establishedAt ?? normalizedSource?.createdAt ?? now));
  const [slope, setSlope] = useState<number | null>(normalizedSource?.slope ?? null);
  const [intercept, setIntercept] = useState<number | null>(normalizedSource?.intercept ?? 0);
  const [rSquared, setRSquared] = useState<number | null>(normalizedSource?.rSquared ?? null);
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak>(
    normalizedSource ? oximeNmrPeakForCurve(normalizedSource) ?? "1.35" : initialOximeNmrPeak ?? "1.35",
  );
  const [validMin, setValidMin] = useState<number | null>(normalizedSource?.validMin ?? null);
  const [validMax, setValidMax] = useState<number | null>(normalizedSource?.validMax ?? null);
  const setAsDefault = true;
  const session = useCurveEditorSession(JSON.stringify({ name, unit, note, establishedAt, slope, intercept, rSquared, oximeNmrPeak, validMin, validMax }), Boolean(normalizedSource), onBack, onToast);
  const canSave = Boolean(name.trim()) && Boolean(establishedAt) && slope !== null && intercept !== null && Number.isFinite(slope) && Number.isFinite(intercept) && Math.abs(slope) > 1e-12;

  async function save() {
    if (!name.trim()) {
      onToast("请填写标曲名称");
      return;
    }
    if (!establishedAt) {
      onToast("请选择建立日期");
      return;
    }
    if (slope === null || intercept === null || !Number.isFinite(slope) || !Number.isFinite(intercept)) {
      onToast("请填写有效的斜率和截距");
      return;
    }
    if (Math.abs(slope) <= 1e-12) {
      onToast("标曲斜率不能为0");
      return;
    }
    try { assertCalibrationUnit(type, unit); encodeDateOnly(establishedAt); }
    catch (error) { onToast((error as Error).message); return; }
    const rangeError = validateCurveRange(validMin, validMax);
    if (rangeError) { onToast(rangeError); return; }
    const base = normalizedSource;
    const draftCurve: StandardCurve = {
      id: createId("curve"),
      type,
      sourceType: "manual",
      status: "active",
      name: name.trim(),
      analyte: help.analyte,
      signalType: help.signalType,
      oximeNmrPeak: type === "oxime" ? oximeNmrPeak : undefined,
      signalUnit: help.signalType === "absorbance" ? "Abs" : "relative integral",
      slope,
      intercept,
      rSquared,
      residualSumOfSquares: null,
      residualVariance: null,
      regressionStandardError: null,
      maxAbsoluteResidual: null,
      maxRelativeResidualPercent: null,
      residuals: [],
      concentrationUnit: unit.trim() || help.unit,
      points: [],
      includesBlank: false,
      pointCount: 0,
      qualityStatus: "insufficient",
      qualityFlags: ["手动参数标曲，未记录原始标准点"],
      validMin: validMin ?? undefined,
      validMax: validMax ?? undefined,
      parentCurveId: base?.id,
      isDefault: setAsDefault,
      isActive: true,
      version: nextCurveVersion(lab.curves, type),
      createdAt: now,
      updatedAt: now,
      establishedAt: encodeDateOnly(establishedAt),
      archivedAt: null,
      note: note.trim() || undefined,
    };
    const curve = draftCurve;
    const response = await lab.saveStandardCurve(curve, setAsDefault);
    onToast(response.message);
    if (response.ok) onBack();
  }

  return (
    <main className="stack calibration-editor">
      <div className="topbar page-header detail-topbar">
        <button className="icon-button small" onClick={session.requestBack} aria-label="返回" disabled={session.busy}>
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">{normalizedSource ? "修改标曲" : "手动输入参数"}</h1>
        <button className="icon-button small" onClick={() => void session.submit(save)} aria-label="保存" disabled={!canSave || session.busy}>
          <Check size={20} />
        </button>
      </div>
      {normalizedSource ? <p className="muted-copy calibration-version-note">{`基于 v${normalizedSource.version} · 保存后将创建新版本；原标曲保留为历史，历史实验不变。`}</p> : null}
      <section className="card">
        <h2 className="card-title">基本信息</h2>
        <div className="form-list curve-editor-form">
          <div className="form-row calibration-readonly-row">
            <span className="form-label">标曲类型</span>
            <strong>{curveTypeLabel(type)}</strong>
          </div>
          <TextRow label="标曲名称" value={name} placeholder="NH3-2026-07-v1" onChange={setName} />
          {type === "oxime" ? (
            <div className="form-row">
              <span className="form-label">NMR 定量峰</span>
              <div className="segmented-control oxime-peak-selector" role="group" aria-label="环己酮肟标曲峰位">
                {(["1.35", "1.95"] as OximeNmrPeak[]).map((peak) => (
                  <button
                    key={peak}
                    type="button"
                    className={oximeNmrPeak === peak ? "active" : ""}
                    aria-pressed={oximeNmrPeak === peak}
                    disabled={Boolean(normalizedSource) || Boolean(initialOximeNmrPeak)}
                    onClick={() => setOximeNmrPeak(peak)}
                  >
                    {peak} ppm
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <CalibrationUnitRow type={type} unit={unit} onChange={setUnit} />
          <TextRow label="建立日期" value={establishedAt} placeholder="2026-07-31" onChange={setEstablishedAt} />
          <TextRow label="备注" value={note} placeholder="可选" onChange={setNote} />
        </div>
      </section>
      <section className="card"><h2 className="card-title">标曲参数</h2>
        <div className="form-list curve-editor-form">
          <NumericRow label="斜率 k" value={slope} unit={curveSlopeUnit(type, unit || help.unit)} placeholder="0.2929" onChange={setSlope} />
          <NumericRow label="截距 b" value={intercept} unit={curveInterceptUnit(type)} allowNegative placeholder="0.0481" onChange={setIntercept} />
          <NumericRow label="R²" value={rSquared} placeholder="可选" onChange={setRSquared} />
          <NumericRow label="有效下限" value={validMin} allowNegative placeholder="可选" onChange={setValidMin} />
          <NumericRow label="有效上限" value={validMax} allowNegative placeholder="可选" onChange={setValidMax} />
        </div>
      </section>
      <button className="primary-button" onClick={() => void session.submit(save)} disabled={!canSave || session.busy}>
        {session.busy ? "正在保存…" : normalizedSource ? "保存为新版本" : "保存标准曲线"}
      </button>
      {session.confirmation}
      <CalibrationRulesNote type={type} unit={unit || help.unit} />
    </main>
  );
}
