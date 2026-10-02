# Phase 7A 数据与事务硬化报告

日期：2026-10-01（Asia/Shanghai）
项目：D:\GPT\projects\electrocatalysis-lab  # Phase 7B｜Codex 修复提示词
## 科学统计与标曲参数契约：A04 + A05 + A13 + A11

项目路径：

```text
D:\GPT\projects\electrocatalysis-lab
```

审计依据：

```text
docs/WHOLE_APP_AUDIT_2026-09-30.md
docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md
```

Phase 7A 已完成并关闭：

```text
A01 CLOSED
A02 CLOSED
A03 CLOSED
```

本阶段只处理：

```text
A04 — 单材料 Insights 跨完整条件混算 Mean / SD / n
A05 — Oxime 显式选曲与实际计算对象不一致；稀释倍数 UI / 计算契约不一致
A13 — 无可用标曲时静默回退内置曲线
A11 — Insights 日历日期存在 UTC / 本地时区错位
```

---

# 0. 本阶段总目标

Phase 7B 的核心不是 UI 微调，而是：

> 让页面展示的统计结果、用户显式选择的标曲、缺失标曲时的行为、日期分组，与底层实际业务语义完全一致。

优先级：

```text
科学统计语义
>
显式用户选择
>
缺失状态诚实表达
>
日期边界一致
>
最小 UI 适配
>
代码整洁
```

禁止：

```text
修改数据库 schema
修改 backup schema / version
修改 APP_VERSION / versionCode
修改 Android Safe Area / Back
升级依赖
npm audit fix
大规模 UI 重构
重写 Insights 整体架构
重写全部标曲生命周期
commit
push
tag
release
```

---

# Part A｜A04 — 单材料 Insights 统计语义统一

## 1. 审计确认的问题

当前单材料模式中：

```text
同一材料
同一电位
不同完整实验条件
```

仍可能被聚合为：

```text
Mean FE ± SD
n = 同电位所有记录数
```

例如：

```text
KOH，FE = 20
NaOH，FE = 80
同一电位
```

当前单材料可能显示：

```text
FE 50.00% ± 42.43% · n=2
```

但数据覆盖同时显示：

```text
暂无平行实验
```

因为“平行实验组”使用的是完整条件分组。

这说明：

```text
图表 / 最佳电位
```

与：

```text
平行实验组
```

使用了不同统计口径。

---

## 2. 修复原则

必须统一：

> 只有完整实验条件一致的记录，才允许作为同一组平行实验计算 Mean / SD / n。

优先复用当前已有：

```text
getCompleteConditionKey
```

或等价 helper。

不要重新定义第二套条件 key。

---

## 3. 单材料趋势图

推荐流程：

```text
当前筛选范围
→ 按完整实验条件分组
→ 组内平行实验计算 Mean / SD / n
→ 生成趋势点
```

如果同一电位下存在多个完整条件：

### 优先方案

```text
允许同一 x 电位出现多个独立条件点
```

每个点代表一个完整条件组。

### 如果现有图表无法稳定支持相同 x 的多个点

允许：

```text
每个电位
→ 从完整条件组中选择 Mean FE 最高的条件
→ 作为该电位的代表点
```

但必须在实现和报告中明确说明。

禁止：

```text
不同完整条件直接合并平均
```

---

## 4. 禁止混合的条件

至少不能把以下不同条件视为平行实验：

```text
不同电解液
不同 CYC / 反应物浓度
不同电位
不同 reference
不同电极面积
不同电解液体积
不同 test mode
恒时间 vs 恒库伦
不同 duration
不同 charge
```

以当前 complete-condition key 为准。

---

## 5. 最佳电位

最佳电位必须基于：

```text
完整条件组 Mean FE
```

推荐：

```text
所有完整条件组
→ 组内 Mean FE
→ 选择最高 Mean FE 的条件组
→ 该组所在电位 = 最佳电位
```

这样与全部材料的“最佳完整条件”语义一致。

---

## 6. 核心分析

继续保留当前紧凑 UI：

```text
最佳电位  -1.30 V    FE 11.47% ± 3.88% · n=2
3 个电位 · 1 组平行实验

[趋势图]
```

但：

```text
FE / SD / n
```

必须来自最佳完整条件组。

n=1 时：

```text
不显示 SD
```

不得出现：

```text
± 0
```

---

## 7. 数据覆盖

继续定义：

```text
X 个电位
→ 当前筛选范围内唯一电位数量

Y 组平行实验
→ 完整条件一致且 n >= 2 的条件组数量
```

两者可以不同。

---

## 8. recordIds

如果趋势点保留：

```text
recordIds
```

必须只包含该完整条件组真实记录。

禁止：

```text
Mean 来自一组
recordIds 却包含同电位所有不同条件记录
```

---

## 9. 电解液对比模块

审计同时指出电解液对比可能只按：

```text
电位 + 电解液
```

聚合。

请审计其中：

```text
n
SD
“平行”
```

是否同样跨 duration / mode / control quantity 等完整条件。

