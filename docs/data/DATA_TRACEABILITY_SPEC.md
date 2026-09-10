# 数据完整性与计算追溯规格

> Status: **FROZEN**
> Snapshot schema: `CalculationSnapshot v1`
> Database baseline: Dexie v5

## 1. Record snapshot contract

新建 `ExperimentRecord` 必须在同一个保存事务前完成 `inputSnapshot`、`parameterSnapshot`、`resultSnapshot`、`calculationSnapshot` 和可选 `sourceSnapshot` 的构建。记录与初始 Revision 在同一个 Dexie 事务中写入，不允许 UI 二次补写快照。

历史记录的 FE、产率及其它结果是已保存事实。打开、筛选、排序、展示或聚合记录不得使用当前模板、当前标曲或当前默认参数静默重算。

## 2. Calculation snapshot schema

`CalculationSnapshot` 当前 `schemaVersion = 1`，由唯一的 `buildCalculationSnapshot` 构建，并复用现有契约：

- `inputs`：实际保存的 `ExperimentInput`；
- `parameters`：完整 `ParameterSnapshot`，包含模板、标曲、电子数、稀释倍数、体积、面积、Faraday 常数与公式版本；
- `outputs`：主产物结果/汇总、NO₂⁻ 结果和附加分析物结果；
- `reaction`：保存时反应模板身份；
- `formula`：`electrocatalysis-core` 及其版本；
- `sourceSnapshot`：可选的历史来源实验身份。

Snapshot schemaVersion 独立于 App version 和 Dexie version。

## 3. Source snapshot contract

派生实验继续以 `derivedFromRecordId/sourceExperimentId` 作为实时跳转引用，同时保存最小 `SourceSnapshot`：来源 Record ID、当时的材料与反应标题、引用文本、来源创建时间和捕获时间。不会复制来源全文或完整来源 Record。

## 4. Legacy behavior

旧记录缺少 `calculationSnapshot` 时继续正常进入 Records、Record Detail 和 Insights。详情显示“旧版记录：创建时未保存完整计算快照”，并明确不使用当前设置反向填充或伪造历史快照。原有已保存结果和旧格式参数仍保持可读。

## 5. Source rename behavior

来源 Record 的材料名称或其它展示字段变化后：实时跳转展示当前来源内容，派生 Record 的 `sourceSnapshot.title` 保持创建时值。

## 6. Source delete behavior

来源 Record 被软删除或不存在时，`resolveSourceRecord` 返回 `missing`，不再提供实时跳转；派生 Record、结果与来源快照不删除。详情显示“当前来源实验不可用 · 历史快照已保留”。

## 7. Record edit behavior

当前产品中的“基于此记录修改”会创建新的派生 Record，不改写原 Record。领域层 `buildUpdatedRecord` 若用于计算相关编辑，必须重新计算 outputs、替换 parameter/calculation snapshot、更新 `updatedAt`，并保持 `createdAt` 和来源历史快照。

## 8. Insights data integrity

Summary、同电位聚合、材料排名、核心结论和 Raw Records 仅使用 Record 已保存的 `resultSummary/resultSnapshot`。Phase 4A 不改变 FE、产率、数值精度、同电位聚合或排名算法。

## 9. Migration rules

Dexie v5 为非破坏性版本迁移，不增加索引或改写旧 Record；旧 Record ID、来源 ID、时间、FE、产率和来源关系原样保留。缺少 snapshot 是合法旧状态，不因缺失拒绝读取。

## 10. Regression contracts

- 新 Record 必须含 `CalculationSnapshot v1`；
- 电子数、FE、产率与实际保存值一致；
- 当前模板变更不改变旧 Record，新 Record 使用新参数；
- 来源重命名不改变历史标题，来源删除不破坏派生 Record；
- Legacy Record 不生成伪造快照；
- `Insights → Raw Record → Source → Back → Record → Back → Insights` 恢复 Phase 3G 上下文；
- 缺失字段统一显示 `—` 或明确的 Legacy 提示，不显示 `undefined/null/NaN`。
