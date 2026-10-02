import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { resolveSourceRecord } from "@/src/features/experiments/records";
import { recommendedExperimentFilename } from "@/src/features/experiments/experimentIdentity";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import type { ExperimentRecord } from "@/src/types/domain";
import { formatCompact, formatDateTime, formatNumber } from "@/src/utils/format";

import { evaluateFeReliability } from "@/src/features/experiments/reliability";

export type DetailRow = { label: string; value: string };
export type RecordAnalyteSection = { key: "nh3" | "no2" | "oxime"; title: string; measurementRows: Array<{ index: number; label: string; value: string; detail: string; yieldValue: string }>; resultRows: DetailRow[]; reliability?: ReturnType<typeof evaluateFeReliability> };
export type ParameterSnapshotSection = { title: string; rows: DetailRow[] };

function meanSd(mean: number | null, sd: number | null, digits = 3, suffix = "") { if (mean === null) return "—"; const base = `${formatNumber(mean, digits)}${suffix}`; return sd === null || sd === 0 ? base : `${base} ± ${formatNumber(sd, digits)}${suffix}`; }

function storedYield(value: number | undefined, unit: string | undefined) {
  if (value === undefined || !Number.isFinite(value)) return "未记录";
  return `${formatNumber(value, 2)}${unit ? ` ${unit}` : ""}`;
}

export function buildParameterSnapshotSections(record: ExperimentRecord): ParameterSnapshotSection[] {
  const normalized = normalizeLegacyRecord(record), template = normalized.parameterSnapshot.template, curve = normalized.parameterSnapshot.standardCurve;
  const primary = template.product === "ammonia" ? "NH₃" : "环己酮肟";
  const sections: ParameterSnapshotSection[] = [{ title: primary, rows: [
    { label: `${primary} 采用电子数`, value: String(template.electronNumber) }, { label: `${primary} 标曲 k`, value: String(curve.slope) },
    { label: `${primary} 标曲 b`, value: String(curve.intercept) }, { label: "体积 / 面积", value: `${template.electrolyteVolumeMl} mL / ${template.electrodeAreaCm2} cm²` },
    { label: `${primary} 稀释倍数`, value: String(template.dilutionFactor) },
  ] }];
  const nitrite = normalized.nitriteByproduct, snapshot = normalized.parameterSnapshot.nitriteByproductSnapshot;
  if (nitrite?.enabled) sections.push({ title: "NO₂⁻", rows: [
    { label: "NO₂⁻ 采用电子数", value: String(nitrite.electronNumber) }, { label: "NO₂⁻ 标曲", value: snapshot?.standardCurveName ?? nitrite.standardCurveSnapshot?.standardCurveName ?? "—" },
    { label: "NO₂⁻ 稀释倍数", value: String(nitrite.dilutionFactor) },
  ] });
  const ammonia = normalized.additionalAnalytes?.find((item) => item.analyte === "ammonia" && item.enabled);
  const ammoniaSnapshot = normalized.parameterSnapshot.additionalAnalyteSnapshots?.find((item) => item.analyte === "ammonia" && item.enabled);
  if (ammonia) sections.push({ title: "NH₃", rows: [
    { label: "NH₃ 采用电子数", value: String(ammoniaSnapshot?.electronNumber ?? ammonia.electronNumber) },
    { label: "NH₃ 标曲", value: ammoniaSnapshot?.standardCurveName ?? ammonia.standardCurveSnapshot?.standardCurveName ?? "—" },
    { label: "NH₃ 稀释倍数", value: String(ammoniaSnapshot?.dilutionFactor ?? ammonia.dilutionFactor) },
  ] });
  return sections;
}

