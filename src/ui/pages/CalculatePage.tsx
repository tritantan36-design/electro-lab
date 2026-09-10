"use client";

import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  FlaskConical,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
import { curveEquationLabel } from "@/src/calculations/standardCurve";
import { signalStatistics } from "@/src/calculations/replicates";
import {
  type OximeNmrPeak,
} from "@/src/calculations/oxime";
import {
  enableAdditionalAnalyteInput,
  getAdditionalAnalyteInput,
  removeAdditionalAnalyteInput,
  upsertAdditionalAnalyteInput,
} from "@/src/calculations/additionalAnalytes";
import { enableNitriteByproductInput } from "@/src/features/experiments/records";
import {
  electrolyteTemplatesForReaction,
  type OximeElectrolyteTemplate,
} from "@/src/features/experiments/electrolytes";
import {
  curveForTemplateType,
  normalizeStandardCurve,
  oximeCalibrationForPeak,
  oximeNmrPeakForCurve,
} from "@/src/features/standardCurves/curves";
import { isSelectableCurve } from "@/src/features/standardCurves/lifecycle";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import {
  buildCalculateAdvancedInputPatch,
  useCalculatePageState,
  type CalculateAdvancedDraft,
  type CalculateAdvancedModuleKey,
} from "@/src/hooks/useCalculatePageState";
import {
  buildCalculateViewModel,
  type CalculateAnomalyViewModel,
  type CalculateDetectionSectionViewModel,
  type CalculateViewModel,
} from "@/src/viewmodels/calculateViewModel";
import type {
  ExperimentInput,
  ExperimentRecord,
  NitriteByproductInput,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";
import { formatCompact, formatDateTime, formatNumber, parseOptionalNumber } from "@/src/utils/format";

type LabApi = ReturnType<typeof useElectroLab>;

function formatOptional(value: number | null | undefined, digits = 4) {
  return value === null || value === undefined || !Number.isFinite(value) ? "—" : formatCompact(value, digits);
}

function formatCurveEquation(curve: Pick<StandardCurve, "type" | "slope" | "intercept">) {
  const type = curve.type ?? "ammonia";
  const symbol = curveEquationLabel(type);
  const sign = curve.intercept >= 0 ? "+" : "-";
  return `${symbol} = ${formatCompact(curve.slope, 5)}C ${sign} ${formatCompact(Math.abs(curve.intercept), 5)}`;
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

function CatalystRow({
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
  const [open, setOpen] = useState(false);
  const currentValue = value ?? "";
  const normalizedSuggestions = Array.from(new Set((suggestions ?? []).map((item) => item.trim()).filter(Boolean)));
  const query = currentValue.trim().toLocaleLowerCase();
  const filteredSuggestions = query
    ? normalizedSuggestions.filter((item) => item.toLocaleLowerCase().includes(query))
    : normalizedSuggestions;
  const inputId = "catalyst-name";
  const listId = "catalyst-suggestion-list";

  return (
    <div
      className="form-row catalyst-row"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <label className="form-label" htmlFor={inputId}>{label}</label>
      <span className="form-control catalyst-control">
        <input
          id={inputId}
          value={currentValue}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open && normalizedSuggestions.length > 0}
        />
        {open && normalizedSuggestions.length ? (
          <div className="catalyst-options" id={listId} role="listbox" aria-label="催化剂候选">
            {filteredSuggestions.length ? filteredSuggestions.map((item) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={item === currentValue}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(item);
                  setOpen(false);
                }}
              >
                {item}
              </button>
            )) : <span className="catalyst-empty">无匹配，可直接使用当前输入</span>}
          </div>
        ) : null}
      </span>
    </div>
  );
}

