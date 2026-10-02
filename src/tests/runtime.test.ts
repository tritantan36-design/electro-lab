import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const runtimeState = vi.hoisted(() => ({ native: false }));

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => runtimeState.native },
}));

function installBrowser(register: ReturnType<typeof vi.fn>, protocol = "https:", hostname = "example.test") {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location: { protocol, hostname } },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { serviceWorker: { register } },
  });
}

describe("platform runtime startup", () => {
  beforeEach(() => {
    runtimeState.native = false;
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "navigator");
  });

  it("registers the web service worker once even if startup is invoked twice", async () => {
    const register = vi.fn().mockResolvedValue({});
    installBrowser(register);
    const { registerWebServiceWorker } = await import("@/src/platform/runtime");

    registerWebServiceWorker();
    registerWebServiceWorker();

    expect(register).toHaveBeenCalledOnce();
    expect(register).toHaveBeenCalledWith("/sw.js");
  });

  it("allows a later registration attempt after the browser rejects the first one", async () => {
    const register = vi.fn()
      .mockRejectedValueOnce(new Error("registration failed"))
      .mockResolvedValueOnce({});
    installBrowser(register);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { registerWebServiceWorker } = await import("@/src/platform/runtime");

    registerWebServiceWorker();
    await Promise.resolve();
    await Promise.resolve();
    registerWebServiceWorker();

    expect(register).toHaveBeenCalledTimes(2);
  });

  it("does not register on native or insecure non-local web runtimes", async () => {
    const nativeRegister = vi.fn().mockResolvedValue({});
    installBrowser(nativeRegister);
    runtimeState.native = true;
    const nativeRuntime = await import("@/src/platform/runtime");
    nativeRuntime.registerWebServiceWorker();
    expect(nativeRegister).not.toHaveBeenCalled();

    vi.resetModules();
    runtimeState.native = false;
    const insecureRegister = vi.fn().mockResolvedValue({});
    installBrowser(insecureRegister, "http:", "example.test");
    const webRuntime = await import("@/src/platform/runtime");
    webRuntime.registerWebServiceWorker();
    expect(insecureRegister).not.toHaveBeenCalled();
  });
});
