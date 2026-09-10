# 实验记录页冻结规格

> Status: **FROZEN**
> Last Updated: **2026-08-23**

## Phase 5D 数据兼容边界

- 新 Record 可保存 `testMode: constant_time | constant_charge`，旧记录允许缺失，不得为其迁移或补写推断值。
- Phase 5D 不得在 collapsed Record 或 Record Detail 增加模式字段、操作或新层级；现有记录展示、追溯、Insights 和导出布局保持冻结。

## 实现入口

- 页面和筛选：`src/ui/pages/RecordsPage.tsx`。
- 列表展示映射：`src/viewmodels/recordsViewModel.ts`；复用 `applyRecordFilters`，不写 DB、不导航。
- 页面临时状态：`src/hooks/useRecordsPageState.ts`；业务记录、删除、派生编辑和详情导航不得进入该 Hook。
- 记录筛选/派生：`src/features/experiments/records.ts`。
- 共用材料筛选：`src/components/filters/MaterialFilter.tsx`。
- 布局：`app/globals.css` 的 `.records-filter-grid`、记录列表样式。

## 冻结结构

1. 顶栏与记录数量/操作入口。
2. 紧凑筛选区：反应模板、材料、日期/状态等现有筛选项。
3. 记录列表：每项提供摘要、状态和进入详情的入口。
4. 空态：没有匹配记录时显示明确引导。

## Collapsed Record 摘要契约

未进入详情时，卡片信息层级固定为：Identity → Reaction → Conditions → Detection Input → Primary Result → Recorded Time。

- Identity 只显示记录名称与现有状态；长名称单行 ellipsis，状态不得被挤出。
- Reaction 复用记录参数快照中 Reaction template 的 `shortName/accentColor`，保留化学上下标。
- Conditions 第一行对所有模板显示 `电压 · 电荷量 · 电解时间`；Oxime 有值时在独立第二行显示电解液，不得与第一行混排。旧 Oxime 记录无值时不补写、不显示空占位。
- Detection Input 显示 Reaction 主产物对应的真实输入类型及保存的 signal mean/SD/n；不得用 FE、Yield 或当前标曲推导值替代。
- Primary Result 固定显示 Reaction template 目标产物的 FE 与 Yield；副产物更高时也不得切换主产物。FE/Yield 缺失时保留双列并显示 `—`。
- Reaction 标签 MUST 使用当前记录参数快照中 Reaction Template 的完整 `accentColor`；FE 与 Yield 仅数值使用同一模板色的弱化混色（约 80%），标签与单位保持 muted。
- 颜色来源 MUST 复用 Reaction Template，不得新增独立 FE/Yield 颜色配置或按产物名称硬编码；Record Detail 不得消费 collapsed card 的模板色变量。
- Recorded Time 继续使用列表既有 `createdAt` 紧凑格式。
- collapsed 不显示副产物 FE、已检测产物 FE 合计、其它结果说明或“已修改”附加标签。
- collapsed 不显示 Experiment ID 或推荐文件名；这两项只存在于 Record Detail。
- Record Detail 的“原始数据”仅对 Oxime 增加电解液行；NH₃ 不显示，旧 Oxime 记录显示 `—`。
- 点击卡片继续进入既有 `RecordDetailPage`；详情字段、顺序、操作、来源导航和返回链不得受摘要改动影响。
- 360/393/412px 下卡片和页面不得横向溢出；结果数字优先单行，Yield 单位可使用较小辅助行。

## 冻结契约

- 筛选区 MUST 使用 2×2 双列网格，材料、反应、时间、排序四个控件同宽、同高、同 padding、同 radius 与同 icon spacing。
- 四项默认摘要 MUST 为 `全部材料`、`全部反应`、`全部时间`、`最新记录优先`；选择后 MUST 显示真实当前范围。
- 筛选摘要 MUST 单行显示，允许适度缩小字号，仍放不下时 MUST 使用 ellipsis，不得换行撑高控件。
- 反应 MUST 使用紧凑化学表达；自定义日期 MUST 使用紧凑 `MM/DD–MM/DD` 展示，内部筛选值保持不变。
- 材料筛选 MUST 使用共享 `MaterialFilter`，以保证记录和洞察的材料命名、选择逻辑一致。
- 默认筛选 MUST 不保留旧版本隐藏的文本 query，从而避免用户看不到的筛选条件过滤记录。
- 记录项 MUST 保留进入详情、复制/派生和修订所需的上下文；派生关系不得在列表操作中丢失。
- 空态 MUST 区分“无记录”和“筛选无匹配”的可理解状态。
- 清除筛选 MUST 恢复四项默认摘要，且保持现有 Trash mode 语义。
- Record Detail 的“原始数据”现有卡片 MUST 轻量展示实验编号与动态推荐文件名，并提供低权重复制操作；旧记录显示 `—`，不得新建独立大卡片。
- 推荐文件名 MUST 由当前 Record 的材料、电位、反应与稳定实验编号动态生成；长文本在 360/393/412px 下可换行，复制操作不得挤出页面。

## 禁止项

- MUST NOT 为记录页另行实现材料筛选逻辑。
- MUST NOT 在列表默认状态下以不可见筛选条件隐藏历史记录。
- MUST NOT 为视觉编码改变 Card width/height rule、padding、margin、结果网格、FE/Yield 位置或数值。
