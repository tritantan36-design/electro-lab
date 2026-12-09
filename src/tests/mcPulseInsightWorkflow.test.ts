import { beforeAll, afterAll, describe, it, expect } from "vitest";
import type { Browser, Page } from "playwright";
import type { ViteDevServer } from "vite";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { createBrowserEvidenceRun, captureBrowserEvidence, finishBrowserEvidenceRun, writeBrowserEvidence } from "../../scripts/browser-evidence.mjs";
import { mcName } from "./fixtures/mcInsightData";

let browser: Browser, server: ViteDevServer, url: string, failed = false;
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
const shot = (page: Page, name: string) => captureBrowserEvidence(evidence, name, () => page.screenshot({ fullPage: true }));
async function open(page: Page, scenario = "") {
  await page.clock.setFixedTime(new Date("2026-12-15T12:00:00Z"));
  await page.goto(`${url}?scenario=${scenario}`); await page.locator(".calculate-page").waitFor();
  await page.getByRole("button", { name: "洞察", exact: true }).click(); await page.locator(".insights-summary-card").waitFor();
}
async function material(page: Page, current: string, next: string) {
  await page.locator(".insight-filter-panel").getByRole("button", { name: current, exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "选择材料", exact: true });
  await sheet.getByRole("button").filter({ has: page.getByText(next, { exact: true }) }).click();
  await sheet.waitFor({ state: "hidden" });
}

