# Phase 7I — Targeted performance diagnostic

2026-10-01 · F7H-02 CONFIRMED（预算失败）；**NOT READY FOR STABLE PREPARATION**。Production optimization performed：**NO**。

## Confidence and causality

| Conclusion | Confidence | Evidence / boundary |
| --- | --- | --- |
| 当前容量预算重复失败 | CONFIRMED | 5fresh runs、每链20样本；recordsFilter4/5，insightsAll/load/backup3/5超预算；checker exit1 |
| 科学/业务输出等价、生产源码未改 | CONFIRMED | 135个SHA与7G一致，260保护文件SHA相同；不等于未知全部输入等价 |
| Records/Insights VM的日期格式化是重要热点 | STRONGLY INDICATED | 多profile状态均显示大量formatDateTime self-time；实测10000/7566次调用，不是排序主导 |
| fake-indexeddb structuredClone是load/backup的重要成本 | STRONGLY INDICATED | 实际clone包装观测10000/10008次与query/snapshot同链；不能推断Android真实IndexedDB同速度 |
| GC影响部分慢样本 | POSSIBLE / observed correlation | load/backup/部分Insights样本相关；时长不足解释全部秒级差距，不作单一因果判断 |
| 一切超限仅由5样本p95/max或前轮heap造成 | NOT SUPPORTED | 新20样本、每规模新进程仍4/5失败，慢median也偏高 |
| 同一生产代码在7H后发生了新的算法退化 | NOT VERIFIED | 生产文件完全相同；确认的是预算失败，非新代码变更的因果 |
| warmup不足是唯一原因 | NOT VERIFIED | 前后5样本没有稳定统一下降，第3轮后段反而更慢 |
| CPU热降频/电源模式导致 | NOT VERIFIED | 未测得可靠thermal/power数据，不改用户配置 |
| memory leak | NOT VERIFIED | fresh PID、DB删除、RSS/heap不跨run单调增长，无retention证据 |

Windows整机CPU均值12–17%、约2.6–3.7GiB free memory不证明每核/内存完全稳定，也不能说明“环境足够空闲所以必然算法有错”。用户后台程序保留；无Codex重任务并行。不能将唯一快Run2择优作为PASS。

## Hotspot breakdown — diagnostic only

详细正式结果、method/GC/环境见 [validation report](PHASE_7I_PERFORMANCE_VALIDATION_REPORT.md)。以下最终hotspot进程单次instrumented结果，不能与正式p95直接比较。数字为ms；父span含子span，self仅扣除已观测子span，不可逐行求和。高频wrapper取时有显著成本，尤其CSV。

### recordsFilter

ready input已生成，不计fixture。实际filter predicates与createdAt sort单独计时；随后buildRecordItem包含兼容normalize、状态/条件字段与各种format；Records VM自身还生成filter options/labels。较快diagnostic过程：predicates1.39、sort18.68、buildRecordItem inclusive685.74（self42.45）、VM自身self6.24；其中日期format506.42ms。最终较慢hotspot过程total2462.35，formatDateTime **10000calls / 1738.12self**，normalize10000calls inclusive263.21/self179.47。两个状态都表明日期格式化与映射优先于排序；并非全部延迟已准确归因。

### insightsAll

selection/active filtering、完整条件group/key+presentation、Mean/sampleSD、best group reduce、ranking、series mapping、formatted row均实际调用。较快diagnostic total899.09：selection0.27/2.20、grouping110.92inclusive、MeanSD point mapping3.21、condition sort0.48、series mapping383.20、material ranking67.92。Mean77.23、SD64.45、date343.92为全链累计self/近似self，互相重叠层级不能相加。

