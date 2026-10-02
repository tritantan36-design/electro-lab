# 数据流与核心业务链

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

## 1. 快速计算

```mermaid
flowchart TD
  Input[输入控件\nCalculatePage]
  State[useElectroLab\nExperimentInput]
  Validate[validateCompleteInput]
  Curve[StandardCurve\nconvertSignalToConcentration]
  Chemistry[ammonia.ts / oxime.ts]
  Parallel[replicates.ts\nmean SD RSD]
  Result[ResultCard\n结果和异常]
  Snapshot[snapshots.ts\n参数与标曲快照]
  Input --> State --> Validate --> Curve --> Chemistry --> Parallel --> Result
  Chemistry --> Snapshot
  Parallel --> Snapshot
```

用户先选择四种 `ReactionTemplate` 之一，然后输入催化剂、电位、时间、电荷和检测信号。`updateInput` 更新Hook状态；当输入足够完整时，`calculateExperiment` 或 `calculateExperimentReplicates` 逐个信号计算。

检测平行不是多次电解：它是同一条实验记录中的 `signalValues`。每个有效信号独立进入当前标曲和公式，随后才计算均值、样本SD和RSD。空值不计入；n=1时SD/RSD为不可用，不显示NaN或虚假的±0。

## 2. 计算链

### 制氨

`src/calculations/ammonia.ts` 的 `calculateAmmoniaResult` 依次执行：标曲反算浓度、稀释修正、氮浓度换算、氮物质的量、理论电荷、FE、氮质量和产率。四舍五入主要由展示层处理，领域结果保留数值。

### 制肟

`src/calculations/oxime.ts` 的 `calculateOximeResult` 使用 NMR 相对积分面积反算 mmol/L，再用电解液体积、电子数和分子量计算理论电荷、FE、质量和产率。

### NO2- 副产物

`src/calculations/nitriteByproduct.ts` 只在 NO3- → NH3 模板按需启用。它使用独立的 nitrite 标曲和 n=2，不把主产物 NH3 的标曲替换成 nitrite 标曲。

### 防护

`standardCurve.ts`、`units.ts` 和 `anomalies.ts` 共同处理零斜率、非有限数、负浓度、超范围和 FE 异常。软异常允许保存，但记录状态会标记需检查。

## 3. 保存正式实验

```text
用户点击保存
→ CalculatePage 的处理函数
→ useElectroLab.saveRecord
→ application.saveExperiment
→ validateCompleteInput
→ calculateExperimentReplicates
→ buildParameterSnapshot
→ buildRevision(actionType=created)
→ Dexie rw transaction
   → experimentRecords.add
   → experimentRevisions.add
→ Hook 在正式记录保存成功后删除 active 草稿并刷新；草稿清理失败不得重复保存正式记录
```

保存的是当前结果和当时的模板/标曲快照，不是仅保存一个信号或一个可变的默认标曲引用。

## 4. 草稿与复制

输入变化会自动写入 `experimentDrafts` 的 `active` 记录。重新进入App时Hook恢复它。`buildCopiedExperimentInput` 保留实验条件，但清空电荷、检测信号和计算结果；复制动作本身只产生草稿，不产生正式记录。用户再次保存后才分配新的实验ID并写入 revision 1，`sourceExperimentId` 指向原实验。

## 5. 编辑、恢复和不可变历史

```text
实验A创建 → revision 1
修改总电荷 → beforeSnapshot=A旧状态，afterSnapshot=A新状态 → revision 2
恢复revision 1 → 以revision 1快照生成当前状态 → revision 3
```

`records.ts` 中的 `changedExperimentFields`、`requiresRevisionReason`、`buildRevision` 和 `buildUpdatedRecord` 负责生成变更信息。`application.restoreExperimentRevision` 用 Dexie事务同时更新实验与历史，`useElectroLab.restoreRevision` 只刷新 UI 状态。`revisionBelongsToExperiment` 防止拿实验B的revision恢复实验A。洞察只从 `experimentRecords` 读取，因此一个实验有多个revision仍只算一条。

## 6. 标准曲线数据流

手动入口使用 `buildManualStandardCurve`：`points=[]`，R²、残差方差为 null，来源是 `manual`。拟合入口使用 `validCurvePoints` 和 `linearRegression`，由 `buildFittedStandardCurve` 保存标准点、斜率、截距、R²和残差。

`curveForTemplateType` 和 `defaultCurveForType` 负责模板到主标曲类型的选择。`lifecycle.ts` 中的 `isSelectableCurve`、`applyDefaultCurveSelection`、`reactivatedCurvePatch`、`canDeleteCurve` 负责状态。实验保存时由 `buildParameterSnapshot` 固化实际使用的曲线参数。

## 7. 洞察数据流

```text
外层时间/材料/反应筛选
→ filterInsightRecords
→ filteredRecords
→ assessInsightComparability
→ buildMaterialInsight
→ 完整条件组 Mean FE / 样本 SD / n
→ 单材料各电位最佳完整条件 / 全材料最佳条件排名
→ coreAnalysis 与组内实验行；满足条件时电解液比较
→ 真实 recordId 的共享详情；Back 保持筛选与展开
```

未完成具体反应和合法时间范围时不聚合；材料为空表示全部材料模式，不是未完成筛选。已完成但无记录时显示专门空状态。缺少FE或产率的记录不会按0计入，只进入排除诊断。完整条件键包括反应/产物、材料、电位/参比、电解液全文、体积、面积、模式及实际控制量；旧无模式记录使用保存时间，不回写字段。电位部分使用数值规范化键，因此 `-1.40`、`-1.4` 和数值 `-1.4` 同组，`-1.45` 不会错误合并。

## 8. 备份与恢复

```mermaid
flowchart TD
  Export[readDatabaseSnapshot只读事务读取五张表\n设置捕获与业务写入互斥]
  Payload[createBackupPayload\nformat + schemaVersion + data]
  Download[下载JSON]
  Read[读取文件]
  Validate[validateBackup\nID、引用、有限数值]
  Preview[导入预览]
  Tx[Dexie transaction]
  Restore[replace 或 merge 写入]
  Export --> Payload --> Download
  Read --> Validate --> Preview --> Tx --> Restore
```

替换导入先通过验证，再在同一事务中清空并写入。写入失败会回滚。合并导入按ID处理：相同且内容一致则跳过；相同但内容不同则报告冲突，不静默覆盖。`experimentRevisions`、`revisionNumber`、快照和 `sourceExperimentId` 都在 `BackupPayload.data` 中保存。
