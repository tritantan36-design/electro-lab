# Phase 7G performance baseline

2026-10-01 · A17 CLOSED WITH PERFORMANCE BUDGET（仅主机基线，不是真机容量认证）。

## 环境与方法

Node v24.18.0 / npm 11.16.0 / Windows 10.0.26200 / Intel i7-12800HX / 24 logical CPUs。固定合成数据与日期，无随机数；四种反应、最多20种材料、多个电位/电解液、两种控制模式、每组三条平行实验。100条样本只覆盖一个电位/电解液，比较函数返回空态；1000/10000条覆盖有效多电解液比较，不能把空态耗时当比较容量。使用进程内 fake-indexeddb，不读取真实用户数据库。

先 fixture、计算保存结果与写库，再测 production APIs。每项 first-call cold 一次、未计时 warmup 一次、warm 五次；p95 为最近秩最大样本，样本量小不代表总体分位。为输出一致性额外调用过一次，因此 cold 仅表示计时序列首样本，不是冷启动/冷磁盘。fixture 与 fingerprint 时间不计入操作时间。全部时长 ms。

recordsLoad 使用 getActiveRecords（含 clone/query/normalize）；recordsFilter 包括筛选、排序和完整列表 VM 映射，不含 DOM。Insights 测真实共享 ViewModel；电解液比较只测当前单材料/单肟反应子集，不把所有10000条强行混池。detail 测一个详情+全记录来源；backup 包含实际五表一致性读取+JSON序列化；CSV 为内存准备。不包含下载、Share、XLSX编码、浏览器绘制、手机 WebView 或原生存储速度。

复现：`$env:PHASE_7G_BENCH_LABEL='before'; npm run benchmark` 用优化前源码；优化后 `after`。after 深比较27个输出 SHA256 指纹（9条链×3规模）。数值格式化另外直接 deepEqual 原 toLocaleString；Set membership 另有完整返回对象 deepEqual 与重复ID顺序测试。原始采样在忽略目录 `.release-work/phase7g-benchmark-before.json` / `after.json`；关键结果在下表保留。不要在优化后重新写 before 来伪造前后基线。

## 实测