最终慢hotspottotal2592.89：normalize **50161calls** inclusive871.73/self576.18；date **7566calls / 1183.36self**；complete grouping1000calls inclusive305.96/self28.13；MeanSD point mapping1000calls7.84inclusive；best selection20calls101.22inclusive/**0.13self**，其余主要在子聚合；ranking sort+rank map0.07；ranking117.27inclusive。单纯优化rank sort不可能根据这些证据解释/解决整个预算缺口；也不得删legacy monthly/scatter等公共输出换取快结果。

### recordsLoad

慢hotspottotal988.63：IndexedDB orderBy/reverse/toArray（含clone）684.81；其内部structuredClone10000calls527.14；normalize/application mapping302.87，其中normalize294.53 inclusive。较快diagnostic对应query170.15、clone118.40、map78.04。说明fake库克隆和兼容映射都占成本；不能把所有波动都写成fake-IDB问题，也不能据此改真实仓库读取契约。

### backup

慢hotspottotal588.62：五表一致性snapshot read426.18inclusive，其中内部clone10008calls371.62；JSON serialization162.37。createBackupPayload引用传入数组，本身没有额外全量clone；不得错误宣称应用做了两次clone。早期probe普通async-return函数span0.05仅Promise构造，**不用于snapshot耗时结论**；外层stageAsync跨await捕获实际事务。

### CSV

慢hotspottotal512.26：row mapping209.13inclusive（normalize160.09inclusive/self101.34，ISO exportTime29.24）；quoteCsvCell200020calls175.84；recordsToFlatCsv self127.24包含join/string/未嵌套映射开销。没有Intl显示日期format：CSV保持ISO格式。此过程instrumentation明显放大高频call，不能把512ms当正式CSV预算失败证据；正式CSV失败仅依据Run3 p95199.95、Run4 p95210.15。

## Cross-run diagnosis

recordsFilter第3轮前5median485.25→后5median1660.41，说明并非仅最初JIT慢；第5轮insightsAll恢复392.44/423.33，而recordsFilter仍1826.66/2418.20，跨链不始终同步。Run2 end RSS最高约1049MiB却最快，不能简单将end RSS越大解释为越慢。

GC匹配采用最终observer timeline而非即时回调；Records筛选GC-p9516.99/8.09/12.35/14.57/14.85ms与0.0–0.2左右duration correlation，无法独立解释数倍差距。其他链部分相关，需后续更精确CPU/allocation profiling验证。内存高分配/native locale初始化、运行环境波动、JIT/GC组合都只是候选；当前不把任一个候选写成CONFIRMED ROOT CAUSE。

## Recommended next phase — awaiting authorization

**Phase 7J — Targeted Performance Remediation**，本轮没有执行。

- 优先定位日期格式化与重复兼容映射的分配/CPU热点，使用实际完整VM、保留output fingerprint；仅在证据支持后实施最小改动。
- 日期格式化任何复用必须保持zh-CN、显示粒度、默认timezone/系统时区切换、DST/月年边界和异常输入语义；不能只缓存固定时区得到假等价。
- normalization任何复用必须保留legacy snapshots、Mean/sampleSD/n、缺失数据、历史provenance、不能mutate输入；不能跨snapshot复用旧结果。
- fake-IDB与真实浏览器/Android储存性能分开验证；不因fakeclone慢擅自改变读事务/五表一致快照/恢复完整性。
- CSV保持spreadsheet safety、单元格引用/ISO日期/UTF-8 BOM与所有现有导出字段，不删字段或改公式。
- 不扩展为分页/虚拟列表/分包/数据库schema改造；若需要，单独方案与用户授权。
- 完成后重新5fresh runs、3warmups/20samples、原预算checker、全功能指纹/事务测试；若解锁再执行完整build/mobile/Android/audit/release-full/image门。

Expected risk：日期/兼容缓存可能破坏时区变化与历史科学语义；全量读改动可能破坏一致性快照；因此不在7I直接优化。A15/A18接受边界继续保留。当前matrix为A17 REGRESSED、F7H-02 CONFIRMED，Checklist继续BLOCKED，版本1.0.58/vc59不变，Stable released NO。
