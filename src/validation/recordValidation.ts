import { validateCurveSemantics, validateRecordNested, validateTemplateSemantics } from "./nestedValidation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function hasString(value: unknown, path: string): string[] {
  return typeof value === "string" && value.trim() ? [] : [`${path} 必须是非空字符串`];
}

export function hasFiniteNumber(value: unknown, path: string): string[] {
  return typeof value === "number" && Number.isFinite(value) ? [] : [`${path} 必须是有限数值`];
}

export function hasBoolean(value: unknown, path: string): string[] {
  return typeof value === "boolean" ? [] : [`${path} 必须是布尔值`];
}

export function hasIsoDate(value: unknown, path: string): string[] {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? [] : [`${path} 不是有效 ISO 日期`];
}

function validatePoint(value: unknown, path: string): string[] {
  if (!isRecord(value)) return [`${path} 必须是对象`];
  return [
    ...hasString(value.id, `${path}.id`),
    ...hasFiniteNumber(value.concentration, `${path}.concentration`),
    ...hasFiniteNumber(value.signal, `${path}.signal`),
    ...(value.isBlank === undefined ? [] : hasBoolean(value.isBlank, `${path}.isBlank`)),
  ];
}

export function validateCurve(value: unknown, index: number): string[] {
  const path = `data.standardCurves[${index}]`;
  if (!isRecord(value)) return [`${path} 必须是对象`];
  const errors = [
    ...validateCurveSemantics(value, path),
    ...hasString(value.id, `${path}.id`),
    ...hasString(value.name, `${path}.name`),
    ...hasString(value.analyte, `${path}.analyte`),
    ...hasString(value.signalType, `${path}.signalType`),
    ...hasFiniteNumber(value.slope, `${path}.slope`),
    ...hasFiniteNumber(value.intercept, `${path}.intercept`),
    ...hasString(value.concentrationUnit, `${path}.concentrationUnit`),
    ...hasFiniteNumber(value.version, `${path}.version`),
    ...hasBoolean(value.isActive, `${path}.isActive`),
    ...hasIsoDate(value.createdAt, `${path}.createdAt`),
    ...hasIsoDate(value.updatedAt, `${path}.updatedAt`),
  ];
  if (typeof value.version === "number" && (!Number.isInteger(value.version) || value.version < 1)) errors.push(`${path}.version 必须是正整数`);
  if (value.points !== undefined) {
    if (!Array.isArray(value.points)) errors.push(`${path}.points 必须是数组`);
    else value.points.forEach((point, pointIndex) => errors.push(...validatePoint(point, `${path}.points[${pointIndex}]`)));
  }
  for (const key of ["rSquared", "residualSumOfSquares", "residualVariance", "regressionStandardError", "maxAbsoluteResidual", "maxRelativeResidualPercent", "validMin", "validMax"] as const) {
    if (value[key] !== undefined && value[key] !== null) errors.push(...hasFiniteNumber(value[key], `${path}.${key}`));
  }
  return errors;
}

export function validateTemplate(value: unknown, index: number): string[] {
  const path = `data.reactionTemplates[${index}]`;
  if (!isRecord(value)) return [`${path} 必须是对象`];
  const errors = [
    ...validateTemplateSemantics(value, path),
    ...hasString(value.id, `${path}.id`),
    ...hasString(value.name, `${path}.name`),
    ...hasString(value.shortName, `${path}.shortName`),
    ...hasString(value.substrate, `${path}.substrate`),
    ...hasString(value.product, `${path}.product`),
    ...hasString(value.signalType, `${path}.signalType`),
    ...hasString(value.standardCurveId, `${path}.standardCurveId`),
    ...hasFiniteNumber(value.electronNumber, `${path}.electronNumber`),
    ...hasFiniteNumber(value.electrolyteVolumeMl, `${path}.electrolyteVolumeMl`),
    ...hasFiniteNumber(value.electrodeAreaCm2, `${path}.electrodeAreaCm2`),
    ...hasFiniteNumber(value.dilutionFactor, `${path}.dilutionFactor`),
    ...hasString(value.voltageReference, `${path}.voltageReference`),
    ...hasString(value.yieldUnit, `${path}.yieldUnit`),
    ...hasString(value.concentrationUnit, `${path}.concentrationUnit`),
    ...hasFiniteNumber(value.decimalPlaces, `${path}.decimalPlaces`),
    ...hasBoolean(value.isElectronNumberLocked, `${path}.isElectronNumberLocked`),
    ...hasFiniteNumber(value.version, `${path}.version`),
    ...hasString(value.accentColor, `${path}.accentColor`),
    ...hasIsoDate(value.createdAt, `${path}.createdAt`),
    ...hasIsoDate(value.updatedAt, `${path}.updatedAt`),
  ];
  for (const key of ["nitriteByproductDilutionFactor", "molecularWeight", "replicateRsdWarningPercent"] as const) {
    if (value[key] !== undefined) errors.push(...hasFiniteNumber(value[key], `${path}.${key}`));
  }
  return errors;
}

