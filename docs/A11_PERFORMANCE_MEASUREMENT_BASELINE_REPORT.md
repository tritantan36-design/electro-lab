# A11 Performance Measurement & Bottleneck Baseline

2026-10-10（Asia/Shanghai）。A11-1：MEASURE / PROFILE / REPORT；没有实施性能优化。

## 1. Executive Summary

**A11 PERFORMANCE MEASUREMENT BASELINE COMPLETE / MEASUREMENT PASS / REPRODUCIBLE**。

真实 App + IndexedDB + Chromium 的 8 组数据集完成 warm 计时、独立调用计数、cold-ish 文档重载导航。正式计时记录 160 个 scenario 条目，cold 8 个，每个 warm UI/JS 场景 3 次预热 + 10 次记录，另有 20 次 group↔detail。没有 timing 硬断言。

主要热点是历史密集分组列表及 200 点拟合 UI。1000 curves / 70% ammonia history / 200 points 时，group 打开 median 247.95 ms、p95 283.90 ms；fitted 打开 240.75/307.20 ms，修改 203.15/243.60 ms。这些是桌面 dev 端到端指标，不是 Android 或生产 build 数值。是否值得 A11-2 取决于真实用户是否达到该规模；不能将压力规模直接视为常用规模。

无生产源码、依赖、schema、UI、计算或数据逻辑修改；只新增独立 measurement harness/fixture、结果与文档。Stable 不变，A11-2 未执行。

## 2. Scope / Non-Scope

测 Settings、标曲管理入口、四组 current/history、current detail、versioned manual、history-based fitted、point edit、20 次返回/再进入，以及 normalize/pipeline/valid points/regression/chart-data proxy。

不测 Android、真正冷进程启动、production bundle、全功能性能、React commit duration、精确堆泄漏或持久化吞吐。不扩大到 Reaction/Electrolyte/Backup：没有本轮证据要求扩大范围。不做 memo/cache/index/virtualization/lazy load/filter-before-normalize/算法重写/分页等优化。

## 3. Starting Git / Source Identity

START_HEAD：`6554e2e7e0a4bdab1944b1a94d6e6a21739ae6e7`；log -20 确认 A10 closeout 已存在。开始时 worktree/index clean，unstaged/staged diff 和 diff --check 无差异。

START_SOURCE_DIGEST：`cee026d2dab57077c4badb7cd2a086cf92211b63ad27ab005176bbd1bcfea496`。

正式 warm/count/cold 三组均记录同一新增 harness source：

```text
electrocatalysis-source-v2-lf
72b01e0dcf90051d406fe8489b2be23eff642c70b01fc8b5d6a0a7e283390750
```

这是 END_SOURCE_DIGEST；新增 benchmark/test 文件属于 canonical source，变化合法，不意味着 production 改动。结果 header 的 HEAD 是执行起点，新增 harness 当时未提交；source hash 标识实际工作字节，最终精确 commit 将保存相同 harness。docs/results 不进入该 digest。

## 4. Measurement Environment

| 项目 | 实测环境 |
|---|---|
| OS | Windows / win32 10.0.26300 |
| CPU | 12th Gen Intel Core i7-12800HX，24 logical CPUs |
| RAM | 16,898,142,208 bytes（约 15.74 GiB） |
| Node / npm | v24.18.0 / 11.16.0 |
| Chromium / Playwright | 151.0.7922.34 / 1.62.1 |
| viewport | 390 × 844 |
| 模式 | headless，Vite development，真实 App/DOM/IndexedDB，无 StrictMode |

三个正式进程顺序执行，无同时运行 full test/build；未降频/固定 CPU affinity/关闭所有外部进程，OS 调度与 GC 噪声仍存在。不将浏览器数字等同 OPPO/Android 真机。

## 5. Benchmark Harness

入口：`node scripts/performance/a11-baseline.mjs`；`--counts` 与 `--cold` 独立调用。复现说明见 [README](../scripts/performance/README.md)。不修改 package.json/locks，不安装依赖。