describe("MC simplified best-performance cards in the actual application", () => {
  beforeAll(async () => {
    evidence = createBrowserEvidenceRun("mc-pulse-simplification");
    ({ browser, server } = await createBrowserFixture({ cacheDir: "node_modules/.vite-mc-pulse-insight" }));
    url = server.resolvedUrls!.local[0] + "src/tests/fixtures/mc-insight.html";
  }, 30000);
  afterAll(async () => { await closeBrowserFixture(browser, server); console.info("MC evidence", finishBrowserEvidenceRun(evidence, failed ? "FAILED" : "COMPLETED")); });
  it.each([320,375,430].flatMap(width=>["light","dark"].map(theme=>({width,theme}))))("restores historical FE layout at $width / $theme", async ({width,theme})=>{
    const page=await browser.newPage({viewport:{width,height:812}});const errors:string[]=[];page.on("pageerror",error=>errors.push(error.message));
    try {
      await open(page,"long");await page.evaluate(value=>{document.documentElement.dataset.theme=value;},theme);
      const liquid=page.getByRole("region",{name:"电解液对比",exact:true}),pulse=page.getByRole("region",{name:"脉冲参数对比",exact:true});
      await pulse.waitFor();const before=await page.evaluate(()=>window.mcInsightFixture.snapshot());
      const overview=await page.locator(".insights-summary-card").textContent(),filters=await page.locator(".insight-filter-panel").textContent();
      expect(await liquid.count()).toBe(1);expect(await liquid.locator(".electrolyte-comparison-row").count()).toBe(2);
      expect(await pulse.locator(".electrolyte-comparison-row").count()).toBe(4);
      expect(await pulse.locator(".electrolyte-comparison-heading p").textContent()).toBe("同电位 · -1.5 V · 各脉冲条件最佳 Mean FE");
      expect(await pulse.getByRole("group",{name:"脉冲参数对比电位"}).getByRole("button").allTextContents()).toEqual(["-1.5 V","-1.4 V"]);
      expect(await liquid.getByRole("group",{name:"电解液对比电位"}).getByRole("button").count()).toBe(1);
      const rows=await pulse.locator(".electrolyte-comparison-row").allTextContents();expect(rows[0]).toContain("300 s / 0 V · 20 s");expect(rows[0]).toContain("61.00%");
      for(const card of [liquid,pulse]) {
        expect(await card.getByRole("button",{name:/固定|产率|^j$|^jₚ$|^FE$/}).count()).toBe(0);
        expect(await card.locator(".electrolyte-comparison-rows").textContent()).not.toMatch(/n=|周期|D=|±/);
        expect(await card.textContent()).not.toMatch(/仅有一组|固定实验条件|独立电解算术均值/);
      }
      expect(await page.getByRole("region",{name:"实验条件对比",exact:true}).count()).toBe(0);
      const measured=await page.locator(".mc-best-comparison .electrolyte-comparison-row").evaluateAll(elements=>elements.map(el=>{const label=el.querySelector(":scope > span")!,value=el.querySelector("strong")!,a=label.getBoundingClientRect(),b=value.getBoundingClientRect(),r=el.getBoundingClientRect();return {display:getComputedStyle(el).display,labelWidth:a.width,labelRight:a.right,valueLeft:b.left,valueRight:b.right,rowRight:r.right};}));
      for(const row of measured){expect(row.display).toBe("grid");expect(row.labelWidth).toBeGreaterThan(65);expect(row.labelRight).toBeLessThanOrEqual(row.valueLeft);expect(row.valueRight).toBeLessThanOrEqual(row.rowRight+1);}
      await shot(page,theme+"-"+width+"-both.png");
      await pulse.getByRole("button",{name:"-1.4 V",exact:true}).click();
      expect(await pulse.locator(".electrolyte-comparison-row").count()).toBe(2);
      expect(await pulse.locator(".electrolyte-comparison-heading p").textContent()).toContain("-1.4 V");
      expect(await liquid.locator(".electrolyte-comparison-heading p").textContent()).toContain("-1.5 V");
      await shot(page,theme+"-"+width+"-potential.png");
      await pulse.getByRole("button",{name:"-1.5 V",exact:true}).click();
      const detail=pulse.locator(".insight-condition-disclosure").first();await detail.locator(":scope > summary").click();
      expect(await detail.getAttribute("open")).not.toBeNull();
      await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await page.evaluate(()=>window.mcInsightFixture.back());await expect.poll(()=>detail.getAttribute("open")).toBeNull();
      expect(await page.locator(".insights-summary-card").textContent()).toBe(overview);expect(await page.locator(".insight-filter-panel").textContent()).toBe(filters);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await material(page,mcName,"BiCe-CNT");expect(await pulse.count()).toBe(0);expect(await liquid.count()).toBe(1);
      expect(await liquid.locator(".electrolyte-comparison-heading p").textContent()).toBe("同电位 · -1.5 V · 各电解液最佳 Mean FE");
      await shot(page,theme+"-"+width+"-ordinary.png");await material(page,"BiCe-CNT",mcName);await pulse.waitFor();
      expect(await pulse.locator(".electrolyte-comparison-heading p").textContent()).toContain("-1.5 V");
      const after=await page.evaluate(()=>window.mcInsightFixture.snapshot());expect(after.records).toEqual(before.records);expect(after.revisions).toEqual(before.revisions);expect(errors).toEqual([]);
      writeBrowserEvidence(evidence,theme+"-"+width+"-measurements.json",Buffer.from(JSON.stringify({rows,measured,errors},null,2)));
    }catch(error){failed=true;throw error;}finally{await page.close();}
  },60000);
  it.each([{scenario:"one",liquid:0,pulse:0},{scenario:"no-yield",liquid:0,pulse:0},{scenario:"electrolyte",liquid:1,pulse:0},{scenario:"pulse",liquid:0,pulse:1},{scenario:"unknown",liquid:1,pulse:0}])("independently qualifies cards for $scenario",async ({scenario,liquid,pulse})=>{
    const page=await browser.newPage({viewport:{width:375,height:812}});
    try{await open(page,scenario);expect(await page.getByRole("region",{name:"电解液对比",exact:true}).count()).toBe(liquid);expect(await page.getByRole("region",{name:"脉冲参数对比",exact:true}).count()).toBe(pulse);expect(await page.locator(".mc-best-comparison .mc-condition-mode,.mc-best-comparison .mc-control-row,.mc-best-comparison .mc-fixed-conditions,.mc-best-comparison .mc-comparison-copy").count()).toBe(0);await shot(page,scenario+"-375.png");}catch(error){failed=true;throw error;}finally{await page.close();}
  },30000);
  it("falls back when the selected potential loses qualification",async()=>{
    const page=await browser.newPage({viewport:{width:375,height:812}});
    try{await open(page);const card=page.getByRole("region",{name:"脉冲参数对比",exact:true});await card.getByRole("button",{name:"-1.4 V",exact:true}).click();await card.locator(".insight-condition-disclosure").first().locator(":scope > summary").click();await card.locator('[data-record-id="P4"]').click();await page.getByRole("button",{name:"删除",exact:true}).click();await expect.poll(()=>card.getByRole("button").allTextContents()).toEqual(["-1.5 V"]);expect(await card.locator(".electrolyte-comparison-heading p").textContent()).toContain("-1.5 V");await shot(page,"invalidated-selection-375.png");}catch(error){failed=true;throw error;}finally{await page.close();}
  },30000);
  it("does not enable a pulse card for MCCNT despite structured configurations",async()=>{
    const page=await browser.newPage({viewport:{width:375,height:812}});
    try{await open(page);await material(page,mcName,"MCCNT");expect(await page.getByRole("region",{name:"脉冲参数对比",exact:true}).count()).toBe(0);expect(await page.locator(".mc-best-comparison,.mc-pulse-notice").count()).toBe(0);await shot(page,"not-mc-prefix-375.png");}catch(error){failed=true;throw error;}finally{await page.close();}
  },30000);
});
