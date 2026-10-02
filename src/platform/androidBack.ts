import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import type { PluginListenerHandle } from "@capacitor/core";

/** Platform owns the single event subscription, not UI navigation decisions. */
export function startAndroidBackListener(handleBack: (exit: () => Promise<void>) => Promise<void>) {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return () => undefined;
  let disposed = false;
  let listener: PluginListenerHandle | undefined;
  void App.addListener("backButton", () => {
    if (!disposed) void handleBack(() => App.exitApp()).catch((error) => console.error("Android Back failed", error));
  }).then((handle) => {
    if (disposed) void handle.remove();
    else listener = handle;
  }).catch((error) => console.error("Android Back registration failed", error));
  return () => {
    disposed = true;
    if (listener) void listener.remove();
  };
}
