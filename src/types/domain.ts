export type SignalType = "absorbance" | "nmrRatio";
export type ProductType = "ammonia" | "oxime";
export type ThemeMode = "system" | "light" | "dark";
export type RecordStatus = "normal" | "needsReview";

export type AnomalyFlag =
  | "FE_OVER_100"
  | "FE_NEGATIVE"
  | "NEGATIVE_CONCENTRATION"
  | "SIGNAL_OUT_OF_RANGE"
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
  signalValue: number | null;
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

export interface ExperimentRecord {
  id: string;
  reactionTemplateId: string;
  reactionTemplateName: string;
  catalystName: string;
  potentialV: number;
  durationSeconds: number;
  chargeC: number;
  signalValue: number;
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
  signalValue: number | null;
  updatedAt: string;
}

export interface ExperimentRevision {
  id: string;
  experimentId: string;
  previousData: ExperimentRecord;
  newData: ExperimentRecord;
  changedAt: string;
}
