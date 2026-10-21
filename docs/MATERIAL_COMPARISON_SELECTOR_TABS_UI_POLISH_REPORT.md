# 性能对比选材卡与历史Tab精修

2026-10-20 开工，2026-10-21 收尾 · 仅局部UI。基线`b3c385ca2892ca867c411c18701e6ec25e048748`，开工worktree/index clean；源码digest `dcfd9fa55c99a5936c84cf068c002c97c6a2dd89628cb530d975c222a08e4ecc`。

## 1. 执行结论与暂停边界

上方选材卡/下方历史Tab精修已实施，独立图例删除子项按Owner文档Stop条件暂停，不宣称全部目标完成。未修改Tooltip或图表逻辑来绕过范围约束。

删除前隔离真实浏览器实测：`TOOLTIP_BEFORE.txt`记录B材料点显示`环己酮肟 FE : 55%电位 : -1.2`，没有材料名称；现有独立DOM图例显示A/B全名。图例没有点击/切换事件，但仍补充显式系列身份。文档既要求Tooltip仍能明确材料名，又禁止修改Tooltip；本轮保留图例与原可访问标签，不静默降低辨识。以后如Owner授权仅补Tooltip材料名，可单独完成该删除，不需要动科学计算。

## 2. 测量与局部实现

证据根：`outputs/audits/material-comparison-controls-polish-20261020/`；BEFORE/AFTER测量及截图各存一份独立`comparison-controls-measure/run-*`并带原字节manifest/hash，不复写旧审计目录。

实际旧选材卡只有56px，并非过大的76–88px；主要冗余是独占列的色点/箭头挤掉名称宽度。故不把文档参考高度当作新固定高度：

| 项目 | 修改前 | 修改后 |
| --- | --- | --- |
| 短名称选材卡 | 56px | 52px min-height |
| 320px名称宽度 | 64px | 105px |
| 375px名称宽度 | 91.5px | 132.5px |
| 430px名称宽度 | 115px | 156px |
| 名称显示 | 单行省略 | 最多两行，超出省略；原名/aria/title不截断 |
| 同一长混合名称选材卡 | 56px、只能一行 | 约68.09px，自然撑高 |
| 历史Tab条（短名称） | 52px | 50px |
| 历史Tab条（双行名称） | 52px、只能一行 | 约55.09px，自然撑高 |
| Tab未选中 | `--muted`，与disabled近似 | `--text`、650字重，测量对比度≥4.5；选中800字重/表面/边框 |

`MaterialComparisonPanel.tsx`仅将顶部色点移入A/B标签行，底部去重复色点；布局CSS把名称放到横跨两列的独立行，箭头右上。保留整按钮点击、原Sheet、aria-label/aria-selected/controls、键盘、Back和历史重置/返回链。无绝对定位、固定height、硬编码空格、!important、新状态或持久化。

原图例保持不变；`FePotentialChart.tsx`、`InsightsPage.tsx`、共享逐电位/详情组件、材料模型、统计/参比门及工具链源文件逐字节固定。没有新图卡、坐标/Tooltip/mean/SD/count/误差棒/原始记录修改。

## 3. 测试策略与失败证据

先补真实样式与交互断言，再替代旧“底部色点存在”的检查：顶部色点与图例/实际A/B散点颜色同源，底部不重复装饰；没有删除数值或统计断言。

- `RED_BROWSER.log`：新增双行断言在原UI下失败（lineClamp为none），原12项浏览器回归通过。
- `TARGETED_01.log`、`TARGETED_02.log`：新测试用“DOM最后一个circle=B”定位，换材料后Recharts系列DOM顺序变化，读到A点。尝试分离合成FE后仍可复现，排除了单纯像素重叠解释；原日志保留。
- `TARGETED_03.log`：新增颜色顺序断言进一步确认DOM不保持A/B顺序。
- 修正测试按稳定`fill=var(--series-a/b)`标识定位，不改图表、不放宽数值预期，并等待Tooltip内容真实更新，而非仅等待旧气泡可见。
- `TARGETED_04.log`：3文件35项PASS。新增布局测试包含中文、无断点英文、混合名的3种配对×浅深主题×100%/125%字号×320/375/430px，共36组布局；覆盖两侧名称两行、无横向溢出、≥44px触控、可访问全名、未选中对比度、系列色、全按钮选材/同名禁选、Tab只切历史不改曲线、B点Tooltip精确数值。原筛选、删除、重命名模型、详情/返回、未入图记录、参比负例均保留。

- `SHEET_READABILITY_RED.log`：加强实际文本边界检查后发现选择浮层的无断点英文名溢出。只为材料选择Sheet增加局部class与`overflow-wrap:anywhere`，没有修改全局Sheet；最终检查在320px/125%字号下读取完整名称并核对边界。
- `TARGETED_COMPLETE.log`：最后加强版专项3文件35项PASS。`FULL_FINAL.log`：canonical full 99文件1276测试PASS，零skip，120.07s；未增加timeout或降低断言。
- `LINT_CLOSEOUT.log`、`TYPECHECK_CLOSEOUT.log`、`WEB_BUILD.log`、`ANDROID_DEBUG.log`全部PASS；Android命令包含Mobile构建与同步，Gradle BUILD SUCCESSFUL。文档维护10项PASS、当前导航检查PASS。构建提示的现有Gradle弃用警告不等于零警告结论。

最终可执行源码digest：`3fd2ca87c6e90799eff16046b24b97f098982fb432a16241f6d9f1bd3128ed50`（`electrocatalysis-source-v2-lf`）。Mobile provenance如实记录基线HEAD加本轮dirty差异，不伪称clean RC；提交后核对同一源码digest，不重建APK。只是Android Debug构建验证，未收录新APK/覆盖LATEST_DEBUG，也不是人工真机PASS。

原字节日志归档、manifest及每个归档文件的bytes/SHA256均校验；失败日志保留，不写成通过。最终全量npm归档manifest SHA256：`4316f863fa329785c662434104c9ac9e9bd5908d7dce2acd6f700b3db6429ec8`。最终浏览器截图/36组几何数据：`outputs/test-evidence/material-comparison/run-d798HM/`；前后测量分别为`comparison-controls-measure/run-yM5jp2`和`run-cSInJ7`。截图为诊断证据，不是像素契约；局部截屏受固定底栏/截图自动滚动影响，不据此宣称全页面无覆盖。

最终receipt位于本轮证据根的`AFTER_BUILD.json`、`FINAL_EVIDENCE.json`、`POST_COMMIT.json`及`POST_COMMIT_EVIDENCE.json`；后两项仅在实际提交后产生，包含Git身份、保护hash及原字节复核。精确提交9个实现/测试/文档文件，不暂存outputs或历史发布凭证。

## 4. 保护与未执行项

当前102保护基线来自上一轮已授权Debug验收APK收录后的`material-comparison-acceptance-apk-20261020/AFTER.json`，不使用收录前旧索引Hash误报/覆盖当前交付。现有Stable验证器核验两版原归档签名/Hash及authority/generation一致性。本轮不收录Debug，不更新交付索引。

Current仍1.0.62/vc63，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；Previous仍1.0.61/vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。

无版本递增、Stable重建/重签/晋升、Release、tag/push或公开分发；科学计算、数据库、备份、XLSX、标曲、依赖/两锁、安全策略/签名与发布流程不变。新源码真机、独立fresh安全/完整Release、远程Linux CI不在本轮认证；Offline recovery保持PENDING / NOT VERIFIED，原2份2107bytes日志RETENTION FAIL与17项历史二进制缺件不变。
