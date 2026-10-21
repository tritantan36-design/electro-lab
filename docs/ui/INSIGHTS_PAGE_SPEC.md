# Insights 页面冻结规格

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](../CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](../RELEASE_GOVERNANCE.md)。

> Status: **FROZEN**
> Last Updated: **2026-09-30**

## 信息层级

2026-10-20控件精修：性能对比选材控件以色点+A/B小字、右上箭头、下一整行双行名称呈现；历史Tab去重复色点、双行省略、等宽且≥44px触控，未选中保持正文对比度。独立图例删除因“现有Tooltip无材料名且本轮禁止修改”的约束按Stop条件保留；详见[精修与暂停项证据](../MATERIAL_COMPARISON_SELECTOR_TABS_UI_POLISH_REPORT.md)。不改变共享图表/历史组件、数据和导航。

2026-10-20审计修复补充：性能对比合图必须检查选中材料有效入图记录的保存电位参比，未知/内部混合/跨材料不一致均明确阻止直接合图，不自动换算；其他未选中材料不参与此门。混合有效及缺结果历史不得丢失入口，额外保留未入图实验并显示原保存值/缺失占位，沿用原ID详情与返回。浏览器证据按运行隔离、原字节manifest/hash归档，不复写旧报告目录。见[修复与验证报告](../MATERIAL_COMPARISON_AUDIT_REMEDIATION_REPORT.md)。

2026-10-20限定补充：全部材料的性能对比沿用A/B选材与双色数值型FE–电位图，图例下不放常驻解释段落。下方一个两选项Tab仅显示实际材料名称，一次一个面板；与单材料共用逐电位最佳完整条件均值/全部实验展示及原记录详情导航。Tab/材料/筛选/记录变化必须隔离展开状态，不恢复图前摘要。两模式共用响应式图表布局和16px卡片内边距，Y轴自动宽度，横轴单次单位标注；保留非零边界余量、误差棒和Tooltip。详见[本轮实现与实测](../MATERIAL_COMPARISON_HISTORY_TABS_POLISH_REPORT.md)。本条仅取代冲突的旧双历史入口样式，不改变统计、数据或其他冻结契约。

- 页面顶层 MUST 固定为：筛选 → 比较范围 → 数据概览 → 核心分析 → 条件满足时的电解液对比。
- MUST NOT 恢复月度明细、实验数量图表、平行实验建议或重复范围/统计模块。
- 无有效数据时 MUST 显示明确空态，不渲染空 Summary、空 Chart 或空 Raw Records。

## 模式与筛选

- 筛选与材料选择 MUST 使用共享list Sheet，上限78dvh、Header固定、正文滚动；电解液选项13px/650、56px最低行高、背景选中无勾，长配方单行文字区域横向滑动。只改变显示，不改变条件文本、顺序、当前值或筛选逻辑。
- 全部材料与其余默认筛选 MUST 使用相同共享FilterChip中性胶囊；不得为材料入口保留独立亮白背景。与Records保持同高、圆角、边框、箭头、active/clear样式。

- `selectedMaterial !== ALL` 时 MUST 使用 `single-material`；`selectedMaterial === ALL` 时 MUST 使用 `all-materials`。
- 两种模式 MUST 由共享 `MaterialFilter` 驱动，并由 `buildInsightsViewModel` 单一入口派生。
- Reaction、Material、Date Range 与模式必须在 Insights → Record Detail → Back 后保留；日期筛选保留预设、自定义与全部时间。
- 筛选固定为 `Reaction | Material`、`Date Range | Electrolyte` 两排；Electrolyte 默认在所有反应及“全部反应”下显示，按 `normalizeElectrolyteKey()` 分组与匹配。具体反应只读取本反应母版及保存条件；全部反应读取全部历史条件，不借用其他反应母版。切换反应清空旧条件筛选，返回详情保持当前筛选。

## 比较范围

- `comparisonContext` MUST 由 ViewModel 提供 reaction、material、date range、valid record count 与 compact label。
- Oxime 还 MUST 显示当前范围内非空电解液条件数量；NH₃ 不显示该条件数量。
- 页面 MUST 使用轻量两行摘要，不得使用大 Card、重复筛选控件或四个独立范围卡。
- 比较范围只表达筛选语境；不得与数据概览重复统计职责。

