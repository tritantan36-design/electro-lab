# Phase 7I — Performance validation & stable readiness

2026-10-01 · **NOT READY FOR STABLE PREPARATION**。

## Executive summary

- F7H-02：**CONFIRMED — repeated performance budget failure**。
- A17：**REGRESSED / PERFORMANCE REGRESSION CONFIRMED（主机预算意义）**。
- 五轮fresh-process全预算通过率 **1/5**，未满足至少4/5标准；万条recordsFilter在4/5轮超限，insightsAll、recordsLoad、backup各3/5轮超限。
- Production code changed：**NO**。只改benchmark、诊断/checker、benchmark config、新增harness tests和文档；没有产品/科学/数据库/UI/Android/Worker修改。
- 原7G预算不变，所有慢样本保留。没有commit/push/tag/release/version bump，也没有实施7J优化。

**确认的是当前主机不能稳定满足容量预算，不是已证明同一生产源码在7H后发生算法变化。** 运行环境/GC/JIT等具体原因仍分级记录，不把预算失败当作代码变更的因果证据。参考 [targeted diagnostic](PHASE_7I_PERFORMANCE_DIAGNOSTIC_REPORT.md)。7H当时的失败事实保留在 [7H report](PHASE_7H_FINAL_AUDIT_CLOSEOUT.md)，未改写。

## Benchmark method audit

旧流程：固定fixture生成/写fake DB → 9条链各调用一次并JSON/SHA fingerprint → 每链首计时一次 → 1次warmup → 5次计时（包括defined断言）→ nearest-rank p95取最大值 → 汇总JSON。单条旧命令已经是新Vitest进程；**不是说7H五轮共用进程**。但同命令100→1000→10000共享heap/JIT状态；首计时前已有fingerprint调用，并非冷启动。

新流程：每个run的每个规模都新Node/Vitest worker、全新fixture和fake-indexeddb → 写入准确规模 → 9条生产API fingerprint与7G after比较 → 每链3次warmup → **20个暖样本** → 保存min/median/p90/p95/max/mean/diagnostic population stddev、前/后5个median、完整raw/environment/CPU → DB close+delete → 新进程下一规模。5轮共15个不同PID；10000不继承小规模heap。每个子进程前5秒冷静期；本阶段不并行启动test/build/mobile/Android/audit/full gate，不杀用户进程。

采样边界：计时包含实际调用/await，不含环境采集、输出断言、GC observer flush。环境采集/样本列表仍有未计时分配，不能宣称零测量扰动。p95是20样本第19个排序值，不删第20个慢样本；max及raw始终保留。3warmups不能证明全部JIT稳定，因此比较前/后5样本而不直接归因。

旧`npm run benchmark`默认历史模式仍保留；正式新套件：

```powershell
node scripts/run-performance-validation.mjs validation-20261001-final
node scripts/check-performance-budget.mjs .release-work/phase7i-validation-20261001-final-run-1.json .release-work/phase7i-validation-20261001-final-run-2.json .release-work/phase7i-validation-20261001-final-run-3.json .release-work/phase7i-validation-20261001-final-run-4.json .release-work/phase7i-validation-20261001-final-run-5.json
node scripts/analyze-performance-validation.mjs validation-20261001-final
```

这些**已使用标签拒绝覆盖**；下次必须选新batch，不覆盖历史证据。runner/assertion明确检查预算：任一run FAIL则exit1；执行异常exit2。独立checker只读JSON，逐项actual/budget/delta/PASS/FAIL，还从完整samples重算p95防止reported/raw不一致。预算唯一配置是`scripts/performance-budget.mjs`，所有值与7G相同。20样本不是总体p95置信区间，主机结果不等于Android SLA。

## Environment evidence

