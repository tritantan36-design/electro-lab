# Insights 展开实验内容 UI 精简报告

## 2026-10-03 真机反馈修复补充

用户反馈截图对应前次Debug验收包。本次仅在原UI变更上追加四项修复：三个展开入口共用条件组件全部移除“平行样数量”行及其UI prop；底层统计n/SD/recordIds未改。两种二级入口添加 `insight-secondary-disclosure`，摘要与一级同为8px圆角，字号13px（原默认正文继承16px），不缩小触摸区域；仅二级摘要下记录列表取消顶部线及对应margin/padding，一级条件分割线及记录间divider保留。

单元测试更新为四字段且无数量行，仍验证原完整条件组n=2、同电位全部4条；浏览器新增二级computed style圆角8px/字号13px/顶部线0px与一级线1px断言，原真实recordId/返回保留/全部4条回归不变。截图：`outputs/insights-expanded-ui-secondary-320.png`。

本补充覆盖以下首次执行时的平行样数量展示约定；原报告证据保留，不代表本次新增源码已获真机PASS。前次APK不被重新命名或覆盖；本轮未另构建APK、未修改版本或发布authority。

本次验证：65文件/737测试、lint、typecheck、build:mobile与git diff --check均PASS；320px二级展开截图已核对。未重新执行Web/Android构建，以下完整工程门为前次执行证据，不冒充本次构建。新UI仍待真机验收。

执行日期：2026-10-03（Asia/Shanghai）。起始基线：`13bb37b453662cb7f3d3295d711fae2cbdb24ba1`，入口工作区干净。

## 范围与实现

仅修改洞察分析项展开区域的展示，不修改科学计算、统计、分组、排序、筛选、schema、版本或导航规则。

- `src/ui/pages/InsightsPage.tsx`：材料排名、各电位、电解液对比共用轻量 `ExpandedConditionRows`；固定电位、电解液、库伦量、测试时间、平行样数量。复用原条件行的电位 formatter 与完整电解液快照，不裁剪配方；右侧值保持较高字重及右对齐。
- 库伦量/测试时间直接读取当前组 recordIds 对应保存记录的 chargeC/durationSeconds，复用 formatCompact 和 C/s 单位；缺失/非有限/非正值显示 `—`，不由 snapshot、时间戳、电流反推。恒时间组的实测电荷、恒电荷组的实测时间可能不同，逐个列出不同保存值，以 ` / ` 分隔；不平均、不挑最高 FE 的单条值、不回填。
- 移除展开内容中重复的 `Mean FE · n=...`，隐藏体积、面积及辅助模式行；底层字段和条件键保持原样。顶部最佳 FE/Mean/SD/n 摘要与电解液比较说明仍保留原语义，不属于本轮删除的重复展开行。
- 平行样数量分别直接来自原 best.count / item.replicateCount / row.n；不是该电位总数，也不是检测重复数。
- `app/globals.css`：仅 Insights 分析摘要覆盖8px微圆角；保留原展开高亮 token，无新增背景、阴影或描边。条件之后8px间距、1px var(--line) 分割线、2px内距，再展示13px/650 muted“对应实验（实际列表数量）”，无新卡片。
- ExperimentRows 去掉 potentialLabel 的可见电压，仅保留日期时间、FE、ChevronRight；三列 `minmax(0, 1fr) auto 18px`，仍48px最低点击高度，记录ID、回调及详情返回不变。
- 删除“其他条件”及其占位UI，底层 otherConditions 仍正常产生。“该电位全部实验”继续使用原 allRecords（原条件：数量超过最佳组时显示），位于组内实验列表之后，未替换成最佳组 recordIds。

## 统计和数据语义核对

未修改 `features/insights`、`viewmodels/insightsViewModel.ts`、`statistics`、计算引擎、数据仓库或任何 schema。
完整条件分组、最高组 Mean FE 选择、sample SD、n=1 的 sd=null、filter-before-grouping 及电解液代表组算法均沿用现有代码。

验收合成数据：同材料 -1.2V 有 KOH/NaOH 两个独立完整条件组，最佳NaOH组n=2、对应c/d两条、同电位全部a/b/c/d四条；新增 -1.3V 长电解液组n=1且缺库伦量/时间。分组n与跳转列表数量未混用，未发现本轮样本存在组内ID缺失导致数量不一致。未来若源数据确有缺失，列表数仍取实际记录，不伪造记录补齐n。

## 验证

| 门禁 | 实际结果 |
| --- | --- |
| npm test -- --reporter=dot | PASS，65文件 / 737测试 |
| npm run lint | PASS，exit 0 |
| npm run typecheck | PASS，exit 0 |
| npm run build | PASS，exit 0 |
| npm run build:mobile | PASS，exit 0 |
| npm run android:debug | PASS，BUILD SUCCESSFUL，43秒；只构建Debug |
| git diff --check | PASS |

首次测试在沙箱临时目录rename时报EPERM、Web构建在依赖realpath时报EPERM、Debug构建在Gradle缓存锁处权限失败；正常本地权限重跑均通过。不降低门禁、不改工具链。测试初次有效运行发现两处新测试断言问题：HTML的SVG属性含n=导致误判、全body zoom模拟造成已有外壳溢出；改为检查可见文本、仅目标字段/记录字体放大130%，最终全部通过。

新增5项结构/缺失/不同测得电荷/记录行/排名单元回归，新增1项真实Chromium窄屏工作流；已有工作流同步移除“其他条件”测试，继续验证真实ID跳详情、返回保留筛选/展开及全部实验4条。现有科学统计回归全部通过。

320px、目标字体130%、浅/深色检查：长电解液完整多行，页面不横向溢出；日期/FE/箭头不重叠，记录命中区≥48px；n=1与n=2、库伦量/时间存在及缺失、多电位/同电位多完整条件/同条件多记录均覆盖。截图位于 `outputs/insights-expanded-ui-light-320.png`、`outputs/insights-expanded-ui-dark-320.png`、`outputs/insights-expanded-ui-n2-320.png`。截图为本地合成样本，非真实实验或Android真机验收。Android设备字体缩放及真实触摸未在本轮真机验证。

构建仍有既有Web分包体积、Gradle flatDir/deprecation提示；不扩大本轮范围处理。

## 文档与发布边界

同步 `docs/DESIGN.md`、`docs/ui/GLOBAL_UI_SPEC.md`、`docs/ui/INSIGHTS_PAGE_SPEC.md`、`docs/ui/UI_SPEC_AUDIT.md`、`docs/CURRENT_DOCUMENTATION_INDEX.md`，明确本次授权覆盖旧展开层级。
测试修改：`src/tests/insightsExpandedUi.test.tsx`、`src/tests/phase7eWorkflow.test.ts`、`src/tests/uiConsistency.test.tsx`、`src/tests/fixtures/product.tsx`；fixture新增仅在expandedUi查询参数下启用，不接触真实数据库。

APP_VERSION=1.0.59 / APP_VERSION_CODE=60未修改。没有生成Release APK、副本、重签名、启用新key、修改security exception、commit、tag或push。
仅Debug编译输出为 `android/app/build/outputs/apk/debug/app-debug.apk`，不是已验收Stable artifact，也不作为覆盖升级发布包。

此前Phase 8C人工验收及本地Stable authority继续只对应原exact artifact SHA256：
`18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`。
本轮重新核对本地归档APK哈希仍一致，不改原manifest/归档。当前工作区有新的UI开发变更，不能将旧artifact的DEVICE ACCEPTANCE PASS延伸到本轮源码或Debug包。offline recovery仍PENDING / NOT VERIFIED，未新增公开/不可变Stable发布资格。
