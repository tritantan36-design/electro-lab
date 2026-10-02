import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true },
}));

const MIGRATION_KEY = "nativeAssetCacheMigrationVersion";

function createHarness(initialVersion?: string) {
  const values = new Map<string, string>();
  if (initialVersion !== undefined) values.set(MIGRATION_KEY, initialVersion);
  const storage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
  };
  const unregister = vi.fn().mockResolvedValue(true);
  const getRegistrations = vi.fn().mockResolvedValue([{ unregister }]);
  const deleteCache = vi.fn().mockResolvedValue(true);
  const cacheKeys = vi.fn().mockResolvedValue(["old-shell"]);
  const cacheStorage = { keys: cacheKeys, delete: deleteCache };

  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { serviceWorker: { getRegistrations } },
  });
  Object.defineProperty(globalThis, "caches", { configurable: true, value: cacheStorage });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: storage, caches: cacheStorage },
  });

  return { values, storage, unregister, getRegistrations, deleteCache, cacheKeys };
}

async function migrate() {
  const { runNativeWebCacheMigration } = await import("@/src/mobile/nativeCacheMigration");
  return runNativeWebCacheMigration();
}

describe("native web cache migration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "navigator");
    Reflect.deleteProperty(globalThis, "caches");
  });

  it("F06-1: marks success only after cleanup and skips a completed migration", async () => {
    const harness = createHarness();

    await expect(migrate()).resolves.toBe(true);
    expect(harness.values.get(MIGRATION_KEY)).toBe("3");
    expect(harness.getRegistrations).toHaveBeenCalledOnce();
    expect(harness.unregister).toHaveBeenCalledOnce();
    expect(harness.cacheKeys).toHaveBeenCalledOnce();
    expect(harness.deleteCache).toHaveBeenCalledWith("old-shell");

    await expect(migrate()).resolves.toBe(true);
    expect(harness.getRegistrations).toHaveBeenCalledOnce();
    expect(harness.cacheKeys).toHaveBeenCalledOnce();
  });

  it("F06-2: leaves no success marker after service worker failure and retries next startup", async () => {
    const harness = createHarness();
    harness.unregister.mockRejectedValueOnce(new Error("unregister failed"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await expect(migrate()).resolves.toBe(false);
    expect(harness.values.has(MIGRATION_KEY)).toBe(false);
    expect(harness.cacheKeys).not.toHaveBeenCalled();

    await expect(migrate()).resolves.toBe(true);
    expect(harness.unregister).toHaveBeenCalledTimes(2);
    expect(harness.values.get(MIGRATION_KEY)).toBe("3");
  });

  it("F06-3/4: retries a partial cleanup after cache deletion fails", async () => {
    const harness = createHarness();
    harness.deleteCache.mockRejectedValueOnce(new Error("cache deletion failed"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await expect(migrate()).resolves.toBe(false);
    expect(harness.unregister).toHaveBeenCalledOnce();
    expect(harness.values.has(MIGRATION_KEY)).toBe(false);

    await expect(migrate()).resolves.toBe(true);
    expect(harness.unregister).toHaveBeenCalledTimes(2);
    expect(harness.deleteCache).toHaveBeenCalledTimes(2);
    expect(harness.values.get(MIGRATION_KEY)).toBe("3");
  });

  it("F06-5: does not repeat cleanup when the current migration version is already successful", async () => {
    const harness = createHarness("3");

    await expect(migrate()).resolves.toBe(true);
    expect(harness.getRegistrations).not.toHaveBeenCalled();
    expect(harness.cacheKeys).not.toHaveBeenCalled();
  });

  it("F06-6: reruns cleanup and updates an older migration version", async () => {
    const harness = createHarness("2");

    await expect(migrate()).resolves.toBe(true);
    expect(harness.getRegistrations).toHaveBeenCalledOnce();
    expect(harness.cacheKeys).toHaveBeenCalledOnce();
    expect(harness.values.get(MIGRATION_KEY)).toBe("3");
  });
});
