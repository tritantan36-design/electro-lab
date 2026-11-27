import { isSupportedCalibrationUnit } from "@/src/calculations/calibrationUnits";
import type { ExperimentRecord, ParameterSnapshot, StandardCurve, StandardCurveSnapshot } from "@/src/types/domain";
import { createRecordNormalizer } from "@/src/utils/recordDerivation";

type Metric = "fe" | "yield" | "j" | "jp";
export type ScientificIssue = { code: "range" | "single-fe" | "total-fe" | "parallel"; detail: string };
export const DEFAULT_PARALLEL_FE_DEVIATION = 10;
const nonnegative = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

function savedCurve(curve: StandardCurveSnapshot | undefined, type: StandardCurveSnapshot["standardCurveType"]) {
  if (curve?.standardCurveType !== type || !curve.standardCurveId) return undefined;
  return {
    unit: curve.standardCurveConcentrationUnit,
    min: curve.standardCurveValidMin,
    max: curve.standardCurveValidMax,
    slope: curve.standardCurveSlope,
    intercept: curve.standardCurveIntercept,
  };
}

type Curve = ReturnType<typeof savedCurve>;
function curveFields(curve: StandardCurve | null, type: StandardCurveSnapshot["standardCurveType"]): Curve {
  if (!curve?.id || (curve.type && curve.type !== type)) return undefined;
  return { unit: curve.concentrationUnit, min: curve.validMin ?? null, max: curve.validMax ?? null, slope: curve.slope, intercept: curve.intercept };
}
type Channel = {
  key: "ammonia" | "nitrite" | "oxime";
  curve: Curve;
  signals: readonly number[];
  concentrations: readonly number[];
  calibrationConcentrations?: readonly number[];
  pointFe: readonly number[];
  fe?: number;
  yield?: number;
  unit?: string;
  concentrationUnit?: string;
  error?: string;
};
const labels = { ammonia: "NH₃", nitrite: "NO₂⁻", oxime: "环己酮肟" };

// Compare at calculation precision, absorbing only roundoff from the operations producing the boundary.
export function exceedsComputedBoundary(value: number, limit: number, scale = Math.max(Math.abs(value), Math.abs(limit))) {
  return value > limit && value - limit > Number.EPSILON * scale;
}

type ScientificSource = Pick<ExperimentRecord, "chargeC" | "durationSeconds" | "signalValue" | "signalValues" | "replicateResults">;
type ScientificResults = Pick<ExperimentRecord, "resultSummary" | "resultSnapshot" | "replicateResults" | "nitriteByproduct" | "additionalAnalytes">;
type ScientificParameters = Omit<ParameterSnapshot, "standardCurve"> & { standardCurve: StandardCurve | null };