| 数据量 | 数据链 | Before cold/median/p95 | After cold/median/p95 |
| ---: | --- | ---: | ---: |
| 100 | recordsLoad | 2.37 / 1.71 / 3.21 | 1.91 / 1.75 / 3.03 |
| 100 | recordsFilter | 10.86 / 10.22 / 10.68 | 4.79 / 5.15 / 5.34 |
| 100 | insightsSingle | 1.66 / 1.78 / 2.07 | 1.27 / 1.26 / 1.66 |
| 100 | insightsAll | 12.21 / 8.65 / 14.02 | 9.08 / 7.12 / 11.01 |
| 100 | electrolyteComparison | 0.10 / 0.04 / 0.06 | 0.09 / 0.04 / 0.08 |
| 100 | parallelGroups | 0.25 / 0.19 / 0.38 | 0.25 / 0.18 / 0.37 |
| 100 | detail | 0.58 / 0.40 / 0.49 | 0.43 / 0.27 / 0.33 |
| 100 | backupSnapshotAndJson | 5.87 / 1.82 / 2.22 | 6.18 / 1.88 / 2.38 |
| 100 | csvPreparation | 0.61 / 0.51 / 0.65 | 0.54 / 0.47 / 0.60 |
| 1000 | recordsLoad | 14.64 / 17.08 / 18.05 | 15.15 / 16.97 / 17.82 |
| 1000 | recordsFilter | 101.80 / 105.07 / 106.23 | 55.87 / 48.85 / 48.98 |
| 1000 | insightsSingle | 6.39 / 4.74 / 5.23 | 4.34 / 3.74 / 4.55 |
| 1000 | insightsAll | 65.23 / 65.93 / 115.04 | 50.91 / 47.59 / 92.85 |
| 1000 | electrolyteComparison | 0.32 / 0.10 / 0.11 | 0.23 / 0.10 / 0.11 |
| 1000 | parallelGroups | 1.76 / 1.75 / 2.05 | 17.18 / 1.67 / 1.87 |
| 1000 | detail | 0.74 / 0.40 / 0.54 | 0.52 / 0.23 / 0.24 |
| 1000 | backupSnapshotAndJson | 46.58 / 19.19 / 20.10 | 39.87 / 18.69 / 23.49 |
| 1000 | csvPreparation | 5.05 / 5.35 / 5.52 | 4.90 / 4.66 / 4.81 |
| 10000 | recordsLoad | 184.96 / 161.73 / 170.07 | 166.59 / 171.02 / 180.90 |
| 10000 | recordsFilter | 1032.69 / 1127.83 / 1215.28 | 472.28 / 511.87 / 542.02 |
| 10000 | insightsSingle | 35.39 / 32.27 / 94.68 | 25.30 / 23.69 / 84.61 |
| 10000 | insightsAll | 649.37 / 662.11 / 688.76 | 512.75 / 461.41 / 469.49 |
| 10000 | electrolyteComparison | 1.42 / 1.41 / 14.40 | 1.31 / 0.93 / 1.15 |
| 10000 | parallelGroups | 18.07 / 16.03 / 17.38 | 16.66 / 15.19 / 38.90 |
| 10000 | detail | 1.53 / 0.56 / 0.64 | 0.82 / 0.36 / 0.42 |
| 10000 | backupSnapshotAndJson | 185.98 / 191.16 / 195.34 | 186.70 / 192.23 / 196.65 |
| 10000 | csvPreparation | 53.91 / 44.74 / 46.21 | 44.85 / 44.84 / 45.19 |

## 判断、预算与重测触发

100条：常规主机计算很轻；1000条：各项warm p95<100ms，适合当前实验室规模的主机数据处理；10000条：记录VM仍约512ms、全材料洞察约461ms，同步主线程可能产生可感知停顿。不能宣称Android流畅或不需容量规划。未授权大规模分页/虚拟化改造。

主机回归观察预算（非科学标准、非手机SLA）：100条全部warm p95≤20ms；1000条全部≤120ms；10000条 recordsFilter≤650ms、insightsAll≤600ms、insightsSingle≤100ms、recordsLoad/backup≤250ms、parallel≤50ms、electrolyte≤20ms、detail≤5ms、CSV≤60ms。当前样本均满足。预算不是人为提高 chunk warning 阈值；超限、典型实验库接近10000条、VM/统计/依赖变更或真实手机明显停顿时必须重测并单独评估容量方案。大库DOM渲染、不同电解液分布/极端单组集中分布、XLSX/文件交付及真机内存峰值 NOT VERIFIED。

仅低风险变更：复用固定 zh-CN 数值格式化器（precision整数0..20有界缓存；异常参数走原路径），yield IDs Set lookup替代反复some，不去重/不改变原数组顺序。10000条recordsFilter中位1127.83→511.87ms（约54.6%降低），insightsAll662.11→461.41ms（约30.3%降低）；不能把全部改善归因于Set。均值/SD/FE/条件键/排序语义不变。

## Bundle 证据

使用既有 `scripts/bundle-inventory.mjs`，未添加manualChunks、未调高500kB warning。最终输出值以closeout报告为准：mobile index.js约1.048MB，gzip约304KB，主要成本React/ReactDOM、Recharts/d3/Redux、Dexie、Lucide、write-excel-file。Web client应用块约844KB，SSR应用块约1.77MB；Web/Worker与mobile不能合并为一套大小。清单显示mobile无Cloudflare/Miniflare/Sharp；这只证明当前输出模块图中未观察到，不代表所有动态external路径的绝对不存在。大chunk警告保留，暂不为压体积改变功能架构。
