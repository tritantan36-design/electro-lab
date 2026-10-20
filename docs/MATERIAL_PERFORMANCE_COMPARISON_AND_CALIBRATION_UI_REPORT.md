# 标曲浓度单位右对齐与全部材料性能对比报告

2026-10-20 · 范围限定：局部 UI/交互与既有洞察数据复用。未升级版本、未重建/重签/晋升 APK、未迁移数据库、未改写科学计算。

## 0. 结论摘要

- 标曲「手动输入参数 → 基本信息 → 浓度单位」中，亚硝酸根的可选单位按钮原先按按钮自身内容宽度排版，未填满右侧值列；现与同行其他值统一右边缘对齐，长单位可换行且不覆盖标签。新建与编辑共用该行，同时受益。
- 洞察 → 全部材料新增独立「性能对比」卡：任选两个不同材料，共享数值电位轴与 FE 轴，两个系列分别使用项目新增的 `--series-a` / `--series-b` 稳定配色并附文字图例；A/B 历史记录左右独立展开，逐条保留同电位独立实验。
- 单材料核心分析图前「最佳电位 / FE / n」整行摘要已移除；原图、逐电位最佳 FE 列表、数据概览最高 FE 与其他独立数据卡保留。性能对比没有新增摘要行。
- 图表统计口径按现有源码如实沿用：每个电位显示该电位下的**最高完整条件均值**（同一完整条件内的保存结果按既有聚合取均值），不是“最高单次记录”，也不是跨电位平均。详见 3.2。
- 全部 98 个测试文件、1258 项测试通过；lint/typecheck 通过；Web/Mobile/Android Debug 验证见第 5 节。未连接 Android 真机/模拟器，真机验收未执行；未生成新 APK、未进入 Release/Stable 流程。
- 102 项发布保护文件 hash 全部未变；当前 Stable 1.0.62/vc63 与上一 Stable 1.0.61/vc62 的 APK SHA256 均与原权威一致。

## 1. 源码身份与工作区

- 基线提交：`a25ddc41ed7e06b10d0e7cd83961a2457803db8c`（`feat(export): add Chinese schema and channel-specific detected products`）。
- 分支：`main`，开工时工作区 clean（`git status --porcelain` 无输出）；相对 `origin/main` ahead 116。
- 本轮只修改：标曲共享字段、洞察页面/视图模型、洞察样式、相关测试、设计/标曲契约与新增报告；未改 `package.json`/锁文件、数据库 schema、FE/产率公式、事务/备份、XLSX 导出、版本或签名。
- 源码 digest 与最终提交在提交后核验，见第 7 节。

## 2. 标曲浓度单位行右对齐

### 2.1 根因（以实际渲染测量）

在 375px、亚硝酸根手动编辑页实测：右侧值列宽 184.84px，浓度单位按钮自身宽 72.86px、右边缘 232.02px，而「标曲类型」等值右边缘为 344px。原因是原生 `button` 即使 `display:flex` 仍按内容采用 shrink-to-fit 宽度，父级 `strong` 的 `text-align:right` 只影响行内内容，不能让按钮盒填满值列；按钮内部 `justify-content:flex-end` 因此只在自身 72.86px 内生效。

### 2.2 实施

- `CalibrationEditorSharedFields.tsx`：浓度单位值统一包在 `span` 中；亚硝酸根按钮内部也使用 `span`，让长单位在既有 `overflow-wrap:anywhere` 下换行；不支持单位的提示改为独立块级 `span`。
- `globals.css`：仅对 `.calibration-readonly-row > strong > .form-select-button` 设 `width:100%; max-width:100%; padding:0`，内部 `span` 允许自然换行；不支持提示使用既有 `--danger` 小字。未使用绝对定位、空格或新布局层。
- 未改变单位数组、选择 Sheet、`onChange`、保存字段、校验、计算公式或 XLSX 单位值；新建与编辑复用同一 `CalibrationUnitRow`。

### 2.3 验证

新增行为测试（`src/tests/calibrationBehaviorContract.test.ts`）：

