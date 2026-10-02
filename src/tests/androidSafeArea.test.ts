import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync("app/globals.css", "utf8");
describe("Android remaining-inset ownership", () => {
  it("uses the sole app-provider CSS inset, honoring explicit zero without fixed compensation", () => {
    const android = css.match(/:root\[data-runtime="android"\]\s*\{([^}]*)\}/)![1];
    expect(android).toContain("--app-top-safe-space: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));");
    expect(android).not.toContain("32px");
    expect(android).not.toContain("--native-safe-area-top");
    expect(android).not.toContain("calc(");
    expect(css).toContain("--app-top-safe-space: 32px;"); // Unchanged Web spacing.
  });
  it("selects native layout before initial rendering without UA, brand or version guesses", () => {
    const main = readFileSync("src/mobile/main.tsx", "utf8");
    expect(main.indexOf("document.documentElement.dataset.runtime = getRuntimePlatform()")).toBeLessThan(main.indexOf("createRoot(root)"));
    expect(main).not.toContain("userAgent");
    const config = JSON.parse(readFileSync("capacitor.config.json", "utf8"));
    expect(config.plugins.SystemBars.insetsHandling).toBe("disable");
    expect(readFileSync("android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java", "utf8")).toContain("imeViewport.start()");
  });
  it("keeps one shell top padding and normal shared header spacing across primary and secondary pages", () => {
    expect(css).toMatch(/\.app-shell\s*\{[^}]*padding: var\(--app-top-safe-space\) 16px/);
    const header = css.match(/\.page-header\s*\{([^}]*)\}/)![1];
    expect(header).not.toContain("safe-area");
    expect(header).not.toContain("padding-top");
    expect(header).toContain("margin-top: var(--page-header-top-offset)");
    for (const file of ["src/ui/pages/CalculatePage.tsx", "src/ui/pages/RecordsPage.tsx", "src/ui/pages/InsightsPage.tsx",
      "src/ui/settings/SettingsPageContent.tsx", "src/ui/settings/ElectrolyteTemplatesPage.tsx", "src/ui/settings/shared/SettingsPrimitives.tsx"]) {
      const page = readFileSync(file, "utf8");
      expect(page, file).not.toContain("safe-area-inset-top");
      expect(page, file).not.toContain("--native-safe-area-top");
      expect(page, file).not.toContain("paddingTop:");
    }
  });
});
