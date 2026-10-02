import type { ElectrolyteTemplateOwnerId } from "@/src/features/experiments/electrolytes";
import type { OximeNmrPeak, StandardCurveType } from "@/src/types/domain";

/** Navigation context only; experiment values stay in the existing Calculate state. */
export type CalculateManagementContext = { source: "calculate"; returnTo: "calculate" } & (
  | { kind: "templates"; reactionId?: string }
  | { kind: "electrolytes"; reactionId: ElectrolyteTemplateOwnerId }
  | { kind: "curves"; analyte: StandardCurveType; peak?: OximeNmrPeak; module: "primary" | "nitrite" | "ammonia" }
);

export function managementReturnTarget(context: CalculateManagementContext): string {
  return context.kind === "curves" ? `curves-${context.module}` : context.kind;
}
