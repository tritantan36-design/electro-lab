# Development Friction 最终收尾审计

2026-10-20 · **SCOPED CLOSEOUT WITH RETENTION DEVIATION / NOT ALL FINDINGS RESOLVED**。

## 1. 结论与证据边界

原[2026-10-18 审计](../outputs/audits/2026-10-18-development-release-friction-audit.md)的 F01–F13 按原问题范围复核：**6 RESOLVED、7 PARTIAL**，没有把剩余工作或已接受的安全限制伪装成全部解决。可恢复普通功能开发；新 RC、冻结包、晋升及历史审计必须使用各自入口与门禁。

分类含义：RESOLVED 是原问题在明确范围内有实现和正反例；PARTIAL 是已落地但原范围仍有缺口；PENDING 是具体事项尚未实施/缺必要验收；ACCEPTED 是已有批准或明确保留的边界，不等于技术问题已消失。本报告无权新增风险接受、安全豁免或公共分发认证。13 项聚合中没有纯 PENDING/ACCEPTED 项，下面对其子项分别标明。

先按要求将 Phase 6 两份原文及当前索引精确纳入 Git，commit **`3a9519e`**（仅 3 文件）。该提交后 worktree/index clean；102 保护项及其他保留 hash、current/previous 原 APK/native/signature/inventory/验收/provenance、交付 generation/镜像均复核通过。原审批方案/执行报告正文未为本次收尾修改。原阶段报告的“下一阶段未执行”“清理待授权”保留为当时事实，以当前入口和后续独立执行报告解释，不追改历史。

原审计基线 `21b95b84bad88bbce4b43a0ba65e0e8a5e0f9e2f` / source `292fbb65e946375ca71b83341802858fead2bb6c57b76e0736552cd8b5119269`。本次审阅起点 `b282a97ea28aa92fc091c21bff3a0156cf84f16e`；最后完整工程验证仍是 Phase 5 的 `bfff44c081742a83eb547db658a7007247c269b9` / source `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`。本轮只有文档提交，不重新定义产品验证来源或原 APK provenance。

### 原始实施/回归证据索引

| 代号 | 原报告 | 保留证据 |
| --- | --- | --- |
| E1 | [Phase 1](DEVELOPMENT_FRICTION_PHASE_1_REPORT.md) | [版本/环境与独立 fresh](../outputs/audits/development-friction-phase1-20261018/) |
| E2 | [Phase 2](DEVELOPMENT_FRICTION_PHASE_2_REPORT.md) | [职责、冻结验证及迁入原包](../outputs/audits/development-friction-phase2-20261018/) |
| E3 | [Phase 3](DEVELOPMENT_FRICTION_PHASE_3_REPORT.md) | [最终工程、history、故障恢复与安全](../outputs/audits/development-friction-phase3-20261019/closeout/)；[失败日志](../outputs/audits/development-friction-phase3-20261019/VALIDATION_FAILURE_JOURNAL.md) |
| E4 | [Phase 4](DEVELOPMENT_FRICTION_PHASE_4_REPORT.md) | [行为负例及静态视觉对照](../outputs/audits/development-friction-phase4-20261019/final/)；[保护迁移映射](TEST_STYLE_CONTRACT_MIGRATION.md) |
| E5 | [Phase 5](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md) | [91 文件/1173 full、fresh及单轮命令图](../outputs/audits/development-friction-phase5-20261019/final/) |
| E6 | [Phase 6](DEVELOPMENT_FRICTION_PHASE_6_REPORT.md) | [目录/文档普查](../outputs/audits/development-friction-phase6-20261019/) |
| E6C | [精确审批方案](PHASE_6_CLEANUP_FINAL_OWNER_APPROVAL_PLAN.md)、[清理执行报告](PHASE_6_CLEANUP_EXECUTION_REPORT.md) | [逐路径检查](../outputs/audits/phase6-cleanup-preapproval-20261019/)、[两批执行及保护 hash](../outputs/audits/phase6-cleanup-execution-20261020/) |
| EF | 本次收尾 | [最终证据目录](../outputs/audits/development-friction-final-20261020/)，含专项原日志、第一提交后及最终 clean/native/保护核验 |

