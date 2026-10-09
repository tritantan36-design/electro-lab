"use client";

import { useState } from "react";
import type { useElectroLab } from "@/src/hooks/useElectroLab";
import type { ReactionTemplate } from "@/src/types/domain";
import { SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";
import { NumericRow } from "@/src/ui/shared/InteractionPrimitives";
import { substrateLabel, productLabel } from "./ReactionTemplatePresentation";

export function TemplateDetailPage({
  lab,
  template,
  onClose,
  onToast,
  readFeRangeThreshold,
  saveFeRangeThreshold,
}: {
  lab: Pick<ReturnType<typeof useElectroLab>, "updateTemplateSettings">;
  template: ReactionTemplate;
  onClose: () => void;
  onToast: (message: string) => void;
  readFeRangeThreshold: () => number;
  saveFeRangeThreshold: (value: number) => boolean;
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