测试-only `src/tests/performance/a11.html/a11.tsx` 复用真实 ElectroCatalysisApp、canonical seeds/regression/backup validation。每 dataset 独立 browser context，清空其测试 IndexedDB 再 seed；不接触用户浏览器数据。版本、ID、峰位/current group 通过 canonical 备份 validator，空/partial rows 仅为 transient fit 输入；未持久化不合法点。

计时从浏览器 performance.now（Playwright action 之前）到目标可见 + 双 rAF，包含 transport/actionability/scroll/layout/frame scheduling，不只计 click Promise。双帧不是“所有未来 React/动画任务都完成”的证明，尤其不等 chart animation 完成。instrumentation 只由 counts 测试服务器内存 transform 注入，未写入生产文件或生产入口。

输出使用时间戳/source 子目录、exclusive-create JSON，保留原始样本、min/max/median/nearest-rank p95、DOM、long tasks、exploratory heap、环境及失败信息。10 个样本的 p95 即最大值，不能当作精确总体分位数。零微计时表示低于约 0.1 ms timer 分辨率，而非真实零成本。

正式证据：

- [Warm 原始结果](../outputs/performance/a11-20261010101510777-72b01e0dcf90/baseline.json)
- [Counts 原始结果](../outputs/performance/a11-20261010102103337-72b01e0dcf90-counts/baseline.json)
- [Cold-ish 原始结果](../outputs/performance/a11-20261010102335443-72b01e0dcf90-cold/baseline.json)

原字节 SHA256 分别为 `1ca029f75c287c1599213aacdebe9129027c23847ba584c28b9ca8ac9f458b43`、`9604929f07be75e0abc4c2046bd4658b92fae82dbcb4ea3d313e80fda4cdd8ee`、`1b8c4794ca2daa1666627f093214b1562ef3ed0012f03ca31effa9b324fb0b25`。已独立读取三份 JSON 校验 COMPLETE、dataset validation、原始 samples 与 min/max/p95 相符。

本地还保留 `a11-20261010100719622-b816039af4eb` 的 FAILED（历史按钮选择器错误，未改产品）及 `a11-20261010100904681-b82f738b5da1` 探索记录（脚本修改触发 HMR）。这两组不用于正式数字；固定 harness 后独立重跑，不覆盖旧证据。正式三组源码一致。

## 6. Dataset Matrix

| N | 均匀 groups | history-heavy groups | points/history curve |
|---|---|---|---|
| 100 | 25/25/25/25 | 70/10/10/10 | 5 |
| 500 | 125/125/125/125 | 350/50/50/50 | 5 |
| 1000 | 250/250/250/250 | 700/100/100/100 | 5 |
| 1000 | 不额外扩展 | 700/100/100/100 | 50、200 |

四组为 NH3、NO2、Oxime 1.35、Oxime 1.95，每组一个 manual current，其余 fitted history，version 连续、parent 指向该组基础曲线，固定非随机 seed。所有有效 fitted 点从零浓度 blank 开始；micro 的 mixed 另外加一空行和两个 partial rows，canonical validCurvePoints 仍返回正确 count，fit.ok=true。数据总量和四组 UI count、fitted row count/chart、导航/未保存编辑后 DB 曲线原样均有语义检查。

## 7. Settings Open Results

单位 ms；warm 为 median/p95，cold-ish 是重载文档、重新 seed 后首次 Settings 导航（非冷 process；缓存仍暖）。

