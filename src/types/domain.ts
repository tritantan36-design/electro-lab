export type SignalType = "absorbance" | "nmrRatio";
export type ProductType = "ammonia" | "oxime";
export type ThemeMode = "system" | "light" | "dark";
export type RecordStatus = "normal" | "needsReview";
export type StandardCurveType = "ammonia" | "nitrite" | "oxime";
export type OximeNmrPeak = "1.35" | "1.95";
export type CurveQualityStatus = "good" | "warning" | "insufficient" | "invalid";
export type StandardCurveSourceType = "manual" | "fitted";
export type StandardCurveStatus = "draft" | "active" | "archived";
export type AdditionalAnalyteType = "ammonia";

export type AnomalyFlag =
  | "FE_OVER_100"
  | "FE_NEGATIVE"
  | "NEGATIVE_CONCENTRATION"
  | "SIGNAL_OUT_OF_RANGE"
  | "RSD_OVER_THRESHOLD"
  | "PARALLEL_VARIATION"
  | "YIELD_HIGH"
  | "INVALID_RESULT"
  | "NO2_CURVE_MISSING"
  | "NO2_CURVE_INVALID"
  | "NO2_SIGNAL_OUT_OF_RANGE"
  | "NO2_NEGATIVE_CONCENTRATION"
  | "NO2_HIGH_DETECTION_RSD"
  | "NO2_FE_ABOVE_100"
  | "TOTAL_FE_ABOVE_100"
  | "NO2_UNIT_UNSUPPORTED";

export interface StandardCurve {
  id: string;
  type?: StandardCurveType;
  sourceType?: StandardCurveSourceType;
  status?: StandardCurveStatus;
  name: string;
  analyte: string;
  signalType: SignalType;
  oximeNmrPeak?: OximeNmrPeak;
  signalUnit?: string;
  slope: number;
  intercept: number;
  rSquared?: number | null;
  residualSumOfSquares?: number | null;
  residualVariance?: number | null;
  regressionStandardError?: number | null;
  maxAbsoluteResidual?: number | null;
  maxRelativeResidualPercent?: number | null;
  residuals?: StandardCurveResidual[];
  concentrationUnit: string;
  points?: StandardCurvePoint[];
  includesBlank?: boolean;
  pointCount?: number;
  qualityStatus?: CurveQualityStatus;
  qualityFlags?: string[];
  validMin?: number;
  validMax?: number;
  parentCurveId?: string;
  supersededByCurveId?: string;
  isDefault?: boolean;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  establishedAt?: string;
  usedByRecordCount?: number;
  note?: string;
}

export interface StandardCurvePoint {
  id: string;
  concentration: number;
  signal: number;
  isBlank?: boolean;
}

export interface StandardCurveResidual {
  pointId: string;
  concentration: number;
  measuredSignal: number;
  fittedSignal: number;
  residual: number;
  relativeResidualPercent: number | null;
}

export interface ReactionTemplate {
  id: string;
  name: string;
  shortName: string;
  substrate: "NO3-" | "NO2-";
  product: ProductType;
  signalType: SignalType;
  electronNumber: number;
  standardCurveId: string;
  electrolyteVolumeMl: number;
  electrodeAreaCm2: number;
  dilutionFactor: number;
  nitriteByproductDilutionFactor?: number;
  molecularWeight?: number;
  voltageReference: string;
  yieldUnit: string;
  concentrationUnit: string;
  decimalPlaces: number;
  replicateRsdWarningPercent?: number;
  parallelFeAllowedDeviation?: number;
  isElectronNumberLocked: boolean;
  version: number;
  accentColor: string;
  createdAt: string;
  updatedAt: string;
}

export interface PulseConfig {
  reductionPotentialV: number;
  reductionDurationS: number;
  recoveryPotentialV: number;
  recoveryDurationS: number;
}

