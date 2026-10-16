import { BookOpen } from "lucide-react";
import { experimentReferenceModules, type ExperimentReferenceContent, type ExperimentReferenceModule } from "@/src/features/experiment-reference/experimentReferenceData";
import { SettingsRow, SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";

/** Stateless read-only views. Navigation belongs to the existing Settings reducer. */
export function ExperimentQuickReferencePage({ moduleId, onOpenModule, onBack }: {
  moduleId: ExperimentReferenceModule | null;
  onOpenModule: (id: ExperimentReferenceModule) => void;
  onBack: () => void;
}) {
  const content: ExperimentReferenceContent | undefined = experimentReferenceModules.find((item) => item.id === moduleId);
  return <>
    <SettingsSubpageHeader title={content?.title ?? "实验速查"} onBack={onBack} />
    {content ? <div className="stack experiment-reference-detail">
      {content.intro ? <p className="experiment-reference-note">{content.intro}</p> : null}
      {content.sections.map((section) => <section className="card experiment-reference-section" key={section.title}>
        <h2>{section.title}</h2>
        {section.subtitle ? <p className="experiment-reference-note">{section.subtitle}</p> : null}
        {section.steps ? <ol className="experiment-reference-steps">{section.steps.map((step) => <li key={step}>{step}</li>)}</ol> : null}
        {section.rows ? <dl className="experiment-reference-values">{section.rows.map((row) => <div key={row.label}>
          <dt><strong>{row.label}</strong>{row.detail ? <span>{row.detail}</span> : null}</dt>
          <dd>{row.value}{row.unit ? <> <span>{row.unit}</span></> : null}</dd>
        </div>)}</dl> : null}
        {section.note ? <p className="experiment-reference-note">{section.note}</p> : null}
      </section>)}
    </div> : <section className="settings-list-surface" aria-label="实验速查分类">
      {experimentReferenceModules.map((item) => <button key={item.id} onClick={() => onOpenModule(item.id)}>
        <SettingsRow icon={<BookOpen size={20} />} title={item.title} detail={item.description} />
      </button>)}
    </section>}
  </>;
}
