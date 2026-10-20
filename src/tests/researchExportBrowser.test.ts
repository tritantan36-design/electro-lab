import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser, Page, Download } from "playwright";
import { build, type ViteDevServer } from "vite";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { readResearchXlsx } from "./helpers/readResearchXlsx";
import { browserDiagnostics } from "./helpers/browserDiagnostics";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const diagnostics = browserDiagnostics("researchExport");
let browser: Browser, server: ViteDevServer, page: Page;
const errors: string[] = [], requests: string[] = [];
async function workbook(download: Download) {
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
  const stream = await download.createReadStream(); const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  if (process.env.ELECTRO_XLSX_EVIDENCE) {
    const directory = resolve(process.env.ELECTRO_XLSX_EVIDENCE);
    if (!directory.startsWith(resolve(process.cwd(), "outputs") + "/") && !directory.startsWith(resolve(process.cwd(), "outputs") + "\\")) throw Error("Evidence must stay in project outputs");
    mkdirSync(directory, { recursive: true }); writeFileSync(resolve(directory, download.suggestedFilename().includes("-filtered-") ? "filtered-fixture.xlsx" : "fixture.xlsx"), bytes);
  }
  return readResearchXlsx(new Blob([bytes]));
}
describe("Real Chromium research Excel export (local-only worker + UI)", () => {
  beforeAll(async () => {
    // Vite dev intentionally serves even ?worker&inline workers over HTTP.
    // Verify offline capability against real production bundling, in memory.
    const built = await build({ configFile: false, root: process.cwd(), publicDir: false, logLevel: "warn",
      resolve: { alias: { "@": process.cwd() } }, build: { write: false, emptyOutDir: false,
        rollupOptions: { input: resolve("src/tests/fixtures/research-export-offline.ts"), output: { entryFileNames: "offline.js" } } } });
    const outputs = (Array.isArray(built) ? built : [built]).flatMap(result => "output" in result ? result.output : []);
    const files = new Map(outputs.map(item => [item.fileName, item.type === "chunk" ? item.code : item.source]));
    ({ browser, server } = await createBrowserFixture({ cacheDir: "node_modules/.vite-research-export", diagnostics, plugins: [{
      name: "research-offline-production-fixture", configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = req.url?.replace(/^\/__research_offline__\//, "");
          if (name === "index.html") { res.setHeader("Content-Type", "text/html"); res.end('<body><script type="module" src="./offline.js"></script></body>'); }
          else if (name && files.has(name)) { res.setHeader("Content-Type", "text/javascript"); res.end(files.get(name)); }
          else next();
        });
      },
    }] }));
    page = await browser.newPage({ viewport: { width: 375, height: 812 }, acceptDownloads: true });
    diagnostics.page(page); page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => requests.push(request.url()));
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto(`${server.resolvedUrls!.local[0]}src/tests/fixtures/research-export.html`, { timeout: 60000 });
    await page.waitForSelector('[data-ready="true"]', { timeout: 60000 });
  }, 90000);
  afterAll(async () => { try { await closeBrowserFixture(browser, server); } finally { diagnostics.finish(); } });

  it("first-ever export succeeds after the loaded page goes completely offline", async () => {
    const context = await browser.newContext(), offline = await context.newPage();
    try {
      await offline.goto(`${server.resolvedUrls!.local[0]}__research_offline__/index.html`, { timeout: 15000 });
      await offline.waitForSelector('[data-ready="true"]', { timeout: 15000 });
      await context.setOffline(true);
      const bytes = await offline.evaluate(() => window.researchOfflineExport());
      expect((await readResearchXlsx(new Blob([new Uint8Array(bytes)]))).sheets[0].rows).toHaveLength(4);
    } finally { await context.close(); }
  }, 30000);

  it("shows only two Excel scopes, cancel returns unchanged, and downloads real all-record XLSX", async () => {
    await page.getByRole("button", { name: "导出实验记录", exact: true }).click();
    expect(await page.getByRole("button", { name: /CSV/ }).count()).toBe(0);
    expect(await page.getByRole("button", { name: /· Excel/ }).count()).toBe(2);
    await page.keyboard.press("Escape");
    expect(await page.locator(".record-card").count()).toBe(2);
    await page.getByRole("button", { name: "导出实验记录", exact: true }).click();
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: /全部记录 · Excel/ }).click();
    const result = await workbook(await pending);
    expect(result.sheets.map(sheet => sheet.name)).toEqual(["总表", "材料 A", "材料 B"]);
    expect(result.sheets[0].rows).toHaveLength(7);
    await page.waitForSelector('[role="dialog"]', { state: "detached" });
    expect(await page.locator("#export-toast").textContent()).toContain("已导出 2 条");
  }, 30000);

  it("filtered scope contains only selected material, not other records, then single detail also exports XLSX", async () => {
    await page.locator(".records-filter-grid button").filter({ hasText: "材料" }).first().click();
    await page.getByRole("button", { name: /^材料 A 1 条实验/ }).click();
    expect(await page.locator(".record-card").count()).toBe(1);
    await page.getByRole("button", { name: "导出实验记录", exact: true }).click();
    let pending = page.waitForEvent("download");
    await page.getByRole("button", { name: /当前结果 · Excel/ }).click();
    const filtered = await workbook(await pending);
    expect(filtered.sheets.map(sheet => sheet.name)).toEqual(["总表", "材料 A"]);
    await page.waitForSelector('[role="dialog"]', { state: "detached" });
    await page.locator(".record-card").click();
    pending = page.waitForEvent("download"); await page.getByRole("button", { name: "导出", exact: true }).click();
    expect((await workbook(await pending)).sheets[0].rows).toHaveLength(4);
    expect(await page.locator(".detail-page").count()).toBe(1);
    expect(errors).toEqual([]);
  }, 30000);

  it("generates 1000-record workbook in a local worker while the UI timer continues", async () => {
    const observation = await page.evaluate(() => window.researchExport.large());
    expect(observation.bytes).toBeGreaterThan(10000); expect(observation.ticks).toBeGreaterThan(2);
    expect(requests.every(url => new URL(url).hostname === "127.0.0.1")).toBe(true); expect(errors).toEqual([]);
    console.log("Research XLSX worker observation", JSON.stringify(observation));
    if (process.env.ELECTRO_XLSX_EVIDENCE) {
      const directory = resolve(process.env.ELECTRO_XLSX_EVIDENCE);
      if (!directory.startsWith(resolve(process.cwd(), "outputs") + "/") && !directory.startsWith(resolve(process.cwd(), "outputs") + "\\")) throw Error("Evidence must stay in project outputs");
      mkdirSync(directory, { recursive: true });
      writeFileSync(resolve(directory, "worker-observation.json"), JSON.stringify({ ...observation, records: 1000, rawPoints: 3000, remoteRequests: requests.filter(url => new URL(url).hostname !== "127.0.0.1"), pageErrors: errors }, null, 2));
    }
  }, 30000);
});
