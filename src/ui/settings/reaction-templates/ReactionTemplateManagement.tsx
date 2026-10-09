"use client";

import { FlaskConical, RotateCcw } from "lucide-react";
import type { ReactionTemplate } from "@/src/types/domain";
import { SettingsRow, SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";
import { productLabel } from "./ReactionTemplatePresentation";

export function ReactionTemplateManagement({
  templates,
  highlightedTemplateId,
  onOpenTemplate,
  onBack,
}: {
  templates: ReactionTemplate[];
  highlightedTemplateId?: string;
  onOpenTemplate: (template: ReactionTemplate) => void;
  onBack: () => void;
}) {
  return (
    <><SettingsSubpageHeader title="反应模板" onBack={onBack} /><section className="settings-list-surface settings-template-list">{templates.map((template) => <button key={template.id} aria-current={highlightedTemplateId === template.id ? "true" : undefined} onClick={() => onOpenTemplate(template)}><SettingsRow icon={<FlaskConical size={20} />} title={template.shortName} detail={`主产物 ${productLabel(template)}${template.id === "no3-to-nh3" ? " · 可选 NO₂⁻检测" : template.product === "oxime" ? " · 可选 NH₃ 检测" : ""}`} /></button>)}</section></>
  );
}

export function ReactionTemplateDefaultsList({ templates, onRestoreDefaults }: {
  templates: ReactionTemplate[];
  onRestoreDefaults: (template: ReactionTemplate) => void;
}) {
  return <section className="settings-list-group"><h2>默认参数</h2><div className="settings-list-surface">
    {templates.map((template) => <button key={template.id} onClick={() => onRestoreDefaults(template)}><SettingsRow icon={<RotateCcw size={20} />} title={template.shortName} /></button>)}
  </div></section>;
}