如果是同根因：

```text
一起修复
```

但不要扩成整个 Insights UI 重构。

---

## 10. A04 测试

至少覆盖：

```text
同材料 + 同电位 + 不同电解液
同材料 + 同电位 + 不同 CYC
同材料 + 同电位 + 不同 mode
同完整条件 n=2
同电位存在两个完整条件组
用户显式 electrolyte filter
不同 duration
不同 charge
constant-time vs constant-charge
最佳电位基于完整条件组
parallel group count
recordIds 与点一致
```

---

# Part B｜A05 — Oxime 显式选曲与实际计算绑定

## 11. 审计确认的问题

当前高级参数允许用户选择具体 Oxime 标曲。

但实际路径可能：

```text
selectedCurveId
→ 只识别它属于 1.35 / 1.95 ppm
→ 再取该 peak 的 current curve
```

因此：

```text
用户选 curve B
```

实际计算可能仍使用：

```text
curve A
```

这是显式选择与实际计算对象不一致。

---

## 12. 必须区分两种语义

### A. 只选择峰位

```text
1.35 ppm
1.95 ppm
```

语义：

> 使用该峰位当前有效标曲。

### B. 显式选择具体 curve ID

语义：

> 本次计算必须使用这条具体 curve 对象。

不能把 B 降级成 A。

---

## 13. 显式 curve ID

如果当前 UI 保存：

```text
selectedCurveId
```

则：

```text
预览
最终计算
保存快照
```

都必须使用 exact selected curve。

不要再通过：

```text
resolveSelectedOximeNmrPeak(...)
```

后重新取 current curve 覆盖掉显式选择。

---

## 14. peak-only 模式

如果用户只切换：

```text
1.35 / 1.95 ppm
```

而没有显式选择具体历史 curve：

可以继续：

```text
peak
→ 该 peak 的 current curve
```

---

## 15. 保存快照

新保存实验必须保证：

```text
curve ID
slope
intercept
R² / metadata
peak
```

与真正计算使用的 curve 一致。

核心要求：

> 预览、计算、保存快照必须指向同一条曲线。

---

## 16. 历史记录

禁止：

```text
批量重算历史实验
```

只修复：

```text
当前 / 新计算
```

---

## 17. Oxime dilutionFactor

审计确认：

```text
Oxime UI 可编辑 dilutionFactor
```

但公式当前不使用该参数。

本阶段不要为了让 UI “有效”而直接把 dilutionFactor 乘入公式。

默认处理：

```text
公式不改
UI 契约改
```

优先：

```text
Oxime 下隐藏 dilutionFactor
```

或改成：

```text
只读说明：该反应不使用此参数
```

以现有 UI 风格为准。

---

## 18. A05 测试

至少覆盖：

```text
同 peak 有 curve A / B，显式选择 B 后结果来自 B
保存 snapshot curveId = B
peak-only 1.35 使用当前 1.35 curve
peak-only 1.95 使用当前 1.95 curve
Oxime dilution UI 不再可编辑无效参数
Oxime 公式数值保持未修改
```

---

# Part C｜A13 — 无可用标曲时禁止静默 fallback

## 19. 审计确认的问题

当前可能出现：

```text
设置页显示“暂无当前标曲”
```

但计算层仍：

```text
fallback 到内置曲线
```

于是 UI 与实际行为矛盾。

---

## 20. 修复原则

必须区分：

```text
首次 seed / 合法 legacy 初始化
```

和：

```text
当前业务状态真正没有可用标曲
```

后者不能静默继续计算。

---

## 21. 缺标曲状态

建议返回明确业务状态，例如：

```text
NO_ACTIVE_CALIBRATION
```

或当前项目已有等价错误模型。

UI 应：

```text
阻止本次计算
提示先设置 / 启用当前标曲
```

---

## 22. 禁止静默 fallback

正常业务路径中：

```text
defaultCurveForType()
```

不得在“无 current / active curve”时偷偷返回隐藏内置曲线，让计算继续。

---

## 23. 首次启动不受影响

Phase 7A 已确保显式 seed。

首次安装：

```text
默认曲线正常存在
```

因此 A13 不是删除默认曲线，而是：

> 当系统真实处于“没有可用标曲”状态时，诚实返回缺失状态。

---

## 24. 各检测类型统一

至少检查：

```text
NH3
NO2-
Oxime 1.35
Oxime 1.95
附加 NH3（如适用）
```

不能出现：

```text
主产物阻止计算
副产物却静默 fallback
```

---

## 25. A13 测试

至少：

```text
NH3 无可用曲线 → 不静默计算
NO2 无可用曲线 → 不静默计算
Oxime 1.35 无可用曲线 → 不 fallback
Oxime 1.95 无可用曲线 → 不 fallback
首次 seed 后默认曲线可正常计算
```

---

# Part D｜A11 — Insights 日期语义统一

## 26. 审计确认的问题

当前存在：

```text
new Date(year, month, day)
→ toISOString()
→ slice(0,10)
```

