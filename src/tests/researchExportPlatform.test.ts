import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ native: vi.fn(), write: vi.fn(), remove: vi.fn(), share: vi.fn() }));
vi.mock("@/src/platform/runtime", () => ({ isNativeRuntime: mocks.native }));
vi.mock("@capacitor/filesystem", () => ({ Directory: { Cache: "CACHE" }, Filesystem: { writeFile: mocks.write, deleteFile: mocks.remove } }));
vi.mock("@capacitor/share", () => ({ Share: { share: mocks.share } }));
import { saveOrShareFile } from "@/src/platform/fileExport";
const bytes = new Uint8Array([0x50, 0x4b, 0, 255, 128, 1, 2, 3]);
const params = () => ({ filename: "fixture.xlsx", content: new Blob([bytes]), mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
describe("Research XLSX existing platform binary delivery", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.native.mockReturnValue(true); mocks.write.mockResolvedValue({ uri: "cache://fixture.xlsx" }); mocks.remove.mockResolvedValue({}); mocks.share.mockResolvedValue({}); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it("writes exact XLSX bytes as base64 to Android Cache, shares URI, then removes only that cache file", async () => {
    expect(await saveOrShareFile(params())).toBe("shared");
    expect(mocks.write).toHaveBeenCalledExactlyOnceWith({ path: "fixture.xlsx", data: Buffer.from(bytes).toString("base64"), directory: "CACHE", recursive: true });
    expect(mocks.share).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ url: "cache://fixture.xlsx" }));
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith({ path: "fixture.xlsx", directory: "CACHE" });
  });
  it("cancellation still removes only the temporary file and propagates the failure", async () => {
    mocks.share.mockRejectedValue(Error("cancelled"));
    await expect(saveOrShareFile(params())).rejects.toThrow("cancelled");
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith({ path: "fixture.xlsx", directory: "CACHE" });
  });
  it("write failure does not share or delete an unrelated path", async () => {
    mocks.write.mockRejectedValue(Error("disk full"));
    await expect(saveOrShareFile(params())).rejects.toThrow("disk full");
    expect(mocks.share).not.toHaveBeenCalled(); expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("Web delivers a Blob URL with .xlsx, without native APIs or changing bytes", async () => {
    mocks.native.mockReturnValue(false);
    const anchor = { href: "", download: "", click: vi.fn() }, create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:fixture"), revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.stubGlobal("document", { createElement: () => anchor });
    const input = params(); expect(await saveOrShareFile(input)).toBe("downloaded");
    expect(create).toHaveBeenCalledExactlyOnceWith(input.content);
    expect(anchor.download).toBe("fixture.xlsx"); expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:fixture"); expect(mocks.write).not.toHaveBeenCalled();
  });
});
