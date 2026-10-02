# 记录详情页冻结规格

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](../CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](../RELEASE_GOVERNANCE.md)。

> Status: **FROZEN**
> Last Updated: **2026-08-22**

## 实现入口

- 详情页面：`src/ui/pages/RecordDetailPage.tsx`；来源返回栈：`src/hooks/useRecordDetailNavigation.ts`。
- 来源解析和参数快照：`src/features/experiments/records.ts`、`src/types/domain.ts`。
- 样式：`app/globals.css` 的 `.replicate-detail-row`、`.record-analyte-results`。

## 冻结结构

1. 顶栏：返回、记录标题/时间和操作。
2. 实验概览 → 实验条件。
3. 检测与结果：真实单次检测与保存的聚合结果只隔一条线，不重复产物标题。
4. 折叠实验平行 → 计算与追溯（完整快照/来源/provenance 下沉高级追溯）。
5. 折叠修订历史 → 操作；保留真实来源入口和返回栈，不显示深层 FAB。

## 冻结契约

- 检测数据与计算结果 MUST 以单一可见主区承载；NH₃/肟与 NO₂⁻ 按分析物分组，但不得显示重复的旧结果区。
- 检测结果中的 NH₃、NO₂⁻ 与环己酮肟标题 MUST 使用与计算结果一致的紧凑分析物标题样式，不得新增徽章或大型章节标题。
- 重复数据 MUST 为分隔行而非圆角小卡；行内可展示信号、浓度、FE、产率等真实字段。
- 参数快照 MUST 显示主产物的“`{productLabel} 采用电子数`”；启用 NO₂⁻ 时 MUST 额外显示“`NO₂⁻ 采用电子数`”。
- 肟记录的“计算追溯”概览 MUST 展示该记录快照实际保存的定量积分区域（`1.35 ppm` 或 `1.95 ppm`）；缺失峰位的旧快照显示 `—`，不得按当前设置或标曲名称推断。
- NO₃⁻→肟记录启用 NH₃ 副产物时，详情 MUST 由既有分析物 ViewModel 追加 NH₃ 分区，并显示冻结的 NH₃ 标曲、稀释倍数和电子数；旧记录不得自动补 NH₃ 数据。
- 详情中的 NO₂⁻ 产率 MUST 使用记录快照的实际产率字段和单位。
- 点击来源记录后 MUST 将当前详情压入返回栈；逐级返回 MUST 回到刚才查看的详情，栈为空时才回记录列表。
- 缺失来源 MUST 显示缺失状态，不得跳转到任意其他记录。

## 禁止项

- MUST NOT 把重复测量渲染为多层圆角卡片。
- MUST NOT 因来源跳转丢失用户的详情浏览路径。
- MUST NOT 用当前活动标曲替换历史记录的参数快照。