export interface ExperimentInput {
  pulseConfig?: PulseConfig;
  testNote?: string;
  reactionTemplateId: string;
  /** Optional for legacy compatibility; all newly saved records receive an explicit mode. */
  testMode?: ExperimentTestMode;
  standardCurveId?: string;
  nitriteByproduct?: NitriteByproductInput;
  additionalAnalytes?: AdditionalAnalyteInput[];
  catalystName: string;
  potentialV: number | null;
  durationSeconds: number | null;
  chargeC: number | null;
  signalValues?: Array<number | null>;
  signalValue?: number | null;
  sourceExperimentId?: string;
  parameterOverrides?: ExperimentParameterOverrides;
  experimentalConditions?: ExperimentalConditions;
}

export interface ExperimentalConditions {
  /** Free-text experimental metadata. It is not parsed or used by calculations. */
  electrolyte?: string;
}

export type ExperimentTestMode = "constant_time" | "constant_charge";

export interface ExperimentParameterOverrides {
  dilutionFactor?: number;
  electrolyteVolumeMl?: number;
  electrodeAreaCm2?: number;
  voltageReference?: string;
  nitriteByproductDilutionFactor?: number;
  replicateRsdWarningPercent?: number;
}

export interface ParameterSnapshot {
  template: ReactionTemplate;
  standardCurve: StandardCurve;
  standardCurveSnapshot?: StandardCurveSnapshot;
  nitriteCurveSnapshot?: StandardCurveSnapshot;
  nitriteByproductSnapshot?: NitriteByproductParameterSnapshot;
  additionalAnalyteSnapshots?: AdditionalAnalyteParameterSnapshot[];
  reactionTemplateId?: string;
  reactionTemplateName?: string;
  reactionTemplateShortName?: string;
  reactionTemplateVersion?: number;
  reactionTemplateProduct?: ProductType;
  reactionTemplateSignalType?: SignalType;
  standardCurveId?: string;
  standardCurveName?: string;
  standardCurveType?: StandardCurveType;
  standardCurveVersion?: number;
  standardCurveSlope?: number;
  standardCurveIntercept?: number;
  standardCurveR2?: number | null;
  standardCurveValidMin?: number | null;
  standardCurveValidMax?: number | null;
  standardCurveConcentrationUnit?: string;
  standardCurveSignalUnit?: string;
  electronNumber?: number;
  dilutionFactor?: number;
  electrolyteVolumeMl?: number;
  electrodeAreaCm2?: number;
  molecularWeight?: number;
  voltageReference?: string;
  faradayConstant?: number;
  formulaVersion?: string;
  appVersion?: string;
  concentrationUnit?: string;
  yieldUnit?: string;
  calculatedAt?: string;
  nitriteCurveId?: string;
  nitriteCurveName?: string;
  nitriteCurveVersion?: number;
  nitriteCurveSlope?: number;
  nitriteCurveIntercept?: number;
  nitriteCurveR2?: number | null;
  nitriteCurveValidMin?: number | null;
  nitriteCurveValidMax?: number | null;
  nitriteDilutionFactor?: number;
}

export interface StandardCurveSnapshot {
  standardCurveId: string;
  standardCurveName: string;
  standardCurveType: StandardCurveType;
  oximeNmrPeak?: OximeNmrPeak;
  standardCurveVersion: number;
  standardCurveSlope: number;
  standardCurveIntercept: number;
  standardCurveR2: number | null;
  standardCurveResidualVariance: number | null;
  standardCurveValidMin: number | null;
  standardCurveValidMax: number | null;
  standardCurveConcentrationUnit: string;
  standardCurveSignalUnit: string;
  standardCurveEquationConvention: "signal = slope * concentration + intercept";
  standardCurvePointCount: number;
}

export interface CalculationResult {
  concentration: number;
  concentrationUnit: string;
  amountLabel: string;
  amount: number;
  amountUnit: string;
  theoreticalChargeC: number;
  faradaicEfficiencyPercent: number;
  yieldRate: number;
  yieldUnit: string;
  anomalyFlags: AnomalyFlag[];
}

export type NitriteConcentrationUnit = "mg-N/L" | "mg-NO2/L" | "mg-NO₂⁻/L" | "mmol/L";

export interface NitriteByproductInput {
  enabled: boolean;
  signalValues?: Array<number | null>;
  signalValue?: number | null;
  dilutionFactor?: number | null;
  standardCurveId?: string;
}

