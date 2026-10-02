import { cpus, freemem, totalmem, platform, release } from "node:os";
import { PerformanceObserver, performance } from "node:perf_hooks";
import { summarizeSamples } from "../../scripts/performance-budget.mjs";

export function environmentSnapshot() {
  const cores = cpus();
  return { timestamp: new Date().toISOString(), node: process.version, os: `${platform()} ${release()}`,
    cpu: cores[0]?.model, logicalCpus: cores.length, pid: process.pid, uptimeSeconds: process.uptime(),
    memory: process.memoryUsage(), cpuUsage: process.cpuUsage(), systemFreeMemory: freemem(), systemTotalMemory: totalmem(),
    systemCpuTimes: cores.map(core => core.times), thermalAndPowerState: "NOT VERIFIED", windowsLoadAverage: "NOT APPLICABLE" };
}

export interface GcEvidence { startTime: number; duration: number; kind: number | null }
export function matchGc(gc: GcEvidence[], start: number, end: number) {
  const nearby = gc.filter(entry => entry.startTime < end && entry.startTime + entry.duration > start);
  return { gcCount: nearby.length, gcDurationMs: nearby.reduce((sum, entry) => sum + Math.min(end, entry.startTime + entry.duration) - Math.max(start, entry.startTime), 0), gcKinds: nearby.map(entry => entry.kind) };
}
export function observeGc() {
  const entries: GcEvidence[] = [];
  let available = true;
  const observer = new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      const detail = (entry as typeof entry & { detail?: { kind?: number } }).detail;
      entries.push({ startTime: entry.startTime, duration: entry.duration, kind: detail?.kind ?? null });
    }
  });
  try { observer.observe({ entryTypes: ["gc"] }); } catch { available = false; }
  return { entries, availability: available ? "AVAILABLE" : "NOT AVAILABLE", stop: () => observer.disconnect() };
}

export async function measureStable(operation: () => unknown | Promise<unknown>, gc: GcEvidence[], warmup = 3, count = 20) {
  if (warmup < 3 || count < 20) throw new Error("Stable measurement requires >=3 warmup and >=20 samples");
  for (let i = 0; i < warmup; i++) {
    if (await operation() === undefined) throw new Error("Missing warmup output");
    await new Promise<void>(resolve => setImmediate(resolve));
  }
  const raw = [];
  for (let i = 0; i < count; i++) {
    const before = environmentSnapshot();
    const start = performance.now();
    const output = await operation();
    const end = performance.now();
    if (output === undefined) throw new Error("Missing measured output");
    const after = environmentSnapshot();
    await new Promise<void>(resolve => setImmediate(resolve)); // Flush observer outside timed interval.
    raw.push({ index: i, durationMs: end - start, startTime: start, endTime: end,
      before, after, cpuDelta: { user: after.cpuUsage.user - before.cpuUsage.user, system: after.cpuUsage.system - before.cpuUsage.system },
      ...matchGc(gc, start, end) });
  }
  const samples = raw.map(sample => sample.durationMs);
  return { samples, raw, ...summarizeSamples(samples), firstFive: summarizeSamples(samples.slice(0, 5)), lastFive: summarizeSamples(samples.slice(-5)),
    outlierDiagnostic: raw.filter(sample => sample.durationMs > summarizeSamples(samples).medianMs * 1.5).map(sample => sample.index),
    discardedSamples: 0 };
}
