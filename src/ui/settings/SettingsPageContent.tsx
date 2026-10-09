"use client";

import {
  AlertTriangle,
  Check,
  ChevronLeft,
  DatabaseBackup,
  Download,
  FileDown,
  FlaskConical,
  HardDrive,
  Info,
  LineChart as LineChartIcon,
  Plus,
  RotateCcw,
  Smartphone,
  SlidersHorizontal,
  Sun,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { CALIBRATION_UNITS, assertCalibrationUnit } from "@/src/calculations/calibrationUnits";
import { encodeDateOnly, decodeDateOnly } from "@/src/utils/dateOnly";
import { validateCurveRange } from "@/src/features/standardCurves/editorValidation";
import { useBackLayer } from "@/src/navigation/useBackLayer";
import type { CalculateManagementContext } from "@/src/navigation/calculateManagement";
import { getRuntimePlatform, isNativeRuntime } from "@/src/platform/runtime";
import { AMMONIA_CALCULATION_VERSION, OXIME_CALCULATION_VERSION, EXPERIMENT_RECORD_SCHEMA_VERSION } from "@/src/versioning/provenance";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  curveSignalLabel,
  curveTypeLabel,
  linearRegression,
  validCurvePoints,
  type CurveFitResult,
} from "@/src/calculations/standardCurve";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import {
  SettingsRow,
  SettingsSubpageHeader,
} from "@/src/ui/settings/shared/SettingsPrimitives";
import { ConfirmSheet, NumericRow, SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
import { deliverBackup } from "@/src/features/backup/orchestration";
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import { BUILD_DIRTY, BUILD_ID, BUILD_TIME, COMMIT_SHA } from "@/src/config/buildInfo";
import { DATABASE_VERSION, summarizeBackup, validateBackup } from "@/src/features/backup/backup";
import { BackupRestoreError } from "@/src/features/backup/restore";
import {
  nextCurveVersion,
  oximeNmrPeakForCurve,
} from "@/src/features/standardCurves/curves";
import { curveInterceptUnit, curveSlopeUnit } from "@/src/features/standardCurves/lifecycle";
import { CalibrationSummaryCard, curveForDisplay, formatCurveEquation } from "@/src/ui/settings/CalibrationSummaryCard";
import { StandardCurveDetailPage } from "@/src/ui/settings/StandardCurveDetailPage";
import { CalibrationRulesNote } from "@/src/ui/settings/CalibrationRulesNote";
import { useCurveEditorSession } from "@/src/ui/settings/useCurveEditorSession";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { useSettingsPageState } from "@/src/hooks/useSettingsPageState";
import { ElectrolyteTemplatesPage } from "@/src/ui/settings/ElectrolyteTemplatesPage";
import type {
  CurveQualityStatus,
  OximeNmrPeak,
  ReactionTemplate,
  StandardCurve,
  StandardCurvePoint,
  StandardCurveType,
  ThemeMode,
} from "@/src/types/domain";
import { downloadText, standardCurvesToCsv } from "@/src/utils/export";
import { saveOrShareFile } from "@/src/platform/fileExport";
import { formatCompact, formatNumber, parseOptionalNumber } from "@/src/utils/format";
import { createId } from "@/src/utils/id";

import { readFeRangeThreshold, saveFeRangeThreshold } from "@/src/features/experiments/reliability";

type LabApi = ReturnType<typeof useElectroLab>;

function TextRow({
  label,
  value,
  placeholder,
  suggestions,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  suggestions?: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="form-row">
      <span className="form-label">{label}</span>
      <span className="form-control">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          list="catalyst-suggestions"
          type="text"
        />
        <datalist id="catalyst-suggestions">
          {(suggestions ?? []).map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </span>
    </label>
  );
}

type CurveEditorMode = "new" | "edit" | "copy";
type CurveEditorSourceMode = "manual" | "fitted";

function CalibrationUnitRow({ type, unit, onChange }: { type: StandardCurveType; unit: string; onChange: (unit: string) => void }) {
  const [open, setOpen] = useState(false);
  const supported = CALIBRATION_UNITS[type].includes(unit);
  return <>
    <div className="form-row calibration-readonly-row">
      <span className="form-label">浓度单位</span>
      <strong>{type === "nitrite" ? <button className="form-select-button" style={{ fontSize: "inherit" }} onClick={() => setOpen(true)} aria-label="浓度单位">{unit}</button> : unit}
        {!supported ? "（不支持，请重新创建标曲）" : ""}
      </strong>
    </div>
    {open ? <SingleSelectSheet title="选择浓度单位" options={CALIBRATION_UNITS[type].map(value => ({ value, label: value }))} value={unit} onSelect={onChange} onClose={() => setOpen(false)} /> : null}
  </>;
}

function CalibrationCreationFlow({
  initialType,
  initialPeak,
  onComplete,
  onClose,
}: {
  initialType?: StandardCurveType;
  initialPeak?: OximeNmrPeak;
  onComplete: (selection: { type: StandardCurveType; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak }) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<StandardCurveType | null>(initialType ?? null);
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak | null>(initialPeak ?? null);

  if (!type) {
    return (
      <SingleSelectSheet
        title="选择标准曲线类型"
        options={[
          { value: "ammonia", label: "NH₃", description: "氨吸光度标准曲线" },
          { value: "nitrite", label: "NO₂⁻", description: "亚硝酸根吸光度标准曲线" },
          { value: "oxime", label: "环己酮肟", description: "NMR 相对积分标准曲线" },
        ]}
        value=""
        onSelect={(nextType) => {
          setType(nextType as StandardCurveType);
          return false;
        }}
        onClose={onClose}
      />
    );
  }

  if (type === "oxime" && !oximeNmrPeak) {
    return (
      <SingleSelectSheet
        title="选择 NMR 峰位"
        options={[
          { value: "1.35", label: "1.35 ppm", description: "建立 1.35 ppm 峰位的独立标曲版本" },
          { value: "1.95", label: "1.95 ppm", description: "建立 1.95 ppm 峰位的独立标曲版本" },
        ]}
        value=""
        onSelect={(peak) => {
          setOximeNmrPeak(peak as OximeNmrPeak);
          return false;
        }}
        onClose={onClose}
      />
    );
  }

  return (
    <SingleSelectSheet
      title="创建方式"
      options={[
        { value: "manual", label: "手动输入参数", description: "输入斜率 k 与截距 b" },
        { value: "fitted", label: "标准点拟合", description: "输入标准点，自动计算 k、b 与 R²" },
      ]}
      value=""
      onSelect={(sourceMode) => {
        onComplete({ type, sourceMode: sourceMode as CurveEditorSourceMode, oximeNmrPeak: oximeNmrPeak ?? undefined });
        return false;
      }}
      onClose={onClose}
    />
  );
}

interface CurvePointDraft {
  id: string;
  concentration: number | null;
  signal: number | null;
  isBlank?: boolean;
}

function curveTypeHelp(type: StandardCurveType) {
  if (type === "ammonia") {
    return {
      analyte: "NH₃-N",
      signalType: "absorbance" as const,
      unit: "mg-N/L",
      x: "氨标准溶液浓度",
      y: "氨显色吸光度",
      symbol: "A",
    };
  }
  if (type === "nitrite") {
    return {
      analyte: "NO₂⁻-N",
      signalType: "absorbance" as const,
      unit: "mg-N/L",
      x: "亚硝酸根标准溶液浓度",
      y: "亚硝酸根显色吸光度",
      symbol: "A",
    };
  }
  return {
    analyte: "Cyclohexanone oxime",
    signalType: "nmrRatio" as const,
    unit: "mmol/L",
    x: "环己酮肟浓度",
    y: "NMR 相对积分面积",
    symbol: "I",
  };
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

interface CalibrationGroup { type: StandardCurveType; peak?: OximeNmrPeak }
const calibrationGroups: CalibrationGroup[] = [
  { type: "ammonia" }, { type: "nitrite" }, { type: "oxime", peak: "1.35" }, { type: "oxime", peak: "1.95" },
];
function calibrationGroupLabel(group: CalibrationGroup) {
  return `${curveTypeLabel(group.type)}${group.peak ? ` · ${group.peak} ppm` : ""}`;
}

function StandardCurveManagerPage({ lab, onBack, onToast, initialType, initialPeak }: {
  lab: LabApi; onBack: () => void; onToast: (message: string) => void;
  initialType?: StandardCurveType; initialPeak?: OximeNmrPeak;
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
  if (editor) return <StandardCurveEditorPage lab={lab} type={editor.type} sourceCurve={editor.curve} mode={editor.mode}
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

export function StandardCurveEditorPage(props: {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
  initialOximeNmrPeak?: OximeNmrPeak;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  if (props.sourceMode === "manual") return <ManualStandardCurveEditorPage {...props} />;
  return <FittedStandardCurveEditorPage {...props} />;
}

function ManualStandardCurveEditorPage({
  lab,
  type,
  sourceCurve,
  mode,
  initialOximeNmrPeak,
  onBack,
  onToast,
}: {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
  initialOximeNmrPeak?: OximeNmrPeak;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  const normalizedSource = sourceCurve ? curveForDisplay(sourceCurve) : null;
  const help = curveTypeHelp(type);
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

function FittedStandardCurveEditorPage({
  lab,
  type,
  sourceCurve,
  mode,
  initialOximeNmrPeak,
  onBack,
  onToast,
}: {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
  initialOximeNmrPeak?: OximeNmrPeak;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  const normalizedSource = sourceCurve ? curveForDisplay(sourceCurve) : null;
  const help = curveTypeHelp(type);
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

function substrateLabel(template: ReactionTemplate) {
  return template.substrate === "NO3-" ? "NO₃⁻" : "NO₂⁻";
}

function productLabel(template: ReactionTemplate) {
  return template.product === "ammonia" ? "NH₃" : "环己酮肟";
}

function TemplateDetailPage({
  lab,
  template,
  onClose,
  onToast,
}: {
  lab: LabApi;
  template: ReactionTemplate;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const [dilutionFactor, setDilutionFactor] = useState<number | null>(template.dilutionFactor);
  const [volumeMl, setVolumeMl] = useState<number | null>(template.electrolyteVolumeMl);
  const [areaCm2, setAreaCm2] = useState<number | null>(template.electrodeAreaCm2);
  const [voltageReference, setVoltageReference] = useState(template.voltageReference);
  const [feRangeThreshold, setFeRangeThreshold] = useState<number | null>(readFeRangeThreshold);
  const [nitriteDilutionFactor, setNitriteDilutionFactor] = useState<number | null>(template.nitriteByproductDilutionFactor ?? 1);

  async function save() {
    if (
      dilutionFactor === null ||
      volumeMl === null ||
      areaCm2 === null || feRangeThreshold === null || !Number.isFinite(feRangeThreshold) || feRangeThreshold < 0
    ) {
      onToast("请补全模板参数");
      return;
    }
    const response = await lab.updateTemplateSettings({
      templateId: template.id,
      templatePatch: {
        dilutionFactor,
        electrolyteVolumeMl: volumeMl,
          electrodeAreaCm2: areaCm2,
          voltageReference: voltageReference.trim() || template.voltageReference,
          replicateRsdWarningPercent: template.replicateRsdWarningPercent,
          nitriteByproductDilutionFactor:
            template.id === "no3-to-nh3" ? nitriteDilutionFactor ?? template.nitriteByproductDilutionFactor ?? 1 : undefined,
        },
    });
    onToast(response.message);
    if (response.ok) { if (!saveFeRangeThreshold(feRangeThreshold)) onToast("模板已保存，但 FE 极差偏好未能保存"); onClose(); }
  }

  return (
    <main className="stack settings-template-detail">
      <SettingsSubpageHeader title={template.shortName} onBack={onClose} backKind="editor" />
      <section className="card settings-detail-section electrolyte-template-intro">
        <h2 className="card-title">反应定义</h2>
        <div className="detail-list">
          <span>反应物</span><strong>{substrateLabel(template)}</strong>
          <span>产物</span><strong>{productLabel(template)}</strong>
          <span>主产物</span><strong>{productLabel(template)}</strong>
          <span>副产物检测</span><strong>{template.id === "no3-to-nh3" ? "NO₂⁻（可选）" : template.product === "oxime" ? "NH₃（可选）" : "无"}</strong>
          <span data-readonly-electron-definition>电子转移数</span><strong>{productLabel(template)} n = {template.electronNumber}</strong>
          {template.id === "no3-to-nh3" ? <><span>副产物电子数</span><strong>NO₂⁻ n = 2</strong></> : null}
          {template.product === "oxime" ? <><span>副产物电子数</span><strong>NH₃ n = {template.substrate === "NO2-" ? 6 : 8}</strong></> : null}
        </div>
        <details className="template-parameter-help"><summary>反应定义说明</summary><p className="muted-copy">电子数由反应定义固定，只读且继续参与计算与历史参数快照。</p></details>
      </section>
      <section className="card settings-detail-section">
        <h2 className="card-title">默认高级参数</h2>
        <p className="muted-copy">保存后只影响以后新建实验；当前草稿和历史记录保持原值。</p>
        <div className="form-list editor-form">
          <NumericRow label="稀释倍数" value={dilutionFactor} placeholder="500" onChange={setDilutionFactor} />
          {template.id === "no3-to-nh3" ? (
            <NumericRow label="NO₂⁻默认稀释倍数" value={nitriteDilutionFactor} placeholder="1" onChange={setNitriteDilutionFactor} />
          ) : null}
          <NumericRow label="体积" value={volumeMl} unit="mL" placeholder="30" onChange={setVolumeMl} />
          <NumericRow label="面积" value={areaCm2} unit="cm²" placeholder="1" onChange={setAreaCm2} />
          <NumericRow label="最大 FE 极差" value={feRangeThreshold} unit="个百分点" placeholder="2.00" onChange={setFeRangeThreshold} />
          <details className="template-parameter-help"><summary>FE 极差说明</summary><p className="muted-copy">适用于所有检测平行。初始值 2.00 个百分点是产品默认值，可按实验要求调整，并非通用科学标准；旧 RSD 偏好保留但不参与新判定。</p></details>
          <label className="form-row">
            <span className="form-label">电压参比</span>
            <span className="form-control">
              <input
                value={voltageReference}
                onChange={(event) => setVoltageReference(event.target.value)}
                placeholder="V vs. RHE"
                type="text"
              />
            </span>
          </label>
        </div>
        <div className="confirm-actions">
          <button className="secondary-button" onClick={onClose}>取消</button>
          <button className="primary-button" onClick={save}>
          保存模板参数
          </button>
        </div>
      </section>
    </main>
  );
}

export function SettingsPageContent({
  lab,
  onToast,
  installAvailable,
  installed,
  online,
  onInstall,
  managementContext,
  onReturnCalculate,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  installAvailable: boolean;
  installed: boolean;
  online: boolean;
  onInstall: () => void;
  managementContext?: CalculateManagementContext;
  onReturnCalculate?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmAction, setConfirmAction] = useState<{ kind: "restore-template"; template: ReactionTemplate } | { kind: "reset-ui" } | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const {
    section: settingsSection,
    editingTemplate,
    showCurveManager,
    backupPreview,
    backupValidationMessage,
    openTemplateEditor,
    closeTemplateEditor,
    openCurveManager,
    closeCurveManager,
    setBackupPreview,
    setBackupValidationMessage,
    clearBackupUi,
    openSection,
    backHome: settingsBackHome,
  } = useSettingsPageState();
  const section = managementContext?.kind ?? settingsSection;
  const backHome = managementContext ? onReturnCalculate ?? settingsBackHome : settingsBackHome;
  const activeRecords = lab.records.filter((record) => !record.deletedAt);


  async function importJson(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const validation = validateBackup(JSON.parse(text));
      if (!validation.ok || !validation.payload) {
        setBackupValidationMessage(validation.errors.join("；") || "JSON 备份校验失败");
        return;
      }
      setBackupValidationMessage(validation.warnings.length ? `校验通过，但有提示：${validation.warnings.join("；")}` : null);
      setBackupPreview(validation.payload);
    } catch {
      setBackupValidationMessage("无法读取备份：请确认选择的是本应用导出的有效 JSON 文件");
    }
  }

  async function exportJson() {
    try {
      const backup = await deliverBackup(lab.createBackup, (value) => JSON.stringify(value, null, 2), (value, content) => saveOrShareFile({
        filename: `electro-lab-backup-${value.createdAt.slice(0, 10)}.json`,
        content,
        mimeType: "application/json;charset=utf-8",
        dialogTitle: "保存或分享完整备份",
      }));
      const summary = summarizeBackup(backup);
      onToast(`备份已导出：${summary.experiments} 条实验，${summary.standardCurves} 条标曲`);
    } catch {
      onToast("备份导出失败，请重试");
    }
  }

  async function restoreBackup() {
    if (!backupPreview || lab.isRestoreInProgress) return;
    try {
      const report = await lab.importBackup(backupPreview);
      setConfirmRestore(false);
      clearBackupUi();
      if (fileRef.current) fileRef.current.value = "";
      onToast(`恢复完成：${report.records} 条实验记录`);
    } catch (error) {
      setConfirmRestore(false);
      if (error instanceof BackupRestoreError) {
        onToast(error.message);
      } else {
        onToast("恢复失败，请检查备份文件和本地存储状态");
      }
    }
  }

  if (showCurveManager || managementContext?.kind === "curves") {
    return <StandardCurveManagerPage lab={lab} onBack={managementContext ? backHome : closeCurveManager} onToast={onToast} initialType={managementContext?.kind === "curves" ? managementContext.analyte : undefined} initialPeak={managementContext?.kind === "curves" ? managementContext.peak : undefined} />;
  }

  if (editingTemplate) {
    return <TemplateDetailPage lab={lab} template={editingTemplate} onClose={closeTemplateEditor} onToast={onToast} />;
  }

  return (
    <main className="stack">
      {section === "home" ? (
        <>
          <div className="topbar page-header app-topbar"><h1 className="page-title">设置</h1></div>
          <div className="settings-home-groups">
            <section className="settings-list-group"><h2>实验与计算</h2><div className="settings-list-surface">
              <button onClick={() => openSection("templates")}><SettingsRow icon={<FlaskConical size={20} />} title="反应模板" detail="配置各反应的默认高级参数" /></button>
              <button onClick={openCurveManager}><SettingsRow icon={<LineChartIcon size={20} />} title="标准曲线" detail="管理 NH₃、NO₂⁻、Oxime 定量曲线" /></button>
              <button onClick={() => openSection("electrolytes")}><SettingsRow icon={<FlaskConical size={20} />} title="电解液母版" detail="按反应独立管理常用条件" /></button>
            </div></section>
            <section className="settings-list-group"><h2>数据</h2><div className="settings-list-surface"><button onClick={() => openSection("data")}><SettingsRow icon={<DatabaseBackup size={20} />} title="数据管理" detail="备份、恢复、导出与回收站" /></button></div></section>
            <section className="settings-list-group"><h2>高级</h2><div className="settings-list-surface"><button onClick={() => openSection("advanced")}><SettingsRow icon={<SlidersHorizontal size={20} />} title="高级设置" detail="显示、默认参数与界面恢复" /></button><button onClick={() => openSection("diagnostics")}><SettingsRow icon={<Info size={20} />} title="诊断信息" detail="构建、平台与数据版本" /></button></div></section>
            <section className="settings-list-group"><h2>关于</h2><div className="settings-list-surface"><button onClick={() => openSection("about")}><SettingsRow icon={<Info size={20} />} title="应用信息" detail="版本、存储与应用说明" /></button></div></section>
          </div>
        </>
      ) : null}

      {section === "templates" ? <><SettingsSubpageHeader title="反应模板" onBack={backHome} /><section className="settings-list-surface settings-template-list">{lab.templates.map((template) => <button key={template.id} aria-current={managementContext?.kind === "templates" && managementContext.reactionId === template.id ? "true" : undefined} onClick={() => openTemplateEditor(template)}><SettingsRow icon={<FlaskConical size={20} />} title={template.shortName} detail={`主产物 ${productLabel(template)}${template.id === "no3-to-nh3" ? " · 可选 NO₂⁻检测" : template.product === "oxime" ? " · 可选 NH₃ 检测" : ""}`} /></button>)}</section></> : null}

      {section === "electrolytes" ? (
        <ElectrolyteTemplatesPage
          ownerId={managementContext?.kind === "electrolytes" ? managementContext.reactionId : undefined}
          electrolyteTemplates={lab.electrolyteTemplates}
          onUpdateTemplates={lab.updateElectrolyteTemplates}
          onRestoreDefaults={lab.restoreDefaultElectrolyteTemplates}
          onBack={backHome}
          onToast={onToast}
        />
      ) : null}

      {section === "data" ? <><SettingsSubpageHeader title="数据管理" onBack={backHome} /><section className="settings-list-surface">
        <button onClick={exportJson}><SettingsRow icon={<DatabaseBackup size={20} />} title="创建完整备份" detail="包含记录、模板、标曲、修订与回收站" /></button>
        <button onClick={() => fileRef.current?.click()}><SettingsRow icon={<Download size={20} />} title="从备份文件恢复" detail="校验并确认后替换当前本地数据" /></button>
        <button onClick={() => onToast("请在“实验记录”页使用导出按钮选择当前结果或全部记录")}><SettingsRow icon={<FileDown size={20} />} title="导出实验记录" detail={`前往记录页导出当前结果或全部 ${activeRecords.length} 条记录`} action={<span className="status-chip subtle">记录页</span>} /></button>
        <button onClick={() => onToast("请在“实验记录”页右上角打开现有回收站")}><SettingsRow icon={<Trash2 size={20} />} title="回收站" detail={`${lab.records.filter((record) => record.deletedAt).length} 条已删除记录 · 复用实验记录页回收站`} action={<span className="status-chip subtle">记录页</span>} /></button>
      </section><section className="card settings-detail-section"><h2 className="card-title">存储信息</h2><div className="detail-list"><span>实验记录</span><strong>{lab.records.length} 条</strong><span>反应模板</span><strong>{lab.templates.length} 个</strong><span>标准曲线</span><strong>{lab.curves.length} 条</strong><span>数据库版本</span><strong>Dexie v{DATABASE_VERSION}</strong><span>存储位置</span><strong>本机离线数据库</strong></div></section>
        <input ref={fileRef} hidden type="file" accept="application/json,.json" onChange={(event) => importJson(event.target.files?.[0])} />
      </> : null}

      {section === "advanced" ? <><SettingsSubpageHeader title="高级设置" onBack={backHome} /><section className="settings-list-group"><h2>显示</h2><div className="settings-list-surface">
        <SettingsRow icon={<Sun size={20} />} title="主题模式" detail={lab.theme === "system" ? "跟随系统" : lab.theme === "dark" ? "深色" : "浅色"} action={<button className="status-chip" onClick={() => lab.setTheme(nextTheme(lab.theme))}>切换</button>} />
        {!isNativeRuntime() && installAvailable && !installed ? <SettingsRow icon={<Smartphone size={20} />} title="安装到手机" detail="可安装为离线 PWA" action={<button className="status-chip" onClick={onInstall}>安装</button>} /> : null}
      </div></section><section className="settings-list-group"><h2>默认参数</h2><div className="settings-list-surface">
        {lab.templates.map((template) => <button key={template.id} onClick={() => setConfirmAction({ kind: "restore-template", template })}><SettingsRow icon={<RotateCcw size={20} />} title={template.shortName} /></button>)}
      </div></section><section className="settings-list-group"><h2>界面与恢复</h2><div className="settings-list-surface">
        <button onClick={() => setConfirmAction({ kind: "reset-ui" })}><SettingsRow icon={<RotateCcw size={20} />} title="重置界面偏好" detail="仅重置筛选、排序、主题等 UI 状态" /></button>
      </div></section></> : null}

      {section === "diagnostics" ? <><SettingsSubpageHeader title="诊断信息" onBack={backHome} /><section className="card settings-detail-section"><div className="detail-list">
        <span>应用版本</span><strong>{APP_VERSION}</strong>
        <span>versionCode</span><strong>{APP_VERSION_CODE}</strong>
        <span>Build ID</span><strong>{BUILD_ID}</strong>
        <span>Git commit</span><strong>{COMMIT_SHA}</strong>
        <span>工作区状态</span><strong>{BUILD_DIRTY ? "dirty" : "clean"}</strong>
        <span>构建时间</span><strong>{BUILD_TIME}</strong>
        <span>计算版本</span><strong>{AMMONIA_CALCULATION_VERSION} / {OXIME_CALCULATION_VERSION}</strong>
        <span>记录 Schema</span><strong>{EXPERIMENT_RECORD_SCHEMA_VERSION}</strong>
        <span>数据库</span><strong>Dexie v{DATABASE_VERSION}</strong>
        <span>数据存储</span><strong>本机 IndexedDB</strong>
        <span>平台</span><strong>{getRuntimePlatform() === "android" ? "Android / Capacitor" : "Web / PWA"}</strong>
        <span>网络</span><strong>{online ? "Online" : "Offline"}</strong>
      </div></section></> : null}

      {section === "about" ? <><SettingsSubpageHeader title="应用信息" onBack={backHome} /><section className="settings-list-surface">
        <SettingsRow icon={<Info size={20} />} title="版本" detail={`${APP_VERSION} · ${APP_VERSION_CODE}`} action={<span />} />
        <SettingsRow icon={<HardDrive size={20} />} title="数据存储" detail="实验数据保存在本机 IndexedDB，可离线使用" action={<span />} />
        <SettingsRow icon={<LineChartIcon size={20} />} title="更新说明" detail="当前版本变更：设置页信息架构与计算快捷入口优化" action={<span />} />
        <SettingsRow icon={<Info size={20} />} title="开源许可" detail="第三方开源依赖许可；依赖遵循各自许可证" action={<span />} />
      </section></> : null}
      {backupValidationMessage ? (
        <BottomSheet title="备份校验提示" onClose={() => setBackupValidationMessage(null)}>
          <p className="muted-copy">{backupValidationMessage}</p>
          <button className="secondary-button" onClick={() => setBackupValidationMessage(null)}>关闭</button>
        </BottomSheet>
      ) : null}
      {backupPreview && !confirmRestore ? (
        <BottomSheet title="预览 JSON 备份" onClose={() => setBackupPreview(null)}>
          <div className="saved-record-summary">
            <strong>{backupPreview.createdAt.slice(0, 19).replace("T", " ")} · {backupPreview.appVersion}</strong>
            <span>数据库 v{backupPreview.databaseVersion} · buildId {backupPreview.buildId}</span>
            <span>实验记录 {backupPreview.data.experiments.length} 条 · 标准曲线 {backupPreview.data.standardCurves.length} 条 · 修订记录 {backupPreview.data.experimentRevisions.length} 条</span>
          </div>
          <div className="confirm-actions">
            <button className="secondary-button" onClick={() => setBackupPreview(null)}>取消</button>
            <button className="primary-button" onClick={() => setConfirmRestore(true)}>恢复此备份</button>
          </div>
          <p className="muted-copy">恢复采用 Replace 策略，不合并、不去重。确认后会在单一事务中替换当前本地用户数据。</p>
        </BottomSheet>
      ) : null}
      {confirmRestore ? <ConfirmSheet title="恢复备份？" message="这会用所选备份替换当前本地数据。数据库写入失败会回滚；设置或后续同步失败会尝试补偿，并明确提示结果。" confirmText="确认恢复" busy={lab.isRestoreInProgress} danger onCancel={() => setConfirmRestore(false)} onConfirm={restoreBackup} /> : null}
      {confirmAction ? (
        <ConfirmSheet
          title={confirmAction.kind === "reset-ui" ? "重置界面偏好？" : `恢复 ${confirmAction.template.shortName} 默认参数？`}
          message={confirmAction.kind === "reset-ui"
            ? "仅清除筛选、排序、主题等界面偏好；实验记录、模板参数、标准曲线和修订不会被删除。"
            : "只恢复该模板以后新建实验使用的默认参数；标准曲线、当前草稿和历史数据保持不变。"}
          confirmText="确认恢复"
          danger
          onCancel={() => setConfirmAction(null)}
          onConfirm={async () => {
            const response = confirmAction.kind === "reset-ui"
              ? lab.resetUiPreferences()
              : await lab.restoreTemplateDefaults(confirmAction.template.id);
            setConfirmAction(null);
            onToast(response.message);
          }}
        />
      ) : null}
    </main>
  );
}

function nextTheme(theme: ThemeMode): ThemeMode {
  if (theme === "system") return "light";
  if (theme === "light") return "dark";
  return "system";
}
