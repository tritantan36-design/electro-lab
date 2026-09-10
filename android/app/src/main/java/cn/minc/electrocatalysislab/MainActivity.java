package cn.minc.electrocatalysislab;

import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  private static final String PREFS_NAME = "native_asset_migration";
  private static final String LAST_CLEARED_VERSION_CODE = "last_cleared_version_code";
  private static final int READY_CHECK_ATTEMPTS = 20;
  private static final long READY_CHECK_DELAY_MS = 100L;
  private static final long MIGRATION_MARKER_DELAY_MS = 1000L;

  // This script deliberately targets only browser delivery caches. It does not access
  // IndexedDB, localStorage, or any experiment data.
  private static final String CLEAR_STALE_WEB_ASSETS_SCRIPT =
      "void (async function () {"
          + "try {"
          + "if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {"
          + "const registrations = await navigator.serviceWorker.getRegistrations();"
          + "await Promise.all(registrations.map(function (registration) { return registration.unregister(); }));"
          + "}"
          + "if ('caches' in window && caches.keys) {"
          + "const keys = await caches.keys();"
          + "await Promise.all(keys.map(function (key) { return caches.delete(key); }));"
          + "}"
          + "} catch (_) {}"
          + "window.location.replace(window.location.href);"
          + "})();";

  private SharedPreferences migrationPreferences;
  private long installedVersionCode;
  private int currentTopInset;
  private int currentBottomInset;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);

    WebView webView = getBridge().getWebView();
    if (webView != null) {
      bindSystemBarInsets(webView);
    }

    migrationPreferences = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
    installedVersionCode = readInstalledVersionCode();
    if (installedVersionCode >= 0
        && migrationPreferences.getLong(LAST_CLEARED_VERSION_CODE, -1L) != installedVersionCode) {
      clearStaleWebAssetsAfterPageIsReady(READY_CHECK_ATTEMPTS);
    }
  }

  private long readInstalledVersionCode() {
    try {
      PackageInfo packageInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        return packageInfo.getLongVersionCode();
      }
      return packageInfo.versionCode;
    } catch (Exception ignored) {
      return -1L;
    }
  }

  private void clearStaleWebAssetsAfterPageIsReady(final int attemptsRemaining) {
    final WebView webView = getBridge().getWebView();
    if (webView == null) {
      return;
    }

    webView.postDelayed(
        () ->
            webView.evaluateJavascript(
                "document.readyState",
                readyState -> {
                  if ("\"loading\"".equals(readyState) && attemptsRemaining > 0) {
                    clearStaleWebAssetsAfterPageIsReady(attemptsRemaining - 1);
                    return;
                  }

                  // WebView's resource cache is separate from CacheStorage/SW caches.
                  webView.clearCache(true);
                  webView.evaluateJavascript(CLEAR_STALE_WEB_ASSETS_SCRIPT, ignored -> {});
                  // Retrying this migration is safe if the process is interrupted before this marker.
                  webView.postDelayed(
                      () -> {
                        // The cache cleanup reloads the document, so apply the insets again to
                        // the replacement document before recording completion.
                        setWebSafeAreaInsets(webView, currentTopInset, currentBottomInset);
                        migrationPreferences
                            .edit()
                            .putLong(LAST_CLEARED_VERSION_CODE, installedVersionCode)
                            .apply();
                      },
                      MIGRATION_MARKER_DELAY_MS);
                }),
        READY_CHECK_DELAY_MS);
  }

  private void bindSystemBarInsets(final WebView webView) {
    webView.setOnApplyWindowInsetsListener(
        (View view, WindowInsets insets) -> {
          int top = 0;
          int bottom = 0;
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            android.graphics.Insets systemBars = insets.getInsets(WindowInsets.Type.systemBars());
            top = systemBars.top;
            bottom = systemBars.bottom;
          } else {
            top = insets.getSystemWindowInsetTop();
            bottom = insets.getSystemWindowInsetBottom();
          }
          currentTopInset = top;
          currentBottomInset = bottom;
          setWebSafeAreaInsets(webView, top, bottom);
          return insets;
        });
    webView.requestApplyInsets();
  }

  private void setWebSafeAreaInsets(WebView webView, int top, int bottom) {
    String script =
        "(function () {"
            + "var apply = function () { if (!document.documentElement) return; "
            + "document.documentElement.style.setProperty('--native-safe-area-top', '"
            + top
            + "px');"
            + "document.documentElement.style.setProperty('--native-safe-area-bottom', '"
            + bottom
            + "px'); };"
            + "if (document.documentElement) { apply(); }"
            + "else { document.addEventListener('DOMContentLoaded', apply, { once: true }); }"
            + "})();";
    webView.evaluateJavascript(script, ignored -> {});
  }
}
