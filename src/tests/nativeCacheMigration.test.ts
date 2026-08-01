import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true },
}));

describe("native web cache migration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "caches");
  });

  it("unregisters service workers and clears Cache Storage without touching IndexedDB", async () => {
    const storage = {
      values: new Map<string, string>(),
      getItem(key: string) { return this.values.get(key) ?? null; },
      setItem(key: string, value: string) { this.values.set(key, value); },
    };
    const unregister = vi.fn().mockResolvedValue(true);
    const getRegistrations = vi.fn().mockResolvedValue([{ unregister }]);
    const deleteCache = vi.fn().mockResolvedValue(true);
    const cacheKeys = vi.fn().mockResolvedValue(["old-shell"]);
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { serviceWorker: { getRegistrations } },
    });
    Object.defineProperty(globalThis, "caches", {
      configurable: true,
      value: { keys: cacheKeys, delete: deleteCache },
    });
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: storage, caches: globalThis.caches },
    });

    const { runNativeWebCacheMigration } = await import("@/src/mobile/nativeCacheMigration");
    await expect(runNativeWebCacheMigration()).resolves.toBe(true);
    expect(storage.getItem("nativeAssetCacheMigrationVersion")).toBe("1");
    expect(getRegistrations).toHaveBeenCalledOnce();
    expect(unregister).toHaveBeenCalledOnce();
    expect(cacheKeys).toHaveBeenCalledOnce();
    expect(deleteCache).toHaveBeenCalledWith("old-shell");
  });
});
