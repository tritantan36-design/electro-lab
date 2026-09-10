import { Capacitor } from "@capacitor/core";

const MIGRATION_KEY = "nativeAssetCacheMigrationVersion";
// Bump when a native APK update must invalidate previously installed web assets.
const MIGRATION_VERSION = "3";

export async function runNativeWebCacheMigration(): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || typeof window === "undefined") return true;
  if (window.localStorage.getItem(MIGRATION_KEY) === MIGRATION_VERSION) return true;

  // Write the marker before cleanup so a reload cannot create a loop. This deliberately
  // does not touch IndexedDB, localStorage business keys, or the Android app data store.
  window.localStorage.setItem(MIGRATION_KEY, MIGRATION_VERSION);
  try {
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    if ("caches" in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
    }
  } catch (error) {
    console.warn("Native web cache migration did not fully complete", error);
  }
  return true;
}