| N / distribution / points | warm | cold median/p95 | cold min/max |
|---|---|---|---|
| 100 balanced / 5 | 83.15/86.40 | 109.35/149.20 | 84.20/149.20 |
| 100 heavy / 5 | 82.40/84.10 | 92.05/118.30 | 82.00/118.30 |
| 500 balanced / 5 | 83.15/85.00 | 116.30/150.30 | 84.40/150.30 |
| 500 heavy / 5 | 83.40/84.10 | 99.35/117.60 | 82.50/117.60 |
| 1000 balanced / 5 | 83.10/84.30 | 116.25/152.50 | 83.40/152.50 |
| 1000 heavy / 5 | 84.15/85.00 | 117.75/136.10 | 84.30/136.10 |
| 1000 heavy / 50 | 84.40/86.20 | 115.05/132.90 | 83.50/132.90 |
| 1000 heavy / 200 | 83.15/85.40 | 101.20/135.20 | 99.80/135.20 |

warm DOM 149 nodes，各规模相同。未发现有意义的 N 退化；cold 有更高调度/首次布局成本但无稳定单调规模趋势。**NO OPTIMIZATION RECOMMENDED**。正常模式单次 first-settings 仅探索值，不代替 cold 3+10。

## 8. Calibration Manager Results

| N / distribution | median/p95 ms（5 points） |
|---|---|
| 100 balanced | 74.55/86.00 |
| 100 heavy | 83.15/84.10 |
| 500 balanced | 83.20/84.00 |
| 500 heavy | 83.05/84.40 |
| 1000 balanced | 82.80/85.20 |
| 1000 heavy | 67.40/85.50 |

1000 heavy 50/200 点分别 83.20/84.50、83.65/84.30。DOM 96，manager 函数 entry 1，normalize 0。没有把分组列表生成放在一级入口执行。**NO OPTIMIZATION RECOMMENDED**。

## 9. Group / History Results

| N/distribution/points | group0 median/p95 | min/max | DOM nodes |
|---|---|---|---|
| 100 balanced/5 | 83.25/99.50 | 64.90/99.50 | 310 |
| 100 heavy/5 | 99.30/117.80 | 98.60/117.80 | 760 |
| 500 balanced/5 | 115.75/116.70 | 98.50/116.70 | 1310 |
| 500 heavy/5 | 148.35/166.50 | 131.70/166.50 | 3560 |
| 1000 balanced/5 | 132.05/149.80 | 115.90/149.80 | 2560 |
| 1000 heavy/5 | 182.15/248.40 | 165.00/248.40 | 7060 |
| 1000 heavy/50 | 224.15/348.40 | 165.90/348.40 | 7060 |
| 1000 heavy/200 | 247.95/283.90 | 215.40/283.90 | 7060 |

1000 heavy 200 点的另外三组（各 100 条）：150.45/166.30、147.95/165.00、147.45/165.70，全部原始组结果见 JSON。它们虽行数小，仍 normalize 全库。大组 10 次记录均采到 long task；既有探索运行也呈同方向退化，但只固定后的运行作为数值 authority。

实测是列表 DOM、全库 normalize/回归与布局共同候选，不能将端到端与 micro 的差直接当作精确“React 耗时分解”。

## 10. Detail / Manual Editor Results

| N/distribution/points | detail median/p95 | manual median/p95 |
|---|---|---|
| 100 balanced/5 | 67.50/84.10 | 166.75/167.70 |
| 100 heavy/5 | 82.70/84.80 | 166.75/169.20 |
| 500 balanced/5 | 83.70/85.30 | 166.25/167.50 |
| 500 heavy/5 | 83.05/84.00 | 166.10/167.80 |
| 1000 balanced/5 | 84.10/84.90 | 166.40/167.60 |
| 1000 heavy/5 | 83.40/85.10 | 167.10/266.70 |
| 1000 heavy/50 | 83.55/84.90 | 166.45/169.20 |
| 1000 heavy/200 | 83.50/85.50 | 165.85/171.90 |

detail DOM 89、manual 102；每次均只 2 次 normalize，无全库 normalize。仍有 find/filter/version 扫描可能，但计时未显示其成为热点。manual 单次 266.70 ms outlier 保留，不据此宣称可重复退化。固定 actionability/scroll/双帧成本不可解释成纯计算。**NO OPTIMIZATION RECOMMENDED**。

