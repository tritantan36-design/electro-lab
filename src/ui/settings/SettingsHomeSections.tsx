import { BookOpen, DatabaseBackup, FlaskConical, Info, LineChart, SlidersHorizontal } from "lucide-react";
import { SettingsRow } from "@/src/ui/settings/shared/SettingsPrimitives";

export type SettingsHomeSection = "templates" | "electrolytes" | "data" | "advanced" | "diagnostics" | "about" | "experiment-reference";

/** Presentation only: navigation state, Back layers and mutations stay with the caller. */
export function SettingsHomeSections({ onOpenSection, onOpenCurveManager }: {
  onOpenSection: (section: SettingsHomeSection) => void;
  onOpenCurveManager: () => void;
}) {
  return (
    <div className="settings-home-groups">
      <section className="settings-list-group"><h2>实验与计算</h2><div className="settings-list-surface">
        <button onClick={() => onOpenSection("templates")}><SettingsRow icon={<FlaskConical size={20} />} title="反应模板" detail="配置各反应的默认高级参数" /></button>
        <button onClick={onOpenCurveManager}><SettingsRow icon={<LineChart size={20} />} title="标准曲线" detail="管理 NH₃、NO₂⁻、Oxime 定量曲线" /></button>
        <button onClick={() => onOpenSection("electrolytes")}><SettingsRow icon={<FlaskConical size={20} />} title="电解液母版" detail="按反应独立管理常用条件" /></button>
        <button onClick={() => onOpenSection("experiment-reference")}><SettingsRow icon={<BookOpen size={20} />} title="实验速查" detail="标曲、显色剂与 NMR 实验信息" /></button>
      </div></section>
      <section className="settings-list-group"><h2>数据</h2><div className="settings-list-surface"><button onClick={() => onOpenSection("data")}><SettingsRow icon={<DatabaseBackup size={20} />} title="数据管理" detail="备份、恢复、导出与回收站" /></button></div></section>
      <section className="settings-list-group"><h2>高级</h2><div className="settings-list-surface"><button onClick={() => onOpenSection("advanced")}><SettingsRow icon={<SlidersHorizontal size={20} />} title="高级设置" detail="显示、默认参数与界面恢复" /></button><button onClick={() => onOpenSection("diagnostics")}><SettingsRow icon={<Info size={20} />} title="诊断信息" detail="构建、平台与数据版本" /></button></div></section>
      <section className="settings-list-group"><h2>关于</h2><div className="settings-list-surface"><button onClick={() => onOpenSection("about")}><SettingsRow icon={<Info size={20} />} title="应用信息" detail="版本、存储与应用说明" /></button></div></section>
    </div>
  );
}
