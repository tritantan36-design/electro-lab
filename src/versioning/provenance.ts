import { APP_VERSION, FORMULA_VERSION } from "@/src/config/appMeta";
import type { ProductType } from "@/src/types/domain";

export const EXPERIMENT_RECORD_SCHEMA_VERSION = 1;
export const EXPERIMENT_SNAPSHOT_VERSION = 1;
export const AMMONIA_CALCULATION_VERSION = "ammonia-v1";
export const OXIME_CALCULATION_VERSION = "oxime-v1";

export function buildExperimentProvenance(product: ProductType) {
  return {
    appVersion: APP_VERSION,
    recordSchemaVersion: EXPERIMENT_RECORD_SCHEMA_VERSION,
    snapshotVersion: EXPERIMENT_SNAPSHOT_VERSION,
    calculationVersion: product === "oxime" ? OXIME_CALCULATION_VERSION : AMMONIA_CALCULATION_VERSION,
    formulaVersion: FORMULA_VERSION,
  };
}
