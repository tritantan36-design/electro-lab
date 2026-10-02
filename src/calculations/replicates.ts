import { calculateExperiment } from "@/src/calculations";
import {
  isFiniteNumber,
  mean as calculateMean,
  relativeStandardDeviationPercent,
  sampleStandardDeviation as calculateSampleStandardDeviation,
} from "@/src/statistics";
import type {
  AnomalyFlag,
  CalculationResult,
  ExperimentInput,
  ExperimentRecord,
  ReactionTemplate,
  ReplicateResult,
  ResultSummary,
  SignalStatistics,
  StandardCurve,
} from "@/src/types/domain";

import { evaluateFeReliability } from "@/src/features/experiments/reliability";

export function validSignalValues(values: Array<number | null | undefined> | undefined): number[] {
  return (values ?? []).filter(isFiniteNumber);
}

export function getInputSignalValues(input: ExperimentInput): number[] {
  const values = validSignalValues(input.signalValues);
  if (values.length) return values;
  return input.signalValue === null || input.signalValue === undefined ? [] : [input.signalValue];
}

export function getPrimarySignalValue(input: ExperimentInput): number | null {
  return getInputSignalValues(input)[0] ?? null;
}

export function getRecordSignalValues(record: Pick<ExperimentRecord, "signalValues" | "signalValue">): number[] {
  const values = validSignalValues(record.signalValues);
  if (values.length) return values;
  return record.signalValue === undefined ? [] : [record.signalValue];
}

export function sampleMean(values: number[]): number | null {
  return calculateMean(values) ?? null;
}

export function sampleStandardDeviation(values: number[]): number | null {
  return calculateSampleStandardDeviation(values) ?? null;
}

export function signalStatistics(values: number[]): SignalStatistics {
  const mean = sampleMean(values);
  const sd = sampleStandardDeviation(values);
  return {
    count: values.length,
    mean,
    sd,
    rsdPercent: relativeStandardDeviationPercent(values) ?? null,
  };
}

function meanOrZero(values: number[]): number {
  return sampleMean(values) ?? 0;
}

function summarizeResults(replicates: ReplicateResult[]): ResultSummary | null {
  const first = replicates[0]?.result;
  if (!first) return null;
  const concentrations = replicates.map((item) => item.result.concentration);
  const efficiencies = replicates.map((item) => item.result.faradaicEfficiencyPercent);
  const yields = replicates.map((item) => item.result.yieldRate);
  const amounts = replicates.map((item) => item.result.amount);
  const charges = replicates.map((item) => item.result.theoreticalChargeC);

  return {
    replicateCount: replicates.length,
    concentrationMean: meanOrZero(concentrations),
    concentrationSD: sampleStandardDeviation(concentrations),
    faradaicEfficiencyMean: meanOrZero(efficiencies),
    faradaicEfficiencySD: sampleStandardDeviation(efficiencies),
    yieldRateMean: meanOrZero(yields),
    yieldRateSD: sampleStandardDeviation(yields),
    amountMean: meanOrZero(amounts),
    amountSD: sampleStandardDeviation(amounts),
    theoreticalChargeMean: meanOrZero(charges),
    theoreticalChargeSD: sampleStandardDeviation(charges),
    concentrationUnit: first.concentrationUnit,
    yieldUnit: first.yieldUnit,
    amountLabel: first.amountLabel,
    amountUnit: first.amountUnit,
  };
}

function uniqueFlags(flags: AnomalyFlag[]): AnomalyFlag[] {
  return Array.from(new Set(flags));
}


export function calculateExperimentReplicates(params: {
  input: ExperimentInput;
  template: ReactionTemplate;
  standardCurve: StandardCurve;
}): {
  signalValues: number[];
  signalStatistics: SignalStatistics;
  replicateResults: ReplicateResult[];
  resultSummary: ResultSummary;
  result: CalculationResult;
} | null {
  const { input, template, standardCurve } = params;
  if (input.chargeC === null || input.durationSeconds === null) return null;

  const signalValues = getInputSignalValues(input);
  if (!signalValues.length) return null;

  const replicateResults = signalValues.map((signalValue, index) => {
    const result = calculateExperiment({
      input: { ...input, signalValue, signalValues: [signalValue] },
      template,
      standardCurve,
    });
    if (!result) throw new Error("请检查输入参数");
    return { index: index + 1, signalValue, result };
  });
  const resultSummary = summarizeResults(replicateResults);
  if (!resultSummary) return null;

  const stats = signalStatistics(signalValues);
  const reliability = evaluateFeReliability(replicateResults.map((item) => item.result.faradaicEfficiencyPercent));
  const extraFlags: AnomalyFlag[] = reliability.exceeded ? ["PARALLEL_VARIATION"] : [];

  const first = replicateResults[0].result;
  const result: CalculationResult = {
    concentration: resultSummary.concentrationMean,
    concentrationUnit: resultSummary.concentrationUnit,
    amountLabel: resultSummary.amountLabel,
    amount: resultSummary.amountMean,
    amountUnit: resultSummary.amountUnit,
    theoreticalChargeC: resultSummary.theoreticalChargeMean,
    faradaicEfficiencyPercent: resultSummary.faradaicEfficiencyMean,
    yieldRate: resultSummary.yieldRateMean,
    yieldUnit: resultSummary.yieldUnit,
    anomalyFlags: uniqueFlags([
      ...replicateResults.flatMap((item) => item.result.anomalyFlags),
      ...extraFlags,
    ]),
  };

  return {
    signalValues,
    signalStatistics: stats,
    replicateResults,
    resultSummary,
    result: signalValues.length === 1 ? { ...first, anomalyFlags: result.anomalyFlags } : result,
  };
}

export function normalizeLegacyRecord(record: ExperimentRecord): ExperimentRecord & {
  signalValues: number[];
  signalStatistics: SignalStatistics;
  replicateResults: ReplicateResult[];
  resultSummary?: ResultSummary;
} {
  const signalValues = getRecordSignalValues(record);
  const signalStatisticsValue = record.signalStatistics ?? signalStatistics(signalValues);
  const resultSnapshot = record.resultSnapshot ?? undefined;
  const replicateResults =
    record.replicateResults ??
    signalValues.map((signalValue, index) => ({
      index: index + 1,
      signalValue,
      result: resultSnapshot,
    })).filter((item): item is ReplicateResult => Boolean(item.result));
  const resultSummary =
    record.resultSummary ??
    summarizeResults(replicateResults) ??
    (resultSnapshot
      ? {
          replicateCount: signalValues.length,
          concentrationMean: resultSnapshot.concentration,
          concentrationSD: null,
          faradaicEfficiencyMean: resultSnapshot.faradaicEfficiencyPercent,
          faradaicEfficiencySD: null,
          yieldRateMean: resultSnapshot.yieldRate,
          yieldRateSD: null,
          amountMean: resultSnapshot.amount,
          amountSD: null,
          theoreticalChargeMean: resultSnapshot.theoreticalChargeC,
          theoreticalChargeSD: null,
          concentrationUnit: resultSnapshot.concentrationUnit,
          yieldUnit: resultSnapshot.yieldUnit,
          amountLabel: resultSnapshot.amountLabel,
          amountUnit: resultSnapshot.amountUnit,
        }
      : undefined);

  return {
    ...record,
    signalValues,
    signalValue: record.signalValue ?? signalValues[0],
    signalStatistics: signalStatisticsValue,
    replicateResults,
    resultSummary,
  };
}
