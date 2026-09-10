"use client";

import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  Download,
  Edit3,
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
  Wifi,
  WifiOff,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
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
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import { BUILD_DIRTY, BUILD_ID, BUILD_TIME, COMMIT_SHA } from "@/src/config/buildInfo";
import { DATABASE_VERSION, summarizeBackup, validateBackup } from "@/src/features/backup/backup";
import {
  curveTypeOrder,
  defaultCurveForType,
  nextCurveVersion,
  normalizeStandardCurve,
  oximeCalibrationForPeak,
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
import {
  DEFAULT_OXIME_ELECTROLYTE_TEMPLATES,
  ELECTROLYTE_TEMPLATE_GROUPS,
  isElectrolyteTemplateOwnerId,
  type ElectrolyteTemplateOwnerId,
} from "@/src/features/experiments/electrolytes";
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
import { saveOrShareFile } from "@/src/utils/fileDelivery";
import { formatCompact, formatDateTime, formatNumber, parseOptionalNumber } from "@/src/utils/format";
import { createId } from "@/src/utils/id";

type LabApi = ReturnType<typeof useElectroLab>;

interface FieldProps {
  label: string;
  value: number | null;
  unit?: string;
  placeholder?: string;
  allowNegative?: boolean;
  onChange: (value: number | null) => void;
}

function NumericRow({ label, value, unit, placeholder, allowNegative = false, onChange }: FieldProps) {
  return (
    <label className="form-row">
      <span className="form-label">{label}</span>
      <span className="form-control">
        <input
          value={value ?? ""}
          onChange={(event) => onChange(parseOptionalNumber(event.target.value))}
          inputMode="decimal"
          pattern={allowNegative ? "-?[0-9]*[.]?[0-9]*" : "[0-9]*[.]?[0-9]*"}
          placeholder={placeholder}
          type="number"
          step="any"
        />
        {unit ? <span className="unit">{unit}</span> : null}
      </span>
    </label>
  );
}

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

function ConfirmSheet({
  title,
  message,
  confirmText,
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmText: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true">
      <button className="sheet-scrim" aria-label="取消" onClick={onCancel} />
      <div className="confirm-sheet">
        <div className="sheet-handle" />
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="secondary-button" onClick={onCancel}>
            取消
          </button>
          <button className={danger ? "primary-button danger" : "primary-button"} onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

function SingleSelectSheet<T extends string>({
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  title: string;
  options: Array<{ value: T; label: string; description?: string }>;
  value: T;
  onSelect: (value: T) => void | false;
  onClose: () => void;
}) {
  return (
    <BottomSheet title={title} onClose={onClose}>
      <div className="select-list">
        {options.map((option) => (
          <button
            key={option.value}
            className={`select-row ${option.value === value ? "active" : ""}`}
            onClick={() => {
              const shouldClose = onSelect(option.value);
              if (shouldClose !== false) onClose();
            }}
          >
            <span className="select-check">{option.value === value ? <Check size={17} /> : null}</span>
            <span>
              <strong>{option.label}</strong>
              {option.description ? <em>{option.description}</em> : null}
            </span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

function SettingsRow({
  icon,
  title,
  detail,
  action,
}: {
  icon: ReactNode;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="settings-row">
      <span className="settings-icon">{icon}</span>
      <span>
        <strong>{title}</strong>
        {detail ? <em>{detail}</em> : null}
      </span>
      {action ?? <ChevronRight size={18} />}
    </div>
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
}: {
  lab: LabApi;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  const [selectedType, setSelectedType] = useState<StandardCurveType | null>(null);
  const [editor, setEditor] = useState<{ type: StandardCurveType; curve?: StandardCurve; mode: CurveEditorMode; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak } | null>(null);
  const [showCreationFlow, setShowCreationFlow] = useState(false);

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
        onBack={() => setSelectedType(null)}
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
          const curve = normalizeStandardCurve(defaultCurveForType(lab.curves, type));
          const oximeCurves = type === "oxime"
            ? (["1.35", "1.95"] as OximeNmrPeak[]).map((peak) => oximeCalibrationForPeak(lab.curves, peak))
            : [];
          const pastCount = Math.max(0, sameType.length - currentCurves.length);
          return (
            <button key={type} className="curve-type-card curve-manager-type-card" onClick={() => setSelectedType(type)}>
              <span>
                <strong>{curveTypeLabel(type)}</strong>
                {type === "oxime" ? oximeCurves.map((item) => (
                  <span key={item.id} className="curve-type-calibration-line">
                    <em>当前 · {item.oximeNmrPeak} ppm · v{item.version}</em>
                    <code>{formatCurveEquation(item)}</code>
                  </span>
                )) : (
                  <>
                    <em>当前 · v{curve.version}</em>
                    <code>{formatCurveEquation(curve)}</code>
                  </>
                )}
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
}: {
  lab: LabApi;
  type: StandardCurveType;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  const curves = lab.curves.map(normalizeStandardCurve).filter((curve) => curve.type === type);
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
        <h1 className="page-title compact-title">{curveTypeLabel(type)}</h1>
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

function SettingsSubpageHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="topbar page-header detail-topbar">
      <button className="icon-button small" onClick={onBack} aria-label="返回">
        <ChevronLeft size={22} />
      </button>
      <h1 className="page-title compact-title">{title}</h1>
      <span className="topbar-spacer" />
    </div>
  );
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
  const [rsdWarning, setRsdWarning] = useState<number | null>(template.replicateRsdWarningPercent ?? 5);
  const [nitriteDilutionFactor, setNitriteDilutionFactor] = useState<number | null>(template.nitriteByproductDilutionFactor ?? 1);

  async function save() {
    if (
      dilutionFactor === null ||
      volumeMl === null ||
      areaCm2 === null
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
          replicateRsdWarningPercent: rsdWarning ?? template.replicateRsdWarningPercent ?? 5,
          nitriteByproductDilutionFactor:
            template.id === "no3-to-nh3" ? nitriteDilutionFactor ?? template.nitriteByproductDilutionFactor ?? 1 : undefined,
        },
    });
    onToast(response.message);
    if (response.ok) onClose();
  }

  return (
    <main className="stack settings-template-detail">
      <SettingsSubpageHeader title={template.shortName} onBack={onClose} />
      <section className="card settings-detail-section electrolyte-template-intro">
        <h2 className="card-title">反应定义</h2>
        <div className="detail-list">
          <span>反应物</span><strong>{substrateLabel(template)}</strong>
          <span>产物</span><strong>{productLabel(template)}</strong>
          <span>主产物</span><strong>{productLabel(template)}</strong>
          <span>副产物检测</span><strong>{template.id === "no3-to-nh3" ? "NO₂⁻（可选）" : template.id === "no3-to-oxime" ? "NH₃（可选）" : "无"}</strong>
        </div>
      </section>
      <section className="card settings-detail-section electron-definition" data-readonly-electron-definition>
        <h2 className="card-title">电子转移数</h2>
        <div className="definition-list">
          <span><b>{productLabel(template)}</b><strong>n = {template.electronNumber}</strong></span>
          {template.id === "no3-to-nh3" ? <span><b>NO₂⁻</b><strong>n = 2</strong></span> : null}
          {template.id === "no3-to-oxime" ? <span><b>NH₃</b><strong>n = 8</strong></span> : null}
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
          <NumericRow label="平行 RSD 阈值" value={rsdWarning} unit="%" placeholder="5" onChange={setRsdWarning} />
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

function ElectrolyteTemplatesPage({
  lab,
  onBack,
  onToast,
}: {
  lab: LabApi;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  const [templates, setTemplates] = useState(() => structuredClone(lab.electrolyteTemplates));
  const [selectedOwner, setSelectedOwner] = useState<ElectrolyteTemplateOwnerId | null>(null);
  const [confirmRestore, setConfirmRestore] = useState<ElectrolyteTemplateOwnerId | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftText, setDraftText] = useState("");
  const selectedGroup = ELECTROLYTE_TEMPLATE_GROUPS.find((group) => group.reactionTemplateId === selectedOwner) ?? null;
  const selectedTemplates = selectedOwner ? templates[selectedOwner] : [];

  function openEditor(id: string) {
    const target = selectedTemplates.find((item) => item.id === id);
    if (!target) return;
    setEditingId(id);
    setDraftName(target.name);
    setDraftText(target.text);
  }

  function saveEditor() {
    if (!editingId || !draftName.trim() || !draftText.trim()) {
      onToast("请补全母版名称和电解液文本");
      return;
    }
    if (!selectedOwner) return;
    const nextGroup = selectedTemplates.map((item) => item.id === editingId
      ? { ...item, name: draftName.trim(), text: draftText.trim() }
      : item);
    const response = lab.updateElectrolyteTemplates(selectedOwner, nextGroup);
    setTemplates((current) => ({ ...current, [selectedOwner]: nextGroup }));
    setEditingId(null);
    onToast(response.message);
  }

  return (
    <div className="stack settings-electrolyte-templates">
      <SettingsSubpageHeader title="电解液母版" onBack={onBack} />
      <p className="muted-copy electrolyte-template-page-copy">电解液母版归属于对应反应模板。选择可用模板后，可在浮窗内管理其常用条件；已保存实验始终保留实际电解液文本。</p>
      <div className="electrolyte-reaction-template-list">
        {ELECTROLYTE_TEMPLATE_GROUPS.map((group) => {
          const content = (enabled: boolean, count = 0) => <>
            <div className="electrolyte-reaction-template-copy">
              <div className="electrolyte-template-section-title-row">
                <h2>{group.title}</h2>
                <span className={`status-chip ${enabled ? "" : "subtle"}`}>{enabled ? `${count} 个母版` : "暂未启用"}</span>
              </div>
              <p>{group.description}</p>
            </div>
            {enabled ? <ChevronRight size={20} className="muted-icon" /> : null}
          </>;
          if (isElectrolyteTemplateOwnerId(group.reactionTemplateId)) {
            const ownerId = group.reactionTemplateId;
            return (
              <button key={ownerId} className="card electrolyte-reaction-template-card" onClick={() => setSelectedOwner(ownerId)}>
                {content(true, templates[ownerId].length)}
              </button>
            );
          }
          return (
            <section key={group.reactionTemplateId} className="card electrolyte-reaction-template-card disabled">
              {content(false)}
            </section>
          );
        })}
      </div>
      {selectedOwner && selectedGroup && !editingId ? (
        <BottomSheet title={selectedGroup.title} onClose={() => setSelectedOwner(null)}>
          <div className="electrolyte-template-sheet">
            <div className="electrolyte-template-sheet-heading">
              <p className="muted-copy">{selectedGroup.description} 修改只影响以后从该反应模板开始的新实验。</p>
              <button className="secondary-button compact electrolyte-restore-button" onClick={() => setConfirmRestore(selectedOwner)}>
                <RotateCcw size={16} />
                <span>恢复默认</span>
              </button>
            </div>
            <div className="electrolyte-template-card-list">
              {selectedTemplates.map((item, index) => {
                const defaults = DEFAULT_OXIME_ELECTROLYTE_TEMPLATES.find((entry) => entry.id === item.id);
                const isDefault = defaults?.name === item.name && defaults.text === item.text;
                return (
                  <section className="card electrolyte-template-card" data-template-type={isDefault ? "default" : "customized"} data-sort-order={index} key={item.id}>
                    <div className="electrolyte-template-card-heading">
                      <div className="electrolyte-template-card-copy">
                        <div className="electrolyte-template-title-row">
                          <h2>{item.name}</h2>
                          <span className={`status-chip ${isDefault ? "subtle" : ""}`}>{isDefault ? "默认母版" : "已自定义"}</span>
                        </div>
                        <p className="electrolyte-template-description">{item.text}</p>
                      </div>
                      <button className="icon-button small electrolyte-template-edit-button" onClick={() => openEditor(item.id)} aria-label={`编辑 ${item.name}`}><Edit3 size={18} /></button>
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </BottomSheet>
      ) : null}
      {editingId ? (
        <BottomSheet title="编辑电解液母版" onClose={() => setEditingId(null)}>
          <div className="electrolyte-template-edit-form">
            <label className="template-management-editor-field">
              <span>母版名称</span>
              <input value={draftName} onChange={(event) => setDraftName(event.target.value)} aria-label="母版名称" />
            </label>
            <label className="template-management-editor-field">
              <span>电解液文本</span>
              <textarea value={draftText} onChange={(event) => setDraftText(event.target.value)} rows={4} aria-label="电解液文本" />
            </label>
            <p className="muted-copy">修改只影响以后从该母版选择的实验，不改变当前草稿或历史记录。</p>
            <div className="confirm-actions">
              <button className="secondary-button" onClick={() => setEditingId(null)}>取消</button>
              <button className="primary-button" onClick={saveEditor}>保存母版</button>
            </div>
          </div>
        </BottomSheet>
      ) : null}
      {confirmRestore ? (
        <ConfirmSheet
          title="恢复此反应的默认电解液母版？"
          message="只恢复当前反应模板下四个母版的名称和文本，不修改当前草稿或任何历史实验记录。"
          confirmText="确认恢复"
          onCancel={() => setConfirmRestore(null)}
          onConfirm={() => {
            const response = lab.restoreDefaultElectrolyteTemplates(confirmRestore);
            setTemplates((current) => ({ ...current, [confirmRestore]: structuredClone(DEFAULT_OXIME_ELECTROLYTE_TEMPLATES) }));
            setConfirmRestore(null);
            onToast(response.message);
          }}
        />
      ) : null}
    </div>
  );
}

export function SettingsPage({
  lab,
  onToast,
  installAvailable,
  installed,
  online,
  onInstall,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  installAvailable: boolean;
  installed: boolean;
  online: boolean;
  onInstall: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmAction, setConfirmAction] = useState<{ kind: "restore-template"; template: ReactionTemplate } | { kind: "reset-ui" } | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const {
    section,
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
    backHome,
  } = useSettingsPageState();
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
    const backup = await lab.createBackup();
    const date = backup.createdAt.slice(0, 10);
    try {
      await saveOrShareFile({
        filename: `electro-lab-backup-${date}.json`,
        content: JSON.stringify(backup, null, 2),
        mimeType: "application/json;charset=utf-8",
        dialogTitle: "保存或分享完整备份",
      });
      const summary = summarizeBackup(backup);
      onToast(`备份已导出：${summary.experiments} 条实验，${summary.standardCurves} 条标曲`);
    } catch {
      onToast("备份导出失败，请重试");
    }
  }

  async function restoreBackup() {
    if (!backupPreview) return;
    try {
      const report = await lab.importBackup(backupPreview);
      setConfirmRestore(false);
      clearBackupUi();
      if (fileRef.current) fileRef.current.value = "";
      onToast(`恢复完成：${report.records} 条实验记录`);
    } catch {
      setConfirmRestore(false);
      onToast("恢复失败，当前本地数据未更改");
    }
  }

  if (showCurveManager) {
    return <StandardCurveManagerPage lab={lab} onBack={closeCurveManager} onToast={onToast} />;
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
              <button onClick={() => openSection("electrolytes")}><SettingsRow icon={<FlaskConical size={20} />} title="电解液母版" detail="管理 Oxime 常用条件与快速派生文本" /></button>
            </div></section>
            <section className="settings-list-group"><h2>数据</h2><div className="settings-list-surface"><button onClick={() => openSection("data")}><SettingsRow icon={<DatabaseBackup size={20} />} title="数据管理" detail="备份、恢复、导出与回收站" /></button></div></section>
            <section className="settings-list-group"><h2>高级</h2><div className="settings-list-surface"><button onClick={() => openSection("advanced")}><SettingsRow icon={<SlidersHorizontal size={20} />} title="高级设置" detail="显示、重置与诊断" /></button></div></section>
            <section className="settings-list-group"><h2>关于</h2><div className="settings-list-surface"><button onClick={() => openSection("about")}><SettingsRow icon={<Info size={20} />} title="应用信息" detail="版本、Build 与应用说明" /></button></div></section>
          </div>
        </>
      ) : null}

      {section === "templates" ? <><SettingsSubpageHeader title="反应模板" onBack={backHome} /><section className="settings-list-surface settings-template-list">{lab.templates.map((template) => <button key={template.id} onClick={() => openTemplateEditor(template)}><SettingsRow icon={<FlaskConical size={20} />} title={template.shortName} detail={`主产物 ${productLabel(template)}${template.id === "no3-to-nh3" ? " · 可选 NO₂⁻检测" : template.id === "no3-to-oxime" ? " · 可选 NH₃ 检测" : ""}`} /></button>)}</section></> : null}

      {section === "electrolytes" ? <ElectrolyteTemplatesPage lab={lab} onBack={backHome} onToast={onToast} /> : null}

      {section === "data" ? <><SettingsSubpageHeader title="数据管理" onBack={backHome} /><section className="settings-list-surface">
        <button onClick={exportJson}><SettingsRow icon={<DatabaseBackup size={20} />} title="创建完整备份" detail="包含记录、模板、标曲、修订与回收站" /></button>
        <button onClick={() => fileRef.current?.click()}><SettingsRow icon={<Download size={20} />} title="从备份文件恢复" detail="校验并确认后替换当前本地数据" /></button>
        <button onClick={() => onToast("请在“实验记录”页使用导出按钮选择当前结果或全部记录")}><SettingsRow icon={<FileDown size={20} />} title="导出实验记录" detail={`前往记录页导出当前结果或全部 ${activeRecords.length} 条记录`} action={<span className="status-chip subtle">记录页</span>} /></button>
        <button onClick={() => onToast("请在“实验记录”页右上角打开现有回收站")}><SettingsRow icon={<Trash2 size={20} />} title="回收站" detail={`${lab.records.filter((record) => record.deletedAt).length} 条已删除记录 · 复用实验记录页回收站`} action={<span className="status-chip subtle">记录页</span>} /></button>
      </section><section className="card settings-detail-section"><h2 className="card-title">存储信息</h2><div className="detail-list"><span>实验记录</span><strong>{lab.records.length} 条</strong><span>反应模板</span><strong>{lab.templates.length} 个</strong><span>标准曲线</span><strong>{lab.curves.length} 条</strong><span>数据库版本</span><strong>Dexie v{DATABASE_VERSION}</strong><span>存储位置</span><strong>本机离线数据库</strong></div></section>
        <input ref={fileRef} hidden type="file" accept="application/json,.json" onChange={(event) => importJson(event.target.files?.[0])} />
      </> : null}

      {section === "advanced" ? <><SettingsSubpageHeader title="高级设置" onBack={backHome} /><section className="settings-list-surface">
        <SettingsRow icon={<SlidersHorizontal size={20} />} title="数据显示" detail="当前使用各指标既有显示精度；不修改底层计算值" action={<span className="status-chip subtle">内置</span>} />
        <SettingsRow icon={<Sun size={20} />} title="主题模式" detail={lab.theme === "system" ? "跟随系统" : lab.theme === "dark" ? "深色" : "浅色"} action={<button className="status-chip" onClick={() => lab.setTheme(nextTheme(lab.theme))}>切换</button>} />
        <SettingsRow icon={<Smartphone size={20} />} title="安装到手机" detail={installed ? "已在独立窗口运行" : installAvailable ? "可安装为离线 PWA" : "可从浏览器菜单添加到主屏幕"} action={installAvailable && !installed ? <button className="status-chip" onClick={onInstall}>安装</button> : <span className="status-chip subtle">{installed ? "已安装" : "就绪"}</span>} />
        {lab.templates.map((template) => <button key={template.id} onClick={() => setConfirmAction({ kind: "restore-template", template })}><SettingsRow icon={<RotateCcw size={20} />} title={`恢复 ${template.shortName} 默认参数`} detail="不修改标准曲线、历史记录或当前草稿" /></button>)}
        <button onClick={() => setConfirmAction({ kind: "reset-ui" })}><SettingsRow icon={<RotateCcw size={20} />} title="重置界面偏好" detail="仅重置筛选、排序、主题等 UI 状态" /></button>
      </section><section className="card settings-detail-section"><h2 className="card-title">诊断信息</h2><div className="detail-list"><span>App Version</span><strong>{APP_VERSION}</strong><span>Version Code</span><strong>{APP_VERSION_CODE}</strong><span>Database</span><strong>Dexie v{DATABASE_VERSION}</strong><span>Platform</span><strong>{typeof navigator === "undefined" ? "unknown" : navigator.userAgent.includes("Android") ? "Android" : "Web"}</strong><span>Network</span><strong>{online ? "Online" : "Offline"}</strong><span>Build</span><strong>{BUILD_ID}</strong></div></section></> : null}

      {section === "about" ? <><SettingsSubpageHeader title="应用信息" onBack={backHome} /><section className="settings-list-surface">
        <SettingsRow icon={<Smartphone size={20} />} title="电催化实验数据 App" detail="离线优先的实验计算、记录与洞察工具" />
        <SettingsRow icon={<Info size={20} />} title="版本 / Build" detail={`${APP_VERSION}（versionCode ${APP_VERSION_CODE}） · ${BUILD_ID}`} />
        <SettingsRow icon={<CalendarDays size={20} />} title="构建信息" detail={`${BUILD_TIME} · ${COMMIT_SHA} · ${BUILD_DIRTY ? "dirty" : "clean"}`} />
        <SettingsRow icon={<HardDrive size={20} />} title="数据存储" detail="实验数据保存在本机 IndexedDB；应用可离线工作" />
        <SettingsRow icon={<LineChartIcon size={20} />} title="更新说明" detail="Settings 信息架构、模板默认参数与诊断入口重构" />
        <SettingsRow icon={<Info size={20} />} title="开源许可" detail="第三方开源依赖遵循各自许可证" />
        <SettingsRow icon={online ? <Wifi size={20} /> : <WifiOff size={20} />} title="运行状态" detail={online ? "当前在线" : "当前离线，已缓存页面仍可使用"} action={<span className={`status-chip ${online ? "" : "warn"}`}>{online ? "在线" : "离线"}</span>} />
      </section><section className="card"><h2 className="card-title">计算与追溯</h2><p className="muted-copy">制氨按氮元素计产率，制肟按环己酮肟分子量计算；每条记录保存当时的模板、电子数和标曲快照。</p></section></> : null}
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
      {confirmRestore ? <ConfirmSheet title="恢复备份？" message="这会用所选备份替换当前本地数据。操作前已完成完整校验；写入失败时事务会回滚。" confirmText="确认恢复" danger onCancel={() => setConfirmRestore(false)} onConfirm={restoreBackup} /> : null}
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
