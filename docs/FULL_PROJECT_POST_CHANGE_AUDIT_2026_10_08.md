# Full Project Post-Change Audit

实际执行日期：2026-10-09，Asia/Shanghai。文件名保留用户文档指定的 `2026_10_08`，不代表沿用旧审计结果。

## 1. Executive Summary

**审计已完成；只记录，不修复。** 本轮新增此报告及 ignored 审计脚本、日志、截图，运行了 Debug 验证；没有修改业务源码、科学公式、schema、UI、版本、签名、安全例外，没有提交、Release 构建、tag、push、Stable 晋升。

最终按本次提示词的分级/结论枚举：

```text
AUDIT BLOCKED
P0 / SCIENTIFIC-CORRECTNESS ISSUE FOUND
STOP RELEASE WORK
STOP DEVELOPMENT / FIX P0 FIRST
CURRENT SOURCE STABLE-READY? NO
```

这里 AUDIT BLOCKED 指质量/发布结论不通过，不是审计没有执行完。发现 **1项P0、2项P1、4项P2、4项P3**。P0严格按用户本次定义“错误科学结果”定级：标曲表单接受非默认浓度单位，但氨计算始终按 mg-N/L 解释，已在隔离环境复现数值错误；**不能推断正常 mg-N/L 实验也错误，更不能推断用户数据库已受到污染**。

- 新运行全量：**68文件 / 816测试 PASS**；专项10文件 / 126测试 PASS。lint、typecheck、web/mobile构建、Android Debug、diff-check、npm ls、真实本地图像链路均exit0。
- 本次四组真实审计：root full exit1，14 High + 1 Critical受影响包条目；root omit-dev exit1，2 High条目；tooling两组exit0/zero。security validator **FAIL CLOSED / exception.applied=false**，不能写 audit clean。
- 新旧标曲版本化命令的真实Dexie并发、插入失败回滚、历史参数/快照与正常备份回归通过；补充取消旧current失败注入也保持数据库不变。
- 确认日期编辑回退一天、拟合编辑隐藏范围阻塞、旧记录派生的隐式当前参数、恢复多current校验缺口。explicit-ID峰位冲突为API契约风险，不能冒充已经观察到的正常UI跨峰计算。
- 本次对比接受Stable之后的代码：核心 calculations/statistics/database/Insights分组代码未改；不能把既有单位/旧记录问题错误归因为最近展示重构。拟合范围入口删除造成的不可恢复保存阻塞属于本轮UI收口回归。

原发布阻断报告 `RELEASE_1_0_61_VC62_VERIFICATION_REPORT.md` 原样保留。本报告将其纳入统一整改顺序，**不授权自动修复**。

## 2. Audit Scope

对象：当前真实仓库 `D:/GPT/projects/electrocatalysis-lab`，干净HEAD；不是旧报告描述的1.0.60，也不是旧APK。按用户A—N部分覆盖科学调用链、标曲生命周期、设置/模板、洞察、记录、备份恢复、导航/Android、治理、签名、测试、架构、文档与构建。

源码回溯区间：已接受Stable文档提交 `13bb37b` 至当前HEAD；近期重点源码提交 `12fa723`（26路径）、`2d67db9`（Insights/交付）、`8be060a`（security governance v2）。未变动模块也按当前实现与真实回归复核，不把“diff为空”当行为证明。

证据目录：`.release-work/post-change-audit-20261009/`；`run.mjs`、逐门`.log/.json`、`GATE_RESULTS.json`、`probes.mjs`、`PROBES.json`、`extended.mjs`、`EXTENDED.json`及截图。所有浏览器写入均在新headless context独立origin的测试IndexedDB内，未访问用户预览tab的数据。

限制：没有真机触控/系统IME/覆盖安装测试，没有执行新的完整fresh工程发布验证或Release构建；安全validator自己的独立fresh安装/32安全测试不是完整fresh工程验证。没有宣称全仓历史提交或所有磁盘文件绝无secret。性能仅代码审查、现有回归及真实构建，不宣称新完成大规模真机性能benchmark。

## 3. Current Git / Version / Schema Identity

| Item | Actual value |
| --- | --- |
| HEAD at audit start | `b5069331618ae38f4fdcd970ee30031cb5c2debb` |
| Executable-source commit | `12fa7239cd9cb12680f329e9c0920b420889407a`（后续b506933仅docs） |
| Working tree/index at start | 均clean，diff、cached diff、diff-check无输出 |
| Executable source SHA256 | `5974aab1842eeec9be3dd55612bf3e0447724f98219f076d0579a54cee850148` |
| App version/versionCode | `1.0.61 / 62`，`src/config/appMeta.ts:1` |
| Package | `cn.minc.electrocatalysislab`，Gradle读取canonical appMeta |
| Private tooling package version | `0.1.0`，不是App版本 |
| Database | `electrocatalysis_lab_db`，Dexie版本6 |
| Backup schema/backup/record/snapshot | `1 / 1 / 1 / 1` |
| Formula | `electrocatalysis-core-v1` |
| Calculation | `ammonia-v1 / oxime-v1`；亚硝酸根`nitrite-byproduct-v1` |
| Audit end Git | HEAD/index不变；仅本新增审计报告未跟踪，ignored输出不暂存 |

