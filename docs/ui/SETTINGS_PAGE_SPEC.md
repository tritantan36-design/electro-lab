# Settings 页面冻结规格

> Status: **FROZEN**
> Last Updated: **2026-08-24**

## 首页信息架构

Settings Home MUST 使用分组列表，不得将每个入口渲染为独立大 Card：

- 实验与计算：反应模板、标准曲线、电解液母版
- 数据：数据管理
- 高级：高级设置
- 关于：应用信息

## Reaction Templates

- 模板列表 MUST 覆盖四种现有反应；详情 MUST 分为反应定义、只读电子数、默认高级参数。
- electron number 是固定化学定义，MUST 使用 label-value row 展示；MUST NOT 使用 input、disabled input 或编辑操作。
- 可编辑默认项仅限现有模板字段：电解液体积、电极面积、稀释倍数、电压参比、平行 RSD 阈值及适用的 NO₂⁻默认稀释倍数。
- 保存只影响 future defaults；取消不得写回；当前既有草稿 MUST 保留打开模板详情前的默认参数语义。
- 历史 Record、Snapshot、Revision MUST NOT 被模板默认值更新或恢复操作修改。

## Standard Curves

- 一级管理页 MUST 按“标题 → 坐标与计算规则 → 新建标准曲线 → 产品卡片”排列，只显示三类校准配置的当前版本、公式和以往标曲数量，不默认铺开 k/b 或以往列表。
- “方程约定” MUST 折叠为“标曲计算规则”；“手动新增/标准点新建” MUST 合并为单一“新建标准曲线”，再选择标准点拟合或手动输入。
- 一级页“新建标准曲线”流程 MUST 按“选择标准曲线类型 → Oxime 峰位（仅肟）→ 创建方式 → 既有编辑器”执行，不得先询问创建方式。NH₃、NO₂⁻ 无峰位步骤。
- Oxime 创建流程所选 1.35 ppm / 1.95 ppm MUST 作为新标曲版本峰位传入编辑器，进入编辑器后不得意外回退为 1.35 ppm 或被重复改选。
- 新建标曲保存后 MUST 自动成为对应产品的当前标曲，原当前标曲转入以往标曲；历史实验快照不变。
- 类型详情 MUST 按“标题 → 坐标与计算规则 → 当前标曲 → 以往标曲”纵向排列；详情页不得提供新建入口。
- 单曲线卡片 MUST 优先显示名称/峰位/版本、公式、R²、标准点数、浓度范围和引用实验数；k、b、来源及后续版本 MUST 放在次级折叠区。
- UI 状态只使用“当前 / 以往”。同一产品只有一条当前标曲，其余均为以往；“设为当前”可直接切换任一以往标曲。肟按 `1.35 ppm` 与 `1.95 ppm` 分组，各自仅有一条当前标曲。
- 已被实验引用的标曲 MUST NOT 永久删除，只能归档；历史记录继续使用保存时的完整标曲快照，不读取当前参数重算。
- 环己酮肟 MUST 分别维护 `1.35 ppm` 与 `1.95 ppm` 两套标曲；默认定量峰为 `1.35 ppm`。初始参数分别为 `k=0.09107, b=-0.00359, R²=0.9996` 与 `k=0.02979, b=-0.00315, R²=0.9993`。
- 两个峰位 MUST 独立编辑、独立选择各自当前标曲；设置一个峰位的当前标曲不得归档或修改另一峰位。R² 只展示，不参与浓度反算。
- 旧单一肟标曲可作为历史标曲保留，但 MUST NOT 继续作为新计算的正式入口；历史快照不得被补写峰位或重新计算。
- 模板详情 MUST NOT 包含曲线斜率、截距、R²、范围或曲线选择。

## Reaction-owned Electrolyte Templates

- 电解液母版 MUST 位于 Settings → 实验与计算，不新增一级导航；一级页按 NO₂⁻→肟、NO₃⁻→肟、NO₂⁻→氨、NO₃⁻→氨排序，四张大卡分别对应四个计算模板。
- NO₂⁻→肟与 NO₃⁻→肟 MUST 可点击进入二级 Bottom Sheet；各自独立维护四个常用母版，允许修改名称和完整文本，不提供删除；“恢复默认”必须二次确认。
- NO₂⁻→氨与 NO₃⁻→氨 MUST 显示“暂未启用”，不得提供二级入口、选择、编辑、恢复、持久化、备份或 Calculate 联动。
- Oxime 的“恢复默认”MUST 使用紧凑次级按钮；每条母版的编辑 MUST 使用统一的圆形图标按钮，避免窄屏文字折行。
- 两组可用肟母版使用本机离线设置持久化并纳入完整 JSON Backup；恢复旧备份的单组 Oxime 母版时，必须复制到两组以保证自定义内容不丢失。
- 修改或恢复母版只影响对应反应模板以后新建/切换的草稿，不得修改当前草稿或任何历史 Record、Snapshot、Revision。
- 一级页不得平铺子母版；子母版仅在所属反应模板的二级 Sheet 中按体系名称、状态、完整电解液文本、编辑入口排列。
- 名称 MUST 使用小于页面标题的卡片标题字号并完整自然换行；电解液文本不得截断或横向溢出。卡片间距和 padding 应支持手机端连续浏览，但不得牺牲点击目标与可读性。
- 状态由当前名称/文本是否与系统默认母版一致得出“默认母版”或“已自定义”，不新增持久化字段；编辑 MUST 使用明确按钮和轻量 Sheet，页面不显示删除入口。
- 卡片内部 MUST 使用高密度横向层级：左侧为名称+状态+完整条件文本，右侧为唯一编辑入口；不得为编辑按钮建立独立底部操作行。常规编辑点击目标仍 MUST 不小于 44px。

## Data Management

- MUST 迁移现有完整 JSON 备份、校验后导入、实验记录导出。
- MUST 显示回收站入口说明与已删除记录数，复用 Records 的 Trash mode，不建立第二套数据或删除逻辑。
- Storage Info MUST 仅显示记录数、曲线数、模板数、数据库版本与本地存储说明，不做复杂容量分析。

## Advanced Settings

- MUST 包含当前显示/主题能力、恢复单个模板默认参数、重置 UI preferences、诊断信息。
- 恢复模板 MUST 二次确认，只重置该模板 future defaults，不修改标准曲线或历史数据。
- 重置 UI preferences MUST 二次确认，只清筛选、排序、展开、主题等界面偏好；MUST NOT 删除 Records、Curves、Template defaults、Snapshots、Revisions 或 Backup data。

## Application Information

- MUST 显示应用名、version、versionCode/build、数据库/本地存储说明、更新说明与开源许可说明。
- version 与 build MUST 与当前源码及 Android 配置一致。

## State Ownership

- `useSettingsPageState` owns Settings-only section/detail/sheet state，不执行 backup/import/template persistence。
- 业务写入继续由 `useElectroLab` 与 feature/database layer 承担。
