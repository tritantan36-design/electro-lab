import cn.minc.electrocatalysislab.AndroidImeInsets;

public class AndroidImeProbe {
  public static void main(String[] args) {
    System.out.println(AndroidImeInsets.safeBottom(24, 0, false, 1));
    System.out.println(AndroidImeInsets.safeBottom(24, 300, true, 1));
    System.out.println(AndroidImeInsets.safeBottom(72, 900, true, 3));
    System.out.println(AndroidImeInsets.imeBottom(900, true, 3));
    System.out.println(AndroidImeInsets.imeBottom(900, false, 3));
    System.out.println(AndroidImeInsets.css(-1, 3));
    System.out.println(AndroidImeInsets.css(24, 0));
    System.out.println(AndroidImeInsets.safeBottom(0, 300, true, 1));
  }
}
