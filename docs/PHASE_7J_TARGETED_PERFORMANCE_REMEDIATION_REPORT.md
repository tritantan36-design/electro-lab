# Phase 7J — Targeted performance remediation

2026-10-01 · PASS · 1.0.58 / vc59 · dirty · Debug only

## Executive summary

- F7H-02: **CLOSED — TARGETED PERFORMANCE REMEDIATION VERIFIED**。
- A17: **CLOSED WITH PERFORMANCE BUDGET**。
- Stable Preparation: **READY TO START / AWAITING USER AUTHORIZATION**，尚未执行准备/提交/升级版本/签名/归档/发布。
- Production files changed: **8**（7个既有文件+1个新工具文件），新增1个测试文件。
- Scientific output changed? **NO**。Schema changed? **NO**。
- 五轮预先固定的最终批次，**5/5 全部预算 PASS**；**135/135** 指纹等于7G after/7I基线。没有改预算、删样本或追加择优最终轮次。
- 完整门重跑两次：57个文件、604项测试 PASS；lint/typecheck/Web/mobile/Android Debug/diff PASS。完整audit exit1（1 Low/7 Moderate，High/Critical均0）；omit-dev exit0（0漏洞）。
- 当前执行源码SHA256：`938c1cdeca5a9c6cc3285822cdaf87e0e8957d04dee16c5baea6e7006cbe5369`。HEAD仍为`2a0916408c491b61c56ae74da5985911d13274fb`，不是干净源码身份。

7H/7I当时预算失败是历史事实，未追溯改写。日期复用的收益有强证据，但没有证明“100%唯一根因”，也没有确认GC、JIT、电源、温度或内存泄漏为单一原因。

## Optimization summary

| 方向 | 修改 / 理由 | 风险控制 |
| --- | --- | --- |
| Date formatting | `createDateTimeFormatter()` 每次Records/Insights build创建一个Intl实例，时间戳Map仅在本次构建内复用 | 保留zh-CN、月日时分、系统默认时区；无效日期走原Date行为；不缓存跨build的默认时区 |
| Normalization | `createRecordNormalizer()` 以对象身份WeakMap保存原函数结果，并登记normalized对象别名 | 不按ID、无模块级用户数据缓存；不修改原记录；下一build重新创建 |
| Records VM | FE/yield比较器与列表映射共享本次normalizer/date formatter | 原filter链、sort比较式、tie行为和返回原record引用保持 |
| Insights VM | material/comparability/monthly/scatter/summary、series、ranking、potential实验行及EL比较共享normalizer | 不改变完整条件键、Mean/sample SD/n/IDs/best/coverage |
| Other | ranking材料分组改局部数组push，消除同组每次spread拷贝；顺序不变 | 不重写排序/统计；没有修改CSV/DB/backup生产路径 |

8个生产文件：

- `src/utils/format.ts`
- `src/utils/recordDerivation.ts`（新增）
- `src/viewmodels/recordsViewModel.ts`
- `src/viewmodels/insightsViewModel.ts`
- `src/features/experiments/filters.ts`
- `src/features/insights/material.ts`
- `src/features/insights/bestCondition.ts`
- `src/features/insights/electrolyteComparison.ts`

计算实现、compatibility实现、statistics、DB仓库/事务、restore、backup、CSV安全/字段、UI/native/Worker和依赖/治理脚本均未改。数据库6，backupSchema1/backupVersion1，recordSchema1，公式electrocatalysis-core-v1，ammonia-v1/oxime-v1保持。

## Behavior equivalence

新增 `src/tests/phase7jPerformance.test.ts` 8项测试：

1. Shanghai / LA / UTC旧formatter逐字符一致，含夏冬、DST跳变、跨月年、无效/空时间戳及重复输入（3项）。
2. 下一次derivation重建默认时区，不能锁死旧timezone。
3. 冻结旧/新记录、缺summary/旧信号/旧mode/旧Oxime模板，cached结果等于原normalize，原对象/snapshot未补写；完整Material Insight返回对象deepEqual非缓存路径。
4. 同ID不同对象不串缓存；restore副本、修改后下一build刷新。
5. Records全部8种排序、tie顺序、原record引用与未缓存路径相同。
6. spy确认Records FE排序+列表以及Insights全材料构建每条原记录最多normalize一次。

