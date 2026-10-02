# Phase 7E — Product Information Architecture Report

日期：2026-10-01。项目：`D:/GPT/projects/electrocatalysis-lab`。

## 1. Scope

按 `electrocatalysis_lab_phase_7e_product_information_architecture_prompt.md` 实施洞察、计算、可靠性、记录详情及导航的信息架构收口，并同步设计规格与回归契约。以执行前已有工作区为基线，不撤销此前阶段或用户的修改。

未进行版本升级、依赖升级、数据库迁移、备份格式升级、生产数据修改或发布。应用版本保持 1.0.58，Android versionCode 保持 59。

## 2. Insights 重构

- 删除实验日历界面、对应状态与死样式；保留筛选和导出所需本地日期工具。
- 删除独立原始实验大卡片。单材料核心分析按电位展开最佳完整条件组，显示条件、Mean FE、SD、n 与真实支持记录；可继续展开同电位全部实验。
- 最佳条件依据完整条件组 Mean FE，而非最高单次 FE。继续使用既有完整条件身份和统计函数，不将不同控制条件混池。
- 电解液比较增加最佳组条件与支持实验展开，以及该电解液同电位全部实验入口；保留原有电位选择及电解液归一化规则。
- 全材料核心分析直接呈现排名，移除重复标题与覆盖摘要；排名展开显示最佳条件及实际支持实验。
- 实验行通过原始记录 ID 进入详情，不从标签推测 ID，也不生成虚构实验。

主要文件：`src/ui/pages/InsightsPage.tsx`、`src/viewmodels/insightsViewModel.ts`、`src/features/insights/electrolyteComparison.ts`、`src/ui/shared/InsightCoreSummary.tsx`。

## 3. Calculate 重构

- 肟检测操作合并为同行的“＋平行检测”和“＋NH₃ 检测”，减少重复操作区。
- NO₂⁻→Oxime 与 NO₃⁻→Oxime 均支持附加 NH₃ 检测；沿用对应氨模板与现有计算器，分别使用 6/8 电子参数。
- 高级参数浮层同时呈现 1.35 / 1.95 积分区域的实际标曲公式及 R²，并标识所选区域。选择器按区域筛选，明确保存用户选择的历史标曲 ID；无曲线不静默回退。
- 新增可折叠 SVG / HTML 公式流程与符号单位说明，展示信号、浓度、产物量、理论电荷、FE、质量及产率之间的关系。氨浓度含稀释倍率、使用 mg-N/L；肟使用 mmol/L，不套用氨的稀释公式。此模块没有第二套计算引擎。
- 平行检测输入浮层保留信号 Mean/SD/RSD 统计，但不再以信号 RSD 决定新可靠性状态。

## 4. Reliability 新规则

新可靠性指标为同一检测的最终 FE 数值 `max(FE) - min(FE)`，单位为百分点，不是相对 RSD。

- n=1 且无其他异常：未评估。
- n≥2：极差小于或等于阈值通过，超过阈值需检查；浮点边界仅使用机器精度级容差。
- 非法结果、计算错误、FE>100% 等科学异常优先，不会被较小极差覆盖。
- 设置入口使用独立安全偏好键 `electro-fe-range-threshold-points`，拒绝非有限或负值，并处理存储失败。
- 默认 2.00 个百分点取自本阶段文档的示例作为产品初始值；不是经验证的科学标准，界面明确说明来源，可由实验人员调整。旧 RSD 参数不会被解释为百分点或覆盖为新阈值。
- 沿用既有 `PARALLEL_VARIATION` 异常类型表达新计算的 FE 极差异常，没有增加数据库或备份枚举。
- 历史存储结果、状态和旧字段不批量重算。详情的极差判断明确标注“当前规则 / 当前设置”，不是伪装成创建时采用的阈值。缺少真实平行结果时不合成多个 FE 进行评估。

限制：新偏好目前仅本地保存，不进入既有备份格式；恢复备份不会恢复此项设置。旧数据本身仍按既有备份兼容契约处理。

## 5. Records 页面节奏

只调整外部模块：页面栈间距 14→12 px、工具区 10→9 px、筛选区 8→7 px、外部标题间距 14→12 px，并去除记录数量的额外段落边距。

RecordCard 内部 padding、行距、结果网格及字号未压缩。新增冻结 CSS 对照测试，对记录卡内部样式块进行精确比较。

## 6. Record Detail 新结构

详情按以下顺序展示：结果摘要 → 实验条件 → 检测与结果 → 紧凑实验平行 → 折叠计算与追溯 → 折叠修订历史 → 统一操作区。

- 条件集中展示电位、参比、实际测试模式、时间、记录电荷、电解液、历史体积及面积；不凭空添加目标电荷字段。
- 检测原始值与保存的聚合结果在同一模块，当前规则可靠性提示与历史状态分开。
- 无分组实验平行默认紧凑；展开后展示真实组成员、来源和原有管理操作。
- 一级追溯呈现反应、积分区域、历史标曲、电子数及公式版本。工程 provenance 与完整参数快照下沉至高级追溯。
- 标曲和条件来自记录历史快照，不使用当前设置改写历史。单次或零 SD 的展示不重复显示无意义的 ±0。
- 修改、导出、删除操作统一保留；已删除记录仍走既有恢复流程。

