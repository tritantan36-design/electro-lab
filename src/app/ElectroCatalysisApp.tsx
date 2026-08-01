"use client";

import {
  AlertTriangle,
  ArchiveRestore,
  BarChart3,
  BookOpen,
  CalendarDays,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  DatabaseBackup,
  Download,
  Edit3,
  FileDown,
  FileSpreadsheet,
  FlaskConical,
  LineChart as LineChartIcon,
  ListFilter,
  Moon,
  Plus,
  Search,
  Settings,
  Smartphone,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { Component, useEffect, useMemo, useRef, useState, type CSSProperties, type ErrorInfo, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { anomalyDetail } from "@/src/calculations/anomalies";
import { Capacitor } from "@capacitor/core";
import {
  curveEquationLabel,
  curveSignalLabel,
  curveTypeLabel,
  linearRegression,
  validCurvePoints,
  type CurveFitResult,
} from "@/src/calculations/standardCurve";
import {
  calculateExperimentReplicates,
  getInputSignalValues,
  normalizeLegacyRecord,
  signalStatistics,
} from "@/src/calculations/replicates";
import { formatDuration } from "@/src/calculations/units";
import { calculateParallelGroups } from "@/src/features/insights/parallel";
import { DATABASE_VERSION, summarizeBackup, validateBackup, type BackupPayload } from "@/src/features/backup/backup";
import {
  buildCatalystOptions,
  buildDateRange,
  buildMaterialInsight,
  emptyMaterialInsight,
  formatMonthTitle,
  type InsightTimeRangeKey,
} from "@/src/features/insights/material";
import {
  applyRecordFilters,
  hasActiveRecordFilters,
  type RecordFilterState,
  type RecordSortKey,
  type RecordTimeFilter,
} from "@/src/features/experiments/filters";
import { displayChangedFields } from "@/src/features/experiments/records";
import {
  curveForTemplateType,
  curveTypeOrder,
  defaultCurveForType,
  nextCurveVersion,
  normalizeStandardCurve,
} from "@/src/features/standardCurves/curves";
import {
  canDeleteCurve,
  curveInterceptUnit,
  curveReferencedCount,
  curveSlopeUnit,
  curveSourceLabel,
  curveStatusLabel,
  isHistoricalCurve,
  isSelectableCurve,
  prepareEditedCurve,
  splitCurvesByStatus,
  summarizeCurveTypes,
} from "@/src/features/standardCurves/lifecycle";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import { BUILD_DIRTY, BUILD_ID, BUILD_TIME, COMMIT_SHA } from "@/src/config/buildInfo";
import type {
  CurveQualityStatus,
  ExperimentInput,
  ExperimentRecord,
  ExperimentRevision,
  NitriteByproductInput,
  ReactionTemplate,
  StandardCurve,
  StandardCurvePoint,
  StandardCurveType,
  ThemeMode,
  AnomalyFlag,
} from "@/src/types/domain";
import { downloadText, recordsToCsv, recordsToExcelHtml, recordsToLongCsv, standardCurvesToCsv } from "@/src/utils/export";
import { formatCompact, formatDateTime, formatNumber, parseOptionalNumber } from "@/src/utils/format";
import { createId } from "@/src/utils/id";

type LabApi = ReturnType<typeof useElectroLab>;
type TabKey = "calculate" | "records" | "insights" | "settings";
type RecordQuickFilter = "all" | "needsReview" | "modified";

interface AppInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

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

function formatMeanSd(mean: number | null, sd: number | null, digits = 3, suffix = "") {
  if (mean === null) return "—";
  const base = `${formatNumber(mean, digits)}${suffix}`;
  return sd === null ? base : `${base} ± ${formatNumber(sd, digits)}${suffix}`;
}

function signalInputLabel(template: ReactionTemplate) {
  return template.signalType === "absorbance" ? "吸光度" : "相对积分面积";
}

function signalDisplayName(template: ReactionTemplate) {
  return template.signalType === "absorbance" ? "NH₃ 吸光度" : "环己酮肟 NMR 相对积分面积";
}

function primaryProductLabel(template: ReactionTemplate) {
  return template.product === "ammonia" ? "NH₃" : "环己酮肟";
}

function recordWithReplicates(record: ExperimentRecord): ReturnType<typeof normalizeLegacyRecord> {
  return normalizeLegacyRecord(record);
}

function BottomNav({ active, onChange }: { active: TabKey; onChange: (tab: TabKey) => void }) {
  const items: Array<{ key: TabKey; label: string; icon: ReactNode }> = [
    { key: "calculate", label: "计算", icon: <Calculator size={19} /> },
    { key: "records", label: "记录", icon: <BookOpen size={19} /> },
    { key: "insights", label: "洞察", icon: <BarChart3 size={19} /> },
    { key: "settings", label: "设置", icon: <Settings size={19} /> },
  ];
  return (
    <nav className="bottom-nav" aria-label="底部导航">
      {items.map((item) => (
        <button
          key={item.key}
          className={`nav-item ${active === item.key ? "active" : ""}`}
          onClick={() => onChange(item.key)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function TemplateSheet({
  templates,
  currentId,
  onSelect,
  onClose,
}: {
  templates: ReactionTemplate[];
  currentId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true">
      <button className="sheet-scrim" aria-label="关闭反应选择" onClick={onClose} />
      <div className="bottom-sheet">
        <div className="sheet-handle" />
        <div className="section-heading center-title">
          <h2>选择反应类型</h2>
          <button className="icon-button small" onClick={onClose} aria-label="关闭">
            <X size={19} />
          </button>
        </div>
        <div className="template-grid">
          {templates.map((template) => (
            <button
              key={template.id}
              className={`template-option ${template.id === currentId ? "active" : ""}`}
              onClick={() => {
                onSelect(template.id);
                onClose();
              }}
            >
              <span className="template-icon" style={{ color: template.accentColor }}>
                <FlaskConical size={25} />
              </span>
              <strong>{template.shortName}</strong>
              <span>{template.name}</span>
              <em>检测：{template.signalType === "absorbance" ? "吸光度" : "NMR 积分"}</em>
            </button>
          ))}
        </div>
      </div>
    </div>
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

function BottomSheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true">
      <button className="sheet-scrim" aria-label={`关闭${title}`} onClick={onClose} />
      <div className="bottom-sheet filter-sheet">
        <div className="sheet-handle" />
        <div className="section-heading center-title">
          <h2>{title}</h2>
          <button className="icon-button small" onClick={onClose} aria-label="关闭">
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
  onClear,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  onClear?: () => void;
}) {
  return (
    <button className={`filter-chip ${active ? "active" : ""}`} onClick={onClick}>
      <span>{label}</span>
      {active && onClear ? (
        <X
          size={15}
          onClick={(event) => {
            event.stopPropagation();
            onClear();
          }}
        />
      ) : (
        <ChevronDown size={16} />
      )}
    </button>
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

function ReplicateSheet({
  template,
  initialValues,
  title = "检测平行数据",
  signalLabel,
  onDone,
  onClose,
  onToast,
}: {
  template: ReactionTemplate;
  initialValues: Array<number | null | undefined>;
  title?: string;
  signalLabel?: string;
  onDone: (values: Array<number | null>) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const padded = initialValues.length ? initialValues : [null, null, null];
  const [values, setValues] = useState<Array<number | null>>(
    [...padded, null, null, null].slice(0, Math.max(3, Math.min(6, padded.length))).map((value) => value ?? null),
  );
  const validValues = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const stats = signalStatistics(validValues);
  const label = signalLabel ?? signalInputLabel(template);
  const rsdLimit = template.replicateRsdWarningPercent ?? 5;

  function updateAt(index: number, value: number | null) {
    setValues((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  function removeAt(index: number) {
    if (values.length <= 1) {
      onToast("至少保留 1 个平行样");
      return;
    }
    setValues((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function addValue() {
    if (values.length >= 6) {
      onToast("最多允许 6 个平行样");
      return;
    }
    setValues((current) => [...current, null]);
  }

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true">
      <button className="sheet-scrim" aria-label="关闭检测平行数据" onClick={onClose} />
      <div className="bottom-sheet replicate-sheet">
        <div className="sheet-handle" />
        <div className="section-heading center-title">
          <h2>{title}</h2>
          <button className="icon-button small" onClick={onClose} aria-label="关闭">
            <X size={19} />
          </button>
        </div>
        <div className="replicate-list">
          {values.map((value, index) => (
            <label className="replicate-row" key={index}>
              <span>平行样 {index + 1}</span>
              <input
                value={value ?? ""}
                onChange={(event) => updateAt(index, parseOptionalNumber(event.target.value))}
                inputMode="decimal"
                type="number"
                step="any"
                placeholder={label}
              />
              <button type="button" className="icon-button tiny danger" onClick={() => removeAt(index)} aria-label={`删除平行样 ${index + 1}`}>
                <Trash2 size={15} />
              </button>
            </label>
          ))}
        </div>
        <button className="link-action" onClick={addValue}>
          <Plus size={16} />
          添加一个平行样
        </button>
        <div className="replicate-stats">
          <div>
            <span>平均值</span>
            <strong>{stats.mean === null ? "—" : formatCompact(stats.mean, 5)}</strong>
          </div>
          <div>
            <span>标准差 SD</span>
            <strong>{stats.sd === null ? "—" : formatCompact(stats.sd, 5)}</strong>
          </div>
          <div>
            <span>RSD</span>
            <strong>{stats.rsdPercent === null ? "—" : `${formatNumber(stats.rsdPercent, 2)}%`}</strong>
          </div>
        </div>
        {stats.rsdPercent !== null && stats.rsdPercent > rsdLimit ? (
          <div className="warning">
            <AlertTriangle size={15} />
            <span>RSD 超过 {formatNumber(rsdLimit, 1)}%，保存前建议复核检测重复性。</span>
          </div>
        ) : null}
        <button
          className="primary-button"
          onClick={() => {
            onDone(values);
            onClose();
          }}
        >
          完成
        </button>
      </div>
    </div>
  );
}

function AnomalyList({ flags }: { flags: AnomalyFlag[] }) {
  if (!flags.length) return null;
  return (
    <div className="warning-list">
      {flags.map((flag) => {
        const detail = anomalyDetail(flag);
        return (
          <details className="warning anomaly-detail" key={flag}>
            <summary>
              <AlertTriangle size={15} />
              <span>{detail.title}</span>
            </summary>
            <p>{detail.description}</p>
            <em>{detail.checks.join("；")}</em>
          </details>
        );
      })}
    </div>
  );
}

function ResultCard({ lab }: { lab: LabApi }) {
  const { result, calculationError, replicateCalculation } = lab;
  const nitriteSummary = lab.nitriteByproductCalculation?.resultSummary;
  const nitriteAnomalies = lab.nitriteByproductCalculation?.anomalies ?? [];
  const hasAnyResult = Boolean(result || nitriteSummary);

  if (!hasAnyResult) {
    return (
      <section className="card result-card">
        <div className="section-heading">
          <h2>计算结果</h2>
        </div>
        <p className="empty-state">
          {lab.input.nitriteByproduct?.enabled
            ? lab.nitriteByproductCalculation?.errorMessage ?? calculationError ?? "输入 NH₃或NO₂⁻检测信号后自动计算"
            : calculationError || "输入实验数据后自动计算"}
        </p>
      </section>
    );
  }

  const summary = replicateCalculation?.resultSummary;
  const stats = replicateCalculation?.signalStatistics;
  const replicateCount = summary?.replicateCount ?? 1;
  const hasReplicates = replicateCount > 1;
  const allFlags = [...(result?.anomalyFlags ?? []), ...nitriteAnomalies];
  const productLabel = primaryProductLabel(lab.template);

  return (
    <section className="card result-card">
      <div className="section-heading">
        <h2>计算结果</h2>
        {allFlags.length ? (
          <span className="status-chip warn">
            <AlertTriangle size={14} />
            需检查
          </span>
        ) : (
          <span className="status-chip">
            <Check size={14} />
            正常
          </span>
        )}
      </div>
      <div className="product-result-list">
        {result ? (
          <article className="product-result-card">
            <div className="section-heading">
              <h3>{productLabel}</h3>
              {hasReplicates ? <span className="status-chip subtle">n = {replicateCount}</span> : null}
            </div>
            <div className="result-primary">
              <div>
                <span className="metric-label">{`${productLabel} FE`}</span>
                <strong>
                  {hasReplicates && summary
                    ? formatMeanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%")
                    : `${formatNumber(result.faradaicEfficiencyPercent, 2)}%`}
                </strong>
              </div>
              <div>
                <span className="metric-label">{`${productLabel}产率`}</span>
                <strong>{hasReplicates && summary ? formatMeanSd(summary.yieldRateMean, summary.yieldRateSD, 2) : formatNumber(result.yieldRate, 2)}</strong>
                <span className="metric-unit">{result.yieldUnit}</span>
              </div>
            </div>
            <div className="metric-grid">
              <div className="metric-mini">
                <span className="metric-label">{hasReplicates ? "平均检测信号" : `${productLabel}浓度`}</span>
                <strong>{hasReplicates && stats ? formatCompact(stats.mean ?? 0, 5) : formatCompact(result.concentration, 4)}</strong>
                <span className="metric-unit">{hasReplicates ? "signal" : result.concentrationUnit}</span>
              </div>
              <div className="metric-mini">
                <span className="metric-label">{hasReplicates ? "信号 SD" : result.amountLabel}</span>
                <strong>{hasReplicates && stats ? (stats.sd === null ? "—" : formatCompact(stats.sd, 5)) : formatCompact(result.amount, 4)}</strong>
                <span className="metric-unit">{hasReplicates ? "sample SD" : result.amountUnit}</span>
              </div>
              <div className="metric-mini">
                <span className="metric-label">{hasReplicates ? "信号 RSD" : "理论电荷"}</span>
                <strong>{hasReplicates && stats ? (stats.rsdPercent === null ? "—" : `${formatNumber(stats.rsdPercent, 2)}%`) : formatCompact(result.theoreticalChargeC, 4)}</strong>
                <span className="metric-unit">{hasReplicates ? "" : "C"}</span>
              </div>
              {hasReplicates && summary ? (
                <>
                  <div className="metric-mini">
                    <span className="metric-label">平均浓度</span>
                    <strong>{formatCompact(summary.concentrationMean, 4)}</strong>
                    <span className="metric-unit">{summary.concentrationUnit}</span>
                  </div>
                  <div className="metric-mini">
                    <span className="metric-label">平均{summary.amountLabel}</span>
                    <strong>{formatCompact(summary.amountMean, 4)}</strong>
                    <span className="metric-unit">{summary.amountUnit}</span>
                  </div>
                </>
              ) : null}
            </div>
          </article>
        ) : null}
        {nitriteSummary ? (
          <article className="product-result-card">
            <div className="section-heading">
              <h3>NO₂⁻</h3>
              <span className="status-chip subtle">n = {nitriteSummary.replicateCount}</span>
            </div>
            <div className="result-primary">
              <div>
                <span className="metric-label">NO₂⁻ FE</span>
                <strong>{formatMeanSd(nitriteSummary.faradaicEfficiencyMean, nitriteSummary.faradaicEfficiencySD, 2, "%")}</strong>
              </div>
              <div>
                <span className="metric-label">NO₂⁻浓度</span>
                <strong>{formatMeanSd(nitriteSummary.concentrationMean, nitriteSummary.concentrationSD, 3)}</strong>
                <span className="metric-unit">{nitriteSummary.concentrationUnit}</span>
              </div>
            </div>
            <div className="metric-grid">
              <div className="metric-mini">
                <span className="metric-label">NO₂⁻总量</span>
                <strong>{formatCompact(nitriteSummary.amountMicromolMean, 3)}</strong>
                <span className="metric-unit">μmol</span>
              </div>
              <div className="metric-mini">
                <span className="metric-label">理论电荷</span>
                <strong>{formatCompact(nitriteSummary.theoreticalChargeCMean, 4)}</strong>
                <span className="metric-unit">C</span>
              </div>
            </div>
          </article>
        ) : null}
        {nitriteSummary?.detectedProductsTotalFE !== null && nitriteSummary?.detectedProductsTotalFE !== undefined && result ? (
          <div className="product-total-fe">
            <span>已检测产物 FE 合计</span>
            <strong>{formatNumber(nitriteSummary.detectedProductsTotalFE, 2)}%</strong>
          </div>
        ) : null}
      </div>
      <AnomalyList flags={allFlags} />
    </section>
  );
}

function FormulaCard({ template }: { template: ReactionTemplate }) {
  const isAmmonia = template.product === "ammonia";
  return (
    <details className="advanced">
      <summary>
        <span>计算公式示意</span>
        <ChevronDown size={18} />
      </summary>
      <div className="formula-list">
        {isAmmonia ? (
          <>
            <code>C0 = (Abs - b) / k</code>
            <code>Cm = C0 × D</code>
            <code>Q理论 = (Cm / 14 / 1000) × (V / 1000) × n × F</code>
            <code>FE = Q理论 / Q × 100%</code>
            <code>产率 = 质量N / (t / 3600 × 面积)</code>
            {template.id === "no3-to-nh3" ? <code>可选 NO₂⁻副产物：Q理论,NO2 = molNO2 × 2 × F</code> : null}
          </>
        ) : (
          <>
            <code>C = (A - B) / K</code>
            <code>Q理论 = C × V × n × 0.096485</code>
            <code>FE = Q理论 / Q × 100%</code>
            <code>质量 = C × V × MW / 1000</code>
            <code>产率 = 质量 / (t / 3600 × 面积)</code>
          </>
        )}
      </div>
    </details>
  );
}

function AdvancedCard({ lab }: { lab: LabApi }) {
  const [showCurveSheet, setShowCurveSheet] = useState(false);
  const curveType = curveForTemplateType(lab.template.product);
  const curveOptions = lab.curves
    .map(normalizeStandardCurve)
    .filter((curve) => curve.type === curveType && isSelectableCurve(curve))
    .map((curve) => ({
      value: curve.id,
      label: curve.name,
      description: `${formatCurveEquation(curve)} · R² ${formatOptional(curve.rSquared, 5)}${curve.isDefault ? " · 默认" : ""}`,
    }));
  return (
    <details className="advanced">
      <summary>
        <span>本次高级参数</span>
        <ChevronDown size={18} />
      </summary>
      <button className="current-curve-row" onClick={() => setShowCurveSheet(true)}>
        <span>
          <em>当前标曲</em>
          <strong>{lab.curve.name}</strong>
          <small>R² {formatOptional(lab.curve.rSquared, 5)} · {formatCurveEquation(lab.curve)}</small>
        </span>
        <ChevronRight size={18} />
      </button>
      <div className="parameter-grid">
        <div>
          <span>电子数</span>
          <strong>{lab.template.electronNumber}</strong>
        </div>
        <div>
          <span>体积</span>
          <strong>{lab.template.electrolyteVolumeMl} mL</strong>
        </div>
        <div>
          <span>面积</span>
          <strong>{lab.template.electrodeAreaCm2} cm²</strong>
        </div>
        <div>
          <span>稀释倍数</span>
          <strong>{lab.template.dilutionFactor}</strong>
        </div>
        <div>
          <span>标曲斜率</span>
          <strong>{lab.curve.slope}</strong>
        </div>
        <div>
          <span>标曲截距</span>
          <strong>{lab.curve.intercept}</strong>
        </div>
      </div>
      {showCurveSheet ? (
        <SingleSelectSheet
          title="选择本次标曲"
          options={curveOptions}
          value={lab.curve.id}
          onSelect={(curveId) => {
            lab.updateInput({ standardCurveId: curveId });
          }}
          onClose={() => setShowCurveSheet(false)}
        />
      ) : null}
    </details>
  );
}

function getNitriteInputValues(input: ExperimentInput): number[] {
  const nitrite = input.nitriteByproduct;
  if (!nitrite?.enabled) return [];
  const fromValues = (nitrite.signalValues ?? []).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (fromValues.length) return fromValues;
  return nitrite.signalValue === null || nitrite.signalValue === undefined ? [] : [nitrite.signalValue];
}

function mergeNitriteInput(current: NitriteByproductInput | undefined, patch: Partial<NitriteByproductInput>): NitriteByproductInput {
  return {
    enabled: true,
    signalValues: current?.signalValues ?? [null],
    signalValue: current?.signalValue ?? null,
    dilutionFactor: current?.dilutionFactor ?? null,
    standardCurveId: current?.standardCurveId,
    ...patch,
  };
}

function NitriteByproductPanel({
  lab,
  onToast,
  onOpenSettings,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenSettings: () => void;
}) {
  const [showReplicates, setShowReplicates] = useState(false);
  const [showCurveSheet, setShowCurveSheet] = useState(false);
  const nitriteInput = lab.input.nitriteByproduct;
  const enabled = Boolean(lab.isNitriteByproductApplicable && nitriteInput?.enabled);
  const values = getNitriteInputValues(lab.input);
  const stats = signalStatistics(values);
  const hasReplicates = values.length > 1;
  const calculation = lab.nitriteByproductCalculation;
  const summary = calculation?.resultSummary;
  const curveOptions = lab.curves
    .map(normalizeStandardCurve)
    .filter((curve) => curve.type === "nitrite" && isSelectableCurve(curve))
    .map((curve) => ({
      value: curve.id,
      label: curve.name,
      description: `${formatCurveEquation(curve)} · ${curve.concentrationUnit}${curve.isDefault ? " · 默认" : ""}`,
    }));

  function updateNitrite(patch: Partial<NitriteByproductInput>) {
    lab.updateInput({ nitriteByproduct: mergeNitriteInput(nitriteInput, patch) });
  }

  if (!lab.isNitriteByproductApplicable) return null;

  if (!enabled) {
    return (
      <button
        type="button"
        className="inline-add-row"
        onClick={() =>
          updateNitrite({
            enabled: true,
            signalValues: [null],
            signalValue: null,
            dilutionFactor: lab.template.nitriteByproductDilutionFactor ?? 1,
            standardCurveId: lab.nitriteCurve?.id,
          })
        }
      >
        <Plus size={16} />
        添加 NO₂⁻检测
      </button>
    );
  }

  return (
    <section className="product-detection-card">
      <div className="section-heading">
        <h2>NO₂⁻</h2>
        <button className="text-button danger" onClick={() => lab.updateInput({ nitriteByproduct: undefined })}>
          移除
        </button>
      </div>
      <div
        className={`form-row signal-row ${hasReplicates ? "summary" : ""}`}
        role={hasReplicates ? "button" : undefined}
        tabIndex={hasReplicates ? 0 : undefined}
        onClick={() => hasReplicates && setShowReplicates(true)}
        onKeyDown={(event) => {
          if (hasReplicates && (event.key === "Enter" || event.key === " ")) setShowReplicates(true);
        }}
      >
        <span className="form-label signal-label">
          <span>NO₂⁻ 吸光度</span>
          <button
            type="button"
            className="inline-link"
            onClick={(event) => {
              event.stopPropagation();
              setShowReplicates(true);
            }}
          >
            ＋检测平行
          </button>
        </span>
        {hasReplicates ? (
          <span className="form-control signal-summary">
            <button type="button" className="replicate-count" onClick={() => setShowReplicates(true)}>
              {values.length}个平行样 <ChevronRight size={14} />
            </button>
            <strong>{formatMeanSd(stats.mean, stats.sd, 3)}</strong>
          </span>
        ) : (
          <span className="form-control">
            <input
              value={nitriteInput?.signalValue ?? nitriteInput?.signalValues?.[0] ?? ""}
              onChange={(event) => {
                const value = parseOptionalNumber(event.target.value);
                updateNitrite({ signalValue: value, signalValues: [value] });
              }}
              inputMode="decimal"
              pattern="[0-9]*[.]?[0-9]*"
              placeholder="0.100"
              type="number"
              step="any"
            />
          </span>
        )}
      </div>
      <button className="current-curve-row nitrite-curve-row" onClick={() => setShowCurveSheet(true)}>
        <span>
          <em>当前亚硝酸根标曲</em>
          <strong>{lab.nitriteCurve?.name ?? "尚未设置默认亚硝酸根标曲"}</strong>
          <small>
            {lab.nitriteCurve
              ? `${formatCurveEquation(lab.nitriteCurve)} · ${lab.nitriteCurve.concentrationUnit}`
              : "请到设置页创建或启用 type=nitrite 的默认标曲"}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      {!lab.nitriteCurve ? (
        <button className="secondary-button compact" onClick={onOpenSettings}>
          前往标曲管理
        </button>
      ) : null}
      <NumericRow
        label="NO₂⁻稀释倍数"
        value={nitriteInput?.dilutionFactor ?? lab.template.nitriteByproductDilutionFactor ?? 1}
        placeholder="1"
        onChange={(value) => updateNitrite({ dilutionFactor: value })}
      />
      {!summary && calculation?.errorMessage ? <p className="empty-state">{calculation.errorMessage}</p> : null}
      <AnomalyList flags={calculation?.anomalies ?? []} />
      {showReplicates ? (
        <ReplicateSheet
          template={lab.template}
          title="NO₂⁻检测平行数据"
          signalLabel="NO₂⁻吸光度"
          initialValues={nitriteInput?.signalValues ?? (nitriteInput?.signalValue === null || nitriteInput?.signalValue === undefined ? [] : [nitriteInput.signalValue])}
          onDone={(nextValues) => updateNitrite({ signalValues: nextValues, signalValue: nextValues.find((value): value is number => typeof value === "number") ?? null })}
          onClose={() => setShowReplicates(false)}
          onToast={onToast}
        />
      ) : null}
      {showCurveSheet ? (
        <SingleSelectSheet
          title="选择亚硝酸根标曲"
          options={curveOptions}
          value={lab.nitriteCurve?.id ?? ""}
          onSelect={(curveId) => updateNitrite({ standardCurveId: curveId })}
          onClose={() => setShowCurveSheet(false)}
        />
      ) : null}
    </section>
  );
}

function SavedRecordSheet({
  record,
  lab,
  onClose,
  onOpenRecords,
  onToast,
}: {
  record: ExperimentRecord;
  lab: LabApi;
  onClose: () => void;
  onOpenRecords: () => void;
  onToast: (message: string) => void;
}) {
  function applyBase(clearPotential: boolean, keepChargeAndSignal: boolean) {
    const snapshot = record.inputSnapshot;
    lab.updateInput({
      reactionTemplateId: snapshot.reactionTemplateId,
      standardCurveId: snapshot.standardCurveId,
      nitriteByproduct: snapshot.nitriteByproduct
        ? {
            ...snapshot.nitriteByproduct,
            signalValues: keepChargeAndSignal ? snapshot.nitriteByproduct.signalValues : [null],
            signalValue: keepChargeAndSignal ? snapshot.nitriteByproduct.signalValue : null,
          }
        : undefined,
      catalystName: snapshot.catalystName,
      potentialV: clearPotential ? null : snapshot.potentialV,
      durationSeconds: snapshot.durationSeconds,
      chargeC: keepChargeAndSignal ? snapshot.chargeC : null,
      signalValues: keepChargeAndSignal ? snapshot.signalValues : [null],
      signalValue: keepChargeAndSignal ? snapshot.signalValue : null,
    });
    onClose();
  }

  return (
    <BottomSheet title="已保存实验记录" onClose={onClose}>
      <div className="saved-record-summary">
        <strong>{record.catalystName}</strong>
        <span>{record.reactionTemplateName} · {formatDateTime(record.createdAt)}</span>
      </div>
      <div className="select-list">
        <button className="select-row" onClick={() => applyBase(true, false)}>
          <span className="select-check"><Plus size={17} /></span>
          <span><strong>下一个电位</strong><em>保留材料和时长，清空电位、电荷和检测信号</em></span>
        </button>
        <button className="select-row" onClick={() => applyBase(false, false)}>
          <span className="select-check"><Copy size={17} /></span>
          <span><strong>同条件再做</strong><em>保留电位和时长，清空电荷和检测信号</em></span>
        </button>
        <button className="select-row" onClick={() => applyBase(false, true)}>
          <span className="select-check"><Copy size={17} /></span>
          <span><strong>复制本条记录</strong><em>完整复制为新的草稿</em></span>
        </button>
        <button className="select-row" onClick={() => {
          lab.resetInput();
          onToast("已清空输入");
          onClose();
        }}>
          <span className="select-check"><Trash2 size={17} /></span>
          <span><strong>清空新建</strong><em>仅保留当前反应模板</em></span>
        </button>
        <button className="select-row" onClick={() => {
          onOpenRecords();
          onClose();
        }}>
          <span className="select-check"><BookOpen size={17} /></span>
          <span><strong>查看记录列表</strong><em>转到实验记录页面</em></span>
        </button>
      </div>
    </BottomSheet>
  );
}

function CalculatePage({
  lab,
  onToast,
  onOpenSettings,
  onOpenRecords,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenSettings: () => void;
  onOpenRecords: () => void;
}) {
  const [showTemplates, setShowTemplates] = useState(false);
  const [showReplicates, setShowReplicates] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [pendingTemplateMessage, setPendingTemplateMessage] = useState("");
  const [savedRecord, setSavedRecord] = useState<ExperimentRecord | null>(null);
  const signalLabel = signalDisplayName(lab.template);
  const durationHint = formatDuration(lab.input.durationSeconds);
  const recentCatalysts = lab.suggestions.slice(0, 4);
  const signalValues = getInputSignalValues(lab.input);
  const signalStats = signalStatistics(signalValues);
  const hasSignalReplicates = signalValues.length > 1;

  async function save() {
    const response = await lab.saveRecord();
    onToast(response.message);
    if (response.ok && response.record) setSavedRecord(response.record);
  }

  function selectTemplate(templateId: string) {
    const nextTemplate = lab.templates.find((template) => template.id === templateId);
    const hasNitriteData = Boolean(lab.input.nitriteByproduct?.enabled && getNitriteInputValues(lab.input).length);
    if (hasNitriteData && nextTemplate?.id !== "no3-to-nh3") {
      setPendingTemplateMessage("切换反应类型后，亚硝酸根副产物数据将被移除。");
      setPendingTemplateId(templateId);
      return;
    }
    if (
      signalValues.length > 0 &&
      nextTemplate &&
      nextTemplate.signalType !== lab.template.signalType
    ) {
      setPendingTemplateMessage("新的反应类型使用不同检测方式，当前检测信号和平行数据会被清空。");
      setPendingTemplateId(templateId);
      return;
    }
    lab.switchTemplate(templateId);
  }

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <h1 className="page-title">实验计算</h1>
        <button className="pill-button reaction-pill" onClick={() => setShowTemplates(true)}>
          {lab.template.shortName}
          <ChevronDown size={17} />
        </button>
      </div>

      <section className="card input-card">
        <div className="section-heading data-heading">
          <h2>实验数据</h2>
        </div>
        <div className="form-list">
          <TextRow
            label="催化剂名称"
            value={lab.input.catalystName}
            suggestions={lab.suggestions}
            placeholder="Bi-CeOx"
            onChange={(value) => lab.updateInput({ catalystName: value })}
          />
          {recentCatalysts.length ? (
            <div className="quick-chips">
              {recentCatalysts.map((name) => (
                <button key={name} onClick={() => lab.updateInput({ catalystName: name })}>
                  {name}
                </button>
              ))}
            </div>
          ) : null}
          <NumericRow
            label="测试电压"
            value={lab.input.potentialV}
            allowNegative
            unit={lab.template.voltageReference}
            placeholder="-1.20"
            onChange={(value) => lab.updateInput({ potentialV: value })}
          />
          <NumericRow
            label="测试时间"
            value={lab.input.durationSeconds}
            unit="s"
            placeholder="5400"
            onChange={(value) => lab.updateInput({ durationSeconds: value })}
          />
          {durationHint ? <p className="inline-hint">{durationHint}</p> : null}
          <NumericRow
            label="总电荷量 Q"
            value={lab.input.chargeC}
            unit="C"
            placeholder="320.0"
            onChange={(value) => lab.updateInput({ chargeC: value })}
          />
          <div className="section-heading detection-heading">
            <h2>检测数据</h2>
          </div>
          <section className="product-detection-card">
            <div className="section-heading">
              <h2>{primaryProductLabel(lab.template)}</h2>
            </div>
            <div
              className={`form-row signal-row ${hasSignalReplicates ? "summary" : ""}`}
              role={hasSignalReplicates ? "button" : undefined}
              tabIndex={hasSignalReplicates ? 0 : undefined}
              onClick={() => hasSignalReplicates && setShowReplicates(true)}
              onKeyDown={(event) => {
                if (hasSignalReplicates && (event.key === "Enter" || event.key === " ")) setShowReplicates(true);
              }}
            >
              <span className="form-label signal-label">
                <span>{signalLabel}</span>
                <button
                  type="button"
                  className="inline-link"
                  onClick={(event) => {
                    event.stopPropagation();
                    setShowReplicates(true);
                  }}
                >
                  ＋检测平行
                </button>
              </span>
              {hasSignalReplicates ? (
                <span className="form-control signal-summary">
                  <button type="button" className="replicate-count" onClick={() => setShowReplicates(true)}>
                    {signalValues.length}个平行样 <ChevronRight size={14} />
                  </button>
                  <strong>{formatMeanSd(signalStats.mean, signalStats.sd, 3)}</strong>
                </span>
              ) : (
                <span className="form-control">
                  <input
                    value={lab.input.signalValue ?? lab.input.signalValues?.[0] ?? ""}
                    onChange={(event) => lab.updateInput({ signalValue: parseOptionalNumber(event.target.value) })}
                    inputMode="decimal"
                    pattern="[0-9]*[.]?[0-9]*"
                    placeholder="0.426"
                    type="number"
                    step="any"
                  />
                </span>
              )}
            </div>
          </section>
          <NitriteByproductPanel lab={lab} onToast={onToast} onOpenSettings={onOpenSettings} />
        </div>
        <div className="quick-action-row">
          <button
            onClick={() => {
              lab.clearInput();
              onToast("已保留催化剂和时间");
            }}
          >
            下一电位
          </button>
          <button
            onClick={() => {
              lab.resetInput();
              onToast("已清空输入");
            }}
          >
            清空
          </button>
        </div>
      </section>

      <ResultCard lab={lab} />

      <div className="save-dock">
        <button className="primary-button" onClick={save}>
          保存实验记录
        </button>
      </div>

      <AdvancedCard lab={lab} />
      <FormulaCard template={lab.template} />

      {showTemplates ? (
        <TemplateSheet
          templates={lab.templates}
          currentId={lab.template.id}
          onSelect={selectTemplate}
          onClose={() => setShowTemplates(false)}
        />
      ) : null}
      {pendingTemplateId ? (
        <ConfirmSheet
          title="切换反应类型"
          message={pendingTemplateMessage || "切换反应类型后，当前临时数据会被清空。"}
          confirmText="继续切换"
          onCancel={() => setPendingTemplateId(null)}
          onConfirm={() => {
            lab.switchTemplate(pendingTemplateId);
            setPendingTemplateId(null);
            setPendingTemplateMessage("");
            setShowTemplates(false);
          }}
        />
      ) : null}
      {showReplicates ? (
        <ReplicateSheet
          template={lab.template}
          initialValues={lab.input.signalValues ?? (lab.input.signalValue === null || lab.input.signalValue === undefined ? [] : [lab.input.signalValue])}
          onDone={(values) => lab.updateInput({ signalValues: values })}
          onClose={() => setShowReplicates(false)}
          onToast={onToast}
        />
      ) : null}
      {savedRecord ? (
        <SavedRecordSheet
          record={savedRecord}
          lab={lab}
          onClose={() => setSavedRecord(null)}
          onOpenRecords={onOpenRecords}
          onToast={onToast}
        />
      ) : null}
    </main>
  );
}

function recordTemplate(record: ExperimentRecord) {
  return record.parameterSnapshot.template;
}

function signalName(record: ExperimentRecord) {
  return record.signalType === "absorbance" ? "吸光度" : "相对积分";
}

function RecordCard({
  record,
  onOpen,
  onCopy,
  onDelete,
  onRestore,
}: {
  record: ExperimentRecord;
  onOpen: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onRestore: () => void;
}) {
  const normalized = recordWithReplicates(record);
  const result = normalized.resultSnapshot;
  const template = recordTemplate(normalized);
  const stats = normalized.signalStatistics;
  const summary = normalized.resultSummary;
  const count = stats.count || 0;
  const nitriteSummary = normalized.nitriteByproduct?.resultSummary;
  const productLabel = primaryProductLabel(template);
  return (
    <section
      className="record-card"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onOpen();
      }}
    >
      <div className="record-top">
        <div>
          <strong>{record.catalystName}</strong>
          <span className="record-reaction" style={{ color: template.accentColor }}>
            {template.shortName}
          </span>
        </div>
        <span className="record-status-stack">
          <span className={`status-chip ${record.status === "needsReview" ? "warn" : ""}`}>
            {record.status === "needsReview" ? "需检查" : "正常"}
          </span>
          {record.revisionCount > 0 ? <span className="status-chip subtle">已修改</span> : null}
        </span>
      </div>
      <div className="record-meta">
        {formatCompact(record.potentialV, 2)} V · {record.durationSeconds} s · {formatCompact(record.chargeC, 2)} C
      </div>
      {count ? (
        <div className="record-meta">
          {productLabel} {signalName(normalized)}：{formatMeanSd(stats.mean, stats.sd, 4)} · n={count}
        </div>
      ) : null}
      {nitriteSummary ? (
        <div className="record-meta nitrite-record-meta">
          NO₂⁻ FE {formatMeanSd(nitriteSummary.faradaicEfficiencyMean, nitriteSummary.faradaicEfficiencySD, 2, "%")}
          {nitriteSummary.detectedProductsTotalFE !== null ? ` · 已检测产物 FE 合计 ${formatNumber(nitriteSummary.detectedProductsTotalFE, 2)}%` : ""}
        </div>
      ) : null}
      <div className="record-results">
        {result && summary ? (
          <div>
            <strong>{count > 1 ? formatMeanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%") : `${formatNumber(result.faradaicEfficiencyPercent, 2)}%`}</strong>
            <span>{productLabel} FE</span>
          </div>
        ) : null}
        {nitriteSummary ? (
          <div>
            <strong>{formatMeanSd(nitriteSummary.faradaicEfficiencyMean, nitriteSummary.faradaicEfficiencySD, 2, "%")}</strong>
            <span>NO₂⁻ FE</span>
          </div>
        ) : null}
      </div>
      <div className="record-bottom">
        <span>{formatDateTime(record.createdAt)}</span>
        <span className="button-row">
          <button
            className="icon-button tiny"
            onClick={(event) => {
              event.stopPropagation();
              onCopy();
            }}
            aria-label="复制"
          >
            <Copy size={15} />
          </button>
          {record.deletedAt ? (
            <button
              className="icon-button tiny"
              onClick={(event) => {
                event.stopPropagation();
                onRestore();
              }}
              aria-label="恢复"
            >
              <ArchiveRestore size={15} />
            </button>
          ) : (
            <button
              className="icon-button tiny danger"
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              aria-label="删除"
            >
              <Trash2 size={15} />
            </button>
          )}
        </span>
      </div>
    </section>
  );
}

function DetailPage({
  record,
  lab,
  onBack,
  onEdit,
  onCopy,
  onDelete,
  onRestore,
  onRestoreRevision,
  onExport,
  onToast,
}: {
  record: ExperimentRecord;
  lab: LabApi;
  onBack: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onRestoreRevision: (revisionId: string, reason: string) => Promise<{ ok: boolean; message: string }>;
  onExport: () => void;
  onToast: (message: string) => void;
}) {
  const normalized = recordWithReplicates(record);
  const template = recordTemplate(normalized);
  const curve = normalized.parameterSnapshot.standardCurve;
  const result = normalized.resultSnapshot;
  const stats = normalized.signalStatistics;
  const summary = normalized.resultSummary;
  const nitrite = normalized.nitriteByproduct;
  const nitriteSummary = nitrite?.resultSummary;
  const productLabel = primaryProductLabel(template);
  const recordRevisions = lab.revisions
    .filter((revision) => revision.experimentId === normalized.id)
    .sort((a, b) => (a.revisionNumber ?? 0) - (b.revisionNumber ?? 0));
  const [selectedRevision, setSelectedRevision] = useState<ExperimentRevision | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ExperimentRevision | null>(null);
  const [restoreReason, setRestoreReason] = useState("");
  return (
    <main className="stack detail-page">
      <div className="topbar detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">实验详情</h1>
        <button className="icon-button small" onClick={onEdit} aria-label="编辑">
          <Edit3 size={19} />
        </button>
      </div>

      <section className="card detail-hero">
        <div className="record-top">
          <div>
            <strong>{normalized.catalystName}</strong>
            <span className="status-chip" style={{ color: template.accentColor }}>
              {template.shortName}
            </span>
          </div>
          <span className="record-status-stack">
            <span className={`status-chip ${record.status === "needsReview" ? "warn" : ""}`}>
              {record.status === "needsReview" ? "需检查" : "正常"}
            </span>
            {normalized.revisionCount > 0 ? <span className="status-chip subtle">已修改 {normalized.revisionCount}</span> : null}
          </span>
        </div>
        <p>{template.name}</p>
        <div className="detail-times">
          <span>创建时间：{formatDateTime(normalized.createdAt)}</span>
          <span>修改时间：{formatDateTime(normalized.updatedAt)}</span>
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">原始数据</h2>
        <div className="detail-list">
          <span>测试电压</span>
          <strong>{formatCompact(normalized.potentialV, 2)} V {template.voltageReference}</strong>
          <span>测试时间</span>
          <strong>{normalized.durationSeconds} s</strong>
          <span>总电荷量 Q</span>
          <strong>{formatCompact(normalized.chargeC, 4)} C</strong>
          <span>{signalName(normalized)}</span>
          <strong>{formatMeanSd(stats.mean, stats.sd, 6)} · n={stats.count}</strong>
        </div>
      </section>

      {(normalized.replicateResults.length || nitrite?.replicateResults?.length) ? (
        <section className="card">
          <h2 className="card-title">检测平行数据</h2>
          {normalized.replicateResults.length ? (
            <>
              <h3 className="subsection-title">{productLabel}</h3>
              <div className="replicate-detail-list">
                {normalized.replicateResults.map((item) => (
                  <div className="replicate-detail-row" key={item.index}>
                    <span>{productLabel} 平行样 {item.index}</span>
                    <strong>{formatCompact(item.signalValue, 6)}</strong>
                    <em>{productLabel} FE {formatNumber(item.result.faradaicEfficiencyPercent, 2)}% · 产率 {formatNumber(item.result.yieldRate, 2)}</em>
                  </div>
                ))}
              </div>
              <div className="replicate-stats detail-stats">
                <div>
                  <span>平均值</span>
                  <strong>{stats.mean === null ? "—" : formatCompact(stats.mean, 5)}</strong>
                </div>
                <div>
                  <span>SD</span>
                  <strong>{stats.sd === null ? "—" : formatCompact(stats.sd, 5)}</strong>
                </div>
                <div>
                  <span>RSD</span>
                  <strong>{stats.rsdPercent === null ? "—" : `${formatNumber(stats.rsdPercent, 2)}%`}</strong>
                </div>
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      <section className="card">
        <h2 className="card-title">计算结果</h2>
        {result && summary ? (
          <div className="detail-list">
            <span>{productLabel} FE</span>
            <strong>{formatMeanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%")}</strong>
            <span>{productLabel}产率</span>
            <strong>{formatMeanSd(summary.yieldRateMean, summary.yieldRateSD, 2)} {result.yieldUnit}</strong>
            <span>{productLabel}浓度</span>
            <strong>{formatMeanSd(summary.concentrationMean, summary.concentrationSD, 4)} {result.concentrationUnit}</strong>
            <span>{result.amountLabel}</span>
            <strong>{formatMeanSd(summary.amountMean, summary.amountSD, 4)} {result.amountUnit}</strong>
            <span>理论电荷</span>
            <strong>{formatMeanSd(summary.theoreticalChargeMean, summary.theoreticalChargeSD, 4)} C</strong>
          </div>
        ) : null}
        {nitriteSummary ? (
          <div className="detail-list">
            <span>NO₂⁻ FE</span>
            <strong>{formatMeanSd(nitriteSummary.faradaicEfficiencyMean, nitriteSummary.faradaicEfficiencySD, 2, "%")}</strong>
            <span>NO₂⁻浓度</span>
            <strong>{formatMeanSd(nitriteSummary.concentrationMean, nitriteSummary.concentrationSD, 4)} {nitriteSummary.concentrationUnit}</strong>
            <span>NO₂⁻总量</span>
            <strong>{formatCompact(nitriteSummary.amountMicromolMean, 4)} μmol</strong>
            <span>NO₂⁻理论电荷</span>
            <strong>{formatCompact(nitriteSummary.theoreticalChargeCMean, 4)} C</strong>
            {nitriteSummary.detectedProductsTotalFE !== null ? (
              <>
                <span>已检测产物 FE 合计</span>
                <strong>{formatNumber(nitriteSummary.detectedProductsTotalFE, 2)}%</strong>
              </>
            ) : null}
          </div>
        ) : null}
        {!result && !nitriteSummary ? <p className="empty-state">暂无有效计算结果。</p> : null}
      </section>

      {nitrite?.enabled ? (
        <details className="card curve-residuals" open={Boolean(nitriteSummary)}>
          <summary>亚硝酸根副产物</summary>
          {nitriteSummary ? (
            <>
              <div className="detail-list">
                <span>NO₂⁻ FE</span>
                <strong>{formatMeanSd(nitriteSummary.faradaicEfficiencyMean, nitriteSummary.faradaicEfficiencySD, 2, "%")}</strong>
                <span>已检测产物 FE 合计</span>
                <strong>{nitriteSummary.detectedProductsTotalFE === null ? "—" : `${formatNumber(nitriteSummary.detectedProductsTotalFE, 2)}%`}</strong>
                <span>浓度</span>
                <strong>{formatMeanSd(nitriteSummary.concentrationMean, nitriteSummary.concentrationSD, 4)} {nitriteSummary.concentrationUnit}</strong>
                <span>总物质的量</span>
                <strong>{formatCompact(nitriteSummary.amountMicromolMean, 4)} μmol</strong>
                <span>理论电荷</span>
                <strong>{formatCompact(nitriteSummary.theoreticalChargeCMean, 4)} C</strong>
                <span>稀释倍数</span>
                <strong>{nitrite.dilutionFactor}</strong>
                <span>当前标曲</span>
                <strong>{nitrite.standardCurveSnapshot?.standardCurveName ?? "—"} · {nitrite.standardCurveSnapshot?.standardCurveConcentrationUnit ?? "—"}</strong>
              </div>
              <div className="replicate-detail-list">
                {nitrite.replicateResults?.map((item) => (
                  <div className="replicate-detail-row" key={item.index}>
                    <span>NO₂⁻平行 {item.index}</span>
                    <strong>{formatCompact(item.signalValue, 6)}</strong>
                    <em>FE {formatNumber(item.faradaicEfficiencyPercent, 2)}% · {formatCompact(item.amountMicromol, 4)} μmol</em>
                  </div>
                ))}
              </div>
              <div className="replicate-stats detail-stats">
                <div>
                  <span>吸光度均值</span>
                  <strong>{nitrite.signalStatistics?.mean === null || nitrite.signalStatistics?.mean === undefined ? "—" : formatCompact(nitrite.signalStatistics.mean, 5)}</strong>
                </div>
                <div>
                  <span>SD</span>
                  <strong>{nitrite.signalStatistics?.sd === null || nitrite.signalStatistics?.sd === undefined ? "—" : formatCompact(nitrite.signalStatistics.sd, 5)}</strong>
                </div>
                <div>
                  <span>RSD</span>
                  <strong>{nitrite.signalStatistics?.rsdPercent === null || nitrite.signalStatistics?.rsdPercent === undefined ? "—" : `${formatNumber(nitrite.signalStatistics.rsdPercent, 2)}%`}</strong>
                </div>
              </div>
            </>
          ) : (
            <p className="empty-state">{nitrite.errorMessage ?? "未保存有效 NO₂⁻副产物结果。"}</p>
          )}
          <AnomalyList flags={nitrite.anomalies ?? []} />
        </details>
      ) : null}

      <section className="card">
        <div className="section-heading">
          <h2>实验平行</h2>
          {normalized.parallelGroupId ? <span className="status-chip">已分组</span> : <span className="status-chip subtle">未分组</span>}
        </div>
        {normalized.parallelGroupId ? (
          <>
            <div className="detail-list">
              <span>分组名称</span>
              <strong>{normalized.parallelGroupLabel ?? normalized.parallelGroupId}</strong>
              <span>组内编号</span>
              <strong>{normalized.parallelIndex ?? "—"}</strong>
            </div>
            <button
              className="secondary-button compact"
              onClick={async () => {
                const response = await lab.clearRecordParallelGroup(normalized.id);
                onToast(response.message);
              }}
            >
              清除实验平行标记
            </button>
          </>
        ) : (
          <p className="muted-copy">这里用于多次独立电解实验的平行分组；检测平行样仍保存在上方“检测平行数据”中。</p>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">参数快照</h2>
        <div className="detail-list">
          <span>电子转移数</span>
          <strong>{template.electronNumber}</strong>
          <span>标曲 k</span>
          <strong>{curve.slope}</strong>
          <span>标曲 b</span>
          <strong>{curve.intercept}</strong>
          <span>体积 / 面积</span>
          <strong>{template.electrolyteVolumeMl} mL / {template.electrodeAreaCm2} cm²</strong>
          <span>稀释倍数</span>
          <strong>{template.dilutionFactor}</strong>
        </div>
      </section>

      <section className="card">
        <div className="section-heading">
          <h2>修订历史</h2>
          <span className="status-chip subtle">{recordRevisions.length} 个版本</span>
        </div>
        {recordRevisions.length ? (
          <div className="revision-list">
            {recordRevisions.map((revision) => (
              <button className="revision-row" key={revision.id} onClick={() => setSelectedRevision(revision)}>
                <span>
                  <strong>版本 {revision.revisionNumber ?? "旧"}</strong>
                  <em>{formatDateTime(revision.changedAt)} · {revision.actionType === "created" ? "创建" : revision.actionType === "restored" ? "恢复" : "编辑"}</em>
                </span>
                <span>{displayChangedFields(revision.changedFields).slice(0, 2).join("、") || "初始版本"} <ChevronRight size={15} /></span>
              </button>
            ))}
          </div>
        ) : <p className="empty-state">旧版本未记录修订历史。</p>}
      </section>

      <div className="detail-actions">
        <button onClick={onEdit}>
          <Edit3 size={18} />
          编辑
        </button>
        <button onClick={onCopy}>
          <Copy size={18} />
          复制为新实验
        </button>
        <button onClick={onExport}>
          <FileDown size={18} />
          导出
        </button>
        {normalized.deletedAt ? (
          <button onClick={onRestore}>
            <ArchiveRestore size={18} />
            恢复
          </button>
        ) : (
          <button className="danger" onClick={onDelete}>
            <Trash2 size={18} />
            删除
          </button>
        )}
      </div>
      {selectedRevision ? (
        <RevisionDetailSheet
          revision={selectedRevision}
          onClose={() => setSelectedRevision(null)}
          onRestore={() => {
            setRestoreTarget(selectedRevision);
            setRestoreReason("");
            setSelectedRevision(null);
          }}
        />
      ) : null}
      {restoreTarget ? (
        <BottomSheet title="恢复历史版本" onClose={() => setRestoreTarget(null)}>
          <p className="muted-copy">这会将版本 {restoreTarget.revisionNumber ?? "历史"} 复制为新的当前版本，不会删除后续修订。</p>
          <label className="form-row">
            <span className="form-label">恢复原因</span>
            <span className="form-control"><textarea value={restoreReason} onChange={(event) => setRestoreReason(event.target.value)} placeholder="例如：恢复原始实验参数" rows={3} /></span>
          </label>
          <div className="confirm-actions">
            <button className="secondary-button" onClick={() => setRestoreTarget(null)}>取消</button>
            <button className="primary-button" onClick={async () => {
              const response = await onRestoreRevision(restoreTarget.id, restoreReason);
              onToast(response.message);
              if (response.ok) setRestoreTarget(null);
            }}>恢复为当前版本</button>
          </div>
        </BottomSheet>
      ) : null}
    </main>
  );
}

function RevisionDetailSheet({
  revision,
  onClose,
  onRestore,
}: {
  revision: ExperimentRevision;
  onClose: () => void;
  onRestore: () => void;
}) {
  const before = revision.beforeSnapshot ?? revision.previousData;
  const after = revision.afterSnapshot ?? revision.newData;
  const fields = revision.changedFields ?? [];
  const valueFor = (snapshot: ExperimentRecord | undefined, field: string) => {
    if (!snapshot) return "—";
    const values: Record<string, unknown> = {
      catalystName: snapshot.catalystName,
      reactionTemplateId: snapshot.reactionTemplateName,
      potentialV: snapshot.potentialV,
      durationSeconds: snapshot.durationSeconds,
      chargeC: snapshot.chargeC,
      signalValues: snapshot.signalValues,
      nitriteSignalValues: snapshot.nitriteByproduct?.signalValues,
      dilutionFactor: snapshot.parameterSnapshot.template.dilutionFactor,
      electrolyteVolumeMl: snapshot.parameterSnapshot.template.electrolyteVolumeMl,
      electrodeAreaCm2: snapshot.parameterSnapshot.template.electrodeAreaCm2,
      standardCurve: snapshot.parameterSnapshot.standardCurveSnapshot?.standardCurveName ?? snapshot.parameterSnapshot.standardCurve.name,
      result: snapshot.resultSummary ?? snapshot.resultSnapshot,
    };
    return typeof values[field] === "string" ? values[field] as string : JSON.stringify(values[field] ?? "—");
  };
  return (
    <BottomSheet title={`版本 ${revision.revisionNumber ?? "历史"}`} onClose={onClose}>
      <div className="saved-record-summary">
        <strong>{revision.actionType === "created" ? "创建" : revision.actionType === "restored" ? "恢复" : "编辑"}</strong>
        <span>{formatDateTime(revision.changedAt)} · {revision.appVersion ?? "旧版本"}</span>
        {revision.changeReason ? <span>原因：{revision.changeReason}</span> : null}
      </div>
      <div className="revision-diff-list">
        {fields.map((field, index) => (
          <div className="revision-diff-row" key={`${field}-${index}`}>
            <strong>{displayChangedFields([field])[0]}</strong>
            <span>{valueFor(before, field)} → {valueFor(after, field)}</span>
          </div>
        ))}
      </div>
      {revision.actionType !== "created" ? <button className="secondary-button" onClick={onRestore}>恢复为当前版本</button> : null}
    </BottomSheet>
  );
}

function EditRecordPage({
  record,
  lab,
  onBack,
  onSaved,
}: {
  record: ExperimentRecord;
  lab: LabApi;
  onBack: () => void;
  onSaved: (message: string, record?: ExperimentRecord, ok?: boolean) => void;
}) {
  const normalized = recordWithReplicates(record);
  const [showReplicates, setShowReplicates] = useState(false);
  const [changeReason, setChangeReason] = useState("");
  const [input, setInput] = useState<ExperimentInput>({
    reactionTemplateId: normalized.reactionTemplateId,
    catalystName: normalized.catalystName,
    potentialV: normalized.potentialV,
    durationSeconds: normalized.durationSeconds,
    chargeC: normalized.chargeC,
    signalValues: normalized.signalValues,
    signalValue: normalized.signalValues[0] ?? null,
    nitriteByproduct: normalized.inputSnapshot.nitriteByproduct,
  });
  const template = normalized.parameterSnapshot.template;
  const curve = normalized.parameterSnapshot.standardCurve;
  const signalLabel = signalDisplayName(template);
  const signalValues = getInputSignalValues(input);
  const signalStats = signalStatistics(signalValues);
  const hasSignalReplicates = signalValues.length > 1;
  const preview = useMemo(() => {
    try {
      return calculateExperimentReplicates({ input, template, standardCurve: curve });
    } catch {
      return null;
    }
  }, [curve, input, template]);

  async function saveEdit() {
    const response = await lab.updateRecord(record.id, input);
    onSaved(response.message, response.record, response.ok);
  }

  return (
    <main className="stack">
      <div className="topbar detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">编辑实验</h1>
        <button className="icon-button small" onClick={saveEdit} aria-label="保存">
          <Check size={20} />
        </button>
      </div>
      <section className="card input-card">
        <div className="section-heading">
          <h2>{template.shortName}</h2>
          <span className="status-chip">第 {record.revisionCount + 1} 次修订</span>
        </div>
        <div className="form-list">
          <TextRow
            label="催化剂名称"
            value={input.catalystName}
            suggestions={lab.suggestions}
            placeholder="Bi-CeOx"
            onChange={(value) => setInput((current) => ({ ...current, catalystName: value }))}
          />
          <NumericRow
            label="测试电压"
            value={input.potentialV}
            allowNegative
            unit={template.voltageReference}
            placeholder="-1.20"
            onChange={(value) => setInput((current) => ({ ...current, potentialV: value }))}
          />
          <NumericRow
            label="测试时间"
            value={input.durationSeconds}
            unit="s"
            placeholder="5400"
            onChange={(value) => setInput((current) => ({ ...current, durationSeconds: value }))}
          />
          {formatDuration(input.durationSeconds) ? <p className="inline-hint">{formatDuration(input.durationSeconds)}</p> : null}
          <NumericRow
            label="总电荷量 Q"
            value={input.chargeC}
            unit="C"
            placeholder="320.0"
            onChange={(value) => setInput((current) => ({ ...current, chargeC: value }))}
          />
          <div
            className={`form-row signal-row ${hasSignalReplicates ? "summary" : ""}`}
            role={hasSignalReplicates ? "button" : undefined}
            tabIndex={hasSignalReplicates ? 0 : undefined}
            onClick={() => hasSignalReplicates && setShowReplicates(true)}
            onKeyDown={(event) => {
              if (hasSignalReplicates && (event.key === "Enter" || event.key === " ")) setShowReplicates(true);
            }}
          >
            <span className="form-label signal-label">
              <span>{signalLabel}</span>
              <button
                type="button"
                className="inline-link"
                onClick={(event) => {
                  event.stopPropagation();
                  setShowReplicates(true);
                }}
              >
                ＋检测平行
              </button>
            </span>
            {hasSignalReplicates ? (
              <span className="form-control signal-summary">
                <button type="button" className="replicate-count" onClick={() => setShowReplicates(true)}>
                  {signalValues.length}个平行样 <ChevronRight size={14} />
                </button>
                <strong>{formatMeanSd(signalStats.mean, signalStats.sd, 3)}</strong>
              </span>
            ) : (
              <span className="form-control">
                <input
                  value={input.signalValue ?? input.signalValues?.[0] ?? ""}
                  onChange={(event) => {
                    const value = parseOptionalNumber(event.target.value);
                    setInput((current) => ({ ...current, signalValue: value, signalValues: value === null ? [null] : [value] }));
                  }}
                  inputMode="decimal"
                  pattern="[0-9]*[.]?[0-9]*"
                  placeholder="0.426"
                  type="number"
                  step="any"
                />
              </span>
            )}
          </div>
        </div>
      </section>
      <section className="card">
        <label className="form-row">
          <span className="form-label">修改原因</span>
          <span className="form-control"><textarea value={changeReason} onChange={(event) => setChangeReason(event.target.value)} placeholder="涉及计算参数时必填" rows={3} /></span>
        </label>
      </section>
      {preview ? (
        <section className="card result-card">
          <div className="section-heading">
            <h2>重新计算结果</h2>
            {preview.result.anomalyFlags.length ? <span className="status-chip warn">需检查</span> : <span className="status-chip">正常</span>}
          </div>
          <div className="result-primary">
            <div>
              <span className="metric-label">法拉第效率</span>
              <strong>{formatMeanSd(preview.resultSummary.faradaicEfficiencyMean, preview.resultSummary.faradaicEfficiencySD, 2, "%")}</strong>
            </div>
            <div>
              <span className="metric-label">产率</span>
              <strong>{formatMeanSd(preview.resultSummary.yieldRateMean, preview.resultSummary.yieldRateSD, 2)}</strong>
              <span className="metric-unit">{preview.result.yieldUnit}</span>
            </div>
          </div>
        </section>
      ) : (
        <section className="card">
          <p className="empty-state">输入完整后会自动重新计算。</p>
        </section>
      )}
      <div className="save-dock">
        <button className="primary-button" onClick={saveEdit}>
          保存修改
        </button>
      </div>
      {showReplicates ? (
        <ReplicateSheet
          template={template}
          initialValues={input.signalValues ?? (input.signalValue === null || input.signalValue === undefined ? [] : [input.signalValue])}
          onDone={(values) => setInput((current) => ({ ...current, signalValues: values, signalValue: values.find((value): value is number => typeof value === "number" && Number.isFinite(value)) ?? null }))}
          onClose={() => setShowReplicates(false)}
          onToast={onSaved}
        />
      ) : null}
    </main>
  );
}

const recordTimeOptions: Array<{ value: RecordTimeFilter; label: string; description?: string }> = [
  { value: "all", label: "全部时间" },
  { value: "today", label: "今天" },
  { value: "last7", label: "最近7天" },
  { value: "last30", label: "最近30天" },
  { value: "thisMonth", label: "本月" },
  { value: "lastMonth", label: "上个月" },
  { value: "thisYear", label: "本年度" },
  { value: "custom", label: "自定义日期范围", description: "输入 YYYY-MM-DD" },
];

const recordSortOptions: Array<{ value: RecordSortKey; label: string }> = [
  { value: "createdDesc", label: "最新记录优先" },
  { value: "createdAsc", label: "最早记录优先" },
  { value: "potentialAsc", label: "电位从低到高" },
  { value: "potentialDesc", label: "电位从高到低" },
  { value: "feDesc", label: "FE 从高到低" },
  { value: "feAsc", label: "FE 从低到高" },
  { value: "yieldDesc", label: "产率从高到低" },
  { value: "yieldAsc", label: "产率从低到高" },
];

const insightTimeOptions: Array<{ value: InsightTimeRangeKey; label: string; description?: string }> = [
  { value: "last3", label: "近3个月" },
  { value: "last6", label: "近6个月" },
  { value: "last12", label: "近12个月" },
  { value: "year", label: "本年度" },
  { value: "custom", label: "自定义范围", description: "输入 YYYY-MM-DD" },
];

function timeFilterLabel(filter: RecordTimeFilter, customStart: string, customEnd: string) {
  if (filter === "custom" && customStart && customEnd) return `${customStart} 至 ${customEnd}`;
  return recordTimeOptions.find((option) => option.value === filter)?.label ?? "全部时间";
}

function insightTimeLabel(filter: InsightTimeRangeKey, customStart: string, customEnd: string) {
  if (filter === "custom" && customStart && customEnd) return `${customStart} 至 ${customEnd}`;
  return insightTimeOptions.find((option) => option.value === filter)?.label ?? "近12个月";
}

function savedRecordFilters(): Partial<RecordFilterState> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem("electro-record-filters") ?? "{}") as Partial<RecordFilterState>;
  } catch {
    return {};
  }
}

function defaultRecordFilters(): RecordFilterState {
  const saved = savedRecordFilters();
  return {
    query: saved.query ?? "",
    reactionTemplateId: saved.reactionTemplateId ?? "all",
    timeFilter: saved.timeFilter ?? "all",
    customStart: saved.customStart ?? "",
    customEnd: saved.customEnd ?? "",
    sort: saved.sort ?? "createdDesc",
    quickFilter: saved.quickFilter ?? "all",
    showTrash: saved.showTrash ?? false,
  };
}

function CustomDateSheet({
  initialStart,
  initialEnd,
  onApply,
  onClose,
}: {
  initialStart: string;
  initialEnd: string;
  onApply: (start: string, end: string) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  return (
    <BottomSheet title="自定义日期范围" onClose={onClose}>
      <div className="date-range-form">
        <label>
          <span>开始日期</span>
          <input value={start} onChange={(event) => setStart(event.target.value)} placeholder="2026-07-01" inputMode="numeric" />
        </label>
        <label>
          <span>结束日期</span>
          <input value={end} onChange={(event) => setEnd(event.target.value)} placeholder="2026-07-31" inputMode="numeric" />
        </label>
      </div>
      <div className="confirm-actions">
        <button className="secondary-button" onClick={() => onApply("", "")}>
          重置
        </button>
        <button className="primary-button" onClick={() => onApply(start.trim(), end.trim())}>
          应用
        </button>
      </div>
    </BottomSheet>
  );
}

function CatalystSelectSheet({
  options,
  value,
  totalCount,
  latestDate,
  onSelect,
  onClose,
}: {
  options: Array<{ name: string; count: number; lastUsedAt: string }>;
  value: string;
  totalCount: number;
  latestDate?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = options.filter((option) => option.name.toLowerCase().includes(normalizedQuery));
  const rows = [
    {
      name: "all",
      label: "全部材料",
      count: totalCount,
      lastUsedAt: latestDate ?? "",
    },
    ...filtered.map((option) => ({
      name: option.name,
      label: option.name,
      count: option.count,
      lastUsedAt: option.lastUsedAt,
    })),
  ];

  return (
    <BottomSheet title="选择材料" onClose={onClose}>
      <div className="search-box sheet-search">
        <Search size={17} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索材料名称" />
      </div>
      <div className="select-list">
        {rows.map((option) => (
          <button
            className={`select-row ${option.name === value ? "active" : ""}`}
            key={option.name}
            onClick={() => {
              onSelect(option.name);
              onClose();
            }}
          >
            <span className="select-check">{option.name === value ? <Check size={17} /> : null}</span>
            <span>
              <strong>{option.label}</strong>
              <em>
                {option.count} 条实验
                {option.lastUsedAt ? ` · 最近 ${option.lastUsedAt.slice(0, 10)}` : ""}
              </em>
            </span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

function RecordsPage({
  lab,
  onToast,
  onOpenCalculator,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenCalculator: () => void;
}) {
  const [filters, setFilters] = useState<RecordFilterState>(() => defaultRecordFilters());
  const [openFilter, setOpenFilter] = useState<"reaction" | "time" | "sort" | "customDate" | null>(null);
  const [selected, setSelected] = useState<ExperimentRecord | null>(null);
  const [editing, setEditing] = useState<ExperimentRecord | null>(null);
  const activeFilterCount = hasActiveRecordFilters(filters);
  const reactionOptions = [
    { value: "all", label: "全部反应", description: "不限定反应模板" },
    ...lab.templates.map((template) => ({
      value: template.id,
      label: template.shortName,
      description: template.name,
    })),
  ];
  const reactionLabel =
    lab.templates.find((template) => template.id === filters.reactionTemplateId)?.shortName ?? "全部反应";
  const sortLabel = recordSortOptions.find((option) => option.value === filters.sort)?.label ?? "最新记录优先";

  useEffect(() => {
    window.localStorage.setItem("electro-record-filters", JSON.stringify(filters));
  }, [filters]);

  const records = useMemo(() => {
    return applyRecordFilters(lab.records, filters);
  }, [filters, lab.records]);

  function patchFilters(patch: Partial<RecordFilterState>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  function clearFilters() {
    setFilters((current) => ({
      ...current,
      query: "",
      reactionTemplateId: "all",
      timeFilter: "all",
      customStart: "",
      customEnd: "",
      sort: "createdDesc",
      quickFilter: "all",
    }));
  }

  if (editing) {
    return (
      <EditRecordPage
        record={editing}
        lab={lab}
        onBack={() => setEditing(null)}
        onSaved={(message, updated, ok = true) => {
          onToast(message);
          if (!ok) return;
          setEditing(null);
          if (updated) setSelected(updated);
        }}
      />
    );
  }

  if (selected) {
    return (
      <DetailPage
        record={selected}
        lab={lab}
        onBack={() => setSelected(null)}
        onEdit={() => setEditing(selected)}
        onCopy={() => {
          lab.duplicateRecord(selected);
          onToast("已创建新实验草稿，检测数据已清空");
          onOpenCalculator();
        }}
        onRestoreRevision={async (revisionId, reason) => {
          const response = await lab.restoreRevision(selected.id, revisionId, reason);
          if (response.ok && response.record) setSelected(response.record);
          return response;
        }}
        onDelete={() => {
          lab.softDelete(selected.id);
          onToast("已移入回收站");
          setSelected(null);
        }}
        onRestore={() => {
          lab.restoreRecord(selected.id);
          onToast("已恢复记录");
          setSelected(null);
        }}
        onExport={() => downloadText(`${selected.catalystName}.csv`, recordsToCsv([selected]), "text/csv;charset=utf-8")}
        onToast={onToast}
      />
    );
  }

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <h1 className="page-title">实验记录</h1>
        <button className="icon-button" onClick={() => patchFilters({ showTrash: !filters.showTrash })} aria-label="回收站">
          {filters.showTrash ? <BookOpen size={20} /> : <Trash2 size={20} />}
        </button>
      </div>
      <div className="toolbar">
        <div className="search-row">
          <div className="search-box">
            <Search size={17} />
            <input value={filters.query} onChange={(event) => patchFilters({ query: event.target.value })} placeholder="搜索催化剂名称" />
          </div>
          <button className="icon-button" aria-label="清除筛选" onClick={clearFilters}>
            <ListFilter size={20} />
          </button>
        </div>
        <div className="filter-chip-row">
          <FilterChip
            label={reactionLabel}
            active={filters.reactionTemplateId !== "all"}
            onClick={() => setOpenFilter("reaction")}
            onClear={() => patchFilters({ reactionTemplateId: "all" })}
          />
          <FilterChip
            label={timeFilterLabel(filters.timeFilter, filters.customStart, filters.customEnd)}
            active={filters.timeFilter !== "all"}
            onClick={() => setOpenFilter("time")}
            onClear={() => patchFilters({ timeFilter: "all", customStart: "", customEnd: "" })}
          />
          <FilterChip
            label={sortLabel}
            active={filters.sort !== "createdDesc"}
            onClick={() => setOpenFilter("sort")}
            onClear={() => patchFilters({ sort: "createdDesc" })}
          />
        </div>
        <div className="segmented-filter" aria-label="记录快捷筛选">
          {[
            ["all", "全部"],
            ["needsReview", "异常"],
            ["modified", "已修改"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={filters.quickFilter === key ? "active" : ""}
              onClick={() => patchFilters({ quickFilter: key as RecordQuickFilter })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="record-count">
        {filters.showTrash ? "回收站" : `共 ${records.length} 条记录`}
        {activeFilterCount ? (
          <button onClick={clearFilters}>
            清除全部筛选
          </button>
        ) : null}
      </div>
      {records.length ? (
        records.map((record) => (
          <RecordCard
            key={record.id}
            record={record}
            onOpen={() => setSelected(record)}
            onCopy={() => {
              lab.duplicateRecord(record);
              onToast("已复制到计算页");
              onOpenCalculator();
            }}
            onDelete={() => {
              lab.softDelete(record.id);
              onToast("已移入回收站");
            }}
            onRestore={() => {
              lab.restoreRecord(record.id);
              onToast("已恢复记录");
            }}
          />
        ))
      ) : (
        <section className="card">
          <p className="empty-state">{filters.showTrash ? "回收站暂无记录" : activeFilterCount ? "没有符合当前条件的实验记录" : "暂无实验记录"}</p>
          {!filters.showTrash && activeFilterCount ? (
            <button className="secondary-button" onClick={clearFilters}>
              清除全部筛选
            </button>
          ) : null}
        </section>
      )}
      {openFilter === "reaction" ? (
        <SingleSelectSheet
          title="选择反应类型"
          options={reactionOptions}
          value={filters.reactionTemplateId}
          onSelect={(value) => patchFilters({ reactionTemplateId: value })}
          onClose={() => setOpenFilter(null)}
        />
      ) : null}
      {openFilter === "time" ? (
        <SingleSelectSheet
          title="选择时间范围"
          options={recordTimeOptions}
          value={filters.timeFilter}
          onSelect={(value) => {
            if (value === "custom") {
              patchFilters({ timeFilter: "custom" });
              setOpenFilter("customDate");
              return false;
            }
            patchFilters({ timeFilter: value, customStart: "", customEnd: "" });
          }}
          onClose={() => setOpenFilter(null)}
        />
      ) : null}
      {openFilter === "sort" ? (
        <SingleSelectSheet
          title="选择排序方式"
          options={recordSortOptions}
          value={filters.sort}
          onSelect={(value) => patchFilters({ sort: value })}
          onClose={() => setOpenFilter(null)}
        />
      ) : null}
      {openFilter === "customDate" ? (
        <CustomDateSheet
          initialStart={filters.customStart}
          initialEnd={filters.customEnd}
          onApply={(customStart, customEnd) => {
            patchFilters({
              timeFilter: customStart && customEnd ? "custom" : "all",
              customStart,
              customEnd,
            });
            setOpenFilter(null);
          }}
          onClose={() => setOpenFilter(null)}
        />
      ) : null}
    </main>
  );
}

function CalendarPanel({ records }: { records: ExperimentRecord[] }) {
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthText = `${year} 年 ${month + 1} 月`;
  const firstWeekday = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: firstWeekday + days }, (_, index) =>
    index < firstWeekday ? null : new Date(year, month, index - firstWeekday + 1),
  );
  const byDay = new Map<string, ExperimentRecord[]>();
  records.forEach((record) => {
    const key = record.createdAt.slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), record]);
  });
  const selectedRecords = selectedDay ? byDay.get(selectedDay) ?? [] : [];

  return (
    <section className="card">
      <div className="section-heading">
        <h2>
          <CalendarDays size={18} />
          实验日历
        </h2>
        <div className="calendar-nav">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="上个月">
            <ChevronLeft size={18} />
          </button>
          <strong>{monthText}</strong>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="下个月">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {["日", "一", "二", "三", "四", "五", "六"].map((day) => (
          <span className="calendar-week" key={day}>
            {day}
          </span>
        ))}
        {cells.map((day, index) => {
          const key = day ? day.toISOString().slice(0, 10) : `blank-${index}`;
          const count = day ? byDay.get(key)?.length ?? 0 : 0;
          const hasWarn = day ? byDay.get(key)?.some((record) => record.status === "needsReview") : false;
          return (
            <button
              key={key}
              disabled={!day}
              className={`calendar-day ${selectedDay === key ? "active" : ""}`}
              onClick={() => day && setSelectedDay(key)}
            >
              {day ? day.getDate() : ""}
              {count ? <i className={hasWarn ? "warn" : ""}>{count}</i> : null}
            </button>
          );
        })}
      </div>
      <div className="calendar-summary">
        {selectedDay ? `${selectedDay} · ${selectedRecords.length} 条实验` : "点击有标记日期查看当天实验"}
      </div>
      {selectedRecords.slice(0, 3).map((record) => {
        const summary = recordWithReplicates(record).resultSummary;
        return (
          <div className="mini-record" key={record.id}>
            <strong>{record.catalystName}</strong>
            <span>{recordTemplate(record).shortName}</span>
            <b>{summary ? `${formatNumber(summary.faradaicEfficiencyMean, 2)}%` : "—"}</b>
          </div>
        );
      })}
    </section>
  );
}

function InsightsPage({ lab }: { lab: LabApi }) {
  const activeRecords = lab.records.filter((record) => !record.deletedAt);
  const catalystOptions = useMemo(() => buildCatalystOptions(activeRecords), [activeRecords]);
  const savedCatalyst = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-catalyst");
  const savedReaction = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-reaction");
  const savedRange = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-range");
  const [selectedCatalyst, setSelectedCatalyst] = useState(() => (savedCatalyst && savedCatalyst !== "all" ? savedCatalyst : ""));
  const [reactionFilter, setReactionFilter] = useState(() => savedReaction ?? "all");
  const [timeRange, setTimeRange] = useState<InsightTimeRangeKey>(() =>
    savedRange === "last3" || savedRange === "last6" || savedRange === "last12" || savedRange === "year" || savedRange === "custom"
      ? savedRange
      : "last12",
  );
  const [customStart, setCustomStart] = useState(() => (typeof window === "undefined" ? "" : window.localStorage.getItem("electro-insight-start") ?? ""));
  const [customEnd, setCustomEnd] = useState(() => (typeof window === "undefined" ? "" : window.localStorage.getItem("electro-insight-end") ?? ""));
  const [openSheet, setOpenSheet] = useState<"catalyst" | "reaction" | "range" | "customRange" | "exclusions" | null>(null);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [focusedRecordId, setFocusedRecordId] = useState<string | null>(null);
  const resetInsightDetailState = () => {
    setFocusedRecordId(null);
    setExpandedMonth(null);
  };
  const effectiveCatalyst = useMemo(
    () => (selectedCatalyst && catalystOptions.some((option) => option.name === selectedCatalyst) ? selectedCatalyst : ""),
    [catalystOptions, selectedCatalyst],
  );

  useEffect(() => {
    window.localStorage.setItem("electro-insight-catalyst", effectiveCatalyst);
    window.localStorage.setItem("electro-insight-reaction", reactionFilter);
    window.localStorage.setItem("electro-insight-range", timeRange);
    window.localStorage.setItem("electro-insight-start", customStart);
    window.localStorage.setItem("electro-insight-end", customEnd);
  }, [customEnd, customStart, effectiveCatalyst, reactionFilter, timeRange]);

  const dateRange = useMemo(
    () => buildDateRange(timeRange, new Date(), { start: customStart, end: customEnd }),
    [customEnd, customStart, timeRange],
  );
  const selectedReactionTemplate = lab.templates.find((template) => template.id === reactionFilter);
  const selectedReactionLabel = selectedReactionTemplate?.shortName ?? "选择反应";
  const isTimeRangeComplete = timeRange !== "custom" || Boolean(customStart && customEnd);
  const isInsightFilterComplete = Boolean(isTimeRangeComplete && effectiveCatalyst && reactionFilter !== "all" && selectedReactionTemplate);
  const insight = useMemo(() => {
    if (!isInsightFilterComplete) return emptyMaterialInsight(dateRange);
    return buildMaterialInsight({
      records: activeRecords,
      templates: lab.templates,
      catalystName: effectiveCatalyst,
      reactionTemplateId: reactionFilter,
      range: dateRange,
    });
  }, [activeRecords, dateRange, effectiveCatalyst, isInsightFilterComplete, lab.templates, reactionFilter]);
  const selectedFeLabel = selectedReactionTemplate ? `${primaryProductLabel(selectedReactionTemplate)} FE` : "FE";
  const selectedCatalystLabel = effectiveCatalyst || "选择材料";
  const totalLatest = catalystOptions[0]?.lastUsedAt;
  const countTrendData = insight.dailyCounts;
  const trendTitle = `${selectedCatalystLabel} · 实验数量`;
  const monthlyWithData = insight.monthly.filter((item) => item.count > 0);
  const focusedRecord = focusedRecordId ? insight.records.find((record) => record.id === focusedRecordId) : null;
  const parallelGroups = useMemo(() => (isInsightFilterComplete ? calculateParallelGroups(insight.records) : []), [insight.records, isInsightFilterComplete]);

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <h1 className="page-title">数据洞察</h1>
      </div>
      <section className="insight-filter-panel">
        <button className="material-selector" onClick={() => setOpenSheet("catalyst")}>
          <span>当前材料</span>
          <strong>{selectedCatalystLabel}</strong>
          <ChevronDown size={18} />
        </button>
        <div className="filter-chip-row two">
          <FilterChip
            label={selectedReactionLabel}
            active={reactionFilter !== "all"}
            onClick={() => setOpenSheet("reaction")}
            onClear={() => {
              setReactionFilter("all");
              resetInsightDetailState();
            }}
          />
          <FilterChip
            label={insightTimeLabel(timeRange, customStart, customEnd)}
            active={timeRange !== "last12"}
            onClick={() => setOpenSheet("range")}
            onClear={() => {
              setTimeRange("last12");
              setCustomStart("");
              setCustomEnd("");
              resetInsightDetailState();
            }}
          />
        </div>
        <div className="filter-context">
          <span>{selectedCatalystLabel}</span>
          <span>{selectedReactionLabel}</span>
          <span>{insightTimeLabel(timeRange, customStart, customEnd)}</span>
        </div>
      </section>
      <section className="card insight-scope-card">
        <div className="section-heading">
          <h2>当前比较范围</h2>
          <span className={`status-chip ${isInsightFilterComplete ? "success" : ""}`}>{isInsightFilterComplete ? `${insight.records.length} 条记录` : "待完成筛选"}</span>
        </div>
        <p className="muted-copy">{selectedCatalystLabel} · {selectedReactionLabel} · {insightTimeLabel(timeRange, customStart, customEnd)}</p>
        {isInsightFilterComplete && insight.records.length ? (
          <div className="insight-scope-stats">
            <span>实验数量 <b>{insight.assessment.experimentCountRecords.length}</b></span>
            <span>FE可比 <b>{insight.assessment.ammoniaFeRecords.length}</b></span>
            <span>产率可比 <b>{insight.assessment.yieldRecords.length}</b></span>
          </div>
        ) : null}
      </section>
      {!catalystOptions.length ? (
        <section className="card">
          <p className="empty-state">暂无实验记录</p>
        </section>
      ) : !isInsightFilterComplete ? (
        <section className="card">
          <p className="empty-state">
            请选择时间范围、催化剂和反应类型
            <br />
            完成筛选后，将展示实验数量、{selectedFeLabel}与产率趋势。
          </p>
        </section>
      ) : insight.records.length === 0 ? (
        <section className="card">
          <p className="empty-state">
            当前筛选条件下暂无实验记录
            <br />
            可以调整时间范围、催化剂或反应类型后重试。
          </p>
        </section>
      ) : null}
      {isInsightFilterComplete && insight.records.length ? (
        <>
          <section className="summary-grid">
            <div>
              <span>实验总数</span>
              <strong>{insight.summary.totalCount}</strong>
            </div>
            <div>
              <span>有效实验</span>
              <strong>{insight.summary.effectiveCount}</strong>
            </div>
            <div>
              <span>平均 {selectedFeLabel}</span>
              <strong>{insight.summary.avgFe === null ? "—" : `${formatNumber(insight.summary.avgFe, 1)}%`}</strong>
            </div>
            <div>
              <span>最高 {selectedFeLabel}</span>
              <strong>{insight.summary.maxFe === null ? "—" : `${formatNumber(insight.summary.maxFe, 1)}%`}</strong>
            </div>
            <div>
              <span>平均产率</span>
              <strong>{insight.summary.avgYield === null ? "—" : formatNumber(insight.summary.avgYield, 2)}</strong>
            </div>
            <div>
              <span>异常实验</span>
              <strong>{insight.summary.anomalyCount}</strong>
            </div>
          </section>
          {!insight.summary.comparable && insight.records.length ? (
            <section className="card notice-card">
              <AlertTriangle size={17} />
              <p>
                当前记录暂不直接平均：{insight.summary.comparabilityReasons.join("、")}。请选择具体反应或统一实验条件后查看平均 {selectedFeLabel}、平均产率和性能趋势。
              </p>
              {insight.assessment.excludedRecords.length ? <button className="secondary-button compact" onClick={() => setOpenSheet("exclusions")}>查看排除原因</button> : null}
            </section>
          ) : null}
          {insight.summary.comparable && insight.assessment.excludedRecords.length ? (
            <section className="card notice-card">
              <AlertTriangle size={17} />
              <p>有 {insight.assessment.excludedRecords.length} 条记录缺少可用于当前图表的有效数据，未按 0 计入。</p>
              <button className="secondary-button compact" onClick={() => setOpenSheet("exclusions")}>查看排除原因</button>
            </section>
          ) : null}
          <section className="card">
            <div className="section-heading">
              <h2>{trendTitle}</h2>
            </div>
            <p className="muted-copy">{selectedReactionLabel} · {insightTimeLabel(timeRange, customStart, customEnd)}</p>
            {countTrendData.length ? (
              <div className="chart-box">
                <ResponsiveContainer>
                  <BarChart data={countTrendData}>
                    <XAxis dataKey="date" tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip cursor={false} />
                    <Bar dataKey="count" fill="var(--accent)" radius={[12, 12, 12, 12]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="empty-state">当前筛选条件下暂无实验数量数据。</p>
            )}
          </section>
      <section className="card">
        <div className="section-heading">
          <h2>月度明细 · {selectedCatalystLabel}</h2>
        </div>
        {monthlyWithData.length ? (
          <div className="month-detail-list">
            {monthlyWithData.map((item) => (
              <button
                className={`month-detail-card ${expandedMonth === item.month ? "active" : ""}`}
                key={item.month}
                onClick={() => setExpandedMonth((current) => (current === item.month ? null : item.month))}
              >
                <strong>{formatMonthTitle(item.month)}</strong>
                <span>实验数 <b>{item.count}</b></span>
                <span>平均 {selectedFeLabel} <b>{item.avgFe === null ? "—" : `${formatNumber(item.avgFe, 2)}%`}</b></span>
                <span>最高 {selectedFeLabel} <b>{item.maxFe === null ? "—" : `${formatNumber(item.maxFe, 2)}%`}</b></span>
                <span>平均产率 <b>{item.avgYield === null ? "—" : formatNumber(item.avgYield, 2)}</b></span>
                <span>异常记录 <b>{item.anomalyCount}</b></span>
                {expandedMonth === item.month ? (
                  <em>{item.records.map((record) => `${record.catalystName} · ${record.parameterSnapshot.template.shortName}`).join(" / ")}</em>
                ) : null}
              </button>
            ))}
          </div>
        ) : (
          <p className="empty-state">暂无月度明细。</p>
        )}
      </section>
      <section className="card">
        <div className="section-heading">
          <h2>{selectedCatalystLabel} · {selectedFeLabel} vs 电位</h2>
        </div>
        <p className="muted-copy">{selectedReactionLabel} · {insightTimeLabel(timeRange, customStart, customEnd)}</p>
        {insight.feByPotential.length ? (
          <>
            <div className="chart-box">
              <ResponsiveContainer>
                <ScatterChart margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                  <CartesianGrid stroke="var(--line)" />
                  <XAxis dataKey="potential" name="电位" unit=" V" tickLine={false} />
                  <YAxis dataKey="mean" name={selectedFeLabel} unit="%" tickLine={false} />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Scatter
                    data={insight.feByPotential}
                    fill="var(--accent)"
                    onClick={(point) => setFocusedRecordId((point as { payload?: { recordIds?: string[] } }).payload?.recordIds?.[0] ?? null)}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="potential-detail-list">
              {insight.feByPotential.map((point) => (
                <div className="parallel-row" key={`fe-${point.potential}`}>
                  <div>
                    <strong>{formatCompact(point.potential, 3)} V</strong>
                    <span>n={point.count}{point.sd === null ? "" : ` · SD ${formatNumber(point.sd, 2)}`}</span>
                  </div>
                  <div>
                    <b>{formatNumber(point.mean, 2)}%</b>
                  </div>
                </div>
              ))}
            </div>
            {focusedRecord ? (
              <div className="mini-record focused-record">
                <strong>{focusedRecord.catalystName}</strong>
                <span>{formatDateTime(focusedRecord.createdAt)} · {focusedRecord.parameterSnapshot.template.shortName}</span>
                <b>{recordWithReplicates(focusedRecord).resultSummary ? `${formatNumber(recordWithReplicates(focusedRecord).resultSummary!.faradaicEfficiencyMean, 2)}%` : "—"}</b>
              </div>
            ) : null}
          </>
        ) : (
          <p className="empty-state">当前筛选记录中没有可用的{selectedFeLabel}数据。</p>
        )}
      </section>
      <section className="card">
        <div className="section-heading">
          <h2>{selectedCatalystLabel} · 产率 vs 电位</h2>
        </div>
        <p className="muted-copy">{selectedReactionLabel} · {insightTimeLabel(timeRange, customStart, customEnd)}</p>
        {insight.yieldByPotential.length ? (
          <>
            <div className="chart-box">
              <ResponsiveContainer>
                <ScatterChart margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                  <CartesianGrid stroke="var(--line)" />
                  <XAxis dataKey="potential" name="电位" unit=" V" tickLine={false} />
                  <YAxis dataKey="mean" name="产率" tickLine={false} />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Scatter
                    data={insight.yieldByPotential}
                    fill="var(--accent)"
                    onClick={(point) => setFocusedRecordId((point as { payload?: { recordIds?: string[] } }).payload?.recordIds?.[0] ?? null)}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="potential-detail-list">
              {insight.yieldByPotential.map((point) => (
                <div className="parallel-row" key={`yield-${point.potential}`}>
                  <div>
                    <strong>{formatCompact(point.potential, 3)} V</strong>
                    <span>n={point.count}{point.sd === null ? "" : ` · SD ${formatNumber(point.sd, 2)}`}</span>
                  </div>
                  <div>
                    <b>{formatNumber(point.mean, 2)}</b>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="empty-state">当前筛选记录中没有可用的产率数据。</p>
        )}
      </section>
      <CalendarPanel records={insight.records} />
      <section className="card">
        <div className="section-heading">
          <h2>平行实验建议</h2>
          <span className="status-chip">{parallelGroups.length} 组</span>
        </div>
        {parallelGroups.length ? (
          <div className="parallel-list">
            {parallelGroups.slice(0, 6).map((group) => (
              <div className="parallel-row" key={group.key}>
                <div>
                  <strong>{group.catalystName}</strong>
                  <span>
                    {group.reactionLabel} · {formatCompact(group.potentialV, 2)} V · n={group.count}
                  </span>
                </div>
                <div>
                  <b>{formatNumber(group.avgFe, 2)}%</b>
                  <span>SD {formatNumber(group.stdFe, 2)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state">相同反应、催化剂、电位和相近日期下保存 2 条以上记录后，会显示平行实验统计。</p>
        )}
      </section>
        </>
      ) : null}
      {openSheet === "catalyst" ? (
        <CatalystSelectSheet
          options={catalystOptions}
          value={effectiveCatalyst}
          totalCount={activeRecords.length}
          latestDate={totalLatest}
          onSelect={(value) => {
            setSelectedCatalyst(value);
            resetInsightDetailState();
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
      {openSheet === "reaction" ? (
        <SingleSelectSheet
          title="选择反应类型"
          options={[
            { value: "all", label: "全部反应", description: "选择具体反应后显示图表" },
            ...lab.templates.map((template) => ({
              value: template.id,
              label: template.shortName,
              description: template.name,
            })),
          ]}
          value={reactionFilter}
          onSelect={(value) => {
            setReactionFilter(value);
            resetInsightDetailState();
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
      {openSheet === "exclusions" ? (
        <BottomSheet title="数据可比性说明" onClose={() => setOpenSheet(null)}>
          <p className="muted-copy">实验数量仍基于当前筛选记录；FE 和产率图表只使用对应指标有效且单位、实验条件可比的记录。</p>
          <div className="exclusion-list">
            {insight.assessment.excludedRecords.map((item) => (
              <div className="parallel-row" key={item.record.id}>
                <div>
                  <strong>{item.record.catalystName}</strong>
                  <span>{formatDateTime(item.record.createdAt)} · {item.record.id}</span>
                </div>
                <span>{item.reasons.join("、")}</span>
              </div>
            ))}
          </div>
        </BottomSheet>
      ) : null}
      {openSheet === "range" ? (
        <SingleSelectSheet
          title="选择时间范围"
          options={insightTimeOptions}
          value={timeRange}
          onSelect={(value) => {
            if (value === "custom") {
              setTimeRange("custom");
              setOpenSheet("customRange");
              return false;
            }
            setTimeRange(value);
            setCustomStart("");
            setCustomEnd("");
            resetInsightDetailState();
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
      {openSheet === "customRange" ? (
        <CustomDateSheet
          initialStart={customStart}
          initialEnd={customEnd}
          onApply={(start, end) => {
            setCustomStart(start);
            setCustomEnd(end);
            setTimeRange(start && end ? "custom" : "last12");
            resetInsightDetailState();
            setOpenSheet(null);
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
    </main>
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
  const [editor, setEditor] = useState<{ type: StandardCurveType; curve?: StandardCurve; mode: CurveEditorMode; sourceMode: CurveEditorSourceMode } | null>(null);
  const [createMode, setCreateMode] = useState<CurveEditorSourceMode | null>(null);
  const productOptions = curveTypeOrder.map((type) => ({
    value: type,
    label: curveTypeLabel(type),
    description: curveTypeHelp(type).y,
  }));

  if (editor) {
    return (
      <StandardCurveEditorPage
        lab={lab}
        type={editor.type}
        sourceCurve={editor.curve}
        mode={editor.mode}
        sourceMode={editor.sourceMode}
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
        onEdit={(curve) =>
          setEditor({
            type: selectedType,
            curve,
            mode: "edit",
            sourceMode: normalizeStandardCurve(curve).sourceType === "fitted" ? "fitted" : "manual",
          })
        }
        onCopy={(curve, sourceMode = normalizeStandardCurve(curve).sourceType === "fitted" ? "fitted" : "manual") =>
          setEditor({ type: selectedType, curve, mode: "copy", sourceMode })
        }
        onToast={onToast}
      />
    );
  }

  return (
    <main className="stack">
      <div className="topbar detail-topbar">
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
      <section className="card">
        <h2 className="card-title">方程约定</h2>
        <p className="muted-copy">
          三类标曲统一采用信号 = k × 浓度 + b，实验换算统一采用浓度 = (信号 - b) / k。旧实验会继续使用保存时的参数快照。
        </p>
      </section>
      <section className="curve-create-actions">
        <button className="curve-create-card" onClick={() => setCreateMode("manual")}>
          <span className="settings-icon">
            <Edit3 size={20} />
          </span>
          <span>
            <strong>手动新增标曲</strong>
            <em>直接输入斜率 k 和截距 b</em>
          </span>
        </button>
        <button className="curve-create-card" onClick={() => setCreateMode("fitted")}>
          <span className="settings-icon">
            <LineChartIcon size={20} />
          </span>
          <span>
            <strong>由标准点新建标曲</strong>
            <em>录入标准点后实时线性拟合</em>
          </span>
        </button>
      </section>
      <section className="curve-type-list">
        {summarizeCurveTypes(lab.curves, curveTypeOrder).map(({ type, defaultCurve, historyCount }) => {
          const curve = defaultCurve ? normalizeStandardCurve(defaultCurve) : normalizeStandardCurve(defaultCurveForType(lab.curves, type));
          const meta = qualityMeta(curve.qualityStatus);
          return (
            <button key={type} className="curve-type-card" onClick={() => setSelectedType(type)}>
              <span className="settings-icon">
                <LineChartIcon size={20} />
              </span>
              <span>
                <strong>{curveTypeLabel(type)}</strong>
                <em>当前默认：{curve.name}</em>
                <code>{formatCurveEquation(curve)}</code>
                <small>
                  R² {formatOptional(curve.rSquared, 5)} · 历史版本：{historyCount}
                </small>
              </span>
              <span className={`status-chip ${meta.className}`}>{meta.text}</span>
            </button>
          );
        })}
      </section>
      {createMode ? (
        <SingleSelectSheet
          title={createMode === "manual" ? "选择手动标曲类型" : "选择拟合标曲类型"}
          options={productOptions}
          value=""
          onSelect={(type) => {
            setCreateMode(null);
            setEditor({ type: type as StandardCurveType, mode: "new", sourceMode: createMode });
          }}
          onClose={() => setCreateMode(null)}
        />
      ) : null}
    </main>
  );
}

function StandardCurveTypePage({
  lab,
  type,
  onBack,
  onEdit,
  onCopy,
  onToast,
}: {
  lab: LabApi;
  type: StandardCurveType;
  onBack: () => void;
  onEdit: (curve: StandardCurve) => void;
  onCopy: (curve: StandardCurve, sourceMode?: CurveEditorSourceMode) => void;
  onToast: (message: string) => void;
}) {
  const curves = lab.curves.map(normalizeStandardCurve).filter((curve) => curve.type === type);
  const groupedCurves = splitCurvesByStatus(curves);
  const [segment, setSegment] = useState<"current" | "history">("current");
  const shownCurves = segment === "current" ? groupedCurves.current : groupedCurves.history;
  const help = curveTypeHelp(type);
  const [deleteTarget, setDeleteTarget] = useState<StandardCurve | null>(null);

  async function setDefault(curve: StandardCurve) {
    if (curve.qualityStatus === "warning") onToast("该标曲存在质量提醒，已继续设置默认");
    const response = await lab.setDefaultStandardCurve(curve.id);
    onToast(response.message);
  }

  async function deactivate(curve: StandardCurve) {
    const response = await lab.deactivateStandardCurve(curve.id);
    onToast(response.message);
  }

  async function activate(curve: StandardCurve) {
    const response = await lab.activateStandardCurve(curve.id);
    onToast(response.message);
  }

  async function deleteCurve(curve: StandardCurve) {
    const response = await lab.deleteStandardCurve(curve.id);
    onToast(response.message);
    if (response.ok) setDeleteTarget(null);
  }

  return (
    <main className="stack">
      <div className="topbar detail-topbar">
        <button className="icon-button small" onClick={onBack} aria-label="返回">
          <ChevronLeft size={22} />
        </button>
        <h1 className="page-title compact-title">{curveTypeLabel(type)}</h1>
        <span className="topbar-spacer" />
      </div>
      <section className="card">
        <h2 className="card-title">坐标定义</h2>
        <div className="detail-list">
          <span>横轴</span>
          <strong>{help.x} / {help.unit}</strong>
          <span>纵轴</span>
          <strong>{help.y} / {curveSignalLabel(type)}</strong>
        </div>
      </section>
      <div className="segmented-control">
        <button className={segment === "current" ? "active" : ""} onClick={() => setSegment("current")}>
          当前与可用
        </button>
        <button className={segment === "history" ? "active" : ""} onClick={() => setSegment("history")}>
          历史标曲
        </button>
      </div>
      <section className="curve-list">
        {shownCurves.length ? shownCurves.map((curve) => {
          const quality = qualityMeta(curve.qualityStatus);
          const references = curveReferencedCount(curve, lab.records);
          const successor = curve.supersededByCurveId ? lab.curves.map(normalizeStandardCurve).find((item) => item.id === curve.supersededByCurveId) : null;
          const deleteRule = canDeleteCurve(curve, references);
          return (
            <article className={`curve-card ${isHistoricalCurve(curve) ? "muted" : ""}`} key={curve.id}>
              <div className="curve-card-head">
                <div>
                  <strong>{curve.name}</strong>
                  <span>{curveTypeLabel(type)} · v{curve.version ?? "旧版本"}</span>
                </div>
                <span className={`status-chip ${curve.isDefault ? "" : "subtle"}`}>
                  {curveStatusLabel(curve.status, curve.isDefault)}
                </span>
              </div>
              <code>{formatCurveEquation(curve)}</code>
              <div className="curve-meta-grid">
                <span>k <strong>{formatOptional(curve.slope, 5)}</strong></span>
                <span>b <strong>{formatOptional(curve.intercept, 5)}</strong></span>
                <span>来源 <strong>{curveSourceLabel(curve.sourceType)}</strong></span>
                <span>R² <strong>{curve.sourceType === "manual" ? "未记录" : formatOptional(curve.rSquared, 5)}</strong></span>
                <span>n <strong>{curve.pointCount ?? curve.points?.length ?? 0}</strong></span>
                <span>范围 <strong>{formatOptional(curve.validMin, 4)}–{formatOptional(curve.validMax, 4)}</strong></span>
                <span>引用 <strong>{references}</strong></span>
                {successor ? <span>后续版本 <strong>{successor.name}</strong></span> : null}
                {curve.archivedAt ? <span>归档 <strong>{formatDateTime(curve.archivedAt)}</strong></span> : null}
              </div>
              <div className="curve-card-foot">
                <span className={`status-chip ${quality.className}`}>{quality.text}</span>
                <span>{formatDateTime(curve.updatedAt)}</span>
              </div>
              <div className="button-row curve-actions">
                {!isHistoricalCurve(curve) ? <button className="secondary-button compact" onClick={() => onEdit(curve)}>{curve.sourceType === "fitted" ? "编辑标准点" : "编辑参数"}</button> : null}
                <button className="secondary-button compact" onClick={() => onCopy(curve, "manual")}>复制为手动参数标曲</button>
                {curve.points?.length ? <button className="secondary-button compact" onClick={() => onCopy(curve, "fitted")}>复制并由标准点创建</button> : null}
                {!curve.isDefault && isSelectableCurve(curve) ? (
                  <button className="secondary-button compact" onClick={() => setDefault(curve)}>设为默认</button>
                ) : null}
                {!curve.isDefault && isSelectableCurve(curve) ? (
                  <button className="secondary-button compact danger" onClick={() => deactivate(curve)}>归档</button>
                ) : null}
                {isHistoricalCurve(curve) ? <button className="secondary-button compact" onClick={() => activate(curve)}>重新启用</button> : null}
                {deleteRule.ok ? <button className="secondary-button compact danger" onClick={() => setDeleteTarget(curve)}>删除</button> : null}
              </div>
            </article>
          );
        }) : <p className="empty-state">{segment === "current" ? "暂无可用标曲。" : "暂无历史标曲。"}</p>}
      </section>
      {deleteTarget ? (
        <ConfirmSheet
          title="永久删除标曲"
          message={canDeleteCurve(deleteTarget, curveReferencedCount(deleteTarget, lab.records)).message}
          confirmText="永久删除"
          danger
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteCurve(deleteTarget)}
        />
      ) : null}
    </main>
  );
}

export function StandardCurveEditorPage(props: {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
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
  onBack,
  onToast,
}: {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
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
  const [validMin, setValidMin] = useState<number | null>(normalizedSource?.validMin ?? null);
  const [validMax, setValidMax] = useState<number | null>(normalizedSource?.validMax ?? null);
  const [setAsDefault, setSetAsDefault] = useState(mode !== "edit" ? true : Boolean(normalizedSource?.isDefault));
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
      signalUnit: help.signalType === "absorbance" ? "Abs" : "relative integral",
      slope,
      intercept,
      rSquared: null,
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
      <div className="topbar detail-topbar">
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
          <TextRow label="浓度单位" value={unit} placeholder={help.unit} onChange={setUnit} />
          <NumericRow label="斜率 k" value={slope} unit={curveSlopeUnit(type, unit || help.unit)} placeholder="0.2929" onChange={setSlope} />
          <NumericRow label="截距 b" value={intercept} unit={curveInterceptUnit(type)} allowNegative placeholder="0.0481" onChange={setIntercept} />
          <NumericRow label="有效下限" value={validMin} allowNegative placeholder="可选" onChange={setValidMin} />
          <NumericRow label="有效上限" value={validMax} allowNegative placeholder="可选" onChange={setValidMax} />
          <TextRow label="建立日期" value={establishedAt} placeholder="2026-07-31" onChange={setEstablishedAt} />
          <TextRow label="备注" value={note} placeholder="可选" onChange={setNote} />
          <label className="toggle-row">
            <span>
              <strong>设为当前默认</strong>
              <em>只影响后续新实验，不改旧记录</em>
            </span>
            <input type="checkbox" checked={setAsDefault} onChange={(event) => setSetAsDefault(event.target.checked)} />
          </label>
        </div>
      </section>
      <section className="card">
        <h2 className="card-title">来源与质量</h2>
        <div className="detail-list">
          <span>来源</span>
          <strong>手动输入斜率与截距</strong>
          <span>R²</span>
          <strong>未记录</strong>
          <span>残差方差</span>
          <strong>未记录</strong>
          <span>原始标准点</span>
          <strong>无原始标准点</strong>
        </div>
        <p className="muted-copy">手动标曲不会伪造 R²、残差或标准点；如需补录标准点，请复制并由标准点创建新版本。</p>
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
  onBack,
  onToast,
}: {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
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
  const [setAsDefault, setSetAsDefault] = useState(mode !== "edit" ? true : Boolean(normalizedSource?.isDefault));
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
      onToast("至少需要两个有效标准点生成可用标曲");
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
      <div className="topbar detail-topbar">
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
          <label className="toggle-row">
            <span>
              <strong>设为当前默认</strong>
              <em>只影响后续新实验，不改旧记录</em>
            </span>
            <input type="checkbox" checked={setAsDefault} onChange={(event) => setSetAsDefault(event.target.checked)} />
          </label>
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

function TemplateEditorSheet({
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
  const curve = lab.curves.find((item) => item.id === template.standardCurveId) ?? lab.curve;
  const [dilutionFactor, setDilutionFactor] = useState<number | null>(template.dilutionFactor);
  const [volumeMl, setVolumeMl] = useState<number | null>(template.electrolyteVolumeMl);
  const [areaCm2, setAreaCm2] = useState<number | null>(template.electrodeAreaCm2);
  const [voltageReference, setVoltageReference] = useState(template.voltageReference);
  const [slope, setSlope] = useState<number | null>(curve.slope);
  const [intercept, setIntercept] = useState<number | null>(curve.intercept);
  const [validMin, setValidMin] = useState<number | null>(curve.validMin ?? null);
  const [validMax, setValidMax] = useState<number | null>(curve.validMax ?? null);
  const [rsdWarning, setRsdWarning] = useState<number | null>(template.replicateRsdWarningPercent ?? 5);
  const [nitriteDilutionFactor, setNitriteDilutionFactor] = useState<number | null>(template.nitriteByproductDilutionFactor ?? 1);

  async function save() {
    if (
      dilutionFactor === null ||
      volumeMl === null ||
      areaCm2 === null ||
      slope === null ||
      intercept === null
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
      curvePatch: {
        slope,
        intercept,
        validMin: validMin ?? undefined,
        validMax: validMax ?? undefined,
      },
    });
    onToast(response.message);
    if (response.ok) onClose();
  }

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true">
      <button className="sheet-scrim" aria-label="关闭模板编辑" onClick={onClose} />
      <div className="bottom-sheet editor-sheet">
        <div className="sheet-handle" />
        <div className="section-heading center-title">
          <h2>模板参数</h2>
          <button className="icon-button small" onClick={onClose} aria-label="关闭">
            <X size={19} />
          </button>
        </div>
        <section className="editor-summary">
          <strong>{template.shortName}</strong>
          <span>{template.name}</span>
          <em>电子转移数 n = {template.electronNumber}，已锁定</em>
        </section>
        <div className="form-list editor-form">
          <NumericRow label="标曲斜率 k" value={slope} placeholder="0.2929" onChange={setSlope} />
          <NumericRow label="标曲截距 b" value={intercept} allowNegative placeholder="0.0481" onChange={setIntercept} />
          <NumericRow label="有效下限" value={validMin} allowNegative placeholder="可空" onChange={setValidMin} />
          <NumericRow label="有效上限" value={validMax} allowNegative placeholder="可空" onChange={setValidMax} />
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
        <button className="primary-button" onClick={save}>
          保存模板参数
        </button>
      </div>
    </div>
  );
}

function SettingsPage({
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
  const [editingTemplate, setEditingTemplate] = useState<ReactionTemplate | null>(null);
  const [showCurveManager, setShowCurveManager] = useState(false);
  const [showExportSheet, setShowExportSheet] = useState(false);
  const [backupPreview, setBackupPreview] = useState<BackupPayload | null>(null);
  const [backupValidationMessage, setBackupValidationMessage] = useState<string | null>(null);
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
    } catch (error) {
      setBackupValidationMessage(error instanceof Error ? `无法读取备份：${error.message}` : "JSON 文件格式不正确");
    }
  }

  async function exportJson() {
    const backup = await lab.createBackup();
    const date = backup.createdAt.slice(0, 10);
    downloadText(
      `electrocatalysis-backup-${date}-v${backup.appVersion}.json`,
      JSON.stringify(backup, null, 2),
      "application/json;charset=utf-8",
    );
    const summary = summarizeBackup(backup);
    onToast(`备份已导出：${summary.experiments} 条实验，${summary.standardCurves} 条标曲`);
  }

  async function restoreBackup(mode: "merge" | "replace") {
    if (!backupPreview) return;
    const report = await lab.importBackup(backupPreview, mode);
    setBackupPreview(null);
    setBackupValidationMessage(null);
    onToast(`${mode === "replace" ? "替换" : "合并"}完成：新增 ${report.added}，跳过 ${report.skipped}，冲突 ${report.conflicts}`);
  }

  if (showCurveManager) {
    return <StandardCurveManagerPage lab={lab} onBack={() => setShowCurveManager(false)} onToast={onToast} />;
  }

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <h1 className="page-title">设置</h1>
        <button className="icon-button" onClick={() => lab.setTheme(nextTheme(lab.theme))} aria-label="切换主题">
          {lab.theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
        </button>
      </div>

      <section className="settings-group">
        <h2>反应模板</h2>
        {lab.templates.map((template) => (
          <button key={template.id} onClick={() => setEditingTemplate(template)}>
            <SettingsRow
              icon={<FlaskConical size={20} />}
              title={template.shortName}
              detail={`${template.name} · n=${template.electronNumber} · ${template.signalType === "absorbance" ? "吸光度" : "NMR 积分"}`}
            />
          </button>
        ))}
      </section>

      <section className="settings-group">
        <h2>标准曲线</h2>
        <button onClick={() => setShowCurveManager(true)}>
          <SettingsRow
            icon={<LineChartIcon size={20} />}
            title="标准曲线管理"
            detail="氨、亚硝酸根和肟标曲版本、拟合与默认值"
          />
        </button>
      </section>

      <section className="settings-group">
        <h2>数据管理</h2>
        <button onClick={() => setShowExportSheet(true)}>
          <SettingsRow icon={<FileDown size={20} />} title="导出数据" detail={`当前 ${activeRecords.length} 条记录，可选宽表、长表或 Excel`} />
        </button>
        <button onClick={exportJson}>
          <SettingsRow icon={<DatabaseBackup size={20} />} title="备份为 JSON" detail="包含记录、模板、标曲和回收站" />
        </button>
        <button onClick={() => fileRef.current?.click()}>
          <SettingsRow icon={<Download size={20} />} title="从 JSON 恢复" detail="先校验并预览，再合并或替换本地数据" />
        </button>
        <input
          ref={fileRef}
          hidden
          type="file"
          accept="application/json"
          onChange={(event) => importJson(event.target.files?.[0])}
        />
      </section>

      <section className="settings-group">
        <h2>应用信息</h2>
        <SettingsRow icon={<Smartphone size={20} />} title="版本" detail={`${APP_VERSION}（${APP_VERSION_CODE}）`} />
        <SettingsRow icon={<CalendarDays size={20} />} title="构建时间" detail={BUILD_TIME} />
        <SettingsRow icon={<LineChartIcon size={20} />} title="前端 buildId" detail={BUILD_ID} />
        <SettingsRow icon={<Smartphone size={20} />} title="提交" detail={`${COMMIT_SHA} · ${BUILD_DIRTY ? "dirty" : "clean"}`} />
        <SettingsRow icon={<DatabaseBackup size={20} />} title="数据库版本" detail={`Dexie v${DATABASE_VERSION}`} />
      </section>

      <section className="settings-group">
        <h2>其他</h2>
        <SettingsRow
          icon={<Smartphone size={20} />}
          title="安装到手机"
          detail={installed ? "已在独立窗口运行" : installAvailable ? "可安装为离线 PWA" : "可从浏览器菜单添加到主屏幕"}
          action={
            installAvailable && !installed ? (
              <button className="status-chip" onClick={onInstall}>
                安装
              </button>
            ) : (
              <span className="status-chip subtle">{installed ? "已安装" : "就绪"}</span>
            )
          }
        />
        <SettingsRow
          icon={online ? <Wifi size={20} /> : <WifiOff size={20} />}
          title="离线能力"
          detail={online ? "当前在线，生产版本会缓存应用壳" : "当前离线，已缓存页面可继续使用"}
          action={<span className={`status-chip ${online ? "" : "warn"}`}>{online ? "在线" : "离线"}</span>}
        />
        <SettingsRow
          icon={<Trash2 size={20} />}
          title="回收站"
          detail={`${lab.records.filter((record) => record.deletedAt).length} 条已删除记录`}
        />
        <SettingsRow
          icon={<SlidersHorizontal size={20} />}
          title="主题模式"
          detail={lab.theme === "system" ? "跟随系统" : lab.theme === "dark" ? "深色" : "浅色"}
          action={<button className="status-chip" onClick={() => lab.setTheme(nextTheme(lab.theme))}>切换</button>}
        />
      </section>

      <section className="card">
        <h2 className="card-title">公式说明</h2>
        <p className="muted-copy">
          制氨默认按氮元素计产率，单位为 mg-N·h⁻¹·cm⁻²；制肟按环己酮肟分子量 113.1576 g/mol
          计算总质量和产率。每条记录保存当时的模板和标曲快照。
        </p>
      </section>
      {editingTemplate ? (
        <TemplateEditorSheet
          lab={lab}
          template={editingTemplate}
          onClose={() => setEditingTemplate(null)}
          onToast={onToast}
        />
      ) : null}
      {showExportSheet ? (
        <BottomSheet title="导出数据" onClose={() => setShowExportSheet(false)}>
          <div className="saved-record-summary">
            <strong>{activeRecords.length} 条活动记录</strong>
            <span>宽表适合 Excel 汇总；长表适合 Origin、透视表和多指标分析。</span>
          </div>
          <div className="select-list">
            <button
              className="select-row"
              onClick={() => {
                downloadText("electrocatalysis-records-wide.csv", recordsToCsv(activeRecords), "text/csv;charset=utf-8");
                setShowExportSheet(false);
              }}
            >
              <span className="select-check"><FileDown size={17} /></span>
              <span><strong>导出宽表 CSV</strong><em>一条实验一行，平行检测值横向展开</em></span>
            </button>
            <button
              className="select-row"
              onClick={() => {
                downloadText("electrocatalysis-records-long.csv", recordsToLongCsv(activeRecords), "text/csv;charset=utf-8");
                setShowExportSheet(false);
              }}
            >
              <span className="select-check"><FileDown size={17} /></span>
              <span><strong>导出长表 CSV</strong><em>一项指标一行，包含 NH₃/肟与 NO₂⁻副产物</em></span>
            </button>
            <button
              className="select-row"
              onClick={() => {
                downloadText(
                  "electrocatalysis-records.xls",
                  recordsToExcelHtml(activeRecords),
                  "application/vnd.ms-excel;charset=utf-8",
                );
                setShowExportSheet(false);
              }}
            >
              <span className="select-check"><FileSpreadsheet size={17} /></span>
              <span><strong>导出 Excel</strong><em>生成可直接打开的 .xls 表格</em></span>
            </button>
          </div>
        </BottomSheet>
      ) : null}
      {backupValidationMessage ? (
        <BottomSheet title="备份校验提示" onClose={() => setBackupValidationMessage(null)}>
          <p className="muted-copy">{backupValidationMessage}</p>
          <button className="secondary-button" onClick={() => setBackupValidationMessage(null)}>关闭</button>
        </BottomSheet>
      ) : null}
      {backupPreview ? (
        <BottomSheet title="预览 JSON 备份" onClose={() => setBackupPreview(null)}>
          <div className="saved-record-summary">
            <strong>{backupPreview.createdAt.slice(0, 19).replace("T", " ")} · {backupPreview.appVersion}</strong>
            <span>数据库 v{backupPreview.databaseVersion} · buildId {backupPreview.buildId}</span>
            <span>实验记录 {backupPreview.data.experiments.length} 条 · 标准曲线 {backupPreview.data.standardCurves.length} 条 · 修订记录 {backupPreview.data.experimentRevisions.length} 条</span>
          </div>
          <div className="confirm-actions">
            <button className="secondary-button" onClick={() => restoreBackup("merge")}>合并导入</button>
            <button className="primary-button" onClick={() => restoreBackup("replace")}>替换现有数据</button>
          </div>
          <p className="muted-copy">合并时同 ID 且内容不同的数据会保留当前数据并计入冲突，不会静默覆盖。替换操作在事务中完成，失败会回滚。</p>
        </BottomSheet>
      ) : null}
    </main>
  );
}

function nextTheme(theme: ThemeMode): ThemeMode {
  if (theme === "system") return "light";
  if (theme === "light") return "dark";
  return "system";
}

function StartupErrorPanel({
  message,
  onRetry,
  onClearData,
}: {
  message: string;
  onRetry?: () => void;
  onClearData?: () => void | Promise<void>;
}) {
  const diagnostic = [
    `error=${message}`,
    `time=${new Date().toISOString()}`,
    `userAgent=${typeof navigator === "undefined" ? "unknown" : navigator.userAgent}`,
  ].join("\n");
  async function copyDiagnostic() {
    try {
      await navigator.clipboard.writeText(diagnostic);
    } catch {
      return;
    }
  }
  return (
    <div className="app-shell">
      <section className="card startup-error-card">
        <div className="status-chip warn">
          <AlertTriangle size={14} />
          启动异常
        </div>
        <h1 className="page-title compact-title">应用未能正常启动</h1>
        <p className="muted-copy">这通常来自本地数据库迁移、缓存或旧版本覆盖安装后的残留数据。可以先重试；仍失败时再清除本机本应用数据。</p>
        <pre>{diagnostic}</pre>
        <div className="confirm-actions">
          {onRetry ? <button className="secondary-button" onClick={onRetry}>重试启动</button> : null}
          <button className="secondary-button" onClick={copyDiagnostic}>复制诊断</button>
          {onClearData ? <button className="primary-button" onClick={onClearData}>清除本地数据并重启</button> : null}
        </div>
      </section>
    </div>
  );
}

class ElectroLabErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: `${error.name}: ${error.message}\n${error.stack ?? ""}` };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ElectroCatalysisApp render error", error, info.componentStack);
  }

  render() {
    if (this.state.message) {
      return <StartupErrorPanel message={this.state.message} />;
    }
    return this.props.children;
  }
}

function ElectroCatalysisAppInner() {
  const lab = useElectroLab();
  const [tab, setTab] = useState<TabKey>("calculate");
  const [toast, setToast] = useState("");
  const [installPrompt, setInstallPrompt] = useState<AppInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  useEffect(() => {
    if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.warn("PWA service worker registration failed", error);
      });
    }
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as AppInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 1900);
  }

  async function installApp() {
    if (!installPrompt) {
      showToast("请从浏览器菜单添加到主屏幕");
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      showToast("已开始安装");
    } else {
      showToast("已取消安装");
    }
    setInstallPrompt(null);
  }

  if (!lab.ready) {
    return (
      <div className="app-shell">
        <section className="card">
          <h1 className="page-title">实验计算</h1>
          <p className="empty-state">正在准备离线数据库...</p>
        </section>
      </div>
    );
  }

  if (lab.startupError) {
    return (
      <StartupErrorPanel
        message={lab.startupError}
        onRetry={lab.retryStartup}
        onClearData={lab.clearLocalDataAndReload}
      />
    );
  }

  const style = { "--accent": lab.template.accentColor } as CSSProperties;

  return (
    <div className="app-shell" style={style}>
      {tab === "calculate" ? (
        <CalculatePage
          lab={lab}
          onToast={showToast}
          onOpenSettings={() => setTab("settings")}
          onOpenRecords={() => setTab("records")}
        />
      ) : null}
      {tab === "records" ? (
        <RecordsPage lab={lab} onToast={showToast} onOpenCalculator={() => setTab("calculate")} />
      ) : null}
      {tab === "insights" ? <InsightsPage lab={lab} /> : null}
      {tab === "settings" ? (
        <SettingsPage
          lab={lab}
          onToast={showToast}
          installAvailable={Boolean(installPrompt)}
          installed={installed}
          online={online}
          onInstall={installApp}
        />
      ) : null}
      {toast ? <div className="toast">{toast}</div> : null}
      <BottomNav active={tab} onChange={setTab} />
      {tab !== "calculate" ? (
        <button className="floating-add" onClick={() => setTab("calculate")} aria-label="新建实验">
          <Plus size={30} />
        </button>
      ) : null}
    </div>
  );
}

export function ElectroCatalysisApp() {
  return (
    <ElectroLabErrorBoundary>
      <ElectroCatalysisAppInner />
    </ElectroLabErrorBoundary>
  );
}
