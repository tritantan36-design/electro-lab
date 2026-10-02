package cn.minc.electrocatalysislab;

/** Pure physical-px to CSS-px boundary; IME never participates in safeBottom. */
public final class AndroidImeInsets {
  private AndroidImeInsets() {}

  public static float css(int physicalPx, float density) {
    float scale = density > 0 && !Float.isInfinite(density) && !Float.isNaN(density) ? density : 1f;
    return Math.max(0, physicalPx) / scale;
  }

  public static float safeBottom(int navigationBottom, int imeBottom, boolean imeVisible, float density) {
    return css(navigationBottom, density);
  }

  public static float imeBottom(int bottom, boolean visible, float density) {
    return visible ? css(bottom, density) : 0f;
  }
}
