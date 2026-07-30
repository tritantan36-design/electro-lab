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

保存标曲参数与有效范围。

主要字段：

- `id`
- `name`
- `analyte`
- `signalType`
- `slope`
- `intercept`
- `concentrationUnit`
- `validMin`
- `validMax`
- `version`
- `isActive`
- `createdAt`
- `updatedAt`

### experimentRecords

保存正式实验记录、原始输入、计算结果和参数快照。

关键设计：

- 每条记录保存 `inputSnapshot`
- 每条记录保存 `parameterSnapshot`
- 每条记录保存 `resultSnapshot`
- 删除采用软删除，写入 `deletedAt`
- 编辑后增加 `revisionCount`

参数快照保证旧记录不会因后续模板修改而自动变化。

### experimentDrafts

保存当前快速计算草稿。用户离开再回来时恢复：

- 当前反应类型
- 催化剂名称
- 测试电压
- 测试时间
- 总电荷量
- 检测信号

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

JSON 完整备份包含：

- `records`
- `drafts`
- `revisions`
- `templates`
- `curves`
- `dataVersion`
- `exportedAt`

JSON 恢复采用合并导入：相同 UUID 会被覆盖，不同 UUID 会新增。