## 数据概览

- MUST 使用单一“数据概览”Card，固定3列×2行、统一左对齐、无内部横竖分割线。各列内容整体向右内缩 `clamp(12px, 3vw, 20px)`，标签/数值/单位保持同一左边界，以均衡视觉留白；不移动卡片标题，不改变列宽。第一行数值18px/920，第二行16px/760，标签11.5px；行间16px、列间8px，不创建独立Cell背景/圆角/阴影。
- 全部材料 MUST 依次显示最高FE/材料数/有效实验、实验总数/测试条件数/异常实验；不输出跨材料平均FE或平均产率。
- 单材料 MUST 依次显示最高FE/平均FE/平均产率、实验总数/有效实验/平行实验组；不额外增加异常格。产率百分比仅在真实单位为%时附加%，其他真实保存单位使用次级小字完整展示，不补错单位。
- 统计 MUST 在ViewModel基于当前已筛选insight.records与现有summary生成；材料数使用现有trim催化剂名身份，条件数复用getCompleteConditionKey的完整实验条件身份，重复完整条件n>=2计一个平行实验组（不按检测重复数或旧日期建议平行分组计数）。不改变旧平行建议模块、有效/异常定义、FE/产率及summary的可比性门控。

## 核心分析

- 2026-10-04视觉层级更新（覆盖旧展示约定）：全部材料“核心分析”标题位于排名卡片内，不保留卡外标题/副说明或嵌套卡；单材料删除“各电位实验”和整个电位数/平行组coverage文案。coverage仍由ViewModel计算，但不渲染，不改分组/统计。
- 数据概览、两种模式核心分析、电解液对比Level B标题共用InsightSectionTitle：16px/850/1.25，标题区到内容12px。最佳电位值19px，标签/FE摘要14px/650或600 muted；只保留最佳电位+FE，窄屏允许FE换行，摘要到图表10px。电位列表两侧14px/650等权，箭头固定16px尾部区域。
- 比较范围标签13px/650 muted；原两列grid保留固定左label和弹性右区，主/副行统一右对齐并自然换行，不使用定位补偿。展开条件继续无“平行样数量”行，遵守10-03直接用户反馈。

- Single Material MUST 展示 ViewModel 派生的最佳电位结论、主产物 FE / potential 图与样本 SD Error Bar，在图下提供各电位实验入口，不保留日历。
- All Materials MUST 展示材料最佳主产物 FE 排名；标题下仅显示“X 种材料 · 最佳条件性能排序”，不再重复显示最佳材料摘要。MUST NOT 渲染 Calendar 或单材料曲线。
- 展示摘要 MUST 来自 ViewModel 的 `coreAnalysis`，页面不得重新计算最佳电位、最佳材料、mean、SD 或 n。材料数复用当前筛选记录的 trim 材料身份；电位数取实际唯一有限电位；平行组数复用数据概览的完整条件 n>=2 计数。
- Single Material MUST 优先同一行显示灰色“最佳电位”标签、加粗电位（两位小数）及次级 FE Mean/SD/n；第二行显示“X 个电位 · Y 组平行实验”（零组显示“暂无平行实验”）。窄屏FE可自然换行，不缩小主数值或横向滚动。结果行到覆盖说明6px，摘要到图表12px；即使仅一个有效电位也保留图表，不改数据、轴、点样式与Error Bar。删除材料名+产物名+FE vs 电位长标题。
- 全材料 Best FE MUST 按 `material → 完整已保存实验条件 → mean primary-product FE → max mean FE` 派生，先求条件内平行实验 Mean/样本 SD/n，再选最佳 Mean；禁止跨 CYC/反应物浓度平均或使用最高单条记录。
- 条件键 MUST 包括 reaction/product、material、电位与参比、完整 normalized electrolyte 文本（现有 CYC/反应物浓度在此保存）、电解液体积、电极面积及测试模式/控制量；恒时间使用时间，恒库伦使用电荷。缺失测试模式的旧记录使用已保存时间，不把测得电荷当作控制量，不补写历史字段。
- 显式筛选 MUST 先于最佳条件选择。限定反应+全部材料的排名行仅展示排名/材料名/最佳FE（仍取完整条件Mean）；默认全部为卡片底色，仅展开/选中高亮，统一20px圆角。展开展示最佳完整条件和对应组的全部真实实验；原始实验不再独立成大卡。单材料完整条件分组与图表统计保持不变。
- 所有模式 MUST NOT 渲染实验日历；日期筛选与本地日期工具保持原语义。
- `n = 1` 时 SD 为 `null`，不得显示 `±0`。

