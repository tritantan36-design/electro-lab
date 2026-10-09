import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createBackController, resolveBackAction, type BackKind } from "@/src/navigation/backController";

const native = vi.hoisted(() => ({ enabled: false, platform: "web", callback: undefined as undefined | (() => void), remove: vi.fn(), exit: vi.fn(), add: vi.fn() }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native.enabled, getPlatform: () => native.platform } }));
vi.mock("@capacitor/app", () => ({ App: { addListener: native.add, exitApp: native.exit } }));
import { startAndroidBackListener } from "@/src/platform/androidBack";

afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); native.enabled = false; native.platform = "web"; });

describe("Android Back priority", () => {
  it("resolves overlay before editor, secondary and internal state", () => {
    const layers = (["internal", "secondary", "editor", "overlay"] as BackKind[]).map((kind, order) => ({ kind, id: Symbol(), order, close: vi.fn() }));
    expect(resolveBackAction(layers)?.kind).toBe("overlay");
    expect(resolveBackAction(layers.slice(0, 3))?.kind).toBe("editor");
    expect(resolveBackAction(layers.slice(0, 2))?.kind).toBe("secondary");
    expect(resolveBackAction(layers.slice(0, 1))?.kind).toBe("internal");
    expect(resolveBackAction([])).toBeNull();
  });
  it.each(["calculate", "records", "insights", "settings"])("exits at the %s root without forcing Calculate", async () => {
    vi.useFakeTimers();
    const exit = vi.fn().mockResolvedValue(undefined);
    await createBackController().handle(exit);
    expect(exit).toHaveBeenCalledOnce();
  });
  it("closes only the electrolyte selector, leaving its parent active", async () => {
    vi.useFakeTimers();
    const controller = createBackController();
    const parent = vi.fn(), close = vi.fn(), exit = vi.fn();
    controller.register({ kind: "secondary", close: parent });
    controller.register({ kind: "overlay", close });
    await controller.handle(exit);
    expect(close).toHaveBeenCalledOnce();
    expect(parent).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });
  it("consumes confirmation, editor and list separately and blocks rapid repeated Back", async () => {
    vi.useFakeTimers();
    const controller = createBackController();
    const list = vi.fn(), editor = vi.fn(), confirm = vi.fn(), exit = vi.fn();
    controller.register({ kind: "secondary", close: list });
    const removeEditor = controller.register({ kind: "overlay", close: editor });
    const removeConfirm = controller.register({ kind: "overlay", close: confirm });
    await controller.handle(exit);
    await controller.handle(exit);
    expect(confirm).toHaveBeenCalledOnce();
    expect(editor).not.toHaveBeenCalled();
    removeConfirm(); vi.advanceTimersByTime(150);
    await controller.handle(exit);
    expect(editor).toHaveBeenCalledOnce();
    expect(list).not.toHaveBeenCalled();
    removeEditor(); vi.advanceTimersByTime(150);
    await controller.handle(exit);
    expect(list).toHaveBeenCalledOnce();
    expect(exit).not.toHaveBeenCalled();
  });
  it.each(["Advanced Settings", "App Info", "Curve Detail", "Template Editor"])("uses the supplied UI return callback for %s", async () => {
    vi.useFakeTimers();
    const controller = createBackController();
    const back = vi.fn(), exit = vi.fn();
    controller.register({ kind: "secondary", close: back });
    await controller.handle(exit);
    expect(back).toHaveBeenCalledOnce();
    expect(exit).not.toHaveBeenCalled();
  });
  it("does not retain unmounted layers", async () => {
    vi.useFakeTimers();
    const controller = createBackController();
    const close = vi.fn(), exit = vi.fn().mockResolvedValue(undefined);
    controller.register({ kind: "overlay", close })();
    await controller.handle(exit);
    expect(close).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledOnce();
  });
  it("registers UI close/back callbacks at shared boundaries, not native listeners per page", () => {
    expect(readFileSync("src/components/shared/BottomSheet.tsx", "utf8")).toContain('useBackLayer("overlay", onClose)');
    expect(readFileSync("src/ui/settings/shared/SettingsPrimitives.tsx", "utf8")).toContain('useBackLayer(backKind, onBack)');
    expect(readFileSync("src/ui/pages/RecordDetailPage.tsx", "utf8")).toContain('useBackLayer("internal", onBack)');
    const app = readFileSync("src/app/ElectroCatalysisApp.tsx", "utf8");
    expect(app).toContain("useEffect(() => startAndroidBackListener(appBackController.handle), [])");
    const editorSources = ["src/ui/settings/SettingsPageContent.tsx", ...readdirSync("src/ui/settings/calibration").filter(name => name.endsWith(".tsx")).map(name => `src/ui/settings/calibration/${name}`)]
      .map(path => readFileSync(path, "utf8")).join("\n");
    expect((editorSources.match(/const session = useCurveEditorSession/g) ?? [])).toHaveLength(2);
    expect(readFileSync("src/ui/settings/useCurveEditorSession.tsx", "utf8")).toContain('useBackLayer("editor", requestBack)');
  });
});

