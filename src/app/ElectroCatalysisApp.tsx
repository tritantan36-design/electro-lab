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
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { anomalyLabel } from "@/src/calculations/anomalies";
import {
  calculateExperimentReplicates,
  getInputSignalValues,
  normalizeLegacyRecord,
  signalStatistics,
} from "@/src/calculations/replicates";
import { formatDuration } from "@/src/calculations/units";
import { calculateParallelGroups } from "@/src/features/insights/parallel";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import type { ExperimentInput, ExperimentRecord, ReactionTemplate, ThemeMode } from "@/src/types/domain";
import { downloadText, recordsToCsv, recordsToExcelHtml } from "@/src/utils/export";
import { formatCompact, formatDateTime, formatNumber, parseOptionalNumber } from "@/src/utils/format";

type LabApi = ReturnType<typeof useElectroLab>;
type BackupPayload = Awaited<ReturnType<LabApi["createBackup"]>>;
type TabKey = "calculate" | "records" | "insights" | "settings";
type SortKey = "createdAt" | "potentialV" | "fe" | "yield";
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
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmText: string;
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
          <button className="primary-button" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReplicateSheet({
  template,
  initialValues,
  onDone,
  onClose,
  onToast,
}: {
  template: ReactionTemplate;
  initialValues: Array<number | null | undefined>;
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
  const label = signalInputLabel(template);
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
          <h2>检测平行数据</h2>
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

function ResultCard({ lab }: { lab: LabApi }) {
  const { result, calculationError, replicateCalculation } = lab;

  if (!result) {
    return (
      <section className="card result-card">
        <div className="section-heading">
          <h2>计算结果</h2>
        </div>
        <p className="empty-state">{calculationError || "输入实验数据后自动计算"}</p>
      </section>
    );
  }

  const summary = replicateCalculation?.resultSummary;
  const stats = replicateCalculation?.signalStatistics;
  const replicateCount = summary?.replicateCount ?? 1;
  const hasReplicates = replicateCount > 1;

  return (
    <section className="card result-card">
      <div className="section-heading">
        <h2>计算结果</h2>
        {result.anomalyFlags.length ? (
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
      <div className="result-primary">
        <div>
          <span className="metric-label">法拉第效率</span>
          <strong>
            {hasReplicates && summary
              ? formatMeanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%")
              : `${formatNumber(result.faradaicEfficiencyPercent, 2)}%`}
          </strong>
        </div>
        <div>
          <span className="metric-label">产率</span>
          <strong>
            {hasReplicates && summary
              ? formatMeanSd(summary.yieldRateMean, summary.yieldRateSD, 2)
              : formatNumber(result.yieldRate, 2)}
          </strong>
          <span className="metric-unit">{result.yieldUnit}</span>
        </div>
      </div>
      {hasReplicates ? <div className="replicate-badge">n = {replicateCount}</div> : null}
      <div className="metric-grid">
        <div className="metric-mini">
          <span className="metric-label">{hasReplicates ? "平均检测信号" : "浓度"}</span>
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
      {result.anomalyFlags.length ? (
        <div className="warning-list">
          {result.anomalyFlags.map((flag) => (
            <div className="warning" key={flag}>
              <AlertTriangle size={15} />
              <span>{anomalyLabel(flag)}</span>
            </div>
          ))}
        </div>
      ) : null}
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
  return (
    <details className="advanced">
      <summary>
        <span>本次高级参数</span>
        <ChevronDown size={18} />
      </summary>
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
    </details>
  );
}

function CalculatePage({ lab, onToast }: { lab: LabApi; onToast: (message: string) => void }) {
  const [showTemplates, setShowTemplates] = useState(false);
  const [showReplicates, setShowReplicates] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const signalLabel = signalDisplayName(lab.template);
  const durationHint = formatDuration(lab.input.durationSeconds);
  const recentCatalysts = lab.suggestions.slice(0, 4);
  const signalValues = getInputSignalValues(lab.input);
  const signalStats = signalStatistics(signalValues);
  const hasSignalReplicates = signalValues.length > 1;

  async function save() {
    const response = await lab.saveRecord();
    onToast(response.message);
  }

  function selectTemplate(templateId: string) {
    const nextTemplate = lab.templates.find((template) => template.id === templateId);
    if (
      signalValues.length > 0 &&
      nextTemplate &&
      nextTemplate.signalType !== lab.template.signalType
    ) {
      setPendingTemplateId(templateId);
      return;
    }
    lab.switchTemplate(templateId);
  }

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <button className="icon-button" onClick={lab.copyLatestRecord} aria-label="复制最近实验">
          <Copy size={20} />
        </button>
        <h1 className="page-title">实验计算</h1>
        <button className="pill-button reaction-pill" onClick={() => setShowTemplates(true)}>
          {lab.template.shortName}
          <ChevronDown size={17} />
        </button>
      </div>

      <section className="card input-card">
        <div className="section-heading">
          <h2>实验数据</h2>
          <button
            className="secondary-button compact"
            onClick={() => onToast(lab.copyLatestRecord() ? "已使用上一条实验条件" : "暂无可复制记录")}
          >
            <Copy size={14} />
            最近
          </button>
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
          message="新的反应类型使用不同检测方式，当前检测信号和平行数据会被清空。"
          confirmText="继续切换"
          onCancel={() => setPendingTemplateId(null)}
          onConfirm={() => {
            lab.switchTemplate(pendingTemplateId);
            setPendingTemplateId(null);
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
  const count = stats.count || 1;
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
      <div className="record-meta">
        {signalName(normalized)}：{formatMeanSd(stats.mean, stats.sd, 4)} · n={count}
      </div>
      <div className="record-results">
        <div>
          <strong>{count > 1 ? formatMeanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%") : `${formatNumber(result.faradaicEfficiencyPercent, 2)}%`}</strong>
          <span>FE</span>
        </div>
        <div>
          <strong>{count > 1 ? formatMeanSd(summary.yieldRateMean, summary.yieldRateSD, 2) : formatNumber(result.yieldRate, 2)}</strong>
          <span>{result.yieldUnit}</span>
        </div>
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
  onBack,
  onEdit,
  onCopy,
  onDelete,
  onRestore,
  onExport,
}: {
  record: ExperimentRecord;
  onBack: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onExport: () => void;
}) {
  const normalized = recordWithReplicates(record);
  const template = recordTemplate(normalized);
  const curve = normalized.parameterSnapshot.standardCurve;
  const result = normalized.resultSnapshot;
  const stats = normalized.signalStatistics;
  const summary = normalized.resultSummary;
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

      <section className="card">
        <h2 className="card-title">检测平行数据</h2>
        <div className="replicate-detail-list">
          {normalized.replicateResults.map((item) => (
            <div className="replicate-detail-row" key={item.index}>
              <span>平行样 {item.index}</span>
              <strong>{formatCompact(item.signalValue, 6)}</strong>
              <em>FE {formatNumber(item.result.faradaicEfficiencyPercent, 2)}% · 产率 {formatNumber(item.result.yieldRate, 2)}</em>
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
      </section>

      <section className="card">
        <h2 className="card-title">计算结果</h2>
        <div className="detail-list">
          <span>法拉第效率</span>
          <strong>{formatMeanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%")}</strong>
          <span>产率</span>
          <strong>{formatMeanSd(summary.yieldRateMean, summary.yieldRateSD, 2)} {result.yieldUnit}</strong>
          <span>浓度</span>
          <strong>{formatMeanSd(summary.concentrationMean, summary.concentrationSD, 4)} {result.concentrationUnit}</strong>
          <span>{result.amountLabel}</span>
          <strong>{formatMeanSd(summary.amountMean, summary.amountSD, 4)} {result.amountUnit}</strong>
          <span>理论电荷</span>
          <strong>{formatMeanSd(summary.theoreticalChargeMean, summary.theoreticalChargeSD, 4)} C</strong>
        </div>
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

      <div className="detail-actions">
        <button onClick={onEdit}>
          <Edit3 size={18} />
          编辑
        </button>
        <button onClick={onCopy}>
          <Copy size={18} />
          复制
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
    </main>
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
  onSaved: (message: string, record?: ExperimentRecord) => void;
}) {
  const normalized = recordWithReplicates(record);
  const [showReplicates, setShowReplicates] = useState(false);
  const [input, setInput] = useState<ExperimentInput>({
    reactionTemplateId: normalized.reactionTemplateId,
    catalystName: normalized.catalystName,
    potentialV: normalized.potentialV,
    durationSeconds: normalized.durationSeconds,
    chargeC: normalized.chargeC,
    signalValues: normalized.signalValues,
    signalValue: normalized.signalValues[0] ?? null,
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
    onSaved(response.message, response.record);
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

function RecordsPage({
  lab,
  onToast,
  onOpenCalculator,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenCalculator: () => void;
}) {
  const [query, setQuery] = useState("");
  const [templateFilter, setTemplateFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("createdAt");
  const [quickFilter, setQuickFilter] = useState<RecordQuickFilter>("all");
  const [showTrash, setShowTrash] = useState(false);
  const [selected, setSelected] = useState<ExperimentRecord | null>(null);
  const [editing, setEditing] = useState<ExperimentRecord | null>(null);

  const records = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return lab.records
      .filter((record) => (showTrash ? Boolean(record.deletedAt) : !record.deletedAt))
      .filter((record) => templateFilter === "all" || record.reactionTemplateId === templateFilter)
      .filter((record) => quickFilter === "all" || (quickFilter === "needsReview" ? record.status === "needsReview" : record.revisionCount > 0))
      .filter((record) => record.catalystName.toLowerCase().includes(normalized))
      .sort((a, b) => {
        if (sort === "potentialV") return a.potentialV - b.potentialV;
        if (sort === "fe") return recordWithReplicates(b).resultSummary.faradaicEfficiencyMean - recordWithReplicates(a).resultSummary.faradaicEfficiencyMean;
        if (sort === "yield") return recordWithReplicates(b).resultSummary.yieldRateMean - recordWithReplicates(a).resultSummary.yieldRateMean;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [lab.records, query, quickFilter, showTrash, sort, templateFilter]);

  if (editing) {
    return (
      <EditRecordPage
        record={editing}
        lab={lab}
        onBack={() => setEditing(null)}
        onSaved={(message, updated) => {
          onToast(message);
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
        onBack={() => setSelected(null)}
        onEdit={() => setEditing(selected)}
        onCopy={() => {
          lab.duplicateRecord(selected);
          onToast("已复制到计算页");
          onOpenCalculator();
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
      />
    );
  }

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <h1 className="page-title">实验记录</h1>
        <button className="icon-button" onClick={() => setShowTrash((value) => !value)} aria-label="回收站">
          {showTrash ? <BookOpen size={20} /> : <Trash2 size={20} />}
        </button>
      </div>
      <div className="toolbar">
        <div className="search-row">
          <div className="search-box">
            <Search size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索催化剂名称" />
          </div>
          <button className="icon-button" aria-label="筛选">
            <ListFilter size={20} />
          </button>
        </div>
        <div className="chip-row">
          <select value={templateFilter} onChange={(event) => setTemplateFilter(event.target.value)}>
            <option value="all">全部反应</option>
            {lab.templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.shortName}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="createdAt">按时间</option>
            <option value="potentialV">按电位</option>
            <option value="fe">按 FE</option>
            <option value="yield">按产率</option>
          </select>
        </div>
        <div className="segmented-filter" aria-label="记录快捷筛选">
          {[
            ["all", "全部"],
            ["needsReview", "异常"],
            ["modified", "已修改"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={quickFilter === key ? "active" : ""}
              onClick={() => setQuickFilter(key as RecordQuickFilter)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="record-count">{showTrash ? "回收站" : `${records.length} 条记录`}</div>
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
          <p className="empty-state">{showTrash ? "回收站暂无记录" : "暂无实验记录"}</p>
        </section>
      )}
    </main>
  );
}

function monthKey(date: string) {
  return date.slice(0, 7);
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
      {selectedRecords.slice(0, 3).map((record) => (
        <div className="mini-record" key={record.id}>
          <strong>{record.catalystName}</strong>
          <span>{recordTemplate(record).shortName}</span>
          <b>{formatNumber(record.resultSnapshot.faradaicEfficiencyPercent, 2)}%</b>
        </div>
      ))}
    </section>
  );
}

function InsightsPage({ lab }: { lab: LabApi }) {
  const activeRecords = lab.records.filter((record) => !record.deletedAt);
  const stats = useMemo(() => {
    const count = activeRecords.length;
    const feValues = activeRecords.map((record) => record.resultSnapshot.faradaicEfficiencyPercent);
    const yieldValues = activeRecords.map((record) => record.resultSnapshot.yieldRate);
    return {
      count,
      ammonia: activeRecords.filter((record) => record.signalType === "absorbance").length,
      oxime: activeRecords.filter((record) => record.signalType === "nmrRatio").length,
      avgFe: count ? feValues.reduce((sum, value) => sum + value, 0) / count : 0,
      maxFe: count ? Math.max(...feValues) : 0,
      avgYield: count ? yieldValues.reduce((sum, value) => sum + value, 0) / count : 0,
      anomaly: activeRecords.filter((record) => record.status === "needsReview").length,
    };
  }, [activeRecords]);
  const monthly = useMemo(() => {
    const groups = new Map<string, number>();
    activeRecords.forEach((record) => groups.set(monthKey(record.createdAt), (groups.get(monthKey(record.createdAt)) ?? 0) + 1));
    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([name, count]) => ({ name: name.slice(5), count }));
  }, [activeRecords]);
  const scatterData = activeRecords.map((record) => ({
    potential: record.potentialV,
    fe: Number(record.resultSnapshot.faradaicEfficiencyPercent.toFixed(2)),
    catalyst: record.catalystName,
  }));
  const parallelGroups = useMemo(() => calculateParallelGroups(activeRecords), [activeRecords]);

  return (
    <main className="stack">
      <div className="topbar app-topbar">
        <h1 className="page-title">数据洞察</h1>
        <button className="pill-button">
          全部月份
          <ChevronDown size={17} />
        </button>
      </div>
      <section className="summary-grid">
        <div>
          <span>本月实验数</span>
          <strong>{stats.count}</strong>
        </div>
        <div>
          <span>平均 FE</span>
          <strong>{formatNumber(stats.avgFe, 1)}%</strong>
        </div>
        <div>
          <span>最高 FE</span>
          <strong>{formatNumber(stats.maxFe, 1)}%</strong>
        </div>
        <div>
          <span>制氨实验</span>
          <strong>{stats.ammonia}</strong>
        </div>
        <div>
          <span>制肟实验</span>
          <strong>{stats.oxime}</strong>
        </div>
        <div>
          <span>异常实验</span>
          <strong>{stats.anomaly}</strong>
        </div>
      </section>
      <section className="card">
        <div className="section-heading">
          <h2>实验趋势</h2>
          <span className="status-chip">数量</span>
        </div>
        {monthly.length ? (
          <div className="chart-box">
            <ResponsiveContainer>
              <BarChart data={monthly}>
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip cursor={false} />
                <Bar dataKey="count" fill="var(--accent)" radius={[12, 12, 12, 12]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="empty-state">保存实验后会显示趋势。</p>
        )}
      </section>
      <section className="card">
        <div className="section-heading">
          <h2>FE 随电位变化</h2>
        </div>
        {scatterData.length ? (
          <div className="chart-box">
            <ResponsiveContainer>
              <ScatterChart margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                <CartesianGrid stroke="var(--line)" />
                <XAxis dataKey="potential" name="电位" unit=" V" tickLine={false} />
                <YAxis dataKey="fe" name="FE" unit="%" tickLine={false} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                <Scatter data={scatterData} fill="var(--accent)" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="empty-state">暂无电位对比数据。</p>
        )}
      </section>
      <CalendarPanel records={activeRecords} />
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
  const activeRecords = lab.records.filter((record) => !record.deletedAt);

  async function importJson(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      await lab.importBackup(parsed);
      onToast("备份已恢复");
    } catch {
      onToast("JSON 文件格式不正确");
    }
  }

  async function exportJson() {
    const backup = await lab.createBackup();
    downloadText(
      "electrocatalysis-backup.json",
      JSON.stringify(backup, null, 2),
      "application/json;charset=utf-8",
    );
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
        <h2>数据管理</h2>
        <button onClick={() => downloadText("electrocatalysis-records.csv", recordsToCsv(activeRecords), "text/csv;charset=utf-8")}>
          <SettingsRow icon={<FileDown size={20} />} title="导出为 CSV" detail="用于 Excel 和 Origin" />
        </button>
        <button
          onClick={() =>
            downloadText(
              "electrocatalysis-records.xls",
              recordsToExcelHtml(activeRecords),
              "application/vnd.ms-excel;charset=utf-8",
            )
          }
        >
          <SettingsRow icon={<FileSpreadsheet size={20} />} title="导出为 Excel" detail="生成 .xls 表格文件" />
        </button>
        <button onClick={exportJson}>
          <SettingsRow icon={<DatabaseBackup size={20} />} title="备份为 JSON" detail="包含记录、模板、标曲和回收站" />
        </button>
        <button onClick={() => fileRef.current?.click()}>
          <SettingsRow icon={<Download size={20} />} title="从 JSON 恢复" detail="合并导入本地 IndexedDB" />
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
    </main>
  );
}

function nextTheme(theme: ThemeMode): ThemeMode {
  if (theme === "system") return "light";
  if (theme === "light") return "dark";
  return "system";
}

export function ElectroCatalysisApp() {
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

  const style = { "--accent": lab.template.accentColor } as CSSProperties;

  return (
    <div className="app-shell" style={style}>
      {tab === "calculate" ? <CalculatePage lab={lab} onToast={showToast} /> : null}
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
