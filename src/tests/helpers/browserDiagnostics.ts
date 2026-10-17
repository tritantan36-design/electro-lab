import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import type { ViteDevServer } from "vite";

type Request = { url(): string; resourceType(): string; failure(): { errorText: string } | null };
type Page = {
  on(event: "request" | "requestfinished" | "requestfailed", listener: (request: Request) => void): unknown;
  on(event: "domcontentloaded" | "load" | "close", listener: () => void): unknown;
  on(event: "pageerror", listener: (error: Error) => void): unknown;
  on(event: "console", listener: (message: { text(): string }) => void): unknown;
};

// Opt-in observation only: no waits, retries, timeout/launch changes, request
// interception or page/fixture mutations. Each process writes a distinct log.
export function browserDiagnostics(name: string) {
  const enabled = process.env.ELECTRO_BROWSER_DIAGNOSTICS === "1";
  const start = performance.now();
  const events: unknown[] = [];
  const mark = (event: string, details: unknown = null) => {
    if (enabled) events.push({ ms: Math.round(performance.now() - start), event, details });
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    mark,
    server(server: ViteDevServer) {
      if (!enabled) return;
      mark("server-created", { pid: process.pid, ignored: server.watcher.options.ignored });
      let previous = performance.now();
      timer = setInterval(() => {
        const now = performance.now();
        const watched = server.watcher.getWatched();
        const categories: Record<string, number> = {};
        for (const [directory, files] of Object.entries(watched)) {
          const category = directory.replaceAll("\\", "/").slice(server.config.root.length + 1).split("/")[0] || ".";
          categories[category] = (categories[category] || 0) + files.length;
        }
        mark("node-sample", { delayMs: Math.round(now - previous - 1000), cpu: process.cpuUsage(), memory: process.memoryUsage(), watchedDirectories: Object.keys(watched).length, categories });
        previous = now;
      }, 1000);
      timer.unref();
      server.watcher.on("ready", () => mark("watcher-ready"));
      server.watcher.on("error", error => mark("watcher-error", String(error)));
      server.httpServer?.prependListener("request", (request, response) => {
        const began = performance.now();
        mark("http-start", request.url);
        response.once("finish", () => mark("http-finish", { url: request.url, status: response.statusCode, durationMs: Math.round(performance.now() - began) }));
      });
      server.httpServer?.once("listening", () => mark("server-listening", server.httpServer?.address()));
    },
    page(page: Page) {
      if (!enabled) return;
      mark("page-created");
      page.on("request", request => mark("request", { url: request.url(), type: request.resourceType() }));
      page.on("requestfinished", request => mark("request-finished", request.url()));
      page.on("requestfailed", request => mark("request-failed", { url: request.url(), failure: request.failure() }));
      page.on("pageerror", error => mark("page-error", error.message));
      page.on("console", message => mark("console", message.text()));
      for (const event of ["domcontentloaded", "load", "close"] as const) page.on(event, () => mark(event));
    },
    finish() {
      if (!enabled) return;
      clearInterval(timer);
      mark("finished");
      const directory = resolve("outputs/rc62-test-01");
      mkdirSync(directory, { recursive: true });
      writeFileSync(resolve(directory, `${name}-${Date.now()}-${process.pid}.json`), JSON.stringify(events, null, 2), { flag: "wx" });
    },
  };
}
