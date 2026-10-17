import { expect, it } from "vitest";
import { createServer, normalizePath } from "vite";
import { mkdirSync, mkdtempSync, writeFileSync, realpathSync, rmSync } from "node:fs";
import { resolve, join, relative, isAbsolute } from "node:path";
import { browserFixtureWatch } from "./helpers/browserFixtureWatch";

it("ignores only the current root's generated subtrees, including in nested fresh checkouts", () => {
  const root = resolve(".release-work/sf-fixture/checkout");
  expect(browserFixtureWatch(root)?.ignored).toEqual(
    [".release-work", ".npm-cache", "outputs", "android", "dist", "dist-mobile"]
      .map(directory => `${normalizePath(resolve(root, directory))}/**`),
  );
  expect(browserFixtureWatch(root)?.ignored).not.toContain("**/.release-work/**");
});

it("real Vite watcher excludes scratch trees but serves fixtures and still observes live source changes", async () => {
  const project = realpathSync(process.cwd());
  const scratch = resolve(project, ".release-work");
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, "watch-regression-"));
  const source = join(root, "src", "fixture.js");
  for (const directory of ["src", ".release-work/cache/deep", ".npm-cache/cache", "outputs/evidence"]) mkdirSync(join(root, directory), { recursive: true });
  writeFileSync(source, "export const value = 1;");
  writeFileSync(join(root, ".release-work/cache/deep", "historical.js"), "not live source");
  const server = await createServer({ configFile: false, root, publicDir: false, server: { host: "127.0.0.1", port: 0, watch: browserFixtureWatch(root) }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    const response = await fetch(`${server.resolvedUrls!.local[0]}src/fixture.js`);
    expect(response.ok).toBe(true);
    expect(await response.text()).toContain("value = 1");
    await expect.poll(() => Object.entries(server.watcher.getWatched())
      .find(([directory]) => normalizePath(directory) === normalizePath(join(root, "src")))?.[1]).toContain("fixture.js");
    const watched = Object.keys(server.watcher.getWatched()).map(normalizePath);
    expect(watched.some(path => path.startsWith(`${normalizePath(root)}/.release-work`))).toBe(false);
    expect(watched.some(path => path.startsWith(`${normalizePath(root)}/.npm-cache`))).toBe(false);
    expect(watched.some(path => path.startsWith(`${normalizePath(root)}/outputs`))).toBe(false);
    const changed: string[] = [];
    server.watcher.on("change", path => changed.push(normalizePath(path)));
    writeFileSync(source, "export const value = 2;");
    await expect.poll(() => changed).toContain(normalizePath(source));
  } finally {
    await server.close();
    const actual = realpathSync(root);
    const child = relative(scratch, actual);
    if (!child || child.startsWith("..") || isAbsolute(child)) throw new Error("Refusing fixture cleanup outside verified scratch child");
    rmSync(actual, { recursive: true });
  }
});
