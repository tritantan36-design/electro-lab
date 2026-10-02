# Phase 7J optimization evidence

2026-10-01 · 本报告配套 [7J主报告](PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md)；历史7I诊断不改写。

## Hotspot → change → behavior proof

| Hotspot | Change | Proof | Residual risk |
| --- | --- | --- | --- |
| 7I Records日期10000调用，slow self≈1738ms；All日期7566调用，slow self≈1183ms | 一次build一个Intl.DateTimeFormat；Map仅保存本次createdAt显示 | Shanghai/LA/UTC、夏冬/DST、跨月年、invalid、下一derivation时区变化；最终135指纹相同 | 同步build使用创建时默认时区；不是实时持久formatter；public单条formatDateTime仍原路径 |
| All normalize≈50161次 | WeakMap对象缓存，normalized对象别名；features/VM共享 | Records/Insights spy每条原记录≤1；legacy非缓存deepEqual；freeze验证不mutation | utility是内部derivation工具，调用者不得保存closure跨mutable状态；当前消费者均同步局部变量 |
| FE/yield排序比较器反复normalize | filter和item映射用同一个normalizer | 全8种sort、tie顺序、原引用；records/filter tests；未更改predicate/comparator | 默认createdDesc本就每记录item一次normalize，J3不伪称给这条排序巨大收益 |
| Insights presentation/ranking/统计重复读取兼容结果 | shared normalizer贯穿Material、series、ranking、potential rows、EL；ranking分组push | 科学/历史13套件202项，完整604项；recordIds/condition/best/coverage指纹不变 | conditionFor/key和统计仍原算法，不为性能改变兼容或组定义 |

## Cache ownership and bounds

| Cache | Creator / consumer | Lifetime / invalidation | Maximum / cross-state |
| --- | --- | --- | --- |
| 日期formatter | buildRecordsViewModel/buildInsightsViewModel调用createDateTimeFormatter；items/series/ranking/potential/exclusions消费 | 单次同步build；构建返回后closure不放到返回对象、不在模块保留；每build重建默认timezone | 1 Intl实例/build；不是模块级默认时区缓存 |
| 时间戳label Map | 同一factory闭包 | 同次build结束释放；不跨保存/恢复/修改 | ≤本次遇到的不同createdAt，当前消费者≤输入N；无无限全局timestamp Map |
| normalized WeakMap | VM或独立feature selector调用createRecordNormalizer；可显式传给嵌套同步selector | 本次derivation；原对象和它的normalized结果登记；下一次build重建 | ≤2N条对象映射（原对象+别名），对象身份而非ID；不跨restore/revision；输入不写入 |
| existing lookup Map | series局部recordById、ranking局部材料分组等 | 本次函数 | 原来就存在；重复ID最后写入行为未改；数组push保持顺序，不跨状态 |

原normalizeLegacyRecord实现未改；缺字段fallback、旧metadata/provenance/snapshot/result保持原函数输出。缓存对象包含已有snapshot引用，与原normalize读取契约一致，**没有新承诺深克隆**；没有绕过DB返回对象的隔离边界。

## Independent checkpoints

每步先相关测试/typecheck，再fresh万条快测，9指纹与7G原基线一致。单步3warmups/20samples，不代表最终五轮认证：

| Checkpoint | Tests / typecheck | Records p95 ms | All p95 ms | Raw suffix |
| --- | --- | ---: | ---: | --- |
| J1 formatter及初始VM传递 | 44项PASS；出现公共map callback类型问题后用原签名单条wrapper修正，typecheck PASS | 57.85 | 224.29 | j1-10000 |
| J2 Material local normalize | 51项PASS+新增legacy/cache测试；typecheck PASS | 55.50 | 191.09 | j2-10000 |
| J3 Records shared sort/map | 45项PASS/typecheck PASS | 61.50 | 197.71 | j3-10000 |
| J4 shared Insights初步 | 71项PASS/typecheck PASS | 63.54 | 173.93 | j4-10000 |
| J4 normalization遗漏修正 | spy首次揭示10次而非5次，修正展示helper后202项PASS/typecheck PASS | 62.19 | 176.83 | j4-final-10000 |
| J4 全部date helper复用完成 | 50项PASS/typecheck/lint PASS（无warning） | 65.34 | 65.62 | j4-complete-10000 |

raw路径格式：`.release-work/phase7i-7j-<suffix>.json`。以上失败/修正过程真实保留，不伪称所有中间步骤一次通过，不删快测样本。后续唯一最终批次 `phase7j-final-20261001` 为5/5全预算PASS。

J1初始date复用尚有potential实验helper走public formatter，J4最终统一到build-local formatter；这解释后续定向收益，不更改任何输出格式。J3默认createdDesc小幅波动不解释为负优化，更不修改阈值。

## Inventory

定义：`src/utils/format.ts::formatDateTime` 每调用Date.toLocaleString(zh-CN,month/day/hour/minute)；新factory每build一次Intl、按timestamp局部memo。
全局原始调用搜索在 `.release-work/phase7j-date-inventory.txt`。高频Records/Insights消费者已接入factory。recordDetail、设置/曲线/修订等低频单条调用保持原API；localDate/date range/calendar/export ISO使用原代码，未机械替换new Date或toLocaleString的其他语义。

生产8文件详见主报告；测试新增 `phase7jPerformance.test.ts`。benchmark suite/config/checker/analyzer和budget均未修改。date factory重建不会硬编码UTC/Shanghai。public insightRecordRow仍维持可直接用Array.map的一参数签名。

## Before / after and causality

7I五轮仅1/5全预算满足；7J预定义五轮5/5。主报告提供全部9链、5轮逐项p95、跨轮median/p95及delta%。
Records与Insights改善是复用formatter/normalize的strong evidence；没有用单次最慢7I和最快7J作唯一依据。
DB/backup/CSV/parallel/detail没有本轮生产优化，耗时变化可能包含环境和前序分配影响；fake-IDB仍clone，五表事务仍冻结，CSV所有quote/safety/columns/BOM/ISO规则保持。

最终源 `938c1cdeca5a9c6cc3285822cdaf87e0e8957d04dee16c5baea6e7006cbe5369`；完整工程门、审计（非零Low/Moderate）及Debug manifest验证见主报告。历史7H/7I报告及7G/7Iraw保留，no schema/version/commit/push/tag/release。