在正时区会把本地日期转成前一天 UTC 日期。

例如：

```text
本地 2026-09-30
→ UTC date key 2026-09-29
```

导致：

```text
日历显示 30 日
却查询 29 日记录
```

---

## 27. 业务日期定义

本阶段建议统一为：

> Insights 日历按设备本地日期分组。

如果项目已有明确 UTC 产品规范，则必须遵守现有规范，但全链路必须统一。

不要一半 local、一半 UTC。

---

## 28. dateKey helper

不要继续：

```text
local Date → toISOString().slice(0,10)
```

建议建立共享 helper：

```text
toLocalDateKey(date)
```

通过：

```text
getFullYear()
getMonth()
getDate()
```

生成：

```text
YYYY-MM-DD
```

---

## 29. 记录日期

记录 timestamp：

```text
createdAt / savedAt
```

先：

```text
new Date(timestamp)
```

再通过同一 helper 生成业务日期 key。

如果目标是本地日历：

禁止：

```text
timestamp.slice(0,10)
```

---

## 30. 搜索其他日期路径

搜索：

```text
toISOString().slice(0, 10)
slice(0,10)
createdAt.slice
savedAt.slice
dateKey
```

重点检查：

```text
Insights calendar
Records 日期展示 / 分组
时间筛选
CSV export
```

只修同一业务日期语义相关路径。

不要扩大成时间系统全面重写。

---

## 31. 导出

如果导出的是：

```text
完整 ISO timestamp
```

可保留。

如果存在单独：

```text
日期
```

字段，则必须明确：

```text
本地日期
```

或：

```text
UTC 日期
```

不能含混。

---

## 32. A11 测试

至少覆盖：

```text
Asia/Shanghai 跨 UTC 日边界
UTC-7 / UTC-8
月底
年底
calendar cell key 与 record key 一致
```

测试时应显式设置 TZ 或使用可控日期 helper。

---

# Part E｜UI 改动边界

## 33. 本阶段允许

仅做语义闭环所需 UI 调整：

```text
修正 Insights 数值 / n / SD
Oxime 隐藏无效 dilutionFactor
缺标曲时显示明确提示
阻止无曲线计算
日期显示 / 日历匹配修正
```

---

## 34. 本阶段禁止

不要顺手：

```text
重做 Insights 卡片
改颜色 / 圆角
改排名 UI
改 Bottom Sheet
改 Header
改 Settings 信息架构
改 Android
```

---

# Part F｜历史数据与 schema

## 35. 历史实验不重算

所有已保存：

```text
FE
yield
curve snapshot
timestamp
```

保持原值。

只改变：

```text
当前视图的聚合语义
新计算的 curve 绑定
缺标曲时的行为
日期归组方式
```

---

## 36. Schema

目标：

```text
NO Dexie schema change
NO backup schema change
```

若确实无法避免：

```text
停止并报告
不要擅自迁移
```

---

# Part G｜修改前基线

开始前执行：

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run build:mobile
git diff --check
```

记录真实结果。

---

# Part H｜优先检查文件

重点：

```text
src/features/insights/material.ts
src/features/insights/bestCondition.ts
src/features/insights/parallel.ts
src/viewmodels/insightsViewModel.ts
src/ui/pages/InsightsPage.tsx

src/hooks/useCalculatePageState.ts
src/hooks/useElectroLab.ts
src/ui/pages/CalculatePage.tsx

src/features/standardCurves/curves.ts
src/application/standardCurves/
src/database/repositories/standardCurveRepository.ts
src/calculations/oxime.ts

src/features/export/recordsExport.ts
src/features/experiments/records.ts
```

以实际调用链为准。

---

# Part I｜测试要求总表

## A04

```text
same potential + different electrolyte
same potential + different CYC
same potential + different mode
same condition n=2
two complete-condition groups at same potential
explicit electrolyte filter
different duration
different charge
best-potential contract
parallel-group-count contract
recordIds contract
```

## A05

```text
exact curve ID binding
peak-only current curve
saved snapshot matches exact curve
Oxime dilution UI contract
formula unchanged
```

## A13

```text
missing NH3 curve
missing NO2 curve
missing Oxime 1.35 curve
missing Oxime 1.95 curve
seeded startup
```

## A11

```text
positive timezone
negative timezone
month boundary
year boundary
calendar vs record dateKey
```

---

# Part J｜质量门

完成后执行：

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run build:mobile
git diff --check
```

如 Android debug 当前稳定：

```bash
npm run android:debug
```

也执行。

如果任何门禁失败：

```text
不得声称 Phase 7B 完成
```

---

# Part K｜阶段报告

完成后新增：

```text
docs/PHASE_7B_SCIENTIFIC_SEMANTICS_CALIBRATION_REPORT.md
```

报告必须包含：

## 1. Scope

```text
A04
A05
A13
A11
```

## 2. A04

说明：

```text
旧分组逻辑
新完整条件分组逻辑
最佳电位如何选
趋势点如何生成
n / SD / parallel group 如何统一
电解液对比是否同步修复
```

