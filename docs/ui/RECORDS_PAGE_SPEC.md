# 实验记录页冻结规格

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](../CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](../RELEASE_GOVERNANCE.md)。

> Status: **FROZEN**
> Last Updated: **2026-09-30**

## 2026-10-20 导出入口覆盖

导出Sheet只保留“当前结果 · Excel / 全部记录 · Excel”两项，使用原select-row/主题/返回关闭样式；不是两种格式选择。
当前结果保留筛选范围、全部记录忽略筛选且排除删除记录；生成中禁用重复提交、显示生成说明，失败明确提示。
列表排序/过滤状态不改变，只有导出数据按催化剂及电位数值降序组织。详情（含洞察进入）共用同一XLSX链路。
输出规范以 [Export/backup](../data/EXPORT_AND_BACKUP_SPEC.md) 的当前契约为准，下方旧导出文案不再是有效要求。记录卡/UI其他冻结结构保持不变。

## Phase 5D 数据兼容边界

- 新 Record 可保存 `testMode: constant_time | constant_charge`，旧记录允许缺失，不得为其迁移或补写推断值。
- collapsed Record 内部布局冻结；详情按当前信息架构读取实际保存的 testMode，不推断或补写旧记录。历史 Phase 5D 约定不再约束当前详情层级。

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
- Conditions 第一行对所有模板显示 `电压 · 电荷量 · 电解时间`；四种反应有值时在独立第二行显示电解液，不得与第一行混排。旧记录无值时不补写、不显示空占位。
- Detection Input 显示 Reaction 主产物对应的真实输入类型及保存的 signal mean/SD/n；不得用 FE、Yield 或当前标曲推导值替代。
- Primary Result 固定显示 Reaction template 目标产物的 FE 与 Yield；副产物更高时也不得切换主产物。FE/Yield 缺失时保留双列并显示 `—`。
- Reaction 标签 MUST 使用当前记录参数快照中 Reaction Template 的完整 `accentColor`；FE 与 Yield 仅数值使用同一模板色的弱化混色（约 80%），标签与单位保持 muted。
- 颜色来源 MUST 复用 Reaction Template，不得新增独立 FE/Yield 颜色配置或按产物名称硬编码；Record Detail 不得消费 collapsed card 的模板色变量。
- Recorded Time 继续使用列表既有 `createdAt` 紧凑格式。
- collapsed 不显示副产物 FE、已检测产物 FE 合计、其它结果说明或“已修改”附加标签。
- collapsed 不显示 Experiment ID 或推荐文件名；这两项只存在于 Record Detail。
- Record Detail 的“原始数据”对有电解液的氨记录和全部 Oxime 记录显示电解液行；无条件的旧氨记录不显示，旧 Oxime 记录显示 `—`。
- 点击卡片继续进入既有 `RecordDetailPage`；详情字段、顺序、操作、来源导航和返回链不得受摘要改动影响。
- 360/393/412px 下卡片和页面不得横向溢出；结果数字优先单行，Yield 单位可使用较小辅助行。

## 冻结契约

- 筛选区 MUST 使用2×2双列网格，材料、反应、时间、排序四个控件复用与Insights一致的FilterChip胶囊，44px高度、中性默认背景、accent限定状态及可清除X；同宽、同padding、同radius与同icon spacing，不保留旧方框覆盖。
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

## Phase 7E 授权覆盖（2026-10-01）

本节覆盖旧规格中与 Phase 7E 冲突的信息层级冻结约束；其余颜色、间距、数据及交互规则继续有效。

- 列表页 stack 14→12px、toolbar 10→9px、filter grid 8→7px、Header gap 14→12px；记录卡内部 padding、字体、行 gap、结果网格完全不改。
- 详情改为概览、实验条件、检测与结果、折叠实验平行、计算与追溯/高级追溯、折叠修订历史、操作。
- testMode 只读取实际保存字段；无独立 targetCharge 字段时显示恒库伦记录电荷，不虚构目标。
- 当前可靠性复核标注当前阈值，历史保存状态/结果不批量覆盖；真实历史曲线、来源及返回栈继续保留。

## Phase 7E UI 一致性补充（2026-10-01，覆盖冲突旧约定）

执行依据：`docs/DESIGN.md` 的 Phase 7E Supplement。共享展开行默认卡片底色，仅展开高亮，分隔线由容器唯一负责；单材料主层只展示最佳完整条件 Mean FE，其他条件下沉展开；所有检测卡平行数和附加操作在底部同一动作区；详情单次结果与聚合结果只隔一条线，不重复产物标题；计算主卡不展示 FE 极差说明，但判断及深层明细保留。Records 数量上下外部间距为 10.5 px，内部卡片冻结。

回归证据：`src/tests/phase7eConsistency.test.tsx`、`src/tests/phase7eWorkflow.test.ts`；阶段记录见 `docs/PHASE_7E_UI_CONSISTENCY_REFINEMENT_REPORT.md`。
