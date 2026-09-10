import { FARADAY_CONSTANT } from "@/src/calculations/units";
import { calculateExperimentReplicates, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import { FORMULA_VERSION } from "@/src/config/appMeta";
import { buildStandardCurveSnapshot } from "@/src/features/standardCurves/curves";
import type {
  AdditionalAnalyteInput,
  AdditionalAnalyteParameterSnapshot,
  AdditionalAnalyteResult,
  AdditionalAnalyteType,
  ExperimentInput,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";

export function getAdditionalAnalyteInput(
  input: Pick<ExperimentInput, "additionalAnalytes">,
  analyte: AdditionalAnalyteType,
): AdditionalAnalyteInput | undefined {
  return input.additionalAnalytes?.find((item) => item.analyte === analyte);
}

export function getAdditionalAnalyteSignalValues(input: AdditionalAnalyteInput | undefined): number[] {
  if (!input?.enabled) return [];
  const values = validSignalValues(input.signalValues);
  if (values.length) return values;
  return input.signalValue === null || input.signalValue === undefined ? [] : [input.signalValue];
}

export function upsertAdditionalAnalyteInput(
  current: AdditionalAnalyteInput[] | undefined,
  next: AdditionalAnalyteInput,
): AdditionalAnalyteInput[] {
  const retained = (current ?? []).filter((item) => item.analyte !== next.analyte);
  return [...retained, next];
}

export function removeAdditionalAnalyteInput(
  current: AdditionalAnalyteInput[] | undefined,
  analyte: AdditionalAnalyteType,
): AdditionalAnalyteInput[] | undefined {
  const next = (current ?? []).filter((item) => item.analyte !== analyte);
  return next.length ? next : undefined;
}

export function enableAdditionalAnalyteInput(params: {
  current: AdditionalAnalyteInput[] | undefined;
  analyte: AdditionalAnalyteType;
  standardCurveId?: string;
  dilutionFactor: number;
}): AdditionalAnalyteInput[] {
  const existing = params.current?.find((item) => item.analyte === params.analyte);
  return upsertAdditionalAnalyteInput(params.current, {
    analyte: params.analyte,
    enabled: true,
    signalValues: existing?.signalValues ?? [null],
    signalValue: existing?.signalValue ?? null,
    dilutionFactor: existing?.dilutionFactor ?? params.dilutionFactor,
    standardCurveId: existing?.standardCurveId ?? params.standardCurveId,
  });
}

function ammoniaCalculationTemplate(params: {
  experimentTemplate: ReactionTemplate;
  ammoniaTemplate: ReactionTemplate;
  curve: StandardCurve;
  dilutionFactor: number;
}): ReactionTemplate {
  const { experimentTemplate, ammoniaTemplate, curve, dilutionFactor } = params;
  return {
    ...ammoniaTemplate,
    id: `${experimentTemplate.id}:additional-ammonia`,
    name: `${experimentTemplate.name}：NH₃副产物`,
    shortName: `${experimentTemplate.shortName} + NH₃`,
    substrate: experimentTemplate.substrate,
    standardCurveId: curve.id,
    electrolyteVolumeMl: experimentTemplate.electrolyteVolumeMl,
    electrodeAreaCm2: experimentTemplate.electrodeAreaCm2,
    dilutionFactor,
    voltageReference: experimentTemplate.voltageReference,
    accentColor: experimentTemplate.accentColor,
  };
}

export function calculateAmmoniaAdditionalAnalyte(params: {
  input: AdditionalAnalyteInput;
  experimentInput: ExperimentInput;
  experimentTemplate: ReactionTemplate;
  ammoniaTemplate: ReactionTemplate;
  curve: StandardCurve | null;
}): AdditionalAnalyteResult {
  const signalValues = getAdditionalAnalyteSignalValues(params.input);
  const dilutionFactor = params.input.dilutionFactor ?? params.ammoniaTemplate.dilutionFactor;
  const base = {
    analyte: "ammonia" as const,
    enabled: true,
    signalValues,
    signalStatistics: signalStatistics(signalValues),
    dilutionFactor,
    electronNumber: params.ammoniaTemplate.electronNumber,
    standardCurveId: params.curve?.id,
    standardCurveSnapshot: params.curve ? buildStandardCurveSnapshot(params.curve) : undefined,
  };
  if (!params.curve) return { ...base, anomalies: [], errorMessage: "尚未设置默认 NH₃ 标曲" };
  if (!signalValues.length || params.experimentInput.chargeC === null || params.experimentInput.durationSeconds === null) {
    return { ...base, anomalies: [] };
  }

  try {
    const calculation = calculateExperimentReplicates({
      input: {
        ...params.experimentInput,
        standardCurveId: params.curve.id,
        signalValues,
        signalValue: signalValues[0],
        parameterOverrides: undefined,
      },
      template: ammoniaCalculationTemplate({
        experimentTemplate: params.experimentTemplate,
        ammoniaTemplate: params.ammoniaTemplate,
        curve: params.curve,
        dilutionFactor,
      }),
      standardCurve: params.curve,
    });
    if (!calculation) return { ...base, anomalies: [], errorMessage: "请检查 NH₃ 检测输入" };
    return {
      ...base,
      replicateResults: calculation.replicateResults,
      resultSummary: calculation.resultSummary,
      result: calculation.result,
      anomalies: calculation.result.anomalyFlags,
    };
  } catch (error) {
    return {
      ...base,
      anomalies: [],
      errorMessage: error instanceof Error ? error.message : "NH₃ 计算失败",
    };
  }
}

export function additionalAnalyteSnapshot(
  result: AdditionalAnalyteResult,
): AdditionalAnalyteParameterSnapshot {
  return {
    analyte: result.analyte,
    enabled: result.enabled,
    electronNumber: result.electronNumber,
    dilutionFactor: result.dilutionFactor,
    standardCurveId: result.standardCurveId,
    standardCurveName: result.standardCurveSnapshot?.standardCurveName,
    standardCurveSnapshot: result.standardCurveSnapshot,
    faradayConstant: FARADAY_CONSTANT,
    formulaVersion: FORMULA_VERSION,
  };
}