实际检查了 `git rev-parse HEAD`、最近15条log、status、工作区/index name-status及diff-check。最近15条包括b506933、12fa723、89a8d80、e0964a3、8be060a、336673b、2d67db9、4604879、9f5de05、13bb37b、0d16b8b、c393565、1a5e511、7f926b9、216f437。完整旧报告、版本、FAIL/PASS历史未改写。

## 4. Change Surface Map

| Area | Recent change / actual current path | Data impact | UI/navigation impact | Test coverage | Risk |
| --- | --- | --- | --- | --- | --- |
| Insights | `InsightsPage`、共享展开行/标题 | 展示重排；分组实现未改 | 二级高光/字号/实验列表 | insightsExpandedUi、insightsBestCondition、traceability | 分组PASS；大数据成本见A11 |
| Settings | SettingsPageContent/共享primitives | 通过LabApi写入 | 深层导航、表单 | settingsPageState、phase7eWorkflow | 文件职责集中A10 |
| Reaction templates | 当前默认参数编辑/快照冻结路径 | 只更新future defaults | 四模板只读电子数 | settingsTemplateDefaults、phase7eProduct | 正常路径PASS，旧记录派生A03 |
| Electrolyte templates | reaction-keyed配置/共享管理页 | 母版与保存文本分离 | Settings/Calculate复用 | reactionElectrolyteTemplates、templatePointerSort | 未发现近期污染 |
| Calibration manager | 四入口→当前/历史→详情 | 列表无直接写入 | 三层返回 | phase7eWorkflow、calibrationInteractionUi | 正常导航PASS |
| Calibration detail | 独立StandardCurveDetailPage | 仅显式设current | 顶部两行摘要 | calibrationInteractionUi | 缺失值不伪造 |
| Manual/fitted creation | 紧凑表单/自动空白 | 生成新曲线；命令内分配版本 | 拟合范围输入被移除 | standardCurve、phase7eWorkflow | A01/A04/A05 |
| Versioned editing | saveStandardCurveCommand insert-only | 保留旧参数，只改current标志 | 基于已有派生新ID | curveVersionedEditing、standardCurveCommands | 正常链PASS；A06契约风险 |
| Calculate shortcuts | calculateManagement上下文 | 保留显式curveId/草稿 | 直达对应管理模块 | calculateManagementWorkflow | PASS；旧隐式记录A03 |
| Records/detail | 快照详情/派生实验 | 原记录不覆盖；新记录有来源 | “修改”实际准备派生草稿 | records、applicationCommands、recordsViewModel | A03 |
| Backup/restore | 当前事务/协调器未改 | 五表事务+设置补偿 | 恢复后刷新UI | backup、phase7aHardening、phase7cPersistence | 正常回归PASS；A07 |
| Security exception | v2 project/1.x/security identity | 不涉及实验数据 | 无 | securityExceptions、bracesSecurityPatch、实时validator | A02 FAIL CLOSED |
| Release preflight | manifest/实际audits/例外复核 | 不变更业务数据 | 无 | releaseGovernance、sourceIdentity | 正确拦截，不是假green |
| Signing | 原approved legacy wiring | 不变更数据 | 覆盖能力需exact APK验收 | releaseSigning、readiness | readiness PASS；新Release未执行 |

## 5. Full Gate Results

本轮命令均重新运行，不复用发布阶段PASS。

| Command | Actual exit | Result / limits |
| --- | --- | --- |
| npm test | 0 | 68 files / 816 tests，32.70s |
| npm run lint | 0 | 无lint warning |
| npm run typecheck | 0 | 当前全局tsc，包括worker |
| npm run build | 0 | web/RSC/SSR构建；有chunk warning |
| npm run build:mobile | 0 | 2333模块；主JS 1050.23kB / gzip308.22kB |
| npm run android:debug | 0 | assembleDebug，184 tasks，21s；非Release |
| git diff --check | 0 | 验证时clean |
| npm ls --depth=0 | 0 | 无missing/invalid根依赖 |
| node scripts/check-local-images.mjs | 0 | PNG/JPEG/WebP/AVIF、真实Worker→Vinext图像链及非法width路径 |
| 专项Vitest（10文件） | 0 | 126 tests，23.05s |
| node scripts/check-security-exceptions.mjs | 1 | 新四audit/live/fresh；FAIL CLOSED，不计PASS |
| legacy signing readiness wrapper | 0 | LEGACY SIGNING CONTINUITY VERIFIED |

专项文件为仓库实际发现的 curveVersionedEditing、standardCurveCommands、calculateManagementWorkflow、backup、phase7cPersistence、insightsBestCondition、electrolyteComparison、insightsTraceability、androidBack、calibrationInteractionUi。

