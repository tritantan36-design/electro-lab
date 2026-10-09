"use client";

import { AlertTriangle, Check, ChevronLeft, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { assertCalibrationUnit } from "@/src/calculations/calibrationUnits";
import { encodeDateOnly, decodeDateOnly } from "@/src/utils/dateOnly";
import { validateCurveRange } from "@/src/features/standardCurves/editorValidation";
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { curveSignalLabel, curveTypeLabel, linearRegression, validCurvePoints, type CurveFitResult } from "@/src/calculations/standardCurve";
import { nextCurveVersion, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import { curveForDisplay, formatCurveEquation } from "@/src/ui/settings/CalibrationSummaryCard";
import { CalibrationRulesNote } from "@/src/ui/settings/CalibrationRulesNote";
import { useCurveEditorSession } from "@/src/ui/settings/useCurveEditorSession";
import { NumericRow } from "@/src/ui/shared/InteractionPrimitives";
import { TextRow, CalibrationUnitRow } from "./CalibrationEditorSharedFields";
import type { CurveEditorProps, CalibrationEditorDependencies } from "./CalibrationUiTypes";
import type { CurveQualityStatus, StandardCurve, StandardCurvePoint, StandardCurveType, OximeNmrPeak } from "@/src/types/domain";
import { formatCompact, formatNumber, parseOptionalNumber } from "@/src/utils/format";
import { createId } from "@/src/utils/id";

interface CurvePointDraft {
  id: string;
  concentration: number | null;
  signal: number | null;
  isBlank?: boolean;
}

function qualityMeta(status: CurveQualityStatus | undefined) {
  if (status === "good") return { text: "拟合良好", className: "" };
  if (status === "warning") return { text: "需复核", className: "warn" };
  if (status === "insufficient") return { text: "未评价", className: "subtle" };
  return { text: "无效", className: "warn" };
}

function formatOptional(value: number | null | undefined, digits = 4) {
  return value === null || value === undefined || !Number.isFinite(value) ? "—" : formatCompact(value, digits);
}

function makeEmptyCurvePoints(count = 5): CurvePointDraft[] {
  return Array.from({ length: count }, () => ({
    id: createId("point"),
    concentration: null,
    signal: null,
    isBlank: false,
  }));
}

function curvePointsToDraft(points: StandardCurvePoint[] | undefined): CurvePointDraft[] {
  if (!points?.length) return makeEmptyCurvePoints();
  return points.map((point) => ({
    id: point.id,
    concentration: point.concentration,
    signal: point.signal,
    isBlank: point.concentration === 0,
  }));
}

function fitForDisplay(points: CurvePointDraft[], rSquaredWarningThreshold?: number): CurveFitResult {
  return linearRegression(points, { rSquaredWarningThreshold });
}


export function FittedStandardCurveEditorPage({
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
  const setAsDefault = true;
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak>(
    normalizedSource ? oximeNmrPeakForCurve(normalizedSource) ?? "1.35" : initialOximeNmrPeak ?? "1.35",
  );
  const [validMin, setValidMin] = useState<number | null>(normalizedSource?.validMin ?? null);
  const [validMax, setValidMax] = useState<number | null>(normalizedSource?.validMax ?? null);
  const [points, setPoints] = useState<CurvePointDraft[]>(curvePointsToDraft(normalizedSource?.points));
  const session = useCurveEditorSession(JSON.stringify({ name, unit, note, establishedAt, oximeNmrPeak, validMin, validMax, points }), Boolean(normalizedSource), onBack, onToast);
  const fit = fitForDisplay(points, lab.curveR2WarningThreshold);
  const validPoints = validCurvePoints(points);
  const partialRows = points.filter(
    (point) =>
      (point.concentration === null && point.signal !== null) ||
      (point.concentration !== null && point.signal === null),
  );
  const canUseFit = fit.ok && fit.slope !== null && fit.intercept !== null;
  const chartPoints = validPoints.map((point) => ({ concentration: point.concentration, signal: point.signal }));
  const fitLine =
    canUseFit && fit.validMin !== null && fit.validMax !== null
      ? [
          { concentration: fit.validMin, fittedSignal: fit.slope! * fit.validMin + fit.intercept! },
          { concentration: fit.validMax, fittedSignal: fit.slope! * fit.validMax + fit.intercept! },
        ]
      : [];

  function updatePoint(id: string, patch: Partial<CurvePointDraft>) {
    setPoints((current) => current.map((point) => {
      if (point.id !== id) return point;
      const updated = { ...point, ...patch };
      return { ...updated, isBlank: updated.concentration === 0 };
    }));
  }

  function removePoint(id: string) {
    setPoints((current) => (current.length <= 1 ? current : current.filter((point) => point.id !== id)));
  }

  async function save() {
    if (!name.trim()) {
      onToast("请填写标曲名称");
      return;
    }
    if (!establishedAt) {
      onToast("请选择建立日期");
      return;
    }
    if (partialRows.length) {
      onToast("存在只填写一半的标准点，请补全或清空");
      return;
    }
    if (!canUseFit) {
      onToast("至少需要两个有效标准点生成标曲");
      return;
    }
    try { assertCalibrationUnit(type, unit); encodeDateOnly(establishedAt); }
    catch (error) { onToast((error as Error).message); return; }
    const minLimit = validMin ?? undefined;
    const maxLimit = validMax ?? undefined;
    const rangeError = validateCurveRange(validMin, validMax, fit.validMin, fit.validMax);
    if (rangeError) { onToast(rangeError); return; }

    const base = normalizedSource;
    const draftCurve: StandardCurve = {
      id: createId("curve"),
      type,
      name: name.trim(),
      analyte: help.analyte,
      signalType: help.signalType,
      oximeNmrPeak: type === "oxime" ? oximeNmrPeak : undefined,
      signalUnit: help.signalType === "absorbance" ? "Abs" : "relative integral",
      sourceType: "fitted",
      status: "active",
      slope: fit.slope!,
      intercept: fit.intercept!,
      rSquared: fit.rSquared,
      residualSumOfSquares: fit.residualSumOfSquares,
      residualVariance: fit.residualVariance,
      regressionStandardError: fit.regressionStandardError,
      maxAbsoluteResidual: fit.maxAbsoluteResidual,
      maxRelativeResidualPercent: fit.maxRelativeResidualPercent,
      residuals: fit.residuals.map((point) => ({
            pointId: point.id,
            concentration: point.concentration,
            measuredSignal: point.signal,
            fittedSignal: point.predictedSignal,
            residual: point.residual,
            relativeResidualPercent: point.relativeResidualPercent,
          })),
      concentrationUnit: unit.trim() || help.unit,
      points: validPoints,
      includesBlank: validPoints.some((point) => point.isBlank),
      pointCount: validPoints.length,
      qualityStatus: fit.qualityStatus,
      qualityFlags: fit.qualityFlags,
      validMin: minLimit,
      validMax: maxLimit,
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
        <h1 className="page-title compact-title">{normalizedSource ? "修改标曲" : "标准点拟合"}</h1>
        <button className="icon-button small" onClick={() => void session.submit(save)} aria-label="保存" disabled={!canUseFit || partialRows.length > 0 || session.busy}>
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
          <NumericRow label="有效下限" value={validMin} allowNegative placeholder="可选" onChange={setValidMin} />
          <NumericRow label="有效上限" value={validMax} allowNegative placeholder="可选" onChange={setValidMax} />
          <NumericRow
            label="R²提醒阈值"
            value={lab.curveR2WarningThreshold}
            placeholder="0.99"
            onChange={(value) => {
              if (value !== null) lab.setCurveR2WarningThreshold(value);
            }}
          />
        </div>
      </section>
      <section className="card">
            <div className="section-heading">
              <h2>标准点</h2>
              <button type="button" className="calibration-add-point" aria-label="添加标准点" title="添加标准点" onClick={() => setPoints((current) => [...current, ...makeEmptyCurvePoints(1)])}>
                <Plus size={24} />
              </button>
            </div>
            <div className="curve-point-column-header" aria-hidden="true"><span /><div className="curve-point-inputs"><span>浓度</span><span>{curveSignalLabel(type)}</span></div><span /></div>
            <div className="curve-point-list">
              {points.map((point, index) => (
                <div className="curve-point-row" key={point.id} data-blank={Boolean(point.isBlank)}>
                  <strong className="curve-point-index" aria-label={`标准点 ${index + 1}`}>{index + 1}</strong>
                  <div className="curve-point-inputs">
                    <label>
                      <input
                        aria-label={`标准点 ${index + 1} 浓度${point.isBlank ? "（空白）" : ""}`}
                        value={point.concentration ?? ""}
                        onChange={(event) => updatePoint(point.id, { concentration: parseOptionalNumber(event.target.value) })}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        placeholder="0.20"
                      />
                    </label>
                    <label>
                      <input
                        aria-label={`标准点 ${index + 1} ${curveSignalLabel(type)}`}
                        value={point.signal ?? ""}
                        onChange={(event) => updatePoint(point.id, { signal: parseOptionalNumber(event.target.value) })}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        placeholder={type === "oxime" ? "0.031" : "0.108"}
                      />
                    </label>
                  </div>
                  <button className="icon-button small danger" onClick={() => removePoint(point.id)} aria-label="删除标准点"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
      </section>
      <CurveFitCard fit={fit} type={type} unit={unit || help.unit} partialRows={partialRows.length} />
      <section className="card">
            <h2 className="card-title">拟合图</h2>
            {chartPoints.length >= 2 && fitLine.length ? (
              <div className="curve-chart">
                <ResponsiveContainer>
                  <ComposedChart data={chartPoints} margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="concentration" type="number" name="浓度" unit={` ${unit || help.unit}`} />
                    <YAxis dataKey="signal" type="number" name={curveSignalLabel(type)} />
                    <Tooltip />
                    <Scatter data={chartPoints} dataKey="signal" name="标准点" fill="var(--accent)" />
                    <Line
                      data={fitLine}
                      dataKey="fittedSignal"
                      name="拟合线"
                      dot={false}
                      stroke="var(--accent)"
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="empty-state">至少两个有效标准点后显示散点和拟合线。</p>
            )}
      </section>
      <button className="primary-button" onClick={() => void session.submit(save)} disabled={!canUseFit || partialRows.length > 0 || session.busy}>
        {session.busy ? "正在保存…" : normalizedSource ? "保存为新版本" : "保存标准曲线"}
      </button>
      {session.confirmation}
      <CalibrationRulesNote type={type} unit={unit || help.unit} />
    </main>
  );
}

function CurveFitCard({
  fit,
  type,
  unit,
  partialRows,
}: {
  fit: CurveFitResult;
  type: StandardCurveType;
  unit: string;
  partialRows: number;
}) {
  const quality = qualityMeta(fit.qualityStatus);
  const flags = [...fit.qualityFlags, ...(partialRows ? [`${partialRows} 行只填写了一半，不参与拟合`] : [])];
  return (
    <section className="card">
      <div className="section-heading">
        <h2>拟合结果</h2>
        <span className={`status-chip ${quality.className}`}>{quality.text}</span>
      </div>
      {fit.slope !== null && fit.intercept !== null ? (
        <>
          <div className="result-card curve-result-card">
            <span className="metric-label">拟合方程</span>
            <strong>{formatCurveEquation({ type, slope: fit.slope, intercept: fit.intercept })}</strong>
            <em>浓度 = (信号 - b) / k</em>
          </div>
          <div className="curve-meta-grid fit-grid">
            <span>R² <strong>{formatOptional(fit.rSquared, 5)}</strong></span>
          </div>
          <details className="fit-quality-details"><summary>拟合质量明细</summary><div className="curve-meta-grid fit-grid">
            <span>范围 <strong>{formatOptional(fit.validMin, 5)}–{formatOptional(fit.validMax, 5)} {unit}</strong></span>
            <span>k <strong>{formatOptional(fit.slope, 6)}</strong></span>
            <span>b <strong>{formatOptional(fit.intercept, 6)}</strong></span>
            <span>SSE <strong>{formatOptional(fit.residualSumOfSquares, 6)}</strong></span>
            <span>s² <strong>{formatOptional(fit.residualVariance, 6)}</strong></span>
            <span>s <strong>{formatOptional(fit.regressionStandardError, 6)}</strong></span>
            <span>最大 |e| <strong>{formatOptional(fit.maxAbsoluteResidual, 6)}</strong></span>
            <span>最大相对残差 <strong>{fit.maxRelativeResidualPercent === null ? "—" : `${formatNumber(fit.maxRelativeResidualPercent, 2)}%`}</strong></span>
          </div>
          <p className="muted-copy">R² 描述线性拟合优度；残差方差 s² 描述标准点围绕拟合线的离散程度。</p>
          </details>
        </>
      ) : (
        <p className="empty-state">至少需要两个有效标准点。所有浓度相同时不能拟合。</p>
      )}
      {flags.length ? (
        <div className="warning-list">
          {flags.map((flag) => (
            <p className="warning" key={flag}>
              <AlertTriangle size={16} />
              <span>{flag}</span>
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
