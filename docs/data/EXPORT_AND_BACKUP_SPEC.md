# 导出与备份规格

> Phase 4B 基线：App `1.0.24`，`versionCode 25`。

## 记录导出

Records 页是记录导出的唯一操作入口：

- 当前结果：导出 `buildRecordsViewModel.filteredRecords`，保留当前筛选和排序后的顺序。
- 全部记录：导出所有未删除记录，忽略当前筛选。
- 每个范围均支持 UTF-8 BOM CSV 和标准 OOXML `.xlsx`；工作表名固定为 `Records`。
- 空集合只显示提示，不生成空文件。

固定列顺序如下：Record ID、Experiment ID、Reaction、Material、Potential (V)、Charge (C)、Electrolysis Time (s)、Electrolyte、Detection Item、Detection Value、Detection SD、Detection n、Primary Product、Primary FE (%)、Primary FE SD (%)、Primary Yield、Primary Yield Unit、Electrode Area (cm²)、Recorded Time、Notes。旧记录缺少 Experiment ID 时导出空白；Electrolyte 仅对 Oxime 输出保存的原字符串，NH₃ 与旧记录为空。

数值字段在 Excel 中写入数值单元格；缺失值保持空白。时间使用完整本地可读格式 `YYYY-MM-DD HH:mm:ss`。检测值、FE 和产率来自记录保存时的快照/摘要，禁止按当前模板或标曲重新计算。

## 文件交付

- Web：Blob URL + 浏览器下载。
- Android：写入 Capacitor Cache，调用系统 Share sheet 供用户保存或分享，完成后删除临时文件。
- Android Manifest 不增加外部存储或“管理所有文件”权限。

## 完整 JSON 备份

备份顶层必须包含 `app: "electro-lab"`、`backupVersion: 1`、格式/结构版本、生成时间、App/数据库元数据和 `data`。数据包括实验、修订、模板、标曲、草稿与设置；已有实验编号、计算快照和来源快照原样保留。恢复不得重新生成实验编号，非空重复编号必须在写库前拒绝。

文件名为 `electro-lab-backup-YYYY-MM-DD.json`。同一 `backupVersion` 内允许读取此前缺少显式 `app`/`backupVersion` 的本应用备份并补齐默认标识；显式错误标识和未来版本必须拒绝。

## 恢复契约

1. 读取 JSON 后先完成全量校验，不写数据库。
2. 展示备份时间及各数据类型数量预览。
3. 用户明确点击恢复后，再显示 Replace 风险二次确认。
4. 确认后在一个 Dexie 事务中清空并替换全部业务表；数据库成功后才恢复设置。
5. 解析、校验或事务失败不得留下部分恢复结果；取消不修改任何数据。

本阶段不提供 Merge 策略、后台自动备份、云同步或记录卡片信息架构改造。
