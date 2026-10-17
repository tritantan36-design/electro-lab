import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { browserDiagnostics } from "./helpers/browserDiagnostics";
import { browserFixtureWatch } from "./helpers/browserFixtureWatch";
const diagnostics = browserDiagnostics("phase7dInteraction");

// Reuse an existing browser runtime; no project dependency installation or upgrade.
const require = createRequire(import.meta.url);
function playwright() {
  if (process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE) return require(process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE);
  try { return require("playwright"); }
  catch { return require(resolve(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright")); }
}
type Browser = Awaited<ReturnType<ReturnType<typeof playwright>["chromium"]["launch"]>>;
let browser: Browser;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let server: ViteDevServer;
let url: string;
let errors: string[];

describe("Phase 7D real Chromium DOM interactions", () => {
  beforeAll(async () => {
    server = await createServer({ configFile: false, cacheDir: "node_modules/.vite-phase7d", root: process.cwd(), plugins: [react()], resolve: { alias: { "@": process.cwd() } }, server: { host: "127.0.0.1", port: 0, watch: browserFixtureWatch() } });
    diagnostics.server(server);
    await server.listen();
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/interaction.html`;
    browser = await playwright().chromium.launch({ headless: true });
  }, 30000);
  beforeEach(async () => {
    errors = [];
    page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    diagnostics.page(page);
    page.on("pageerror", (error: Error) => errors.push(error.message));
    await page.goto(url, { timeout: 60000 }); await page.waitForSelector('[data-ready="true"]', { timeout: 60000 });
  }, 90000);
  afterEach(async () => { await page?.close(); expect(errors).toEqual([]); });
  afterAll(async () => { await browser?.close(); await server?.close(); diagnostics.finish(); });
  async function focusId() { return page.evaluate(() => document.activeElement?.id); }

  it("opens with focus in body; Tab/Shift+Tab wrap, and background programmatic focus is contained", async () => {
    diagnostics.mark("focus-test-start");
    await page.click("#trigger"); expect(await focusId()).toBe("open-confirm");
    diagnostics.mark("initial-focus-pass");
    await page.focus("#last-control"); await page.keyboard.press("Tab"); expect(await page.evaluate(() => document.activeElement?.className)).toBe("sheet-close");
    diagnostics.mark("tab-wrap-pass");
    await page.keyboard.press("Shift+Tab"); expect(await focusId()).toBe("last-control");
    diagnostics.mark("shift-tab-wrap-pass");
    await page.evaluate(() => document.getElementById("background")!.focus()); expect(await focusId()).toBe("open-confirm");
    diagnostics.mark("background-focus-contained-pass");
  });
  it("explicit initial focus wins and empty sheet falls back to close", async () => {
    await page.click("#explicit-trigger"); expect(await focusId()).toBe("editor-input"); await page.keyboard.press("Escape");
    await page.click("#empty-trigger"); expect(await page.evaluate(() => document.activeElement?.className)).toBe("sheet-close");
  });
  it("nested Escape closes only Confirm and returns to its trigger; second Escape closes Editor", async () => {
    await page.click("#trigger"); await page.click("#open-confirm");
    await page.keyboard.press("Escape"); await page.waitForSelector(".confirm-sheet", { state: "detached" });
    expect(await page.locator('[role="dialog"]').count()).toBe(1); expect(await focusId()).toBe("open-confirm");
    await page.keyboard.press("Escape"); await page.waitForSelector('[role="dialog"]', { state: "detached" }); expect(await focusId()).toBe("trigger");
    expect(await page.evaluate(() => window.phase7d.counts.close)).toBe(1);
  });
  it.each(["x", "confirm", "cancel", "back"])("%s closes only the top layer and restores focus", async (action) => {
    await page.click("#trigger"); await page.click("#open-confirm");
    if (action === "back") await page.evaluate(() => window.phase7d.back());
    else await page.click(action === "x" ? '[aria-label="确认"] .sheet-close' : action === "confirm" ? ".confirm-sheet .primary-button" : ".confirm-sheet .secondary-button");
    await page.waitForSelector(".confirm-sheet", { state: "detached" }); expect(await focusId()).toBe("open-confirm"); expect(await page.locator('[role="dialog"]').count()).toBe(1);
  });
  it("removed trigger falls back safely and unmount cleanup leaves no overlay/editor handlers", async () => {
    await page.click("#trigger"); await page.evaluate(() => document.getElementById("trigger")!.remove()); await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("MAIN");
    await page.evaluate(() => window.phase7d.unmount()); await page.evaluate(() => window.phase7d.back()); expect(await page.evaluate(() => window.phase7d.counts.exit)).toBe(1);
  });
  it("busy restore obeys Escape/X/scrim/Back/cancel protection, then re-enables close", async () => {
    await page.click("#trigger"); await page.click("#open-confirm"); await page.evaluate(() => window.phase7d.setBusy(true));
    await page.waitForSelector('[aria-label="确认"][aria-busy="true"]');
    await page.keyboard.press("Escape"); await page.keyboard.press("Tab");
    await page.evaluate(() => {
      const modal = document.querySelector<HTMLElement>('[aria-label="确认"]')!;
      for (const button of modal.querySelectorAll<HTMLButtonElement>("button")) button.click();
    });
    await page.evaluate(() => window.phase7d.back()); expect(await page.locator(".confirm-sheet").count()).toBe(1);
    expect(await page.evaluate(() => document.querySelector('.confirm-sheet')!.contains(document.activeElement))).toBe(true);
    await page.evaluate(() => window.phase7d.setBusy(false)); await page.waitForSelector('[aria-label="确认"][aria-busy="true"]', { state: "detached" }); await page.keyboard.press("Escape"); await page.waitForSelector(".confirm-sheet", { state: "detached" });
  });
  it.each(["Enter", "Space"])("clear filter with %s never opens selector and has >=44px target", async (key) => {
    await page.focus(".filter-chip-clear");
    const box = await page.locator(".filter-chip-clear").boundingBox(); expect(box!.width).toBeGreaterThanOrEqual(44); expect(box!.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press(key); expect(await page.evaluate(() => window.phase7d.counts.clear)).toBe(1); expect(await page.evaluate(() => window.phase7d.counts.open)).toBe(0);
  });
  it("pointer drag starts only on handle; pointercancel settles without reorder; body remains pan-y", async () => {
    await page.click("#drag-trigger");
    const targets = await page.evaluate(() => {
      const handle = document.getElementById("handle-a")!;
      const box = handle.getBoundingClientRect();
      return { close: document.querySelector(".sheet-close")!.getBoundingClientRect().width, handleHeight: box.height, handleHitWidth: box.width - parseFloat(getComputedStyle(handle, "::before").left) - parseFloat(getComputedStyle(handle, "::before").right) };
    });
    for (const size of Object.values(targets)) expect(size).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => getComputedStyle(document.getElementById("body-a")!).touchAction)).toBe("pan-y");
    const body = await page.locator("#body-a").boundingBox(); await page.mouse.move(body!.x + 20, body!.y + 15); await page.mouse.down(); await page.mouse.move(body!.x + 20, body!.y + 40); await page.mouse.up();
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(0);
    const handle = await page.locator("#handle-a").boundingBox(); await page.mouse.move(handle!.x + 12, handle!.y + 15); await page.mouse.down(); await page.mouse.move(handle!.x + 12, handle!.y + 115);
    await page.waitForSelector('[data-dragging="a"]');
    await page.dispatchEvent("#handle-a", "pointercancel", { pointerId: 1 }); await page.mouse.up(); await page.waitForSelector('[data-busy="false"]'); expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(0);
  });
  it("A10-4 keyboard sorting activates explicitly, respects edges and clears on blur or finish", async () => {
    await page.click("#drag-trigger");
    await page.focus("#handle-a");
    await page.keyboard.press("ArrowDown");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(0);
    await page.keyboard.press("Space");
    expect(await page.locator("#handle-a").getAttribute("aria-pressed")).toBe("true");
    await page.keyboard.press("ArrowUp");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(0);
    await page.keyboard.press("ArrowDown");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(1);
    await page.keyboard.press("Space");
    expect(await page.locator("#handle-a").getAttribute("aria-pressed")).toBe("false");
    await page.keyboard.press("ArrowDown");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(1);
    await page.focus("#handle-b");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(1);
    await page.keyboard.press("ArrowUp");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(2);
    await page.focus("#body-b");
    expect(await page.locator("#handle-b").getAttribute("aria-pressed")).toBe("false");
    await page.focus("#handle-b");
    await page.keyboard.press("ArrowUp");
    expect(await page.evaluate(() => window.phase7d.counts.reorder)).toBe(2);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    expect(await page.locator("#handle-b").getAttribute("aria-pressed")).toBe("false");
    await page.keyboard.press("Escape");
    await page.waitForSelector('[role="dialog"]', { state: "detached" });
    await page.click("#drag-trigger");
    expect(await page.locator("#handle-b").getAttribute("aria-pressed")).toBe("false");
    expect(await page.locator('[data-busy="false"]').count()).toBe(1);
  });
  it("StrictMode overlay registration and cleanup execute Back once, then secondary, then root", async () => {
    await page.click("#trigger"); await page.evaluate(() => window.phase7d.back()); await page.waitForSelector('[role="dialog"]', { state: "detached" });
    expect(await page.evaluate(() => window.phase7d.counts.close)).toBe(1); expect(await page.evaluate(() => window.phase7d.counts.secondary)).toBe(0);
    await page.waitForTimeout(170); await page.evaluate(() => window.phase7d.back()); expect(await page.evaluate(() => window.phase7d.counts.secondary)).toBe(1);
    await page.evaluate(() => window.phase7d.unmount()); await page.waitForTimeout(170); await page.evaluate(() => window.phase7d.back()); expect(await page.evaluate(() => window.phase7d.counts.exit)).toBe(1);
  });
  async function ime(visible: boolean, bottom = 300) {
    await page.evaluate(({ visible, bottom }: { visible: boolean; bottom: number }) => window.phase7d.setIme({
      protocol: 1, top: 24, left: 0, right: 0, bottom: 24, imeBottom: bottom, visible, windowHeight: window.innerHeight,
    }), { visible, bottom });
    await page.waitForFunction((shown: boolean) => document.documentElement.dataset.imeVisible === String(shown), visible);
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  }
  it("IME changes content visibility, never navigation safe token/anchor/display; ordinary page input reveals", async () => {
    await ime(false, 0);
    const before = await page.locator("#nav-probe").evaluate((nav: Element) => ({ bottom: getComputedStyle(nav).bottom, y: nav.getBoundingClientRect().bottom, display: getComputedStyle(nav).display }));
    await page.evaluate(() => document.getElementById("page-input")!.focus({ preventScroll: true }));
    await ime(true);
    expect(await page.locator("#nav-probe").evaluate((nav: Element) => ({ bottom: getComputedStyle(nav).bottom, y: nav.getBoundingClientRect().bottom, display: getComputedStyle(nav).display }))).toEqual(before);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--app-bottom-safe-space").trim())).toBe("24px");
    const input = await page.locator("#page-input").boundingBox();
    expect(input!.y + input!.height).toBeLessThanOrEqual(812 - 300 - 15);
    const scroll = await page.evaluate(() => window.scrollY);
    expect(scroll).toBeGreaterThan(0);
    await ime(false, 0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    expect(await page.locator("#nav-probe").evaluate((nav: Element) => nav.getBoundingClientRect().bottom)).toBe(before.y);
  });
  it.each(["explicit", "long"])("%s sheet anchors its frame once, preserves safe area and reveals within scroll body", async (variant) => {
    await ime(false, 0);
    await page.click(variant === "long" ? "#long-trigger" : "#explicit-trigger");
    const inputId = variant === "long" ? "deep-input" : "editor-input";
    await page.evaluate((id: string) => document.getElementById(id)!.focus({ preventScroll: true }), inputId);
    const bottom = await page.locator(".bottom-sheet").evaluate((sheet: Element) => sheet.getBoundingClientRect().bottom);
    const pageScroll = await page.evaluate(() => window.scrollY);
    await ime(true);
    expect(await page.locator(".bottom-sheet").evaluate((sheet: Element) => sheet.getBoundingClientRect().bottom)).toBeCloseTo(bottom, 1);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--app-bottom-safe-space").trim())).toBe("24px");
    const input = await page.locator("#" + inputId).boundingBox();
    expect(input!.y + input!.height).toBeLessThanOrEqual(812 - 300 - 15);
    expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
    expect(await page.locator(".sheet-header").evaluate((header: Element) => header.getBoundingClientRect().bottom)).toBeLessThan(512);
    expect(await page.locator(".sheet-close").evaluate((close: Element) => close.getBoundingClientRect().height)).toBe(44);
    if (variant === "long") expect(await page.locator(".sheet-body").evaluate((body: Element) => body.scrollTop)).toBeGreaterThan(0);
    await ime(false, 0);
    await page.click(".sheet-close"); await page.waitForSelector('[role="dialog"]', { state: "detached" });
  });
  it("already visible input and handler cleanup do not cause extra scrolling or leaked token updates", async () => {
    await ime(false, 0);
    await page.click("#explicit-trigger");
    await ime(true);
    const scroll = await page.locator(".sheet-body").evaluate((body: Element) => body.scrollTop);
    await ime(true);
    expect(await page.locator(".sheet-body").evaluate((body: Element) => body.scrollTop)).toBe(scroll);
    await page.evaluate(() => window.phase7d.disposeKeyboard());
    expect(await page.evaluate(() => document.documentElement.dataset.imeVisible)).toBeUndefined();
    await page.evaluate(() => window.phase7d.setIme({ protocol: 1, top: 24, left: 0, right: 0, bottom: 24, imeBottom: 300, visible: true, windowHeight: 812 }));
    expect(await page.evaluate(() => document.documentElement.dataset.imeVisible)).toBeUndefined();
  });
  it.each([0, 24, 30])("one remaining CSS token %spx drives shell/nav/sheet; old raw inset ignored", async (inset) => {
    await page.evaluate((value: number) => { const root = document.documentElement; root.dataset.runtime = "android"; root.style.setProperty("--safe-area-inset-bottom", `${value}px`); root.style.setProperty("--native-safe-area-bottom", "999px"); }, inset);
    await page.click("#empty-trigger");
    const actual = await page.evaluate(() => ({ shell: parseFloat(getComputedStyle(document.querySelector("main")!).paddingBottom), nav: parseFloat(getComputedStyle(document.getElementById("nav-probe")!).bottom), sheet: parseFloat(getComputedStyle(document.querySelector(".sheet-body")!).paddingBottom) }));
    expect(actual).toEqual({ shell: 104 + inset, nav: 10 + inset, sheet: 22 + inset });
  });
});
