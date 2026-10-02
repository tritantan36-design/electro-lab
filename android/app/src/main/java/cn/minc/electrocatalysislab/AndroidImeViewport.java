package cn.minc.electrocatalysislab;

import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

/** Full-window WebView. Only document/sheet content scrolls around IME occlusion. */
final class AndroidImeViewport {
  private final BridgeActivity activity;
  private View target;
  private WebView webView;
  private String lastState;
  private final View.OnLayoutChangeListener layoutListener = (v, l, t, r, b, ol, ot, or, ob) -> refresh(false);

  AndroidImeViewport(BridgeActivity activity) { this.activity = activity; }

  void start() {
    WindowCompat.setDecorFitsSystemWindows(activity.getWindow(), false);
    activity.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING);
    webView = activity.getBridge().getWebView();
    if (webView == null) return;
    target = (View) webView.getParent();
    target.setPadding(0, 0, 0, 0); // Insets belong to CSS, never parent layout padding.
    ViewCompat.setOnApplyWindowInsetsListener(target, (view, insets) -> {
      publish(insets, false);
      return new WindowInsetsCompat.Builder(insets)
          .setInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(), Insets.NONE)
          .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
          .build();
    });
    webView.addOnLayoutChangeListener(layoutListener);
    activity.getBridge().addWebViewListener(new WebViewListener() {
      @Override public void onPageCommitVisible(WebView view, String url) {
        refresh(true); // Includes cache migration reload and a newly created document.
        if (target != null) ViewCompat.requestApplyInsets(target);
      }
    });
    ViewCompat.requestApplyInsets(target);
  }

  private void refresh(boolean force) {
    if (target == null) return;
    WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(target);
    if (insets != null) publish(insets, force);
  }

  private void publish(WindowInsetsCompat insets, boolean force) {
    if (webView == null || activity.isFinishing() || activity.isDestroyed()) return;
    // Persistent bars must not turn into zero just because IME temporarily covers them.
    Insets bars = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
    Insets navigation = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.navigationBars());
    Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
    boolean visible = insets.isVisible(WindowInsetsCompat.Type.ime());
    float density = activity.getResources().getDisplayMetrics().density;
    float bottom = AndroidImeInsets.safeBottom(Math.max(navigation.bottom, bars.bottom), ime.bottom, visible, density);
    String state = String.format(Locale.US,
        "{\"protocol\":1,\"top\":%.3f,\"right\":%.3f,\"bottom\":%.3f,\"left\":%.3f,\"imeBottom\":%.3f,\"visible\":%s,\"windowHeight\":%.3f}",
        AndroidImeInsets.css(bars.top, density), AndroidImeInsets.css(bars.right, density), bottom,
        AndroidImeInsets.css(bars.left, density), AndroidImeInsets.imeBottom(ime.bottom, visible, density),
        visible ? "true" : "false", AndroidImeInsets.css(webView.getHeight(), density));
    if (!force && state.equals(lastState)) return;
    lastState = state;
    String script = "(()=>{const s=" + state + ";window.__electroLabInsets=s;"
        + "const r=document.documentElement;if(!r)return;"
        + "for(const k of ['top','right','bottom','left'])r.style.setProperty('--safe-area-inset-'+k,s[k]+'px');"
        + "window.dispatchEvent(new CustomEvent('electroLab:ime',{detail:s}));})()";
    webView.evaluateJavascript(script, null);
  }

  void stop() {
    if (webView != null) webView.removeOnLayoutChangeListener(layoutListener);
    if (target != null) ViewCompat.setOnApplyWindowInsetsListener(target, null);
    target = null; webView = null; lastState = null;
  }
}
