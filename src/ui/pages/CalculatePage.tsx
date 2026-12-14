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
  ELECTROLYTE_TEMPLATE_GROUPS,
  electrolyteTemplatesForReaction,
  type OximeElectrolyteTemplate,
} from "@/src/features/experiments/electrolytes";
import {
  curveForTemplateType,
  normalizeStandardCurve,
  resolveCalculationCurve,
  oximeNmrPeakForCurve,
} from "@/src/features/standardCurves/curves";
import { isSelectableCurve } from "@/src/features/standardCurves/lifecycle";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { CurveSummary } from "@/src/ui/shared/CurveSummary";
import { TestNoteEditor } from "@/src/ui/shared/TestNoteEditor";
import { calculateFreeNote } from "@/src/ui/shared/pulseNoteDisplay";
import { isPulseConfig, pulseNumber } from "@/src/features/experiments/pulse";
import { ConfirmSheet, NumericRow, SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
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
import type { CalculateManagementContext } from "@/src/navigation/calculateManagement";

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
  return template.signalType === "absorbance" ? "吸光度" : "相对积分";
}

function TemplateSheet({
  templates,
  currentId,
  onSelect,
  onClose,
  onManage,
}: {
  templates: ReactionTemplate[];
  currentId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
  onManage?: () => void;
}) {
  return (
    <BottomSheet title="选择反应类型" onClose={onClose} variant="list" closeLabel="关闭反应选择" leadingAction={onManage ? { ariaLabel: "管理反应模板", onClick: onManage } : undefined}>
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
  onManage,
}: {
  templates: readonly OximeElectrolyteTemplate[];
  current: string;
  onSelectTemplate: (template: OximeElectrolyteTemplate) => void;
  onModify: () => void;
  onCustom: () => void;
  onClose: () => void;
  onManage?: () => void;
}) {
  return (
    <BottomSheet title="选择电解液" onClose={onClose} variant={templates.length ? "list" : "compact"} leadingAction={onManage ? { ariaLabel: "管理电解液母版", onClick: onManage } : undefined}>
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
    <BottomSheet title={title} onClose={onClose} bodyClassName="replicate-sheet" closeLabel="关闭检测平行数据">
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
<p className="muted-copy">RSD 仅作信号统计。结果可靠性以完成计算后的检测平行 FE 极差判定。</p>
        <button
          className="primary-button"
          onClick={() => {
            onDone(values);
            onClose();
          }}
        >
          完成
        </button>
    </BottomSheet>
  );
}

function AnomalyList({ anomalies }: { anomalies: CalculateAnomalyViewModel[] }) {
  if (!anomalies.length) return null;
  return (
    <div className="warning-list">
      {anomalies.map((anomaly) => (
        <p className="warning" key={anomaly.detail}><AlertTriangle size={15} />{anomaly.detail}</p>
      ))}
    </div>
  );
}

export function ResultCard({ viewModel }: { viewModel: CalculateViewModel["result"] }) {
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
            {viewModel.reliabilityLabel === "正常" ? <Check size={14} /> : null}
            {viewModel.reliabilityLabel}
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
      {[...new Set(viewModel.technicalMessages)].map(message => <p className="muted-copy" key={message}>{message}</p>)}
    </section>
  );
}