## 2. F01–F13 逐项复核

### F01 — 构建前置、冻结验证与正式晋升入口：RESOLVED

- 实现：[release-doctor](../scripts/release-doctor.mjs)、[verify-frozen-artifact](../scripts/verify-frozen-artifact.mjs)、[release-lifecycle](../scripts/release-lifecycle.mjs)、[release-preflight](../scripts/release-preflight.mjs)。新包严格 current-source；冻结验证显式 APK/manifest/inventory 三 hash、先 exists/containment 再 native；原 build 与 verifier 身份分列；正式 plan/prepare/apply/recover 替代临时晋升脚本。
- 回归：[releaseProfiles](../src/tests/releaseProfiles.test.ts)、[frozenArtifact](../src/tests/frozenArtifact.test.ts)、[releaseLifecycle](../src/tests/releaseLifecycle.test.ts)。覆盖 relocated 原字节、错误 pin/路径、缺包先报错、dirty/new-source 拒绝、故障回滚/真实子进程死亡/幂等；native 单元适配器不冒充原生签名核验。
- 证据：E2/E3 原包 native/fresh 迁入；EF 本轮专项及实际两版 Stable native。不是对未知 future candidate 的批准，不生成/重写旧 manifest。

### F02 — 历史安全证明依赖当前安装身份：RESOLVED

- 实现：[historical-security](../scripts/historical-security.mjs)、[stable-artifact](../scripts/stable-artifact.mjs)、[frozen-promotion-security](../scripts/frozen-promotion-security.mjs)。历史证明从 hash 锚定的原构建 Git blobs 读取；不执行旧代码，不要求原 policy-file SHA 等于今天。当前 live/fresh、安全撤销与 frozen lock 覆盖独立保留。
- 回归：[historicalSecurity](../src/tests/historicalSecurity.test.ts)、[frozenPromotionSecurity](../src/tests/frozenPromotionSecurity.test.ts)：两个不同已批准 policy fixture、伪造/缺失材料拒绝、新 Release 不得借旧 fresh PASS、生产依赖/例外身份漂移拒绝。
- 证据：E2/E3、EF。原 archive 缺独立 policy snapshot 的事实未补造；证明来源明确是原 Git blob。依赖这些 Git blobs 仍不等于离线恢复；未来撤销仍可能合法阻止安装/晋升。

### F03 — 定向交付被无关全历史扫描阻塞：RESOLVED

- 实现：[apk-target](../scripts/apk-target.mjs)、[apk-history-audit](../scripts/apk-history-audit.mjs)、[delivery-publication](../scripts/delivery-publication.mjs)、package npm 入口。目标不扫描 scratch，旧 catalog 行与 receipt 原样保留；独立历史审计保留 FAIL。旧 broad collector 为明确兼容/取证用途保留，不再是日常入口。
- 回归：[targetedCollection](../src/tests/targetedCollection.test.ts)、[historyReceiptClassification](../src/tests/historyReceiptClassification.test.ts)、[apkDelivery](../src/tests/apkDelivery.test.ts)。无关坏 receipt 不挡有效目标、history 仍 FAIL；目标 source/version/signature 错误拒绝；旧 RC 不因同 SHA 后续晋升而被追改角色或继承验收。
- 证据：E3 历史 26 结果行中 17 缺件；EF 补跑上述回归。解除无关阻塞不代表当前 authority/generation/目标坏了还能交付。

### F04 — real-project 版本 literal：RESOLVED

- 实现：[check-release-target](../scripts/check-release-target.mjs)、[release-metadata](../scripts/release-metadata.mjs)、[releaseGovernance](../src/tests/releaseGovernance.test.ts)。真实 AppMeta/Gradle/package/lock 对齐；owner target 独立输入，不与自身比较；合法 development 可等于 Stable，新 candidate 才要求两项递增。
- 回归名称包括 `independently reads two successive authorized fixture versions without a real-project current-version literal`、`allows unchanged development versions but rejects non-increasing candidates and wrong independent intent`，以及 Android 两类 mismatch。
- 证据：E1、EF。本轮未 bump 真实版本来“演示”，历史 fixture/golden/security literal 不据此删除。