补充只读审计探针有**预期负例复现**，不能因为探针进程exit0就把被测产品缺陷计PASS。PROBES/EXTENDED记录实际输出而非修改后的预期。

## 6. P0 Findings

### A01 — 可保存的非默认氨单位被静默按mg-N/L计算

| Field | Content |
| --- | --- |
| ID / Priority / Category | A01 / P0 / Defect—Scientific correctness |
| Evidence | SettingsPageContent.tsx:428、491、635、698；calculations/ammonia.ts:32、68；PROBES.json contracts.ammoniaMmolUnit/manualUi |
| Trigger / Reproduction | 手动新建氨标曲，单位填mmol/L，k=1、b=0，正常保存为current；使用信号1、稀释1、体积1000mL、Q1000C、时间3600s、面积1的合法参数计算。UI保存与真实计算函数均已复现。 |
| Actual behavior | 曲线声明浓度1mmol/L，计算结果却为0.0714285714mmol-N/L，FE5.51342857%；代码无单位分支，固定除以项目N摩尔质量14。 |
| Expected behavior | 要么只允许已实现的氨单位mg-N/L并在保存/计算边界拒绝其他单位，要么先经批准实现明确转换。当前fixture在mmol/L语义下浓度应为1、n=8时FE约77.188%，差14倍。 |
| Impact | 受影响曲线可成为current并进入真实Calculate/保存路径，数值错误不一定触发异常。潜在影响仅限非canonical单位记录；未检查或推断用户实际记录污染。 |
| Confidence | High；实际UI成功持久化，实际计算函数数值复现。按本次明确P0定义定级，不把严重性仅按出现频率降级。 |
| Recommended remediation | 优先封堵不支持单位的输入与command/calculation边界；审查已有非canonical曲线并提示人工复核。不要自动修改历史快照/结果；如扩展单位须单独批准计算契约与golden回归。肟自由单位也需同类检查（未另计已复现缺陷）。 |

来源判定：旧89a8d80已有自由单位表单及相同核心计算，不是本轮修改公式造成；这不免除当前发布阻断。

## 7. P1 Findings

### A02 — 最新依赖安全事实超出唯一standing例外

| Field | Content |
| --- | --- |
| ID / Priority / Category | A02 / P1 / Risk—Release security |
| Evidence | `.release-work/security-exception-N3PQdx/RESULT.json`及四组raw audit；scripts/security-exceptions.json |
| Trigger / Reproduction | 对当前实际lock运行四组npm audit和现有实时validator。 |
| Actual behavior | root full真实exit1/14 High+1 Critical条目；生产exit1/2 High；包括Capacitor Critical及Next/source-map-js等新advisory。exception.applied=false，FAIL CLOSED。 |
| Expected behavior | 除唯一精确backport范围外，其余生产/tooling及所有新增安全事实满足现有发布门禁。 |
| Impact | 当前源码不具备下一Stable发布资格；不能以“devDependency”“旧例外有效”代替影响评估。Capacitor虽在devDependencies中，Android原生代码会进入App。没有模拟或宣称完成实际漏洞利用。 |
| Confidence | High（真实联网registry/audits）；具体可利用性需定向调查。 |
| Recommended remediation | 单独计划Capacitor、Next/其配置、source-map-js、Sharp及父依赖兼容修复；保留实际severity/exit。不得盲目audit fix/major downgrade/扩例外。随后新clean main/fresh全门及签名构建。 |

### A03 — 旧记录“修改/派生”可能静默采用current标曲/模板

| Field | Content |
| --- | --- |
| ID / Priority / Category | A03 / P1 / Defect—Historical edit semantics |
| Evidence | features/experiments/records.ts:138；application/experiments/experimentCommands.ts:261；hooks/useElectroLab.ts:298、311、457；RecordsPage.tsx:205；EXTENDED.json data.derivedLegacy |
| Trigger / Reproduction | 合法旧实验inputSnapshot没有standardCurveId/parameterOverrides，但parameterSnapshot有完整旧曲线/模板；更新当前标曲或模板，然后点原实验“修改”。 |
| Actual behavior | 派生草稿仅展开inputSnapshot，curveId和overrides仍空。隔离fixture原curve-oxime-nmr-135，当前new-current-audit斜率已翻倍，resolver选后者；模板由当前templates解析。 |
| Expected behavior | 从保存时parameterSnapshot补足明确选择/参数；若旧曲线不可用需显式重选，不因旧字段缺失静默换current。 |
| Impact | 新派生结果可能偏离原实验基线，用户没有明确重新选择参数；原记录/原revision没有被覆盖，不能描述为原数据库历史被直接重写。 |
| Confidence | High（helper输出和真实resolver复现）；UI点击路径由现有RecordsPage→prepareDerivedRecord确认。 |
| Recommended remediation | 明确派生/继续新实验的不同契约；从保存快照构造派生输入，保留来源，不制造新历史provenance。增加合法legacy缺失ID/overrides+当前已变化回归。 |

此路径核心代码不在近期diff，属于既有兼容语义盲区。

