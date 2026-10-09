import { useRef, useState } from "react";
import { curveSignalLabel, curveTypeLabel } from "@/src/calculations/standardCurve";
import { curveInterceptUnit, curveSlopeUnit } from "@/src/features/standardCurves/lifecycle";
import { oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import { SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";
import { CalibrationSummary, curveForDisplay, curveNumber } from "@/src/ui/settings/CalibrationSummaryCard";
import { CalibrationRulesNote } from "@/src/ui/settings/CalibrationRulesNote";
import type { StandardCurve } from "@/src/types/domain";
import { decodeDateOnly } from "@/src/utils/dateOnly";

export function StandardCurveDetailPage({ curve: raw, curves, onBack, onEdit, onSetCurrent, onToast }: {
  curve?: StandardCurve;
  curves: StandardCurve[];
  onBack: () => void;
  onEdit: (curve: StandardCurve) => void;
  onSetCurrent: (id: string) => Promise<{ ok: boolean; message: string }>;
  onToast: (message: string) => void;
}) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  // Header and Android Back share the same busy-safe return path.
  const back = () => { if (!lock.current) onBack(); };
  if (!raw) return <main className="stack calibration-detail-page"><SettingsSubpageHeader title="标曲详情" onBack={back} /><p className="empty-state">标曲已不可用</p><CalibrationRulesNote /></main>;
  const curve = curveForDisplay(raw);
  const type = curve.type ?? "ammonia";
  const peak = oximeNmrPeakForCurve(curve);
  const parent = curves.find((item) => item.id === curve.parentCurveId);
  const fitted = curve.sourceType === "fitted" || Boolean(curve.points?.length);
  async function setCurrent() {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { const result = await onSetCurrent(curve.id); onToast(result.message); }
    catch { onToast("切换失败，请重试"); }
    finally { lock.current = false; setBusy(false); }
  }
  return <main className="stack calibration-detail-page" aria-busy={busy}>
    <SettingsSubpageHeader title="标曲详情" onBack={back} />
    <section className="card calibration-summary-card" aria-label="标曲摘要"><CalibrationSummary curve={raw} showQuality={false} /></section>
    <section className="card calibration-detail-section"><h2 className="card-title">基本信息</h2><div className="detail-list">
      <span>标曲类型</span><strong>{curveTypeLabel(type)}{peak ? ` · ${peak} ppm` : ""}</strong>
      <span>浓度单位</span><strong>{curve.concentrationUnit || "—"}</strong>
        <span>建立日期</span><strong>{raw.establishedAt ? decodeDateOnly(raw.establishedAt) : "—"}</strong>
      <span>备注</span><strong>{curve.note || "—"}</strong>
    </div></section>
    <section className="card calibration-detail-section"><h2 className="card-title">科学参数</h2><div className="detail-list">
      <span>斜率 k</span><strong>{curveNumber(curve.slope, 6)} {curveSlopeUnit(type, curve.concentrationUnit)}</strong>
      <span>截距 b</span><strong>{curveNumber(curve.intercept, 6)} {curveInterceptUnit(type)}</strong>
      <span>R²</span><strong>{curveNumber(curve.rSquared)}</strong>
      <span>有效下限</span><strong>{curveNumber(curve.validMin)}</strong>
      <span>有效上限</span><strong>{curveNumber(curve.validMax)}</strong>
      {fitted ? <><span>标准点数量</span><strong>{curve.points?.length ?? 0}</strong><span>包含空白点</span><strong>{curve.points?.some((item) => item.isBlank) ? "是" : "否"}</strong></> : null}
    </div></section>
    <section className="card calibration-detail-section"><h2 className="card-title">来源与版本</h2><div className="detail-list">
      <span>来源</span><strong>{curve.parentCurveId ? "基于已有版本 · " : ""}{fitted ? "标准点拟合" : "手动输入"}</strong>
      <span>父版本</span><strong>{parent ? `v${parent.version}` : curve.parentCurveId ? "来源版本不可用" : "—"}</strong>
      <span>当前状态</span><strong>{curve.isDefault ? "当前" : "历史"}</strong>
    </div></section>
    {fitted ? <details className="card calibration-detail-section calibration-point-details"><summary>标准点</summary>
      {curve.points?.length ? <div className="curve-point-data-table" role="table" aria-label="标准点数据">
        <div className="curve-point-data-header" role="row"><span role="columnheader">序号</span><span role="columnheader">浓度</span><span role="columnheader">{curveSignalLabel(type)}</span></div>
        {curve.points.map((point, index) => <div className="curve-point-data-row" role="row" key={point.id}><span role="cell">{index + 1}{point.isBlank ? " 空白" : ""}</span><span role="cell">{curveNumber(point.concentration)}</span><span role="cell">{curveNumber(point.signal)}</span></div>)}
      </div> : <p className="muted-copy">未保存标准点</p>}
    </details> : null}
    <div className="calibration-detail-actions"><button className="primary-button" disabled={busy} onClick={() => onEdit(raw)}>{curve.isDefault ? "基于此修改" : "基于此创建新版本"}</button>
      {!curve.isDefault ? <button className="secondary-button" disabled={busy} onClick={() => void setCurrent()}>{busy ? "正在切换…" : "设为当前"}</button> : null}
    </div>
    <CalibrationRulesNote type={type} unit={curve.concentrationUnit} />
  </main>;
}
