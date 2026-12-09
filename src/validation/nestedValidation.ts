/** Structural validation only: never evaluates formulas or invents historical provenance. */
import { isPulseConfig, pulseConfigError, samePulse } from "@/src/features/experiments/pulse";
type ObjectValue = Record<string, unknown>;
type Rule = "string" | "number" | "positive" | "integer" | "boolean" | "date" | "nullableNumber";
const object = (value: unknown): value is ObjectValue => typeof value === "object" && value !== null && !Array.isArray(value);

function fields(value: ObjectValue, path: string, rules: Record<string, Rule>, required: string[] = []): string[] {
  return Object.entries(rules).flatMap(([key, rule]) => {
    const item = value[key];
    if (item === undefined && !required.includes(key)) return [];
    const valid = rule === "string" ? typeof item === "string" && !!item.trim()
      : rule === "boolean" ? typeof item === "boolean"
      : rule === "date" ? typeof item === "string" && !Number.isNaN(Date.parse(item))
      : rule === "nullableNumber" && item === null ? true
      : typeof item === "number" && Number.isFinite(item) && (rule !== "positive" || item > 0) && (rule !== "integer" || Number.isInteger(item) && item >= 0);
    return valid ? [] : [`${path}.${key} 无效（${rule}）`];
  });
}

function enums(value: ObjectValue, path: string, rules: Record<string, readonly unknown[]>): string[] {
  return Object.entries(rules).flatMap(([key, allowed]) => value[key] === undefined || allowed.includes(value[key]) ? [] : [`${path}.${key} 无效`]);
}

const signalTypes = ["absorbance", "nmrRatio"];
const curveTypes = ["ammonia", "nitrite", "oxime"];
const testModes = ["constant_time", "constant_charge"];

export function validateCurveSemantics(value: ObjectValue, path: string): string[] {
  const errors = [
    ...enums(value, path, { type: curveTypes, signalType: signalTypes, sourceType: ["manual", "fitted"], status: ["draft", "active", "archived"], oximeNmrPeak: ["1.35", "1.95"], qualityStatus: ["good", "warning", "insufficient", "invalid"] }),
    ...fields(value, path, { isDefault: "boolean", includesBlank: "boolean", pointCount: "integer", usedByRecordCount: "integer", signalUnit: "string", parentCurveId: "string", supersededByCurveId: "string", establishedAt: "date" }),
    ...(value.oximeNmrPeak !== undefined && (value.type !== undefined && value.type !== "oxime" || value.signalType !== "nmrRatio") ? [`${path}.oximeNmrPeak 与标曲类型不匹配`] : []),
  ];
  if (value.archivedAt !== undefined && value.archivedAt !== null) errors.push(...fields(value, path, { archivedAt: "date" }));
  if (value.qualityFlags !== undefined && (!Array.isArray(value.qualityFlags) || value.qualityFlags.some((item) => typeof item !== "string"))) errors.push(`${path}.qualityFlags 无效`);
  if (value.residuals !== undefined) {
    if (!Array.isArray(value.residuals)) errors.push(`${path}.residuals 必须是数组`);
    else value.residuals.forEach((item, index) => {
      const subPath = `${path}.residuals[${index}]`;
      if (!object(item)) { errors.push(`${subPath} 必须是对象`); return; }
      const rules: Record<string, Rule> = { pointId: "string", concentration: "number", measuredSignal: "number", fittedSignal: "number", residual: "number", relativeResidualPercent: "nullableNumber" };
      errors.push(...fields(item, subPath, rules, Object.keys(rules)));
    });
  }
  return errors;
}