额外重点13套件 **202/202** PASS：
`phase7aHardening`、`phase7bSemantics`、`phase7cPersistence`、`phase7eProduct`、`phase7eWorkflow`、`insightsBestCondition`、`insightsViewModel`、`recordsViewModel`、`records`、`recordsExport`、`provenance`、`provenanceLifecycle`、`phase7jPerformance`。
全量测试还覆盖localDate/export、旧calibration metadata/provenance、事务故障回滚及正常/合法历史备份恢复。

最终100/1000/10000×9链×5轮 **135个指纹完全一致**；fixture SHA与7I相同。UTC存储和ISO导出未改。未重新写7G before/after。缓存不会经过save/restore/revision：同步build结束后不再保留closure到输出/模块，后续状态重新派生。

## Final performance batch

预先声明批次：`phase7j-final-20261001`。复用原7I launcher/checker/analyzer/budget配置，**未修改任何harness或budget文件**。

命令：`node scripts/run-performance-validation.mjs phase7j-final-20261001`（exit0）；独立 `check-performance-budget.mjs` 检查五个combined文件（exit0）；原analyzer成功。
每规模独立fresh Vitest worker，共15个不同PID，顺序运行；每链3次warmup/20个measured samples，p95取rank19，max和所有慢样本保留。没有并行Codex重任务。库是fake-indexeddb合成临时库，不读取真实用户数据。

下表100/1000/10000列是该规模**全部9链的最大p95**，不是共同阈值；万条通过判定依据各链独立预算：

| Run | PID:100 / 1000 / 10000 | 100 max p95 | 1000 max p95 | 10000 max p95 | 完整预算 |
| --- | --- | ---: | ---: | ---: | --- |
| 1 | 17732 / 11668 / 20380 | 2.79 | 27.61 | 199.70 | PASS |
| 2 | 38636 / 20168 / 27212 | 2.37 | 26.73 | 198.64 | PASS |
| 3 | 26028 / 7804 / 35704 | 2.18 | 27.23 | 198.82 | PASS |
| 4 | 21028 / 13464 / 13976 | 2.48 | 27.43 | 200.62 | PASS |
| 5 | 36308 / 41116 / 41580 | 2.51 | 26.34 | 202.19 | PASS |

万条各链p95（ms）：

| Chain | Run1 | Run2 | Run3 | Run4 | Run5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| recordsLoad | 176.66 | 176.82 | 173.20 | 173.30 | 173.57 |
| recordsFilter | 64.54 | 62.11 | 63.27 | 62.64 | 62.73 |
| insightsSingle | 7.38 | 8.41 | 7.53 | 7.44 | 7.67 |
| insightsAll | 65.18 | 65.74 | 66.87 | 68.24 | 67.20 |
| electrolyteComparison | 0.94 | 1.07 | 0.93 | 0.97 | 0.92 |
| parallelGroups | 14.93 | 14.96 | 16.46 | 15.31 | 14.99 |
| detail | 0.82 | 0.69 | 0.67 | 0.63 | 0.69 |
| backupSnapshotAndJson | 199.70 | 198.64 | 198.82 | 200.62 | 202.19 |
| csvPreparation | 48.34 | 49.82 | 47.28 | 46.82 | 49.08 |

预算仍为100全部≤20ms；1000全部≤120ms；万条Records filter650、All600、Single100、load/backup250、parallel50、electrolyte20、detail5、CSV60。**135/135链-规模-轮次预算PASS**，不是只看Records/Insights局部放行。

## 7I vs 7J

单位ms；各阶段“median/p95”为**五轮各自median/p95的跨轮中位数**，不是合并100样本p95。完整逐轮数据在历史7I报告和上表保留，未择优Run2。delta为7J−7I；负值表示减少：

