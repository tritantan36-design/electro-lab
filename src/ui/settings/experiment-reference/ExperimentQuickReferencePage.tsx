import { BookOpen } from "lucide-react";
import { experimentReferenceModules, type ExperimentReferenceContent, type ExperimentReferenceModule, type ExperimentReferenceSection } from "@/src/features/experiment-reference/experimentReferenceData";
import { SettingsRow, SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";

// Presentation labels only. Recipes, wavelengths and procedures remain in reference data.
const detectionGroups = [
  { title: "NH₃ / NH₄⁺", start: 0, labels: ["溶液 A", "溶液 B", "溶液 C", "检测步骤"] },
  { title: "NO₂⁻", start: 4, labels: ["显色剂配置", "检测步骤"] },
  { title: "NO₃⁻", start: 6, labels: ["检测试剂", "检测步骤"] },
] as const;

function ReferenceSectionBody({ section }: { section: ExperimentReferenceSection }) {
  return <>
    {section.groups ? <div>{section.groups.map(group => <section className="experiment-reference-detection-part" key={group.title}>
      <h3>{group.title}</h3>
      <ReferenceSectionBody section={group} />
    </section>)}</div> : null}
    {section.steps ? <ol className="experiment-reference-steps">{section.steps.map((step) => <li key={step}>{step}</li>)}</ol> : null}
    {section.rows ? <dl className="experiment-reference-values">{section.rows.map((row) => <div key={row.label}>
      <dt><strong>{row.label}</strong>{row.detail ? <span>{row.detail}</span> : null}</dt>
      <dd>{row.value}{row.unit ? <> <span>{row.unit}</span></> : null}</dd>
    </div>)}</dl> : null}
    {section.note ? <p className="experiment-reference-note">{section.note}</p> : null}
  </>;
}

/** Stateless read-only views. Navigation belongs to the existing Settings reducer. */
export function ExperimentQuickReferencePage({ moduleId, onOpenModule, onBack }: {
  moduleId: ExperimentReferenceModule | null;
  onOpenModule: (id: ExperimentReferenceModule) => void;
  onBack: () => void;
}) {
  const content: ExperimentReferenceContent | undefined = experimentReferenceModules.find((item) => item.id === moduleId);
  return <>
    <SettingsSubpageHeader title={content?.title ?? "实验速查"} onBack={onBack} />
    {content ? <div className={`stack experiment-reference-detail${content.id === "nmr-protocol" ? " experiment-reference-nmr-protocol" : ""}`}>
      {content.intro ? <p className="experiment-reference-note">{content.intro}</p> : null}
      {content.id === "detection-reagents" ? detectionGroups.map((group) => <section className="card experiment-reference-section experiment-reference-detection-card" data-detection={group.start === 0 ? "ammonia" : undefined} key={group.title}>
        <h2>{group.title}</h2>
        <p className="experiment-reference-note">{content.sections[group.start].subtitle}</p>
        <div className="experiment-reference-detection-parts">
          {group.labels.map((label, index) => <section className="experiment-reference-detection-part" key={label}>
            <h3>{label}</h3>
            <ReferenceSectionBody section={content.sections[group.start + index]} />
          </section>)}
        </div>
      </section>) : content.sections.map((section) => <section className={`card experiment-reference-section${content.id === "common-electrolytes" ? " experiment-reference-electrolyte-card" : ""}`} key={section.title}>
        <h2>{section.title}</h2>
        {section.subtitle ? <p className="experiment-reference-note">{section.subtitle}</p> : null}
        <ReferenceSectionBody section={section} />
      </section>)}
      {content.footer?.map(note => <p className="experiment-reference-note" key={note}>{note}</p>)}
    </div> : <section className="settings-list-surface" aria-label="实验速查分类">
      {experimentReferenceModules.map((item) => <button key={item.id} onClick={() => onOpenModule(item.id)}>
        <SettingsRow icon={<BookOpen size={20} />} title={item.title} detail={item.description} />
      </button>)}
    </section>}
  </>;
}
