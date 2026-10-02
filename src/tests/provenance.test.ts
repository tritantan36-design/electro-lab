import { describe, expect, it } from "vitest";
import { APP_VERSION } from "@/src/config/appMeta";
import { buildExperimentProvenance } from "@/src/versioning/provenance";

describe("experiment provenance", () => {
  it("uses the single app version source and stable calculator identities", () => {
    expect(buildExperimentProvenance("ammonia")).toMatchObject({ appVersion: APP_VERSION, recordSchemaVersion: 1, snapshotVersion: 1, calculationVersion: "ammonia-v1" });
    expect(buildExperimentProvenance("oxime").calculationVersion).toBe("oxime-v1");
  });
});