## 8. P2 Findings

### A04 — 拟合编辑隐藏旧范围，缩小数据范围后无法保存

| Field | Content |
| --- | --- |
| ID / Priority / Category | A04 / P2 / Defect—Recoverable editor regression |
| Evidence | SettingsPageContent.tsx:547、597—605；PROBES.json hiddenRange；fitted-range-blocked-320.png |
| Trigger | 新建0、1、2三个点拟合后编辑，将浓度2改1.5并保持有效线性点，点击保存新版本。 |
| Actual behavior | 不可编辑的validMax仍为2，保存报“有效上限不能高于标准点最高浓度”；范围输入数量0。 |
| Expected behavior | 范围策略明确且有可恢复路径：重新推导或允许用户修正，不能隐藏必须修改的状态。 |
| Impact | 合法拟合编辑无法完成；没有半写入、原曲线仍保留。 |
| Confidence / Recommendation | High；恢复明确的范围编辑/重置或经批准的派生策略，覆盖缩小/扩大/删除边界点，不改回归数学。 |

### A05 — 建立日期本地日期/UTC混用，编辑回退一天

| Field | Content |
| --- | --- |
| ID / Priority / Category | A05 / P2 / Defect—Metadata consistency |
| Evidence | SettingsPageContent.tsx:378、442、542、649；PROBES.json dateRoundTrip |
| Trigger | timezone Asia/Shanghai，新建建立日期2026-10-09，保存后进入该曲线编辑。 |
| Actual behavior | 存为2026-10-08T16:00:00Z；重新编辑直接slice ISO显示2026-10-08。继续保存其他字段会把错误日期带入新版本。 |
| Expected behavior | 日期输入与保存/回填使用同一日历语义，稳定回显2026-10-09。 |
| Impact | 元数据与来源追溯错误；不改变历史原曲线，不改变公式。 |
| Confidence / Recommendation | High；统一date-only或本地日期转换，覆盖UTC正负时区、月年交界及新版本回填。禁止回写历史日期猜测值。 |

旧表单已有同样slice/local-midnight转换，是既有问题。

### A06 — 显式ID与明确峰位冲突时resolver忽略峰位约束

| Field | Content |
| --- | --- |
| ID / Priority / Category | A06 / P2 / Risk—API contract ambiguity |
| Evidence | curves.ts:102—105；PROBES.json contracts.explicitWrongPeak；phase7bSemantics现有测试 |
| Trigger | resolveCalculationCurve(curves, 'oxime', 'curve-oxime-nmr-195', '1.35')。 |
| Actual behavior | 返回1.95曲线，而不是null；只有无ID分支用peak筛选。 |
| Expected behavior | 按本轮“明确ID但峰位错误→null”契约拒绝显式冲突；未指定peak时仍可由explicit ID确定峰位。 |
| Impact | API不能证明所有调用者的峰位约束；**没有证明目前UI正常选择1.95会错误计算**。当前UI常以ID为权威、之后读曲线峰位，不能简单把默认参数1.35强加到所有explicit-ID调用。 |
| Confidence / Recommendation | High/API，Medium/现实触发影响；区分“未指定峰位”和“明确要求峰位”，增加冲突负例，保留正常1.95 explicit-ID测试。不得直接加默认peak过滤导致现有选择回退。 |

### A07 — Restore结构校验接受同组两个current

| Field | Content |
| --- | --- |
| ID / Priority / Category | A07 / P2 / Risk—Restore selection consistency |
| Evidence | backup.ts:388—421；restore.ts事务bulkPut；EXTENDED.json data.duplicateRestore |
| Trigger | 完整合法结构备份包含两个不同ID/isDefault=true的ammonia曲线；validateBackup后恢复到隔离库。 |
| Actual behavior | errors=[]、accepted=true；恢复后currentAmmoniaCount=2。UI/resolver使用find，只显示/采用第一个。 |
| Expected behavior | 恢复前验证每type/峰组current一致性，冲突拒绝或要求明确选择；不能静默猜。 |
| Impact | 导入不一致数据后选择含糊；正常backup round-trip无此问题，正常并发保存命令仍唯一current。 |
| Confidence / Recommendation | High；新增current唯一、type/峰关联及lineage一致性的恢复负例。历史孤立来源应区分合法legacy与真实损坏，避免一刀切误杀旧备份。 |

## 9. P3 Findings

| Field | A08 |
| --- | --- |
| Priority / Category | P3 / Documentation drift |
| Evidence | DESIGN.md:9—31、GLOBAL_UI_SPEC.md:11、SETTINGS_PAGE_SPEC.md:17—55 |
| Trigger / Actual | 阅读标为CURRENT/FROZEN的规范：仍有“规则最后折叠/可选范围折叠/详情不得新建”等旧MUST，与同页较新覆盖段及实际三层页面冲突；标曲覆盖段位于Reaction Templates标题下。 |
| Expected / Impact | 当前规范单一清晰、旧约定显式标为历史；现在依赖按日期阅读多个覆盖段，容易回归旧UI。不是当前运行故障。 |
| Confidence / Recommendation | High；未来合并当前契约正文并链接原历史，不重写历史报告SHA/状态。 |