function signalInputLabel(template: ReactionTemplate) {
  return template.signalType === "absorbance" ? "吸光度" : "相对积分 / 单个范围积分";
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

function ElectrolyteSelectSheet({
  templates,
  current,
  onSelectTemplate,
  onModify,
  onCustom,
  onClose,
}: {
  templates: readonly OximeElectrolyteTemplate[];
  current: string;
  onSelectTemplate: (template: OximeElectrolyteTemplate) => void;
  onModify: () => void;
  onCustom: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet title="选择电解液" onClose={onClose}>
      <p className="sheet-section-label">常用母版</p>
      <div className="select-list electrolyte-template-select-list">
        {templates.map((template) => {
          const selected = template.text === current;
          return (
            <button
              key={template.id}
              className={`select-row electrolyte-option-row ${selected ? "active" : ""}`}
              onClick={() => onSelectTemplate(template)}
            >
              <span className="select-row-copy"><strong>{template.text}</strong><em>{template.name}</em></span>
            </button>
          );
        })}
      </div>
      <div className="sheet-section-divider" role="separator" />
      <div className="select-list electrolyte-editor-actions">
        <button className="select-row" onClick={onModify}>
          <span className="select-check"><Edit3 size={17} /></span>
          <span className="select-row-copy"><strong>修改当前电解液</strong><em>{current || "先选择一个常用母版，再做小范围修改"}</em></span>
        </button>
        <button className="select-row" onClick={onCustom}>
          <span className="select-check"><Plus size={17} /></span>
          <span className="select-row-copy"><strong>自定义输入</strong><em>手动填写完整实验条件</em></span>
        </button>
      </div>
    </BottomSheet>
  );
}

function ElectrolyteEditorSheet({
  mode,
  value,
  onChange,
  onSave,
  onClose,
}: {
  mode: "modify" | "custom";
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const title = mode === "modify" ? "修改当前电解液" : "自定义输入";
  return (
    <BottomSheet title={title} onClose={onClose}>
      <label className="electrolyte-editor-field">
        <span>本次实验电解液</span>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          placeholder="例如：1 M NaOH + 0.2 M NaNO₂ + 80 μL CYC"
          aria-label="本次实验电解液"
          autoFocus
        />
      </label>
      <p className="muted-copy">只保存为本次实验的实际条件，不会修改来源母版或历史记录。</p>
      <div className="confirm-actions">
        <button className="secondary-button" onClick={onClose}>取消</button>
        <button className="primary-button" onClick={onSave}>使用此条件</button>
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

function AnomalyList({ anomalies }: { anomalies: CalculateAnomalyViewModel[] }) {
  if (!anomalies.length) return null;
  return (
    <div className="warning-list">
      {anomalies.map((anomaly) => (
        <details className="warning anomaly-detail" key={anomaly.flag}>
          <summary>
            <AlertTriangle size={15} />
            <span>{anomaly.title}</span>
          </summary>
          <p>{anomaly.description}</p>
          <em>{anomaly.checks}</em>
        </details>
      ))}
    </div>
  );
}

function ResultCard({ viewModel }: { viewModel: CalculateViewModel["result"] }) {
  if (!viewModel.hasResult) {
    return (
      <section className="card result-card">
        <div className="section-heading">
          <h2>计算结果</h2>
        </div>
        <p className="empty-state">{viewModel.emptyMessage}</p>
      </section>
    );
  }

  return (
    <section className="card result-card">
      <div className="section-heading">
        <h2>计算结果</h2>
        {viewModel.needsReview ? (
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
      <div className="analyte-result-list">
        {viewModel.sections.map((section) => (
          <section className="analyte-result-section" key={section.key}>
            <div className="analyte-section-heading"><h3>{section.label}</h3>{section.replicateCount > 1 ? <span className="status-chip subtle">n = {section.replicateCount}</span> : null}</div>
            <div className="result-primary">
              <div><span className="metric-label">{section.feLabel}</span><strong>{section.feValue}</strong></div>
              <div><span className="metric-label">{section.yieldLabel}</span><strong>{section.yieldValue}</strong><span className="metric-unit">{section.yieldUnit}</span></div>
            </div>
          </section>
        ))}
      </div>
      <AnomalyList anomalies={viewModel.anomalies} />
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

function AdvancedParameterEditorSheet({
  module,
  title,
  options,
  draft,
  fallbackCurveName,
  onOpenCurveSelector,
  onSetDilution,
  onCancel,
  onSave,
}: {
  module: CalculateAdvancedModuleKey;
  title: string;
  options: Array<{ value: string; label: string; description?: string }>;
  draft: CalculateAdvancedDraft;
  fallbackCurveName: string;
  onOpenCurveSelector: () => void;
  onSetDilution: (value: number | null) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <BottomSheet title={title} onClose={onCancel}>
      <button className="current-curve-row" onClick={onOpenCurveSelector}>
        <span>
          <em>当前标曲</em>
          <strong>{options.find((item) => item.value === draft.curveId)?.label ?? fallbackCurveName}</strong>
        </span>
        <ChevronRight size={18} />
      </button>
      <NumericRow
        label={module === "nitrite" ? "NO₂⁻稀释倍数" : module === "ammonia" ? "NH₃ 稀释倍数" : "稀释倍数"}
        value={draft.dilutionFactor}
        placeholder={module === "nitrite" ? "1000" : "500"}
        onChange={onSetDilution}
      />
      <div className="confirm-actions">
        <button className="secondary-button" onClick={onCancel}>取消</button>
        <button className="primary-button" onClick={onSave}>保存</button>
      </div>
    </BottomSheet>
  );
}

function AdvancedCard({ lab, viewModel }: { lab: LabApi; viewModel: CalculateViewModel }) {
  const pageState = useCalculatePageState();
  const curveType = curveForTemplateType(lab.template.product);
  const curveOptions = lab.curves
    .map(normalizeStandardCurve)
    .filter((curve) => curve.type === curveType && isSelectableCurve(curve))
    .map((curve) => ({
      value: curve.id,
      label: curve.name,
      description: `${formatCurveEquation(curve)} · R² ${formatOptional(curve.rSquared, 5)}${curve.isDefault ? " · 默认" : ""}`,
    }));
  const nitriteOptions = lab.curves
    .map(normalizeStandardCurve)
    .filter((curve) => curve.type === "nitrite" && isSelectableCurve(curve))
    .map((curve) => ({ value: curve.id, label: curve.name, description: `${formatCurveEquation(curve)} · ${curve.concentrationUnit}` }));
  const ammoniaOptions = lab.curves
    .map(normalizeStandardCurve)
    .filter((curve) => curve.type === "ammonia" && isSelectableCurve(curve))
    .map((curve) => ({ value: curve.id, label: curve.name, description: `${formatCurveEquation(curve)} · ${curve.concentrationUnit}` }));
  const nitriteInput = lab.input.nitriteByproduct;
  const ammoniaInput = getAdditionalAnalyteInput(lab.input, "ammonia");
  const editingModule = pageState.state.editingAdvancedModule;
  const editingDraft = editingModule ? pageState.state.drafts[editingModule] : undefined;
  const selectingModule = pageState.state.selectingCurveFor;
  const selectorDraft = selectingModule ? pageState.state.drafts[selectingModule] : undefined;

  function openPrimaryEditor() {
    pageState.openAdvancedEditor("primary", {
      curveId: lab.curve.id,
      dilutionFactor: lab.template.dilutionFactor,
    });
  }

  function openNitriteEditor() {
    pageState.openAdvancedEditor("nitrite", {
      curveId: nitriteInput?.standardCurveId ?? lab.nitriteCurve?.id ?? "",
      dilutionFactor: nitriteInput?.dilutionFactor ?? 1000,
    });
  }

  function openAmmoniaEditor() {
    pageState.openAdvancedEditor("ammonia", {
      curveId: ammoniaInput?.standardCurveId ?? lab.ammoniaCurve?.id ?? "",
      dilutionFactor: ammoniaInput?.dilutionFactor ?? lab.ammoniaTemplate.dilutionFactor,
    });
  }

  function openEditor(module: CalculateAdvancedModuleKey) {
    if (module === "nitrite") openNitriteEditor();
    else if (module === "ammonia") openAmmoniaEditor();
    else openPrimaryEditor();
  }

  function saveAdvancedDraft() {
    if (!editingModule || !editingDraft) return;
    lab.updateInput(buildCalculateAdvancedInputPatch(editingModule, editingDraft, lab.input, lab.template));
    pageState.closeAdvancedEditor();
  }

  const editingOptions = editingModule === "nitrite" ? nitriteOptions : editingModule === "ammonia" ? ammoniaOptions : curveOptions;
  const selectorOptions = selectingModule === "nitrite" ? nitriteOptions : selectingModule === "ammonia" ? ammoniaOptions : curveOptions;

  return (
    <details className="advanced">
      <summary>
        <span>本次高级参数</span>
        <ChevronDown size={18} />
      </summary>
      {viewModel.advancedModules.map((module) => (
        <section className="advanced-parameter-section" key={module.key}>
          {module.editable ? (
            <>
              <div className="analyte-parameter-heading"><h3>{module.label}</h3><button className="text-button advanced-edit-action" onClick={() => openEditor(module.key as CalculateAdvancedModuleKey)}>修改</button></div>
              <button className="current-curve-row compact" onClick={() => openEditor(module.key as CalculateAdvancedModuleKey)}>
                <span><em>当前标曲</em><strong>{module.curveName}</strong><small>{module.curveDescription}</small></span>
                <ChevronRight size={18} />
              </button>
            </>
          ) : <h3>{module.label}</h3>}
          {module.curveSummaries?.length ? (
            <div className="curve-summary-list" aria-label="环己酮肟双积分区域标曲">
              {module.curveSummaries.map((curve) => (
                <div className="current-curve-row compact" key={curve.peakLabel}>
                  <span><em>{curve.peakLabel}</em><strong>{curve.curveName}</strong><small>{curve.curveDescription}</small></span>
                </div>
              ))}
            </div>
          ) : null}
          <div className="compact-parameter-list">
            {module.rows.map((row) => <span key={row.label}>{row.label}<strong>{row.value}</strong></span>)}
          </div>
        </section>
      ))}
      {editingModule && editingDraft ? (
        <AdvancedParameterEditorSheet
          module={editingModule}
          title={editingModule === "nitrite" ? "NO₂⁻ 高级参数" : editingModule === "ammonia" ? "NH₃ 高级参数" : `${viewModel.productLabel} 高级参数`}
          options={editingOptions}
          draft={editingDraft}
          fallbackCurveName={editingModule === "nitrite" ? lab.nitriteCurve?.name ?? "尚未设置标曲" : editingModule === "ammonia" ? lab.ammoniaCurve?.name ?? "尚未设置标曲" : lab.curve.name}
          onOpenCurveSelector={() => pageState.openCurveSelector(editingModule)}
          onSetDilution={(value) => pageState.setDilution(editingModule, value)}
          onCancel={pageState.closeAdvancedEditor}
          onSave={saveAdvancedDraft}
        />
      ) : null}
      {selectingModule && selectorDraft ? (
        <SingleSelectSheet
          title={selectingModule === "nitrite" ? "选择亚硝酸根标曲" : selectingModule === "ammonia" ? "选择 NH₃ 标曲" : "选择本次标曲"}
          options={selectorOptions}
          value={selectorDraft.curveId}
          onSelect={(curveId) => pageState.setCurve(selectingModule, curveId)}
          onClose={pageState.closeCurveSelector}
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

function DetectionInputPanel({
  section,
  lab,
  onToast,
}: {
  section: CalculateDetectionSectionViewModel;
  lab: LabApi;
  onToast: (message: string) => void;
}) {
  const [showReplicates, setShowReplicates] = useState(false);
  const isNitrite = section.key === "nitrite";
  const isAmmonia = section.key === "ammonia";
  const isPrimaryOxime = section.key === "primary" && lab.template.product === "oxime";
  const nitriteInput = lab.input.nitriteByproduct;
  const ammoniaInput = getAdditionalAnalyteInput(lab.input, "ammonia");

  function updateAmmonia(patch: Partial<NonNullable<typeof ammoniaInput>>) {
    if (!ammoniaInput) return;
    lab.updateInput({
      additionalAnalytes: upsertAdditionalAnalyteInput(lab.input.additionalAnalytes, { ...ammoniaInput, ...patch }),
    });
  }

  function updateSignal(value: number | null) {
    if (isNitrite) {
      lab.updateInput({ nitriteByproduct: mergeNitriteInput(nitriteInput, { signalValue: value, signalValues: [value] }) });
      return;
    }
    if (isAmmonia) {
      updateAmmonia({ signalValue: value, signalValues: [value] });
      return;
    }
    lab.updateInput({ signalValue: value });
  }

  function updateReplicates(values: Array<number | null>) {
    if (isNitrite) {
      lab.updateInput({
        nitriteByproduct: mergeNitriteInput(nitriteInput, {
          signalValues: values,
          signalValue: values.find((value): value is number => typeof value === "number") ?? null,
        }),
      });
      return;
    }
    if (isAmmonia) {
      updateAmmonia({
        signalValues: values,
        signalValue: values.find((value): value is number => typeof value === "number") ?? null,
      });
      return;
    }
    lab.updateInput({ signalValues: values });
  }

  const initialValues = isNitrite
    ? nitriteInput?.signalValues ?? (nitriteInput?.signalValue === null || nitriteInput?.signalValue === undefined ? [] : [nitriteInput.signalValue])
    : isAmmonia
      ? ammoniaInput?.signalValues ?? (ammoniaInput?.signalValue === null || ammoniaInput?.signalValue === undefined ? [] : [ammoniaInput.signalValue])
    : lab.input.signalValues ?? (lab.input.signalValue === null || lab.input.signalValue === undefined ? [] : [lab.input.signalValue]);

  return (
    <section className="product-detection-card">
      {isPrimaryOxime ? (
        <div className="oxime-peak-row">
          <span className="form-label">定量峰</span>
          <div className="segmented-control oxime-peak-selector" role="group" aria-label="环己酮肟 NMR 定量峰">
            {(["1.35", "1.95"] as OximeNmrPeak[]).map((peak) => {
              const selected = oximeNmrPeakForCurve(lab.curve) === peak;
              return (
                <button
                  key={peak}
                  type="button"
                  className={selected ? "active" : ""}
                  aria-pressed={selected}
                  onClick={() => lab.updateInput({ standardCurveId: oximeCalibrationForPeak(lab.curves, peak).id })}
                >
                  {peak} ppm
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <div
        className={`form-row signal-row ${section.hasReplicates ? "summary" : ""}`}
        role={section.hasReplicates ? "button" : undefined}
        tabIndex={section.hasReplicates ? 0 : undefined}
        onClick={() => section.hasReplicates && setShowReplicates(true)}
        onKeyDown={(event) => {
          if (section.hasReplicates && (event.key === "Enter" || event.key === " ")) setShowReplicates(true);
        }}
      >
        <span className="form-label signal-label">
          <span>
            {section.signalLabel}
            {section.removable ? <button className="text-button danger inline-remove" onClick={() => lab.updateInput(isNitrite ? { nitriteByproduct: undefined } : { additionalAnalytes: removeAdditionalAnalyteInput(lab.input.additionalAnalytes, "ammonia") })}>移除</button> : null}
          </span>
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
        {section.hasReplicates ? (
          <span className="form-control signal-summary">
            <button type="button" className="replicate-count" onClick={() => setShowReplicates(true)}>
              {section.replicateCount}个平行样 <ChevronRight size={14} />
            </button>
            <strong>{section.summary}</strong>
          </span>
        ) : (
          <span className="form-control">
            <input
              value={section.inputValue ?? ""}
              onChange={(event) => updateSignal(parseOptionalNumber(event.target.value))}
              inputMode="decimal"
              pattern="[0-9]*[.]?[0-9]*"
              placeholder={isNitrite ? "0.100" : isPrimaryOxime ? "0.08748" : "0.426"}
              type="number"
              step="any"
            />
          </span>
        )}
      </div>
      {section.errorMessage ? <p className="empty-state">{section.errorMessage}</p> : null}
      <AnomalyList anomalies={section.anomalies} />
      {showReplicates ? (
        <ReplicateSheet
          template={lab.template}
          title={isNitrite ? "NO₂⁻检测平行数据" : isAmmonia ? "NH₃ 检测平行数据" : undefined}
          signalLabel={isNitrite ? "NO₂⁻吸光度" : isAmmonia ? "NH₃ 吸光度" : undefined}
          initialValues={initialValues}
          onDone={updateReplicates}
          onClose={() => setShowReplicates(false)}
          onToast={onToast}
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
  function continueExperiment(testMode: "constant_time" | "constant_charge") {
    lab.prepareContinuation(record, testMode);
    onToast(testMode === "constant_time" ? "已准备恒时间测试" : "已准备恒库伦测试");
    onClose();
  }

  const hasElectrolyte = Boolean(record.experimentalConditions?.electrolyte);

  return (
    <BottomSheet title="实验已保存" onClose={onClose}>
      <div className="saved-record-summary">
        <strong>{record.catalystName}</strong>
        <span>{record.reactionTemplateName} · {formatDateTime(record.createdAt)}</span>
      </div>
      <h3 className="saved-continuation-heading">继续实验</h3>
      <div className="select-list">
        <button className="select-row continuation-mode-row" onClick={() => continueExperiment("constant_time")}>
          <span className="select-check"><Plus size={17} /></span>
          <span><strong>恒时间测试</strong><em>{hasElectrolyte ? "保留材料、电解液和时间" : "保留材料和时间"}</em></span>
        </button>
        <button className="select-row continuation-mode-row" onClick={() => continueExperiment("constant_charge")}>
          <span className="select-check"><Plus size={17} /></span>
          <span><strong>恒库伦测试</strong><em>{hasElectrolyte ? "保留材料、电解液和电荷量" : "保留材料和电荷量"}</em></span>
        </button>
        <button className="select-row" onClick={() => {
          onOpenRecords();
          onClose();
        }}>
          <span className="select-check"><BookOpen size={17} /></span>
          <span><strong>查看记录</strong><em>转到实验记录页面</em></span>
        </button>
        <button className="select-row" onClick={() => {
          lab.resetInput();
          onToast("已清空输入");
          onClose();
        }}>
          <span className="select-check"><Trash2 size={17} /></span>
          <span><strong>清空</strong><em>仅保留当前反应模板</em></span>
        </button>
      </div>
    </BottomSheet>
  );
}

export function CalculatePage({
  lab,
  onToast,
  onOpenRecords,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenRecords: () => void;
}) {
  const [showTemplates, setShowTemplates] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [pendingTemplateMessage, setPendingTemplateMessage] = useState("");
  const [savedRecord, setSavedRecord] = useState<ExperimentRecord | null>(null);
  const [showElectrolytes, setShowElectrolytes] = useState(false);
  const [electrolyteEditorMode, setElectrolyteEditorMode] = useState<"modify" | "custom" | null>(null);
  const [electrolyteDraft, setElectrolyteDraft] = useState("");
  const viewModel = buildCalculateViewModel({
    template: lab.template,
    input: lab.input,
    result: lab.result,
    calculationError: lab.calculationError,
    resultSummary: lab.replicateCalculation?.resultSummary ?? null,
    nitrite: lab.nitriteByproductCalculation,
    ammoniaAdditional: lab.ammoniaAdditionalCalculation,
    curve: lab.curve,
    curves: lab.curves,
    nitriteCurve: lab.nitriteCurve,
    ammoniaCurve: lab.ammoniaCurve,
  });

  async function save() {
    const response = await lab.saveRecord();
    onToast(response.message);
    if (response.ok && response.record) setSavedRecord(response.record);
  }

  function selectTemplate(templateId: string) {
    const nextTemplate = lab.templates.find((template) => template.id === templateId);
    const hasNitriteData = Boolean(lab.input.nitriteByproduct?.enabled && getNitriteInputValues(lab.input).length);
    const ammoniaInput = getAdditionalAnalyteInput(lab.input, "ammonia");
    const hasAmmoniaData = Boolean(ammoniaInput?.enabled && (ammoniaInput.signalValues?.some((value) => typeof value === "number") || typeof ammoniaInput.signalValue === "number"));
    if (hasNitriteData && nextTemplate?.id !== "no3-to-nh3") {
      setPendingTemplateMessage("切换反应类型后，亚硝酸根副产物数据将被移除。");
      setPendingTemplateId(templateId);
      return;
    }
    if (hasAmmoniaData && nextTemplate?.id !== "no3-to-oxime") {
      setPendingTemplateMessage("切换反应类型后，NH₃ 副产物数据将被移除。");
      setPendingTemplateId(templateId);
      return;
    }
    if (
      viewModel.detectionSections[0].values.length > 0 &&
      nextTemplate &&
      nextTemplate.signalType !== lab.template.signalType
    ) {
      setPendingTemplateMessage("新的反应类型使用不同检测方式，当前检测信号和平行数据会被清空。");
      setPendingTemplateId(templateId);
      return;
    }
    lab.switchTemplate(templateId);
  }

  const calculateTheme =
    lab.template.id === "no3-to-oxime"
      ? { "--accent": "#985e50", "--accent-soft": "rgba(152, 94, 80, 0.12)" }
      : { "--accent": lab.template.accentColor, "--accent-soft": "color-mix(in srgb, var(--accent) 12%, transparent)" };
  const electrolyte = lab.input.experimentalConditions?.electrolyte ?? "";
  const electrolyteTemplates = electrolyteTemplatesForReaction(lab.electrolyteTemplates, lab.template.id);

  return (
    <main className="stack calculate-page" style={calculateTheme as CSSProperties}>
      <div className="topbar page-header app-topbar">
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
          <CatalystRow
            label="催化剂名称"
            value={lab.input.catalystName}
            suggestions={lab.suggestions}
            placeholder="Bi-CeOx"
            onChange={(value) => lab.updateInput({ catalystName: value })}
          />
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
          <NumericRow
            label="总电荷量 Q"
            value={lab.input.chargeC}
            unit="C"
            placeholder="320.0"
            onChange={(value) => lab.updateInput({ chargeC: value })}
          />
          {electrolyteTemplates ? (
            <label className="form-row electrolyte-row">
              <span className="form-label">电解液</span>
              <button
                type="button"
                className="form-select-button"
                onClick={() => setShowElectrolytes(true)}
                aria-label="选择电解液"
              >
                <span>{electrolyte || "选择电解液"}</span>
                <ChevronDown size={17} />
              </button>
            </label>
          ) : null}
        </div>
        <div className="input-section-divider" role="separator" />
        <section className="detection-section">
        <div className="section-heading data-heading">
          <h2>检测数据</h2>
        </div>
        <div className="form-list">
          {viewModel.detectionSections.map((section) => (
            <DetectionInputPanel key={section.key} section={section} lab={lab} onToast={onToast} />
          ))}
          {viewModel.canAddNitriteDetection ? (
            <button
              type="button"
              className="inline-add-row"
              onClick={() => lab.updateInput({ nitriteByproduct: enableNitriteByproductInput(lab.input.nitriteByproduct, lab.nitriteCurve?.id) })}
            >
              <Plus size={16} />
              添加 NO₂⁻检测
            </button>
          ) : null}
          {viewModel.canAddAmmoniaDetection ? (
            <button
              type="button"
              className="inline-add-row"
              onClick={() => lab.updateInput({
                additionalAnalytes: enableAdditionalAnalyteInput({
                  current: lab.input.additionalAnalytes,
                  analyte: "ammonia",
                  standardCurveId: lab.ammoniaCurve?.id,
                  dilutionFactor: lab.ammoniaTemplate.dilutionFactor,
                }),
              })}
            >
              <Plus size={16} />
              添加 NH₃ 检测
            </button>
          ) : null}
        </div>
      </section>
        <div className="quick-action-row single-action">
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

      <ResultCard viewModel={viewModel.result} />

      <div className="save-dock">
        <button className="primary-button" onClick={save}>
          保存实验记录
        </button>
      </div>

      <AdvancedCard lab={lab} viewModel={viewModel} />
      <FormulaCard template={lab.template} />

      {showTemplates ? (
        <TemplateSheet
          templates={lab.templates}
          currentId={lab.template.id}
          onSelect={selectTemplate}
          onClose={() => setShowTemplates(false)}
        />
      ) : null}
      {showElectrolytes && electrolyteTemplates ? (
        <ElectrolyteSelectSheet
          templates={electrolyteTemplates}
          current={electrolyte}
          onSelectTemplate={(template) => {
            lab.updateInput({ experimentalConditions: { electrolyte: template.text } });
            setShowElectrolytes(false);
          }}
          onModify={() => {
            setElectrolyteDraft(electrolyte);
            setShowElectrolytes(false);
            setElectrolyteEditorMode("modify");
          }}
          onCustom={() => {
            setElectrolyteDraft("");
            setShowElectrolytes(false);
            setElectrolyteEditorMode("custom");
          }}
          onClose={() => setShowElectrolytes(false)}
        />
      ) : null}
      {electrolyteEditorMode && electrolyteTemplates ? (
        <ElectrolyteEditorSheet
          mode={electrolyteEditorMode}
          value={electrolyteDraft}
          onChange={setElectrolyteDraft}
          onClose={() => setElectrolyteEditorMode(null)}
          onSave={() => {
            const next = electrolyteDraft.trim();
            if (!next) {
              onToast("请输入本次实验电解液");
              return;
            }
            lab.updateInput({ experimentalConditions: { electrolyte: next } });
            setElectrolyteEditorMode(null);
            onToast("已更新本次实验电解液");
          }}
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