## 3. A05

说明：

```text
显式 curve ID 如何绑定
peak-only 如何工作
snapshot 如何保持一致
Oxime dilutionFactor 最终如何处理
```

## 4. A13

说明：

```text
缺 current curve 时返回什么
UI 如何阻止计算
首次 seed 为什么不受影响
```

## 5. A11

说明：

```text
最终业务日期采用 local 还是 UTC
dateKey helper
哪些页面 / 导出路径使用该规则
```

## 6. 数据结构

明确：

```text
Dexie schema 是否变化
backup schema 是否变化
domain 是否变化
```

## 7. 测试

逐项列：

```text
测试文件
测试场景
证明内容
```

## 8. Quality Gates

输出真实：

```text
npm test
npm run lint
npm run typecheck
npm run build
npm run build:mobile
npm run android:debug（如执行）
git diff --check
```

## 9. Finding 状态

```text
A04 CLOSED / PARTIAL / OPEN
A05 CLOSED / PARTIAL / OPEN
A13 CLOSED / PARTIAL / OPEN
A11 CLOSED / PARTIAL / OPEN
```

只有实际有测试闭环才能 CLOSED。

## 10. Regression Notes

必须说明：

```text
历史实验未重算
全材料最佳条件未破坏
Oxime 双峰仍正常
Phase 7A A01–A03 未回归
```

## 11. Git

明确：

```text
未 commit
未 push
未 tag
未 release
```

并输出：

```bash
git status --short
```

---

# Part L｜最终验收标准

## A04

- [ ] 单材料不再跨完整条件计算 Mean / SD / n
- [ ] 完整条件一致才视为平行
- [ ] 最佳电位基于完整条件组
- [ ] 用户显式筛选优先
- [ ] 电解液对比不误称跨条件记录为平行
- [ ] 图表 recordIds 与聚合点一致
- [ ] 单点图仍保留

## A05

- [ ] 显式 curve ID 实际使用同一 curve
- [ ] 预览 / 计算 / snapshot 一致
- [ ] peak-only 使用该峰位 current curve
- [ ] 历史实验不重算
- [ ] Oxime dilutionFactor 不再“可编辑但无效”
- [ ] 不擅自修改 Oxime 科学公式

## A13

- [ ] 无可用标曲时不再静默 fallback
- [ ] UI 明确提示
- [ ] 缺曲线时阻止计算
- [ ] NH3 / NO2 / Oxime 行为一致
- [ ] 首次 seed 正常

## A11

- [ ] 日历格子与记录日期一致
- [ ] 不再使用 local Date → toISOString.slice 生成本地 dateKey
- [ ] 正负时区通过
- [ ] 月 / 年边界通过
- [ ] 导出日期语义明确

## 工程

- [ ] tests PASS
- [ ] lint PASS
- [ ] typecheck PASS
- [ ] web build PASS
- [ ] mobile build PASS
- [ ] diff-check PASS
- [ ] 未改 schema
- [ ] 未改版本号
- [ ] 未 commit
- [ ] 未 push

---

# Part M｜最终原则

Phase 7B 要关闭的是：

> “用户看到的科学语义”和“底层真正使用的数据”不一致。

必须做到：

```text
Mean / SD / n
只代表真正可比的完整条件

用户显式选哪条 curve
实际就用哪条 curve

没有可用 curve
就明确说没有
不能偷偷 fallback

日历显示哪一天
记录就按同一个日期语义归到哪一天
```

最终目标：

> 每一个 Insights 数值、标曲选择、缺失状态和日期分组，都能从真实代码路径中得到唯一、可解释、可测试的答案。

执行依据：electrocatalysis_lab_phase_7a_data_transaction_hardening_prompt.md

## 1. 本轮范围

本轮直接修改源码，关闭 A01、A02、A03。A09（持久化失败反馈）和 A10（恢复草稿与当前 UI 同步）只做回归保护，仍为 OPEN。

未修改科学计算公式、FE/产率/标曲拟合算法、Insights 统计含义、UI、依赖、应用版本、备份版本和 Dexie schema；未提交、推送、打 tag、创建 Release 或归档发布 APK。原整 App 审计报告未修改。测试在 fake-indexeddb 的隔离数据库执行，没有访问用户浏览器或手机上的实验数据。

本轮修改既有文件：

- src/application/experiments/experimentCommands.ts
- src/database/repositories/experimentRepository.ts
- src/database/db.ts
- src/features/backup/backup.ts
- src/tests/backup.test.ts
- src/tests/provenanceLifecycle.test.ts

新增 src/features/backup/nestedValidation.ts、src/tests/phase7aHardening.test.ts 及本报告。通过与上一轮只读审计结束时的源码哈希核对，既有源码/测试差异仅为上述 6 个文件，计算、统计、UI、hooks 均未发生本轮改动。

## 2. A01：备份兼容校验闭环

### 旧问题与新边界