| Field | A09 |
| --- | --- |
| Priority / Category | P3 / Test coverage and fragility debt |
| Evidence | uiContracts.test.ts/readFileSync；phase7eWorkflow.test.ts:111等固定wait；releaseGovernance.test.ts:42固定版本；本轮PROBES/EXTENDED |
| Trigger / Actual | 全816绿，但A01/A03—A07仍复现；大量精确HTML/源码contains、固定font/border与100/170/180/250ms等待；浏览器依赖外部Codex缓存runtime。 |
| Expected / Impact | 对关键数据语义的负例覆盖优先，交互等待可观察状态；当前对合法单位、日期回填、缩小范围、恢复多current、显式冲突峰位缺保护。环境受限可直接失败，并非skip。 |
| Confidence / Recommendation | High；将复现提升成正式回归，再修产品；减少与实现细节绑定，固定浏览器runtime来源与CI安装路径。不能删掉失败断言/扩大timeout掩盖缺陷。 |

| Field | A10 |
| --- | --- |
| Priority / Category | P3 / Architecture and stale code maintenance |
| Evidence | SettingsPageContent.tsx约1116非空行；features/experiments/records.ts:246；standardCurves/lifecycle.ts:122、130、143 |
| Trigger / Actual | Settings文件同时拥有manager导航、creation flow、两编辑器状态/校验/模型拼装/图表、模板表单和backup UI。buildUpdatedRecord、splitCurvesByStatus、summarizeCurveTypes、buildManualStandardCurve没有非测试生产调用。 |
| Expected / Impact | 生产命令/模型构造边界明确，旧helper不形成测试绿但线上不走的双实现。没有证据说明这些helper应立即删除。 |
| Confidence / Recommendation | High（git grep调用清单）；整改数据问题后再定向提取编辑器与共享构造服务，先补真实调用链测试；评估移除/迁移只被测试引用的旧路径。 |

| Field | A11 |
| --- | --- |
| Priority / Category | P3 / Performance and build-maintenance risk |
| Evidence | build-mobile.log主JS1050.23kB/gzip308.22；android-debug.log flatDir/Gradle9不兼容告警；StandardCurveTypePage map(curveForDisplay)；normalizeStandardCurve每次有points就fit |
| Trigger / Actual | 构建超过500kB提示；历史标曲列表每render先规范化全部曲线，含反复回归，再filter；没有窗口化。源码显示成本随历史曲线/点数增长，本轮没有测出性能SLO失败。 |
| Expected / Impact | 将真实热点与既有工具链债务分开。当前不卡顿不能证明大库流畅；单包warning不是科学结果错误。 |
| Confidence / Recommendation | High/告警与代码，Medium/实际大库风险；先量化大曲线库/记录库及移动端，再考虑共享派生缓存、延迟图表/列表、Gradle升级计划。不得为消警提高chunk阈值或擅自升级Gradle9。 |

## 10. Scientific Correctness Audit

真实主路径：`useElectroLab`解析template/curve → `calculateExperimentReplicates` → `calculateExperiment` → ammonia/oxime；NH3副产物复用ammonia路径，NO2副产物使用nitriteByproduct。保存经saveExperiment构建parameter/calculation snapshots。

canonical单位下确认：signal=kC+b反算(C=(signal-b)/k)；NH3先稀释、mg-N/L→mmol-N/L→moles，FE=nF/Q，yield=质量/(小时×面积)；肟按mmol/L计算，0.096485单位因子及分子量/面积/小时换算；NO2支持mg-N/L、mg-NO2/L、mmol/L且电子数2。R²不参与反算，空白标记不强制零截距或自动扣空白。golden涵盖四主反应、NO3→NO2、所有nitrite单位、平行/单样SD和异常。

四模板定义实际n：NO3→NH3=8，NO2→NH3=6，NO3→肟=6，NO2→肟=4；设置只读电子数来自definition，不在TemplateDefaultsPatch中。模板更新白名单参数与已有草稿freezeExistingDraftDefaults已有测试。但旧记录派生不自动冻结保存参数，见A03。

**A01是当前科学正确性阻断，非“全面计算错误”。** 近期calculations/statistics/database代码diff为空，不足以消除UI可输入数据范围的风险。

exact-ID：缺失/错type/archived/invalid返回null，无fallback到current；无ID才current。显式峰位冲突例外见A06。两峰current切换、编辑峰位禁改、创建上下文、保存快照、正常备份在现有tests和浏览器中有覆盖。

Insights：电解液过滤先于buildMaterialInsight/分组；complete key含reaction/material/product/potential/reference/volume/area/electrolyte及controlled time/charge。Mean、sample SD、n、recordIds由同values组生成，n=1→null；best、全材料ranking、电解液比较均比较组均值，非单条最大FE。UI详情用同对象recordIds。概览“最高FE”作为原始最高值描述，不等于最佳完整条件，不能把它误判为排名退化。新增展开行修改未改变统计分组代码；相关A1—A5回归通过。