export function buildRecordDetailViewModel(record: ExperimentRecord, records: ExperimentRecord[] = []) {
  const normalized = normalizeLegacyRecord(record), template = normalized.parameterSnapshot.template, product = template.product === "ammonia" ? "NH₃" : "环己酮肟";
  const calculationSnapshot = record.calculationSnapshot;
  const oximeNmrPeak = template.product === "oxime"
    ? calculationSnapshot?.parameters.standardCurveSnapshot?.oximeNmrPeak
      ?? normalized.parameterSnapshot.standardCurveSnapshot?.oximeNmrPeak
    : undefined;
  const historicalSource = calculationSnapshot?.sourceSnapshot ?? record.sourceSnapshot;
  const analyteSections: RecordAnalyteSection[] = [{ key: template.product === "ammonia" ? "nh3" : "oxime", title: product,
    measurementRows: normalized.replicateResults.map((item) => ({ index: item.index, label: `${product} 平行样 ${item.index}`, value: formatCompact(item.signalValue, 6), detail: `${formatNumber(item.result.faradaicEfficiencyPercent, 2)}%`, yieldValue: storedYield(item.result.yieldRate, item.result.yieldUnit) })),
    resultRows: normalized.resultSummary && normalized.resultSnapshot ? [
      { label: `${product} FE`, value: meanSd(normalized.resultSummary.faradaicEfficiencyMean, normalized.resultSummary.faradaicEfficiencySD, 2, "%") },
      { label: `${product}产率`, value: `${meanSd(normalized.resultSummary.yieldRateMean, normalized.resultSummary.yieldRateSD, 2)} ${normalized.resultSnapshot.yieldUnit}` },
      { label: `${product}浓度`, value: `${meanSd(normalized.resultSummary.concentrationMean, normalized.resultSummary.concentrationSD, 4)} ${normalized.resultSnapshot.concentrationUnit}` },
      { label: normalized.resultSnapshot.amountLabel, value: `${meanSd(normalized.resultSummary.amountMean, normalized.resultSummary.amountSD, 4)} ${normalized.resultSnapshot.amountUnit}` },
      { label: "理论电荷", value: `${meanSd(normalized.resultSummary.theoreticalChargeMean, normalized.resultSummary.theoreticalChargeSD, 4)} C` },
    ] : [] }];
  const nitrite = normalized.nitriteByproduct;
  if (nitrite?.resultSummary) analyteSections.push({ key: "no2", title: "NO₂⁻", measurementRows: (nitrite.replicateResults ?? []).map((item) => ({ index: item.index, label: `NO₂⁻ 平行样 ${item.index}`, value: formatCompact(item.signalValue, 6), detail: `${formatNumber(item.faradaicEfficiencyPercent, 2)}%`, yieldValue: storedYield(item.yieldRate, item.yieldUnit) })), resultRows: [
    { label: "NO₂⁻ FE", value: meanSd(nitrite.resultSummary.faradaicEfficiencyMean, nitrite.resultSummary.faradaicEfficiencySD, 2, "%") },
    { label: "NO₂⁻产率", value: `${meanSd(nitrite.resultSummary.yieldRateMean, nitrite.resultSummary.yieldRateSD, 2)} ${nitrite.resultSummary.yieldUnit}` },
    { label: "NO₂⁻浓度", value: `${meanSd(nitrite.resultSummary.concentrationMean, nitrite.resultSummary.concentrationSD, 4)} ${nitrite.resultSummary.concentrationUnit}` },
    { label: "NO₂⁻总量", value: `${formatCompact(nitrite.resultSummary.amountMicromolMean, 4)} μmol` }, { label: "NO₂⁻理论电荷", value: `${formatCompact(nitrite.resultSummary.theoreticalChargeCMean, 4)} C` },
    ...(nitrite.resultSummary.detectedProductsTotalFE === null ? [] : [{ label: "已检测产物 FE 合计", value: `${formatNumber(nitrite.resultSummary.detectedProductsTotalFE, 2)}%` }]),
  ] });
  const ammonia = normalized.additionalAnalytes?.find((item) => item.analyte === "ammonia" && item.resultSummary);
  if (ammonia?.resultSummary && ammonia.result) analyteSections.push({ key: "nh3", title: "NH₃", measurementRows: (ammonia.replicateResults ?? []).map((item) => ({ index: item.index, label: `NH₃ 平行样 ${item.index}`, value: formatCompact(item.signalValue, 6), detail: `${formatNumber(item.result.faradaicEfficiencyPercent, 2)}%`, yieldValue: storedYield(item.result.yieldRate, item.result.yieldUnit) })), resultRows: [
    { label: "NH₃ FE", value: meanSd(ammonia.resultSummary.faradaicEfficiencyMean, ammonia.resultSummary.faradaicEfficiencySD, 2, "%") },
    { label: "NH₃产率", value: `${meanSd(ammonia.resultSummary.yieldRateMean, ammonia.resultSummary.yieldRateSD, 2)} ${ammonia.result.yieldUnit}` },
    { label: "NH₃浓度", value: `${meanSd(ammonia.resultSummary.concentrationMean, ammonia.resultSummary.concentrationSD, 4)} ${ammonia.result.concentrationUnit}` },
    { label: ammonia.result.amountLabel, value: `${meanSd(ammonia.resultSummary.amountMean, ammonia.resultSummary.amountSD, 4)} ${ammonia.result.amountUnit}` },
    { label: "NH₃理论电荷", value: `${meanSd(ammonia.resultSummary.theoreticalChargeMean, ammonia.resultSummary.theoreticalChargeSD, 4)} C` },
  ] });
  for (const section of analyteSections) {
    const primary = section.key === (template.product === "ammonia" ? "nh3" : "oxime");
    const values = primary ? (record.replicateResults ?? []).map((item) => item.result.faradaicEfficiencyPercent) :
      section.key === "no2" ? (nitrite?.replicateResults ?? []).map((item) => item.faradaicEfficiencyPercent) :
      (ammonia?.replicateResults ?? []).map((item) => item.result.faradaicEfficiencyPercent);
    const flags = primary ? normalized.anomalyFlags : section.key === "no2" ? nitrite?.anomalies ?? [] : ammonia?.anomalies ?? [];
    section.reliability = evaluateFeReliability(values, undefined, flags);
  }
  const source = resolveSourceRecord(normalized, records);
  const recommendedFilename = recommendedExperimentFilename(normalized);
  return { normalizedRecord: normalized, hero: { catalystName: normalized.catalystName, reactionShortName: template.shortName, reactionName: template.name, accentColor: template.accentColor, statusLabel: normalized.status === "needsReview" ? "需检查" : "正常", needsReview: normalized.status === "needsReview", revisionLabel: normalized.revisionCount ? `已修改 ${normalized.revisionCount}` : null, createdLabel: `创建时间：${formatDateTime(normalized.createdAt)}`, updatedLabel: `修改时间：${formatDateTime(normalized.updatedAt)}` },
    identity: { experimentId: normalized.experimentId ?? "—", recommendedFilename: recommendedFilename ?? "—", canCopy: Boolean(normalized.experimentId && recommendedFilename) },
    sourceInfo: source.state === "available" ? { state: "available" as const, recordId: source.record.id, label: `当前来源：${source.record.catalystName} · ${formatDateTime(source.record.createdAt)}` } : source.state === "missing" ? { state: "missing" as const, label: historicalSource ? "当前来源实验不可用 · 历史快照已保留" : "来源记录不可用" } : { state: "none" as const },
    metaRows: [
      { label: "测试电位", value: `${formatCompact(normalized.potentialV, 2)} V` },
      { label: "参考电极", value: normalized.parameterSnapshot.voltageReference ?? template.voltageReference },
      { label: "测试模式", value: normalized.testMode === "constant_charge" ? "恒库伦" : normalized.testMode === "constant_time" ? "恒时间" : "未记录" },
      { label: "测试时间", value: `${normalized.durationSeconds} s` },
      { label: normalized.testMode === "constant_charge" ? "恒库伦电荷 Q（记录值）" : "总电荷量 Q", value: `${formatCompact(normalized.chargeC, 4)} C` },
      ...(template.product === "oxime" || recordElectrolyte(normalized) ? [{ label: "电解液", value: recordElectrolyte(normalized) ?? "—" }] : []),
      { label: "电解液体积", value: `${normalized.parameterSnapshot.electrolyteVolumeMl ?? template.electrolyteVolumeMl} mL` },
      { label: "电极面积", value: `${normalized.parameterSnapshot.electrodeAreaCm2 ?? template.electrodeAreaCm2} cm²` },
    ],
    analyteSections, hasResults: Boolean(normalized.resultSnapshot || nitrite?.resultSummary || ammonia?.resultSummary), parameterSnapshotSections: buildParameterSnapshotSections(normalized),
    parallelMembers: normalized.parallelGroupId ? records.filter((item) => !item.deletedAt && item.parallelGroupId === normalized.parallelGroupId).map((item) => ({ id: item.id, label: `${item.catalystName} · ${formatDateTime(item.createdAt)}` })) : [],
    advancedTraceRows: [
      { label: "快照结构", value: calculationSnapshot ? `v${calculationSnapshot.schemaVersion}` : "—" },
      { label: "历史来源", value: historicalSource?.title || "—" },
      { label: "创建来源（provenance）", value: record.creationProvenance ? JSON.stringify(record.creationProvenance) : "—" },
      { label: "计算来源（provenance）", value: record.calculationProvenance ? JSON.stringify(record.calculationProvenance) : "—" },
    ],
    traceability: calculationSnapshot ? {
      state: "complete" as const,
      notice: "此计算快照与实验记录同时创建；当前设置变化不会改写历史结果。",
      rows: [
        { label: "反应", value: calculationSnapshot.reaction.name || "—" },
        ...(template.product === "oxime" ? [{ label: "定量积分区域", value: oximeNmrPeak ? `${oximeNmrPeak} ppm` : "—" }] : []),
        { label: "实际使用标曲", value: calculationSnapshot.parameters.standardCurveSnapshot?.standardCurveName ?? normalized.parameterSnapshot.standardCurve.name ?? "—" },
        { label: "采用电子数", value: typeof calculationSnapshot.parameters.electronNumber === "number" ? String(calculationSnapshot.parameters.electronNumber) : "—" },
        { label: "公式版本", value: calculationSnapshot.formula.version || "—" },

      ],
    } : {
      state: "legacy" as const,
      notice: "旧版记录：创建时未保存完整计算快照，现有历史参数不会使用当前设置反向填充。",
      rows: [
        { label: "反应", value: template.name },
        ...(template.product === "oxime" ? [{ label: "定量积分区域", value: oximeNmrPeak ? `${oximeNmrPeak} ppm` : "—" }] : []),
        { label: "实际使用标曲", value: normalized.parameterSnapshot.standardCurveSnapshot?.standardCurveName ?? normalized.parameterSnapshot.standardCurve.name ?? "—" },
        { label: "采用电子数", value: String(template.electronNumber) },
        { label: "公式版本", value: normalized.parameterSnapshot.formulaVersion ?? "—" },
      ],
    },
    parallel: normalized.parallelGroupId ? { grouped: true as const, label: normalized.parallelGroupLabel ?? normalized.parallelGroupId, index: String(normalized.parallelIndex ?? "—") } : { grouped: false as const }, deleted: Boolean(normalized.deletedAt) };
}
