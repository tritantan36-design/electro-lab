"use client";

import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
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
  curveEquationLabel,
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
  curveTypeOrder,
  resolveCalculationCurve,
  nextCurveVersion,
  normalizeStandardCurve,
  oximeNmrPeakForCurve,
} from "@/src/features/standardCurves/curves";
import {
  curveInterceptUnit,
  curveReferencedCount,
  curveSlopeUnit,
  prepareEditedCurve,
} from "@/src/features/standardCurves/lifecycle";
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
import { formatCompact, formatDateTime, formatNumber, parseOptionalNumber } from "@/src/utils/format";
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

function CalibrationCreationFlow({
  initialType,
  onComplete,
  onClose,
}: {
  initialType?: StandardCurveType;
  onComplete: (selection: { type: StandardCurveType; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak }) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<StandardCurveType | null>(initialType ?? null);
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak | null>(null);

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
        { value: "fitted", label: "标准点拟合", description: "输入浓度-信号数据点，自动计算 k、b 与 R²" },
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
    symbol: "Irelative",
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

function formatCurveEquation(curve: Pick<StandardCurve, "type" | "slope" | "intercept">) {
  const type = curve.type ?? "ammonia";
  const symbol = curveEquationLabel(type);
  const sign = curve.intercept >= 0 ? "+" : "-";
  return `${symbol} = ${formatCompact(curve.slope, 5)}C ${sign} ${formatCompact(Math.abs(curve.intercept), 5)}`;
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
    isBlank: point.isBlank,
  }));
}

function fitForDisplay(points: CurvePointDraft[], rSquaredWarningThreshold?: number): CurveFitResult {
  return linearRegression(points, { rSquaredWarningThreshold });
}

function StandardCurveManagerPage({
  lab,
  onBack,
  onToast,
  initialType,
  initialPeak,
}: {
  lab: LabApi;
  onBack: () => void;
  onToast: (message: string) => void;
  initialType?: StandardCurveType;
  initialPeak?: OximeNmrPeak;
}) {
  const [selectedType, setSelectedType] = useState<StandardCurveType | null>(initialType ?? null);
  const [editor, setEditor] = useState<{ type: StandardCurveType; curve?: StandardCurve; mode: CurveEditorMode; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak } | null>(null);
  const [showCreationFlow, setShowCreationFlow] = useState(false);
  useBackLayer("secondary", onBack, !editor && !selectedType);

  if (editor) {
    return (
      <StandardCurveEditorPage
        lab={lab}
        type={editor.type}
        sourceCurve={editor.curve}
        mode={editor.mode}
        sourceMode={editor.sourceMode}
        initialOximeNmrPeak={editor.oximeNmrPeak}
        onBack={() => setEditor(null)}
        onToast={onToast}
      />
    );
  }

  if (selectedType) {
    return (
      <StandardCurveTypePage
        lab={lab}
        type={selectedType}
        onBack={initialType ? onBack : () => setSelectedType(null)}
        peak={initialPeak}
        onToast={onToast}
      />
    );
  }

  return (
    <main className="stack">
      <div className="topbar page-header detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">标准曲线管理</h1>
        <button
          className="icon-button small"
          onClick={() => downloadText("standard-curves.csv", standardCurvesToCsv(lab.curves), "text/csv;charset=utf-8")}
          aria-label="导出标曲"
        >
          <FileDown size={19} />
        </button>
      </div>
      <details className="card curve-rule-disclosure">
        <summary><Info size={17} />坐标与计算规则</summary>
        <p className="muted-copy">
          信号 = k × 浓度 + b；浓度 =（信号 − b）÷ k。每条实验记录保存实际使用的标曲快照，切换当前标曲不会改变历史实验。
        </p>
      </details>
      <section className="curve-type-list">
        {curveTypeOrder.map((type) => {
          const sameType = lab.curves.map(normalizeStandardCurve).filter((curve) => curve.type === type);
          const currentCurves = sameType.filter((curve) => curve.isDefault);
          const curve = resolveCalculationCurve(lab.curves, type);
          const oximeCurves = type === "oxime"
            ? (["1.35", "1.95"] as OximeNmrPeak[]).flatMap((peak) => { const item = resolveCalculationCurve(lab.curves, "oxime", undefined, peak); return item ? [item] : []; })
            : [];
          const pastCount = Math.max(0, sameType.length - currentCurves.length);
          return (
            <button key={type} className="curve-type-card curve-manager-type-card" onClick={() => setSelectedType(type)}>
              <span>
                <strong>{curveTypeLabel(type)}</strong>
                {type === "oxime" ? oximeCurves.length ? oximeCurves.map((item) => (
                  <span key={item.id} className="curve-type-calibration-line">
                    <em>当前 · {item.oximeNmrPeak} ppm · v{item.version}</em>
                    <code>{formatCurveEquation(item)}</code>
                  </span>
                )) : <em>暂无当前标曲</em> : curve ? (
                  <>
                    <em>当前 · v{curve.version}</em>
                    <code>{formatCurveEquation(curve)}</code>
                  </>
                ) : <em>暂无当前标曲</em>}
                <small>{pastCount ? `${pastCount} 个以往标曲` : "暂无以往标曲"}</small>
              </span>
              <ChevronRight size={18} className="muted-icon" />
            </button>
          );
        })}
      </section>
      <button className="primary-button curve-create-primary curve-manager-create-primary" onClick={() => setShowCreationFlow(true)}>
        <Plus size={18} />
        新建标准曲线
      </button>
      {showCreationFlow ? (
        <CalibrationCreationFlow
          onComplete={(selection) => {
            setShowCreationFlow(false);
            setEditor({ ...selection, mode: "new" });
          }}
          onClose={() => setShowCreationFlow(false)}
        />
      ) : null}
    </main>
  );
}

