package cn.minc.electrocatalysislab;

import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

public class MainActivity extends BridgeActivity {
  private static final String PREFS_NAME = "native_asset_migration";
  private static final String LAST_CLEARED_VERSION_CODE = "last_cleared_version_code";
  private static final int READY_CHECK_ATTEMPTS = 20;
  private static final long READY_CHECK_DELAY_MS = 100L;
  private static final long MIGRATION_TIMEOUT_MS = 5000L;
  private AndroidImeViewport imeViewport;
  private SharedPreferences migrationPreferences;
  private long installedVersionCode;
  private String migrationToken;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    // One application-owned provider: full-size WebView, persistent system safe area,
    // and a separate IME occlusion channel. SystemBars inset handling is disabled.
    imeViewport = new AndroidImeViewport(this);
    imeViewport.start();
    migrationPreferences = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
    installedVersionCode = readInstalledVersionCode();
    if (installedVersionCode >= 0
        && migrationPreferences.getLong(LAST_CLEARED_VERSION_CODE, -1L) != installedVersionCode) {
      clearStaleWebAssetsAfterPageIsReady(READY_CHECK_ATTEMPTS);
    }
  }

  @Override
  public void onDestroy() {
    migrationToken = null;
    if (imeViewport != null) imeViewport.stop();
    super.onDestroy();
  }

  private long readInstalledVersionCode() {
    try {
      PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
      return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? info.getLongVersionCode() : info.versionCode;
    } catch (Exception ignored) { return -1L; }
  }

  private void clearStaleWebAssetsAfterPageIsReady(final int attemptsRemaining) {
    final WebView webView = getBridge().getWebView();
    if (webView == null || isFinishing() || isDestroyed()) return;
    webView.postDelayed(() -> webView.evaluateJavascript("document.readyState", readyState -> {
      if (isFinishing() || isDestroyed()) return;
      if (!"\"complete\"".equals(readyState) && !"\"interactive\"".equals(readyState)) {
        if (attemptsRemaining > 0) clearStaleWebAssetsAfterPageIsReady(attemptsRemaining - 1);
        return; // Not ready: no marker, no blocking of app startup.
      }
      beginCacheMigration(webView);
    }), READY_CHECK_DELAY_MS);
  }

  private void beginCacheMigration(WebView webView) {
    final String token = UUID.randomUUID().toString();
    final long started = SystemClock.elapsedRealtime();
    migrationToken = token;
    try {
      StringBuilder script = new StringBuilder();
      try (BufferedReader reader = new BufferedReader(new InputStreamReader(
          getAssets().open("native-cache-cleanup.js"), StandardCharsets.UTF_8))) {
        String line;
        while ((line = reader.readLine()) != null) script.append(line).append('\n');
      }
      // WebView resource cache only. No IndexedDB/localStorage/business data removal.
      webView.clearCache(true);
      webView.postDelayed(() -> {
        if (token.equals(migrationToken)) {
          migrationToken = null;
          Log.w("ElectroLab", "Native cache migration timed out; next startup will retry");
        }
      }, MIGRATION_TIMEOUT_MS);
      webView.evaluateJavascript(script.toString().replace("__ELECTRO_LAB_MIGRATION_TOKEN__", "\"" + token + "\""),
          ignored -> pollCacheMigration(webView, token, started));
    } catch (Exception error) {
      migrationToken = null;
      Log.w("ElectroLab", "Native cache migration not completed; next startup will retry", error);
    }
  }

  private void pollCacheMigration(WebView webView, String token, long started) {
    if (!token.equals(migrationToken) || isFinishing() || isDestroyed()) return;
    String query = "typeof window.__electroLabCacheMigrationResult === 'function' ? "
        + "window.__electroLabCacheMigrationResult('" + token + "') : 'pending'";
    webView.evaluateJavascript(query, value -> {
      if (!token.equals(migrationToken) || isFinishing() || isDestroyed()) return;
      NativeCacheMigrationResult.Outcome outcome = NativeCacheMigrationResult.parse(
          value, SystemClock.elapsedRealtime() - started >= MIGRATION_TIMEOUT_MS);
      if (outcome == NativeCacheMigrationResult.Outcome.PENDING) {
        webView.postDelayed(() -> pollCacheMigration(webView, token, started), READY_CHECK_DELAY_MS);
        return;
      }
      migrationToken = null;
      if (outcome == NativeCacheMigrationResult.Outcome.SUCCESS) {
        // Only a token-matched, completed JS cleanup acknowledgement reaches this marker.
        migrationPreferences.edit().putLong(LAST_CLEARED_VERSION_CODE, installedVersionCode).apply();
        webView.reload(); // App viewport provider reinjects insets on page commit.
      } else {
        Log.w("ElectroLab", "Native cache migration failed; next startup will retry");
      }
    });
  }
}