export function validateRecord(value: unknown, index: number, pathPrefix = "data.experiments", allowLegacyFields = false): string[] {
  const path = `${pathPrefix}[${index}]`;
  if (!isRecord(value)) return [`${path} 必须是对象`];
  const errors = [
    ...validateRecordNested(value, path, validateTemplate, validateCurve),
    ...hasString(value.id, `${path}.id`),
    ...hasString(value.reactionTemplateId, `${path}.reactionTemplateId`),
    ...hasString(value.reactionTemplateName, `${path}.reactionTemplateName`),
    ...hasString(value.catalystName, `${path}.catalystName`),
    ...hasFiniteNumber(value.potentialV, `${path}.potentialV`),
    ...hasFiniteNumber(value.durationSeconds, `${path}.durationSeconds`),
    ...hasFiniteNumber(value.chargeC, `${path}.chargeC`),
    ...hasString(value.signalType, `${path}.signalType`),
    ...hasIsoDate(value.createdAt, `${path}.createdAt`),
    ...hasIsoDate(value.updatedAt, `${path}.updatedAt`),
    ...hasString(value.status, `${path}.status`),
  ];
  if (allowLegacyFields) {
    if (value.anomalyFlags !== undefined && !Array.isArray(value.anomalyFlags)) errors.push(`${path}.anomalyFlags 必须是数组`);
    if (value.inputSnapshot !== undefined && !isRecord(value.inputSnapshot)) errors.push(`${path}.inputSnapshot 必须是对象`);
    if (value.parameterSnapshot !== undefined && !isRecord(value.parameterSnapshot)) errors.push(`${path}.parameterSnapshot 必须是对象`);
  } else {
    if (!Array.isArray(value.anomalyFlags)) errors.push(`${path}.anomalyFlags 必须是数组`);
    if (!isRecord(value.inputSnapshot)) errors.push(`${path}.inputSnapshot 必须是对象`);
    if (!isRecord(value.parameterSnapshot)) errors.push(`${path}.parameterSnapshot 必须是对象`);
  }
  if (value.revisionCount !== undefined) {
    errors.push(...hasFiniteNumber(value.revisionCount, `${path}.revisionCount`));
    if (typeof value.revisionCount === "number" && (!Number.isInteger(value.revisionCount) || value.revisionCount < 0)) errors.push(`${path}.revisionCount 必须是非负整数`);
  } else if (!allowLegacyFields) {
    errors.push(`${path}.revisionCount 必须是有限数值`);
  }
  return errors;
}

/** Only defaults introduced after historical exports; never substitute malformed/null values. */
export function normalizeHistoricalRecordContainer(value: unknown): unknown {
  if (!isRecord(value)) return value;
  return {
    ...value,
    anomalyFlags: value.anomalyFlags === undefined ? [] : value.anomalyFlags,
    revisionCount: value.revisionCount === undefined ? 0 : value.revisionCount,
    inputSnapshot: value.inputSnapshot === undefined ? {
      reactionTemplateId: value.reactionTemplateId, catalystName: value.catalystName,
      potentialV: value.potentialV, durationSeconds: value.durationSeconds, chargeC: value.chargeC,
      signalValue: value.signalValue, signalValues: value.signalValues,
    } : value.inputSnapshot,
  };
}
