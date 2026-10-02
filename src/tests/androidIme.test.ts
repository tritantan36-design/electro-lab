import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve, join, dirname, basename } from "node:path";
import { keyboardContentState, contentScrollSpace, focusRevealDelta, parseAndroidImeState, installAndroidKeyboardHandling, type AndroidImeState } from "@/src/platform/androidKeyboard";

const state: AndroidImeState = { protocol: 1, top: 24, right: 0, left: 0, bottom: 24, imeBottom: 0, visible: false, windowHeight: 812 };
describe("Android IME separate content and navigation state", () => {
  it("navigation=24 stays 24 with IME=0 or 300; only visible content shrinks", () => {
    expect(keyboardContentState(state, 812)).toEqual({ safeBottom: 24, imeBottom: 0, visibleBottom: 812 });
    expect(keyboardContentState({ ...state, visible: true, imeBottom: 300 }, 812)).toEqual({ safeBottom: 24, imeBottom: 300, visibleBottom: 512 });
  });
  it("explicit zero remains zero, hide ignores a stale IME inset and zero-height uses measured fallback", () => {
    expect(keyboardContentState({ ...state, bottom: 0, imeBottom: 300 }, 812).safeBottom).toBe(0);
    expect(parseAndroidImeState({ ...state, imeBottom: 300 })?.imeBottom).toBe(0);
    expect(keyboardContentState({ ...state, windowHeight: 0, visible: true, imeBottom: 300 }, 812).visibleBottom).toBe(512);
  });
  it.each([null, {}, { ...state, protocol: 2 }, { ...state, visible: "true" }, { ...state, bottom: -1 }, { ...state, imeBottom: NaN }, { ...state, windowHeight: Infinity }])("invalid native state %j is ignored", (invalid) => {
    expect(parseAndroidImeState(invalid)).toBeNull();
  });
  it("already visible input does not scroll", () => { expect(focusRevealDelta({ top: 100, bottom: 140 }, { top: 24, bottom: 512, keyboardVisible: true })).toBe(0); });
  it("IME-hidden input requests the exact visibility delta, not a device-specific offset", () => { expect(focusRevealDelta({ top: 500, bottom: 544 }, { top: 24, bottom: 512, keyboardVisible: true })).toBe(48); });
  it("closing IME retains only needed content tail, then releases it as user scrolls up", () => {
    expect(contentScrollSpace(0, 476, 812, 1446, 300)).toBe(142);
    expect(contentScrollSpace(0, 300, 812, 1288, 142)).toBe(0);
    expect(contentScrollSpace(300, 0, 812, 1146, 0)).toBe(300);
  });
  it("keyboard hide never requests extra scroll", () => { expect(focusRevealDelta({ top: 500, bottom: 544 }, { top: 24, bottom: 512, keyboardVisible: false })).toBe(0); });
  it("sheet header and oversized textarea use the same reveal helper", () => {
    expect(focusRevealDelta({ top: 40, bottom: 84 }, { top: 100, bottom: 512, keyboardVisible: true })).toBe(-76);
    expect(focusRevealDelta({ top: 120, bottom: 720 }, { top: 100, bottom: 512, keyboardVisible: true })).toBe(4);
  });
  it.each(["web", "ios"])("%s does not install Android keyboard handlers", (platform) => { expect(() => installAndroidKeyboardHandling(platform)()).not.toThrow(); });
});

describe("Compiled app-owned native inset boundary", () => {
  let directory: string;
  let actual: number[];
  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), "electro-lab-ime-"));
    execFileSync("javac", ["-d", directory, "android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeInsets.java", "src/tests/fixtures/AndroidImeProbe.java"]);
    actual = execFileSync("java", ["-cp", directory, "AndroidImeProbe"], { encoding: "utf8" }).trim().split(/\r?\n/).map(Number);
  }, 15000);
  afterAll(() => {
    if (directory && dirname(resolve(directory)) === resolve(tmpdir()) && basename(directory).startsWith("electro-lab-ime-")) rmSync(directory, { recursive: true, force: true });
  });
  it("actual Java helper preserves safe bottom and converts IME separately by density", () => { expect(actual).toEqual([24, 24, 24, 300, 0, 0, 24, 0]); });
  it("native window is full-size, only one provider, without IME parent padding or nav compensation", () => {
    const provider = readFileSync("android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeViewport.java", "utf8");
    const config = JSON.parse(readFileSync("capacitor.config.json", "utf8"));
    expect(config.plugins.SystemBars.insetsHandling).toBe("disable");
    expect(provider).toContain("SOFT_INPUT_ADJUST_NOTHING");
    expect(provider).toContain("setDecorFitsSystemWindows(activity.getWindow(), false)");
    expect(provider).toContain("target.setPadding(0, 0, 0, 0)");
    expect(provider).toContain("getInsetsIgnoringVisibility(WindowInsetsCompat.Type.navigationBars())");
    expect(provider).not.toContain("setPadding(0, 0, 0, ime");
    const css = readFileSync("app/globals.css", "utf8");
    const nav = css.split(".bottom-nav {")[1].split("}")[0];
    expect(nav).not.toMatch(/ime|viewport|keyboard|translateY/i);
    expect(nav).toContain("var(--app-bottom-safe-space)");
    const keyboard = readFileSync("src/platform/androidKeyboard.ts", "utf8");
    expect(keyboard).not.toMatch(/setProperty\(["']--(?:safe-area|app-bottom-safe)/);
    expect(readFileSync("android/app/src/main/AndroidManifest.xml", "utf8")).toContain('android:windowSoftInputMode="adjustNothing"');
  });
});
