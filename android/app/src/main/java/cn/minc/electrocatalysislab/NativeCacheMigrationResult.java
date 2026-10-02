package cn.minc.electrocatalysislab;

/** evaluateJavascript returns JSON string literals, not an awaited Promise. */
public final class NativeCacheMigrationResult {
  public enum Outcome { SUCCESS, FAILURE, PENDING }
  private NativeCacheMigrationResult() {}
  public static Outcome parse(String value, boolean timedOut) {
    if (timedOut) return Outcome.FAILURE;
    if ("\"success\"".equals(value)) return Outcome.SUCCESS;
    if ("\"pending\"".equals(value)) return Outcome.PENDING;
    return Outcome.FAILURE;
  }
}
