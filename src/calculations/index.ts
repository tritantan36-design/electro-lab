import { calculateAmmoniaResult } from "@/src/calculations/ammonia";
import { calculateOximeResult } from "@/src/calculations/oxime";
import type {
  CalculationResult,
  ExperimentInput,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";

export function calculateExperiment(params: {
  input: ExperimentInput;
  template: ReactionTemplate;
  standardCurve: StandardCurve;
}): CalculationResult | null {
  const { input, template, standardCurve } = params;
  if (
    input.signalValue === null ||
    input.chargeC === null ||
    input.durationSeconds === null
  ) {
    return null;
  }

  if (template.product === "ammonia") {
    return calculateAmmoniaResult({
      absorbance: input.signalValue,
      chargeC: input.chargeC,
      durationSeconds: input.durationSeconds,
      template,
      standardCurve,
    });
  }

  return calculateOximeResult({
    nmrRatio: input.signalValue,
    chargeC: input.chargeC,
    durationSeconds: input.durationSeconds,
    template,
    standardCurve,
  });
}
