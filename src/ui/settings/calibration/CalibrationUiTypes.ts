import type { useElectroLab } from "@/src/hooks/useElectroLab";
import type { OximeNmrPeak, StandardCurve, StandardCurveType } from "@/src/types/domain";
/** Calibration UI consumes only these commands; state remains owned by useElectroLab. */
export type LabApi = Pick<ReturnType<typeof useElectroLab>,
  "curves" | "saveStandardCurve" | "setDefaultStandardCurve" |
  "curveR2WarningThreshold" | "setCurveR2WarningThreshold">;
export type CurveEditorMode = "new" | "edit" | "copy";
export type CurveEditorSourceMode = "manual" | "fitted";
export interface CalibrationEditorDependencies {
  getTypeHelp: (type: StandardCurveType) => {
    analyte: string;
    signalType: "absorbance" | "nmrRatio";
    unit: string;
    x: string;
    y: string;
    symbol: string;
  };
}
export interface CurveEditorProps {
  lab: LabApi;
  type: StandardCurveType;
  sourceCurve?: StandardCurve;
  mode: CurveEditorMode;
  sourceMode: CurveEditorSourceMode;
  initialOximeNmrPeak?: OximeNmrPeak;
  onBack: () => void;
  onToast: (message: string) => void;
}
export interface CalibrationCreationFlowProps {
  initialType?: StandardCurveType;
  initialPeak?: OximeNmrPeak;
  onComplete: (selection: { type: StandardCurveType; sourceMode: CurveEditorSourceMode; oximeNmrPeak?: OximeNmrPeak }) => void;
  onClose: () => void;
}
