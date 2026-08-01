# 数据库说明

正式实验数据使用 IndexedDB，并通过 Dexie 管理。主题偏好是非关键 UI 偏好，使用 `localStorage`。

数据库名：

```text
electrocatalysis_lab_db
```

## 表结构

### reactionTemplates

保存四种固定反应模板及可编辑参数。

主要字段：

- `id`
- `name`
- `shortName`
- `substrate`
- `product`
- `signalType`
- `electronNumber`
- `standardCurveId`
- `electrolyteVolumeMl`
- `electrodeAreaCm2`
- `dilutionFactor`
- `molecularWeight`
- `voltageReference`
- `yieldUnit`
- `concentrationUnit`
- `decimalPlaces`
- `isElectronNumberLocked`
- `version`
- `createdAt`
- `updatedAt`

### standardCurves

保存氨、亚硝酸根和肟三类标准曲线。数据库 v3 对旧标曲做兼容规范化：缺少 `type` 时按 `analyte`、`signalType` 和旧 id 推断；缺少 `points` 时使用空数组并标记为“仅参数标曲”；缺少 R²、残差方差等统计字段时显示为未记录。

主要字段：

- `id`
- `type`
- `name`
- `analyte`
- `signalType`
- `signalUnit`
- `slope`
- `intercept`
- `rSquared`
- `residualSumOfSquares`
- `residualVariance`
- `regressionStandardError`
- `maxAbsoluteResidual`
- `maxRelativeResidualPercent`
- `residuals`
- `concentrationUnit`
- `points`
- `includesBlank`
- `pointCount`
- `qualityStatus`
- `qualityFlags`
- `validMin`
- `validMax`
- `parentCurveId`
- `isDefault`
- `version`
- `isActive`
- `createdAt`
- `updatedAt`
- `note`

标曲方程统一约定：

```text
signal = slope × concentration + intercept
concentration = (signal - intercept) / slope
```

其中氨和亚硝酸根默认浓度单位为 `mg-N/L`、信号单位为吸光度 `Abs`；肟默认浓度单位为 `mmol/L`、信号单位为 NMR 相对积分面积。

### experimentRecords

保存正式实验记录、原始输入、计算结果和参数快照。

关键设计：

- 每条记录保存 `inputSnapshot`
- 每条记录保存 `parameterSnapshot`
- `parameterSnapshot.standardCurveSnapshot` 保存实际使用标曲的扁平快照，包括标曲 id、名称、类型、版本、斜率、截距、R²、残差方差、有效范围、单位和方程约定
- `parameterSnapshot.nitriteByproductSnapshot` 在启用 NO₂⁻副产物时保存 n=2、稀释倍数、NO₂⁻标曲参数、法拉第常数和公式版本
- 数据库 v4 为 `parameterSnapshot` 补充反应模板、标曲、电子数、稀释倍数、电解液体积、电极面积、分子量、电位参比、法拉第常数、公式版本、App 版本和计算时间等扁平快照字段
- 每条记录保存 `resultSnapshot`
- 检测信号使用 `signalValues: number[]` 保存，可兼容 1-6 个检测平行样
- `signalStatistics` 保存信号平均值、样本标准差 SD、RSD 和有效数量
- `replicateResults` 保存每个原始信号分别代入公式后的独立计算结果
- `resultSummary` 保存浓度、FE、产率、总产物量和理论电荷的平均值及样本标准差
- 独立电解实验平行使用 `parallelGroupId`、`parallelGroupLabel` 和 `parallelIndex` 标记；它与同一样品的检测平行 `signalValues` 相互独立
- `nitriteByproduct` 是可选嵌套结构，仅用于 NO₃⁻ → NH₃ 中按需计算 NO₂⁻副产物；旧记录缺少该字段时等价于未启用
- 删除采用软删除，写入 `deletedAt`
- 编辑后增加 `revisionCount`

参数快照保证旧记录不会因后续模板修改而自动变化。

旧版记录若只有 `signalValue: number`，数据库 v2 迁移会生成：

```text
signalValues = [signalValue]
```

旧记录仍可正常打开、编辑、导出和重新计算。

### experimentDrafts

保存当前快速计算草稿。用户离开再回来时恢复：

- 当前反应类型
- 本次临时选择的标准曲线 `standardCurveId`
- NO₃⁻ → NH₃ 中可选的 `nitriteByproduct` 草稿，包括启用状态、NO₂⁻吸光度数组、临时标曲和临时稀释倍数
- 催化剂名称
- 测试电压
- 测试时间
- 总电荷量
- 检测信号
- 检测平行样数组 `signalValues`

旧版草稿若只有 `signalValue`，恢复 JSON 备份时会规范化为 `signalValues`。

### experimentRevisions

保存编辑历史。

主要字段：

- `id`
- `experimentId`
- `previousData`
- `newData`
- `changedAt`

## 导出与备份

CSV 和 Excel 导出仅导出未删除正式记录。

CSV/Excel 会展开检测平行样字段：

- `replicateCount`
- `parallelGroupId`
- `parallelGroupLabel`
- `parallelIndex`
- `signalValue1`
- `signalValue2`
- `signalValue3`
- 更多信号值按实际最大平行数量继续展开
- `signalMean`
- `signalSD`
- `signalRSD`
- `feMean`
- `feSD`
- `yieldMean`
- `yieldSD`
- `nitriteEnabled`
- `nitriteReplicateCount`
- `nitriteSignalValue1...`
- `nitriteSignalMean`
- `nitriteSignalSD`
- `nitriteSignalRSD`
- `nitriteDilutionFactor`
- `nitriteCurveId`
- `nitriteCurveName`
- `nitriteCurveVersion`
- `nitriteCurveSlope`
- `nitriteCurveIntercept`
- `nitriteCurveR2`
- `nitriteConcentrationUnit`
- `nitriteConcentrationMean`
- `nitriteAmountMicromol`
- `nitriteTheoreticalChargeC`
- `nitriteFaradaicEfficiencyMean`
- `nitriteFaradaicEfficiencySD`
- `detectedProductsTotalFE`

JSON 完整备份包含：

- 顶层 `format`、`schemaVersion`、`appVersion`、`versionCode`、`buildId`
- `databaseName`、`databaseVersion`、`createdAt`、`includeDrafts`
- `data.experiments`、`data.standardCurves`、`data.experimentRevisions`
- `data.reactionTemplates`、`data.settings`
- `data.drafts`（仅 `includeDrafts = true` 时导出）

JSON 恢复先只读校验格式、版本、ID、有限数值和引用关系，再显示导入预览。合并导入按 ID 处理：不存在的数据新增，完全一致的数据跳过，ID 相同但内容不同的数据保留现有数据并报告冲突，不静默覆盖。替换导入在 Dexie 事务中执行，失败会回滚。旧版 `dataVersion/records/templates/curves` 格式仍可读取。