### F05 — 私有浏览器 fallback 与 CI 未 provision：PARTIAL

- 已实现：package/lock 锁 Playwright；[test-browser](../scripts/test-browser.mjs) 只接受项目模块及项目 Chromium，五套浏览器测试与 A11 runner 共用 bootstrap；[quality.yml](../.github/workflows/quality.yml) provision Java 21、锁定浏览器安装/缓存/真实启动。
- 回归：[projectRuntime](../src/tests/projectRuntime.test.ts) 的项目运行时/拒绝私人 override/cleanup、[browserFixtureWatch](../src/tests/browserFixtureWatch.test.ts)、[browserFixtureScan](../src/tests/browserFixtureScan.test.ts)，以及 E1/E5 本机 clean fresh 的真实浏览器 full。
- **缺口 PENDING：远程 Linux CI 未执行。** 已配置 workflow 不等于云端 PASS；EF 不重装 Chromium或重跑全部浏览器 suite。保持原 workers=2、30s navigation 及业务断言，未用 retry/skip 掩盖失败。

### F06 — 正式 workspace/bootstrap 缺失：RESOLVED（本地受管入口范围）

- 实现：[project-workspace](../scripts/project-workspace.mjs)、[run-project-command](../scripts/run-project-command.mjs)、[projectSetup](../src/tests/helpers/projectSetup.ts)，项目正式 npm 入口管理 process-local tmp/cache/browser/Gradle；路径/身份/归属校验不依赖手动 source ignored runner。
- 回归：[projectRuntime](../src/tests/projectRuntime.test.ts)、[sourceIdentityReproducibility](../src/tests/sourceIdentityReproducibility.test.ts)、[securityWorkspace](../src/tests/securityWorkspace.test.ts)，外部路径/reparse/替换/过宽 cleanup 负例保留；原生/signing 夹具仍位于真实项目内。
- 证据：E1–E5 的本地主/fresh；EF 专项。SDK/JDK 是显式本机前置，不承诺自动安装；远程执行缺证据归 F05/PENDING，不声称任意系统可复现已被证明。

### F07 — 默认安装仍硬依赖 D1：PARTIAL

- 已实现：[project-capabilities](../scripts/project-capabilities.mjs)、[能力矩阵](PROJECT_CAPABILITY_BOUNDARIES.md)：local 元数据检查与真实 D1 installed check 分开；D1/R2 未配置不被混同为整个 Web 栈无用。
- 回归：[capabilityBoundary](../src/tests/capabilityBoundary.test.ts)：未安装 D1 时 local metadata 可通过，full release 仍拒绝；未知 capability 与 `install local` 不放行。E5/EF 有证据。
- **PENDING：默认 npm ci/postinstall 裁剪未实施。** 当前仍安装隔离 tools/drizzle，canonical 测试仍做真实 SQL 生成；root/tool 两锁、四 audits、fresh 安装均不减。本轮不能宣称安装耗时/网络/主依赖容量收益。

### F08 — 源码位置/一次性内容锁：PARTIAL

- 已完成标曲试点：[calibrationBehaviorContract](../src/tests/calibrationBehaviorContract.test.ts)、[calibrationInteractionUi](../src/tests/calibrationInteractionUi.test.tsx)，依据迁移映射先补行为/布局及负例，再移除对应实现锁；真实数据库 workflow 独立保留。
- 回归：E4 五类真实转换故障（单位、载荷、重复保存、focus、R²/范围布局）均实际失败；class 重排正例通过；保存/取消、数据保持、上下文/返回继续受测。EF 没有重跑这些视觉/变异试验。
- 缺口：当前 `uiContracts.test.ts` 仍有 Calculate class/JSX/CSS 字符串；`stabilityAudit.test.ts` 仍锁 single-flight 源码；`experimentReference.test.tsx` 仍有旧三个模块整块 JSON SHA。未逐个替代，不能称全库去实现耦合。后续只在相关合法变更时先补替代证据，不删科学/事务/security hash。