旧 validateBackup 对 dataVersion 旧格式跳过全部业务对象校验；草稿只有 ID/重复 ID/递归有限数检查，合法容器可夹带无法使用的对象。

新路径为：识别外部容器 → normalizeSupportedBackup → 对统一结构进行完整对象/嵌套字段/引用校验 → 验证成功才允许 replaceDatabaseFromBackup 开始事务。删除 legacyShape 绕过分支。

规范化只补历史结构中后增且可安全推导的字段：缺失 anomalyFlags 为 []，缺失 revisionCount 为 0，缺失 inputSnapshot 从该历史记录自身的输入字段复制。当前格式中的旧 revision 快照也适用这个兼容步骤。undefined 缺省与非法 null 区分，不覆盖显式错误值，不从当前模板/当前标曲补造历史参数，不重新计算结果，不写入当前 provenance。

旧格式中显式错误的数组不再被静默换成空数组。app/backupVersion 仅缺失时补默认值，显式错误的类型或值会失败。databaseVersion / dataVersion 必须为受支持范围的整数；不接受未来版本或字符串、NaN、null。原 numeric dataVersion 1–6 范围保持不变，未扩大接受范围。

### 执行前兼容性矩阵与回归结果

| 已支持数据 | 处理原则 | 实际回归 |
| --- | --- | --- |
| 当前格式、schemaVersion 1 / databaseVersion 6 | 完整校验；支持合法未完成草稿 | validate → restore → export → validate PASS |
| dataVersion 4 旧导出格式 | 统一容器并校验业务字段 | 原旧版本完整恢复测试与新增闭环测试 PASS |
| 同格式早期缺 app/backupVersion | 只补缺失标记 | 闭环 PASS |
| 缺 creation/calculation/legacy provenance | 保持未知，不填当前版本 | 闭环及原 provenance 回归 PASS |
| 旧 record 的单 signalValue / 缺后增字段 | 保留自身结果；仅结构补缺 | 闭环 PASS |
| 旧 revision 快照 / 缺 revisionNumber | 兼容旧快照结构；后续恢复在事务内分配新编号 | 闭环及实际恢复 PASS |
| 旧 curve 缺 type/sourceType/status/peak | 保留缺失峰位状态，仍要求原核心数值与字段合法 | 闭环 PASS |
| 旧 reaction template 缺新可选字段 | 不要求所有当前可选字段 | 原 dataVersion 4 和种子兼容测试 PASS |
| 旧 Oxime 无峰位与默认双峰曲线 | 无峰位不虚构成历史峰；初始化按原旧曲线规则归档，并补缺双峰系统曲线 | 双峰与旧 Oxime 测试 PASS |

### 新增校验内容

草稿校验真实 ExperimentDraft 的 id、updatedAt、reactionTemplateId、catalystName、nullable 输入数值、signalValue/signalValues、testMode、标曲引用、实验条件、参数覆盖及副产物/附加检测输入。重复 draft ID 仍拒绝；历史草稿 ID 不强制改写为 active，保留原兼容行为。未完成草稿的电位/时间/电荷和未填检测值允许合法 null，已保存记录必需的数值不允许 null。

记录和 revision 快照向下校验 inputSnapshot、parameterSnapshot 中的历史模板/标曲、曲线快照、计算快照输入/参数/输出、检测结果、平行检测、统计量、provenance 和 sourceSnapshot。校验枚举、有限数、正值/整数约束、日期、nullable 字段及记录/快照归属。合法孤立的 derived source、历史内嵌标曲不强制存在于当前列表，避免误杀已保留的历史快照。

模板/标曲增加类型、信号、生命周期、峰位、数值约束、点/残差字段检查；电解液母版校验受支持 owner 分组，仍兼容历史仅有两个肟分组的设置。

原 backup.test 的两个正例以前把只有 catalystName 的对象强转为完整 ExperimentInput、把两个指标强转为完整 CalculationResult。本轮将这些测试夹具补成真实完整对象，保留其原 provenance/复制来源断言，没有放宽校验来迁就伪完整对象。

## 3. A02：恢复决策与写入使用同一事务

新增 runExperimentRestoreTransaction；application command 在 callback 内完成：

1. 读取 current 和 target revision；
2. 核对记录存在、未软删除、revision 与 snapshot 归属正确；
3. 兼容旧字段后验证当前/目标记录结构；
4. 读取该实验的现存 revision 列表；
5. 分配新编号、构造恢复记录和新 revision；
6. 写入记录与 revision，由同一 rw transaction 提交或回滚。

事务范围为 experimentRecords + experimentRevisions。旧的可拆分“读来源 / 持久化恢复”的公共入口被收口：来源读取为 repository 私有函数，对外恢复只提供事务 callback。没有添加 UI mutex，也没有新增唯一索引/schema。

新 revisionNumber 为 max(已有 revision 数量, 已有显式编号) + 1。编号缺失的旧 history 也不从 1 重新分配。revisionCount 对正常记录在事务内递增；旧记录缺该字段时，以非 created 历史条目数为兼容基数。初始 created revision 不计入编辑/恢复计数。并发正例明确验证 revisionCount=2 对应初始版本 + 两次恢复，并验证连续快照串联。