- 新建/编辑 × 320/375/430px × 浅色/深色+1.25 字体缩放：浓度单位文本右边缘与「标曲类型」值右边缘、值列右边缘差值均 ≤ 0.5px；按钮宽度等于值列宽度；文本左边缘不越过标签右边缘；页面无横向溢出。
- 选择最长单位 `mg-NO₂⁻/L` 后保存：单位文本仍右对齐、不遮挡标签、320px 不溢出；保存结果 `concentrationUnit` 为所选值，名称/斜率与保存路径不变。

原有 21 项标曲契约（含 320/375/430 冻结矩阵、新建/编辑、单位 Sheet 焦点、非法单位拒绝）全部通过。

## 3. 全部材料「性能对比」

### 3.1 放置、候选与默认选择

- 仅在 `洞察 → 全部材料`（已选具体反应与时间范围）显示，追加在现有「核心分析」排序卡之后；不新建页面，不影响单材料模式。
- 候选材料与当前洞察页 `materialOptions` 一致（同一 `buildCatalystOptions`，排除回收站记录、按当前电解液条件过滤）；当前反应/时间范围内无记录的材料仍可被选中，但显示明确空态，提醒重选。
- 初始默认：按当前筛选下的最佳 FE 排序，A 取第一、B 取第二；不足两种有效材料时 B 为空。A/B 两个选择 Sheet 均排除对方当前材料，因此不会产生同名双曲线；切换后立即使用新材料的历史与曲线，不保留旧缓存。
- 选择状态、展开状态属于洞察页局部状态；切到单材料时模块不渲染，筛选变化时随既有 `resetInsightDetailState` 清空，不写入单材料筛选偏好。

### 3.2 统计口径（与现有单材料图一致，未另建公式）

现有单材料「核心分析」FE–电位图的实际口径是：

1. 先按**完整实验条件**（电位、反应、电解液/反应物条件、库伦量/时间等既有条件键）分组；
2. 同一完整条件内的多次保存记录，使用既有保存结果 `faradaicEfficiencyMean` 求均值与样本 SD；
3. 每个电位从这些完整条件组中取 **Mean FE 最高的一组** 作为该电位的一个绘图点；
4. 因此不是“最高单次记录”，也不是把不同电位/不同条件直接平均；原测试 `insightsBestCondition.test.ts` 已明确锁定“highest condition mean, not highest individual measurement”。

本次性能对比直接复用 `aggregateAmmoniaFeByPotential` 与相同的“每电位取最高条件均值”归约（`bestPointPerPotential`），只按材料分组，不修改 `insightsViewModel` 的既有单材料序列、FE 公式或记录保存结果。两个材料各自独立聚合，不互相平均、不合并记录；相同电位各自保留自己的点，不同电位使用实际数值坐标。

### 3.3 图表

- 同一 `ScatterChart`，`XAxis type="number"`（V）与 `YAxis type="number"`（%）共享；不同电位按真实数值间距绘制，非等间距电位不会被类别轴拉平。
- A 使用 `--series-a`（青绿），B 使用 `--series-b`（琥珀棕）；浅色/深色各自有覆盖值，均为可区分、色盲友好的双色组合。图例始终显示“材料 A · 名称 / 材料 B · 名称”，不依赖颜色单独传达身份。
- 每系列保留既有样本 SD 误差棒；单点/无 SD 时不画误差棒。缺失或非法电位/FE 不进入绘图点，绝不按 0 绘制。
- 图内文字与坐标沿用现有 `formatCompact`/`formatNumber` 和单材料图刻度格式；窄屏不裁切，长名称在图例/选择器中省略显示，并通过 `title` 与 `aria-label` 提供完整名称。

### 3.4 历史记录

