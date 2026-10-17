# RC62-TEST-01 Browser / Interaction Timeout Investigation

2026-10-17 · Owner-authorized diagnosis and root-cause-only repair.

## Baseline and preserved failures

Start: clean `ce565e5`, source-bearing baseline `28af8eda49a35fb752a71a667f028191ad03d1d9`, source `6ce4690bb049de4bb4305bd3d6a004eca6d3ef5f16156bad8b896cece2d64d74`. Original full run: 939 PASS / 4 FAIL, 74 files, 253.12s; exact case names/errors remain in [pre-release audit section16](1_0_62_VC63_PRE_RELEASE_FULL_AUDIT.md#16-resumed-audit--2026-10-17--rc62-test-01-stop). That historical FAIL is not replaced by later PASS.

All new stdout/stderr and detailed per-process JSON are retained, without overwriting, under `outputs/rc62-test-01/`. Four individual original-case invocations retain maxWorkers=2 and original timeouts/assertions: A05 Shanghai reproduced its 30s goto failure; Calculate, reaction-template and focus cases passed individually (13.69/24.79/13.82s process durations), showing load-sensitive behavior, not four consistently failing assertions. The other cases excluded by testNamePattern are diagnostic selection only, never full-gate evidence.

`four-cases-diagnostic-before.log` reruns the four exact cases together with maxWorkers=2: all three goto failures reproduced, focus passed with severe startup delay; 3 FAIL / 1 PASS, 80.44s. The original 5s focus timeout did not independently reproduce on every run; its original failure is preserved, not relabeled PASS or claimed deterministic. No retries or timeout changes were introduced.

## Observations and cause

Vite v8's actual resolveChokidarOptions ignores .git/node_modules/test-results/cache/outDir but **does not consume .gitignore**. All five real-browser suites create Vite at the project root; none excluded `.release-work`. Existing partial ignores in two suites omitted it. Project-local historical/fresh checkouts, Gradle/runtime scratch and caches therefore became live watcher inputs. listen() returned before the asynchronous recursive crawl had finished; early watcher-ready events did not certify that the root crawl was drained.

Under the unchanged two-worker load, watcher traversal consumed Node CPU/system I/O and delayed Node timers/HTTP/CDP processing. This is a fixture-server resource-scope defect, not a need to wait longer for a port. Git-ignored scratch remaining on disk is valid required evidence; deleting evidence is not the fix.

| Diagnostic JSON (before → after) | Max watched directories | Max observed Node timer delay | First load from server setup |
| --- | --- | --- | --- |
| auditRemediationPhase1Browser | 9536 → 94 | 5723 → 2579ms | timeout → 4493ms |
| calculateManagementWorkflow | 7418 → 94 | 5267 → 1293ms | timeout → 2634ms |
| reactionTemplateManagement | 6987 → 94 | 7327 → 2477ms | timeout → 4227ms |
| phase7dInteraction | 10188 → 94 | 5938 → 1332ms | 34454 → 2467ms |

Before-fix watched scratch entry counts reached 21934–27119 per process; after-fix counts are zero. Existing caches, original concurrency and product code remained in place. These instrumented measurements are diagnosis, not a product performance SLA. Initial after-run also included lint/typecheck activity; the clean full gate will run tests without parallel builds.

Focus marks before: test start38409ms, initial focus40412, Tab40800, Shift+Tab40914, background containment40921. After: start2512, initial2555, Tab2562, Shift+Tab2564, containment2566. All original focus assertions pass; no focus-trap/animation/interaction implementation was changed.

Classification: **A confirmed** (fixture watcher scope / server event-loop starvation), **B host-side resource contention caused by A**, not evidence of Chromium crash/OOM or a CI-only issue. **C/D not found**: no observed page exception or failed functional/focus assertion; no product-block/focus rewrite justified. This does not claim exhaustive absence of every possible browser defect. For the intermittent historical focus timeout, attribution to the same resource starvation is supported by multi-second event-loop stalls and unchanged focus assertions recovering after the single infrastructure repair; the exact original run had no per-step trace.

## Minimal repair and diagnostics

- Shared browserFixtureWatch excludes only this checkout's generated .release-work/.npm-cache/outputs/android/dist/dist-mobile subtrees. Applied to all five copies of the same root-server setup; existing asset/UI source remains served and watched. Absolute root anchoring preserves legitimate source in nested fresh checkouts inside a parent's .release-work.
- Optional `ELECTRO_BROWSER_DIAGNOSTICS=1` observes server listen/readiness, HTTP finish/status/duration, browser requests/failures/console/page errors/load, Node timer delay/CPU/memory/watcher categories and focus checkpoints. Distinct timestamp/PID JSON files; no interception, injected page logic, waits, launch flags, retries or changed deadlines.
- Actual HTTP observation uses the server request listener (middleware appended after Vite's terminal stack did not see handled requests in the first diagnostic run; those missing HTTP samples are not represented as missing network traffic).
- No changes to vitest concurrency/config/timeouts, existing assertions/negative cases, application source, scientific calculations/schema/UI/data, dependencies, security exception/fingerprints, signing or versions.

## Targeted verification

`targeted-after.log`: all five existing browser suites **94/94 PASS** with maxWorkers=2 and original deadlines/assertions. The initial added watcher-test fixture failed because its key lookup normalized the expected path but not Windows getWatched() keys; log retained (95 PASS / 1 new-test FAIL overall). Corrected both sides' path representation, retaining every assertion. `watcher-regression-corrected.log`: **2/2 PASS** including real HTTP serving, scratch exclusion and actual live-source change notification. New root-anchoring regression covers a fresh checkout nested under .release-work. No evidence was deleted to obtain PASS.

Canonical lint/typecheck/diff-check PASS during targeted phase. These are not a clean full-gate certification. Next: exact commit, verify clean baseline, rerun canonical tests with maxWorkers=2, lint/typecheck/diff, Web/Mobile/sync/Android Debug and fresh security/signing checks. Only all full gates PASS may reopen 1.0.62/vc63 RC preparation; no version bump/APK/Stable promotion has occurred at this commit.

Current Stable1.0.61/vc62 remains SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`; offline recovery PENDING/NOT VERIFIED. No tag/push/public distribution.

## Clean full-gate result — RC62-TEST-01 RESOLVED

Clean repair HEAD `13341ef4f199a3fc4e726f764375715777ba2fa5`, source `0acbbcd279e6110b25d6d428d0493d0b585f7520d74420021f0c72f337dc140c`. `clean-full-tests.log`: **75 files / 945 tests PASS**, 106.79s, original maxWorkers=2; diagnostics off, no parallel build during tests. `clean-lint.log`, `clean-typecheck.log`, `clean-build.log`, `clean-build-mobile.log`, `clean-android-debug.log`: canonical commands exit0, including Capacitor sync and assembleDebug (34s). Diff-check PASS, worktree/index clean. Existing plugin-timing/chunk>500k/route-unknown/flatDir/Gradle-deprecation warnings retained, not waived or threshold-adjusted.

`unchanged-contracts.log`: TypeScript AST comparison against ce565e5 confirms every existing expectation call and numeric literal (including deadlines/test data) unchanged in all five suites; vitest.config.ts/package.json unchanged. This is additional preservation evidence, not replacement for actual full execution.

Fresh security evidence `.release-work/security-exception-vXiCij/RESULT.json` / `clean-security.log`: actual exit0, **CONDITIONAL PASS**; rootFull exit1 / exact single advisory / 8 High affected entries, other three audits exit0/zero; new independent install and both32-test suites PASS on this exact HEAD/source. Legacy signing readiness exit0 / LEGACY SIGNING CONTINUITY VERIFIED. All106 protected snapshot files still byte-identical after these gates. No product or governance policy change.

Release blocker resolved; only now resume owner-authorized RC preparation. This result does not certify a future bumped version, Release APK or device acceptance; those gates remain separate. Original failures and diagnostic selection logs remain intact.

## Subsequent version gate — separate blocker, not RC62-TEST-01 reopening

Authorized version-only commit `2f358d1df8e68e5295a392d1f5fe1e55bf1766b3` changes appMeta to1.0.62/vc63; source `56bba963d22dd0909ca2c04600fb4c8b66cb7ec758ecf0df335b3393fff993ee`. Clean version rerun `rc-full-tests.log`: 74 files PASS / 1 FAIL; 944 tests PASS / 1 FAIL, 91.52s, maxWorkers=2. All four original timeout cases passed again. Sole failure: releaseGovernance.test.ts:42 expects literal1.0.61/vc62 instead of the authorized new version. Browser investigation is RESOLVED; new **RC62-VERSION-01** stops release per original owner prompt. No existing version assertion was changed, no post-failure lint/build/security/signing was attempted and no Release RC exists. See [RC preparation report](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md). Narrow test-expectation synchronization requires separate direction; do not waive/remove the gate or reset the version to conceal failure.