export function validateTemplateSemantics(value: ObjectValue, path: string): string[] {
  const deviation = value.parallelFeAllowedDeviation;
  return [
    ...(deviation !== undefined && (typeof deviation !== "number" || !Number.isFinite(deviation) || deviation < 0 || deviation > 100)
      ? [`${path}.parallelFeAllowedDeviation 必须在 0–100 之间`] : []),
    ...enums(value, path, { substrate: ["NO3-", "NO2-"], product: ["ammonia", "oxime"], signalType: signalTypes }),
    ...fields(value, path, { electronNumber: "positive", electrolyteVolumeMl: "positive", electrodeAreaCm2: "positive", dilutionFactor: "positive", nitriteByproductDilutionFactor: "positive", molecularWeight: "positive", replicateRsdWarningPercent: "positive", decimalPlaces: "integer", version: "positive" }),
    ...fields(value, path, { electronNumber: "integer", version: "integer" }),
    ...(value.product === "oxime" && value.signalType !== "nmrRatio" || value.product === "ammonia" && value.signalType !== "absorbance" ? [`${path}.signalType 与产物不匹配`] : []),
  ];
}

export function validateInput(value: unknown, path: string, draft = false): string[] {
  if (!object(value)) return [`${path} 必须是输入对象`];
  const errors = fields(value, path, {
    reactionTemplateId: "string", standardCurveId: "string", sourceExperimentId: "string",
    potentialV: "nullableNumber", durationSeconds: "nullableNumber", chargeC: "nullableNumber",
    signalValue: "nullableNumber", ...(draft ? { id: "string" as const, updatedAt: "date" as const } : {}),
  }, ["reactionTemplateId", "potentialV", "durationSeconds", "chargeC", ...(draft ? ["id", "updatedAt"] : [])]);
  // Empty catalyst names are valid for unfinished drafts, but the field must exist.
  if (typeof value.catalystName !== "string") errors.push(`${path}.catalystName 必须是字符串`);
  if (value.testNote !== undefined && typeof value.testNote !== "string") errors.push(`${path}.testNote 必须是字符串`);
  if (value.pulseConfig !== undefined) {
    const issue = pulseConfigError(value.pulseConfig);
    if (issue) errors.push(`${path}.pulseConfig: ${issue}`);
    else if (!(draft && value.potentialV === null) && isPulseConfig(value.pulseConfig) && value.potentialV !== value.pulseConfig.reductionPotentialV) errors.push(`${path}.pulseConfig 与主测试电位不一致`);
  }
  errors.push(...enums(value, path, { testMode: testModes }));
  for (const key of ["durationSeconds", "chargeC"]) {
    if (typeof value[key] === "number" && value[key] <= 0) errors.push(`${path}.${key} 必须大于 0`);
  }
  if (value.signalValues !== undefined && (!Array.isArray(value.signalValues) || value.signalValues.some((item) => item !== null && (typeof item !== "number" || !Number.isFinite(item))))) errors.push(`${path}.signalValues 无效`);
  if (value.experimentalConditions !== undefined) errors.push(...validateConditions(value.experimentalConditions, `${path}.experimentalConditions`));
  if (value.parameterOverrides !== undefined) {
    if (!object(value.parameterOverrides)) errors.push(`${path}.parameterOverrides 必须是对象`);
    else errors.push(...fields(value.parameterOverrides, `${path}.parameterOverrides`, { dilutionFactor: "positive", electrolyteVolumeMl: "positive", electrodeAreaCm2: "positive", voltageReference: "string", nitriteByproductDilutionFactor: "positive", replicateRsdWarningPercent: "positive" }));
  }
  const analytes = value.additionalAnalytes;
  if (analytes !== undefined && !Array.isArray(analytes)) errors.push(`${path}.additionalAnalytes 必须是数组`);
  const secondary = [...(Array.isArray(analytes) ? analytes.map((item, index) => [item, `${path}.additionalAnalytes[${index}]`] as const) : []), ...(value.nitriteByproduct !== undefined ? [[value.nitriteByproduct, `${path}.nitriteByproduct`] as const] : [])];
  for (const [item, subPath] of secondary) {
    if (!object(item)) { errors.push(`${subPath} 必须是对象`); continue; }
    errors.push(...fields(item, subPath, { enabled: "boolean", dilutionFactor: "nullableNumber", signalValue: "nullableNumber", standardCurveId: "string" }, ["enabled"]));
    if (subPath.includes("additionalAnalytes")) errors.push(...enums({ analyte: item.analyte ?? null }, subPath, { analyte: ["ammonia"] }));
    if (typeof item.dilutionFactor === "number" && item.dilutionFactor <= 0) errors.push(`${subPath}.dilutionFactor 必须大于 0`);
    if (item.signalValues !== undefined && (!Array.isArray(item.signalValues) || item.signalValues.some((signal) => signal !== null && (typeof signal !== "number" || !Number.isFinite(signal))))) errors.push(`${subPath}.signalValues 无效`);
  }
  return errors;
}

