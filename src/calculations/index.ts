import { calculateAmmoniaResult } from "@/src/calculations/ammonia";
import { calculateOximeResult } from "@/src/calculations/oxime";
import type {
  CalculationResult,
  ExperimentInput,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";

function primarySignalValue(input: ExperimentInput): number | null {
  const fromValues = input.signalValues?.find(
    (value): value is number => typeof value === "number" && Number.isFinite(value),
  );
  if (fromValues !== undefined) return fromValues;
  return input.signalValue ?? null;
}

export function calculateExperiment(params: {
  input: ExperimentInput;
  template: ReactionTemplate;
  standardCurve: StandardCurve;
}): CalculationResult | null {
  const { input, template, standardCurve } = params;
  const signalValue = primarySignalValue(input);
  if (signalValue === null || input.chargeC === null || input.durationSeconds === null) {
    return null;
  }

  if (template.product === "ammonia") {
    return calculateAmmoniaResult({
      absorbance: signalValue,
      chargeC: input.chargeC,
      durationSeconds: input.durationSeconds,
      template,
      standardCurve,
    });
  }

  return calculateOximeResult({
    nmrRatio: signalValue,
    chargeC: input.chargeC,
    durationSeconds: input.durationSeconds,
    template,
    standardCurve,
  });
}