| Chain (10000) | 7I median / p95 | 7J median / p95 | median delta (%) | p95 delta (%) |
| --- | ---: | ---: | ---: | ---: |
| recordsLoad | 441.66 / 650.03 | 161.39 / 173.57 | -280.26 (-63.46%) | -476.46 (-73.30%) |
| recordsFilter | 1524.83 / 1958.73 | 55.03 / 62.73 | -1469.80 (-96.39%) | -1895.99 (-96.80%) |
| insightsSingle | 59.45 / 77.61 | 7.09 / 7.53 | -52.36 (-88.07%) | -70.08 (-90.30%) |
| insightsAll | 1404.25 / 1622.85 | 63.14 / 66.87 | -1341.10 (-95.50%) | -1555.98 (-95.88%) |
| electrolyteComparison | 2.36 / 3.62 | 0.74 / 0.94 | -1.62 (-68.75%) | -2.68 (-73.98%) |
| parallelGroups | 17.86 / 20.96 | 14.15 / 14.99 | -3.71 (-20.76%) | -5.98 (-28.51%) |
| detail | 0.53 / 0.69 | 0.42 / 0.69 | -0.11 (-20.98%) | -0.01 (-1.05%) |
| backupSnapshotAndJson | 221.01 / 282.06 | 187.91 / 199.70 | -33.10 (-14.98%) | -82.36 (-29.20%) |
| csvPreparation | 47.88 / 57.31 | 44.18 / 48.34 | -3.70 (-7.73%) | -8.98 (-15.66%) |

即使以7I最快整轮Run2比较，Records median469.10→55.03、All445.06→63.14ms，也有明显改善；单步J1/J2/J3/J4 raw可独立回看。没有修改load/backup/CSV/parallel/detail生产实现，因此这些链的变化**不能归因于直接生产优化**；环境、GC、前序分配负荷等因素仍可能影响。没有强行针对fake-IDB移除clone或五表事务。

## CPU / memory / GC

同7I机器：Node24.18.0/npm11.16.0/Windows10.0.26200/i7-12800HX/24 logical CPUs。GC按完整observer timeline事后匹配，不用尚未送达的sample-end标记当“没有GC”。
RSS/heap仅起末观测，**不是peak memory测量或leak证明**；fixture/clone/backup等仍会产生显著内存压力。

| Run | RSS MiB start→end | heapUsed end MiB | user/system CPU seconds | system CPU busy approx | GC count / duration ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 72.77 → 1031.68 | 712.95 | 16.30 / 0.88 | 9.77% | 191 / 884.56 |
| 2 | 71.66 → 1032.11 | 713.00 | 17.17 / 1.00 | 10.61% | 191 / 891.81 |
| 3 | 71.98 → 990.56 | 679.83 | 16.94 / 1.02 | 9.47% | 190 / 882.68 |
| 4 | 71.41 → 1077.98 | 787.08 | 17.09 / 1.25 | 9.77% | 191 / 880.26 |
| 5 | 70.98 → 1031.51 | 712.94 | 16.80 / 1.06 | 9.57% | 191 / 907.22 |

温度/电源模式NOT VERIFIED。memory/GC数据用于诊断，不取代预算和等价性验收；不宣称内存占用已改善。

## Quality gates

修改前596项/56文件及lint/typecheck/diff通过。各子步骤先相关测试+typecheck+万条指纹/快测；J4调用计数首次失败后修正并通过，保留全部开发raw。最终性能通过后执行：

| Gate | Exit | Result |
| --- | ---: | --- |
| npm test | 0 | 604 tests / 57 files；full preflight再次相同 |
| npm run lint | 0 | 无warning |
| npm run typecheck | 0 | PASS |
| npm run build | 0 | Web PASS |
| npm run build:mobile | 0 | PASS |
| npm run android:debug | 0 | assembleDebug PASS；preflight再次构建 |
| git diff --check | 0 | PASS |
| npm audit --json --cache .npm-cache | 1 | 1 Low/7 Moderate；High=0/Critical=0，非全零 |
| npm audit --omit=dev --json --cache .npm-cache | 0 | 0漏洞 |
| npm run release:check -- --full | 0 | debug-governance；独立gate退出记录，audit1并未被隐藏 |
| node scripts/check-local-images.mjs | 0 | PNG/JPEG/WebP/AVIF实际本地IMAGES及Worker/Vinext handler；width错误400 |
| release:manifest + release:check --manifest | 0 | embedded/current source/actual APK匹配 |
| release:check --stable --full --manifest … --previous … | 1 expected | dirty、两版本未递增、Debug被拒绝；未进入正式Stable构建 |

