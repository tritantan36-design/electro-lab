import { beforeEach, describe, expect, it, vi } from "vitest";
import { researchRecord } from "./helpers/researchExportFixture";
const mocks = vi.hoisted(() => ({ read: vi.fn(), generate: vi.fn(), save: vi.fn() }));
vi.mock("@/src/database/repositories/experimentRepository", () => ({ getExperimentRecordsByIds: mocks.read }));
vi.mock("@/src/features/export/researchExportClient", () => ({ recordsToXlsxInWorker: mocks.generate }));
vi.mock("@/src/platform/fileExport", () => ({ saveOrShareFile: mocks.save }));
import { exportSavedRecords } from "@/src/application/experiments/exportRecords";

describe("Research export scope/raw repository/platform boundary", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.generate.mockResolvedValue(new Blob(["fixture"])); mocks.save.mockResolvedValue("downloaded"); });
  it.each(["all", "filtered"] as const)("exports exact %s IDs without a normalized UI fallback", async scope => {
    const raw = researchRecord(); delete raw.replicateResults;
    mocks.read.mockResolvedValue([raw]);
    await exportSavedRecords([raw.id], scope);
    expect(mocks.read).toHaveBeenCalledExactlyOnceWith([raw.id]);
    expect(mocks.generate).toHaveBeenCalledExactlyOnceWith([raw]);
    expect(mocks.generate.mock.calls[0][0][0].replicateResults).toBeUndefined();
    expect(mocks.save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ filename: expect.stringMatching(/\.xlsx$/),
      content: expect.any(Blob), mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  });
  it("does not read/generate/save an empty or duplicate selection", async () => {
    await expect(exportSavedRecords([], "all")).rejects.toThrow("没有可导出");
    await expect(exportSavedRecords(["same", "same"], "all")).rejects.toThrow("重复");
    expect(mocks.read).not.toHaveBeenCalled(); expect(mocks.save).not.toHaveBeenCalled();
  });
  it("fails missing-record scope rather than dropping it or trusting UI compatibility fields", async () => {
    mocks.read.mockResolvedValue([researchRecord(), undefined]);
    await expect(exportSavedRecords(["fixture", "missing"], "filtered")).rejects.toThrow("部分实验已不存在");
    expect(mocks.generate).not.toHaveBeenCalled(); expect(mocks.save).not.toHaveBeenCalled();
  });
  it("does not save an empty/broken workbook after generation fails", async () => {
    mocks.read.mockResolvedValue([researchRecord()]); mocks.generate.mockRejectedValue(Error("generation failed"));
    await expect(exportSavedRecords(["fixture"], "filtered")).rejects.toThrow("generation failed");
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("propagates Android share cancellation/failure without changing storage", async () => {
    mocks.read.mockResolvedValue([researchRecord()]); mocks.save.mockRejectedValue(Error("Share cancelled"));
    await expect(exportSavedRecords(["fixture"], "filtered")).rejects.toThrow("Share cancelled");
    expect(mocks.read).toHaveBeenCalledTimes(1);
  });
});