export interface NitriteByproductReplicateResult {
  index: number;
  signalValue: number;
  curveConcentration: number;
  concentration: number;
  concentrationUnit: string;
  amountMol: number;
  amountMicromol: number;
  amountMassMg: number | null;
  amountMassUnit: string | null;
  theoreticalChargeC: number;
  faradaicEfficiencyPercent: number;
  yieldRate: number;
  yieldUnit: string;
}

export interface NitriteByproductSummary {
  replicateCount: number;
  concentrationMean: number;
  concentrationSD: number | null;
  amountMolMean: number;
  amountMicromolMean: number;
  amountMassMgMean: number | null;
  amountMassUnit: string | null;
  theoreticalChargeCMean: number;
  faradaicEfficiencyMean: number;
  faradaicEfficiencySD: number | null;
  yieldRateMean: number;
  yieldRateSD: number | null;
  yieldUnit: string;
  detectedProductsTotalFE: number | null;
  concentrationUnit: string;
}

export interface NitriteByproductResult {
  enabled: boolean;
  signalValues: number[];
  signalStatistics?: SignalStatistics;
  dilutionFactor: number;
  electronNumber: 2;
  standardCurveId?: string;
  standardCurveSnapshot?: StandardCurveSnapshot;
  replicateResults?: NitriteByproductReplicateResult[];
  resultSummary?: NitriteByproductSummary;
  anomalies?: AnomalyFlag[];
  errorMessage?: string;
}

export interface NitriteByproductParameterSnapshot {
  enabled: boolean;
  electronNumber: 2;
  dilutionFactor: number;
  standardCurveId?: string;
  standardCurveName?: string;
  standardCurveVersion?: number;
  standardCurveSlope?: number;
  standardCurveIntercept?: number;
  standardCurveR2?: number | null;
  standardCurveValidMin?: number | null;
  standardCurveValidMax?: number | null;
  concentrationUnit?: string;
  signalUnit?: string;
  faradayConstant: number;
  formulaVersion: string;
}

export interface AdditionalAnalyteInput {
  analyte: AdditionalAnalyteType;
  enabled: boolean;
  signalValues?: Array<number | null>;
  signalValue?: number | null;
  dilutionFactor?: number | null;
  standardCurveId?: string;
}

export interface AdditionalAnalyteResult {
  analyte: AdditionalAnalyteType;
  enabled: boolean;
  signalValues: number[];
  signalStatistics: SignalStatistics;
  dilutionFactor: number;
  electronNumber: number;
  standardCurveId?: string;
  standardCurveSnapshot?: StandardCurveSnapshot;
  replicateResults?: ReplicateResult[];
  resultSummary?: ResultSummary;
  result?: CalculationResult;
  anomalies: AnomalyFlag[];
  errorMessage?: string;
}

export interface AdditionalAnalyteParameterSnapshot {
  analyte: AdditionalAnalyteType;
  enabled: boolean;
  electronNumber: number;
  dilutionFactor: number;
  standardCurveId?: string;
  standardCurveName?: string;
  standardCurveSnapshot?: StandardCurveSnapshot;
  faradayConstant: number;
  formulaVersion: string;
}

export interface SignalStatistics {
  count: number;
  mean: number | null;
  sd: number | null;
  rsdPercent: number | null;
}

export interface ReplicateResult {
  index: number;
  signalValue: number;
  result: CalculationResult;
}

export interface ResultSummary {
  replicateCount: number;
  concentrationMean: number;
  concentrationSD: number | null;
  faradaicEfficiencyMean: number;
  faradaicEfficiencySD: number | null;
  yieldRateMean: number;
  yieldRateSD: number | null;
  amountMean: number;
  amountSD: number | null;
  theoreticalChargeMean: number;
  theoreticalChargeSD: number | null;
  concentrationUnit: string;
  yieldUnit: string;
  amountLabel: string;
  amountUnit: string;
}

export interface SourceSnapshot {
  sourceId?: string;
  title?: string;
  type?: "experiment-record";
  citation?: string;
  createdAt?: string;
  capturedAt: string;
}

