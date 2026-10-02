# 洞察核心分析双模式交付报告

## 全部材料模式

旧结构：最佳材料摘要（材料、FE、电位、n）+ 第一名重复展示的排名卡。

新结构：核心分析 → “X 种材料 · 最佳条件性能排序” → 现有排名卡。删除独立最佳材料摘要；排名及展开内容（电位、电解液/反应物）保持原实现。

## 单材料模式

最佳电位标签与两位小数电位值独占第一行，电位值加粗强调；FE Mean ± SD / n 使用次级灰字独占第二行。n=1 不显示 SD。

下方展示“X 个电位 · Y 组平行实验”，零组使用“暂无平行实验”。删除材料名+产物名+FE vs 电位的重复长标题，不再额外添加图表标题。图表系列、坐标轴、Error Bar 和数据来源保持原实现。

## 统计来源及边界

- 材料数：当前筛选的 insight.records，复用现有 trim 材料名身份及数据概览计数。
- 电位数：同一筛选记录中的唯一有限数值 potentialV。
- 平行实验组：复用现有 getCompleteConditionKey 和 conditionCounts，完整条件 n>=2 计一组，与数据概览共享同一结果；没有新增分组算法。
- 最佳电位、Mean、SD、n：读取现有 bestPotential/chartSeries，只格式化显示，不重新统计。保留原 insightHeadline 数据接口。
- 本次未改变 FE、Mean/SD、最佳条件算法、排名、筛选、记录、数据库/备份 schema、provenance 或版本号。

## 本次修改文件

所有路径均相对于 D:/GPT/projects/electrocatalysis-lab。

| 文件 | 修改目的和核心变化 |
| --- | --- |
| src/viewmodels/insightsViewModel.ts | 新增 coreAnalysis 展示数据，复用现有材料数、完整条件平行组数，派生唯一电位数和格式化文案 |
| src/ui/shared/InsightCoreSummary.tsx | 无统计逻辑的双模式展示组件 |
| src/ui/pages/InsightsPage.tsx | 接入展示组件，删除重复最佳材料摘要及单材料长图表标题 |
| app/globals.css | 最佳电位、次级 FE、覆盖说明的字体及紧凑间距 |
| src/tests/insightsViewModel.test.ts | 新增四项统计/边界回归 |
| src/tests/insightCoreSummary.test.tsx | 新增两项静态渲染 UI 回归 |
| docs/ui/INSIGHTS_PAGE_SPEC.md | 同步冻结规格中的双模式信息层级 |
| docs/INSIGHTS_CORE_DUAL_MODE_REPORT_2026-09-30.md | 本交付报告 |

## 新增测试

1. 四种材料（包含重复及 trim 名称）正确显示材料覆盖数，排名数量仍正确。
2. 三个电位、一个完整条件 n=2，覆盖说明及最佳电位正确；继续读取原 Mean/SD/n。
3. 最佳电位 n=1 不输出 ± SD，显示暂无平行实验。
4. 同电位不同电解液不构成完整条件平行组，原图表按电位聚合仍保留。
5. 全材料渲染仅覆盖说明，不重复显示最佳材料、FE、电位摘要。
6. 单材料分行渲染最佳电位、次级 FE 和覆盖说明，无重复长标题。

## 验证结果

| 命令 | 结果 |
| --- | --- |
| npm test | PASS：42 文件、346 测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS |
| git diff --check | PASS |

构建存在非阻塞的 chunk 大于 500 kB 提示；Web 构建还提示部分路由不能静态分类。Git 有现有 LF/CRLF 换行提示，无 diff 格式错误。

本轮完成自动化测试及构建验证，未进行浏览器或 Android 真机验收，未构建新的 APK。已有工作区其他修改保留。

## Git

未 commit，未 push。

## 文档重发复核

2026-09-30 再次收到同一文档，已完整重读并核对当前源码。全部材料的覆盖说明/去重复摘要、单材料的最佳电位/次级FE/覆盖统计、完整条件平行组及n=1无SD规则均已实现，本次无需重复修改源码。

重新执行六项质量门均PASS：npm test（43文件、348测试）、npm run lint、npm run typecheck、npm run build、npm run build:mobile、git diff --check。当前测试总数包含之后完成的母版UI测试，原核心分析六项新增测试仍通过。仍未commit、未push、未生成新APK。