describe("Android event lifecycle", () => {
  it.each(["web", "ios"])("does not subscribe on %s", (platform) => {
    native.enabled = platform === "ios"; native.platform = platform;
    startAndroidBackListener(vi.fn())();
    expect(native.add).not.toHaveBeenCalled();
  });
  it("subscribes once, delegates exit and removes only its own listener", async () => {
    native.enabled = true; native.platform = "android";
    native.add.mockImplementation((_name, cb) => { native.callback = cb; return Promise.resolve({ remove: native.remove }); });
    native.exit.mockResolvedValue(undefined);
    const back = vi.fn(async (exit: () => Promise<void>) => { await exit(); });
    const dispose = startAndroidBackListener(back);
    await Promise.resolve(); native.callback!(); await Promise.resolve();
    expect(native.add).toHaveBeenCalledOnce();
    expect(back).toHaveBeenCalledOnce(); expect(native.exit).toHaveBeenCalledOnce();
    dispose(); native.callback!();
    expect(native.remove).toHaveBeenCalledOnce(); expect(back).toHaveBeenCalledOnce();
  });
  it("cleans up a registration that resolves after unmount", async () => {
    native.enabled = true; native.platform = "android";
    let resolve!: (handle: { remove: () => void }) => void;
    native.add.mockImplementation(() => new Promise((done) => { resolve = done; }));
    const dispose = startAndroidBackListener(vi.fn());
    dispose(); resolve({ remove: native.remove }); await Promise.resolve();
    expect(native.remove).toHaveBeenCalledOnce();
  });
  it("StrictMode-style remount disposes late old listener and delegates only the live callback", async () => {
    native.enabled = true; native.platform = "android";
    const callbacks: Array<() => void> = [];
    const oldRemove = vi.fn(), liveRemove = vi.fn(), back = vi.fn().mockResolvedValue(undefined);
    let completeOld!: (handle: { remove: () => void }) => void;
    native.add.mockImplementationOnce((_name, callback) => {
      callbacks.push(callback); return new Promise((resolve) => { completeOld = resolve; });
    }).mockImplementationOnce((_name, callback) => {
      callbacks.push(callback); return Promise.resolve({ remove: liveRemove });
    });
    startAndroidBackListener(back)();
    const dispose = startAndroidBackListener(back);
    completeOld({ remove: oldRemove }); await Promise.resolve();
    callbacks[0](); callbacks[1](); await Promise.resolve();
    expect(native.add).toHaveBeenCalledTimes(2); expect(oldRemove).toHaveBeenCalledOnce(); expect(back).toHaveBeenCalledOnce();
    dispose(); callbacks[1](); expect(liveRemove).toHaveBeenCalledOnce(); expect(back).toHaveBeenCalledOnce();
  });
});
