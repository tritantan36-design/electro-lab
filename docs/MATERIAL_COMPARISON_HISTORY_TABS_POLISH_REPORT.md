# Material Comparison History Tabs & FE Chart Polish

2026-10-20 · 限定UI跟进；不是Release或Stable晋升。

## 范围与实现

基线提交 `89ae18c56f2cda15f27434e4365c37d43922e4a7`，开始时worktree/index clean。执行Owner附文的历史Tabs精简，并纳入本轮追加的双FE图尺寸/留白优化。旧实现与验证报告保留，不改写历史结果。

| 部分 | 修改前 | 当前 |
| --- | --- | --- |
| 对比图下 | 常驻说明 + A/B两个独立历史展开卡 | 无常驻说明；一个等宽双Tab、一个详情面板 |
| Tab标签 | 材料A/B、历史记录等前后缀 | 实际材料名、小色点；省略长名，title/可访问名称保留全名 |
| 历史 | 简化实验行 | 复用单材料逐电位详情、最佳条件、对应实验与该电位全部实验 |
| 两张FE图 | 卡片padding18/16px、图高218/236px、Y轴固定60px | padding16px、共享响应式图高254–286px、自动Y轴宽度与非零边界余量 |

`src/ui/shared/InsightPotentialDetails.tsx`抽出原`ExperimentRows`、`ExpandedConditionRows`及逐电位展示；`InsightsPage.tsx`和`MaterialComparisonPanel.tsx`复用同一组件。保存电位/参比、电解液、不同库伦量/时间逐项原样显示；未创建第二套详情页、计算公式或存储逻辑。

`materialComparison.ts`仅补充已有最佳点对应的条件/原记录展示模型。仍调用既有完整条件聚合；50/0组均值25不能胜过36/40组均值38。“对应实验”仅最佳组；“该电位全部实验”包含非最佳组和缺FE记录，不跨材料合并。重命名/删除后的材料模型不保留旧名称数据。

展开状态绑定比较模型身份、A/B组合和当前Tab；筛选、数据或选材变化同步失效。Tab切换重建材料详情DOM，避免原生details延迟toggle事件串用节点；方向键/Home/End、roving tabindex、aria-selected/controls/labelledby和焦点均有真实浏览器测试。记录详情使用原ID与原导航，返回同一筛选/Tab/展开上下文。

`FePotentialChart.tsx`仅共享呈现：原mean/sd/points直接传入，不计算FE或修改聚合；数值X轴、误差棒与Tooltip保留。margin为left2/right12/top12/bottom6，不设全0；X/Y轴另留8px/7px点安全区。X刻度简写至最多3位小数，单位统一标注“电位 / V”；仅改变显示，不舍入底层电位。Y轴按实际刻度自动宽度。

## 真实浏览器测量

证据目录：`outputs/audits/material-comparison-history-tabs-20261020/`。`CHART_MEASURE_BEFORE.json`为修改图表前真实几何；`CHART_MEASURE_AFTER.json`为修改后。轴节点本身包含零宽度线，实际绘图区取cartesian-grid边界，不能把axis线宽误当分配宽度。

| 屏宽 | 核心绘图区宽：前→后 | 对比绘图区宽：前→后 | 核心绘图区高：前→后 | 对比绘图区高：前→后 |
| --- | --- | --- | --- | --- |
| 320 | 190→214px | 192→214px | 172→196px | 194→196px |
| 375 | 245→269px | 247→269px | 172→196px | 194→196px |
| 430 | 292→316px | 294→316px | 172→217px | 194→217px |

这是同一fixture的实际CSS/SVG测量，不宣称所有数据集都有固定增幅；长Y标签与125%字号会让auto轴适度变宽。测试另用零FE、高边界FE、带符号电位、多组误差棒和长材料名验证320/375/430px、深浅主题、100%/125%字号。`visuals/chart-geometry.json`保存24组几何及原始标签/点/误差棒边界；截图保留供复核。两材料共电位及不等间距比例、Tooltip值、数据点数量均断言，不以“能渲染”替代数值正确性。

## 验证记录

定向首轮及修复中的失败日志完整保留：

