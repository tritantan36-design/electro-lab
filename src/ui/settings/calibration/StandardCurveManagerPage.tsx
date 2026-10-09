"use client";

import { ChevronLeft, FileDown, LineChart as LineChartIcon } from "lucide-react";
import { useState, type ComponentType } from "react";
import { useBackLayer } from "@/src/navigation/useBackLayer";
import { curveTypeLabel } from "@/src/calculations/standardCurve";
import { oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import { CalibrationSummaryCard, curveForDisplay } from "@/src/ui/settings/CalibrationSummaryCard";
import { StandardCurveDetailPage } from "@/src/ui/settings/StandardCurveDetailPage";
import { CalibrationRulesNote } from "@/src/ui/settings/CalibrationRulesNote";
import { SettingsRow } from "@/src/ui/settings/shared/SettingsPrimitives";
import { downloadText, standardCurvesToCsv } from "@/src/utils/export";
import type { OximeNmrPeak, StandardCurve, StandardCurveType } from "@/src/types/domain";
import type { LabApi, CurveEditorMode, CurveEditorSourceMode, CurveEditorProps } from "@/src/ui/settings/calibration/CalibrationUiTypes";
import { CalibrationCreationFlow } from "@/src/ui/settings/calibration/CalibrationCreationFlow";

interface CalibrationGroup { type: StandardCurveType; peak?: OximeNmrPeak }
const calibrationGroups: CalibrationGroup[] = [
  { type: "ammonia" }, { type: "nitrite" }, { type: "oxime", peak: "1.35" }, { type: "oxime", peak: "1.95" },
];
function calibrationGroupLabel(group: CalibrationGroup) {
  return `${curveTypeLabel(group.type)}${group.peak ? ` · ${group.peak} ppm` : ""}`;
}

export function StandardCurveManagerPage({ lab, onBack, onToast, initialType, initialPeak, EditorPage }: {
  lab: LabApi; onBack: () => void; onToast: (message: string) => void;
  initialType?: StandardCurveType; initialPeak?: OximeNmrPeak;
  EditorPage: ComponentType<CurveEditorProps>;
}) {
  const [group, setGroup] = useState<CalibrationGroup | null>(initialType ? { type: initialType, peak: initialPeak } : null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ type: StandardCurveType; curve?: StandardCurve; mode: CurveEditorMode; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak } | null>(null);
  const [showCreationFlow, setShowCreationFlow] = useState(false);
  useBackLayer("secondary", onBack, !editor && !group && !detailId);
  function edit(curve: StandardCurve) {
    const source = curveForDisplay(curve);
    setEditor({ type: source.type ?? "ammonia", curve, mode: source.isDefault ? "edit" : "copy", sourceMode: source.sourceType === "fitted" || source.points?.length ? "fitted" : "manual", oximeNmrPeak: source.oximeNmrPeak });
  }
  const flow = showCreationFlow ? <CalibrationCreationFlow initialType={group?.type} initialPeak={group?.peak}
    onComplete={(selection) => { setShowCreationFlow(false); setGroup({ type: selection.type, peak: selection.oximeNmrPeak }); setEditor({ ...selection, mode: "new" }); }}
    onClose={() => setShowCreationFlow(false)} /> : null;
  if (editor) return <EditorPage lab={lab} type={editor.type} sourceCurve={editor.curve} mode={editor.mode}
    sourceMode={editor.sourceMode} initialOximeNmrPeak={editor.oximeNmrPeak} onBack={() => setEditor(null)} onToast={onToast} />;
  if (detailId) return <StandardCurveDetailPage curve={lab.curves.find((item) => item.id === detailId)} curves={lab.curves}
    onBack={() => setDetailId(null)} onEdit={edit} onSetCurrent={lab.setDefaultStandardCurve} onToast={onToast} />;
  if (group) return <StandardCurveTypePage lab={lab} group={group} onBack={initialType ? onBack : () => setGroup(null)}
    onCreate={() => setShowCreationFlow(true)} onOpen={setDetailId} creationFlow={flow} />;

  return <main className="stack calibration-manager">
    <div className="topbar page-header detail-topbar">
      <button className="icon-button small" onClick={onBack} aria-label="返回"><ChevronLeft size={22} /></button>
      <h1 className="page-title compact-title">标准曲线管理</h1>
      <button className="icon-button small" onClick={() => downloadText("standard-curves.csv", standardCurvesToCsv(lab.curves), "text/csv;charset=utf-8")} aria-label="导出标曲"><FileDown size={19} /></button>
    </div>
    <section className="settings-list-surface calibration-type-list">
      {calibrationGroups.map((item) => <button type="button" className="calibration-group-link" key={`${item.type}-${item.peak ?? ""}`} onClick={() => setGroup(item)} aria-label={`管理${calibrationGroupLabel(item)}`}><SettingsRow icon={<LineChartIcon size={20} />} title={calibrationGroupLabel(item)} /></button>)}
    </section>
    <button className="primary-button calibration-overview-create" onClick={() => setShowCreationFlow(true)}>新建标曲</button>
    <CalibrationRulesNote />
    {flow}
  </main>;
}

function StandardCurveTypePage({ lab, group, onBack, onCreate, onOpen, creationFlow }: {
  lab: LabApi; group: CalibrationGroup; onBack: () => void; onCreate: () => void;
  onOpen: (id: string) => void; creationFlow: React.ReactNode;
}) {
  useBackLayer("secondary", onBack);
  const groups = group.type === "oxime" && !group.peak ? calibrationGroups.filter((item) => item.type === "oxime") : [group];
  return <main className="stack calibration-manager">
    <div className="topbar page-header detail-topbar"><button className="icon-button small" onClick={onBack} aria-label="返回"><ChevronLeft size={22} /></button><h1 className="page-title compact-title">{calibrationGroupLabel(group)}</h1><span className="topbar-spacer" /></div>
    {groups.map((item) => {
      const curves = lab.curves.map(curveForDisplay).filter((curve) => curve.type === item.type && (!item.peak || oximeNmrPeakForCurve(curve) === item.peak));
      const current = curves.find((curve) => curve.isDefault);
      const past = curves.filter((curve) => !curve.isDefault).sort((a, b) => b.version - a.version);
      return <section className="calibration-group-sections" data-curve-group={item.peak ?? item.type} key={item.peak ?? item.type}>
        {groups.length > 1 ? <h2 className="card-title">{item.peak} ppm</h2> : null}
        <section className="curve-management-section">
          <div className="section-heading-row calibration-current-heading"><h2 className="card-title">当前标曲</h2><button className="calibration-create-action" onClick={onCreate}>新建标曲</button></div>
          <div className="curve-list">{current ? <CalibrationSummaryCard curve={current} onOpen={() => onOpen(current.id)} /> : <p className="empty-state">暂无当前标曲</p>}</div>
        </section>
        <section className="curve-management-section">
          <div className="section-heading-row"><h2 className="card-title">以往标曲</h2><span className="count-chip">{past.length}</span></div>
          <div className="curve-list">{past.length ? past.map((curve) => <CalibrationSummaryCard key={curve.id} curve={curve} onOpen={() => onOpen(curve.id)} />) : <p className="empty-state">暂无以往标曲</p>}</div>
        </section>
      </section>;
    })}
    <CalibrationRulesNote type={group.type} />
    {creationFlow}
  </main>;
}