## 7. Navigation / source return

删除所有深层页面计算器 FAB、对应状态及死样式；四个主导航入口不变。沿用现有来源返回和滚动保存机制，洞察详情返回保留材料、反应、时间筛选、电位选择及展开状态；未重写 Android Back 控制器。

真实浏览器工作流测试覆盖核心分析实验 → 真实详情 → 返回后筛选与展开状态保持。原有 Phase 7D 的焦点、返回、键盘、安全区与拖动相关回归继续运行。

## 8. Data / science boundary

- DB schema 未变；backup schema 未变。
- 历史结果未重算；没有修改生产数据库或导入真实实验数据。
- FE / yield / curve math 未变：浓度换算、电子数来源、理论电荷、产率、Mean 和样本 SD 算法保持原有实现。改变的是可靠性分类规则及信息展示。
- 完整条件分组定义未变。电解液比较使用同一个既有完整条件聚合器取得展示条件及支持 ID；正常活动记录的统计口径保持一致。
- exact curve contract 保留，选中历史曲线 ID 与保存快照一致，不自动替换成当前曲线。
- Phase 7A–7C 未回归：相关事务、科学语义、恢复与持久化测试在最终全量运行通过；这不是对所有潜在故障的无条件保证。
- record card internal spacing 未改，由冻结样式契约验证。
- 本轮未改应用版本、Android 原生安全区/缓存迁移实现、依赖和锁文件。Git 中这些文件已有修改属于执行前工作区，不应归因于本轮。

## 9. Tests

新增两个测试文件，共 21 项测试：

- `src/tests/phase7eProduct.test.tsx`：18 项，包括完整条件 Mean FE 胜出而非单次最大值、最佳/全部记录 ID、电解液与全材料支持记录、两种肟附加 NH₃ 参数、双峰历史标曲、公式单位、历史详情不重算、冻结卡片内部样式、详情层级，以及 FE 极差边界/顺序/异常优先/安全偏好/旧 RSD 隔离。
- `src/tests/phase7eWorkflow.test.ts`：3 项真实 Chromium 工作流，使用真实 App、useElectroLab 与独立测试 Dexie 数据库；覆盖洞察来源返回、各模式支持记录展开，以及 NO₂⁻ 肟添加 NH₃、历史 1.95 标曲选择后保存实际实验。数据库断言确认历史曲线 ID 被保留、NH₃ 快照电子数为 6，并检查窄屏浅色/深色不横向溢出。

既有 UI 契约更新为本阶段明确授权的新结构，未删除事务、数学、备份或恢复测试。Phase 7D/7E 浏览器服务器缓存分离，冷启动等待时间适度增加，业务断言未放宽。

初次整合验证发现旧日历/FAB/详情标题断言、测试数据库未显式打开，以及并发构建触发浏览器 HMR 的问题；修复测试适配与隔离后，先结束构建再执行最终全量测试。

## 10. Quality Gates

执行前基线：49 个测试文件、497 项测试通过；lint、typecheck、web build、mobile build、diff-check 均通过。

最终验证：

| Gate | Result |
| --- | --- |
| `npm test` | PASS：51 个文件、518 项测试 |
| `npm run lint` | PASS，无 lint 警告 |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `npm run android:debug` | PASS：Gradle BUILD SUCCESSFUL |
| `git -c core.safecrlf=false diff --check` | PASS |

既有构建非阻断提示包括 chunk 大小、vinext 路由提示及 Gradle flatDir/弃用提示，本轮未据此升级依赖。

Debug APK：`D:/GPT/projects/electrocatalysis-lab/android/app/build/outputs/apk/debug/app-debug.apk`。

SHA-256：`001BE27A870052FB6BACD39D22A1E5761CE171298E36EF98363B9C5FB2F8F5AC`。

APK 构建后只调整测试与文档，没有后续生产源码变更。独立 mobile 构建与 APK 的构建标识可能不同，不声称二者产物逐字节相同。本轮没有额外归档 APK 副本，也没有安装 APK。

## 11. Real-device status

Real-device visual acceptance: NOT VERIFIED

Android debug 构建成功不代表真机 UI 验收通过。尚需检查实际设备上的长公式/双峰标曲、键盘遮挡、安全区、详情返回位置、窄屏实验展开和可靠性说明。浏览器流程及窄屏测试不能替代这些检查。

版本仍为 1.0.58 / 59；既有按 versionCode 执行的缓存迁移不会因为同版重建而重新触发。本 APK 不作为新版本覆盖升级治理已完成的证明。

## 12. Git status

工作区执行前已包含大量此前阶段的修改与未跟踪文件；最终仍为 dirty。保留所有既有内容，包括此前的 Android、备份、数据库、版本与依赖文件变动，没有重置、清理或暂存。

本轮主要新增可靠性模块、Phase 7E 单元/工作流测试及隔离浏览器夹具、冻结卡片样式夹具和本报告；修改洞察/计算/详情/设置页面、对应 viewmodels、检测适用性及可靠性标记、外部样式和 UI 规格。改动范围以执行前文件基线比较，不将整个 `git diff HEAD` 当成本阶段差异。

未 commit；未 push；未 tag；未 release。未创建 PR，未更改 GitHub 状态。
