import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createBrowserEvidenceRun, browserEvidencePath, writeBrowserEvidence, captureBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";
import { createProjectScratch, removeProjectScratch, projectEnvironment } from "../../scripts/project-workspace.mjs";

const roots: string[] = [];
function fixture() { const root = createProjectScratch("browser-evidence"); roots.push(root); return root; }
afterEach(() => { for (const root of roots.splice(0)) removeProjectScratch(root); });

describe("isolated browser evidence retention", () => {
  it("captures consecutive screenshots without modifying a legacy output sentinel or the first run", async () => {
    const root = fixture(), legacy = path.join(root, "outputs/insights-expanded-ui-light-320.png");
    fs.mkdirSync(path.dirname(legacy), { recursive: true });
    const original = Buffer.from([137, 80, 78, 71, 0, 255, 13, 10]);
    const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
    fs.writeFileSync(legacy, original);
    const a = createBrowserEvidenceRun("phase7e-workflow", root);
    const firstImage = Buffer.from("first captured raw bytes");
    await captureBrowserEvidence(a, path.basename(legacy), async () => firstImage);
    const first = finishBrowserEvidenceRun(a);
    const b = createBrowserEvidenceRun("phase7e-workflow", root);
    await captureBrowserEvidence(b, path.basename(legacy), async () => Buffer.from("second captured raw bytes"));
    finishBrowserEvidenceRun(b);
    expect(a.directory).not.toBe(b.directory);
    expect(hash(fs.readFileSync(legacy))).toBe(hash(original));
    expect(fs.readFileSync(path.join(a.directory, path.basename(legacy)))).toEqual(firstImage);
    expect(verifyBrowserEvidenceRun(a.directory, root).manifestSha256).toBe(first.manifestSha256);
  });
  it("rejects a duplicate screenshot before capture and preserves the first bytes on concurrent writes", async () => {
    const root = fixture(), run = createBrowserEvidenceRun("screenshots", root);
    const results = await Promise.allSettled([
      captureBrowserEvidence(run, "same.png", async () => Buffer.from("first")),
      captureBrowserEvidence(run, "same.png", async () => Buffer.from("second")),
    ]);
    expect(results.map(result => result.status)).toEqual(["fulfilled", "rejected"]);
    expect(fs.readFileSync(path.join(run.directory, "same.png"), "utf8")).toBe("first");
    let called = false;
    await expect(captureBrowserEvidence(run, "same.png", async () => { called = true; return Buffer.from("replacement"); })).rejects.toThrow("overwrite");
    expect(called).toBe(false);
    finishBrowserEvidenceRun(run);
  });
  it("retains a capture failure as FAILED without a fabricated screenshot or completion PASS", async () => {
    const root = fixture(), run = createBrowserEvidenceRun("screenshots", root);
    await expect(captureBrowserEvidence(run, "failed.png", async () => { throw Error("capture failed"); })).rejects.toThrow("capture failed");
    expect(fs.existsSync(path.join(run.directory, "failed.png"))).toBe(false);
    finishBrowserEvidenceRun(run, "FAILED");
    expect(verifyBrowserEvidenceRun(run.directory, root).status).toBe("FAILED");
  });
  it("keeps custom visual parents append-only and rejects parents outside outputs", async () => {
    const root = fixture(), parent = path.join(root, "outputs/custom-visual"), legacy = path.join(parent, "320-light-1-manager.png");
    fs.mkdirSync(parent, { recursive: true }); fs.writeFileSync(legacy, "legacy");
    const a = createBrowserEvidenceRun("calibration-contract", root, parent);
    await captureBrowserEvidence(a, path.basename(legacy), async () => Buffer.from("new"));
    finishBrowserEvidenceRun(a);
    const b = createBrowserEvidenceRun("calibration-contract", root, parent);
    await captureBrowserEvidence(b, path.basename(legacy), async () => Buffer.from("next"));
    finishBrowserEvidenceRun(b);
    expect(a.directory).not.toBe(b.directory);
    expect(fs.readFileSync(legacy, "utf8")).toBe("legacy");
    expect(verifyBrowserEvidenceRun(a.directory, root, parent).status).toBe("COMPLETED");
    expect(() => verifyBrowserEvidenceRun(a.directory, root)).toThrow("outside");
    expect(() => createBrowserEvidenceRun("screenshots", root, path.join(root, "src"))).toThrow("outside project outputs");
    expect(() => createBrowserEvidenceRun("screenshots", root, path.join(root, "../outside"))).toThrow("outside project outputs");
  });
  it("rechecks ownership after capture instead of writing through a replaced run directory", async () => {
    const root = fixture(), run = createBrowserEvidenceRun("screenshots", root);
    await expect(captureBrowserEvidence(run, "chart.png", async () => {
      fs.renameSync(run.directory, run.directory + "-preserved"); fs.mkdirSync(run.directory);
      return Buffer.from("new");
    })).rejects.toThrow("replaced");
    expect(fs.existsSync(path.join(run.directory, "chart.png"))).toBe(false);
    expect(fs.existsSync(run.directory + "-preserved")).toBe(true);
  });
  it("keeps an abruptly interrupted capture IN_PROGRESS without a completion manifest", () => {
    const root = fixture(), moduleUrl = pathToFileURL(path.resolve("scripts/browser-evidence.mjs")).href;
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", `import {createBrowserEvidenceRun,captureBrowserEvidence} from ${JSON.stringify(moduleUrl)};
      const run=createBrowserEvidenceRun('screenshots',${JSON.stringify(root)});await captureBrowserEvidence(run,'chart.png',async()=>{console.log(run.directory);process.exit(23);});`],
    { encoding: "utf8", env: projectEnvironment(root) });
    expect(child.status, child.stderr).toBe(23);
    const directory = child.stdout.trim();
    expect(JSON.parse(fs.readFileSync(path.join(directory, "RUN.json"), "utf8")).status).toBe("IN_PROGRESS");
    expect(fs.existsSync(path.join(directory, "chart.png"))).toBe(false);
    expect(fs.existsSync(path.join(directory, "MANIFEST.json"))).toBe(false);
  });
  it("keeps consecutive runs separate and verifies the first unchanged after the second", () => {
    const root = fixture(), a = createBrowserEvidenceRun("material-comparison", root), original = Buffer.from([0, 255, 10, 13, 1]);
    writeBrowserEvidence(a, "chart.png", original); const first = finishBrowserEvidenceRun(a);
    const b = createBrowserEvidenceRun("material-comparison", root);
    writeBrowserEvidence(b, "chart.png", Buffer.from("other")); finishBrowserEvidenceRun(b);
    expect(a.directory).not.toBe(b.directory);
    expect(fs.readFileSync(path.join(a.directory, "chart.png"))).toEqual(original);
    expect(verifyBrowserEvidenceRun(a.directory, root).manifestSha256).toBe(first.manifestSha256);
  });
  it("archives failed and explicitly interrupted runs without converting their outcome to PASS", () => {
    const root = fixture();
    for (const status of ["FAILED", "INTERRUPTED"]) {
      const run = createBrowserEvidenceRun("material-comparison", root);
      writeBrowserEvidence(run, "failure.txt", Buffer.from([0, 13, 10, 255]));
      const receipt = finishBrowserEvidenceRun(run, status);
      expect(verifyBrowserEvidenceRun(run.directory, root)).toMatchObject({ status, manifestSha256: receipt.manifestSha256 });
    }
  });
  it("preserves an abrupt child interruption as IN_PROGRESS with no false completion manifest", () => {
    const root = fixture(), moduleUrl = pathToFileURL(path.resolve("scripts/browser-evidence.mjs")).href;
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", `import {createBrowserEvidenceRun,writeBrowserEvidence} from ${JSON.stringify(moduleUrl)};
      const run=createBrowserEvidenceRun('material-comparison',${JSON.stringify(root)});writeBrowserEvidence(run,'partial.txt','raw');console.log(run.directory);process.exit(23);`],
    { encoding: "utf8", env: projectEnvironment(root) });
    expect(child.status, child.stderr).toBe(23);
    const directory = child.stdout.trim();
    expect(JSON.parse(fs.readFileSync(path.join(directory, "RUN.json"), "utf8")).status).toBe("IN_PROGRESS");
    expect(fs.readFileSync(path.join(directory, "partial.txt"), "utf8")).toBe("raw");
    expect(fs.existsSync(path.join(directory, "MANIFEST.json"))).toBe(false);
    expect(() => verifyBrowserEvidenceRun(directory, root)).toThrow();
  });
  it("rejects overwritten paths, traversal, forged ownership and attempts to reseal", () => {
    const run = createBrowserEvidenceRun("material-comparison", fixture());
    writeBrowserEvidence(run, "chart.png", "original");
    expect(() => writeBrowserEvidence(run, "chart.png", "replacement")).toThrow("overwrite");
    expect(() => browserEvidencePath(run, "../outside.png")).toThrow();
    expect(() => finishBrowserEvidenceRun({ ...run })).toThrow("not owned");
    finishBrowserEvidenceRun(run);
    expect(() => finishBrowserEvidenceRun(run)).toThrow("sealed");
    expect(() => writeBrowserEvidence(run, "late.png", "late")).toThrow();
  });
  it("detects retained-byte changes and unmanifested extra files", () => {
    const root = fixture(), run = createBrowserEvidenceRun("material-comparison", root);
    writeBrowserEvidence(run, "chart.png", "original"); finishBrowserEvidenceRun(run);
    fs.writeFileSync(path.join(run.directory, "chart.png"), "tampered");
    expect(() => verifyBrowserEvidenceRun(run.directory, root)).toThrow("mismatch");
    fs.writeFileSync(path.join(run.directory, "chart.png"), "original");
    fs.writeFileSync(path.join(run.directory, "extra.txt"), "extra");
    expect(() => verifyBrowserEvidenceRun(run.directory, root)).toThrow("mismatch");
  });
  it("fails closed on a replaced run directory and has no retention cleanup API", () => {
    const run = createBrowserEvidenceRun("material-comparison", fixture());
    fs.renameSync(run.directory, run.directory + "-preserved");fs.mkdirSync(run.directory);
    expect(() => writeBrowserEvidence(run, "chart.png", "new")).toThrow("replaced");
    expect(fs.existsSync(run.directory + "-preserved")).toBe(true);
  });
});