- `TARGETED_01.log`：新增测试误将折叠的隐藏记录计入可见最佳组；浏览器动态import被Vitest SSR改写。修正定位为可见行和注入方式，未放宽统计断言。
- `TARGETED_02.log`：抓到真实原生details节点复用的Tab状态竞态，已按材料重建面板；另一个失败因测试直接改DB、绕过App已有refresh链而不更新UI，改用真实详情删除路径。重命名有现有模型级回归，不声称App提供不存在的实时DB订阅。
- `TARGETED_03.log`：9项浏览器回归PASS。
- `TYPECHECK_02.log`：误用`npm typecheck`命令失败；原日志保留，改为受管`npm run typecheck`后PASS。
- `TARGETED_04.log`：5文件35测试PASS，含24组双图布局/Tooltip检查；所有原始日志由受管npm入口独立归档。

- `TYPECHECK_FINAL.log`保留新增测试诊断对象重复`width`字段的TS2783；改为`viewportWidth`，断言未删除。截图复核后增加滚动定位、底部实际命中检查、Y刻度不重叠及误差棒非空断言，避免固定导航遮住截图坐标。

| 最终门禁 | 真实结果 / 证据 |
| --- | --- |
| canonical full（原maxWorkers=2、原timeout、零skip） | 98文件1263测试PASS；`FULL_FINAL.log`，此前`FULL_01.log`也PASS |
| 定向组件/数据/真实浏览器 | 5文件35测试PASS；`TARGETED_04.log`；增强截图断言后再次包含在最终full PASS中 |
| lint / typecheck | PASS；`LINT_FINAL.log`、`TYPECHECK_04.log` |
| Web生产构建 | PASS；`WEB_BUILD.log` |
| Mobile + Capacitor sync + Android Debug | PASS；`ANDROID_DEBUG.log`含完整Mobile构建及Gradle BUILD SUCCESSFUL |
| 当前文档维护回归/入口检查 | 10测试PASS，当前入口/身份/历史快照检查PASS |
| diff whitespace | `git diff --check` PASS；精确staged后再次检查 |
| 102项/两版Stable/authority/generation | `BEFORE.json`、`AFTER_SOURCE.json`、`AFTER_BUILD.json`全部PASS；提交后另存`POST_COMMIT.json` |
| npm保留日志原字节/Hash | `EVIDENCE_VERIFICATION.json`逐一验证15次运行的manifest Hash及全部归档文件字节数/Hash；包含失败运行，没有覆盖失败日志 |

最终可执行源码digest为 `db2d2e9651f3cb2810bcfad608c926b7a93393dc2b56d3ba123eb30ccca3c52b`（`electrocatalysis-source-v2-lf`）。构建是在基线HEAD + 本轮未提交diff上进行，provenance如实记录`gitDirty=true`及这个源码digest，不伪装clean RC。最终精确提交/clean状态由`POST_COMMIT.json`绑定；未额外重建或包装为Release。Android本地产物仅编译验证，未运行`apk:debug` collector，不替换既有LATEST_DEBUG或Stable入口。

## 保护与未执行项

首次旧通用保护脚本因基线过旧拒绝：LATEST_DEBUG期望a6c78e…，实为5f34d9…；只读追溯到前轮已授权Debug交付receipt `outputs/audits/material-comparison-calibration-20261020/protection/PROTECTED_AFTER_APK.json`，明确记录当时更新4个派生交付索引。未恢复/改写任何索引或旧receipt。新检查将原98不可变文件与该既有receipt中的4个当前索引逐一核验；`BEFORE.json`确认102项、authority/generation及两版原包均有效。本轮不收录或发布APK、不更新delivery generation。

Current Stable仍1.0.62/vc63，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；Previous仍1.0.61/vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。未重建/重签原Stable、改版本、tag、push或公开分发。

科学计算、数据库/schema、保存数据、XLSX、依赖/lock/security policy和签名均未修改。新源码真机验收PENDING；本轮未做新Release、fresh安全或远程Linux CI。Offline recovery保持PENDING / NOT VERIFIED；原2份2107bytes日志缺件仍RETENTION FAIL；17项历史二进制缺件不变。Chromium与Android Debug构建不替代真机验收，也不继承旧Stable验收。