export function validateConditions(value: unknown, path: string): string[] {
  return !object(value) ? [`${path} 必须是对象`] : value.electrolyte === undefined || typeof value.electrolyte === "string" ? [] : [`${path}.electrolyte 必须是字符串`];
}

export function validateCurveSnapshot(value: unknown, path: string): string[] {
  if (!object(value)) return [`${path} 必须是对象`];
  return [
    ...fields(value, path, { standardCurveId: "string", standardCurveName: "string", standardCurveVersion: "positive", standardCurveSlope: "number", standardCurveIntercept: "number", standardCurveR2: "nullableNumber", standardCurveResidualVariance: "nullableNumber", standardCurveValidMin: "nullableNumber", standardCurveValidMax: "nullableNumber", standardCurveConcentrationUnit: "string", standardCurveSignalUnit: "string", standardCurvePointCount: "integer" }, ["standardCurveId", "standardCurveName", "standardCurveVersion", "standardCurveSlope", "standardCurveIntercept", "standardCurveConcentrationUnit"]),
    ...fields(value, path, { standardCurveVersion: "integer" }),
    ...enums({ ...value, standardCurveType: value.standardCurveType ?? null }, path, { standardCurveType: curveTypes, oximeNmrPeak: ["1.35", "1.95"], standardCurveEquationConvention: ["signal = slope * concentration + intercept"] }),
  ];
}

function validateResult(value: unknown, path: string): string[] {
  if (!object(value)) return [`${path} 必须是结果对象`];
  const rules: Record<string, Rule> = { concentration: "number", concentrationUnit: "string", amountLabel: "string", amount: "number", amountUnit: "string", theoreticalChargeC: "number", faradaicEfficiencyPercent: "number", yieldRate: "number", yieldUnit: "string" };
  return [...fields(value, path, rules, Object.keys(rules)), ...(!Array.isArray(value.anomalyFlags) || value.anomalyFlags.some((item) => typeof item !== "string") ? [`${path}.anomalyFlags 无效`] : [])];
}