Node v24.18.0 / Windows 10.0.26200 / i7-12800HX / 24logical CPUs；OS总内存16,898,142,208bytes。GC PerformanceObserver可用，记录kind1/4/8及时间线；未启用forced GC、未改电源设置。温度、功率、频率/热降频：**NOT VERIFIED**。不用Windows os.loadavg伪造负载，表中CPU busy为os.cpus累计时间差的近似整机均值，不是每核稳定性证明。

万条子进程，UTC开始时间，内存MiB、CPU秒、free GiB：

| Run | PID | Started UTC | RSS start→end | HeapUsed end | CPU user/system Δ | System busy | Free memory start→end | GC count / duration ms |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 40148 | 12:54:48.417 | 72.7→832.2 | 482.9 | 98.52 / 5.20 | 12.42% | 3.47→3.03 | 232 / 1728.2 |
| 2 | 21972 | 12:56:59.503 | 71.5→1049.0 | 712.7 | 37.11 / 4.83 | 15.29% | 3.73→2.69 | 238 / 1050.1 |
| 3 | 37220 | 12:58:00.920 | 72.6→955.7 | 180.1 | 80.91 / 6.95 | 17.35% | 3.55→2.97 | 247 / 1598.2 |
| 4 | 41540 | 12:59:55.731 | 72.9→981.0 | 712.8 | 106.91 / 6.75 | 16.80% | 3.57→2.65 | 240 / 2089.4 |
| 5 | 42288 | 13:02:19.971 | 72.4→783.7 | 261.5 | 70.03 / 5.01 | 13.79% | 3.48→2.61 | 237 / 1503.4 |

每个raw样本start/end还含timestamp、process uptime、RSS/heapUsed/heapTotal/external/arrayBuffers、process.cpuUsage()和全部core times；对应原始子进程JSON及analysis JSON保存，不用表中end值替代peak。上述采样不是独占主机：用户后台应用未关闭，因此不能宣称OS运行条件完全恒定。

GC回调可能晚于样本结束，旧sample-end即时匹配漏掉了部分事件。正式suite原始文件不覆盖；`analyze-performance-validation.mjs`用最终完整observer时间线按start/end区间重算并裁剪重叠时长。当前harness也在结束时重新匹配。仅修正diagnostic metadata，不改已测时长/预算/输出或丢样本；相关性不等于因果，observer不是完整stop-the-world追踪。

## Fresh-process results

100/1000规模每轮9操作的最大warm p95，括号表示全部预算判断：

| Size / budget | Run1 | Run2 | Run3 | Run4 | Run5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 100 / all≤20ms | 7.10 PASS | 7.00 PASS | 7.38 PASS | 7.33 PASS | 6.86 PASS |
| 1000 / all≤120ms | 264.13 FAIL | 51.29 PASS | 49.52 PASS | 244.17 FAIL | 226.83 FAIL |

1000失败均为insightsAll：Run1 median164.09/p95264.13；Run4 205.62/244.17；Run5 147.31/226.83ms。不得沿用7H短采样“1000稳定”的事实作为新套件结论。

10000每格为**median / p95 ms + PASS/FAIL**；主判定仍p95：