creationProvenance 保留原始创建来源；calculationProvenance 保留目标历史结果来源，历史未知仍未知。复制历史快照，不调用计算引擎。两个不同目标并发恢复按 IndexedDB 写事务提交顺序串行；最后提交者决定 current，两个恢复转移均保留在 history。

产品普通“修改后保存”是派生新记录，不是原地覆盖旧记录。本轮测的是实际 persistNewExperimentRecord 与恢复并发，未虚构产品不存在的同 ID 普通编辑路径。软删除与恢复两种入队顺序均验证最后不复活已删除记录。

## 4. A03：初始化与纯读取分离

保留现有启动边界 useElectroLab 的显式 ensureSeedData，改为一个 reactionTemplates + standardCurves 的 rw transaction。getTemplates/getCurves 不再隐式调用 seed，普通刷新不写数据库。

初始化只 bulkAdd 真正缺失的系统模板/标曲；不再读取旧曲线集合后 bulkPut 整张表。补缺系统曲线前，在同一事务中检查已有 current scope（type + Oxime peak），避免覆盖用户当前选择或插入重复 current。已有生命周期、归档、名称、数值等不做整对象覆盖。

现有模板缺 RSD 字段时只 update 该字段，不覆盖名称、倍率等用户修改。旧 curve-oxime-default 仅在尚未记录 status 时执行一次原有归档兼容；已明确生命周期的曲线不重复处理。

首次安装得到四个反应模板及双峰 Oxime 默认标曲。重复初始化/列表读取幂等。读取可返回读取时的历史视图，但不能把旧视图写回，故并发成功的 current 切换不再被刷新覆盖。

明确边界：显式启动补缺仍会补回缺失的内置数据；普通读不再补回被删曲线。备份恢复后纯读取不会偷偷改变恢复后的表内容。没有加入未请求的“删除内置项墓碑”数据结构。

## 5. 数据结构与版本

| 项目 | 本轮结果 |
| --- | --- |
| Dexie schema / databaseVersion | 未变，6 |
| 备份 format/schemaVersion/backupVersion | 未变，原格式 / 1 / 1 |
| domain.ts | 未变 |
| APP_VERSION / APP_VERSION_CODE | 未变，1.0.58 / 59 |
| 科学计算/拟合代码 | 哈希未变 |
| UI/CSS/Insights/hooks | 哈希未变 |
| package / dependency upgrade | 未执行 |

兼容规范化返回新容器，不修改调用者原备份对象。必需数学参数缺失时拒绝，不以默认斜率/截距“修复”历史数据。

## 6. 测试证据

新增 phase7aHardening.test.ts 共 51 个测试实例，使用真实 Dexie transaction + fake-indexeddb，并调用实际 application commands/backup restore，而非仅用 mock 模拟回滚。

- 6 个正例完整恢复/再导出闭环：当前、dataVersion 4、早期缺标记、当前容器内旧 revision、旧缺后增字段、单信号/缺峰位等元数据。
- 24 个畸形业务对象：曲线 ID-only、缺斜率/截距、无效 type/峰位、draft ID-only、required null、draft NaN/Infinity、无效 reaction/date/mode/override、坏 revision/输入/条件/标曲参数/结果/provenance/template/owner、未来数据库版本。每项在现存数据库已含五表数据的情况下拒绝，并逐表快照确认不变；适用项同时在历史容器中复测。
- 6 个非法旧 dataVersion，以及显式错误历史数组容器测试。
- 9 个恢复事务测试：同目标并发、不同目标并发、两个软删除顺序、派生保存并发、记录/版本写入两类故障注入、错误归属/畸形快照、旧缺编号恢复。
- 5 个初始化/读取测试：首次种子 + 无写入重复读取、捕获旧视图后切换 current 的确定性交错、创建/设置当前/启用/停用/删除与刷新交错、缺种子且保留自定义状态/模板修改、旧 Oxime 幂等归档。

原 indexeddb-revisions.test.ts 的 “rolls back all five database tables when backup replacement fails mid-transaction” 与 “restores a supported dataVersion 4 backup and normalizes its legacy record” 保留且 PASS。

provenanceLifecycle.test.ts 仅调整 transaction facade mock，原历史计算来源保持、不重算、未知来源不伪造的断言仍通过。

## 7. 实际门禁

所有命令在项目根目录执行；以单独命令退出码判断，不把串行命令的最后退出码当成前一项结果。

| 命令 | 修改前基线 | 最终结果 |
| --- | --- | --- |
| npm test | PASS，44 files / 366 tests | PASS，45 files / 417 tests |
| npm run lint | PASS | PASS |
| npm run typecheck | PASS | PASS |
| npm run build | PASS | PASS |
| npm run build:mobile | PASS | PASS |
| git diff --check | PASS | PASS |
| npm run android:debug | 本轮基线未单独执行 | PASS，BUILD SUCCESSFUL，184 tasks，27 executed / 157 up-to-date |