### F09 — 多代 Current 与提交状态互相追逐：RESOLVED（当前入口范围）

- 实现：[当前索引](CURRENT_DOCUMENTATION_INDEX.md)、[精简基线](CURRENT_ENGINEERING_BASELINE.md)、[文档维护检查](maintenance/README.md)。唯一 Stable 机器 authority 不变；两份旧完整入口保留原 Git 文本的历史快照；报告独立而非不断 prepend 当前日志。
- 回归：`docs/maintenance/check-current-documentation.test.mjs` 10 项正反例，含角色/hash 交换、冻结来源冒充工程、offline 伪 PASS、分区重复/缺失/反向、历史原文篡改和链接错误；EF 本轮实际重跑 10 PASS。
- E6/EF 证明入口与历史 pin 一致，不代表全库每条旧链接都获新认证。正文保留旧 Current/pending 是历史保护，不重新当任务执行；doc 检查保持显式维护职责，未新增产品开发阻断门。

### F10 — CSS 叠加与源码样式耦合：PARTIAL

- 已实现：`app/globals.css` 的标曲小范围等价收敛，复用原 management token，不改变视觉值。E4/E5：12 组测量和 reduced-motion 下 48 张图逐字节一致；早期 10 张动画帧差异原件仍保留。
- 回归：calibrationBehaviorContract 的实际 computed-style/同排/长文本/宽度矩阵；布局变异确实被捕获。没有把浏览器125%缩放宣称 Android 系统字体实机结果。
- 缺口：其他全局 CSS/静态锁未全面整理；**新源码真机抽查 PENDING**。全文件重写不是本轮目标；已有安全等价结果不许可将来盲删重复 selector。

### F11 — 过宽 API、backup 校验边界与数据库版本：PARTIAL

- 实现：[CalibrationUiTypes](../src/ui/settings/calibration/CalibrationUiTypes.ts) 只暴露 5 成员；[共享 record validation](../src/validation/recordValidation.ts) 与 nestedValidation 无 backup/UI/DB 依赖，旧 backup 入口同引用兼容；release-metadata 独立比较 Dexie 最大声明和 backup DATABASE_VERSION。
- 回归：[calibrationApiBoundary](../src/tests/calibrationApiBoundary.test.ts)、[recordValidationBoundary](../src/tests/recordValidationBoundary.test.ts)、[databaseVersionBoundary](../src/tests/databaseVersionBoundary.test.ts)：类型暴露、当前/历史合法数据、无突变、固定错误路径、非法单位/峰位/ownership、版本双向漂移。E5 另有迁出前后 10 函数体和 nested 文本等价证据；EF 专项通过。
- 缺口：未把所有页面 API/Calculate sheets/useElectroLab 机械改写；DB 版本仍是两处声明加独立校验，**不是已统一唯一常量**。正常规模分页/虚拟化没有新增必要性证据，保持原延后范围，不以收尾强行架构扩张。

### F12 — 历史 scratch 生命周期与 watcher 范围：PARTIAL

- 已实现：受管 scratch 归属/边界与成功清理；真实测试 fixture 的 watch/HTML discovery/Tailwind 候选范围；E6C 原始证据审查、六个历史依赖副本删除、S10 原始登记/index/reflog 先备份再正常 Git remove。
- 回归：[projectRuntime](../src/tests/projectRuntime.test.ts)、[browserFixtureWatch](../src/tests/browserFixtureWatch.test.ts)、[browserFixtureScan](../src/tests/browserFixtureScan.test.ts)；EF 重跑 watcher/scan，证明真实 UI utility、fixture/source仍可见，历史无效 HTML 不混入。E6C 全部7项活动查询完整、102 hash/原包及保留文件验证。
- 缺口：**正式 `vite.config.ts` / `vite.mobile.config.ts` 尚未接入同一 root-anchored 排除契约**；不能说只清掉目录就解决普通 dev/preview 扫描。B1/B2/B3/B5 四个旧 checkout、B6/B7、四条 C 组失效登记及其他保留缓存仍存在；B3/B5 根依赖各168个长路径占用查询未完整覆盖。没有通用 run registry/失败证据自动保全策略替代全部旧 runner。原“无失效 worktree 登记”成功标准尚未达成，未经授权不 prune。
- 本轮又实际发现 npm 缓存日志自动轮转导致2份保留诊断缺失（详见第6节）。这说明“清理时保留原路径”不足以保证后续工具运行不淘汰证据；F12继续PARTIAL，不能声称所有保留hash最终不变。