独立 detail 指标针对 manual current；fitted history detail 在 editor setup 中真实打开，但未单独记录其延迟。因此上述无热点结论不能外推为“200点历史详情的表格/图表也已证明很快”。

## 11. Fitted 5 / 50 / 200 Point Results

固定 1000 heavy 数据集；历史曲线→基于此创建新版本；单点信号编辑→chart DOM 可见 + 双帧。

| points | open median/p95 | open min/max | update median/p95 | update min/max | DOM |
|---|---|---|---|---|---|
| 5 | 99.80/120.30 | 98.90/120.30 | 63.15/81.30 | 58.90/81.30 | 310 |
| 50 | 152.05/196.90 | 127.60/196.90 | 78.40/132.10 | 53.50/132.10 | 1075 |
| 200 | 240.75/307.20 | 187.40/307.20 | 203.15/243.60 | 161.70/243.60 | 3625 |

每次 open：2 normalize、3 领域/数值回归、4 validPoints；每次 update：1 normalize、2 回归、3 validPoints。函数 entry editor/CurveFitCard 各 1，不能等同 React commit count。200 点 open/update 分别记录到 14/10 个 long task（10 次采样累计，可每次多个）。

单次 validPoints/regression/chart-data proxy 的 median 为 0～timer resolution 以下，p95 至多约 0.1 ms（该数据集），不是 UI latency。chart proxy 是现有 valid point→XY map 等价操作，**不是 Recharts 内部生成/布局时间**；实际 chart 已在 UI 测量执行。无需优化单次 OLS，200 点 UI 才是候选。

## 12. Normalize / Filter / Sort Call Counts

独立 counts mode 只取每动作一次诊断，不用它的耗时/分位数做排名。

| N/distribution | group0 normalize | group1 normalize | group0 regression |
|---|---|---|---|
| 100 balanced | 125 | 125 | 120 |
| 100 heavy | 170 | 110 | 165 |
| 500 balanced | 625 | 625 | 620 |
| 500 heavy | 850 | 550 | 845 |
| 1000 balanced | 1250 | 1250 | 1245 |
| 1000 heavy（5/50/200） | 1700 | 1100 | 1695 |

curveForDisplay 与 normalize 数相同；manager entry/group entry 各 1。实测为 N+G，回归少 5（全库 4 manual + 当前组 manual 再展示一次）。代码对应：map 全库再 filter，随后每个 card 又展示 normalize。regression domain adapter 与 numeric kernel 分开计数且数相等，并非两份数值实现。

管理首页 0 normalize，detail/manual 2 normalize，fitted/update 如上，未发现单条详情/编辑全库 normalize。filter/sort/split 未单独动态插桩计次数；代码复核是一组一次 pipeline，纯 JS 分阶段时间单独测，不伪装精确 runtime sort 次数。

1000 heavy，micro median/p95：

| points | normalize map ms | map/filter/sort/current-history ms |
|---|---|---|
| 5 | 2.10/5.70 | 2.20/3.40 |
| 50 | 10.65/13.70 | 18.95/26.60 |
| 200 | 36.80/37.50 | 34.30/124.80 |

200 点 pipeline 的 124.80 ms 慢样本保留；独立 map/pipeline 不同测量窗口可有 JIT/GC，因此不能相减为阶段成本。预先 normalized 的 filter-only/sort-only/split 通常 ≤0.1 ms p95、noise-bound，无单独排序瓶颈证据。

## 13. Scaling Analysis

5 点均匀 map：100→500→1000 为 0.75→1.40→2.00 ms（1.87×、1.43×）；heavy 为 0.70→1.55→2.10 ms（2.21×、1.35×）。小规模固定成本/JIT/timer/GC 噪声显著，不能据此宣称真正 sub-linear 算法。调用量随 N+G 线性增加，未测得稳定 super-linear 曲线。

