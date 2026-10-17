import { resolve } from "node:path";
import { normalizePath, type ServerOptions } from "vite";

// Vite's watcher does not read .gitignore. Project-local release workspaces
// contain historical checkouts/Gradle caches, not inputs to live test fixtures.
// Anchor to THIS root: a legitimate fresh checkout may itself live under its
// parent's .release-work, and its real source must still be watched.
export function browserFixtureWatch(root = process.cwd()): ServerOptions["watch"] {
  return {
    ignored: [".release-work", ".npm-cache", "outputs", "android", "dist", "dist-mobile"]
      .map(directory => `${normalizePath(resolve(root, directory))}/**`),
  };
}