开发中曾发现新的 Dexie toArray 重载 spy 类型不兼容，已使用 Dexie.Promise 和原方法签名修复；最终 typecheck 通过。未通过强转业务对象/排除测试/降低门禁绕过问题。

已有警告：构建 chunk >500 kB；vinext 路由静态分析 Unknown；Gradle flatDir/弃用特性；git LF/CRLF 提示。均非本轮失败，也未扩展范围去升级依赖。

仅生成构建验证用 debug 输出：android/app/build/outputs/apk/debug/app-debug.apk，4,972,240 bytes，SHA-256：
6778C1A05450BC3C1ACE7965D8ACE2805D60C40C4209BC294817DF8BEB25994F。
未复制到发布/副本目录，未发布，未做真机验收。

## 8. 问题状态

| 问题 | 状态 | 关闭证据或剩余事项 |
| --- | --- | --- |
| A01 | CLOSED | 旧容器不再绕过业务校验，draft/嵌套字段校验，非法数据五表不变，合法旧数据完整闭环 |
| A02 | CLOSED | 实际恢复命令在单事务中决策和写入；并发无重复编号；双写故障回滚；软删除不复活 |
| A03 | CLOSED | 纯读取零写入；显式初始化事务化且最小写入；确定性旧视图/切换交错与生命周期测试 |
| A09 | OPEN | 本轮未解决所有持久化失败的 UI 反馈；只保护相关既有行为 |
| A10 | OPEN | 合法草稿可恢复并保留，但“恢复后马上同步当前输入 UI”仍未实现 |

关闭针对原审计的具体缺陷及本轮可验证边界，不表示任意历史文件/任意未来新增字段都可自动修复。

## 9. 回归保护

Phase 1–6 既有测试全部通过。重点保留：五表恢复原子性、一致备份快照、版本/provenance 原值保留、缺来源保持未知、Oxime 双峰公式和积分区语义、四个反应模板和电解液 owner 隔离、当前标曲选择。

未调用 restore 后的 UI setInput，也未改变 draft 自动保存、toast 或设置交互。A09/A10 没有被误报为已修复。没有拿当前默认标曲/模板改写历史快照。

## 10. Git 状态与交付边界

工作区在开始时已存在大量此前改动/未跟踪文件。本轮没有清理、重置、回退或替用户提交这些内容。下列完整状态包含此前改动，不应解释为本轮新增的全部差异。本轮具体文件范围见第 1 节。

未执行 commit、push、tag、release。Android 构建仅更新正常忽略的生成产物。原 WHOLE_APP_AUDIT_2026-09-30.md 未更改。

最终 git status --short（报告自身也为新增未跟踪文件）：