### F13 — 重复验证/构建与 receipt 编排：PARTIAL

- 实现：[quality-gate-plan](../scripts/quality-gate-plan.mjs)：同次 clean 输入固定 Git/source/version，Mobile 树 hash/来源匹配后 sync/assemble；同一 full preflight Mobile 从两次降至一次。独立 fresh、dirty/unknown 回退和当前安全职责不复用旧 PASS。
- 回归：[qualityGatePlan](../src/tests/qualityGatePlan.test.ts)：Web/Mobile各一次、不同调用不复用、输入/资源漂移及命令失败拒绝。E5 实际 QUALITY_PLAN 命令图；EF 专项通过。
- 缺口：不是跨 manifest/full preflight 的通用安全 receipt 缓存，其他完整重跑没有都被消除。**ACCEPTED 边界：现行必须的 main/fresh/live 四 audits/独立32-test安全 suite、源/政策改变后的重验继续保留**，不把它们算成“待删冗余”。不得据此新增 skip-security/accept-old-receipt。

## 3. 五类流程与阻塞边界

| 流程 | 正式入口/输入 | 需要做什么 | 不应做什么 / 真正阻塞项 |
| --- | --- | --- | --- |
| 普通开发 | `npm run release:doctor -- --profile development`；相关测试/lint/typecheck，按风险及现有要求完成合并前 full | 可 dirty，可沿用当前版本；项目受管 browser/tmp；doctor仅诊断 | 不因未 bump/17条无关历史缺件/offline pending 自动禁止 UI 开发；科学/事务实际回归不能降为 warning；快速检查不替代 required full |
| 新 RC 构建 | `release:target` / doctor `new-candidate` + owner 独立 version/vc；原 manifest/preflight/full 与签名流程 | clean known source，严格递增、完整工程/安装/当前安全/四 audits/live/fresh/签名门、精确 provenance | 不借历史 PASS，不跳 D1/fresh/security；源/目标/安全/签名前提失败必须停；本轮不授权下一版 |
| 冻结 APK 验证 | `release:verify-frozen`，显式 APK/manifest/inventory pins及项目内原材料 | 原字节/签名/版本/provenance/历史证据；构建与验证器身份分列 | 不 rebuild/resign/bump，不拿今天 source 当原来源；缺材料/错 hash必须停；历史事实可读不等于当前安全推荐 |
| Stable 晋升 | `release:lifecycle plan/prepare/apply/recover`；已验收 exact immutable archive + owner pins | target/current/previous、当前 live/fresh政策适用性、journal恢复、authority/代际/镜像一致；退役另授权 | 不隐式构建归档、不继承别包验收、不改原 RC receipt；精确授权、原包或当前治理失效必须停 |
| 历史审计 | `npm run apk:history-audit`，只读逐项结果 | current/previous关键项与每条历史证据分列；保留失败原件 | 17条缺二进制继续 FAIL；不改旧 manifest“修通”，不把该 FAIL自动升级为有效定向开发的全局阻塞 |

doctor/profile 不是认证、授权或自动执行；默认收录 dry-run。五类入口不意味着新建 bypass。普通维护脚本、文档检查与历史盘点各有范围，不能串成每次输入框修改都重签旧 Stable 的流程。

## 4. 整改前后：只报告可复核收益

