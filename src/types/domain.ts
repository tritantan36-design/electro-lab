export type SignalType = "absorbance" | "nmrRatio";
export type ProductType = "ammonia" | "oxime";
export type ThemeMode = "system" | "light" | "dark";
export type RecordStatus = "normal" | "needsReview";

export type AnomalyFlag =
  | "FE_OVER_100"
  | "FE_NEGATIVE"
  | "NEGATIVE_CONCENTRATION"
  | "SIGNAL_OUT_OF_RANGE"
  | "RSD_OVER_THRESHOLD"
  | "PARALLEL_VARIATION"
  | "YIELD_HIGH"
  | "INVALID_RESULT";

export interface StandardCurve {
  id: string;
  name: string;
  analyte: string;
  signalType: SignalType;
  slope: number;
  intercept: number;
  concentrationUnit: string;
  validMin?: number;
  validMax?: number;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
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
  molecularWeight?: number;
  voltageReference: string;
  yieldUnit: string;
  concentrationUnit: string;
  decimalPlaces: number;
  replicateRsdWarningPercent?: number;
  isElectronNumberLocked: boolean;
  version: number;
  accentColor: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExperimentInput {
  reactionTemplateId: string;
  catalystName: string;
  potentialV: number | null;
  durationSeconds: number | null;
  chargeC: number | null;
  signalValues?: Array<number | null>;
  signalValue?: number | null;
}

export interface ParameterSnapshot {
  template: ReactionTemplate;
  standardCurve: StandardCurve;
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

export interface ExperimentRecord {
  id: string;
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
  signalType: SignalType;
  createdAt: string;
  updatedAt: string;
  status: RecordStatus;
  anomalyFlags: AnomalyFlag[];
  anomalyNote?: string;
  deletedAt?: string | null;
  inputSnapshot: ExperimentInput;
  parameterSnapshot: ParameterSnapshot;
  resultSnapshot: CalculationResult;
  revisionCount: number;
}

export interface ExperimentDraft {
  id: string;
  reactionTemplateId: string;
  catalystName: string;
  potentialV: number | null;
  durationSeconds: number | null;
  chargeC: number | null;
  signalValues?: Array<number | null>;
  signalValue?: number | null;
  updatedAt: string;
}

export interface ExperimentRevision {
  id: string;
  experimentId: string;
  previousData: ExperimentRecord;
  newData: ExperimentRecord;
  changedAt: string;
}