## 11. Calibration Lifecycle Audit

实际StandardCurve字段位于types/domain.ts:30—68：id/type/sourceType/status/name/analyte/signalType/oximeNmrPeak/signalUnit/k/b/R²、SSE/variance/error/residuals、unit/points/includesBlank/pointCount/quality、validMin/Max、parentCurveId/supersededByCurveId、default/version/active、created/updated/archived/established/usedCount/note。optional字段不能当必然存在。

saveStandardCurveCommand：新IDinsert-only、重复ID拒绝；事务内读取和nextCurveVersion分配；parent存在/type/peak相符；同组旧current仅update isDefault=false；新curve插入。未更新旧科学参数、points、created/updated。显式setCurrent仅状态字段，不bulkPut normalized历史科学值。

实际通过的关键测试：

- current v2 derives v3 with a new ID; only the old current marker changes。
- historical derivation retains the source byte-for-byte and retains previous current parameters。
- rejects overwrites and repeat submissions without duplicate versions。
- allocates unique versions for concurrent new IDs inside the existing transaction。
- rolls back demotion when insertion fails midway through the real Dexie transaction。
- fitted derivation preserves source points and snapshots across two historical experiments and backup restore。
- manual set-current remains available without changing saved scientific values or timestamps。

补充实际browser Dexie updating hook在旧current降级时抛错，整表相同、新ID不存在（PROBES.reverseRollback）。旧测试另一方向的插入失败与setCurrent中途失败也通过。因此没有发现本轮版本化命令半状态/直接污染历史实验的证据。A/B两历史实验的input/parameter/result快照、原记录数组以及正常备份后值对比通过。

UI session同步ref锁挡同tick两save入口；失败保留输入且finally释放busy，no-change编辑不写入；dirty顶部/Android Back确认有真实浏览器覆盖。标准点=0自动isBlank，点元数据在新版本中保存，不回写旧行。A04、A05仍需修复。

## 12. Persistence / Backup / Restore Audit

DB仍version6，近期版本化只用已有optional lineage字段，不要求新schema。normal current、合法legacy export、早期无app/backupVersion、完整revision/source、真实数据库中途故障注入均已跑现有回归。

replaceDatabaseFromBackup先校验，五表clear+bulkPut+count一致性位于同Dexie rw transaction。phase7c真实五表故障测试确认原DB/UI保持、settings不写；不是仅mock成功。外层restore coordinator仍pause/drain autosave→snapshot→DB→settings→UI commit→resume，失败补偿DB/settings/UI；补偿失败显式阻止autosave。调用链未被近期编辑器旁路。

正常版本化曲线points/range/version/parent、两实验快照完整round-trip PASS；restore兼容metadata补齐不等于重算科学结果。当前校验缺少组内current一致性A07；完整合法旧备份不能被未来严格校验误杀。lineage父字段当前是可选，缺失parent的历史可显示“来源版本不可用”，不应无证据自动补造来源。

## 13. UI / Navigation / Android Audit

本轮实际三层结构与用户最新要求相符：单圆角四图标入口→current/history三行摘要→独立详情顶部两行、science/source/原始点。列表整卡不误进创建；创建大标题区分手动/拟合，已有编辑为修改标曲。详情新建版本/设current动作不混到列表。未发现当前列表重复current tag、完整ID/长时间/编辑按钮常驻。

说明分类：Necessary=坐标/单位/反算footer、编辑版本短提示、失败/dirty确认；Redundant/旧规范=已移除的参数结果/重复点卡/新建默认切换说明；Potentially misleading=“历史实验不变”对原存储成立，但不能被解读为旧实验派生必然沿用旧参数（A03）。

Back优先级实际overlay4→editor3→secondary2→internal1→exit，150ms防重；管理快捷入口保留context/输入并回Calculate，四模板/标曲/电解液专门browser测试通过。Record detail展示parameter/calculation快照而非current模板；“修改”准备派生，原实验不覆盖。

BottomSheet role=dialog/aria-modal/name，共用modalFocus的Tab循环、Escape、焦点contain/return及backLayer；NumericRow label关联、标准点逐行aria-label、加号44px hit（视觉24px）。已有browser interaction和native Java/provider测试通过。没有假定浏览器resize就等于Android16真机IME；新候选包Back/IME/安全区/保存遮挡仍需后续exact APK人工检验。

补充实际320px/130%内容字号探针检查overview、1.95列表/详情/编辑，scrollWidth均320，无超出右边界元素；进一步插入30条隔离历史曲线（144字符连续英文数字+中文名称、正负13位数公式），31卡列表及详情宽度仍320、overflow=[]，见STRESS_LAYOUT.json与两张long-formula截图。既有测试含长材料/电解液。截图用于视觉核对，没有将full-page中fixed底栏截在正文中间视为真实滚动遮挡回归。此为内容字体放大探针，不等于所有系统字体放大/真机键盘的穷尽验证。