- 图下并列两个轻量按钮：「材料 A · 历史记录」「材料 B · 历史记录」，带系列色点、名称、独立 `aria-expanded`/`aria-controls`；点击左侧只切换 A，右侧只切换 B，可同时展开。
- 历史按所属材料及当前反应/时间/电解液筛选读取 `lab.records` 中未删除的真实保存实验；每条显示电位、FE、实验日期、反应短名与电解液（未记录时明确“未记录电解液”）。同电位多次独立实验全部保留，不折叠、不跨 A/B 复用。
- 排序：电位数值升序（无效电位置后），同电位按创建时间升序，再按稳定记录 ID 升序；与单材料既有电位顺序一致。
- 点击记录行沿用 `openInsightRecord` 进入原实验详情；返回保持洞察筛选、滚动位置与已展开的 A/B 面板。
- 图表点与历史列表的差异在卡内文字明确说明：“图表每个电位显示最佳条件均值；历史逐条保留每次独立实验，同电位不合并”。

### 3.5 空态、删除/重命名与反应/产物一致性

- 材料不足两种：卡内显示“至少需要两种不同的有效材料”，不渲染选择器/图。
- 某材料无当前筛选记录：显示“没有实验记录，请重新选择”；有记录但无有效 FE/电位：显示“缺少有效 FE 或电位，未按 0 绘制曲线”；另一材料仍可单独绘图。
- 材料被删除/重命名后，选择会按当前 `materialOptions` 失效并回退到有效默认；历史/曲线只来自新名称的当前记录，不沿用旧内容。
- 产物维度：以当前反应模板的 `product` 为基准，同时读取每条记录 `parameterSnapshot.reactionTemplateProduct` / 快照模板产物；任一材料出现混合产物，或 A/B 产物集合不一致，显示“反应产物不一致”提示并停止合图，允许用户改选材料或调整反应。该检查只读既有快照字段，不推断、不改写记录。

### 3.6 单材料摘要删除

- 移除 `InsightsPage` 中的 `<InsightCoreSummary>` 挂载；单材料图前不再显示「最佳电位 -x.xx V / FE xx% · n=x」整行。
- 原 FE–电位散点图、每电位最佳 FE 展开列表、该电位全部实验、数据概览「最高 FE」及其他独立数据卡均保留。
- 旧 `InsightCoreSummary` 展示组件与既有单元测试暂留（未再被页面引用），避免在本轮未经授权删除历史测试覆盖；页面级测试已改为断言该行不存在。

## 4. 数据与科学边界

本轮未修改：FE/产率公式、检测平行与电解实验分层、记录保存/修订/事务、数据库 schema/迁移、备份恢复、XLSX 导出、标曲实际单位值、版本/签名/发布配置。性能对比只消费现有 `resultSummary`、`potentialV`、`experimentalConditions`、`parameterSnapshot` 与材料名。

## 5. 测试与验证

| 项目 | 结果 | 证据 |
| --- | --- | --- |
| 新增数据层测试 `materialComparison.test.ts` | 10/10 通过 | 见本轮测试日志 |
| 新增真实浏览器测试 `insightsMaterialComparison.test.ts` | 7/7 通过 | 截图见 `outputs/audits/material-comparison-calibration-20261020/visual-comparison/` |
| 标曲契约 `calibrationBehaviorContract.test.ts` | 21/21 通过（含新增 2 项） | 视觉证据见 `outputs/audits/material-comparison-calibration-20261020/visual-calibration/` |
| 全量测试（最终代码） | **98 文件 / 1258 测试通过** | npm 归档 `outputs/npm-logs/run-9LWle0-YaLOol`（MANIFEST SHA256 `eccc0d6e6b52ab7ff4ca436453c48dfa81d1c9c0f5ff149cc85920385c7c22d2`） |
| lint（最终代码） | 通过（无输出） | npm 归档 `outputs/npm-logs/run-hdjMWt-mbx77M`（MANIFEST SHA256 `aa0891cb3dbabf40b8c2412d85b55681f9e0310c98615a0450854c4579cb8a0a`） |
| typecheck（最终代码） | 通过（无输出） | npm 归档 `outputs/npm-logs/run-DnItdY-WEubCL`（MANIFEST SHA256 `b832c2bc4f232626edfbc6e1b1f1a6e28c25dd915880b7460ff79896a289f80a`） |
| Web build（最终代码） | 通过 | npm 归档 `outputs/npm-logs/run-sMbbyA-rcLipV`（MANIFEST SHA256 `6cf379cdbbea2c15c9efabd3ebedd5f6c51f7ce535785b635a3dce0d9347f133`） |
| Mobile build（最终代码） | 通过 | npm 归档 `outputs/npm-logs/run-OHs8ly-SZCHws`（MANIFEST SHA256 `aa67e7c6b9b42c8c7bd98cb5fdaa0ffddbc1c92c6089247dc3e70949a353702e`） |
| Android Debug（最终代码） | `BUILD SUCCESSFUL`（184 tasks；未安装/未运行） | npm 归档 `outputs/npm-logs/run-ymWdQk-RtlNjy`（MANIFEST SHA256 `b257945a8bc99930a07ed0bf922716512a535bbc0e8e318f4c5af4095734a509`） |

