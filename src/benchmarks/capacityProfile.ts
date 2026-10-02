import { performance } from "node:perf_hooks";

interface Span { calls: number; inclusiveMs: number; selfMs: number }
interface Frame { start: number; children: number }
export function createProfileCollector() {
  const totals = new Map<string, Span>();
  const stack: Frame[] = [];
  const enter = (label: string) => {
    const frame = { start: performance.now(), children: 0 };
    stack.push(frame);
    return () => {
      const elapsed = performance.now() - frame.start;
      stack.pop();
      if (stack.length) stack[stack.length - 1].children += elapsed;
      const prior = totals.get(label) ?? { calls: 0, inclusiveMs: 0, selfMs: 0 };
      prior.calls++;
      prior.inclusiveMs += elapsed;
      prior.selfMs += Math.max(0, elapsed - frame.children);
      totals.set(label, prior);
    };
  };
  return { enter, stage<T>(label: string, operation: () => T): T { const finish = enter(label); try { return operation(); } finally { finish(); } },
    async stageAsync<T>(label: string, operation: () => Promise<T>): Promise<T> { const finish = enter(label); try { return await operation(); } finally { finish(); } },
    reset: () => { totals.clear(); stack.length = 0; }, snapshot: () => Object.fromEntries(totals) };
}

declare global {
  // Installed only in the optional benchmark-only transform process, never production.
  var __phase7iProfile: ReturnType<typeof createProfileCollector> | undefined;
}
