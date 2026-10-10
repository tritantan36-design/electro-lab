# A11 calibration baseline

From the repository root, run sequentially with no concurrent tests/builds:

```powershell
node scripts/performance/a11-baseline.mjs
node scripts/performance/a11-baseline.mjs --counts
node scripts/performance/a11-baseline.mjs --cold
```

Requires existing Node/npm, Vite/React/TypeScript and Playwright Chromium. Uses the same local Playwright fallback as product browser suites; no dependency installation or package mutation. Windows restricted sandboxes may need execution approval (temporary module cache rename/browser launch).

Every invocation writes a new timestamp/source-digest directory under outputs/performance, with exclusive-create baseline.json including raw samples, metadata, diagnostics and errors. Failed/exploratory runs are not overwritten. This is unrelated to APK delivery authority.

The deterministic test-only fixture reuses canonical seeds and regression, creates 100/500/1000 curves in four groups, balanced or 70% ammonia history, with manual current and fitted history. The 1000/history-heavy cases also have 50/200 points per fitted curve. Empty/partial rows are transient fitting inputs, not invalid persisted payloads. Data is seeded into a fresh browser-context IndexedDB only. No production entry imports this fixture.

Normal mode: 3 warm-up + 10 measured runs per UI/micro scenario; 20 repeated group/detail cycles. Latency is browser performance.now before Playwright action to visible target plus two rAFs. It includes transport/actionability/layout/frame scheduling, is not React commit time and does not await chart animation completion. Private chart-data mapping is replicated as a tiny microbenchmark proxy; actual chart behavior is also exercised in real fitted UI. Micro timings are browser JS, not UI latency. No hard timing assertion.

Counts mode: diagnostic-only single action, with in-memory AST transforms wrapping function entry counters. Never use these instrumented timings as the main latency baseline. Counts include all renders in the measured window, not a promise that React has one commit. No files are transformed on disk or compiled into production bundles.

Cold mode: 3 warm-up documents + 10 measured first Settings navigations after reload and DB seed, for each dataset. Module/server/OS/browser caches remain warm: cold-ish navigation, NOT true cold process/app launch. Normal-mode first-navigation single observations are exploratory only.

Long tasks use PerformanceObserver when available. Heap is performance.memory exploratory, no forced GC/no leak verdict. React commit counts NOT MEASURED; entry counters are not commits. Production uses unmodified real App, UI, hooks, canonical commands and IndexedDB. Do not compare these desktop dev numbers directly with Android hardware or production build latency.