function validateStoredOutputs(value: ObjectValue, path: string): string[] {
  const errors: string[] = [];
  for (const key of ["resultSnapshot", "primaryResult", "result"]) if (value[key] !== undefined && value[key] !== null) errors.push(...validateResult(value[key], `${path}.${key}`));
  for (const key of ["resultSummary", "primarySummary"]) {
    const summary = value[key];
    if (summary === undefined) continue;
    if (!object(summary)) { errors.push(`${path}.${key} 必须是对象`); continue; }
    const rules: Record<string, Rule> = { replicateCount: "integer", concentrationMean: "number", faradaicEfficiencyMean: "number", yieldRateMean: "number", concentrationUnit: "string", yieldUnit: "string" };
    for (const name of ["concentrationSD", "faradaicEfficiencySD", "yieldRateSD", "amountSD", "theoreticalChargeSD", "amountMassMgMean", "detectedProductsTotalFE"]) rules[name] = "nullableNumber";
    for (const name of ["amountMean", "theoreticalChargeMean", "amountMolMean", "amountMicromolMean", "theoreticalChargeCMean"]) rules[name] = "number";
    errors.push(...fields(summary, `${path}.${key}`, rules, ["replicateCount", "concentrationMean", "faradaicEfficiencyMean", "yieldRateMean", "concentrationUnit", "yieldUnit"]));
  }
  const stats = value.signalStatistics;
  if (stats !== undefined) {
    if (!object(stats)) errors.push(`${path}.signalStatistics 必须是对象`);
    else errors.push(...fields(stats, `${path}.signalStatistics`, { count: "integer", mean: "nullableNumber", sd: "nullableNumber", rsdPercent: "nullableNumber" }, ["count", "mean", "sd", "rsdPercent"]));
  }
  if (value.replicateResults !== undefined) {
    if (!Array.isArray(value.replicateResults)) errors.push(`${path}.replicateResults 必须是数组`);
    else value.replicateResults.forEach((replicate, index) => {
      const subPath = `${path}.replicateResults[${index}]`;
      if (!object(replicate)) { errors.push(`${subPath} 必须是对象`); return; }
      errors.push(...fields(replicate, subPath, { index: "integer", signalValue: "number", curveConcentration: "number", concentration: "number", amountMol: "number", amountMicromol: "number", amountMassMg: "nullableNumber", theoreticalChargeC: "number", faradaicEfficiencyPercent: "number", yieldRate: "number" }, ["index", "signalValue"]));
      if (path.includes("nitriteByproduct")) errors.push(...fields(replicate, subPath, { curveConcentration: "number", concentration: "number", amountMol: "number", amountMicromol: "number", theoreticalChargeC: "number", faradaicEfficiencyPercent: "number", yieldRate: "number" }, ["curveConcentration", "concentration", "amountMol", "amountMicromol", "theoreticalChargeC", "faradaicEfficiencyPercent", "yieldRate"]));
      else errors.push(...validateResult(replicate.result, `${subPath}.result`));
    });
  }
  if (value.additionalAnalytes !== undefined && !Array.isArray(value.additionalAnalytes)) errors.push(`${path}.additionalAnalytes 必须是数组`);
  const secondary = [...(Array.isArray(value.additionalAnalytes) ? value.additionalAnalytes.map((item, index) => [item, `${path}.additionalAnalytes[${index}]`] as const) : []), ...(value.nitriteByproduct !== undefined ? [[value.nitriteByproduct, `${path}.nitriteByproduct`] as const] : [])];
  for (const [item, subPath] of secondary) {
    if (!object(item)) { errors.push(`${subPath} 必须是对象`); continue; }
    errors.push(...fields(item, subPath, { enabled: "boolean", electronNumber: "positive", dilutionFactor: "positive" }, ["enabled", "electronNumber", "dilutionFactor"]));
    if (!Array.isArray(item.signalValues) || item.signalValues.some((signal) => typeof signal !== "number" || !Number.isFinite(signal))) errors.push(`${subPath}.signalValues 无效`);
    if (subPath.includes("additionalAnalytes")) errors.push(...enums({ analyte: item.analyte ?? null }, subPath, { analyte: ["ammonia"] }));
    else if (item.electronNumber !== 2) errors.push(`${subPath}.electronNumber 必须为 2`);
    if (item.standardCurveSnapshot !== undefined) errors.push(...validateCurveSnapshot(item.standardCurveSnapshot, `${subPath}.standardCurveSnapshot`));
    errors.push(...validateStoredOutputs(item, subPath));
  }
  return errors;
}