export function FormulaCard({ template }: { template: ReactionTemplate }) {
  const ammonia = template.product === "ammonia";
  const arrow = <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M7 1v12M3 9l4 4 4-4" fill="none" stroke="currentColor" /></svg>;
  return <details className="advanced"><summary><span>计算公式示意</span><ChevronDown size={18} /></summary>
    <div className="formula-flow" aria-label="检测信号到法拉第效率的计算流程">
      <p>{ammonia ? "吸光度 S" : "相对积分 S"}</p>{arrow}
      <p>c<sub>0</sub> = (S − b) / k</p>{arrow}
      <p>{ammonia ? <>c = c<sub>0</sub> × D（mg-N/L）</> : <>c = c<sub>0</sub>（mmol/L；不应用稀释倍数）</>}</p>{arrow}
      <p>n<sub>product</sub> = {ammonia ? "(c / 14 / 1000) × (V / 1000)" : "c × V / 10⁶"}（mol）</p>{arrow}
      <p>Q<sub>theory</sub> = n<sub>product</sub> × z × F</p>{arrow}
      <p>FE = Q<sub>theory</sub> / Q × 100%</p>
      <p>m = {ammonia ? "c × V / 1000（mg-N）" : "c × V × MW / 1000（mg）"}</p>
      <p>Yield = m / (t × A)</p>
    </div>
    <dl className="formula-symbols"><dt>S</dt><dd>检测信号（{ammonia ? "吸光度 Abs" : "相对积分"}）</dd>
      <dt>c₀ / c</dt><dd>{ammonia ? "标曲 / 稀释修正浓度，mg-N/L；结果浓度为 c / 14 mmol-N/L" : "标曲 / 电解液浓度，mmol/L"}</dd>
      {ammonia ? <><dt>D</dt><dd>稀释倍数（无量纲）</dd></> : <><dt>MW</dt><dd>肟分子量，{template.molecularWeight ?? 113.1576} g/mol</dd></>}
      <dt>V / z</dt><dd>电解液体积 mL / 电子转移数 {template.electronNumber}</dd><dt>F / Q</dt><dd>96485 C·mol⁻¹ / 实际总电荷 C</dd>
      <dt>t / A</dt><dd>时间 h（输入秒 ÷ 3600）/ 电极面积 cm²</dd>
    </dl>
    {template.id === "no3-to-nh3" ? <p className="muted-copy">可选 NO₂⁻检测按其标曲单位转换为 mol，采用 2 电子计算。</p> : null}
  </details>;
}

export function AdvancedParameterEditorSheet({
  module,
  title,
  draft,
  curveSummary,
  showDilution = true,
  onOpenCurveSelector,
  onSetDilution,
  onCancel,
  onSave,
  peakCurves,
}: {
  module: CalculateAdvancedModuleKey;
  title: string;
  draft: CalculateAdvancedDraft;
  curveSummary: string;
  showDilution?: boolean;
  onOpenCurveSelector: () => void;
  onSetDilution: (value: number | null) => void;
  onCancel: () => void;
  onSave: () => void;
  peakCurves?: Array<{ peak: OximeNmrPeak; description: string; selected: boolean; onSelect: () => void }>;
}) {
  return (
    <BottomSheet title={title} onClose={onCancel}>
      {curveSummary === "原选择标曲已不可用，请重新选择" ? <p role="alert" className="muted-copy">{curveSummary}</p> : null}
      {peakCurves ? peakCurves.map((curve) => <button key={curve.peak} className={`current-curve-row ${curve.selected ? "selected" : ""}`} onClick={curve.onSelect}><span><em>{curve.peak} ppm{curve.selected ? " · 当前" : ""}</em><CurveSummary description={curve.description} /></span><ChevronRight size={18} /></button>) : <button className="current-curve-row" onClick={onOpenCurveSelector}>
        <span>
          <em>当前标曲</em>
          <CurveSummary description={curveSummary} />
        </span>
        <ChevronRight size={18} />
      </button>}
      {showDilution ? <NumericRow
        label={module === "nitrite" ? "NO₂⁻稀释倍数" : module === "ammonia" ? "NH₃ 稀释倍数" : "稀释倍数"}
        value={draft.dilutionFactor}
        placeholder={module === "nitrite" ? "1000" : "500"}
        onChange={onSetDilution}
      /> : null}
      <div className="confirm-actions">
        <button className="secondary-button" onClick={onCancel}>取消</button>
        <button className="primary-button" onClick={onSave}>保存</button>
      </div>
    </BottomSheet>
  );
}

