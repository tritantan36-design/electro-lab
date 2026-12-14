"use client";

import { useState } from "react";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { isPulseConfig, noteConfigKey, pulseConfigError, pulseFields, pulseMetrics, pulseMetricNumber, testNotePreview, type TestNoteConfig } from "@/src/features/experiments/pulse";
import type { PulseConfig } from "@/src/types/domain";
import { formatNumber, parseOptionalNumber } from "@/src/utils/format";

const labels = ["还原电位（V）", "还原阶段时间（s）", "氧化电位（V）", "恢复/氧化阶段时间（s）"];
function strings(value?: PulseConfig) { return pulseFields.map(key => typeof value?.[key] === "number" ? String(value[key]) : ""); }

export function TestNoteEditor({ value, pulseConfig, draftFields, potentialV, recent = [], onClose, onSave }: {
  value: string;
  pulseConfig?: PulseConfig;
  draftFields?: string[];
  potentialV?: number | null;
  recent?: TestNoteConfig[];
  onClose: () => void;
  onSave: (value: string, pulseConfig?: PulseConfig) => boolean | Promise<boolean>;
}) {
  const [draft, setDraft] = useState(value);
  const [enabled, setEnabled] = useState(pulseConfig !== undefined || draftFields !== undefined);
  const [fields, setFields] = useState(() => draftFields ? [...draftFields] : strings(pulseConfig));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const parsed = Object.fromEntries(pulseFields.map((key, i) => [key, parseOptionalNumber(fields[i].trim().replace(/^−/, "-"))]));
  const issue = pulseConfigError(parsed);
  const config = !issue ? parsed as unknown as PulseConfig : undefined;
  const originalInvalid = pulseConfig !== undefined && !isPulseConfig(pulseConfig);
  const invalid = enabled && issue || originalInvalid && !enabled && "原配置损坏，请填写有效脉冲参数后保存";
  const metrics = enabled && config ? pulseMetrics(config) : null;
  function apply(candidate: TestNoteConfig) {
    setDraft(candidate.testNote ?? ""); setEnabled(candidate.pulseConfig !== undefined);
    setFields(strings(candidate.pulseConfig)); setError("");
  }
  async function save() {
    if (invalid) return;
    setSaving(true);
    setError("");
    try {
      if (await onSave(draft, enabled ? config : undefined)) onClose();
      else setError("备注未能保存，请检查提示后重试");
    } catch {
      setError("备注保存失败，输入已保留，请重试");
    } finally {
      setSaving(false);
    }
  }
  return <BottomSheet title="测试备注" onClose={() => { if (!saving) onClose(); }} closeDisabled={saving}>
    <div className="test-note-editor">
    <label className="electrolyte-editor-field">
      <textarea aria-label="测试备注" placeholder="输入其他实验备注（选填）" rows={4} value={draft} onChange={event => setDraft(event.target.value)} autoFocus readOnly={saving} />
    </label>
    {recent.length ? <section className="note-editor-section" aria-label="最近使用"><div className="pulse-section-heading"><strong>最近使用</strong></div>
      <div className="divider-list note-recent-list">{recent.map(candidate => <button type="button" disabled={saving} key={noteConfigKey(candidate)} onClick={() => apply(candidate)}><span>{testNotePreview(candidate)}</span><span aria-hidden="true">↵</span></button>)}</div>
    </section> : null}
    <section className="note-editor-section" aria-label="脉冲参数设置">
    <div className="pulse-section-heading"><strong>脉冲电解</strong><label className="test-note-toggle"><input type="checkbox" role="switch" aria-label="脉冲电解" checked={enabled} disabled={saving} onChange={event => {
      setEnabled(event.target.checked);
      if (event.target.checked && !fields[0] && typeof potentialV === "number" && Number.isFinite(potentialV)) setFields(current => [String(potentialV), ...current.slice(1)]);
    }} /></label></div>
    {originalInvalid ? <p className="warning" role="alert">原脉冲配置损坏，原记录尚未改动；请修复四项参数后保存。</p> : null}
    {enabled ? <>
      <div className="pulse-input-grid">{pulseFields.map((key, index) => <label key={key}><span>{labels[index]}</span><input aria-label={labels[index]} inputMode="decimal" value={fields[index]} disabled={saving} onChange={event => setFields(current => current.map((item, i) => i === index ? event.target.value : item))} /></label>)}</div>
      {issue ? <p role="alert" className="warning">{issue}</p> : null}
      {metrics && config ? <><div className="detail-list pulse-metrics"><span>设定周期</span><strong>{pulseMetricNumber(metrics.periodSeconds)} s</strong><span>设定还原占空比</span><strong>{formatNumber(metrics.reductionDutyPercent, 2)}%</strong></div>
        <div className="pulse-proportion" aria-label="设定阶段时间比例"><span style={{ flex: config.reductionDurationS / metrics.periodSeconds }} /><span style={{ flex: config.recoveryDurationS / metrics.periodSeconds }} /></div>
        {config.reductionPotentialV === config.recoveryPotentialV ? <p className="warning">两阶段电位相同，不是通常意义上的双电位脉冲，请核对。</p> : null}
        {typeof potentialV === "number" && config.reductionPotentialV !== potentialV ? <p className="warning">确认后主测试电位将由 {potentialV} V 更新为 {config.reductionPotentialV} V。</p> : null}</> : null}
    </> : null}
    </section>
    {enabled ? <p className="muted-copy note-editor-section note-editor-explanation">脉冲实验的总电荷量 Q 应填写累计阴极还原电荷量的绝对值；测试时间应填写包含恢复阶段在内的实际实验总时长。</p> : null}
    <section className="note-editor-section" aria-label="最终备注预览"><strong>最终备注预览</strong><p className="test-note-preview" data-placeholder={Boolean(enabled && !config) || !draft.trim() && !enabled}>{enabled && !config ? "请补全脉冲参数" : testNotePreview({ testNote: draft, pulseConfig: enabled ? config : undefined }) || "暂无备注"}</p></section>
    {error ? <p role="alert">{error}</p> : null}
    <div className="confirm-actions note-editor-section">
      <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>取消</button>
      <button type="button" className="primary-button" onClick={save} disabled={saving || Boolean(invalid)}>保存备注</button>
    </div>
    </div>
  </BottomSheet>;
}