export function validateRecordNested(value: ObjectValue, path: string, validateTemplate: (value: unknown, index: number) => string[], validateCurve: (value: unknown, index: number) => string[]): string[] {
  const errors = enums(value, path, { status: ["normal", "needsReview"], signalType: signalTypes, testMode: testModes });
  if (value.pulseConfig !== undefined) {
    const issue = pulseConfigError(value.pulseConfig);
    if (issue) errors.push(`${path}.pulseConfig: ${issue}`);
    else if (isPulseConfig(value.pulseConfig) && value.potentialV !== value.pulseConfig.reductionPotentialV) errors.push(`${path}.pulseConfig 与主测试电位不一致`);
  }
  if (object(value.inputSnapshot) && !samePulse(value.pulseConfig, value.inputSnapshot.pulseConfig)) errors.push(`${path}.pulseConfig 与输入快照不一致`);
  errors.push(...validateStoredOutputs(value, path));
  errors.push(...fields(value, path, { experimentId: "string", sourceExperimentId: "string", derivedFromRecordId: "string" }));
  if (value.testNote !== undefined && typeof value.testNote !== "string") errors.push(`${path}.testNote 必须是字符串`);
  if (value.deletedAt !== undefined && value.deletedAt !== null) errors.push(...fields(value, path, { deletedAt: "date" }));
  if (value.anomalyFlags !== undefined && (!Array.isArray(value.anomalyFlags) || value.anomalyFlags.some((item) => typeof item !== "string"))) errors.push(`${path}.anomalyFlags 无效`);
  errors.push(...fields(value, path, { durationSeconds: "positive", chargeC: "positive", signalValue: "number", parallelIndex: "nullableNumber" }));
  if (value.signalValues !== undefined && (!Array.isArray(value.signalValues) || value.signalValues.some((item) => typeof item !== "number" || !Number.isFinite(item)))) errors.push(`${path}.signalValues 无效`);
  if (value.inputSnapshot !== undefined) errors.push(...validateInput(value.inputSnapshot, `${path}.inputSnapshot`));
  if (value.experimentalConditions !== undefined) errors.push(...validateConditions(value.experimentalConditions, `${path}.experimentalConditions`));
  if (object(value.inputSnapshot) && value.inputSnapshot.reactionTemplateId !== value.reactionTemplateId) errors.push(`${path}.inputSnapshot.reactionTemplateId 与记录不匹配`);
  const parameters = value.parameterSnapshot;
  if (object(parameters)) {
    errors.push(...validateTemplate(parameters.template, 0).map((error) => `${path}.parameterSnapshot: ${error}`));
    errors.push(...validateCurve(parameters.standardCurve, 0).map((error) => `${path}.parameterSnapshot: ${error}`));
    errors.push(...fields(parameters, `${path}.parameterSnapshot`, { electronNumber: "positive", dilutionFactor: "positive", electrolyteVolumeMl: "positive", electrodeAreaCm2: "positive", molecularWeight: "positive", faradayConstant: "positive", nitriteDilutionFactor: "positive", standardCurveSlope: "number", standardCurveIntercept: "number", standardCurveR2: "nullableNumber", standardCurveValidMin: "nullableNumber", standardCurveValidMax: "nullableNumber", calculatedAt: "date" }));
    errors.push(...fields(parameters, `${path}.parameterSnapshot`, { reactionTemplateVersion: "positive", standardCurveVersion: "positive", nitriteCurveVersion: "positive", nitriteCurveSlope: "number", nitriteCurveIntercept: "number", nitriteCurveR2: "nullableNumber", nitriteCurveValidMin: "nullableNumber", nitriteCurveValidMax: "nullableNumber" }));
    errors.push(...enums(parameters, `${path}.parameterSnapshot`, { reactionTemplateProduct: ["ammonia", "oxime"], reactionTemplateSignalType: signalTypes, standardCurveType: curveTypes }));
    for (const key of ["standardCurveSnapshot", "nitriteCurveSnapshot"]) if (parameters[key] !== undefined) errors.push(...validateCurveSnapshot(parameters[key], `${path}.parameterSnapshot.${key}`));
    if (object(parameters.template) && parameters.template.id !== value.reactionTemplateId && value.reactionTemplateId !== undefined) errors.push(`${path}.parameterSnapshot.template.id 与记录不匹配`);
    if (parameters.additionalAnalyteSnapshots !== undefined && !Array.isArray(parameters.additionalAnalyteSnapshots)) errors.push(`${path}.parameterSnapshot.additionalAnalyteSnapshots 必须是数组`);
    const secondary = [...(Array.isArray(parameters.additionalAnalyteSnapshots) ? parameters.additionalAnalyteSnapshots : []), ...(parameters.nitriteByproductSnapshot !== undefined ? [parameters.nitriteByproductSnapshot] : [])];
    secondary.forEach((item, index) => {
      const subPath = `${path}.parameterSnapshot.secondary[${index}]`;
      if (!object(item)) { errors.push(`${subPath} 必须是对象`); return; }
      errors.push(...fields(item, subPath, { enabled: "boolean", electronNumber: "positive", dilutionFactor: "positive", faradayConstant: "positive", formulaVersion: "string", standardCurveSlope: "number", standardCurveIntercept: "number", standardCurveR2: "nullableNumber" }, ["enabled", "electronNumber", "dilutionFactor", "faradayConstant", "formulaVersion"]));
      if (item === parameters.nitriteByproductSnapshot && item.electronNumber !== 2) errors.push(`${subPath}.electronNumber 必须为 2`);
      if (item.standardCurveSnapshot !== undefined) errors.push(...validateCurveSnapshot(item.standardCurveSnapshot, `${subPath}.standardCurveSnapshot`));
    });
  }
  if (value.sourceSnapshot !== undefined) {
    if (!object(value.sourceSnapshot)) errors.push(`${path}.sourceSnapshot 必须是对象`);
    else errors.push(...fields(value.sourceSnapshot, `${path}.sourceSnapshot`, { sourceId: "string", title: "string", citation: "string", capturedAt: "date", createdAt: "date" }, ["capturedAt"]), ...enums(value.sourceSnapshot, `${path}.sourceSnapshot`, { type: ["experiment-record"] }));
  }
  for (const key of ["provenance", "creationProvenance", "calculationProvenance"]) {
    const provenance = value[key];
    if (provenance === undefined) continue;
    if (!object(provenance)) errors.push(`${path}.${key} 必须是对象`);
    else errors.push(...fields(provenance, `${path}.${key}`, { appVersion: "string", recordSchemaVersion: "positive", snapshotVersion: "positive", calculationVersion: "string", formulaVersion: "string" }, ["appVersion", "recordSchemaVersion", "snapshotVersion", "calculationVersion", "formulaVersion"]));
  }
  const snapshot = value.calculationSnapshot;
  if (object(snapshot) && object(snapshot.inputs) && !samePulse(value.pulseConfig, snapshot.inputs.pulseConfig)) errors.push(`${path}.pulseConfig 与计算输入快照不一致`);
  if (snapshot !== undefined) {
    if (!object(snapshot)) errors.push(`${path}.calculationSnapshot 必须是对象`);
    else {
      errors.push(...fields(snapshot, `${path}.calculationSnapshot`, { schemaVersion: "positive", calculatedAt: "date" }, ["schemaVersion", "calculatedAt"]));
      errors.push(...validateInput(snapshot.inputs, `${path}.calculationSnapshot.inputs`));
      if (!object(snapshot.reaction) || snapshot.reaction.templateId !== value.reactionTemplateId || !["ammonia", "oxime"].includes(String(snapshot.reaction.product))) errors.push(`${path}.calculationSnapshot.reaction 无效`);
      if (!object(snapshot.formula) || snapshot.formula.id !== "electrocatalysis-core" || typeof snapshot.formula.version !== "string") errors.push(`${path}.calculationSnapshot.formula 无效`);
      if (!object(snapshot.parameters)) errors.push(`${path}.calculationSnapshot.parameters 无效`);
      else errors.push(...validateRecordNested({ parameterSnapshot: snapshot.parameters }, `${path}.calculationSnapshot`, validateTemplate, validateCurve));
      if (!object(snapshot.outputs)) errors.push(`${path}.calculationSnapshot.outputs 无效`);
      else errors.push(...validateStoredOutputs(snapshot.outputs, `${path}.calculationSnapshot.outputs`));
    }
  }
  return errors;
}
