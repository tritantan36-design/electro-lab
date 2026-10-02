# 洞察数据概览上下文自适应报告

日期：2026-09-30。按用户附件执行，仅重组洞察数据概览及其展示所需计数，保留已有工作区修改。

## 重构摘要

| 模式 | 第一行（核心） | 第二行（辅助） |
|---|---|---|
| 限定反应+全部材料 | 最高FE、材料数、有效实验 | 实验总数、测试条件数、异常实验 |
| 限定反应+单个材料 | 最高FE、平均FE、平均产率 | 实验总数、有效实验、平行实验组 |

全部材料不再输出跨材料平均FE/产率；单材料不增加异常占位格。未加“当前筛选范围内”说明。反应未限定或筛选无结果时保留既有空态/显示边界。

## 统计来源与口径

- 所有概览基于既有筛选流程产出的 `insight.records`；不重新取全库记录，尊重反应、材料、日期、电解液及删除状态。
- 有效实验仍是status=normal，异常仍是status=needsReview，总数仍是当前记录总数；不改现有判定。
- 最高FE、平均FE、平均产率直接取现有 `insight.summary`，保留既有可比性门控：不能比较时仍显示“—”，不改为排名均值或全库最大值。
- 材料数以现有催化剂trim名称身份去重，不按实验条数计数，不新增大小写合并规则。
- `getCompleteConditionKey()`直接返回现有bestCondition的 `conditionFor(record).key`。键覆盖reaction/product、material、电位/参比、体积/面积、normalized实际电解液全文、测试模式及控制量；CYC/反应物浓度仍只在已保存自由文本中，不新解析浓度，不读取当前母版改写历史。
- 测试条件数是当前所有筛选记录的完整键数量（包括异常记录，覆盖指标不按FE缺失过滤）。同条件重复实验只计一个条件。
- 平行实验组是同一完整条件下记录数n>=2的组数，不是单条记录内部检测平行数。复用上面的完整键，不新建条件定义。
- 旧 `calculateParallelGroups()`基于日期窗口/手动groupId，不能表达本需求的完整条件口径；原功能及代码均不改变。仅新增概览的完整条件重复组计数。
- 平均产率使用既有assessment的保存结果单位；真实单位为%时值显示如6.66%，否则数值下独立小字显示mg-N·h⁻¹·cm⁻²或mg·h⁻¹·cm⁻²，不误补百分号。未知/不可比时不伪造值。

## UI变化及浏览器证据

- 2列×3行改为3列×2行；删除全部内部分割线，统一左对齐。卡片padding14→12px，cell padding10→4px，行间16px、列间8px。
- 第一行数值20→18px（缩10%）/920字重；第二行16px/760，标签11.5px、第二行标签600字重。单位10px次级文字。
- 393×852实测：旧卡254.42px，新全部材料169.22px（缩33.5%），单材料含单位184.72px（缩27.4%）；不强行截断单位以追求高度。
- 360/393/412px均保持三列，标签未溢出，document宽度不超过viewport。临时viewport已重置。
- 浏览器使用原有明确命名 `UI验收-A/B` 的本地合成记录；未新增/修改/删除实验记录。全部材料显示2材料/2条件，切换单材料显示相应性能、1实验、0重复组，并保留图表/真实记录/日历。有效=0是样本原有needsReview状态，不改变统计判定。
- 浏览器检查不是Android真机验收。本轮只更新Web/mobile构建，没有产出APK。

截图位于 `D:/GPT/projects/electrocatalysis-lab/outputs/ui-checks/contextual-overview-2026-09-30/`：

- `before-all-393.png`
- `after-all-393.png`
- `after-single-393.png`

## 修改文件

均位于 `D:/GPT/projects/electrocatalysis-lab/`：

- `src/features/insights/bestCondition.ts`：只导出现有完整键的只读访问函数，聚合/均值/排序算法不改。
- `src/viewmodels/insightsViewModel.ts`：根据mode组织六项指标，使用当前筛选记录计材料/条件/重复组，携带真实产率单位。
- `src/ui/pages/InsightsPage.tsx`：概览允许次级单位行，JSX不执行统计。
- `app/globals.css`：仅概览相关样式调整为三列两行、无divider及主辅字号。
- `src/tests/insightsViewModel.test.ts`：更新模式标签契约，新增六项统计回归。
- `src/tests/uiConsistency.test.tsx`：新增三列/无divider/第二行层级/单位展示约束。
- `docs/ui/INSIGHTS_PAGE_SPEC.md`：更新冻结概览规格。
- `docs/ui/UI_SPEC_AUDIT.md`：登记验收证据。
- `docs/INSIGHTS_CONTEXTUAL_OVERVIEW_REPORT_2026-09-30.md`：本报告。

## 新增测试

1. 3材料/10记录/8有效/2异常/6独立条件/最高40%，全部材料不输出平均FE/产率。
2. 三次同条件跨日期重复只计一个条件；CYC和反应物文本变化拆为不同条件。
3. 单材料六指标顺序、最高/平均FE与真实产率单位、两个重复完整条件组。
4. 日期/电解液/反应/材料筛选及trash共同作用后所有计数响应。
5. 保存产率单位为%时显示6.66%，而不是裸值或错误质量单位。
6. 混合保存单位保持现有不可比状态，性能指标“—”，重复条件计数不伪造统计。
7. UI三列、无分割线、第二行弱化及单位行契约。

## 完整质量门

| 命令 | 实际结果 |
|---|---|
| npm test | PASS：38文件/319测试 |
| npm run lint | PASS，exit 0 |
| npm run typecheck | PASS，exit 0 |
| npm run build | PASS，exit 0 |
| npm run build:mobile | PASS，exit 0 |
| git diff --check | PASS，exit 0 |

构建仍有既有大chunk、Web路由静态分类提示，本次并行构建另有插件耗时提示，均非错误。初次UI源码测试范围误截到其他模块，修正为准确概览CSS区间后全套通过。

未修改FE/产率公式、最佳条件选择、材料排序、有效/异常定义、旧平行建议逻辑、持久化字段、数据库/backup schema或版本号。未commit，未push。
