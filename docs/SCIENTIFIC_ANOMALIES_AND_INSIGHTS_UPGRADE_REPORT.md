# 科研异常与洞察轻量化升级验收报告

工作区基线为 `1324b33`，核查日期为 2026-11-27。此前的测试备注改动继续保留在工作区。本轮只在源码与测试中实现科研异常、统计资格、模板阈值和洞察界面。

## 判定口径

| 科研异常 | 判定依据 | 对洞察的影响 |
| --- | --- | --- |
| 标曲越界 | 使用记录保存的实际标曲参数、浓度单位和积分峰。在稀释与单位换算之前逐个检测点比较，区间端点计入有效范围 | 排除受影响产物的 FE、产率和分电流密度；其他产物及独立成立的 j 保留 |
| 单产物 FE 超限 | 完整精度下，正式产物 FE 或该产物的一次有效检测 FE 严格超过 100% | 对应产物 FE、jₚ 排除；定量有效的产率仍可参与最高产率 |
| 历史或新记录总 FE 超限 | 同一电解记录只相加实际独立通道的记录级 FE。已知有效部分和大于 100% 即可确认 | 整条记录 FE、jₚ 排除，产率和 j 分别判断。详情可同时列出单产物超限与总 FE 超限；异常记录按 ID 计一次 |
| 独立电解平行 FE 偏差 | 全库未入回收站、具备完整同条件及有效主产物 FE 的至少两条记录，以组内最大 FE 减最小 FE 判断 | 超阈值提示重复性不足，合资格记录仍贡献均值、样本 SD 和 n |

取消检测平行 FE 极差和高产率的旧自动科研提示。原有 RSD、负值、无效结果等历史字段和计算追溯可继续读取，负值、非有限值、无效单位、缺少可信历史标曲等通过技术检查处理。历史标曲范围缺证显示为无法判定，保存的量值和单位仍须足以支持对应统计指标。保存过的计算结果、时间、修订及备注未批量改写。记录状态、异常快捷筛选和洞察异常计数使用当前派生判定。

「平行 FE 允许偏差」复用反应模板设置和备份恢复。默认 10 个百分点，允许 0–100 和小数，旧模板缺字段时使用默认值。修改当前阈值只重新评估状态，记录自身的历史计算参数保持原值。原全局检测极差偏好留在历史设置中。

## 洞察口径和界面

单材料核心分析标题右侧依次是 **FE、产率、j、jₚ**，默认 FE。选中项使用反应色和短下划线。四项共享每个电位的最佳平均 FE 完整条件和实际 FE 记录 ID，等均值时以稳定条件键选定。指标缺失会缩小对应的样本集合。图上数值电位轴、点、样本 SD 误差棒和 Tooltip 保留。没有记录可画的指标显示缺失，图表仍保留高度。参比未知或混用时保留原记录入口并停止合图。

- `j = 1000 × abs(Q) / (t × A)`，单位 mA·cm⁻²，使用保存的电荷、时间和面积。
- `jₚ = j × FE / 100`，先按各条记录计算再求平均。金样同一组的 FE 为 70%、50%，j 为 100、200 mA·cm⁻²，jₚ 分别为 70、100，均值为 **85 mA·cm⁻²**。同组只有一条有效产率时，产率 `n=1`，FE `n=2`。
- 单材料概览仍为六项，「平均 FE」变为「最佳平均 FE」，「平均产率」变为「最高产率」。最高产率按当前筛选的所有合资格产率单独取最大值，参比、面积、体积和单位受兼容检查约束。
- 全部材料概览保持六项。材料排行、A/B 与电解液对比继续展示 FE，使用相同 FE 资格。记录和洞察仍保有各自的筛选。

## 本轮文件