heavy group UI 99.30→148.35→182.15 ms（1.49×、1.23×），DOM 760→3560→7060。总 latency 的固定等待成本使其不是纯复杂度计时。固定 N，history point 数 5→50→200 时 normalize map 2.10→10.65→36.80 ms，说明批量 normalize 中重复 fit 的点规模影响；而单次 fit 不构成 UI 热点。

## 14. Memory / Repeated Navigation

各 dataset 连续 group↔detail 20 次，detail median 81.15～84.20 ms、p95 84.90～86.00 ms，未观察到持续延迟爬升。

performance.memory 返回 coarse/cached 值：20 次内同一 dataset 全部相同；例如 1000 heavy 200 点为约 103 MB。该值不可作为精确 before/after heap delta，**exploratory / reliable heap delta NOT MEASURED / leak NOT VERIFIED**。没有 forced GC、allocation profile 或 retained object snapshot。不得把“读数不变”认证为无泄漏。

React commit count/time NOT MEASURED；函数 entry 可测但不是 commits。DOM/long-task observer 是辅助证据，可能有异步交付时序限制；没有 long task 记录不证明绝无卡顿。

## 15. Bottleneck Ranking

| Priority | 项目 | 实际证据与限制 |
|---|---|---|
| P0 | NONE FOUND | 无严重且确认影响真实日常使用的证据 |
| P1 | 未无条件确认 | 200 点 UI / 极大历史组可作为条件性 P1 候选，但用户实际规模未提供 |
| P2 | history-heavy group DOM + repeated normalization | 700 行/7060 nodes；1700 normalize；248 ms median 压力场景，重复方向一致 |
| P2 | 200 点 fitted UI/chart update | 3625 nodes；open 241 / update 203 ms；long tasks，单次 OLS 很小 |
| P3 | 小规模 pipeline、宽 props、理论 scan | 缺乏独立用户性能影响证据，不因代码外观而优化 |
| NO ISSUE | Settings/manager入口、单条详情、manual规模增长、单次回归、排序 | 当前 tested scale 无对应热点证据 |

不制造 P1：若用户通常只有几十条标曲/5～10 点，没有本轮理由引入复杂优化框架。

## 16. Optimization Hypotheses

### H1 — Large history group

Observed/Evidence：N+G normalize、1695 次 fit、7060 DOM 与 group 248 ms；批量 normalize 200 点时 36.80 ms。

Likely cause：全库标准化及 card 再标准化，叠加大量 card DOM/布局；非精确 CPU 归因。

Potential optimization：后续比较先筛选、已有规范数据/派生结果复用、窄 memo/cache、索引与 virtualization 的收益；**不预定必须 virtualization**。

Expected benefit：减少无关组/重复处理及大组渲染；尚无优化后实测。Risk：legacy normalize/缺失元数据补齐、峰位/当前选择/版本语义、缓存失效、可访问性/滚动。Needs A11-2 authorization：YES。

### H2 — 200-point editor

Observed/Evidence：open/update 随 5→200 points 变慢，3625 DOM，回归调用只有常数级且单次 <timer resolution～0.1 ms。

Likely cause：整表输入状态、Recharts/布局与重新展示，而非 OLS 数学内核；需要真正 React/Chrome CPU profile 才可进一步归因。

Potential optimization：先在确认实际点数后比较组件更新边界、派生数据复用与 chart 生命周期；避免先改 scientific algorithm/debounce/worker。Expected benefit：降低单次输入 UI work，未实测。Risk：即时反馈、dirty/save、partial rows、chart正确性。Needs A11-2 authorization：YES。

### H3 — Memory concern

Observed：heap API coarse/cached。Evidence：不能可靠推出 delta。Likely cause：测量 API 限制。Potential action：如有实际泄漏反馈，独立 CDP/heap snapshot 调查；不是产品优化。Expected benefit：补证据。Risk：profiling 本身改变运行开销。Needs authorization：YES；当前 P3，不判定泄漏。

