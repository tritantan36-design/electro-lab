# Development friction remediation — Phase 6

2026-10-19 · **文档/目录登记与本轮验证完成；物理清理PENDING EXACT AUTHORIZATION**。
不是新Release、Stable晋升、依赖退役或自动历史删除。本轮不声称已完成尚未获逐路径授权的清理动作。

## 1. 完成情况

| 计划 | 本轮实际结果 |
| --- | --- |
| 6A只读登记 | 122目录条目、10个worktree登记、docs逐文件分类及179份.release-work松散文件登记；不跟随reparse，不读取私钥正文 |
| 6B导航收敛 | 两个当前入口改为短状态/分类导航；两个旧完整文件固定为独立历史快照，与原Git文本等价；task profiles补充已实现lifecycle链接并澄清只读职责 |
| 6B自动检查 | 独立手动文档检查器与10项正反例；不是增加日常产品开发/发布阻断gate，不改npm脚本或原门禁 |
| 6C清理候选 | 已列精确绝对路径、bytes、Git状态、用途与保全前置；删除/归档/元数据prune仍未授权，不执行 |
| 6D验证 | 文档检查/负例/静态lint、原历史文档hash、102保护项、source digest、两个exact原包/签名、authority/派生代际及Git登记复核；具体原始结果见证据目录 |

起点clean `5e1e3bc67deff11e1f16faecfa522a38d68eaea1`。产品source仍
`2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`。
本轮新增的docs/maintenance脚本仅服务显式文档检查，不进入产品/构建/安全政策或源码身份权威。

## 2. 根因与实际整理方式

旧CURRENT文档多轮prepend，叠加了旧“尚未实施/待验收/Current Stable”等表述和互相覆盖的导航。
虽然曾加历史提示，检索仍容易把旧段落当现状。没有把旧结论由FAIL改PASS，也没有靠删除报告消除冲突：

- [当前工程页](CURRENT_ENGINEERING_BASELINE.md)只保留最后已验证工程、当前/上一Stable、未完成事项、契约和下一步。
- [当前索引](CURRENT_DOCUMENTATION_INDEX.md)只导航，不维护第二套状态日志或版本权威。
- 原完整入口另存[工程历史快照](HISTORICAL_CURRENT_ENGINEERING_BASELINE_THROUGH_PHASE_5.md)和[历史索引](HISTORICAL_CURRENT_DOCUMENTATION_INDEX_THROUGH_PHASE_5.md)。
  加显著历史提示，original分区内正文与起点Git blob逐字文本等价，仅允许平台CRLF/LF；末尾空白也不任意清理，旧链接仍在同一docs目录。
- [task profiles](RELEASE_TASK_PROFILES.md)明确read-only profiles本身不apply，已有lifecycle工具可以执行另获授权的操作。
  原“不是由这些profiles实现”的scope仍正确，补链接避免误读成全项目未实施；不改当年Phase2/3报告或治理规则。

检查器读取显式活跃导航列表，只检查直接本地链接/fragment、来源身份分区、Stable角色、offline状态及历史快照原文；
不联网逐项认证旧链接，不把“文件存在”当成原APK可用。工程和冻结包相同source但不同docs-only commit可以合法通过，
避免再引入不必要的身份耦合阻塞。测试用独立虚构版本，不硬编码真实当前App版号。

负例包括旧current版本、current/previous hash互换、冻结build来源冒充工程来源、offline伪PASS、缺失/重复/反向分区、
同字段重复、历史FAIL/空白篡改、缺文件/anchor与越界链接。实际部署的入口运行时直接引用canonical authority及已验证receipt，
不降低科学、数据库事务、恢复、签名或安全门。

## 3. 目录普查与未执行清理

主普查122条合计 **9302365496逻辑bytes**（约9.30 GB，8.66 GiB），不是分配磁盘空间，也不是可删容量。
不包含.git内部、凭据/个人配置内部、reparse目标和本轮普查输出；嵌套.git也跳过。扫描错误0，本次未发现reparse。
二次明细单列7个legacy wrapper、Gradle/tmp等子目录，不与主普查重复相加。

