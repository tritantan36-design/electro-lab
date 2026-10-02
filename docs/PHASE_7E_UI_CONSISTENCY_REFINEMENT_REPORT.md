# Phase 7E Supplement — UI Consistency Refinement

日期：2026-10-01。项目：`D:/GPT/projects/electrocatalysis-lab`。

执行依据：`electrocatalysis_lab_phase_7e_ui_consistency_refinement_prompt.md`。基线为已完成 Phase 7E 的工作区。遵循共享组件优先原则，不将整个 dirty worktree 归因于本轮。

## 1. Insights 一致性

- 材料排名取消默认第一名浅绿胶囊，所有条目默认卡片底色。只有展开的排名按钮高亮，收起后恢复；深色模式沿用卡片颜色 token。
- 各电位、电解液比较、其他条件和全部实验展开共用 `src/ui/shared/ExpandableListRow.tsx`，排名按钮共用其 summary 状态 token。
- 删除展开区“最佳完整条件”冗余标题，直接显示保存条件、Mean FE / n 和对应实验。
- 单材料主图及各电位折叠行只展示该电位最佳完整条件的 Mean FE。ViewModel 增加只读 `otherConditions`，展开后展示其他完整条件及准确的支持记录；同电位全部实验入口仍保留。
- 各电解液和全材料展开采用相同代表结果表达，未改变电解液可用范围、完整条件分组、Mean / SD / n 统计算法或排名依据。
- 共用展开行忽略嵌套 disclosure 冒泡的 toggle，避免子展开错误修改父展开状态。

## 2. Calculate 一致性

所有输入仍走原有 `DetectionInputPanel`；新增 `AdditionalDetectionAction` 只负责业务允许的入口，不实现计算或存储引擎。

| 计算模板 | 主检测 | 附加检测入口 |
| --- | --- | --- |
| NO₂⁻ → Oxime | 相对积分 | NH₃ |
| NO₃⁻ → Oxime | 相对积分 | NH₃ |
| NO₂⁻ → NH₃ | 吸光度 | 不显示不适用入口 |
| NO₃⁻ → NH₃ | 吸光度 | NO₂⁻ |

NO₃⁻ → NO₂⁻ 使用已有副产物检测，不新增独立反应模板。高级参数的双积分区域、实际公式 / R²、历史曲线精确 ID 与无静默 fallback 契约保留。

主结果卡保留状态、n、FE、Yield，去除 FE 极差说明及该项展开警告的重复文字。异常状态仍由原有 ViewModel 判定；其他科学异常与输入错误提示保留。极差明细继续在详情及检测平行说明中存在。

## 3. Parallel detection 一致性

所有主检测、附加 NH₃、副产物 NO₂⁻ 共用底部左侧操作：

- 无检测平行：显示“＋平行检测”。
- 已有检测平行：同位置显示“n 个平行样”，点击进入原有检测浮层。
- 信号行右上不再显示平行数量；保留该行原有数值摘要及键盘打开行为。

平行数量依旧按有效检测值统计；浮层仍可保留空白输入位，不把占位输入数量当成有效 n。删除原数量按钮死样式，没有改变检测数据更新、上限或聚合方法。

## 4. Additional analyte 一致性

“＋NH₃ 检测”“＋NO₂⁻ 检测”均在主检测底部右侧，用同一 `.detection-action`：

- 12 px / 850 字重、相同 padding、44 px 最小触控高度；
- 相同主题强调色、hover / active / disabled 反馈；
- 不再使用独立大型 NO₂⁻ 胶囊；
- 附加检测的移除使用同一动作样式，仅危险色不同。

数据动作保留原有 `enableAdditionalAnalyteInput`、`enableNitriteByproductInput` 与对应移除操作。业务差异只用于判断支持的 analyte，未统一成错误的跨反应检测。

## 5. Record Detail 一致性

新增共享展示 `DetectionResultSection`，用于 Oxime、主 NH₃、附加 NH₃ 和 NO₂⁻，不按产物分支写布局：

1. 带产物名的平行样标签；
2. 原始检测值、保存的单次 FE、保存的单次 Yield；
3. 一条聚合边界分隔线；
4. 保存的聚合 FE / Yield / 浓度 / 总量 / 理论电荷；
5. 当前规则可靠性及 FE 极差 / 当前阈值。

移除重复 analyte 大标题，不新增“汇总结果”标题。ViewModel 仅补充格式化保存的单次 Yield，NO₂⁻ 使用既有保存的 yieldRate / yieldUnit；没有重算记录。旧检测缺少单次产率时明确显示“未记录”，不根据当前模板推算，也不输出 undefined。历史曲线和参数仍使用记录快照，当前规则复核仍明确标注，不冒充创建时阈值。

## 6. Divider / selected state 一致性

分隔线统一由父容器 `.divider-list > :not(:first-child)` 负责：材料排名、各电位、电解液比较、其他条件、对应实验、详情检测平行、实验平行成员和修订历史均按相邻条目一条线展示。行内原有 bottom border 已移除，不与父层 top border 叠加。

展开状态统一通过 `details[open]` 或按钮 `aria-expanded="true"` 高亮 summary。对应实验及修订按钮仅实际点击时强调，并保留 focus-visible 焦点，不默认高亮首项。元数据字段行不伪装成可选择列表。

扫描覆盖 Calculate、Insights、Records、Record Detail、Settings 配置及共享组件，关键词包括 parallel、平行检测、平行样、additional analyte、NH3、NO2、divider、border-bottom、selected、active、expanded、reliability、FE 极差、最佳完整条件。Settings 的现有单选 active 状态与可靠性阈值配置继续保留，不改已选项和业务含义。