| 维度 | 整改前证据 | 整改后证据 / 限制 |
| --- | --- | --- |
| 测试运行时可复现性 | 本机项目 Playwright MODULE_NOT_FOUND、5套测试+1性能runner私人 fallback；未观测远程CI失败 | 项目锁定安装/浏览器、正式 bootstrap；Phase1主/fresh各1005，Phase5各1173 PASS（无skip）；远程Linux仍无执行证明，不承诺跨机器全覆盖 |
| 浏览器超时 | Phase3原30s导航失败，诊断HTTP约37s、loop delay约36s；Vite单项修正后仍失败 | Tailwind/HTML发现范围独立根因已修，原worker/timeout/断言不降；clean主/fresh最终full通过。失败定位数据不是统一性能基准，不能相减宣称省时百分比 |
| 冻结包验证/晋升 | build preflight套错冻结职责，旧路径在exists之前触发tar；临时runner串联 | 正式三pin验证/职责分离/正式journal与故障恢复；文档工具commit不迫使旧包重建；两个原Stable本轮native再验PASS |
| 单轮重复构建 | Mobile gate之后android:debug→sync再次Mobile | Phase5同轮实际Mobile一次，减少一次资源构建；没有删独立fresh或live安全门，没有实测端到端耗时收益 |
| 磁盘 | Phase6普查9,302,365,496逻辑bytes是限定口径总量，不是可删或物理分配量 | E6C移除3,111,572,409逻辑bytes（2.898GiB）；动作窗口卷可用增加3,353,235,456 bytes（3.123GiB），并发IO/簇/元数据影响已注明。未重新普查全项目，不用不同口径相减冒充新总占用 |
| 开发阻塞 | 当前版本literal、private runtime、过宽history/source锁、状态入口混杂 | F01–F04/F06/F09明确范围解除；F05/F07/F08/F10–F13仍部分。没有承诺今后无失败，合法安全/数据阻塞仍应保留 |

测试数量增长不是覆盖率或速度提升证明；docs提交数不是效率KPI。没有改历史commit、压缩已验收链、删除失败日志或为磁盘清理改写Git历史。

## 5. 剩余事项与接受边界

| 事项 | 状态 | 后续条件与影响 |
| --- | --- | --- |
| D1默认安装裁剪 | PENDING | 独立评审dev-only能力与完整candidate/fresh隔离；现行postinstall/两锁/四audits仍执行，不能宣称已省安装时间 |
| 17条历史二进制缺失 | PENDING / FAIL / NOT REVERIFIED | 最后独立history结果来自E3；本轮未重跑全库，不生成替代原包。只对相关历史审计/清理保留限制；不是“已接受所以PASS” |
| 新工程源码真机验收 | PENDING / NOT EXECUTED | 需将该源码经另获授权的完整新RC流程构建后，对exact SHA人工验收；旧1.0.62验收不能继承 |
| 远程Linux CI | PENDING / NOT EXECUTED | workflow已配置；需单独允许远程运行后保留run/source/日志。Windows fresh不是Linux PASS |
| Offline Recovery | PENDING / NOT VERIFIED | 未做项目外备份/恢复演练；Git可达、worktree journal或本次元数据备份不替代。public/immutable readiness未认证 |
| 现行backport安全例外 | ACCEPTED（仅原批准范围） | 最近Phase5 real root-full exit1、单GHSA/8 High传播项，其余3 audits exit0；原审批/失效条件不变，非audit clean。本轮未重跑live审计，不续发有效性结论 |
| 必须的独立fresh/签名/科学事务门 | ACCEPTED / KEEP | 是现有保护而非待清理故障；原golden/旧备份/事务中途失败/ownership/Back/focus/IME不删 |
| 其他实现锁、CSS、过宽页面API | PARTIAL / ONGOING | 相关功能触发时按保护意图补行为负例后再迁移；不自动重开全库机械重构 |
| 其他目录/C登记/正式watcher统一 | PARTIAL，具体未执行项PENDING | 无新增清理授权；长路径查询与独有证据必须先处理，不用最终审计冒充删除许可 |
| 本轮npm旧诊断日志缺失 | PENDING / RETENTION FAIL | 2份共2107 bytes未恢复；不是102发布保护项，但不能因属于缓存就静默删除其保留要求，见下方精确缺件记录 |

## 6. 本轮实际验证与最终交付