function AdvancedCard({ lab, viewModel, onManage }: { lab: LabApi; viewModel: CalculateViewModel; onManage?: (context: CalculateManagementContext) => void }) {
  const pageState = useCalculatePageState();
  const [managementSuspended, setManagementSuspended] = useState(false);
  const [selectorPeak, setSelectorPeak] = useState<OximeNmrPeak>("1.35");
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
      curveId: lab.input.standardCurveId ?? lab.curve?.id ?? "",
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
    if (managementSuspended && editingModule === module) {
      setManagementSuspended(false);
      return;
    }
    setManagementSuspended(false);
    if (module === "nitrite") openNitriteEditor();
    else if (module === "ammonia") openAmmoniaEditor();
    else openPrimaryEditor();
  }

  function saveAdvancedDraft() {
    if (!editingModule || !editingDraft) return;
    lab.updateInput(buildCalculateAdvancedInputPatch(editingModule, editingDraft, lab.input, lab.template));
    pageState.closeAdvancedEditor();
  }

  const editingType = editingModule === "nitrite" ? "nitrite" : editingModule === "ammonia" ? "ammonia" : curveType;
  const editingCurve = editingDraft ? resolveCalculationCurve(lab.curves, editingType, editingDraft.curveId || undefined) : null;
  const editingCurveSummary = editingCurve
    ? `${formatCurveEquation(editingCurve)} · R² ${formatOptional(editingCurve.rSquared, 5)}`
    : editingDraft?.curveId ? "原选择标曲已不可用，请重新选择" : "请选择标曲";
  const selectorOptions = selectingModule === "nitrite" ? nitriteOptions : selectingModule === "ammonia" ? ammoniaOptions :
    lab.template.product === "oxime" ? curveOptions.filter((option) => oximeNmrPeakForCurve(lab.curves.find((curve) => curve.id === option.value)!) === selectorPeak) : curveOptions;
  const peakCurves = lab.template.product === "oxime" && editingModule === "primary" ? (["1.35", "1.95"] as OximeNmrPeak[]).map((peak) => {
    const curve = editingCurve && oximeNmrPeakForCurve(editingCurve) === peak ? editingCurve : resolveCalculationCurve(lab.curves, "oxime", undefined, peak);
    return { peak, description: curve ? `${formatCurveEquation(curve)} · R² ${formatOptional(curve.rSquared, 5)}` : "暂无可用标曲",
      selected: Boolean(editingCurve && oximeNmrPeakForCurve(editingCurve) === peak),
      onSelect: () => { setSelectorPeak(peak); pageState.openCurveSelector("primary"); } };
  }) : undefined;

  return (
    <details className="advanced">
      <summary>
        <span>本次高级参数</span>
        <ChevronDown size={18} />
      </summary>
      {nitriteInput?.enabled && nitriteInput.standardCurveId && !lab.nitriteCurve ? <p role="alert" className="muted-copy">NO₂⁻ 原选择标曲已不可用，请重新选择</p> : null}
      {ammoniaInput?.enabled && ammoniaInput.standardCurveId && !lab.ammoniaCurve ? <p role="alert" className="muted-copy">NH₃ 原选择标曲已不可用，请重新选择</p> : null}
      {[...viewModel.advancedModules.filter((module) => module.key !== "common"), ...viewModel.advancedModules.filter((module) => module.key === "common")].map((module) => (
        <section className="advanced-parameter-section" key={module.key}>
          {module.editable ? (
            <>
              <div className="analyte-parameter-heading"><h3>{module.label}</h3><button data-management-return={`curves-${module.key}`} className="text-button advanced-edit-action" onClick={() => openEditor(module.key as CalculateAdvancedModuleKey)}>修改</button></div>
              {!module.curveSummaries?.length ? <button className="current-curve-row compact" onClick={() => openEditor(module.key as CalculateAdvancedModuleKey)}>
                <span><em>当前标曲</em><CurveSummary description={module.curveDescription ?? "请选择标曲"} /></span>
                <ChevronRight size={18} />
              </button> : null}
            </>
          ) : <h3>{module.label}</h3>}
          {module.curveSummaries?.length ? (
            <div className="curve-summary-list" aria-label="环己酮肟双积分区域标曲">
              {module.curveSummaries.map((curve) => (
                <button type="button" className={`current-curve-row compact ${lab.curve && curve.peakLabel.startsWith(oximeNmrPeakForCurve(lab.curve) ?? "") ? "selected" : ""}`} key={curve.peakLabel} onClick={openPrimaryEditor}>
                  <span><em>{curve.peakLabel}</em><CurveSummary description={curve.curveDescription} /></span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          ) : null}
          <div className="compact-parameter-list">
            {module.rows.map((row) => <span key={row.label}>{row.label}<strong>{row.value}</strong></span>)}
          </div>
        </section>
      ))}
      {editingModule && editingDraft && !managementSuspended ? (
        <AdvancedParameterEditorSheet
          module={editingModule}
          title={editingModule === "nitrite" ? "NO₂⁻ 高级参数" : editingModule === "ammonia" ? "NH₃ 高级参数" : `${viewModel.productLabel} 高级参数`}
          draft={editingDraft}
          showDilution={editingModule !== "primary" || lab.template.product !== "oxime"}
          curveSummary={editingCurveSummary}
          peakCurves={peakCurves}
          onOpenCurveSelector={() => pageState.openCurveSelector(editingModule)}
          onSetDilution={(value) => pageState.setDilution(editingModule, value)}
          onCancel={pageState.closeAdvancedEditor}
          onSave={saveAdvancedDraft}
        />
      ) : null}
      {selectingModule && selectorDraft && !managementSuspended ? (
        <SingleSelectSheet
          title={selectingModule === "nitrite" ? "选择亚硝酸根标曲" : selectingModule === "ammonia" ? "选择 NH₃ 标曲" : "选择本次标曲"}
          options={selectorOptions}
          value={selectorDraft.curveId}
          leadingAction={onManage ? { ariaLabel: "管理标曲", onClick: () => {
            const analyte = selectingModule === "nitrite" ? "nitrite" : selectingModule === "ammonia" ? "ammonia" : curveType;
            // Keep the existing editor draft/peak; suspend both overlays without reopening on return.
            setManagementSuspended(true);
            pageState.closeCurveSelector();
            onManage({ source: "calculate", returnTo: "calculate", kind: "curves", analyte, module: selectingModule, ...(analyte === "oxime" ? { peak: selectorPeak } : {}) });
          } } : undefined}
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

export function AdditionalDetectionAction({ viewModel, lab }: { viewModel: Pick<CalculateViewModel, "canAddAmmoniaDetection" | "canAddNitriteDetection">; lab: LabApi }) {
  if (viewModel.canAddAmmoniaDetection) return <button type="button" className="detection-action" onClick={() => lab.updateInput({ additionalAnalytes: enableAdditionalAnalyteInput({ current: lab.input.additionalAnalytes, analyte: "ammonia", standardCurveId: lab.ammoniaCurve?.id, dilutionFactor: lab.ammoniaTemplate.dilutionFactor }) })}>＋NH₃ 检测</button>;
  if (viewModel.canAddNitriteDetection) return <button type="button" className="detection-action" onClick={() => lab.updateInput({ nitriteByproduct: enableNitriteByproductInput(lab.input.nitriteByproduct, lab.nitriteCurve?.id) })}>＋NO₂⁻ 检测</button>;
  return null;
}

export function DetectionInputPanel({
  section,
  lab,
  onToast,
  additionalAction,
}: {
  additionalAction?: React.ReactNode;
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
              const peakCurve = resolveCalculationCurve(lab.curves, "oxime", undefined, peak);
              const selected = lab.curve ? oximeNmrPeakForCurve(lab.curve) === peak : false;
              return (
                <button
                  key={peak}
                  type="button"
                  className={selected ? "active" : ""}
                  aria-pressed={selected}
                  disabled={!peakCurve}
                  onClick={() => lab.updateInput({ standardCurveId: peakCurve?.id })}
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
        <span className="form-label">{section.signalLabel}</span>
        {section.hasReplicates ? (
          <span className="form-control signal-summary">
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
      <div className="detection-input-actions">
        <button type="button" className="detection-action" onClick={() => setShowReplicates(true)}>{section.hasReplicates ? `${section.replicateCount} 个平行样` : "＋平行检测"}</button>
        {additionalAction}
        {section.removable ? <button className="detection-action danger" onClick={() => lab.updateInput(isNitrite ? { nitriteByproduct: undefined } : { additionalAnalytes: removeAdditionalAnalyteInput(lab.input.additionalAnalytes, "ammonia") })}>移除</button> : null}
      </div>
      {section.errorMessage ? <p className="empty-state">{section.errorMessage}</p> : null}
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
  onManage,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenRecords: () => void;
  onManage?: (context: CalculateManagementContext) => void;
}) {
  const [showTemplates, setShowTemplates] = useState(false);
  const [editingTestNote, setEditingTestNote] = useState(false);
  const pulseFields = lab.pendingPulseFields;
  const displayedFreeNote = calculateFreeNote(lab.input.testNote, lab.continuationNoteConfig ?? lab.input.pulseConfig);
  const [advancedDraftEpoch, setAdvancedDraftEpoch] = useState(0);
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
    primaryReplicates: lab.replicateCalculation?.replicateResults,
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
    if (hasAmmoniaData && nextTemplate?.product !== "oxime") {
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
    switchReaction(templateId);
  }

  function switchReaction(templateId: string) {
    setAdvancedDraftEpoch((value) => value + 1);
    lab.switchTemplate(templateId);
  }

  const calculateTheme =
    lab.template.id === "no3-to-oxime"
      ? { "--accent": "#985e50", "--accent-soft": "rgba(152, 94, 80, 0.12)" }
      : { "--accent": lab.template.accentColor, "--accent-soft": "color-mix(in srgb, var(--accent) 12%, transparent)" };
  const electrolyte = lab.input.experimentalConditions?.electrolyte ?? "";
  const electrolyteTemplates = electrolyteTemplatesForReaction(lab.electrolyteTemplates, lab.template.id);
  const reactionAvailable = lab.templates.some((item) => item.id === lab.input.reactionTemplateId);

  return (
    <main className="stack calculate-page" style={calculateTheme as CSSProperties}>
      <div className="topbar page-header app-topbar">
        <h1 className="page-title">实验计算</h1>
        <button data-management-return="templates" className="pill-button reaction-pill" onClick={() => setShowTemplates(true)}>
          {reactionAvailable ? lab.template.shortName : "请选择反应"}
          <ChevronDown size={17} />
        </button>
      </div>
      {!reactionAvailable ? <p role="alert" className="muted-copy">当前反应不可用，请重新选择；原实验输入仍保留。</p> : null}
      {lab.input.standardCurveId && !lab.curve ? <p role="alert" className="muted-copy">原选择标曲已不可用，请重新选择</p> : null}

      <section className="card input-card compact-input-card">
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
                data-management-return="electrolytes"
              >
                <span>{electrolyte || "选择电解液"}</span>
                <ChevronDown size={17} />
              </button>
            </label>
          ) : null}
          {lab.showTestNote || lab.input.pulseConfig !== undefined || pulseFields ? <div className={`form-row ${lab.input.pulseConfig !== undefined || pulseFields ? "pulse-note-row" : ""}`}>
            <span className="form-label" id="calculate-test-note-label">测试备注</span>
            <span className="form-control">
              <button type="button" className="test-note-trigger" aria-labelledby="calculate-test-note-label"
                aria-haspopup="dialog" data-placeholder={!lab.input.testNote?.trim() && !isPulseConfig(lab.input.pulseConfig) && !pulseFields}
                onClick={() => setEditingTestNote(true)}>{isPulseConfig(lab.input.pulseConfig) || pulseFields ? <><span className="pulse-note-badge">脉冲电解</span><span>{pulseFields ? <><span className="pulse-missing-potential">— V</span> · {pulseFields[1]} s</> : `${pulseNumber(lab.input.pulseConfig!.reductionPotentialV)} V · ${pulseNumber(lab.input.pulseConfig!.reductionDurationS)} s`}</span><span>{pulseFields ? `${pulseFields[2]} V · ${pulseFields[3]} s` : `${pulseNumber(lab.input.pulseConfig!.recoveryPotentialV)} V · ${pulseNumber(lab.input.pulseConfig!.recoveryDurationS)} s`}</span>{displayedFreeNote?.trim() ? <span className="pulse-free-note">{displayedFreeNote}</span> : null}</> : lab.input.pulseConfig !== undefined ? "脉冲配置需修复" : lab.input.testNote?.trim() ? lab.input.testNote : "选填"}</button>
            </span>
          </div> : null}
        </div>
        {(lab.showTestNote || lab.input.pulseConfig !== undefined || pulseFields) && editingTestNote ? <TestNoteEditor value={lab.input.testNote ?? ""}
          draftFields={pulseFields}
          pulseConfig={lab.input.pulseConfig} potentialV={lab.input.potentialV} recent={lab.recentNotes}
          onClose={() => setEditingTestNote(false)}
          onSave={(value, pulseConfig) => { lab.updateInput({ testNote: value, pulseConfig }); return true; }} /> : null}
        <div className="input-section-divider" role="separator" />
        <section className="detection-section">
        <div className="form-list">
          {viewModel.detectionSections.map((section) => (
            <DetectionInputPanel key={section.key} section={section} lab={lab} onToast={onToast}
              additionalAction={section.key === "primary" ? <AdditionalDetectionAction viewModel={viewModel} lab={lab} /> : undefined} />
          ))}

        </div>
      </section>
        <div className="quick-action-row single-action">
          <button
            onClick={() => {
              lab.resetInput();
              setAdvancedDraftEpoch((value) => value + 1);
              onToast("已清空输入");
            }}
          >
            清空
          </button>
        </div>
      </section>

      {reactionAvailable ? <ResultCard viewModel={viewModel.result} /> : null}

      <div className="save-dock">
        <button className="primary-button" onClick={save} disabled={!lab.curve || !reactionAvailable}>
          保存实验记录
        </button>
      </div>

      <AdvancedCard key={`${lab.input.reactionTemplateId}:${advancedDraftEpoch}`} lab={lab} viewModel={viewModel} onManage={onManage} />
      {reactionAvailable ? <FormulaCard template={lab.template} /> : null}

      {showTemplates ? (
        <TemplateSheet
          templates={lab.templates}
          currentId={reactionAvailable ? lab.input.reactionTemplateId : ""}
          onSelect={selectTemplate}
          onClose={() => setShowTemplates(false)}
          onManage={onManage ? () => { setShowTemplates(false); onManage({ source: "calculate", returnTo: "calculate", kind: "templates", reactionId: reactionAvailable ? lab.input.reactionTemplateId : undefined }); } : undefined}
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
          onManage={onManage && reactionAvailable ? () => {
            const group = ELECTROLYTE_TEMPLATE_GROUPS.find((item) => item.reactionTemplateId === lab.input.reactionTemplateId);
            if (!group) return;
            setShowElectrolytes(false);
            onManage({ source: "calculate", returnTo: "calculate", kind: "electrolytes", reactionId: group.reactionTemplateId });
          } : undefined}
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
            switchReaction(pendingTemplateId);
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
