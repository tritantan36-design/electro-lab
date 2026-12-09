"use client";

import { ArchiveRestore, ChevronLeft, ChevronRight, Copy, Edit3, FileDown, Trash2 } from "lucide-react";
import { Fragment, useState } from "react";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { displayChangedFields, normalizeTestNote } from "@/src/features/experiments/records";
import { PulseParameters } from "@/src/ui/shared/PulseParameters";
import { calculateFreeNote } from "@/src/ui/shared/pulseNoteDisplay";
import { isPulseConfig, recordPulseError } from "@/src/features/experiments/pulse";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import type { ExperimentRecord, ExperimentRevision } from "@/src/types/domain";
import { formatDateTime } from "@/src/utils/format";
import { copyTextToClipboard } from "@/src/utils/clipboard";
import { buildRecordDetailViewModel, type RecordAnalyteSection } from "@/src/viewmodels/recordDetailViewModel";
import { useBackLayer } from "@/src/navigation/useBackLayer";

export function DetectionResultSection({ section }: { section: RecordAnalyteSection }) {
  return <section className="record-analyte-section" aria-label={`${section.title}检测与结果`}>
    {section.measurementRows.length ? <div className="replicate-detail-list divider-list">{section.measurementRows.map((row) =>
      <div className="replicate-detail-row" key={row.index}>
        <strong className="detection-sample-label">{row.label}</strong>
        <div className="detail-list"><span>原始检测值</span><strong>{row.value}</strong><span>单次 FE</span><strong>{row.detail}</strong><span>单次 Yield</span><strong>{row.yieldValue}</strong></div>
      </div>)}</div> : null}
    {section.measurementRows.length && section.resultRows.length ? <div className="detection-result-divider" role="separator" /> : null}
    {section.resultRows.length ? <div className="detail-list">{section.resultRows.map((row) => <Fragment key={row.label}><span>{row.label}</span><strong>{row.value}</strong></Fragment>)}</div> : null}
  </section>;
}

type LabApi = ReturnType<typeof useElectroLab>;