- 先精确提交 Phase6 两文档及索引，`3a9519e` 后 clean/native/102与其他保护检查见 EF `PHASE6_DOCS_COMMIT_VERIFICATION.json`。
- 本轮实际专项：12文件/186 PASS，另5文件/32 PASS，合计 **17文件/218 PASS**；第二组32项是这5文件的测试数，**不是**新跑补丁32-test安全 suite。原日志 `TARGETED_REGRESSION.log`、`SCOPE_REGRESSION.log` 保留命令与输出。
- 本轮文档维护10项正反例 PASS，活跃入口检查、final audit自身本地链接/格式和 staged diff检查；最终精确 docs-only提交后再次核验 clean、source、102保护集、两版原APK/native和交付镜像。保留guard最终为3363条不变、2条缓存日志缺失，**整体证据保留检查不能记PASS**。
- **没有**本轮full/npm ci/fresh checkout/Web/Mobile/Android/新RC/新live安全/真机/Linux CI。最后完整工程结果仍E5，不能把它记成这次重跑。专项仅复核相关契约，不代替未来新RC完整门禁。
- 专项测试只按既有归属规则清理自身创建的夹具，没有清理任何额外历史目录、APK或失效登记。
- 精确提交范围只有两份Phase6文档、本报告、当前索引和当前工程基线，共5条不同路径；最终commit/clean/保护结果见 EF `FINAL_VERIFICATION.json`，避免在报告中自引用自己的commit。

### 本轮额外发现：npm 自动轮转保留诊断日志

首次docs提交后3365条guard均通过；随后两次正式 `npm test` 调用触发项目 `.npmrc` 的 `cache=.npm-cache` 与 npm 默认 `logs-max:10`。两份新npm debug日志均明确记录 `start cleaning logs, removing 1 files`，本机已安装 npm `lib/utils/log-file.js` 的 `#cleanLogs` 实现也吻合。最终hash检查捕获了以下两项缺失，而非主动清理脚本执行：

| 原精确路径 | 原bytes | 原SHA256 |
| --- | ---: | --- |
| D:/GPT/projects/electrocatalysis-lab/.npm-cache/_logs/2026-10-19T09_13_10_503Z-debug-0.log | 984 | `6496ea8b2ea604a9f5b04427556c17921435a1d157c293374b8f7bf1e03a7606` |
| D:/GPT/projects/electrocatalysis-lab/.npm-cache/_logs/2026-10-19T09_13_56_899Z-debug-0.log | 1123 | `00d28bf4833afa116ca44d32af2f2ce4ccb07022667408bc3e45b76806c240b5` |

已停止后续npm调用，将当前11份缓存日志原字节复制到本轮独立证据目录，未改写缓存或历史报告。在保留guard及项目outputs/.release-work/cache的定向文件名检索中未找到可用原件；没有按hash或终端内容伪造“恢复”。详见 [CACHE_LOG_RETENTION_DEVIATION.json](../outputs/audits/development-friction-final-20261020/CACHE_LOG_RETENTION_DEVIATION.json)及[独立保全日志](../outputs/audits/development-friction-final-20261020/retained-npm-logs/)。原Stable/102发布保护项、全部原发布receipt/验收/provenance、独有legacy证据未受影响。

这是本轮真实偏差，不能声称满足“全部保留内容无变化”，也不反向修改当时成功的Phase6清理记录。后续方案是先保全需永久留存的运行日志，评审每命令独立项目内 `npm_config_logs_dir` 的隔离；本轮不改配置或政策、不继续尝试重跑npm、不将缺件当作已接受风险。最终receipt保留 `ok:false` 与明确的Stable/102专项PASS，不能只读后者宣称完全收口。

当前 Local Stable 继续 **1.0.62 / vc63**，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`，原构建 `033a9fc77dc34a979d02df072bb95fde47977590` / source `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66`。上一版 **1.0.61 / vc62**，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。

本轮没有新增显式历史目录/APK清理；npm自动淘汰日志的偏差如上记录。没有版本/科学计算/schema/数据/UI/依赖/安全政策/签名修改；不rebuild/resign原Stable，不改写原发布凭证、不tag/push/公开分发。下一步是按范围正常功能开发，或对上表待办取得独立授权；**不是继续执行历史报告中的“下一阶段”或宣称 Development Friction 全部消失。**