浏览器检查发现父分隔线曾被后续行 `border: 0` 覆盖，已提高共享规则优先级；最终通过实际 computed-style 断言确认，不仅凭源码字符串判断。

## 7. Record card spacing protection

页面原外部 gap 为 12 px，仅“共 N 条记录”上下使用 -1.5 px margin 调整，使 segmented → count 与 count → first card 的外部间距为 10.5 px，减少 12.5%。其他内部节奏不跟随压缩。

RecordCard 的 padding、内部行 gap、结果网格、状态徽章间距、字号完全保持。与 `src/tests/fixtures/frozenRecordCard.css` 的完整冻结样式块精确对照通过；未修改 RecordCard 实现。

## 8. Test matrix

下表 PASS 表示代码契约 / 自动化已通过，不等同真机视觉验收。产物列同时覆盖其共享输入与详情展示；N/A 表示该区域没有此业务。

| 规则 | Oxime | NH₃ | NO₂⁻ | Insights | Record Detail |
| --- | --- | --- | --- | --- | --- |
| 平行入口左下、有效 n 替换入口 | PASS | PASS（主/附加） | PASS（副产物） | N/A | N/A（只读结果） |
| 附加 / 移除操作统一 | PASS | PASS | PASS | N/A | N/A |
| 默认无首项高亮，仅展开高亮 | N/A | N/A | N/A | PASS | 点击/焦点反馈 PASS |
| 相邻列表单 divider | PASS | PASS | PASS | PASS | PASS |
| 单次检测 → 唯一边界 → 聚合结果 | PASS | PASS（主/附加） | PASS | N/A | PASS |
| 主结果无极差文字、详情仍有明细 | PASS | PASS | PASS | N/A | PASS（保留） |
| 历史结果 / exact curve 不变 | PASS | PASS | PASS | PASS | PASS |

主要回归证据：

- 新增 `src/tests/phase7eConsistency.test.tsx`：23 项参数化 / SSR / 样式契约测试，覆盖四模板入口位置、有效 n、附加检测移除样式、三个主结果类型的极差文字隐藏、四个实际详情 analyte 的统一结构、保存结果不变、旧 NO₂⁻ 缺失单次产率不补算、排名状态、支持 ID、共享边框和记录卡冻结。
- `src/tests/phase7eWorkflow.test.ts` 从 3 项扩展为 7 项真实 Chromium 工作流：新增四模板完整交互，检查主/附加检测平行数据再打开、同行位置、移除后入口恢复、375 px 浅色/深色无横向溢出。
- 既有洞察工作流增加其他条件支持 ID、默认/展开 computed background、实际单边框检查；来源返回、筛选和展开状态保持、历史 1.95 标曲保存及 NH₃ 6 电子快照断言继续通过。
- `appStartup.test.tsx`、`uiConsistency.test.tsx`、`insightCoreSummary.test.tsx` 中旧胶囊 / 右上计数 / 重复标题 / 全条件主图约定按明确的新要求更新，保留启动、数据与数学断言。
- Phase 7A–7C 的备份校验、修订事务、seed/read 分离、完整条件统计、精确标曲、无 fallback、本地日期、恢复/持久化测试仍通过；Phase 7D 返回、焦点、键盘、安全区回归仍运行。

中途验证发现过旧 UI 契约冲突、分隔线被覆盖及测试在切换全材料后仍查找仅单材料电解液模块的问题；分别修复契约、共享 CSS 和测试检查顺序。浏览器工作流显式设置 30 s 单项预算，不放宽业务断言。最终全量运行在所有构建完成后执行。

## 9. Quality gates

| Gate | Before | Final |
| --- | --- | --- |
| `npm test` | PASS：51 文件 / 518 测试 | PASS：52 文件 / 545 测试 |
| `npm run lint` | PASS | PASS |
| `npm run typecheck` | PASS | PASS |
| `npm run build` | PASS | PASS |
| `npm run build:mobile` | PASS | PASS（最终 Android 构建链显式执行） |
| `npm run android:debug` | 非修改前要求 | PASS：BUILD SUCCESSFUL，184 tasks |
| `git -c core.safecrlf=false diff --check` | PASS | PASS |

Android debug APK：`android/app/build/outputs/apk/debug/app-debug.apk`。

SHA-256：`8335138EE9501CEC060B4E4E43207D1620070A070CC9F04AB01D0F43B0FED878`。

保留既有 chunk 大小、vinext 路由识别和 Gradle flatDir / 弃用提示，没有依赖升级。未安装 APK、未生成额外归档副本，debug 构建不等于发布。

Real-device visual acceptance: NOT VERIFIED

应用仍为 1.0.58 / versionCode 59。同版重建不会重新触发以 versionCode 为依据的既有缓存迁移；不得将此包当作新版本升级治理完成的证明。

## 10. Git status

本轮生产源码范围为共享展开行、共享检测/结果展示、两个展示 ViewModel、Insights / Calculate / Record Detail 及全局视觉 token；同时更新测试、隔离测试夹具、设计规格和本报告。数据库、备份、计算器、可靠性判断、Android 原生实现、依赖和版本配置未手工修改。Android 同步生成资源包含本次 UI 构建。

DB schema 未变；backup schema 未变；历史结果未重算；FE / Yield / curve math 未变；可靠性 n=1 / FE max-min / 阈值 / 异常优先逻辑未变；新阈值仍是独立本地安全偏好，没有把旧 RSD 转成百分点。

执行前工作区已包含多阶段修改和未跟踪文件，全部保留；不撤销、不清理、不将既有变动归因于本轮。

未 commit；未 push；未 tag；未 release；未创建 PR。