## 对应实验与导航

- 2026-10-03 真机反馈补充（优先于下方旧约定）：所有分析展开内容删除“平行样数量”行，仅保留四个条件字段；底层n、SD及recordIds不变。一级及二级摘要高亮统一8px圆角；二级“该电位全部实验/全部对应实验”13px，保留原触摸区域。二级摘要下的对应实验列表不额外画顶部横线，一级条件到对应实验分割及记录间分割仍保留。

- 2026-10-03 展开结构覆盖旧展示约定：摘要微圆角8px；固定电位/电解液/库伦量/测试时间/平行样数量，n来自既有完整条件组；不再显示Mean FE重复行、体积或面积。浅线隔开对应实验列表；记录行只含日期时间/FE/箭头，点击和48px热区不变。
- 删除“其他条件”入口但不删除底层条件组；“该电位全部实验”继续使用已有全部记录范围。库伦量及时间直接读取本组记录保存字段，缺失—，不同实测值去重列出而不平均或回填。

- 各电位展开 MUST 显示 Mean FE 最高完整条件组及其准确实验 IDs，可另看同电位全部实验。
- 全材料直接排名，删除材料数量/最佳条件性能双重标题，展开包含最佳完整条件及其所有实验。
- 不渲染独立 Raw Experiments；实验行嵌入分析项，整行打开真实 RecordDetailPage。
- 保留 useRecordDetailNavigation 来源返回栈、筛选、电解液/电位选择、展开项与可恢复滚动。

## 电解液对比

- MUST 位于核心分析之后，只在具体 Oxime 反应、单一材料、全部电解液且至少一个电位拥有两个有效电解液 FE 分组时显示。
- MUST 严格按同 Reaction、同 Material、同 Potential、normalized Electrolyte 分组；不得跨电位排名。
- 每个电解液组 MUST 复用既有同电位主产物 FE mean / sample SD / n 聚合，读取保存结果且不得重算历史 FE。
- 多个可比较电位时 MUST 提供轻量 chip selector；默认选择有效电解液组数最多的电位，并列时使用稳定升序中的第一项。
- 行 MUST 按 mean FE 降序排列，同值按 canonical electrolyte label 稳定排序；每行只显示电解液与 FE，`n > 1` 时附带 SD 与 n。
- MUST 使用单一普通 Card 和内部 divider，不使用嵌套 Card 或不同电解液配色；行可展开完整条件和准确 recordIds，点击实验跳共享详情。

## 数据边界

- 电解液相关显示标签统一为“电解液”，不使用“电解液 / 反应物”重复名称；比较范围使用“X 种电解液”。配方中的反应物及浓度原文完整保留，内部条件键和统计不随显示文案改变。

- Insights 只读取保存结果，不重新执行或修改 FE、Yield 与统计公式；全材料排名按完整条件聚合，单材料同电位统计保持原定义。
- MUST NOT 写回 headline、best potential、best material、ranking 或 navigation context。
- 电解液筛选只读取 `experimentalConditions.electrolyte`，不得解析或写回 Record/Snapshot/Revision。

## Phase 7E UI 一致性补充（2026-10-01，覆盖冲突旧约定）

执行依据：`docs/DESIGN.md` 的 Phase 7E Supplement。共享展开行默认卡片底色，仅展开高亮，分隔线由容器唯一负责；单材料主层只展示最佳完整条件 Mean FE，其他条件下沉展开；所有检测卡平行数和附加操作在底部同一动作区；详情单次结果与聚合结果只隔一条线，不重复产物标题；计算主卡不展示 FE 极差说明，但判断及深层明细保留。Records 数量上下外部间距为 10.5 px，内部卡片冻结。

回归证据：`src/tests/phase7eConsistency.test.tsx`、`src/tests/phase7eWorkflow.test.ts`；阶段记录见 `docs/PHASE_7E_UI_CONSISTENCY_REFINEMENT_REPORT.md`。
