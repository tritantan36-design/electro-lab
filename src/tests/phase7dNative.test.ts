import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve, join, dirname, basename } from "node:path";
import { runInNewContext } from "node:vm";

const base = "android/app/src/main/java/cn/minc/electrocatalysislab/";
const nativeScript = readFileSync("android/app/src/main/assets/native-cache-cleanup.js", "utf8");
const activity = readFileSync(`${base}MainActivity.java`, "utf8");
let output: string[];
let directory: string;

describe("Phase 7D compiled Java protocol and disabled SystemBars reference conversion", () => {
  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), "electro-lab-7d-"));
    // Retain the installed (now disabled) SystemBars reference regression for the cause audit.
    // The active app provider is compiled/executed separately in androidIme.test.ts.
    const provider = readFileSync("node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/plugin/SystemBars.java", "utf8");
    const division = provider.match(/float bottomPx\s*=\s*bottom\s*\/\s*density\s*;/)?.[0];
    const cast = provider.match(/\(int\) bottomPx/)?.[0];
    const safeAreaMethod = provider.match(/private Insets calcSafeAreaInsets\(WindowInsetsCompat insets\)\s*\{[\s\S]*?\n    \}/)?.[0].replace("private Insets", "static Insets");
    if (!division || !cast || !safeAreaMethod) throw new Error("Installed SystemBars conversion changed; review actual implementation");
    writeFileSync(join(directory, "NativeCacheMigrationResult.java"), readFileSync(`${base}NativeCacheMigrationResult.java`, "utf8"));
    writeFileSync(join(directory, "NativeProbe.java"), `
      import cn.minc.electrocatalysislab.NativeCacheMigrationResult;
      public class NativeProbe {
        static int css(int bottom, float density) { ${division} return ${cast}; }
        static class Insets {
          int left,top,right,bottom;
          static Insets of(int l,int t,int r,int b) { Insets x=new Insets(); x.left=l;x.top=t;x.right=r;x.bottom=b;return x; }
        }
        static class WindowInsetsCompat {
          boolean keyboard;
          WindowInsetsCompat(boolean shown) { keyboard=shown; }
          Insets getInsets(int types) { if((types & 8)!=0) throw new AssertionError("IME must not enter safe area"); return Insets.of(0,16,0,72); }
          boolean isVisible(int type) { return keyboard; }
          static class Type { static int systemBars(){return 1;} static int displayCutout(){return 2;} static int ime(){return 8;} }
        }
        ${safeAreaMethod}
        public static void main(String[] args) {
          int[] physical = {72,72,72,0,60,61}; float[] density = {1f,2f,3f,3f,2.5f,2.5f};
          for (int i=0;i<physical.length;i++) System.out.println(css(physical[i],density[i]));
          String[] replies = {
            "/success/", "/pending/", "/failure/", "null", "{}", "true", "success", "/true/"
          };
          for (String reply: replies) System.out.println(NativeCacheMigrationResult.parse(reply.replace('/', '"'), false));
          System.out.println(NativeCacheMigrationResult.parse("/success/".replace('/', '"'), true));
          System.out.println(calcSafeAreaInsets(new WindowInsetsCompat(false)).bottom);
          System.out.println(calcSafeAreaInsets(new WindowInsetsCompat(true)).bottom);
        }
      }`);
    execFileSync("javac", ["-d", directory, join(directory, "NativeCacheMigrationResult.java"), join(directory, "NativeProbe.java")]);
    output = execFileSync("java", ["-cp", directory, "NativeProbe"], { encoding: "utf8" }).trim().split(/\r?\n/);
  }, 15000);
  afterAll(() => {
    // Only our validated generated temporary directory, never a broad root.
    if (directory && dirname(resolve(directory)) === resolve(tmpdir()) && basename(directory).startsWith("electro-lab-7d-")) rmSync(directory, { recursive: true, force: true });
  });
  it.each([[0,72],[1,36],[2,24],[3,0],[4,24],[5,24]])("installed native provider sample %s converts to %s CSS px", (index, expected) => { expect(Number(output[index])).toBe(expected); });
  it("native parser accepts only explicit success, denies malformed/failure/timeout", () => {
    expect(output.slice(6, 15)).toEqual(["SUCCESS", "PENDING", "FAILURE", "FAILURE", "FAILURE", "FAILURE", "FAILURE", "FAILURE", "FAILURE"]);
  });
  it.each([[15,72], [16,0]])("installed provider sample %s keeps navigation inset / excludes IME: %s", (index, expected) => { expect(Number(output[index])).toBe(expected); });
  it("native boundary is success gated, has timeout, no raw inset injection/business cache deletion", () => {
    expect(activity).toContain("outcome == NativeCacheMigrationResult.Outcome.SUCCESS");
    expect(activity).toContain("SystemClock.elapsedRealtime() - started >= MIGRATION_TIMEOUT_MS");
    expect(activity).not.toContain("MIGRATION_MARKER_DELAY_MS");
    expect(activity).not.toContain("setWebSafeAreaInsets");
    expect(activity).not.toContain("setOnApplyWindowInsetsListener");
    expect(activity).not.toMatch(/deleteDatabase|clearHistory|WebStorage|removeAllCookies/);
    expect(nativeScript).not.toMatch(/indexedDB|localStorage|window.location/);
  });
});

