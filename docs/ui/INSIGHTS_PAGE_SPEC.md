# Insights 页面冻结规格

> Status: **FROZEN**
> Last Updated: **2026-08-23**

## 信息层级

- 页面顶层 MUST 固定为：筛选 → 比较范围 → 数据概览 → 核心分析 → 条件满足时的电解液对比 → 原始实验。
- MUST NOT 恢复月度明细、实验数量图表、平行实验建议或重复范围/统计模块。
- 无有效数据时 MUST 显示明确空态，不渲染空 Summary、空 Chart 或空 Raw Records。

## 模式与筛选

- `selectedMaterial !== ALL` 时 MUST 使用 `single-material`；`selectedMaterial === ALL` 时 MUST 使用 `all-materials`。
- 两种模式 MUST 由共享 `MaterialFilter` 驱动，并由 `buildInsightsViewModel` 单一入口派生。
- Reaction、Material、Date Range 与模式必须在 Insights → Record Detail → Back 后保留；日期筛选保留预设、自定义与全部时间。
- 筛选固定为 `Reaction | Material`、`Date Range | Electrolyte` 两排；Electrolyte 仅在具体 Oxime 反应下显示，按 `normalizeElectrolyteKey()` 分组与匹配，UI 使用当前母版优先的 canonical label。NH₃ 与“全部反应”隐藏该项。

## 比较范围

- `comparisonContext` MUST 由 ViewModel 提供 reaction、material、date range、valid record count 与 compact label。
- Oxime 还 MUST 显示当前范围内非空电解液条件数量；NH₃ 不显示该条件数量。
- 页面 MUST 使用轻量两行摘要，不得使用大 Card、重复筛选控件或四个独立范围卡。
- 比较范围只表达筛选语境；不得与数据概览重复统计职责。

## 数据概览

- MUST 使用单一“数据概览”Card 展示现有六项真实统计，移动端固定为 2 列 × 3 行。
- Statistic Cell MUST 仅通过紧凑 spacing 和 divider 建立层级，不得拥有独立背景、圆角或阴影。
- `single-material` 与 `all-materials` MUST 复用同一 `summaryMetrics` 与统计定义。

## 核心分析

- Single Material MUST 展示 ViewModel 派生的最佳电位结论、主产物 FE / potential 图与样本 SD Error Bar，并保留实验日历。
- All Materials MUST 展示 ViewModel 派生的最佳材料结论与材料最佳主产物 FE 排名；MUST NOT 渲染 Calendar 或单材料曲线。
- Headline MUST 来自 `insightHeadline`，页面不得重新计算最佳电位、最佳材料、mean、SD 或 n。
- Best FE MUST 按 `material → potential → mean primary-product FE → max mean FE` 派生；禁止使用最高单条记录。
- `n = 1` 时 SD 为 `null`，不得显示 `±0`。

## 原始实验与导航

- 原始实验 MUST 位于核心分析之后并默认收起；同一时间最多展开一个最佳电位组或材料。
- 单材料只展示最佳电位对应记录；全材料只展示所选材料最佳电位对应记录。
- Raw Record 行只展示日期、电位、主产物 FE；整行 MUST 为至少 48px 的点击区域并打开真实 `RecordDetailPage`。
- Insights、Records MUST 共用 `useRecordDetailNavigation` 与 `RecordDetailPage`，不得新建第二套详情或 Router。
- 返回栈 MUST 支持 Insights → B → Source A → Back B → Back Insights，同时保持 Records → Detail → Records。
- 返回 Insights 后 MUST 恢复 Reaction、Material、Date、Mode 与展开状态；在可安全实现时 SHOULD 恢复打开前滚动位置。

## 电解液对比

- MUST 位于核心分析之后、原始实验之前，只在具体 Oxime 反应、单一材料、全部电解液且至少一个电位拥有两个有效电解液 FE 分组时显示。
- MUST 严格按同 Reaction、同 Material、同 Potential、normalized Electrolyte 分组；不得跨电位排名。
- 每个电解液组 MUST 复用既有同电位主产物 FE mean / sample SD / n 聚合，读取保存结果且不得重算历史 FE。
- 多个可比较电位时 MUST 提供轻量 chip selector；默认选择有效电解液组数最多的电位，并列时使用稳定升序中的第一项。
- 行 MUST 按 mean FE 降序排列，同值按 canonical electrolyte label 稳定排序；每行只显示电解液与 FE，`n > 1` 时附带 SD 与 n。
- MUST 使用单一普通 Card 和内部 divider，不得使用图表、嵌套 Card、点击详情或不同电解液配色。

## 数据边界

- Insights 只读取保存结果，不重新执行或修改 FE、Yield、同电位 mean/SD 与排名定义。
- MUST NOT 写回 headline、best potential、best material、ranking 或 navigation context。
- 电解液筛选只读取 `experimentalConditions.electrolyte`，不得解析或写回 Record/Snapshot/Revision。