| Operation | Original p95 budget | Run1 | Run2 | Run3 | Run4 | Run5 |
| --- | ---: | --- | --- | --- | --- | --- |
| recordsLoad | 250 | 624.39 / 715.91 F | 168.16 / 179.77 P | 162.29 / 174.43 P | 441.66 / 650.03 F | 558.11 / 655.22 F |
| recordsFilter | 650 | 1979.63 / 2195.73 F | 469.10 / 558.19 P | 1343.90 / 1958.73 F | 1524.83 / 1705.74 F | 1826.66 / 2418.20 F |
| insightsSingle | 100 | 86.60 / 120.25 F | 26.12 / 28.69 P | 74.39 / 90.13 P | 59.45 / 77.61 P | 23.14 / 26.92 P |
| insightsAll | 600 | 1404.25 / 1622.85 F | 445.06 / 599.75 P | 1433.66 / 1945.46 F | 1843.12 / 2200.51 F | 392.44 / 423.33 P |
| electrolyteComparison | 20 | 2.37 / 3.62 P | 0.76 / 0.89 P | 2.39 / 4.84 P | 2.36 / 5.12 P | 0.72 / 0.91 P |
| parallelGroups | 50 | 17.86 / 20.96 P | 14.81 / 17.29 P | 36.57 / 54.37 F | 36.97 / 50.09 F | 14.73 / 15.91 P |
| detail | 5 | 0.53 / 0.67 P | 0.49 / 0.69 P | 0.68 / 2.22 P | 1.03 / 1.57 P | 0.39 / 0.59 P |
| backupSnapshotAndJson | 250 | 200.10 / 218.29 P | 194.65 / 207.42 P | 437.40 / 674.81 F | 560.23 / 753.36 F | 221.01 / 282.06 F |
| csvPreparation | 60 | 47.88 / 49.88 P | 44.86 / 47.93 P | 138.43 / 199.95 F | 140.51 / 210.15 F | 46.77 / 57.31 P |
| All 27 budget checks | — | FAIL | PASS | FAIL | FAIL | FAIL |

未按最好的一轮判定。recordsFilter4/5、insightsAll3/5、recordsLoad3/5、backup3/5均超原预算，符合文档确认失败标准；不能关闭为environment variance。50.09等轻微边界超限不是主要阻断理由，其他链存在数倍超限且median同时偏高。

## Hotspot breakdown

见 [diagnostic report](PHASE_7I_PERFORMANCE_DIAGNOSTIC_REPORT.md)。profiling只在单独进程通过benchmark-only Vite AST transform给当前实际函数加计时，源码文件不写入profiling；global structuredClone暂时包装、finally恢复。**正式五轮不启用插件或clone包装**。运行实际算法并再次核对output SHA；不以自写算法替代生产链。

recordsFilter拆input-ready / predicates / sort / normalized item mapping / numeric+date formatting / VM assembly；insightsAll拆selection / complete-condition key+grouping / Mean-SD / best group / ranking / series-VM / formatting；recordsLoad拆query（含fake clone）/clone内部/normalize+mapping；backup拆五表read（含内部clone）/clone/JSON；CSV拆row mapping/ISO formatting/quote/string assembly。

父span inclusive包含子span，self为扣除已观测子span，不可将所有inclusive相加。高频函数每次取时会显著增加开销，profiling不是预算数值，更不能将CSV instrumented512ms与正式50ms直接比较。初始probe中异步readDatabaseSnapshot的普通函数span只计Promise构造；实际read时长以外层stageAsync为准，最终诊断已补齐，原probe不覆盖。

## JIT / GC / memory review

recordsFilter前5→后5 median：Run1 2177.32→1977.32；Run2 469.15→458.91；Run3 **485.25→1660.41**；Run4 1430.41→1566.31；Run5 1676.11→1419.04ms。没有一致的“后段恢复稳定”，warmup不足不能作为已确认唯一解释。insightsAll与CSV前后趋势也随run不同。

recordsFilter GC-overlap p95为16.99/8.09/12.35/14.57/14.85ms，duration相关系数0.15/0.19/0.00/-0.14/0.05；与秒级超限相比很小。insightsAll相关系数0.61/0.30/0.18/0.50/-0.03；recordsLoad和backup部分相关更强。结论：**存在部分GC相关，GC不是已证明的全部根因**；不能把未匹配即时0次当真。

fresh-process RSS start均约72MiB，end为832/1049/956/981/784MiB，不是跨run单调增长；HeapUsed end约483/713/180/713/262MiB，观测点受GC时机影响。每轮fake DB清理并进程退出；fixture数/SHA一致，没有叠加10000条。Intl数值缓存仍原生产代码的0…20 precision有界Map；没有修改缓存。未获得retained-heap/path证据，**不判memory leak**。高分配/native locale cost/内存压力为可继续诊断候选，不能因end heap大直接宣称泄漏。