未升级依赖/audit fix。大chunk>500kB、Vinext静态路由分类unknown、Gradle flatDir/deprecated提示保留；mobile应用块1,048.58kB/gzip307.09kB，不以删功能/调阈值缩小体积。
本地错误图片绑定status200但输出不可解码，image harness验证的是没有合法图片，不虚称坏图片400。非生产Cloudflare部署认证。

## Debug artifact evidence

- APK: `android/app/build/outputs/apk/debug/app-debug.apk`（mutable构建输出，非归档/副本发布）
- 4,979,994 bytes；SHA256 `acf101241340ff8dac9570f6da9d9634c8c8f115a87801e3f0942b41840fb207`
- Build ID: `1.0.58-vc59-2a0916408c49-dirty-938c1cdeca5a9c6c-mobile-20261001145959244`
- `.release-work/PHASE7J_DEBUG_MANIFEST.json` 是新sidecar；旧7H/7G sidecar保留为当时事实，不能拿旧SHA认证当前mutable路径。
- 仍1.0.58/vc59、debuggable=true；这是本阶段授权的Debug验证，不是新的Stable Release，也不认证覆盖安装/新真机性能。

## Evidence / preservation

原始数据仍在忽略目录 `.release-work`：

- `phase7i-phase7j-final-20261001-suite.json`；SHA256 `7100f51b8884f4e9b84fcf1e6413c02dafd571655a9907cea0cfa1ed8b520c7c`
- `phase7i-phase7j-final-20261001-run-{1..5}.json`
- `phase7i-phase7j-final-20261001-run-{1..5}-{100,1000,10000}.json`
- `phase7i-phase7j-final-20261001-analysis.json`（CPU/GC完整timeline）
- `phase7j-final-summary.json`、`phase7j-optimization-baseline.json`、`phase7j-audit-full.json`、`phase7j-audit-prod.json`
- 单步raw `phase7i-7j-j1/j2/j3/j4/j4-final/j4-complete-10000.json`（实际文件名用连字符，全部保留）

221文件SHA清单在J1应用后捕获；其后仅6个授权生产文件和新增测试文件变动，其他214项不变。J1涉及的三个文件以及后续四个既有生产文件另有修改前完整内容快照；不能把这个清单误称为“221项修改前全部hash”。核心计算/DB/backup/CSV/statistics/native/UI在清单内且未变化。package/lock/appMeta/domain、7H/7I报告、7G before/after及7I suite独立SHA再次一致。

## Remaining bottlenecks / boundaries

- fake-indexeddb clone、真实DB查询隔离、五表snapshot/JSON成本未改变；预算PASS不等于真实浏览器磁盘冷读认证。本轮没有“只剩clone失败”的触发条件，未扩大到真实IDB probe/数据库改造。
- 万条真实DOM绘制/虚拟化、极端单组分布、XLSX编码/文件交付、Android WebView/内存峰值/系统存储仍NOT VERIFIED。
- 现有monthly/scatter公共输出完整保留；没有分页/Worker/懒路由/manualChunks。
- F7H-01原始审计污染、A15维护债务、A18跨存储非crash-atomic边界保留。7D历史USER VERIFIED不扩展为新7J APK真机认证。
- Release治理不变；dirty、版本复用、Debug不能签成Stable。未stage/commit/bump/sign/archive/tag/push/Release。

## Final verdict

**F7H-02 CLOSED / A17 CLOSED WITH PERFORMANCE BUDGET / READY FOR STABLE PREPARATION**。
下一阶段必须等待用户授权；本阶段完成不意味着正式发布已完成。

优化与缓存所有权细节：[Optimization evidence](PHASE_7J_OPTIMIZATION_EVIDENCE.md)。
