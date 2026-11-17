import { BookOpen, Info } from "lucide-react";
import { experimentReferenceModules, detectionConsistencyNote, type CalibrationDilutionPlan, type ExperimentReferenceContent, type ExperimentReferenceModule, type ExperimentReferenceSection } from "@/src/features/experiment-reference/experimentReferenceData";
import { SettingsRow, SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";

// Presentation labels only. Recipes, wavelengths and procedures remain in reference data.
const detectionGroups = [
  { title: "NH₃ / NH₄⁺", start: 0, labels: ["溶液 A", "溶液 B", "溶液 C", "检测步骤"] },
  { title: "NO₂⁻", start: 4, labels: ["显色剂配置", "检测步骤"] },
  { title: "NO₃⁻", start: 6, labels: ["检测试剂", "检测步骤"] },
] as const;

function DilutionMatrix({ plan, analyte }: { plan: CalibrationDilutionPlan; analyte: string }) {
  const parameters = [
    { key: "sourcePpm", label: "来源浓度" },
    { key: "takeMl", label: "取用体积" },
    { key: "waterMl", label: "加水体积" },
    { key: "totalMl", label: "得到体积" },
  ] as const;
  return <div className="experiment-reference-matrix-section">
    <h3>稀释参数表</h3>
    <div className="experiment-reference-matrix-scroll" role="region" aria-label={`${analyte}浓度点，左右滑动查看`} tabIndex={0}>
      <table className="experiment-reference-matrix-table" aria-label={`${analyte}标曲稀释表`}>
        <thead><tr><th scope="col">参数</th>{plan.points.map(row => <th scope="col" key={row.targetPpm}
          aria-label={row.targetPpm === 0 ? "0 ppm（空白）" : row.supplement ? `${row.targetPpm.toFixed(3)} ppm（补充参考点）` : undefined}>
          {row.targetPpm === 0 ? "0 ppm" : `${row.targetPpm.toFixed(3)} ppm`}
        </th>)}</tr></thead>
        <tbody>{parameters.map(parameter => <tr key={parameter.key}>
          <th scope="row">{parameter.label}</th>
          {plan.points.map(row => <td key={row.targetPpm}>{parameter.key === "sourcePpm"
            ? row.sourcePpm === 0 ? "—" : `${row.sourcePpm.toFixed(3)} ppm`
            : `${row[parameter.key].toFixed(2)} mL`}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <p className="experiment-reference-note">左右滑动查看各浓度点；0 列为空白，也需按对应检测流程加试剂。</p>
  </div>;
}

function DilutionPlan({ plan, analyte }: { plan: CalibrationDilutionPlan; analyte: string }) {
  return <div className="experiment-reference-dilution">
    <DilutionMatrix plan={plan} analyte={analyte} />
    <details className="experiment-reference-dilution-help">
      <summary aria-label={`${analyte}配制说明`}><Info size={16} aria-hidden="true" /><span>配制说明</span></summary>
      <div className="experiment-reference-help-content">
        <p className="experiment-reference-note">{plan.balance}</p>
        <p className="experiment-reference-note">每点取 {plan.sampleMl.toFixed(2)} mL 按对应检测步骤处理。{detectionConsistencyNote}</p>
        <p className="experiment-reference-note">加水量为体积计算方案；更高精度时优先使用适合的定容器具或校准移液器，体积加和不等于精确定容。</p>
      </div>
    </details>
  </div>;
}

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
    {section.dilution ? <DilutionPlan plan={section.dilution} analyte={section.title} /> : null}
    {section.note && !section.dilution ? <p className="experiment-reference-note">{section.note}</p> : null}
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
      </section>) : (content.id === "calibration-preparation" ? [content.sections[3], ...content.sections.slice(0, 3)] : content.sections).map((section) => <section className={`card experiment-reference-section${content.id === "common-electrolytes" ? " experiment-reference-electrolyte-card" : ""}`} key={section.title}>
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