| 范围 | 路径 |
| --- | --- |
| 判定与计算诊断 | `src/features/experiments/scientificValidity.ts`、`filters.ts`；`src/calculations/anomalies.ts`、`nitriteByproduct.ts`、`replicates.ts` |
| 分组和洞察 | `src/features/insights/bestCondition.ts`、`material.ts`、`materialComparison.ts`；`src/viewmodels/insightsViewModel.ts` |
| 应用与模板 | `src/features/templates/settings.ts`、`src/hooks/useElectroLab.ts`、`src/types/domain.ts`、`src/validation/nestedValidation.ts` |
| 页面及样式 | `app/globals.css`；`src/ui/pages/CalculatePage.tsx`、`InsightsPage.tsx`、`RecordDetailPage.tsx`；`src/ui/settings/SettingsPageContent.tsx`、`reaction-templates/ReactionTemplateDetailPage.tsx`；`src/ui/shared/FePotentialChart.tsx`、`InsightPotentialDetails.tsx` |
| 记录和计算展示 | `src/viewmodels/calculateViewModel.ts`、`recordDetailViewModel.ts`、`recordsViewModel.ts` |
| 科研、备份与分组测试 | `src/tests/scientificValidity.test.ts`、`backup.test.ts`、`indexeddb-revisions.test.ts`、`dataTraceability.test.ts`、`insights.test.ts`、`insightsViewModel.test.ts`、`phase7bSemantics.test.tsx`、`recordsViewModel.test.ts`、`replicates.test.ts`、`stabilityAudit.test.ts` |
| 页面与浏览器测试 | `src/tests/calculateViewModel.test.ts`、`insightCoreSummary.test.tsx`、`insightsMaterialComparison.test.ts`、`phase7eConsistency.test.tsx`、`phase7eProduct.test.tsx`、`phase7eWorkflow.test.ts`、`reactionTemplateManagement.test.ts`、`settingsPageState.test.ts`、`fixtures/phase7eData.ts`、`fixtures/product.tsx` |

## 验收记录

Chromium 金样使用生产页面保存一条越界实验，通过记录页「异常」筛选核对原记录，再切换四个指标，验证所选最佳条件、贡献 ID、样本数、图表高度、单位位置、误差棒和返回后的状态。标题和指标在 320、375、430 px、浅色和深色主题及浏览器模拟 125% 字体下保持同行。在超出已测范围、空间确实不足时，指标栏整体换到下一行，四个指标仍为一行。

- [FE 选中](../outputs/test-evidence/material-comparison/run-NoSBLv/scientific-core-fe.png)
- [产率选中](../outputs/test-evidence/material-comparison/run-NoSBLv/scientific-core-yield.png)
- [j 选中](../outputs/test-evidence/material-comparison/run-NoSBLv/scientific-core-j.png)
- [jₚ 选中](../outputs/test-evidence/material-comparison/run-NoSBLv/scientific-core-jp.png)
- [截图校验清单](../outputs/test-evidence/material-comparison/run-NoSBLv/MANIFEST.json)

| 验证命令 | 结果 |
| --- | --- |
| `node scripts/npm-run.mjs -- test` | 最终结果 104 个文件、1,320 项通过，0 失败，0 跳过。[日志清单](../outputs/npm-logs/run-boDeYl-QrF1pl/MANIFEST.json) |
| `node scripts/npm-run.mjs -- run typecheck` | 通过。[日志清单](../outputs/npm-logs/run-gaM09k-J9rMDY/MANIFEST.json) |
| `node scripts/npm-run.mjs -- run lint` | 通过，0 错误。历史清理证据脚本有 1 个未使用变量警告。[日志清单](../outputs/npm-logs/run-BcizSB-2fhfma/MANIFEST.json) |
| `node scripts/npm-run.mjs -- run build` | Web 构建通过。构建器提示大于 500 kB 的包和路由静态分类限制。[日志清单](../outputs/npm-logs/run-oxiYqa-o9qZYP/MANIFEST.json) |
| `node scripts/npm-run.mjs -- run build:mobile` | 移动端 Web 资源构建通过。构建器提示大于 500 kB 的包。[日志清单](../outputs/npm-logs/run-ZsOar3-e3Fz4r/MANIFEST.json) |
| `git diff --check` | 通过。Git 提示 CSS 工作区行尾在后续写入 Git 时会规范为 LF。 |

首轮全量保留了失败日志，其中包含旧模拟数据在新规则下越界、旧页面断言需要更新，以及两次 Windows 临时发布夹具 `EPERM`。最终的连续两次全量执行均通过发布生命周期测试，发布工具和门禁沿用原实现。[首轮日志](../outputs/npm-logs/run-YYJ417-xrWEay/MANIFEST.json) · [前一轮通过日志](../outputs/npm-logs/run-6CYzzn-jrkHBO/MANIFEST.json)

## 验收边界

ADB 查询到 0 台已连接设备。本轮的交互和视觉证据来自 Chromium，Android 系统字体、实际触控和真机行为仍待设备验收。若脉冲与恒电位实验的结构化条件完全相同，两者仍可能进入同一条件组，影响平行偏差、最佳 FE 和曲线。测试备注不参与分组，软件也无法通过备注验证脉冲实验的电位、Q 和 t 口径。j 和 jₚ 表示整次电解的时间平均幅值。

改动保留在当前工作区，Git 暂存区为空。现有 Stable APK、签名和版本继续沿用。
