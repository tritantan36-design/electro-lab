import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createBrowserEvidenceRun, browserEvidencePath, writeBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";
import { createProjectScratch, removeProjectScratch, projectEnvironment } from "../../scripts/project-workspace.mjs";

const roots: string[] = [];
function fixture() { const root = createProjectScratch("browser-evidence"); roots.push(root); return root; }
afterEach(() => { for (const root of roots.splice(0)) removeProjectScratch(root); });

describe("isolated browser evidence retention", () => {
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