export function assessScientificResults(
  record: ScientificSource,
  saved: ScientificResults,
  parameters: ScientificParameters,
  provenance?: { peak?: StandardCurveSnapshot["oximeNmrPeak"]; chargeC?: number | null },
) {
  const summary = saved.resultSummary;
  const primaryCurve = parameters.standardCurve;
  const curveSnapshot = parameters.standardCurveSnapshot;
  const primaryPoints = saved.replicateResults ?? [];
  const peak = provenance?.peak;
  const savedPeak = curveSnapshot ? curveSnapshot.oximeNmrPeak : primaryCurve?.oximeNmrPeak;
  const channels: Channel[] = [{
    key: parameters.template.product,
    curve: peak && peak !== savedPeak ? undefined : curveSnapshot
      ? savedCurve(curveSnapshot, parameters.template.product)
      : curveFields(primaryCurve, parameters.template.product),
    signals: record.replicateResults?.length ? record.replicateResults.map(point => point.signalValue)
      : record.signalValues?.length ? record.signalValues : record.signalValue === undefined ? [] : [record.signalValue],
    concentrations: [summary?.concentrationMean ?? saved.resultSnapshot?.concentration, ...primaryPoints.map(point => point.result.concentration)]
      .filter((value): value is number => value !== undefined),
    pointFe: primaryPoints.map(point => point.result.faradaicEfficiencyPercent),
    fe: summary?.faradaicEfficiencyMean ?? saved.resultSnapshot?.faradaicEfficiencyPercent,
    yield: summary?.yieldRateMean ?? saved.resultSnapshot?.yieldRate,
    unit: summary?.yieldUnit ?? saved.resultSnapshot?.yieldUnit,
    concentrationUnit: summary?.concentrationUnit ?? saved.resultSnapshot?.concentrationUnit,
  }];
  const nitrite = saved.nitriteByproduct;
  if (nitrite?.enabled && parameters.template.id === "no3-to-nh3") channels.push({
    key: "nitrite", curve: savedCurve(nitrite.standardCurveSnapshot ?? parameters.nitriteCurveSnapshot, "nitrite"),
    signals: nitrite.replicateResults?.length ? nitrite.replicateResults.map(point => point.signalValue) : nitrite.signalValues,
    concentrations: [nitrite.resultSummary?.concentrationMean, ...(nitrite.replicateResults ?? []).map(point => point.concentration)].filter((value): value is number => value !== undefined),
    calibrationConcentrations: nitrite.replicateResults?.map(point => point.curveConcentration),
    pointFe: (nitrite.replicateResults ?? []).map(point => point.faradaicEfficiencyPercent),
    fe: nitrite.resultSummary?.faradaicEfficiencyMean,
    concentrationUnit: nitrite.resultSummary?.concentrationUnit,
    error: nitrite.errorMessage,
  });
  const ammonia = saved.additionalAnalytes?.find(item => item.analyte === "ammonia" && item.enabled);
  if (ammonia && parameters.template.product === "oxime") channels.push({
    key: "ammonia", curve: savedCurve(ammonia.standardCurveSnapshot ?? parameters.additionalAnalyteSnapshots?.find(item => item.analyte === "ammonia" && item.enabled)?.standardCurveSnapshot, "ammonia"),
    signals: ammonia.replicateResults?.length ? ammonia.replicateResults.map(point => point.signalValue) : ammonia.signalValues,
    concentrations: [ammonia.resultSummary?.concentrationMean ?? ammonia.result?.concentration, ...(ammonia.replicateResults ?? []).map(point => point.result.concentration)].filter((value): value is number => value !== undefined),
    pointFe: (ammonia.replicateResults ?? []).map(point => point.result.faradaicEfficiencyPercent),
    fe: ammonia.resultSummary?.faradaicEfficiencyMean ?? ammonia.result?.faradaicEfficiencyPercent,
    concentrationUnit: ammonia.resultSummary?.concentrationUnit ?? ammonia.result?.concentrationUnit,
    error: ammonia.errorMessage,
  });
  const issues: ScientificIssue[] = [];
  const unknownRanges: string[] = [];
  const invalidResults: string[] = [];
  const assessed = channels.map(channel => {
    const label = labels[channel.key];
    const curve = channel.curve;
    const hasResult = channel.fe !== undefined || channel.yield !== undefined || channel.pointFe.length > 0;
    const usableSignals = channel.signals.length > 0 && channel.signals.every(Number.isFinite);
    const storedValues = channel.calibrationConcentrations?.length && channel.calibrationConcentrations.every(Number.isFinite)
      ? channel.calibrationConcentrations : null;
    const hasRange = hasResult && curve && isSupportedCalibrationUnit(channel.key, curve.unit) && Number.isFinite(curve.slope) && curve.slope !== 0 &&
      Number.isFinite(curve.intercept) && (curve.min !== null || curve.max !== null) &&
      (curve.min === null || Number.isFinite(curve.min)) && (curve.max === null || Number.isFinite(curve.max)) &&
      (curve.min === null || curve.max === null || curve.min <= curve.max) &&
      (storedValues || usableSignals);
    let outOfRange = false;
    if (hasRange) {
      const values = storedValues ?? channel.signals.map(signal => (signal - curve.intercept) / curve.slope);
      const outside = values.flatMap((value, index) => {
        const signal = channel.signals[index];
        // A signal exactly at the forward-computed endpoint can invert to its adjacent float.
        return (curve.min !== null && value < curve.min && signal !== curve.slope * curve.min + curve.intercept) ||
          (curve.max !== null && value > curve.max && signal !== curve.slope * curve.max + curve.intercept) ? [`第 ${index + 1} 点 ${value}`] : [];
      });
      outOfRange = outside.length > 0;
      if (outOfRange) issues.push({ code: "range", detail: `${label} 标曲越界：${outside.join("、")} ${curve.unit}，范围 ${curve.min ?? "不限"}–${curve.max ?? "不限"} ${curve.unit}` });
    } else if (hasResult) unknownRanges.push(label);
    const knownUnit = channel.concentrationUnit && (isSupportedCalibrationUnit(channel.key, channel.concentrationUnit) ||
      (channel.key === "ammonia" && channel.concentrationUnit === "mmol-N/L"));
    const quantified = Boolean(knownUnit) && channel.concentrations.length > 0 && channel.concentrations.every(nonnegative);
    const maxFe = [channel.fe, ...channel.pointFe].reduce<number>((max, value) => nonnegative(value) ? Math.max(max, value) : max, -Infinity);
    const feAbove = maxFe > 100;
    const validFe = nonnegative(channel.fe) && channel.pointFe.every(nonnegative);
    if (channel.error || hasResult && (!quantified || (channel.fe !== undefined && !validFe) || (channel.yield !== undefined && !nonnegative(channel.yield)))) invalidResults.push(label);
    if (quantified && feAbove) issues.push({ code: "single-fe", detail: `${label} FE ${maxFe}% > 100%` });
    return { validBasis: quantified && !outOfRange && validFe, quantified: quantified && !outOfRange, feAbove, channel };
  });
  const charge = record.chargeC;
  const validCharge = Number.isFinite(charge) && charge > 0;
  const sharedChargeBasis = validCharge && (provenance?.chargeC == null || provenance.chargeC === charge);
  const contributing = assessed.filter(item => item.validBasis);
  const total = contributing.reduce((sum, item) => sum + item.channel.fe!, 0);
  const totalAbove = sharedChargeBasis && total > 100;
  if (totalAbove) issues.push({ code: "total-fe", detail: `已确认产物 FE ${contributing.length === channels.length ? "合计" : "部分和"} ${total}% > 100%` });
  const primary = assessed[0];
  const fe = (validCharge || charge == null) && primary.validBasis && !primary.feAbove && !totalAbove ? primary.channel.fe! : null;
  const yieldValue = primary.quantified && Boolean(primary.channel.unit?.trim()) && nonnegative(primary.channel.yield) ? primary.channel.yield : null;
  const area = parameters.electrodeAreaCm2 ?? parameters.template.electrodeAreaCm2;
  const time = record.durationSeconds;
  const current = validCharge && Number.isFinite(area) && area > 0 && Number.isFinite(time) && time > 0 ? 1000 * Math.abs(charge) / (time * area) : null;
  const j = nonnegative(current) ? current : null;
  const metrics: Record<Metric, number | null> = { fe, yield: yieldValue, j, jp: sharedChargeBasis && fe !== null && j !== null ? j * (fe / 100) : null };
  return { issues, unknownRanges, invalidResults, metrics };
}

export function createScientificAssessor(normalizeRecord = createRecordNormalizer()) {
  const cache = new WeakMap<ExperimentRecord, ReturnType<typeof assessScientificResults>>();
  function assess(record: ExperimentRecord) {
    const parameters = record.calculationSnapshot?.parameters ?? record.parameterSnapshot;
    const peak = record.parameterSnapshot.standardCurveSnapshot?.oximeNmrPeak ?? record.parameterSnapshot.standardCurve.oximeNmrPeak;
    return assessScientificResults(record, normalizeRecord(record), parameters, { peak, chargeC: record.calculationSnapshot?.inputs.chargeC });
  }
  return (record: ExperimentRecord) => {
    let value = cache.get(record);
    if (!value) {
      value = assess(record);
      cache.set(record, value);
    }
    return value;
  };
}
