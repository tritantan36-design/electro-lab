import { expectTypeOf, it } from "vitest";
import type { useElectroLab } from "@/src/hooks/useElectroLab";
import type { LabApi, CurveEditorProps } from "@/src/ui/settings/calibration/CalibrationUiTypes";

it("accepts the existing owner API but exposes only calibration state and commands", () => {
  expectTypeOf<ReturnType<typeof useElectroLab>>().toExtend<LabApi>();
  expectTypeOf<CurveEditorProps["lab"]>().toEqualTypeOf<LabApi>();
  expectTypeOf<keyof LabApi>().toEqualTypeOf<"curves" | "saveStandardCurve" | "setDefaultStandardCurve" | "curveR2WarningThreshold" | "setCurveR2WarningThreshold">();
  expectTypeOf<Extract<"records" | "restoreBackup" | "deleteExperiment", keyof LabApi>>().toEqualTypeOf<never>();
});