export interface CalculationSnapshot {
  schemaVersion: number;
  calculatedAt: string;
  reaction: {
    templateId: string;
    name: string;
    shortName: string;
    product: ProductType;
  };
  formula: {
    id: "electrocatalysis-core";
    version: string;
  };
  inputs: ExperimentInput;
  outputs: {
    primaryResult?: CalculationResult | null;
    primarySummary?: ResultSummary;
    nitriteByproduct?: NitriteByproductResult;
    additionalAnalytes?: AdditionalAnalyteResult[];
  };
  parameters: ParameterSnapshot;
  sourceSnapshot?: SourceSnapshot;
}

export interface ExperimentProvenance {
  appVersion: string;
  recordSchemaVersion: number;
  snapshotVersion: number;
  calculationVersion: string;
  formulaVersion: string;
}

export interface ExperimentRecord {
  pulseConfig?: PulseConfig;
  testNote?: string;
  id: string;
  /** Stable, human-readable identifier assigned once when a new record is persisted. */
  experimentId?: string;
  experimentalConditions?: ExperimentalConditions;
  /** Missing on legacy records; never backfilled during migration. */
  testMode?: ExperimentTestMode;
  reactionTemplateId: string;
  reactionTemplateName: string;
  catalystName: string;
  potentialV: number;
  durationSeconds: number;
  chargeC: number;
  signalValues?: number[];
  signalValue?: number;
  signalStatistics?: SignalStatistics;
  replicateResults?: ReplicateResult[];
  resultSummary?: ResultSummary;
  nitriteByproduct?: NitriteByproductResult;
  additionalAnalytes?: AdditionalAnalyteResult[];
  parallelGroupId?: string | null;
  parallelGroupLabel?: string | null;
  parallelIndex?: number | null;
  signalType: SignalType;
  createdAt: string;
  updatedAt: string;
  status: RecordStatus;
  anomalyFlags: AnomalyFlag[];
  anomalyNote?: string;
  deletedAt?: string | null;
  inputSnapshot: ExperimentInput;
  parameterSnapshot: ParameterSnapshot;
  resultSnapshot?: CalculationResult | null;
  /** Complete immutable calculation contract for records created by snapshot-aware app versions. */
  calculationSnapshot?: CalculationSnapshot;
  /** Original creation provenance. Older records may only have the legacy `provenance` field. */
  creationProvenance?: ExperimentProvenance;
  /** Version provenance for the result currently stored on this record; absent on legacy snapshots. */
  calculationProvenance?: ExperimentProvenance;
  /** @deprecated Legacy alias for creation provenance; absent provenance is valid legacy state. */
  provenance?: ExperimentProvenance;
  revisionCount: number;
  sourceExperimentId?: string;
  /** Source record when this record was created by modifying an existing experiment. */
  derivedFromRecordId?: string;
  /** Historical identity of the source record, retained even if the live source changes or is deleted. */
  sourceSnapshot?: SourceSnapshot;
}

export interface ExperimentDraft {
  pulseConfig?: PulseConfig;
  testNote?: string;
  id: string;
  reactionTemplateId: string;
  testMode?: ExperimentTestMode;
  standardCurveId?: string;
  nitriteByproduct?: NitriteByproductInput;
  additionalAnalytes?: AdditionalAnalyteInput[];
  catalystName: string;
  potentialV: number | null;
  durationSeconds: number | null;
  chargeC: number | null;
  signalValues?: Array<number | null>;
  signalValue?: number | null;
  updatedAt: string;
  sourceExperimentId?: string;
  parameterOverrides?: ExperimentParameterOverrides;
  experimentalConditions?: ExperimentalConditions;
}

export interface ExperimentRevision {
  /** Local transactional note-use order; absent on historical revisions. */
  noteUseSequence?: number;
  id: string;
  experimentId: string;
  revisionNumber?: number;
  actionType?: "created" | "edited" | "restored" | "imported";
  changedAt: string;
  changeReason?: string;
  changedFields?: string[];
  beforeSnapshot?: ExperimentRecord;
  afterSnapshot?: ExperimentRecord;
  appVersion?: string;
  buildId?: string;
  previousData?: ExperimentRecord;
  newData?: ExperimentRecord;
}
