import { DatabaseBackup, Download, FileDown, Trash2 } from "lucide-react";
import type { BackupPayload } from "@/src/features/backup/backup";
import { SettingsRow, SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";

/** Presentation only: file lifecycle, validation, delivery and restore remain in Settings. */
export function BackupRestoreSection({ recordCount, activeRecordCount, deletedRecordCount, templateCount, curveCount, databaseVersion, onBack, onExport, onImport, onExportRecords, onRecycleBin }: {
  recordCount: number; activeRecordCount: number; deletedRecordCount: number;
  templateCount: number; curveCount: number; databaseVersion: number;
  onBack: () => void; onExport: () => void; onImport: () => void;
  onExportRecords: () => void; onRecycleBin: () => void;
}) {
  return <><SettingsSubpageHeader title="数据管理" onBack={onBack} /><section className="settings-list-surface">
    <button onClick={onExport}><SettingsRow icon={<DatabaseBackup size={20} />} title="创建完整备份" detail="包含记录、模板、标曲、修订与回收站" /></button>
    <button onClick={onImport}><SettingsRow icon={<Download size={20} />} title="从备份文件恢复" detail="校验并确认后替换当前本地数据" /></button>
    <button onClick={onExportRecords}><SettingsRow icon={<FileDown size={20} />} title="导出实验记录" detail={`前往记录页导出当前结果或全部 ${activeRecordCount} 条记录`} action={<span className="status-chip subtle">记录页</span>} /></button>
    <button onClick={onRecycleBin}><SettingsRow icon={<Trash2 size={20} />} title="回收站" detail={`${deletedRecordCount} 条已删除记录 · 复用实验记录页回收站`} action={<span className="status-chip subtle">记录页</span>} /></button>
  </section><section className="card settings-detail-section"><h2 className="card-title">存储信息</h2><div className="detail-list"><span>实验记录</span><strong>{recordCount} 条</strong><span>反应模板</span><strong>{templateCount} 个</strong><span>标准曲线</span><strong>{curveCount} 条</strong><span>数据库版本</span><strong>Dexie v{databaseVersion}</strong><span>存储位置</span><strong>本机离线数据库</strong></div></section></>;
}

/** Body only: the parent retains BottomSheet registration and preview/confirm state. */
export function BackupPreviewContent({ preview, onCancel, onConfirm }: {
  preview: BackupPayload; onCancel: () => void; onConfirm: () => void;
}) {
  return <>
    <div className="saved-record-summary">
      <strong>{preview.createdAt.slice(0, 19).replace("T", " ")} · {preview.appVersion}</strong>
      <span>数据库 v{preview.databaseVersion} · buildId {preview.buildId}</span>
      <span>实验记录 {preview.data.experiments.length} 条 · 标准曲线 {preview.data.standardCurves.length} 条 · 修订记录 {preview.data.experimentRevisions.length} 条</span>
    </div>
    <div className="confirm-actions">
      <button className="secondary-button" onClick={onCancel}>取消</button>
      <button className="primary-button" onClick={onConfirm}>恢复此备份</button>
    </div>
    <p className="muted-copy">恢复采用 Replace 策略，不合并、不去重。确认后会在单一事务中替换当前本地用户数据。</p>
  </>;
}
