/* Native injects a fresh token. Only delivery caches; no business storage access. */
(function (token) {
  window.__electroLabCacheMigration = { protocol: 1, token: token, state: "pending" };
  window.__electroLabCacheMigrationResult = function (expectedToken) {
    var result = window.__electroLabCacheMigration;
    if (!result || result.token !== expectedToken) return "pending";
    if (result.protocol !== 1) return "failure";
    if (result.state === "pending") return "pending";
    if (result.state !== "complete" || typeof result.success !== "boolean") return "failure";
    return result.success ? "success" : "failure";
  };
  void (async function () {
    var success = false;
    try {
      if ("serviceWorker" in navigator) {
        var registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(function (registration) { return registration.unregister(); }));
      }
      if ("caches" in window) {
        var keys = await window.caches.keys();
        await Promise.all(keys.map(function (key) { return window.caches.delete(key); }));
      }
      success = true;
    } catch (error) { console.warn("Native delivery cache cleanup failed", error); }
    // A late completion must not overwrite the result of a newer attempt/document.
    if (window.__electroLabCacheMigration && window.__electroLabCacheMigration.token === token) {
      window.__electroLabCacheMigration = { protocol: 1, token: token, state: "complete", success: success };
    }
  })();
})(__ELECTRO_LAB_MIGRATION_TOKEN__);