补充探针首轮直接写测试IndexedDB后没有刷新React集合，等待第2张卡超时；只修正ignored探针，经真实set-current命令刷新集合后复测成功。未修改产品以让审计通过，也不把外部fixture写入无通知误判为App正常命令的stale cache缺陷。首次审批服务额度错误未执行的浏览器调用也未计PASS，用户“继续”后重新获批实际执行。

## 14. Security / Governance Audit

新证据：`.release-work/security-exception-N3PQdx/`保存四组raw audit/stdout、live advisory、registry、security-suite、fresh-install/fresh-receipt、RESULT。独立fresh来源b506933/source5974aab…，npm ci exit0、32安全回归PASS，五postimage聚合SHA仍`979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8`。installed braces3.0.3 patch/hash/graph校验未失败；这并不消除新root生产findings。

真实policyVersion2，project electrocatalysis-lab/package/applicationId/major1 standing-security-identity，versionBinding=security-identity-only；仅braces GHSA-vfj7-8cjw-p6xm/CVE-2026-93687/root-full。不是1.0.59-bound，也不是允许所有1.x的任意漏洞。新audit事实不自动纳入例外，本轮applied=false。当前registry-latest仍3.0.3，不借此宣称整个项目安全。

与此前仅braces的状态相比，新增advisory逐项列出（severity来自advisory对象，**不等于audit受影响包条目聚合severity**）：

| Advisory | Package | Advisory severity | 当前raw audit范围/事实 |
| --- | --- | --- | --- |
| GHSA-rvm3-566m-v7fv | @capacitor/android | Critical | >=8.3.5 <8.4.3，internal HTTP proxy app-origin远程内容 |
| GHSA-3w37-wq28-93x7 | next | Moderate | >=16.3.0 <16.3.8，cache/Draft Mode泄露 |
| GHSA-4jqv-mc3x-m676 | next | Moderate | >=16.0.0 <16.3.8，SSG/ISR cache poisoning |
| GHSA-39w2-rjm5-chcv | next | Low | >=16.0.0 <16.3.8，dev MCP信息披露 |
| GHSA-f87g-xv8r-7p7x | next | Moderate | >=16.0.0 <16.3.8，metadata route disclosure |
| GHSA-mcj8-r9mp-w47p | next | Moderate | >=16.0.0 <16.3.8，cache poisoning/DoS |
| GHSA-cjq9-62q9-8jv4 | next | High | >=16.0.0 <16.3.8，image SSRF |
| GHSA-wq5f-xc86-pv6w | sharp | High | <0.35.5，librsvg漏洞 |
| GHSA-68fv-2mgg-jv7q | source-map-js | High | >=1.0.0 <1.2.2，indexed source-map DoS |

另有既有braces High（深嵌套stack exhaustion，<=3.0.3），总共10 distinct advisory。Root full 15 affected entries，不能声称15个独立漏洞；Next多severity聚合为High，不能漏掉Low/Moderate。Root omit-dev七advisory/两High包条目；tooling两组真正zero。

受影响包完整列表：@capacitor/android、@cloudflare/vite-plugin、@next/eslint-plugin-next、braces、eslint-config-next、fast-glob、micromatch、miniflare、next、sharp、source-map-js、vinext、vite-plugin-commonjs、vite-plugin-dynamic-import、wrangler。npm推荐的部分major降级不是本轮认可的修复方案。

现有debug-governance preflight engineering ok与securityGovernance.ok分开；发布runner需要两者同时true，所以既有失败没有被假绿转换。本轮独立validator实际exit1，记录保留。

## 15. Signing / Release Audit

只读readiness PASS：release→signingConfigs.release→批准legacy证书，debuggable=false；fingerprint `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`。新RSA candidate inactive，rotation deferred，未重新生成密钥。

当前tracked文件清单未包含keystore/jks/p12/dpapi/signing properties；实际legacy keystore、DPAPI与android/local.properties均git check-ignore命中。tracked源码常见private-key/token模式检查无命中，没有输出私钥/密码/凭据内容；不认证所有Git历史或外部磁盘绝无泄露。