function harness() {
  const unregister = vi.fn().mockResolvedValue(true);
  const getRegistrations = vi.fn().mockResolvedValue([{ unregister }]);
  const remove = vi.fn().mockResolvedValue(true);
  const keys = vi.fn().mockResolvedValue(["old-assets"]);
  type Result = { protocol: number; token: string; state: string; success?: boolean };
  const window = { caches: { keys, delete: remove }, __electroLabCacheMigration: undefined as Result | undefined, __electroLabCacheMigrationResult: undefined as undefined | ((token: string) => string) };
  const context = { window, navigator: { serviceWorker: { getRegistrations } }, console: { warn: vi.fn() } };
  const inject = (token = "attempt-1") => runInNewContext(nativeScript.replace("__ELECTRO_LAB_MIGRATION_TOKEN__", JSON.stringify(token)), context);
  const result = (token = "attempt-1") => window.__electroLabCacheMigrationResult!(token);
  return { window, unregister, getRegistrations, remove, keys, inject, result };
}
async function finished(h: ReturnType<typeof harness>) {
  for (let i = 0; i < 20 && h.result() === "pending"; i++) await Promise.resolve();
}
describe("Phase 7D actual injected cache cleanup asset", () => {
  it("awaits SW and cache cleanup before producing marker-eligible result", async () => {
    const h = harness(); let finish!: () => void;
    h.remove.mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
    h.inject(); await finished(h); expect(h.result()).toBe("pending");
    finish(); await finished(h); expect(h.result()).toBe("success");
  });
  it("absent SW registrations and empty cache are idempotent success", async () => {
    const h = harness(); h.getRegistrations.mockResolvedValue([]); h.keys.mockResolvedValue([]); h.inject(); await finished(h);
    expect(h.result()).toBe("success"); expect(h.unregister).not.toHaveBeenCalled(); expect(h.remove).not.toHaveBeenCalled();
  });
  it.each(["unregister", "remove"] as const)("%s rejection gives no success and next startup can succeed", async (step) => {
    const h = harness(); h[step].mockRejectedValueOnce(new Error("cleanup fault")); h.inject(); await finished(h); expect(h.result()).toBe("failure");
    h.inject(); await finished(h); expect(h.result()).toBe("success");
  });
  it("malformed/wrong-version/result success string never gives acknowledgement", async () => {
    const h = harness(); h.inject(); await finished(h);
    for (const bad of [{ protocol: 2, token: "attempt-1", state: "complete", success: true }, { protocol: 1, token: "attempt-1", state: "broken", success: true }, { protocol: 1, token: "attempt-1", state: "complete", success: "true" }]) {
      h.window.__electroLabCacheMigration = bad as unknown as NonNullable<typeof h.window.__electroLabCacheMigration>; expect(h.result()).toBe("failure");
    }
    expect(h.result("stale-attempt")).toBe("pending");
  });
  it("late old Promise cannot overwrite a newer attempt's success", async () => {
    const h = harness(); let oldFinish!: () => void;
    h.unregister.mockImplementationOnce(() => new Promise<void>((resolve) => { oldFinish = resolve; }));
    h.inject("old"); await Promise.resolve(); h.inject(); await finished(h); expect(h.result()).toBe("success");
    oldFinish(); await finished(h); await Promise.resolve(); expect(h.result()).toBe("success"); expect(h.window.__electroLabCacheMigration?.token).toBe("attempt-1");
  });
});