function StandardCurveTypePage({
  lab,
  type,
  onBack,
  onToast,
  peak,
}: {
  lab: LabApi;
  type: StandardCurveType;
  onBack: () => void;
  onToast: (message: string) => void;
  peak?: OximeNmrPeak;
}) {
  const curves = lab.curves.map(normalizeStandardCurve).filter((curve) => curve.type === type && (!peak || oximeNmrPeakForCurve(curve) === peak));
  useBackLayer("secondary", onBack);
  const currentCurves = curves.filter((curve) => curve.isDefault);
  const pastCurves = curves
    .filter((curve) => !curve.isDefault)
    .sort((left, right) => (right.version ?? 0) - (left.version ?? 0));
  const help = curveTypeHelp(type);

  async function setDefault(curve: StandardCurve) {
    if (curve.qualityStatus === "warning") onToast("该标曲存在质量提醒，已继续设置默认");
    const response = await lab.setDefaultStandardCurve(curve.id);
    onToast(response.message);
  }

  function curveCard(curve: StandardCurve, current: boolean) {
    const quality = qualityMeta(curve.qualityStatus);
    // A few older fitted curves predate sourceType. Keep their persisted points
    // traceable instead of misrepresenting them as manually entered curves.
    const hasFittedSource = curve.sourceType === "fitted" || Boolean(curve.points?.length);
    const standardPoints = hasFittedSource ? curve.points ?? [] : [];
    const duplicateConcentrations = new Set(
      standardPoints
        .filter((point) => standardPoints.filter((candidate) => candidate.concentration === point.concentration).length > 1)
        .map((point) => point.id),
    );
    return (
      <article className="curve-card compact-calibration-card" key={curve.id}>
        <div className="curve-card-head">
          <strong>{curve.oximeNmrPeak ? `${curve.oximeNmrPeak} ppm · ` : ""}v{curve.version ?? "旧版本"}</strong>
          {current ? <span className="status-chip">当前</span> : null}
        </div>
        <div className="curve-core-formula">
          <span>公式</span>
          <code>{formatCurveEquation(curve)}</code>
        </div>
        <div className="curve-quality-row">
          <span>R² <strong>{formatOptional(curve.rSquared, 5)}</strong></span>
          <span>范围 <strong>{formatOptional(curve.validMin, 4)}–{formatOptional(curve.validMax, 4)} {curve.concentrationUnit}</strong></span>
        </div>
        <details className="curve-detail-disclosure">
          <summary>标曲详情</summary>
          <div className="curve-detail-children">
            <details className="curve-source-disclosure">
              <summary>数据来源</summary>
              {hasFittedSource && standardPoints.length ? (
                <>
                  <div className="curve-source-summary">
                    <strong>标准点拟合</strong>
                    <em>共 {standardPoints.length} 个标准点 · 拟合方式：线性回归</em>
                  </div>
                  <div className="curve-point-data-table" role="table" aria-label="标准点数据">
                    <div className="curve-point-data-header" role="row">
                      <span role="columnheader">序号</span>
                      <span role="columnheader">浓度</span>
                      <span role="columnheader">信号值</span>
                    </div>
                    {standardPoints.map((point, index) => (
                      <div className="curve-point-data-row" role="row" key={point.id}>
                        <span role="cell">{index + 1}</span>
                        <span role="cell">
                          {formatOptional(point.concentration, 5)} <small>{curve.concentrationUnit}</small>
                          {point.isBlank ? <i className="curve-point-tag">空白点</i> : null}
                          {duplicateConcentrations.has(point.id) ? <i className="curve-point-tag">重复浓度</i> : null}
                        </span>
                        <span role="cell">{formatOptional(point.signal, 5)} <small>{curve.signalUnit ?? curveSignalLabel(type)}</small></span>
                      </div>
                    ))}
                  </div>
                </>
              ) : hasFittedSource ? (
                <div className="curve-source-note">
                  <strong>标准点拟合</strong>
                  <em>该标曲未保存原始标准点数据</em>
                </div>
              ) : (
                <div className="curve-source-note">
                  <strong>手动输入参数</strong>
                  <em>该标曲未记录原始标准点</em>
                </div>
              )}
            </details>
            <details className="curve-basic-disclosure">
              <summary>基础信息</summary>
              <div className="curve-detail-grid">
                <span>标曲名称</span><strong>{curve.name}</strong>
                <span>创建方式</span><strong>{hasFittedSource ? "标准点拟合" : "手动输入参数"}</strong>
                <span>信号单位</span><strong>{curve.signalUnit ?? curveSignalLabel(type)}</strong>
                <span>建立日期</span><strong>{formatDateTime(curve.establishedAt ?? curve.createdAt)}</strong>
                <span>质量状态</span><strong>{quality.text}</strong>
                {curve.note ? <><span>备注</span><strong>{curve.note}</strong></> : null}
              </div>
              {curve.qualityFlags?.length ? <p className="curve-detail-note">{curve.qualityFlags.join("；")}</p> : null}
            </details>
          </div>
        </details>
        {!current ? <button className="secondary-button compact curve-switch-button" onClick={() => void setDefault(curve)}>设为当前</button> : null}
      </article>
    );
  }

  return (
    <main className="stack">
      <div className="topbar page-header detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">{curveTypeLabel(type)}{peak ? ` · ${peak} ppm` : ""}</h1>
        <span className="topbar-spacer" />
      </div>
      <details className="card curve-rule-disclosure">
        <summary><Info size={17} />坐标与计算规则</summary>
        <div className="detail-list">
          <span>横轴</span><strong>{help.x} / {help.unit}</strong>
          <span>纵轴</span><strong>{help.y} / {curveSignalLabel(type)}</strong>
          <span>反算</span><strong>浓度 =（信号 − b）÷ k</strong>
        </div>
      </details>
      <section className="curve-management-section">
        <div className="section-heading-row">
          <div><span className="section-eyebrow">后续新实验使用</span><h2 className="card-title">当前标曲</h2></div>
          <button className="secondary-button compact" disabled={!pastCurves.length} onClick={() => document.getElementById("past-calibrations")?.scrollIntoView({ behavior: "smooth" })}>更换当前标曲</button>
        </div>
        <div className="curve-list">
          {currentCurves.length ? currentCurves.map((curve) => curveCard(curve, true)) : <p className="empty-state">暂无当前标曲。</p>}
        </div>
      </section>
      <section className="curve-management-section" id="past-calibrations">
        <div className="section-heading-row">
          <div><span className="section-eyebrow">可随时切换</span><h2 className="card-title">以往标曲</h2></div>
          <span className="count-chip">{pastCurves.length}</span>
        </div>
        <div className="curve-list">
          {pastCurves.length ? pastCurves.map((curve) => curveCard(curve, false)) : <p className="empty-state">暂无以往标曲。</p>}
        </div>
      </section>
    </main>
  );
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
  const normalizedSource = sourceCurve ? normalizeStandardCurve(sourceCurve) : null;
  useBackLayer("editor", onBack);
  const help = curveTypeHelp(type);
  const referencedCount = normalizedSource ? curveReferencedCount(normalizedSource, lab.records) : 0;
  const referenced = referencedCount > 0;
  const now = new Date().toISOString();
  const [name, setName] = useState(
    mode === "new" || !normalizedSource
      ? `${curveTypeLabel(type)} · ${new Date().toISOString().slice(0, 7)}`
      : mode === "copy"
        ? `${normalizedSource.name}-manual-v${nextCurveVersion(lab.curves, type)}`
        : normalizedSource.name,
  );
  const [unit, setUnit] = useState(normalizedSource?.concentrationUnit ?? help.unit);
  const [note, setNote] = useState(normalizedSource?.note ?? "");
  const [establishedAt, setEstablishedAt] = useState((normalizedSource?.establishedAt ?? normalizedSource?.createdAt ?? now).slice(0, 10));
  const [slope, setSlope] = useState<number | null>(normalizedSource?.slope ?? null);
  const [intercept, setIntercept] = useState<number | null>(normalizedSource?.intercept ?? 0);
  const [rSquared, setRSquared] = useState<number | null>(normalizedSource?.rSquared ?? null);
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak>(
    normalizedSource ? oximeNmrPeakForCurve(normalizedSource) ?? "1.35" : initialOximeNmrPeak ?? "1.35",
  );
  const [validMin, setValidMin] = useState<number | null>(normalizedSource?.validMin ?? null);
  const [validMax, setValidMax] = useState<number | null>(normalizedSource?.validMax ?? null);
  const [setAsDefault, setSetAsDefault] = useState(mode !== "edit" || Boolean(normalizedSource?.isDefault));
  const [confirmCreateVersion, setConfirmCreateVersion] = useState(false);
  const canSave = Boolean(name.trim()) && Boolean(establishedAt) && slope !== null && intercept !== null && Number.isFinite(slope) && Number.isFinite(intercept) && Math.abs(slope) > 1e-12;

  async function save(confirmedVersion = false) {
    if (referenced && mode === "edit" && !confirmedVersion) {
      setConfirmCreateVersion(true);
      return;
    }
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
    const shouldCreateVersion = mode === "new" || mode === "copy" || referenced;
    const base = normalizedSource;
    const draftCurve: StandardCurve = {
      id: shouldCreateVersion ? createId("curve") : base?.id ?? createId("curve"),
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
      parentCurveId: shouldCreateVersion ? base?.id : base?.parentCurveId,
      isDefault: setAsDefault,
      isActive: true,
      version: shouldCreateVersion ? nextCurveVersion(lab.curves, type) : base?.version ?? 1,
      createdAt: shouldCreateVersion ? now : base?.createdAt ?? now,
      updatedAt: now,
      establishedAt: new Date(`${establishedAt}T00:00:00.000`).toISOString(),
      archivedAt: null,
      note: note.trim() || undefined,
    };
    const curve = base && mode === "edit"
      ? prepareEditedCurve({
          source: base,
          patch: draftCurve,
          curves: lab.curves,
          referencedCount,
          now,
        }).curve
      : draftCurve;
    const response = await lab.saveStandardCurve(curve, setAsDefault);
    onToast(referenced && response.ok ? `${response.message}，已创建新版本` : response.message);
    if (response.ok) onBack();
  }

  return (
    <main className="stack">
      <div className="topbar page-header detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">{mode === "new" ? "手动新增标曲" : mode === "copy" ? "复制为手动参数标曲" : "编辑手动标曲"}</h1>
        <button className="icon-button small" onClick={() => void save()} aria-label="保存" disabled={!canSave}>
          <Check size={20} />
        </button>
      </div>
      {referenced && mode === "edit" ? (
        <section className="warning">
          <AlertTriangle size={17} />
          <span>该标曲已被历史实验引用，保存时会复制并创建新版本，旧实验不会变化。</span>
        </section>
      ) : null}
      <section className="card">
        <h2 className="card-title">基本信息</h2>
        <div className="detail-list">
          <span>标曲类型</span>
          <strong>{curveTypeLabel(type)}</strong>
          <span>方程</span>
          <strong>检测信号 = k × 浓度 + b</strong>
          <span>换算</span>
          <strong>浓度 =（检测信号 − b）÷ k</strong>
        </div>
        <div className="form-list curve-editor-form">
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
          <TextRow label="浓度单位" value={unit} placeholder={help.unit} onChange={setUnit} />
          <NumericRow label="斜率 k" value={slope} unit={curveSlopeUnit(type, unit || help.unit)} placeholder="0.2929" onChange={setSlope} />
          <NumericRow label="截距 b" value={intercept} unit={curveInterceptUnit(type)} allowNegative placeholder="0.0481" onChange={setIntercept} />
          <NumericRow label="R²" value={rSquared} placeholder="可选，不参与计算" onChange={setRSquared} />
          <NumericRow label="有效下限" value={validMin} allowNegative placeholder="可选" onChange={setValidMin} />
          <NumericRow label="有效上限" value={validMax} allowNegative placeholder="可选" onChange={setValidMax} />
          <TextRow label="建立日期" value={establishedAt} placeholder="2026-07-31" onChange={setEstablishedAt} />
          <TextRow label="备注" value={note} placeholder="可选" onChange={setNote} />
          {mode === "edit" ? (
            <label className="toggle-row">
              <span>
                <strong>{type === "oxime" ? `设为 ${oximeNmrPeak} ppm 当前标曲` : "设为当前标曲"}</strong>
                <em>只影响后续新实验，不改旧记录</em>
              </span>
              <input type="checkbox" checked={setAsDefault} onChange={(event) => setSetAsDefault(event.target.checked)} />
            </label>
          ) : (
            <div className="calibration-auto-current-note">
              <Check size={17} />
              <span><strong>保存后自动成为当前标曲</strong><em>原当前标曲转为以往标曲；历史实验不变</em></span>
            </div>
          )}
        </div>
      </section>
      <section className="card">
        <h2 className="card-title">来源与质量</h2>
        <div className="detail-list">
          <span>来源</span>
          <strong>手动输入斜率与截距</strong>
          <span>R²</span>
          <strong>{formatOptional(rSquared, 5)}</strong>
          <span>残差方差</span>
          <strong>未记录</strong>
          <span>原始标准点</span>
          <strong>无原始标准点</strong>
        </div>
        <p className="muted-copy">R² 仅用于标曲信息展示，不参与浓度计算；如需补录标准点，请复制并由标准点创建新版本。</p>
      </section>
      <button className="primary-button" onClick={() => void save()} disabled={!canSave}>
        保存标准曲线
      </button>
      {confirmCreateVersion ? (
        <ConfirmSheet
          title="创建标曲新版本"
          message={`该标曲已被 ${referencedCount} 条实验记录使用。为保证历史数据可追溯，本次修改将创建一个新版本，原版本保持不变。`}
          confirmText="创建新版本"
          onCancel={() => setConfirmCreateVersion(false)}
          onConfirm={() => {
            setConfirmCreateVersion(false);
            void save(true);
          }}
        />
      ) : null}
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
  useBackLayer("editor", onBack);
  const normalizedSource = sourceCurve ? normalizeStandardCurve(sourceCurve) : null;
  const help = curveTypeHelp(type);
  const referencedCount = normalizedSource ? curveReferencedCount(normalizedSource, lab.records) : 0;
  const referenced = referencedCount > 0;
  const now = new Date().toISOString();
  const [name, setName] = useState(
    mode === "new" || !normalizedSource
      ? `${curveTypeLabel(type)} · ${new Date().toISOString().slice(0, 7)}`
      : mode === "copy"
        ? `${normalizedSource.name}-v${nextCurveVersion(lab.curves, type)}`
        : normalizedSource.name,
  );
  const [unit, setUnit] = useState(normalizedSource?.concentrationUnit ?? help.unit);
  const [note, setNote] = useState(normalizedSource?.note ?? "");
  const [establishedAt, setEstablishedAt] = useState((normalizedSource?.establishedAt ?? normalizedSource?.createdAt ?? now).slice(0, 10));
  const [setAsDefault, setSetAsDefault] = useState(mode !== "edit" || Boolean(normalizedSource?.isDefault));
  const [oximeNmrPeak, setOximeNmrPeak] = useState<OximeNmrPeak>(
    normalizedSource ? oximeNmrPeakForCurve(normalizedSource) ?? "1.35" : initialOximeNmrPeak ?? "1.35",
  );
  const [validMin, setValidMin] = useState<number | null>(normalizedSource?.validMin ?? null);
  const [validMax, setValidMax] = useState<number | null>(normalizedSource?.validMax ?? null);
  const [points, setPoints] = useState<CurvePointDraft[]>(curvePointsToDraft(normalizedSource?.points));
  const [confirmCreateVersion, setConfirmCreateVersion] = useState(false);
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
    setPoints((current) => current.map((point) => (point.id === id ? { ...point, ...patch } : point)));
  }

  function removePoint(id: string) {
    setPoints((current) => (current.length <= 1 ? current : current.filter((point) => point.id !== id)));
  }

  async function save(confirmedVersion = false) {
    if (referenced && mode === "edit" && !confirmedVersion) {
      setConfirmCreateVersion(true);
      return;
    }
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
    const minLimit = validMin ?? fit.validMin ?? normalizedSource?.validMin;
    const maxLimit = validMax ?? fit.validMax ?? normalizedSource?.validMax;
    if (fit.validMin !== null && minLimit !== undefined && minLimit < fit.validMin) {
      onToast("有效下限不能低于标准点最低浓度");
      return;
    }
    if (fit.validMax !== null && maxLimit !== undefined && maxLimit > fit.validMax) {
      onToast("有效上限不能高于标准点最高浓度");
      return;
    }

    const shouldCreateVersion = mode === "new" || mode === "copy" || referenced;
    const base = normalizedSource;
    const draftCurve: StandardCurve = {
      id: shouldCreateVersion ? createId("curve") : base?.id ?? createId("curve"),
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
      parentCurveId: shouldCreateVersion ? base?.id : base?.parentCurveId,
      isDefault: setAsDefault,
      isActive: true,
      version: shouldCreateVersion ? nextCurveVersion(lab.curves, type) : base?.version ?? 1,
      createdAt: shouldCreateVersion ? now : base?.createdAt ?? now,
      updatedAt: now,
      establishedAt: new Date(`${establishedAt}T00:00:00.000`).toISOString(),
      archivedAt: null,
      note: note.trim() || undefined,
    };
    const curve = base && mode === "edit"
      ? prepareEditedCurve({
          source: base,
          patch: draftCurve,
          curves: lab.curves,
          referencedCount,
          now,
        }).curve
      : draftCurve;
    const response = await lab.saveStandardCurve(curve, setAsDefault);
    onToast(referenced && response.ok ? `${response.message}，已创建新版本` : response.message);
    if (response.ok) onBack();
  }

  return (
    <main className="stack">
      <div className="topbar page-header detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">{mode === "new" ? "由标准点新建标曲" : mode === "copy" ? "由标准点复制标曲" : "编辑拟合标曲"}</h1>
        <button className="icon-button small" onClick={() => void save()} aria-label="保存" disabled={!canUseFit || partialRows.length > 0}>
          <Check size={20} />
        </button>
      </div>
      {referenced && mode === "edit" ? (
        <section className="warning">
          <AlertTriangle size={17} />
          <span>该标曲已被历史实验引用，保存时会复制并创建新版本，旧实验不会变化。</span>
        </section>
      ) : null}
      <section className="card">
        <h2 className="card-title">基本信息</h2>
        <div className="detail-list">
          <span>标曲类型</span>
          <strong>{curveTypeLabel(type)}</strong>
          <span>横轴</span>
          <strong>{help.x} / {unit || help.unit}</strong>
          <span>纵轴</span>
          <strong>{help.y} / {curveSignalLabel(type)}</strong>
        </div>
        <div className="form-list curve-editor-form">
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
          <TextRow label="浓度单位" value={unit} placeholder={help.unit} onChange={setUnit} />
          <TextRow label="建立日期" value={establishedAt} placeholder="2026-07-31" onChange={setEstablishedAt} />
          <TextRow label="备注" value={note} placeholder="可选" onChange={setNote} />
          <NumericRow label="有效下限" value={validMin} allowNegative placeholder={formatOptional(fit.validMin, 4)} onChange={setValidMin} />
          <NumericRow label="有效上限" value={validMax} allowNegative placeholder={formatOptional(fit.validMax, 4)} onChange={setValidMax} />
          <NumericRow
            label="R²提醒阈值"
            value={lab.curveR2WarningThreshold}
            placeholder="0.99"
            onChange={(value) => {
              if (value !== null) lab.setCurveR2WarningThreshold(value);
            }}
          />
          {mode === "edit" ? (
            <label className="toggle-row">
              <span>
                <strong>{type === "oxime" ? `设为 ${oximeNmrPeak} ppm 当前标曲` : "设为当前标曲"}</strong>
                <em>只影响后续新实验，不改旧记录</em>
              </span>
              <input type="checkbox" checked={setAsDefault} onChange={(event) => setSetAsDefault(event.target.checked)} />
            </label>
          ) : (
            <div className="calibration-auto-current-note">
              <Check size={17} />
              <span><strong>保存后自动成为当前标曲</strong><em>原当前标曲转为以往标曲；历史实验不变</em></span>
            </div>
          )}
        </div>
        <p className="muted-copy">
          {type === "oxime" ? "相对积分面积" : "吸光度"} = k × 浓度 + b；实验计算使用浓度 = (检测信号 - b) / k。
        </p>
      </section>
      <section className="card">
            <div className="section-heading">
              <h2>标准点</h2>
              <button className="text-button" onClick={() => setPoints((current) => [...current, ...makeEmptyCurvePoints(1)])}>
                <Plus size={16} />
                添加标准点
              </button>
            </div>
            <div className="curve-point-list">
              {points.map((point, index) => (
                <div className="curve-point-row" key={point.id}>
                  <div className="curve-point-title">
                    <strong>标准点 {index + 1}</strong>
                    <button className="icon-button tiny danger" onClick={() => removePoint(point.id)} aria-label="删除标准点">
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="curve-point-inputs">
                    <label>
                      <span>浓度</span>
                      <input
                        value={point.concentration ?? ""}
                        onChange={(event) => updatePoint(point.id, { concentration: parseOptionalNumber(event.target.value) })}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        placeholder="0.20"
                      />
                    </label>
                    <label>
                      <span>{curveSignalLabel(type)}</span>
                      <input
                        value={point.signal ?? ""}
                        onChange={(event) => updatePoint(point.id, { signal: parseOptionalNumber(event.target.value) })}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        placeholder={type === "oxime" ? "0.031" : "0.108"}
                      />
                    </label>
                  </div>
                  <label className="mini-check">
                    <input
                      type="checkbox"
                      checked={Boolean(point.isBlank)}
                      onChange={(event) => updatePoint(point.id, { isBlank: event.target.checked })}
                    />
                    空白点
                  </label>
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
      <details className="card curve-residuals">
            <summary>标准点详情</summary>
            {fit.residuals.length ? (
              <div className="residual-list">
                {fit.residuals.map((point, index) => (
                  <div key={point.id} className="residual-row">
                    <strong>点 {index + 1}</strong>
                    <span>x {formatOptional(point.concentration, 5)}</span>
                    <span>y {formatOptional(point.signal, 5)}</span>
                    <span>ŷ {formatOptional(point.predictedSignal, 5)}</span>
                    <span>e {formatOptional(point.residual, 5)}</span>
                    <span>相对残差 {point.relativeResidualPercent === null ? "—" : `${formatNumber(point.relativeResidualPercent, 2)}%`}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state">暂无残差数据。</p>
            )}
      </details>
      <button className="primary-button" onClick={() => void save()} disabled={!canUseFit || partialRows.length > 0}>
        保存标准曲线
      </button>
      {confirmCreateVersion ? (
        <ConfirmSheet
          title="创建标曲新版本"
          message={`该标曲已被 ${referencedCount} 条实验记录使用。为保证历史数据可追溯，本次修改将创建一个新版本，原版本保持不变。`}
          confirmText="创建新版本"
          onCancel={() => setConfirmCreateVersion(false)}
          onConfirm={() => {
            setConfirmCreateVersion(false);
            void save(true);
          }}
        />
      ) : null}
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
            <span>k <strong>{formatOptional(fit.slope, 6)}</strong></span>
            <span>b <strong>{formatOptional(fit.intercept, 6)}</strong></span>
            <span>R² <strong>{formatOptional(fit.rSquared, 5)}</strong></span>
            <span>SSE <strong>{formatOptional(fit.residualSumOfSquares, 6)}</strong></span>
            <span>s² <strong>{formatOptional(fit.residualVariance, 6)}</strong></span>
            <span>s <strong>{formatOptional(fit.regressionStandardError, 6)}</strong></span>
            <span>最大 |e| <strong>{formatOptional(fit.maxAbsoluteResidual, 6)}</strong></span>
            <span>最大相对残差 <strong>{fit.maxRelativeResidualPercent === null ? "—" : `${formatNumber(fit.maxRelativeResidualPercent, 2)}%`}</strong></span>
            <span>范围 <strong>{formatOptional(fit.validMin, 5)}–{formatOptional(fit.validMax, 5)} {unit}</strong></span>
          </div>
          <p className="muted-copy">R² 描述线性拟合优度；残差方差 s² 描述标准点围绕拟合线的离散程度。</p>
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
        </div>
      </section>
      <section className="card settings-detail-section electron-definition" data-readonly-electron-definition>
        <h2 className="card-title">电子转移数</h2>
        <div className="definition-list">
          <span><b>{productLabel(template)}</b><strong>n = {template.electronNumber}</strong></span>
          {template.id === "no3-to-nh3" ? <span><b>NO₂⁻</b><strong>n = 2</strong></span> : null}
          {template.product === "oxime" ? <span><b>NH₃</b><strong>n = {template.substrate === "NO2-" ? 6 : 8}</strong></span> : null}
        </div>
        <p className="muted-copy">电子数由反应定义固定，只读且继续参与计算与历史参数快照。</p>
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
          <p className="muted-copy">适用于所有检测平行。初始值 2.00 个百分点是产品默认值，可按实验要求调整，并非通用科学标准；旧 RSD 偏好保留但不参与新判定。</p>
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