## Functional equivalence and source boundary

全部5轮×3规模×9链，**135个output fingerprints与7G after完全相等**；每规模5轮fixture SHA完全相等：

- 100：`111a8afe2e73f45e66650cbe270727249ec20ad569d32352f2f63491dcca5e17`
- 1000：`7dd70b0069304858684d8ff09bf3406c70c0e33a5b0a96e93fb08794ddada464`
- 10000：`e4faedd6c3093909523f44bfcd498d6a50382a13a18288981a6837e362cbcf02`

三个单独profile进程也核对所有9条输出一致。100条fixture电解液comparison为空，不能宣称其0.xms证明有效比较容量；1000/10000使用既有有效比较子集。

修改范围10个非docs文件：原capacity.benchmark.ts、vitest.benchmark.config.ts；新增capacityMeasurements.ts/capacityProfile.ts、performanceHarness.test.ts及5个scripts（budget、checker、runner、profile plugin、analysis）。package/lock/dependencies未改。原260个保护文件前后SHA相同，其中包含全部生产算法/数据库/UI/native/Worker、版本/schema及其他既有源码/config/tests。

发布治理的完整sourceDigest包含benchmark/tests/scripts，因此由7G/7H的`1cc1e1c…`变为`b562ea1b0e7611df686a4bf72a521baedfffc48db47e583ae5a4bd6c507f00a0`（最终核对）；**不能谎称整个执行输入摘要未变**。保持相同的是生产文件。没有构建新APK，7H旧Debug仍带当时摘要，不认证为7I current-source artifact。

原始采样/summary/environment/GC保存在`.release-work/phase7i-validation-20261001-final-*`；suite SHA256 `d505534365fbd38d5461d90f0e1876c25b188fa8fe22f9b3fc02016041462cda`。本轮JSON共约67.7MiB（含combined重复raw与profile），忽略目录、保留全部样本，非正式release archive；没有清理/覆盖旧7G/7H证据。

## Quality gates / scope

| Stage / command | Exit | Evidence |
| --- | ---: | --- |
| Before harness: npm test | 0 | 55 files / 589 tests |
| Before harness: npm run lint | 0 | PASS |
| Before harness: npm run typecheck | 0 | PASS |
| After harness: npm test | 0 | 56 files / 596 tests，包括p95/raw、budget fail-closed、GC匹配和profiler契约 |
| After harness: npm run lint | 0 | PASS |
| After harness: npm run typecheck | 0 | PASS |
| git diff --check | 0 | PASS；untracked新增文件另检查 |
| New stabilized suite runner | **1** | 15 children功能断言exit0；显式budget断言4轮失败，不等于执行异常 |
| Independent budget checker, 5 combined JSON | **1** | 逐项PASS/FAIL及delta，与runner一致 |
| GC/environment postprocessor | 0 | 完整时间线重算，原raw未覆盖 |
| Probe / final-diagnostic / final-hotspot profile | 0（各） | 实际函数拆分与9输出一致；不用于预算放行 |

初次harness typecheck遇到Node22类型没有PerformanceObserver.supportedEntryTypes，已改为observe try/catch availability，不改生产代码。之后类型门通过。探查命令的单次拼写/打印错误不作为产品gate结论。

因为F7H-02未关闭，按文档未触发PASS分支的Web/mobile/Android/audit/full/image gates，不借用7H通过冒充本轮重新执行。也没有新APK/签名或副本归档。

## Final verdict

**F7H-02 CONFIRMED · A17 REGRESSED · NOT READY FOR STABLE PREPARATION**。

生产代码未改；确认当前环境下多fresh-process、多样本预算失败，具体原因仍非唯一。下一阶段建议 **Phase 7J — Targeted Performance Remediation**，范围/风险见诊断报告，等待用户授权。Checklist继续BLOCKED，不执行clean commit、bump、签名、release。A01–A16/A18/A19状态不因此次性能诊断被重写。