原Stable APK重新hash为`18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，manifest原字节SHA`4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`，未覆盖/移动/改写，未用Debug替代。既有1.0.60候选不代表当前1.0.61源码；本轮没有assembleRelease、manifest生成、交付pointer更新。

Ready分项：source engineering通过但A01/A03等未修→NO；security→NO；signing prerequisite→YES；新clean fresh full→NEEDED；新exact artifact device acceptance→NEEDED；offline recovery→PENDING / NOT VERIFIED。旧人工验收只属于旧exact hash，不能继承。

## 16. Test Quality Audit

统计口径：68个Vitest文件/816运行用例，以下类别有交叉，不能把每类相加当总数。

| Category | Actual representative coverage |
| --- | --- |
| Unit/science/statistics | calculations、calculationGolden、standardCurve、statistics、replicates、nitriteByproduct、additionalAnalytes |
| Integration/data | applicationCommands、records、provenanceLifecycle、experimentCompatibility |
| fake-indexeddb | 6个直接import文件：curveVersionedEditing、indexeddb-revisions、phase7aHardening、phase7bSemantics、phase7cPersistence、standardCurveCommands及其实际DB用例（另有通过导入共享DB的测试，不机械等同独立单元） |
| Real browser | 3文件直接launch Chromium：phase7dInteraction、phase7eWorkflow、calculateManagementWorkflow；真实Vite fixture+独立DB |
| Android/navigation | androidBack、androidIme、androidSafeArea、phase7dNative/interaction；含javac/java协议探针，非真机 |
| Backup | backup、phase7aHardening、phase7cPersistence、curveVersionedEditing正常round-trip |
| Security/governance | bracesSecurityPatch、securityExceptions、releaseGovernance、releaseSigning、releaseRotation、sourceIdentityReproducibility、apkDelivery |

源码扫描 `.skip/.only/.todo/skipIf/runIf` 无命中；没有发现禁用suite或用条件跳过抹去失败。browser runtime环境变量仅选择模块来源，缺环境会失败，不是静默skip。安全unit tests含mock模拟审计政策分支，另有本轮真实validator/fresh/npm audits，二者不能互相替代。

当前固定版本断言作为发布契约有效，但每次bump须同步；此前一次版本预期失败已在历史发布报告记录，不在本审计篡改。A09明确将“测试全绿”与未覆盖产品边界区分。

## 17. Architecture / Maintainability Audit

主边界仍UI→LabApi/useElectroLab→application command→repository→Dexie。版本化UI没有直接db.put，事务与新版本分配在command内；repository不拥有UI导航。标准曲线摘要/规则/详情/session已共享，未发现四类型独立拷贝的摘要分叉。模板rows与SettingsRow复用。

维护债务A10：SettingsPageContent继续拥有多流程render/state/validation/model assembly；current commands之外仍有旧model builder/旧record-update helper只测试不生产使用。后者的测试不能证明“修改”UI路径正确，这是A03盲区的一个来源。全局CSS约3816非空行，新增局部class可工作但规格覆盖复杂；没有为凑审计删除CSS或旧helper。

## 18. Documentation Drift

CURRENT_DOCUMENTATION_INDEX与STABLE_PREPARATION_CHECKLIST顶部已经正确保留1.0.61安全阻断；RELEASE_GOVERNANCE指向v2真实policy、legacy continuity和offline pending，未发现错误宣布1.0.61 accepted Stable。

DESIGN、GLOBAL_UI_SPEC、SETTINGS_PAGE_SPEC存在A08同日叠加契约；最新版优先说明可以解释实际UI，但正文仍有互斥MUST和旧章节位置。INSIGHTS_PAGE_SPEC当前展开层级约定与recent UI吻合，统计规则未退化。历史报告无需“修正成当前”；报告里的旧版本、SHA、PASS/FAIL均应继续保留。

本轮不更新index/checklist以免在audit-only中改动其他文档；本新增报告为独立审计结论。

## 19. Recommended Remediation Order

1. **A01先阻断错误单位进入计算**：先补复现回归，再实施经确认的单位契约；保留旧数据，提供人工复核路径，不批量重算。
2. **A02安全定向整改与A03旧记录派生**：分别审查兼容性与保存快照契约；保持旧签名/科学公式/schema/安全门不被顺便扩大。
3. A04隐藏范围、A05日期、A06显式峰位冲突、A07恢复current一致性；每项先加入负例、再验证不误伤legacy/1.95/正常versioned round-trip。
4. A08/A09当前文档与真实路径测试收口；A10/A11维护/性能建议后置，先测量再决定提取或删除。
5. 全部修复经owner确认后，重新clean source commit→全量工程/四audit→独立fresh full→旧签名Release→新manifest/artifact full→exact-SHA真机。保持offline recovery未验证的边界，不推送/公开分发。

此顺序是待选择的整改清单，**不是本轮修复授权**。不要在P0未解决时继续非必要功能开发或发布。

## 20. Continue-Development Verdict

**STOP DEVELOPMENT / FIX P0 FIRST**。本次P0按明确条件复现并分级；建议先完成经owner批准的科学输入边界修复，再继续开发。正常canonical数据计算、统计分组及版本化原子命令通过，不能因此将当前整个源码判为适合发布。

## 21. Stable-Readiness Verdict

**CURRENT SOURCE STABLE-READY? NO**。

理由：A01错误科学结果分支、A02真实安全FAIL CLOSED及A03旧记录派生风险；新的完整fresh工程验证/Release/exact-artifact人工验收未完成；offline recovery仍PENDING。签名readiness通过和816测试全绿不足以覆盖这些条件。审计开始源码clean；结束只有未提交审计报告，不隐藏dirty文档，也不提交以制造clean。

**STOP。等待owner统一选择整改范围；本轮没有自动fix/refactor/commit/version bump/Release/Stable promotion。**