export function RecordDetailPage({ record, lab, onBack, onOpenSource, onEdit, onDelete, onRestore, onRestoreRevision, onExport, onToast }: {
  record: ExperimentRecord; lab: LabApi; onBack: () => void; onOpenSource: (sourceId: string) => void; onEdit: () => void; onDelete: () => void; onRestore: () => void;
  onRestoreRevision: (revisionId: string, reason: string) => Promise<{ ok: boolean; message: string }>; onExport: () => void; onToast: (message: string) => void;
}) {
  useBackLayer("internal", onBack);
  const viewModel = buildRecordDetailViewModel(record, lab.records, lab.templates);
  const recordRevisions = lab.revisions.filter((revision) => revision.experimentId === viewModel.normalizedRecord.id).sort((a, b) => (a.revisionNumber ?? 0) - (b.revisionNumber ?? 0));
  const [selectedRevision, setSelectedRevision] = useState<ExperimentRevision | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ExperimentRevision | null>(null);
  const [restoreReason, setRestoreReason] = useState("");
  const pulseIssue = recordPulseError(record);
  const testNote = normalizeTestNote(record.testNote);
  const displayedTestNote = pulseIssue ? testNote : calculateFreeNote(testNote, record.pulseConfig);
  async function copyIdentityValue(value: string, label: string) {
    const copied = await copyTextToClipboard(value);
    onToast(copied ? `已复制${label}` : `${label}复制失败`);
  }
  return <main className="stack detail-page">
    <div className="topbar page-header detail-topbar"><button className="icon-button small" onClick={onBack} aria-label="返回"><ChevronLeft size={22} /></button><h1 className="page-title compact-title">实验详情</h1><button className="icon-button small" onClick={onEdit} aria-label="编辑"><Edit3 size={19} /></button></div>
    <section className="card detail-hero">
      <div className="record-top"><div><strong>{viewModel.hero.catalystName}</strong><span className="status-chip" style={{ color: viewModel.hero.accentColor }}>{viewModel.hero.reactionShortName}</span></div><span className="record-status-stack"><span className={`status-chip ${viewModel.hero.needsReview ? "warn" : ""}`}>{viewModel.hero.statusLabel}</span>{viewModel.hero.revisionLabel ? <span className="status-chip subtle">{viewModel.hero.revisionLabel}</span> : null}</span></div>
      <div className="detail-times"><span>{viewModel.hero.createdLabel}</span><span>{viewModel.hero.updatedLabel}</span></div>
      {viewModel.scientificIssues.map(({ detail }) => <p className="warning" key={detail}>{detail}</p>)}
      {viewModel.unknownRanges.length ? <p className="muted-copy">{viewModel.unknownRanges.join("、")} 标曲范围无法判定</p> : null}
      {viewModel.invalidResults.length ? <p className="muted-copy">{viewModel.invalidResults.join("、")} 部分计算结果或单位无效</p> : null}
      {viewModel.sourceInfo.state !== "none" ? <button className="source-record-link" disabled={viewModel.sourceInfo.state !== "available"} onClick={() => viewModel.sourceInfo.state === "available" && onOpenSource(viewModel.sourceInfo.recordId)}><span>来源实验</span><strong>{viewModel.sourceInfo.label}</strong>{viewModel.sourceInfo.state === "available" ? <ChevronRight size={17} /> : null}</button> : null}
    </section>
    <section className="card"><h2 className="card-title">实验条件</h2>
      <div className="record-identity-helper">
        <div className="record-identity-helper-row"><span><em>实验编号</em><strong>{viewModel.identity.experimentId}</strong></span><button className="text-button identity-copy-button" disabled={!viewModel.identity.canCopy} onClick={() => copyIdentityValue(viewModel.identity.experimentId, "实验编号")} aria-label="复制实验编号"><Copy size={15} />复制</button></div>
        <div className="record-identity-helper-row"><span><em>推荐文件名</em><strong>{viewModel.identity.recommendedFilename}</strong></span><button className="text-button identity-copy-button" disabled={!viewModel.identity.canCopy} onClick={() => copyIdentityValue(viewModel.identity.recommendedFilename, "推荐文件名")} aria-label="复制推荐文件名"><Copy size={15} />复制</button></div>
      </div>
      <div className="detail-list">
        {viewModel.metaRows.map((row) => <Fragment key={row.label}><span>{row.label}</span><strong>{row.value}</strong></Fragment>)}
      </div>
      {pulseIssue ? <p role="alert" className="warning">{pulseIssue}，原数据已保留。</p> : isPulseConfig(record.pulseConfig) ? <><div className="detail-list"><span>电解方式</span><strong className="pulse-note-badge">脉冲电解</strong></div><PulseParameters config={record.pulseConfig} /></> : null}
      {displayedTestNote ? <div className="detail-list"><span>测试备注</span><strong className="test-note-detail-value">{displayedTestNote}</strong></div> : null}
    </section>
    <section className="card record-analyte-results"><h2 className="card-title">检测与结果</h2>
      {viewModel.analyteSections.map((section) => <DetectionResultSection section={section} key={section.key} />)}
      {!viewModel.hasResults ? <p className="empty-state">暂无有效计算结果。</p> : null}
    </section>
    <details className="card detail-disclosure"><summary><strong>实验平行</strong><span>{viewModel.parallel.grouped ? `${viewModel.parallelMembers.length} 条` : "未分组"} <ChevronRight size={16} /></span></summary>
      <p className="muted-copy">实验平行是多次独立电解；检测平行是同一次电解后的多次检测。</p>
      {viewModel.parallel.grouped ? <><div className="detail-list"><span>分组名称</span><strong>{viewModel.parallel.label}</strong><span>组内编号</span><strong>{viewModel.parallel.index}</strong></div>
        <div className="divider-list">{viewModel.parallelMembers.map((member) => <button type="button" className="revision-row" key={member.id} disabled={member.id === record.id} onClick={() => onOpenSource(member.id)}><span>{member.label}</span><ChevronRight size={16} /></button>)}</div>
        <button className="secondary-button compact" onClick={async () => { const response = await lab.clearRecordParallelGroup(viewModel.normalizedRecord.id); onToast(response.message); }}>清除实验平行标记</button></> : null}
    </details>
    <details className="card calculation-traceability detail-disclosure"><summary><strong>计算与追溯</strong><span className={`status-chip ${viewModel.traceability.state === "legacy" ? "subtle" : ""}`}>{viewModel.traceability.state === "complete" ? "快照完整" : "旧版记录"}</span></summary>
      <p className="traceability-notice">{viewModel.traceability.notice}</p>
      {viewModel.traceability.rows.length ? <div className="detail-list traceability-overview">{viewModel.traceability.rows.map((row) => <Fragment key={row.label}><span>{row.label}</span><strong>{row.value}</strong></Fragment>)}</div> : null}
      <details className="traceability-parameters"><summary>高级追溯</summary><div className="detail-list">{viewModel.advancedTraceRows.map((row) => <Fragment key={row.label}><span>{row.label}</span><strong>{row.value}</strong></Fragment>)}</div>{viewModel.parameterSnapshotSections.map((section) => <div key={section.title}><h3 className="subsection-title">{section.title}</h3><div className="detail-list">{section.rows.map((row) => <Fragment key={row.label}><span>{row.label}</span><strong>{row.value}</strong></Fragment>)}</div></div>)}</details>
    </details>
    <details className="card detail-disclosure"><summary><strong>修订历史</strong><span className="status-chip subtle">{recordRevisions.length} 个版本 <ChevronRight size={16} /></span></summary>{recordRevisions.length ? <div className="revision-list divider-list">{recordRevisions.map((revision) => <button className="revision-row" key={revision.id} onClick={() => setSelectedRevision(revision)}><span><strong>版本 {revision.revisionNumber ?? "旧"}</strong><em>{formatDateTime(revision.changedAt)} · {revision.actionType === "created" ? "创建" : revision.actionType === "restored" ? "恢复" : "编辑"}</em></span><span>{displayChangedFields(revision.changedFields).slice(0, 2).join("、") || "初始版本"} <ChevronRight size={15} /></span></button>)}</div> : <p className="empty-state">旧版本未记录修订历史。</p>}</details>
    <div className="detail-actions"><button onClick={onEdit}><Edit3 size={18} />修改</button><button onClick={onExport}><FileDown size={18} />导出</button>{viewModel.deleted ? <button onClick={onRestore}><ArchiveRestore size={18} />恢复</button> : <button className="danger" onClick={onDelete}><Trash2 size={18} />删除</button>}</div>
    {selectedRevision ? <RevisionDetailSheet revision={selectedRevision} onClose={() => setSelectedRevision(null)} onRestore={() => { setRestoreTarget(selectedRevision); setRestoreReason(""); setSelectedRevision(null); }} /> : null}
    {restoreTarget ? <BottomSheet title="恢复历史版本" onClose={() => setRestoreTarget(null)}><p className="muted-copy">这会将版本 {restoreTarget.revisionNumber ?? "历史"} 复制为新的当前版本，不会删除后续修订。</p><label className="form-row"><span className="form-label">恢复原因</span><span className="form-control"><textarea value={restoreReason} onChange={(event) => setRestoreReason(event.target.value)} placeholder="例如：恢复原始实验参数" rows={3} /></span></label><div className="confirm-actions"><button className="secondary-button" onClick={() => setRestoreTarget(null)}>取消</button><button className="primary-button" onClick={async () => { const response = await onRestoreRevision(restoreTarget.id, restoreReason); onToast(response.message); if (response.ok) setRestoreTarget(null); }}>恢复为当前版本</button></div></BottomSheet> : null}
  </main>;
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
      testNote: snapshot.testNote,
      pulseConfig: snapshot.pulseConfig,
      reactionTemplateId: snapshot.reactionTemplateName,
      potentialV: snapshot.potentialV,
      durationSeconds: snapshot.durationSeconds,
      chargeC: snapshot.chargeC,
      signalValues: snapshot.signalValues,
      nitriteSignalValues: snapshot.nitriteByproduct?.signalValues,
      additionalAnalytes: snapshot.additionalAnalytes,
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
