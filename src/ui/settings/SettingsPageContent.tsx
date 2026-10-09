"use client";

import {
  DatabaseBackup,
  Download,
  FileDown,
  FlaskConical,
  HardDrive,
  Info,
  LineChart as LineChartIcon,
  RotateCcw,
  Smartphone,
  Sun,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import type { CalculateManagementContext } from "@/src/navigation/calculateManagement";
import { getRuntimePlatform, isNativeRuntime } from "@/src/platform/runtime";
import { AMMONIA_CALCULATION_VERSION, OXIME_CALCULATION_VERSION, EXPERIMENT_RECORD_SCHEMA_VERSION } from "@/src/versioning/provenance";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import {
  SettingsRow,
  SettingsSubpageHeader,
} from "@/src/ui/settings/shared/SettingsPrimitives";
import { ConfirmSheet, NumericRow } from "@/src/ui/shared/InteractionPrimitives";
import { deliverBackup } from "@/src/features/backup/orchestration";
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import { BUILD_DIRTY, BUILD_ID, BUILD_TIME, COMMIT_SHA } from "@/src/config/buildInfo";
import { DATABASE_VERSION, summarizeBackup, validateBackup } from "@/src/features/backup/backup";
import { BackupRestoreError } from "@/src/features/backup/restore";
import { StandardCurveManagerPage } from "@/src/ui/settings/calibration/StandardCurveManagerPage";
import { CalibrationCreationFlow } from "@/src/ui/settings/calibration/CalibrationCreationFlow";
import { ManualStandardCurveEditorPage } from "@/src/ui/settings/calibration/ManualStandardCurveEditorPage";
import { FittedStandardCurveEditorPage } from "@/src/ui/settings/calibration/FittedStandardCurveEditorPage";
import type { CurveEditorMode, CurveEditorSourceMode } from "@/src/ui/settings/calibration/CalibrationUiTypes";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { useSettingsPageState } from "@/src/hooks/useSettingsPageState";
import { ElectrolyteTemplatesPage } from "@/src/ui/settings/ElectrolyteTemplatesPage";
import { SettingsHomeSections } from "@/src/ui/settings/SettingsHomeSections";
import type {
  OximeNmrPeak,
  ReactionTemplate,
  StandardCurve,
  StandardCurveType,
  ThemeMode,
} from "@/src/types/domain";
import { saveOrShareFile } from "@/src/platform/fileExport";

import { readFeRangeThreshold, saveFeRangeThreshold } from "@/src/features/experiments/reliability";

type LabApi = ReturnType<typeof useElectroLab>;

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
  if (props.sourceMode === "manual") return <ManualStandardCurveEditorPage {...props} getTypeHelp={curveTypeHelp} />;
  return <FittedStandardCurveEditorPage {...props} getTypeHelp={curveTypeHelp} />;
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
    return <StandardCurveManagerPage EditorPage={StandardCurveEditorPage} CreationFlow={CalibrationCreationFlow} lab={lab} onBack={managementContext ? backHome : closeCurveManager} onToast={onToast} initialType={managementContext?.kind === "curves" ? managementContext.analyte : undefined} initialPeak={managementContext?.kind === "curves" ? managementContext.peak : undefined} />;
  }

  if (editingTemplate) {
    return <TemplateDetailPage lab={lab} template={editingTemplate} onClose={closeTemplateEditor} onToast={onToast} />;
  }

  return (
    <main className="stack">
      {section === "home" ? (
        <>
          <div className="topbar page-header app-topbar"><h1 className="page-title">设置</h1></div>
          <SettingsHomeSections onOpenSection={openSection} onOpenCurveManager={openCurveManager} />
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
