import { isNativeRuntime } from "@/src/platform/runtime";

const MIGRATION_KEY = "nativeAssetCacheMigrationVersion";
// Bump when a native APK update must invalidate previously installed web assets.
const MIGRATION_VERSION = "3";

export async function runNativeWebCacheMigration(): Promise<boolean> {
  if (!isNativeRuntime() || typeof window === "undefined") return true;
  try {
    if (window.localStorage.getItem(MIGRATION_KEY) === MIGRATION_VERSION) return true;

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    if ("caches" in window) {
      const cacheNames = await window.caches.keys();
      await Promise.all(cacheNames.map((cacheName) => window.caches.delete(cacheName)));
    }

    // This is a success marker, not an attempt marker. If any cleanup or storage
    // operation fails, the next native startup retries the idempotent cleanup.
    window.localStorage.setItem(MIGRATION_KEY, MIGRATION_VERSION);
    return true;
  } catch (error) {
    console.warn("Native web cache migration did not fully complete", error);
    return false;
  }
}
