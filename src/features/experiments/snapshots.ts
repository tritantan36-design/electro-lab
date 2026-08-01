import { FARADAY_CONSTANT } from "@/src/calculations/units";
import { APP_VERSION, FORMULA_VERSION } from "@/src/config/appMeta";
import { buildStandardCurveSnapshot, normalizeStandardCurve } from "@/src/features/standardCurves/curves";
import type {
  NitriteByproductParameterSnapshot,
  ParameterSnapshot,
  ReactionTemplate,
  StandardCurve,
  StandardCurveSnapshot,
} from "@/src/types/domain";

export function buildParameterSnapshot(params: {
  template: ReactionTemplate;
  standardCurve: StandardCurve;
  calculatedAt: string;
  nitriteCurve?: StandardCurve | null;
  nitriteByproductSnapshot?: NitriteByproductParameterSnapshot;
}): ParameterSnapshot {
  const curve = normalizeStandardCurve(params.standardCurve);
  const curveSnapshot = buildStandardCurveSnapshot(curve);
  const nitriteCurve = params.nitriteCurve ? normalizeStandardCurve(params.nitriteCurve) : null;
  const nitriteCurveSnapshot = nitriteCurve ? buildStandardCurveSnapshot(nitriteCurve) : undefined;

  return {
    template: { ...params.template },
    standardCurve: { ...curve },
    standardCurveSnapshot: curveSnapshot,
    nitriteCurveSnapshot,
    nitriteByproductSnapshot: params.nitriteByproductSnapshot,
    reactionTemplateId: params.template.id,
    reactionTemplateName: params.template.name,
    reactionTemplateShortName: params.template.shortName,
    reactionTemplateVersion: params.template.version,
    reactionTemplateProduct: params.template.product,
    reactionTemplateSignalType: params.template.signalType,
    standardCurveId: curveSnapshot.standardCurveId,
    standardCurveName: curveSnapshot.standardCurveName,
    standardCurveType: curveSnapshot.standardCurveType,
    standardCurveVersion: curveSnapshot.standardCurveVersion,
    standardCurveSlope: curveSnapshot.standardCurveSlope,
    standardCurveIntercept: curveSnapshot.standardCurveIntercept,
    standardCurveR2: curveSnapshot.standardCurveR2,
    standardCurveValidMin: curveSnapshot.standardCurveValidMin,
    standardCurveValidMax: curveSnapshot.standardCurveValidMax,
    standardCurveConcentrationUnit: curveSnapshot.standardCurveConcentrationUnit,
    standardCurveSignalUnit: curveSnapshot.standardCurveSignalUnit,
    electronNumber: params.template.electronNumber,
    dilutionFactor: params.template.dilutionFactor,
    electrolyteVolumeMl: params.template.electrolyteVolumeMl,
    electrodeAreaCm2: params.template.electrodeAreaCm2,
    molecularWeight: params.template.molecularWeight,
    voltageReference: params.template.voltageReference,
    faradayConstant: FARADAY_CONSTANT,
    formulaVersion: FORMULA_VERSION,
    appVersion: APP_VERSION,
    concentrationUnit: params.template.concentrationUnit,
    yieldUnit: params.template.yieldUnit,
    calculatedAt: params.calculatedAt,
    nitriteCurveId: nitriteCurveSnapshot?.standardCurveId,
    nitriteCurveName: nitriteCurveSnapshot?.standardCurveName,
    nitriteCurveVersion: nitriteCurveSnapshot?.standardCurveVersion,
    nitriteCurveSlope: nitriteCurveSnapshot?.standardCurveSlope,
    nitriteCurveIntercept: nitriteCurveSnapshot?.standardCurveIntercept,
    nitriteCurveR2: nitriteCurveSnapshot?.standardCurveR2,
    nitriteCurveValidMin: nitriteCurveSnapshot?.standardCurveValidMin,
    nitriteCurveValidMax: nitriteCurveSnapshot?.standardCurveValidMax,
    nitriteDilutionFactor: params.nitriteByproductSnapshot?.dilutionFactor,
  };
}

export function completeParameterSnapshot(snapshot: ParameterSnapshot, calculatedAt: string): ParameterSnapshot {
  const nitriteCurve = snapshot.nitriteCurveSnapshot ? curveFromSnapshot(snapshot.nitriteCurveSnapshot) : null;
  return buildParameterSnapshot({
    template: snapshot.template,
    standardCurve: snapshot.standardCurve,
    calculatedAt: snapshot.calculatedAt ?? calculatedAt,
    nitriteCurve,
    nitriteByproductSnapshot: snapshot.nitriteByproductSnapshot,
  });
}

export function hasCompleteParameterSnapshot(snapshot: ParameterSnapshot | undefined): boolean {
  return Boolean(
    snapshot?.reactionTemplateId &&
      snapshot.standardCurveId &&
      typeof snapshot.electronNumber === "number" &&
      typeof snapshot.dilutionFactor === "number" &&
      typeof snapshot.electrolyteVolumeMl === "number" &&
      typeof snapshot.electrodeAreaCm2 === "number" &&
      typeof snapshot.faradayConstant === "number" &&
      snapshot.formulaVersion &&
      snapshot.appVersion &&
      snapshot.calculatedAt,
  );
}

function curveFromSnapshot(snapshot: StandardCurveSnapshot): StandardCurve {
  return {
    id: snapshot.standardCurveId,
    type: snapshot.standardCurveType,
    name: snapshot.standardCurveName,
    analyte: snapshot.standardCurveName,
    signalType: snapshot.standardCurveType === "oxime" ? "nmrRatio" : "absorbance",
    signalUnit: snapshot.standardCurveSignalUnit,
    slope: snapshot.standardCurveSlope,
    intercept: snapshot.standardCurveIntercept,
    rSquared: snapshot.standardCurveR2,
    residualVariance: snapshot.standardCurveResidualVariance,
    concentrationUnit: snapshot.standardCurveConcentrationUnit,
    pointCount: snapshot.standardCurvePointCount,
    validMin: snapshot.standardCurveValidMin ?? undefined,
    validMax: snapshot.standardCurveValidMax ?? undefined,
    version: snapshot.standardCurveVersion,
    isActive: true,
    isDefault: false,
    createdAt: "",
    updatedAt: "",
  };
}