## 17. What Does NOT Need Optimization

Settings/manager 一级入口、单条详情、manual 数量增长、单次 valid points/OLS 和预 normalized filter/sort：**NO OPTIMIZATION RECOMMENDED**。5 点拟合交互没有与 N 对应的退化，50 点变化较小，不优先改算法。不要为测试驱动固定开销添加产品 cache/memo；不要做全局“性能重构”。

## 18. Functional Gates

测量前新跑：首次 sandbox full 在 module cache rename EPERM 阶段 72 suites FAILED / 0 tests；无用例执行，保留环境失败，不当成产品失败或 PASS。相同命令经执行权限重试：72 files / 911 tests PASS，82.16 s，exit0。初始 lint/typecheck PASS。

新增 harness 的 typecheck 初次发现 optional points 非空性错误，仅在测试 fixture 修正，后续通过；探索测量历史按钮 selector 修正同样只在 harness。

正式测量完成后再次执行：

| Gate | 实际结果 | Exit |
|---|---|---|
| npm test -- --maxWorkers=2 | 72 files / 911 tests PASS，99.53 s，18:26:07 开始 | 0 |
| npm run typecheck | PASS | 0 |
| npm run lint | PASS | 0 |
| git diff --check | PASS | 0 |
| warm / counts / cold runner | 三组 COMPLETE；独立校验 raw statistics PASS | 各 0 |

独立 benchmark 未放入 npm test，未新增 timing assertion，未修改/跳过原测试。所有 dataset canonical validation PASS，warm/count 导航/未保存输入不修改 DB 曲线。精确 staged 检查通过后才提交；不执行 production build/android gate。

## 19. Stable Artifact Boundary

前后重新递归枚举 outputs/releases、outputs/apk 和 authority/package/root+tooling locks/appMeta/signing/security policy，共 126 文件；路径集合及 SHA256 **0 changes / PASS**。实际 APK/manifest 重新读文件计算 hash 与下列 authority 完全一致，LOCAL_STABLE_AUTHORITY 与 LATEST_STABLE 原字节相等。outputs/performance 不进入 Stable authority/交付索引。

```text
Local Stable: 1.0.61 / vc62
APK: 37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a
Manifest: 0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362
Frozen executable: 5b26010ceef4f13f4dc0297c3230c26a59533d3d
Frozen source: 985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc
```

没有 APK build/sign/version bump/security exception 改动/tag/push/公开发布；不将新增 harness source 作为该 APK 来源。Offline recovery 仍 DEFERRED/PENDING/NOT VERIFIED，public/immutable readiness 未认证。

## 20. Final Recommendation

```text
A11 PERFORMANCE MEASUREMENT BASELINE COMPLETE
MEASUREMENT: PASS / REPRODUCIBLE (desktop dev / scoped limitations above)
PRODUCTION OPTIMIZATION: NOT PERFORMED
TOP BOTTLENECK CANDIDATES: HISTORY-HEAVY GROUP; 200-POINT FITTED UI
NO-ISSUE AREAS: SETTINGS/MANAGER ENTRY; DETAIL; MANUAL SCALING; SINGLE FIT/SORT
FUNCTIONAL REGRESSION: NONE FOUND IN EXISTING FULL SUITE / BENCHMARK SEMANTIC CHECKS
STABLE: UNCHANGED
NEXT: A11-2 ONLY WITH OWNER AUTHORIZATION AND CONFIRMED RELEVANT SCALE
```

A11 状态更新为 MEASURED / BASELINE COMPLETE / OPTIMIZATION DECISION PENDING，不无条件关闭所有性能债务，不自动进入优化。A10 仍 RESOLVED；A08 OPEN NON-BLOCKING、A09 IMPROVED/ONGOING。本轮精确提交 harness、三份正式结果与收尾文档后停止。