```text
 M .gitignore
 M android/app/build.gradle
 M android/app/capacitor.build.gradle
 M android/capacitor.settings.gradle
 M app/globals.css
 M capacitor.config.json
 M db/index.ts
 M docs/ARCHITECTURE.md
 M docs/DATA_FLOW.md
 M docs/DESIGN.md
 M docs/ui/CALCULATE_PAGE_SPEC.md
 M docs/ui/GLOBAL_UI_SPEC.md
 M docs/ui/INSIGHTS_PAGE_SPEC.md
 M docs/ui/RECORDS_PAGE_SPEC.md
 M docs/ui/SETTINGS_PAGE_SPEC.md
 M docs/ui/UI_SPEC_AUDIT.md
 M package-lock.json
 M package.json
 M src/app/ElectroCatalysisApp.tsx
 M src/calculations/nitriteByproduct.ts
 M src/calculations/replicates.ts
 M src/calculations/standardCurve.ts
 M src/components/filters/MaterialFilter.tsx
 M src/components/shared/BottomSheet.tsx
 M src/config/appMeta.ts
 M src/database/db.ts
 M src/database/experimentRecords.ts
 M src/features/backup/backup.ts
 M src/features/backup/restore.ts
 M src/features/experiments/electrolytes.ts
 M src/features/experiments/records.ts
 M src/features/export/recordsExport.ts
 M src/features/insights/electrolyteFilter.ts
 M src/features/insights/material.ts
 M src/features/insights/parallel.ts
 M src/hooks/useElectroLab.ts
 M src/hooks/useSettingsPageState.ts
 M src/mobile/main.tsx
 M src/mobile/nativeCacheMigration.ts
 M src/tests/additionalAnalytes.test.ts
 M src/tests/appStartup.test.tsx
 M src/tests/backup.test.ts
 M src/tests/calculateViewModel.test.ts
 M src/tests/electrolytes.test.ts
 M src/tests/indexeddb-revisions.test.ts
 M src/tests/insightsTraceability.test.ts
 M src/tests/insightsViewModel.test.ts
 M src/tests/nativeCacheMigration.test.ts
 M src/tests/records.test.ts
 M src/tests/recordsExport.test.ts
 M src/tests/recordsViewModel.test.ts
 M src/tests/replicates.test.ts
 M src/tests/settingsPageState.test.ts
 M src/tests/uiContracts.test.ts
 M src/types/domain.ts
 M src/ui/pages/CalculatePage.tsx
 M src/ui/pages/InsightsPage.tsx
 M src/ui/pages/RecordDetailPage.tsx
 M src/ui/pages/RecordsPage.tsx
 M src/ui/pages/SettingsPage.tsx
 M src/utils/export.ts
 D src/utils/fileDelivery.ts
 M src/viewmodels/calculateViewModel.ts
 M src/viewmodels/insightsViewModel.ts
 M src/viewmodels/recordDetailViewModel.ts
 M src/viewmodels/recordsViewModel.ts
 M worker/index.ts
?? .github/
?? docs/ANDROID_BACK_NAVIGATION_REPORT_2026-09-30.md
?? docs/ANDROID_SAFE_AREA_AUDIT_FIX_REPORT_2026-09-30.md
?? docs/APK_HISTORY_AUDIT_2026-09-30.md
?? docs/APPLICATION_LAYER.md
?? docs/APPLICATION_LAYER_REFACTOR_REPORT.md
?? docs/BACKUP_RESTORE_HARDENING_REPORT.md
?? docs/BACKUP_RESTORE_INTEGRITY.md
?? docs/BOTTOM_SHEET_UI_OPTIMIZATION_REPORT_2026-09-30.md
?? docs/CALCULATE_COMPACT_INPUT_UI_REPORT_2026-09-30.md
?? docs/CALCULATION_VERSIONING.md
?? docs/CODE_QUALITY_CLOSEOUT_2026-09-30.md
?? docs/CODE_QUALITY_STORAGE_AUDIT_2026-09-23.md
?? docs/DATABASE_ACCESS_ARCHITECTURE.md
?? docs/DEPENDENCY_AUDIT_2026-09-30.md
?? docs/DOMAIN_COMPATIBILITY_ARCHITECTURE.md
?? docs/DOMAIN_COMPATIBILITY_REFACTOR_REPORT.md
?? docs/ELECTROLYTE_EDIT_DRAG_SORT_REPORT_2026-09-30.md
?? docs/ELECTROLYTE_TEMPLATE_UI_REFINE_REPORT_2026-09-30.md
?? docs/INSIGHTS_BEST_CONDITION_REACTION_TEMPLATES_REPORT_2026-09-30.md
?? docs/INSIGHTS_CONTEXTUAL_OVERVIEW_REPORT_2026-09-30.md
?? docs/INSIGHTS_CORE_DUAL_MODE_REPORT_2026-09-30.md
?? docs/REPOSITORY_REFACTOR_REPORT.md
?? docs/SETTINGS_APPINFO_FAB_REFACTOR_REPORT_2026-09-30.md
?? docs/SETTINGS_PAGE_ARCHITECTURE.md
?? docs/SETTINGS_PAGE_REFACTOR_REPORT.md
?? docs/SINGLE_MATERIAL_TEMPLATE_EDITOR_CLEANUP_REPORT_2026-09-30.md
?? docs/STATISTICS_ARCHITECTURE.md
?? docs/STATISTICS_REFACTOR_REPORT.md
?? docs/TOP_SPACING_MATERIAL_RANKING_UI_REPORT_2026-09-30.md
?? docs/UI_CONSISTENCY_OPTIMIZATION_REPORT_2026-09-30.md
?? docs/VERSIONING_REFACTOR_REPORT.md
?? docs/WHOLE_APP_AUDIT_2026-09-30.md
?? docs/releases/
?? scripts/analyze_steps.mjs
?? src/application/
?? src/compatibility/
?? src/database/repositories/
?? src/features/backup/databaseSnapshot.ts
?? src/features/backup/nestedValidation.ts
?? src/features/backup/settingsRestore.ts
?? src/features/insights/bestCondition.ts
?? src/navigation/
?? src/platform/
?? src/statistics/
?? src/tests/androidBack.test.ts
?? src/tests/androidSafeArea.test.ts
?? src/tests/applicationCommands.test.ts
?? src/tests/electrolyteTemplateEditor.test.tsx
?? src/tests/experimentCompatibility.test.ts
?? src/tests/insightCoreSummary.test.tsx
?? src/tests/insightsBestCondition.test.ts
?? src/tests/phase7aHardening.test.ts
?? src/tests/provenance.test.ts
?? src/tests/provenanceLifecycle.test.ts
?? src/tests/reactionElectrolyteTemplates.test.ts
?? src/tests/runtime.test.ts
?? src/tests/settingsInformationUi.test.tsx
?? src/tests/standardCurveCommands.test.ts
?? src/tests/statistics.test.ts
?? src/tests/templatePointerSort.test.ts
?? src/tests/uiConsistency.test.tsx
?? src/ui/settings/
?? src/ui/shared/
?? src/versioning/
?? worker/cloudflare-env.d.ts
?? docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md
```