| 主要内容 | 逻辑bytes | 判断 |
| --- | ---: | --- |
| .release-work/legacy | 4857699217 | 5个clean历史checkout及2个未注册wrapper；忽略内容/凭据/验收证据尚待逐项确认，HOLD |
| .release-work/runtime | 1208067422 | Gradle及临时工具状态，不直接清空 |
| node_modules | 1038266717 | 现用工具依赖，保留 |
| .release-work/quick-reference | 885525040 | 历史用途/数据待复核，保留 |
| .release-work/browsers | 735086340 | 项目锁定Chromium，保留 |
| tools/drizzle | 132257948 | 包含tracked工具契约和已安装CLI，不能因D1未启用就删除 |

Git登记共10项：主工作区1、项目内历史5、已不存在的外部登记4。5份历史checkout的Git状态均clean；
忽略文件不由此得到安全删除证明。4份外部目录只确认不存在，未在外部创建/移动/删除，也未prune元数据。
全部登记原样保留。没有关闭用户预览或终止进程；未证明候选当前无活动消费者。

[精确候选/授权清单](DIRECTORY_CLEANUP_REVIEW_PHASE_6.md)区分A生成缓存、B历史检出、C失效登记、D继续保留。
名称/日期/无引用不是删除依据。引用检索范围有限且明确列出，不将零命中当无用证明。
**既有项目文件、旧目录和APK均未删除或移动，实际回收0字节**；只清理本轮测试创建且校验归属的短生命周期fixture。
无恢复位置可承诺，因为没有执行旧内容清出；未来缓存原字节不能保证恢复，必要证据应先原字节保全。

## 4. 验证与证据边界

[完整阶段6证据目录](../outputs/audits/development-friction-phase6-20261019/)包含：

- BASELINE / PROTECTED_BEFORE / UNCHANGED_DOCUMENT_HASHES：起点、102项原发布保护及不变历史文档hash。
- DIRECTORY_INVENTORY / DIRECTORY_DETAILS / DOCUMENT_INVENTORY / WORKTREES：大小、路径、引用、分类、Git状态和范围说明。
- DOCUMENTS_BEFORE / before：3个获准活跃文件原字节备份及原Git摘要；新历史快照另通过原Git文本比较。
- 文档正反例和静态lint原始日志、活跃链接/身份检查结果、两个exact原包native核验、最终summary/verification及工作区状态。

这是docs-only与只读普查验证，**未重跑产品canonical full/Web/Mobile/Android构建、实时audit或fresh安全安装**。
最后产品全量仍为阶段5主/fresh各1173测试，不把旧PASS写成本轮新跑结果。
没有修改产品源码、原测试、依赖/lock、版本、schema/科学/UI、签名或security policy。
102保护文件及其authority/manifest/receipt/原验收/provenance不变；新文档commit不替代原build身份。

当前Local Stable仍1.0.62/vc63 exact
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`，
上一版仍1.0.61/vc62 exact
`37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。
最终核对authority、LATEST_STABLE、delivery generation/index及current/previous角色，不写回生成任何镜像。
历史17条旧二进制缺失继续FAIL / NOT REVERIFIED，本轮不重跑全库历史audit，不宣称所有历史文件完整。

## 5. 下一步实施计划

先由owner逐项确认[候选清单](DIRECTORY_CLEANUP_REVIEW_PHASE_6.md)：

1. A组：确认允许的精确路径，清理前再检查活动消费者、原生输出中有无未验收Debug与诊断原件；只处理获准项。
2. B组：先逐checkout枚举忽略数据/凭据/证据及可信保全位置，确认后以Git移除clean worktree，再处理核对过的wrapper。
3. C组：另行确认4项失效登记；先dry-run和Git元数据备份/登记对照，不宽泛prune或直接删.git目录。
4. 实际操作后记录目标、逻辑/实际占用变化、可恢复性及保留证据hash，复核current/previous原APK、authority/镜像、
   产品source、历史文档/102保护项与Git登记，精确提交文档收尾。

未获得这些精确授权前保持原状，不把“阶段6”当空白删除许可。阶段5A的D1安装裁剪仍单独待审，
不自动并入清理；其余可回到正常功能开发，按对应风险门禁验证。
Offline recovery仍 **PENDING / NOT VERIFIED**，新源码真机与远程Linux CI未完成；
无新版本/Release rebuild/resign/Stable晋升、tag/push/GitHub Release或公开分发。
