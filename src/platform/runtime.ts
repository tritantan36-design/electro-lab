import { Capacitor } from "@capacitor/core";

export type RuntimePlatform = "web" | "android";
export function isNativeRuntime(): boolean { return Capacitor.isNativePlatform(); }
export function getRuntimePlatform(): RuntimePlatform { return isNativeRuntime() ? "android" : "web"; }
let webServiceWorkerRegistrationRequested = false;

export function registerWebServiceWorker(): void {
  if (isNativeRuntime() || typeof window === "undefined" || typeof navigator === "undefined") return;
  if (webServiceWorkerRegistrationRequested) return;
  const supported = window.location.protocol === "https:" || window.location.hostname === "localhost";
  if (!supported || !("serviceWorker" in navigator)) return;

  webServiceWorkerRegistrationRequested = true;
  void navigator.serviceWorker.register("/sw.js").catch((error) => {
    webServiceWorkerRegistrationRequested = false;
    console.warn("PWA service worker registration failed", error);
  });
}
