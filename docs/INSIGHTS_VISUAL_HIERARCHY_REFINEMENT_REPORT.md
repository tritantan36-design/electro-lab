# Insights 视觉层级收口报告

执行日期：2026-10-04（Asia/Shanghai）。起始基线：`4604879be5fc6b78d842012f60791faba5c34e88`，入口工作区干净。

## 修改范围与效果

- `src/ui/pages/InsightsPage.tsx`：全部材料核心标题移入现有MaterialPerformanceRanking卡片，去掉卡外intro；标题和排名共用一张普通卡，无嵌套卡、背景条或副说明。默认行仍卡片底色，展开才使用原accent-soft/8px圆角。材料截断、排名数字、FE右边界和真实记录跳转未改变。
- 单材料移除“各电位实验”标题，`src/ui/shared/InsightCoreSummary.tsx`移除完整coverage行（含“X个电位/暂无平行实验/平行组数”）；ViewModel仍产生同样coverage数据，只是不渲染，没有重算或替换副文案。最佳电位、FE/SD/n、图表及各电位条目保留。
- 最佳电位标签与FE摘要从11/12px提高至14px，字重650/600，muted色；主电位值保留19px/920为最大主值。摘要只保留一行核心数据，空间不足时原flex-wrap允许FE自然换行。摘要到图表10px，无coverage高度占位。
- 电位列表两侧统一14px/650：潜在值左对齐、最佳FE右对齐，Chevron仍16px muted。右区使用minmax(0,1fr)+16px固定箭头区域，保留原≥44px摘要命中区与二级13px层级，不改变8px高亮或二级去重复分隔线。
- 比较范围保持原grid固定左label区+弹性右区；标签13px/650 muted，右主/副行统一text-align:right，min-width:0/overflow-wrap保证窄屏自然换行。未引入absolute、负margin、硬编码横移或device-specific偏移。
- 新轻量共享 `src/ui/shared/InsightSectionTitle.tsx`：数据概览、单材料核心分析、全部材料核心分析、电解液对比均复用Level B标题16px/850/1.25，标题区域到内容12px。四者沿用同一卡片默认padding；不统一页面h1、对应实验h4、字段或辅助说明，不恢复已删除的原始实验/性能排名模块。
- `app/globals.css`仅增加/修改Insights相关展示规则，移除不再使用的core intro/coverage样式；无新配色、阴影、卡片或设计系统重构。

## 与既有反馈的兼容

用户提供文档第23节提及旧“平行样数量”展示，本轮遵守其“不要回退上一轮”目的以及10-03用户直接反馈，保持该行删除；不恢复旧字段。展开仍只有电位/电解液/库伦量/测试时间、轻线、对应实验（实际记录数），记录行日期时间+FE+箭头，其他条件入口删除、该电位全部实验范围保留。

没有改动计算、完整条件key/分组、最佳组Mean FE、SD/n/recordIds关联、电解液筛选与对比算法、数据库、备份、schema、导航或版本。现有所有相关统计/数据测试继续通过。

## 验证结果

| 门禁 | 结果 |
| --- | --- |
| npm test -- --reporter=dot | PASS，65文件 / 740测试 |
| npm run lint | PASS，exit 0 |
| npm run typecheck | PASS，exit 0 |
| npm run build | PASS，exit 0 |
| npm run build:mobile | PASS，经android:debug嵌套调用执行 |
| npm run android:debug | PASS，BUILD SUCCESSFUL（4秒），仅Debug编译 |
| git diff --check | PASS |

新增2项语义单元测试及1项真实Chromium视觉工作流，更新既有core summary测试。覆盖标题位于唯一排名卡内部、真实75/55/35排名值、同级标题shared class与computed style一致、单材料重复文案消失但最佳值/FE/n和图表/列表仍存在、比较范围左右语义和右对齐、电位两侧字号/字重一致。
首次全量运行739通过/1失败：新增浏览器测试用exact accessible name匹配材料按钮，但按钮还包含实验数量/最近日期，导致超时；只修正选择器为完整材料名匹配，未延长timeout、跳过测试或改产品逻辑。重跑740全部通过。

视觉核对为本地独立合成fixture，不是用户真实实验，不写真实数据库：全部材料/单材料、3电位/1电位、长材料名/长配方、全部时间与近12个月、多电解液/多记录、320px浅深色、目标文本130%字体缩放。页面scrollWidth不超过320px，比较范围左右不重叠，长材料名继续原截断规则、范围说明自然换行。

截图（outputs下，未提交）：

- `insights-hierarchy-single-light-320.png`
- `insights-hierarchy-single-dark-320.png`
- `insights-hierarchy-all-materials-320.png`
- `insights-hierarchy-long-name-scaled-320.png`

Android Debug编译不等于设备验收；本轮Android真实系统字体缩放、触摸及真机视觉尚未验证。Web分包体积、Gradle flatDir/deprecation为现有提示，未借本轮扩展治理/依赖范围。

## 文档、版本与发布

同步DESIGN、GLOBAL_UI_SPEC、INSIGHTS_PAGE_SPEC、UI_SPEC_AUDIT、CURRENT_DOCUMENTATION_INDEX，明确本轮覆盖旧标题/coverage展示约定；此前历史验收报告不改写。
版本仍1.0.59/vc60；没有构建Release、生成验收APK副本、更新Local Stable archive、修改security exception、签名/新RSA key、commit/tag/push或公开发布。
原local Stable authority APK重新计算SHA256仍为：`18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`。旧artifact的device acceptance不延伸至本轮源码/Debug输出；offline recovery仍PENDING / NOT VERIFIED。