验证覆盖：320/375/430px、浅色/深色、1.25 字体缩放；A/B 同电位各自成点、非等间距电位数值轴比例、同电位 4 条独立历史全部保留、左/右独立展开与切换刷新、正确记录详情跳转与返回、长名称截断/完整可访问名、单材料、无有效 FE、产物不一致、FE=0、非法电位/FE、删除/重命名材料。

## 6. 保护文件与 Stable

- 以 `outputs/audits/xlsx-multi-product-20261020/AFTER.json#protected102` 为当前 102 项基线重新计算：**102/102 未变，0 mismatch**；回执 `outputs/audits/material-comparison-calibration-20261020/protection/PROTECTED_AFTER.json`。
- 当前 Local Stable 1.0.62/vc63 APK SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`，与 `docs/LOCAL_STABLE_AUTHORITY.json` 一致。
- 上一 Stable 1.0.61/vc62 APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，与权威一致。
- 未修改版本、签名、manifest、authority、发布索引或两版 APK；未重建、重签、晋升或推送。

## 7. 提交与源码身份

- 实现/测试/契约提交：`d4e5315695199787577bd628b84eb085a3706f22`（`feat(insights): add all-material performance comparison and align calibration units`）。
- 该提交工作树源码 digest：`6142f630c277e12ad46a42454af1c71e4a2c93b222a72ba046db0dc4cde5c02a`（`electrocatalysis-source-v2-lf`；docs/outputs 不进入 digest）。
- 提交后仅剩本报告未跟踪；本报告随后作为独立文档提交，最终 HEAD、clean 状态与保护复核记录见 `outputs/audits/material-comparison-calibration-20261020/POST_COMMIT.json`。
- 本轮没有新的 RC/Stable 身份；旧 exact APK 的人工验收结论不适用于本源码。

## 8. 未执行 / 明确边界

- **Android 真机/模拟器验收：未执行**（本机无已连接设备；页面级 Chromium 结果明确为非真机）。
- 新源码 Android Debug 安装运行、原生 Back/IME/安全区真机复核：未执行。
- 新 Release 构建、版本递进、签名轮换、Stable 晋升、tag/push/公开分发：未授权且未执行。
- fresh 安全审计、依赖审计、历史 APK 全库审计：本轮未重跑；依赖/安全边界未变，不宣称其新结论。
- 原生 Excel/Origin 打开、离线恢复：未执行。

## 9. 变更文件

- `src/ui/settings/calibration/CalibrationEditorSharedFields.tsx`
- `app/globals.css`
- `src/features/insights/materialComparison.ts`（新增）
- `src/ui/shared/MaterialComparisonPanel.tsx`（新增）
- `src/ui/pages/InsightsPage.tsx`
- `src/viewmodels/insightsViewModel.ts`
- `src/ui/shared/InsightCoreSummary.tsx`（仅标注不再挂载；页面引用已移除）
- `src/tests/materialComparison.test.ts`（新增）
- `src/tests/insightsMaterialComparison.test.ts`（新增）
- `src/tests/calibrationBehaviorContract.test.ts`
- `src/tests/phase7eWorkflow.test.ts`
- `src/tests/fixtures/product.tsx`
- `docs/DESIGN.md`
- `docs/CURRENT_CALIBRATION_UI_CONTRACT.md`
- `docs/MATERIAL_PERFORMANCE_COMPARISON_AND_CALIBRATION_UI_REPORT.md`（本报告）
