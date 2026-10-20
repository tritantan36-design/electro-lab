# 导出与备份规格

> Phase 4B 基线：App `1.0.24`，`versionCode 25`。

## 当前记录导出契约（2026-10-20）

实验记录用户入口仅提供 Excel `.xlsx`，没有 CSV 格式选择；标准曲线 CSV 不在本次替换范围。
Records 当前结果保留筛选范围，全部记录仍仅导出未删除记录；Records / Insights 详情导出当前单条记录。
范围由 UI 选定的 ID 交给应用服务，从 repository 重新读取实际持久化值，不使用兼容层派生的逐点结果。

一个文件含首表 `总表` 及按保存的催化剂原名分组的独立表。所有表同列同类型；先按原名、数值电位降序排列整条实验，再按其保存的通道和检测序号输出，实验不合并、不平均。
首12列是催化剂、反应、电位/V、电荷/C、时间/s、电解液原文、检测项/峰位、平行序号、原始检测值、单点FE/%、单点产率、产率单位；后置原汇总、ID、时间、冻结参数、来源和状态。

仅采用按序号及原始值同时匹配的保存逐点结果；疑似历史汇总复制不采用，不重算历史，也不以均值/SD/n生成点。
没有原始数据时仅一行实验信息，逐点字段空白并标记；保存n与实际点数不同保留实际点数并标记。缺失、零、非法数值和不可逐点恢复明确区分。
氨、肟双峰、亚硝酸根副产物与附加氨分别输出，不混用单位、标曲和通道。

冻结首行、自动筛选、数值单元格、完整可换行原文，无合并/装饰标题/图表。文本防公式注入，不改变负电位的数值类型。
超长或不支持的XML控制字符明确报错，不静默截断。空范围不下载；后台离线Worker生成，失败给出原因，不回退为主线程同步大文件生成。
XLSX用于分析，不是完整备份；完整保全仍用JSON。映射调查见 [RAW_POINT_EXPORT_MAPPING](../RAW_POINT_EXPORT_MAPPING.md)。

## 历史 Phase 4B 记录导出（已被上方契约取代，保留追溯）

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
