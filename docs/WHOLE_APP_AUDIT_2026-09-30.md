# Electrocatalysis Lab 全项目只读审计 — 2026-09-30

审计对象：D:/GPT/projects/electrocatalysis-lab。审计开始于2026-09-30，报告收口于2026-10-01（Asia/Shanghai）；文件名沿用任务指定日期。基于当前工作区，不是只看 HEAD。

任务依据：用户提供的 electrocatalysis_lab_whole_app_audit_prompt.md。本轮只审计；唯一新增交付为本文件。不修源码、测试、配置、schema 或版本，不升级依赖，不 commit/push/tag，不正式发布，不删除/移动历史 APK。允许的构建刷新了 ignored 的 dist、dist-mobile、Capacitor 资源及当前 Gradle Debug 输出；没有新增副本 APK，也没有覆盖独立历史副本。

方法：静态调用链/持久化/规格审阅 + 现有完整测试/构建 + 只读目录、SHA-256、APK manifest/signature 扫描 + 进程内隔离 fake-indexeddb 复现。临时 Node 探针通过内存 TypeScript loader 加载现有源码，不新增脚本或测试，不连接用户浏览器 IndexedDB、不改用户实验数据。没有浏览器视觉验收、模拟器或真机安装。发现中的 CONFIRMED 表示代码路径或隔离复现已确认；不等于真实用户已受影响。依赖告警的可利用性、移动端实际尺寸/手势风险另标 UNCONFIRMED / NOT VERIFIED。

## 1. Executive Summary

结论：具备可运行、可构建的当前实现，但不能认为整体数据边界和科学展示契约已经闭环。常规门禁全部通过，仍有已复现的事务竞态、校验绕过、统计语义及肟参数绑定问题。建议先处理数据/参数/统计闭环，再做依赖与受控发布，最后补 Android 多设备验收。不要用大规模重构替代针对性修复。

| Severity | Finding 数 |
| --- | ---: |
| CRITICAL | 0 |
| HIGH | 7 |
| MEDIUM | 8 |
| LOW | 2 |
| INFO | 2 |

共 19 项，已按根因合并。应用 Finding 的 CRITICAL=0 不代表依赖无 critical：npm 告警包中 critical=1，见 A06。没有在本轮观察到用户数据丢失、严重公式数值错误或无法启动；未验证风险不算作已发生事故。

最重要五项：

1. A01：畸形历史标曲与缺字段草稿通过备份校验并实际写入隔离数据库。
2. A02：并发恢复两次历史版本产生重复 revision 2，后续备份校验会拒绝。
3. A03：普通标曲刷新触发的 seed 能把刚成功切换的 B 覆盖回 A。
4. A04：单材料跨电解液的 FE/SD/n 与“暂无平行实验”及全材料完整条件排名矛盾。
5. A05：肟本次显式选曲只被用来识别峰位，实际选中对象未用于计算；稀释倍数可编辑但没有效果。

A06 的依赖安全及 A07 的 dirty/同版本多包属于发布前独立高优先级门禁，不因以上五项而忽略。

## 2. Quality Gates

本轮执行；不是引用以前的构建报告。

| Command / Check | Actual Result | 证明范围 |
| --- | --- | --- |
| npm test | PASS：44 files，366 tests；Vitest 4.1.10 | 领域、兼容、事务、SSR/静态 UI 契约；不含真机 |
| npm run lint | PASS，exit 0；再次独立执行确认 | ESLint |
| npm run typecheck | PASS，exit 0；再次独立执行确认 | tsc --noEmit --incremental false |
| npm run build | PASS | Vinext 五阶段 Web 构建 |
| npm run build:mobile | PASS（由 android:debug 内 android:sync 实际执行） | Vite mobile + prepare-mobile-build |
| npm run android:debug | PASS：BUILD SUCCESSFUL in 9s；184 tasks，27 executed / 157 up-to-date | Capacitor sync + Gradle assembleDebug |
| git diff --check | PASS，无 whitespace 错误 | tracked diff；新报告另检查 |
| APK manifest | PASS：cn.minc.electrocatalysislab / 1.0.58 / 59 | 由 apkanalyzer 独立读取当前产物 |
| APK signature | PASS：apksigner Verifies，v2=true，1 signer | 本地 Debug 签名，不是 Release 签名 |
| 源码/测试/关键配置 SHA-256 | PASS：147 文件构建前后一致 | src/app/worker/db/scripts/.github、package/lock、关键 Android 配置/Java/manifest |
| npm audit --json | OPEN，exit 1：141 affected package entries | low 68 / moderate 19 / high 53 / critical 1 |
| npm audit --omit=dev --json | OPEN，exit 1：5 affected package entries | moderate 1 / high 3 / critical 1 |
| GitHub CI | NOT VERIFIED | 工作流仍 untracked，未 push，未检查远端执行 |
| 浏览器交互、安装/覆盖升级、真机 | NOT VERIFIED | 不以编译成功替代 |

非阻断构建警告：Web/mobile chunk >500 kB；Vinext route classification unknown；Gradle flatDir 元数据与 Gradle 9 deprecation。npm 的升级 notice 不是应用错误。本轮未执行 npm audit fix / npm install / 依赖升级。

当前审计 Debug 产物：

- 路径：android/app/build/outputs/apk/debug/app-debug.apk。
- 体积：4,968,047 bytes。
- SHA-256：CE36E2224022398A59005CB1BC31CF93DDC1DA1BFEA00D0D055ECD40EB193D29。
- APK 时间：2026-09-30 23:35:19 +08:00。
- Embedded Build ID：mobile-muo9o28y；build time：2026-09-30T15:35:07.618Z。
- HEAD 基线：2a0916408c491b61c56ae74da5985911d13274fb；dirty=true。这些字段不能代替完整 dirty 源码快照。
- 正常构建输出已更新；先前 android-back 副本未更新，不是本轮新构建的副本。

## 3. Finding Summary Table

| ID | Severity | Area | Description | Status | Suggested Phase |
| --- | --- | --- | --- | --- | --- |
| A01 | HIGH | Backup validatio# Phase 7A｜Codex 修复提示词
## 数据边界与事务完整性：A01 + A02 + A03

项目路径：

```text
D:\GPT\projects\electrocatalysis-lab
```

审计依据：

```text
docs/WHOLE_APP_AUDIT_2026-09-30.md
```

本阶段只处理 2026-09-30 全项目审计中以下三个 HIGH Finding：

```text
A01 — 历史兼容路径绕过业务校验；草稿仅校验 ID
A02 — 并发恢复产生重复 revisionNumber
A03 — 读列表触发的 seed 能覆盖已成功切换的当前标曲
```

本阶段目标：

> 关闭当前最危险的三个“数据边界 / 事务决策”漏洞，使备份恢复、历史版本恢复、标准曲线生命周期重新具备可证明的一致性。

---

# 0. 最高优先级原则

本阶段优先级：

```text
数据完整性
>
历史兼容
>
事务原子性
>
并发安全
>
最小修改
>
代码整洁
```

禁止：

- 修改 FE / 产率 / 标曲数学公式；
- 修改 Insights 统计语义；
- 修改 UI 视觉；
- 修改数据库 schema，除非现有结构无法安全修复且有充分证据；
- 修改 backup schema version；
- 修改应用版本号；
- 修改 Android versionCode；
- 批量升级依赖；
- `npm audit fix`；
- commit；
- push；
- tag；
- 发布 APK / Release。

---

# 1. Phase 7A 范围

## 必须修复

```text
A01
A02
A03
```

## 只做回归保护，不主动扩展修复

```text
A09 — 草稿保存 / 部分持久化错误反馈
A10 — 恢复草稿后当前 UI 输入不同步
```

A09 / A10 本阶段只在 A01～A03 修复触及相关代码时：

- 补必要回归测试；
- 防止本阶段改动加重问题；
- 在报告中明确是否仍 OPEN。

不要把 Phase 7A 扩成恢复 UI / Toast / 草稿产品行为重构。

---

# Part A｜A01 — 备份兼容校验闭环

## 2. 审计确认的问题

当前审计已经确认：

```text
legacyShape 为真时
→ record / curve / revision / template 的业务对象校验可被整体跳过

draft
→ 基本只检查 ID

nested snapshot
→ 主要只判断“是对象”
```

隔离 fake-indexeddb 已复现：

```text
dataVersion: 4
curves: [{ id: "bad-curve" }]
```

可以通过 `validateBackup()`，并被实际写入数据库。

当前格式下：

```text
includeDrafts: true
drafts: [{ id: "active" }]
```

也可以通过校验并恢复。

这是必须关闭的数据边界漏洞。

---

# 3. A01 修复原则

不要采用：

```text
legacy backup
→ 跳过校验
```

应改为：

```text
legacy backup
→ normalize / compatibility adaptation
→ 统一业务校验
→ restore
```

核心原则：

> 兼容历史结构 ≠ 放弃业务校验。

---

# 4. 先梳理备份版本兼容矩阵

在改代码前，先明确当前已支持的历史正例：

至少包括：

```text
当前 backup 格式
dataVersion 4
早期缺 app / backupVersion
缺 provenance
旧 experiment record
旧 standard curve
旧 reaction template
旧 revision
历史 Oxime peak 字段差异
```

不要凭猜测收紧校验。

---

# 5. 推荐结构

建议将流程收敛为：

```text
Raw external backup
↓
parse / basic container validation
↓
detect historical version / legacy shape
↓
normalizeSupportedBackup(...)
↓
validateNormalizedBackup(...)
↓
restore
```

不要让：

```text
legacyShape
```

成为“绕开深层校验”的开关。

---

# 6. 草稿必须新增真实校验

为：

```text
experimentDrafts
```

增加与当前草稿领域结构匹配的校验器。

至少验证：

- id；
- draft identity / active draft 约束；
- reaction；
- material / catalyst；
- input shape；
- reaction conditions；
- measurement inputs；
- advanced params；
- curve references；
- numeric fields；
- enum fields；
- timestamps；
- optional compatibility fields。

具体字段以当前真实 `ExperimentDraft` 类型为准。

不要只检查：

```text
id
```

---

# 7. nested snapshot 深层校验

审计指出当前嵌套快照校验不完整。

请审计并补齐：

```text
ExperimentRecord
ExperimentRevision
calculation snapshot
input snapshot
parameter snapshot
condition snapshot
curve snapshot / provenance refs
```

需要验证：

- required string；
- enum；
- finite number；
- positive-only field；
- nullable field；
- peak position；
- electron number；
- reaction type；
- mode；
- control quantity。

不要机械要求所有历史对象必须拥有所有当前字段。

---

# 8. 非有限数继续拒绝

继续保证：

```text
NaN
Infinity
-Infinity
```

不能进入恢复数据。

不要回退 Phase 1 的现有保护。

---

# 9. null 语义

区分：

```text
合法 nullable
```

和：

```text
required numeric / object 被 null 替换
```

required 字段不得因为历史兼容路径而接受 null。

---

# 10. 未来版本继续拒绝

保持：

```text
future databaseVersion / unsupported dataVersion
→ reject
```

不要为修历史兼容而扩大未来版本接受范围。

---

# 11. 合法历史备份必须继续恢复

A01 的最大回归风险是：

> 校验过严导致合法历史用户备份失效。

必须保留正例回归：

- supported dataVersion 4；
- early backup without app/backupVersion；
- missing provenance；
- legacy record normalize；
- legacy Oxime fields；
- historical template structure。

---

# 12. 恶意 / 畸形负例

至少补以下测试：

```text
legacy curve 只有 id
legacy curve 缺 slope / intercept
legacy curve 非法 type
legacy Oxime peak 非法值
draft 只有 id
draft required numeric = null
draft numeric = NaN
draft invalid reaction
revision malformed snapshot
record nested input malformed
template malformed reaction owner
future db version
```

---

# 13. 恢复前后闭环测试

不能只测：

```text
validateBackup() returns false
```

还要覆盖：

```text
合法 backup
→ validate
→ restore
→ re-export
→ validate again
```

确保兼容与规范化形成闭环。

---

# Part B｜A02 — revision 并发编号事务化

## 14. 审计确认的问题

当前：

```text
restoreExperimentRevision
```

存在：

```text
读取当前记录
读取目标 revision
读取 / 计算最大 revisionNumber
构建新 revision
```

发生在最终写事务之外。

隔离数据库已经复现：

```text
Promise.all([
  restoreExperimentRevision(...),
  restoreExperimentRevision(...)
])
```

两个操作都返回成功，并产生：

```text
revisionNumbers = [2, 1, 2]
```

后果：

```text
重复 revisionNumber
revisionCount 不一致
后续备份校验拒绝
```

---

# 15. A02 核心修复

必须把完整决策链放进同一个：

```text
Dexie rw transaction
```

包括：

```text
读取当前 ExperimentRecord
读取目标 ExperimentRevision
验证归属
读取现有 revisions / 最大 revisionNumber
生成 nextRevisionNumber
构建目标 snapshot
创建新的 revision
更新 current record
提交
```

不能只把：

```text
put + add
```

包进事务。

---

# 16. Repository 边界

优先把这一能力放入：

```text
experimentRepository
```

或当前 repository transaction API。

application command：

```text
只负责编排 / 语义
```

不要让 application 层自己跨多个非事务 repository read 后再 write。

---

# 17. 归属验证必须在事务内

以下检查必须与写入共享一致快照：

```text
revision exists
revision.experimentId matches
current record exists
record not invalid for restore
target snapshot valid
```

避免 transaction 前后状态变化。

---

# 18. revisionNumber 生成

在 transaction 内：

```text
max existing revisionNumber
→ next = max + 1
```

或使用当前等价可靠策略。

必须保证并发 restore：

```text
不会生成相同 revisionNumber
```

---

# 19. 是否增加唯一索引

审计指出当前：

```text
experimentRevisions
```

没有：

```text
experimentId + revisionNumber
```

唯一索引。

本阶段默认：

> 不主动改数据库 schema。

优先通过 transaction 决策完整性修复。

如果 Codex 判断唯一复合索引是必要的第二防线：

```text
先停止
在报告中说明
不要擅自升 Dexie schema
```

因为历史库可能已经存在重复值，需要迁移策略。

---

# 20. provenance 不能被破坏

历史恢复继续遵守 Phase 4 语义：

```text
creationProvenance
→ 保留原实验创建来源

calculationProvenance
→ 使用目标历史 snapshot 的来源

legacy unknown
→ 保持 unknown
```

不要在 restore 时用当前版本重算 provenance。

---

# 21. 不重新计算历史结果

恢复历史 revision：

```text
纯 snapshot restore
```

禁止：

```text
用当前公式重新计算 FE / yield / calibration
```

---

# 22. revisionCount 一致性

修复后必须保证：

```text
record.revisionCount
```

与真实历史版本语义一致。

不要只保证 revisionNumber 唯一，却留下 count 错乱。

---

# 23. A02 并发测试

至少新增：

### Case A

```text
同一实验
同一目标 revision
两个 restore 并发
```

期望：

```text
revisionNumber 唯一
```

### Case B

```text
同一实验
不同目标 revision
并发 restore
```

期望：

```text
无重复 revisionNumber
record 最终状态可解释
```

### Case C

```text
restore
+
普通 edit / save
```

如当前产品允许并发，验证一致性。

### Case D

```text
restore
+
soft delete / archive
```

若当前代码路径存在，验证不会生成孤儿 revision。

### Case E

transaction 中途写失败：

```text
record
revision
```

全部回滚。

---

# 24. 导出验证

修复后：

```text
并发 restore
→ export backup
→ validateBackup
```

必须通过。

这是 A02 的重要闭环验收。

---

# Part C｜A03 — seed / refresh 旁路竞态

## 25. 审计确认的问题

F03 的生命周期命令事务本身通过。

但当前：

```text
getCurves()
getTemplates()
```

等正常读取 API 会调用：

```text
ensureSeedData()
```

而 `ensureSeedData()` 可能执行：

```text
read
→ decide
→ bulkPut
```

并且不与 lifecycle command 共享事务边界。

已隔离复现：

```text
A = current
B = active history

启动 getCurves()
暂停 seed 第二次读取

setDefaultStandardCurveCommand(B)
→ 成功
→ DB current = B

放行旧 refresh / seed
→ DB current 被覆盖回 A
```

这是 HIGH 竞态。

---

# 26. A03 核心原则

必须把：

```text
一次性 seed / migration
```

和：

```text
正常 list read
```

彻底区分。

正常读取：

```text
getCurves
getTemplates
```

不应该每次都进行全量 seed 写回。

---

# 27. 推荐结构

优先改成：

```text
App startup / DB init
↓
ensureSeedDataOnce()

之后：
getCurves()
→ pure read

getTemplates()
→ pure read
```

或者现有架构中等价的一次性初始化边界。

---

# 28. Seed 应幂等但不能全量覆盖用户状态

初始化逻辑只应补：

```text
真正缺失的数据
```

例如：

```text
缺默认模板
缺系统曲线
缺必要 seed
```

不要：

```text
读取旧快照
→ bulkPut 全部曲线
```

从而覆盖：

```text
current
active
archived
user state
```

---

# 29. Seed 写入也应事务化

如果初始化本身需要：

```text
read → decide → write
```

应在一个适当事务里完成。

避免两个启动 / 两个 refresh 并发互相覆盖。

---

# 30. 生命周期命令仍是唯一业务写入口

标准曲线正常业务变化：

```text
create
set current
activate
deactivate
delete
```

继续只走：

```text
standardCurveCommands
+
repository transaction
```

不要让：

```text
getCurves()
```

成为隐式写入口。

---

# 31. 模板 seed 也要一起审计

A03 证据主要发生在 standard curves，但审计指出：

```text
getTemplates / getCurves
```

都存在 seed 调用。

因此 Phase 7A 应确认：

```text
reaction template seed
```

是否存在同类“读 API 隐式写”风险。

如果同根因：

```text
一起修
```

不要只对 curves 特判。

---

# 32. 首次启动必须保持

修复后必须保留：

```text
首次安装
→ 默认曲线存在
→ 默认模板存在
→ 默认 current 正确
```

---

# 33. 缺失 seed 的历史库

对于：

```text
旧数据库
缺系统 curve
缺系统 template
```

仍应能补齐。

不要因为移除读时 seed 而让旧库永远缺默认数据。

---

# 34. legacy Oxime curve

必须保留：

```text
1.35 ppm
1.95 ppm
```

当前 seed / compatibility 规则。

不要破坏双峰默认曲线隔离。

---

# 35. A03 并发回归测试

至少补：

### Case A

```text
getCurves / refresh
+
set current
```

交错执行。

最终：

```text
新 current 不被旧 refresh 覆盖
```

### Case B

```text
getCurves / refresh
+
create curve
```

新曲线不丢失。

### Case C

```text
refresh
+
activate / deactivate
```

生命周期状态不回滚。

### Case D

```text
refresh
+
delete
```

删除结果不被 seed 恢复。

### Case E

```text
first startup seed
```

仍能补齐默认数据。

### Case F

```text
second / repeated read
```

不产生业务写。

---

# Part D｜A09 / A10 相关保护

## 36. 不扩展为完整修复

A09 / A10 当前仍是 OPEN。

Phase 7A 不要求完整关闭。

但由于 A01 涉及 backup / restore，本阶段必须确保：

```text
A01 修复
```

不会引入新的：

```text
草稿恢复丢失
当前输入被静默覆盖
自动保存与 restore 更严重竞态
```

---

# 37. 草稿兼容测试

至少保留 / 补：

```text
合法含 draft 备份
→ validate
→ restore
→ draft 存在
```

以及：

```text
畸形 draft
→ reject
```

---

# 38. UI 输入同步

如果当前 restore 编排不修改 UI input：

```text
不要在 Phase 7A 顺手重构
```

最终报告明确：

```text
A10 remains OPEN
```

即可。

---

# Part E｜禁止的“伪修复”

## 39. A01 禁止

不要：

```text
直接拒绝所有 legacy backup
```

来绕过兼容。

---

# 40. A02 禁止

不要仅靠：

```text
按钮 disabled
mutex in UI
setTimeout
```

防并发。

事务层必须正确。

---

# 41. A03 禁止

不要：

```text
在 getCurves 后再 set current 一次
```

做补偿。

应移除：

```text
read path hidden write
```

根因。

---

# Part F｜修改前基线

## 42. 先执行

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run build:mobile
git diff --check
```

如存在：

```bash
npm run android:debug
```

也可以记录，但本阶段不是 Android 修复。

记录真实基线。

---

# Part G｜修改文件预期

重点检查：

```text
src/features/backup/backup.ts
src/features/backup/restore.ts
src/features/backup/databaseSnapshot.ts

src/application/experiments/experimentCommands.ts
src/database/repositories/experimentRepository.ts
src/database/db.ts

src/application/standardCurves/standardCurveCommands.ts
src/database/repositories/standardCurveRepository.ts

src/tests/backup.test.ts
src/tests/indexeddb-revisions.test.ts
src/tests/standardCurveCommands.test.ts
```

以及真实关联文件。

不要为了阶段报告强行修改无关文件。

---

# Part H｜测试要求总表

## 43. A01

必须新增 / 强化：

```text
malformed legacy curve
malformed legacy record
malformed revision snapshot
malformed draft
invalid enum
null required numeric
NaN / Infinity
legal dataVersion 4
missing app/backupVersion
missing provenance
restore → export → validate round-trip
```

---

## 44. A02

必须新增 / 强化：

```text
concurrent same-target restore
concurrent different-target restore
transaction rollback
revision number uniqueness
revisionCount consistency
export after concurrency
```

---

## 45. A03

必须新增 / 强化：

```text
refresh vs set current
refresh vs create
refresh vs activate/deactivate
refresh vs delete
first-start seed
repeated reads do not write
template seed equivalent path
```

---

# Part I｜质量门

## 46. 完成后必须执行

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run build:mobile
git diff --check
```

如项目当前 Android build 稳定，也执行：

```bash
npm run android:debug
```

---

# 47. 所有门禁必须 PASS

如果某项失败：

```text
不要声称 Phase 7A 已完成
```

必须报告失败原因。

---

# Part J｜兼容性门禁

## 48. Phase 1–6 回归

完整测试必须继续覆盖：

```text
backup restore
rollback
snapshot consistency
standard curve lifecycle
provenance
native cache
reaction template isolation
statistics
Android Back
Safe Area contracts
```

本阶段不允许“修 A01–A03，破旧功能”。

---

# Part K｜完成后报告

完成后新增：

```text
docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md
```

不要覆盖全项目审计报告。

---

# 49. 报告结构

## 1. Scope

```text
A01
A02
A03
```

说明 A09/A10 是否仅做回归保护。

---

## 2. A01

必须说明：

```text
旧 legacy bypass 是什么
新 normalize → validate 流程
draft 校验增加了什么
保留了哪些历史兼容
```

---

## 3. A02

说明：

```text
哪些 read/decision 被移入事务
revisionNumber 如何生成
并发测试结果
revisionCount 如何保持一致
```

---

## 4. A03

说明：

```text
seed 与 list read 如何解耦
首次启动如何 seed
重复读取是否纯读
生命周期写入口是否唯一
模板 seed 是否同样处理
```

---

## 5. 数据结构

明确：

```text
是否改 Dexie schema
是否改 backup schema
是否改 domain types
```

目标应尽量为：

```text
NO schema change
```

---

## 6. 新增测试

逐项列出：

```text
测试文件
测试场景
证明什么
```

---

## 7. Quality Gates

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

---

## 8. Findings Status

输出：

```text
A01 CLOSED / PARTIAL / OPEN
A02 CLOSED / PARTIAL / OPEN
A03 CLOSED / PARTIAL / OPEN
A09 OPEN / ...
A10 OPEN / ...
```

只有真正有测试闭环才允许 CLOSED。

---

## 9. Regression Notes

说明：

```text
legacy backup
provenance
Oxime dual peak
template isolation
current curve
```

是否保持。

---

## 10. Git

明确：

```text
未 commit
未 push
未 tag
未发布
```

并输出：

```bash
git status --short
```

---

# Part L｜最终验收标准

## A01

- [ ] legacy 不再绕过业务校验
- [ ] draft 不再只校验 ID
- [ ] nested snapshot 有合理深层校验
- [ ] malformed historical object 被拒绝
- [ ] 合法历史备份继续恢复
- [ ] restore → export → validate 通过

## A02

- [ ] restore revision 的 read/decision/write 在同一事务边界
- [ ] 并发恢复不产生重复 revisionNumber
- [ ] revisionCount 一致
- [ ] 中途失败全部回滚
- [ ] 并发后导出备份仍合法
- [ ] provenance 不被改写
- [ ] 历史结果不重算

## A03

- [ ] getCurves 不再隐式全量写
- [ ] getTemplates 不再出现同类隐式覆盖
- [ ] seed 只在初始化 / 明确边界执行
- [ ] repeated read 是纯读
- [ ] set current 不会被 refresh 覆盖
- [ ] create / activate / deactivate / delete 不会被 seed 回滚
- [ ] 首次启动默认数据仍完整
- [ ] legacy Oxime 默认曲线仍兼容

## 工程

- [ ] tests PASS
- [ ] lint PASS
- [ ] typecheck PASS
- [ ] web build PASS
- [ ] mobile build PASS
- [ ] diff-check PASS
- [ ] 未改版本号
- [ ] 未 commit
- [ ] 未 push

---

# Part M｜最终原则

Phase 7A 不是普通代码清理，而是关闭三个真实复现的数据一致性漏洞。

必须做到：

```text
历史兼容
≠
跳过校验

事务原子性
≠
只把最后两次 write 包进 transaction

读取 API
≠
隐藏的全量写入口
```

最终目标：

> 任何外部备份在写入前都经过可信业务校验；任何 revision restore 的决策与写入都在同一事务快照内完成；标准曲线和模板的正常读取不再通过 seed 回写覆盖用户刚完成的生命周期操作。
n | 历史兼容路径绕过业务校验；草稿仅校验 ID | CONFIRMED | P0 数据边界 |
| A02 | HIGH | Revision transaction | 并发恢复产生重复 revisionNumber | CONFIRMED | P0 事务完整性 |
| A03 | HIGH | Curve lifecycle / seed | 读列表触发的 seed 能覆盖已成功切换的当前标曲 | CONFIRMED | P0 事务完整性 |
| A04 | HIGH | Insights statistics | 单材料把不同完整条件混成 Mean ± SD，覆盖数却说无平行 | CONFIRMED | P1 科学统计语义 |
| A05 | HIGH | Calculate advanced parameters | 肟高级参数可选标曲/稀释倍数与实际计算绑定不一致 | CONFIRMED | P1 计算参数契约 |
| A06 | HIGH | Dependency security | 依赖扫描仍有生产 critical 告警 | CONFIRMED advisory | P2 依赖及发布安全 |
| A07 | HIGH | Release traceability | 源码长期 dirty，多个不同包复用 1.0.58 / vc59 | CONFIRMED | P2 发布治理 |
| A08 | MEDIUM | Android bottom Safe Area | 底部仍使用未按 density 换算的原生 inset | CONFIRMED unit mismatch | P3 Android 真机 |
| A09 | MEDIUM | Persistence error feedback | 草稿保存及部分偏好/导出读取失败没有业务反馈 | CONFIRMED missing handling | P0 补充故障可观测性 |
| A10 | MEDIUM | Backup restore UI state | 恢复草稿后当前计算输入不与恢复结果同步 | CONFIRMED code path | P0 恢复编排 |
| A11 | MEDIUM | Insights calendar timezone | 日历格子日期与保存记录日期错位 | CONFIRMED | P1 日期语义 |
| A12 | MEDIUM | BottomSheet accessibility | 共享弹层缺少焦点管理与 Web Escape 关闭边界 | CONFIRMED static | P3 交互边界 |
| A13 | MEDIUM | Missing active calibration | 无可用标曲时静默回退内置曲线 | CONFIRMED | P1 曲线选择契约 |
| A14 | MEDIUM | Test reliability / mobile verification | UI 源码/SSR 契约测试不能证明运行时交互 | CONFIRMED coverage gap | P0/P3 验收补齐 |
| A15 | LOW | Architecture / cleanup | 剩余大模块与兼容/脚手架路径需精确治理 | CONFIRMED size | P4 低风险维护 |
| A16 | LOW | Documentation consistency | 主架构/数据流/设计文档存在过期条款 | CONFIRMED | P4 文档收口 |
| A17 | INFO | Performance / build footprint | 单大 bundle 与非线性全量派生仍需容量基准 | CONFIRMED structure | P4 性能预算 |
| A18 | INFO | Cross-storage atomicity | IndexedDB 与 localStorage 不是一个跨存储事务 | CONFIRMED limitation | P0 风险验证，必要时升级修复优先级 |
| A19 | MEDIUM | Native cache migration | Java 缓存迁移完成标记没有等待清理成功 | CONFIRMED marker path | P3 升级缓存故障验证 |

混合状态以第 4 节为准。例如依赖“包命中”已确认，但实际 exploitability 未确认；Safe Area 单位路径已确认，真机症状未确认。A14 是确认的验收盲区，不是已确认的 Android 导航故障。

## 4. Detailed Findings

### A01 — 历史兼容路径绕过业务校验；草稿仅校验 ID

ID: A01

Severity: HIGH

Area: Backup validation

Status: CONFIRMED

Evidence: src/features/backup/backup.ts:322,341,348；src/features/backup/restore.ts:39,42。

Impact: 畸形数据能通过预览并提交到数据库，事务本身不会阻止类型正确但业务形状错误的数据。可导致不可用标曲、损坏草稿及后续无法可靠导出；未观察到实际用户数据损坏。

Reproduction / Trigger: 隔离 fake-indexeddb 中 validateBackup({dataVersion:4,records:[],curves:[{id:'bad-curve'}],templates:[],revisions:[]}) 返回 ok:true；实际 replace 成功写入该曲线。当前格式的 includeDrafts:true + drafts:[{id:'active'}] 同样校验、恢复成功。

Root Cause: legacyShape 为真时整段 record/curve/revision/template 校验被跳过；没有草稿字段校验器；当前记录的嵌套快照主要只判断是否对象，枚举/正值/峰位约束也不完整。

Recommended Fix: 先规范化合法旧结构，再验证统一业务契约；为草稿及快照补兼容敏感的深层校验。禁止将兼容等同于放弃校验。先补负例与现有合法历史正例。

Regression Risk: 高：过严校验可能误杀合法历史数据，需保留 dataVersion 4、早期缺 app/backupVersion、缺 provenance 的回归。

Suggested Phase: P0 数据边界

### A02 — 并发恢复产生重复 revisionNumber

ID: A02

Severity: HIGH

Area: Revision transaction

Status: CONFIRMED

Evidence: src/application/experiments/experimentCommands.ts:219,235,238,241,251；src/database/repositories/experimentRepository.ts:22,72；src/database/db.ts:116。

Impact: 两次操作均报告成功，但历史版本号重复、revisionCount 与实际历史数量不一致；之后导出的备份会被重复版本号校验拒绝。

Reproduction / Trigger: 隔离数据库保存一条记录及 revision 1；Promise.all 同时调用两次 restoreExperimentRevision。同一实测结果：两次均称创建版本 2；revisionNumbers=[2,1,2]，当前 revisionCount=1。

Root Cause: 当前记录、目标历史和最大版本号在写事务外读取/生成；最后 put+add 虽原子，但不覆盖整个决策。历史表没有 experimentId+revisionNumber 唯一索引。

Recommended Fix: 将读取、归属验证、版本号生成、快照构建和写入放入一个 repository rw 事务；不要只依赖页面按钮禁用。唯一索引可作为第二防线，但需先处理历史重复兼容。

Regression Risk: 高：必须保留 creation/calculation provenance、目标历史快照和原实验编号，不能重算。

Suggested Phase: P0 事务完整性

### A03 — 读列表触发的 seed 能覆盖已成功切换的当前标曲

ID: A03

Severity: HIGH

Area: Curve lifecycle / seed

Status: CONFIRMED

Evidence: src/database/db.ts:125,135,140,151,172；src/hooks/useElectroLab.ts:638；src/application/standardCurves/standardCurveCommands.ts:71。

Impact: F03 命令内部事务正确，但刷新路径可回写旧曲线状态，将已成功的选择恢复成旧当前标曲，后续实验可能使用错误标曲。

Reproduction / Trigger: 先创建当前 A、以往但 active 的 B。启动 getCurves，将 ensureSeedData 第二次 toArray 的结果返回暂停；此时 setDefaultStandardCurveCommand(B) 成功，数据库当前=B；放行刷新后数据库当前=A。仅在隔离内存数据库设置读取屏障。

Root Cause: ensureSeedData 是反复调用的读后全量 bulkPut，不在一个事务内；getTemplates/getCurves 这样的读 API 每次都执行该写入。生命周期命令与此旁路未共享原子边界。

Recommended Fix: 把一次性迁移/种子初始化和正常列表读取分开；必要初始化在事务内，避免全量回写未变化曲线。增加 refresh/seed 与切换/创建/删除交错的回归。

Regression Risk: 高：首次启动、缺默认曲线、legacy 肟标曲归档兼容必须保留。

Suggested Phase: P0 事务完整性

### A04 — 单材料把不同完整条件混成 Mean ± SD，覆盖数却说无平行

ID: A04

Severity: HIGH

Area: Insights statistics

Status: CONFIRMED

Evidence: src/features/insights/material.ts:131,319,325；src/viewmodels/insightsViewModel.ts:267,274,292；src/tests/insightsViewModel.test.ts:87；src/tests/insightsBestCondition.test.ts:52。

Impact: 不同电解液/CYC/时长或控制模式的数据可在同电位被混成 n 个平行，SD 被误读为重复性。全材料正确分条件，而切换为单材料改变统计含义。

Reproduction / Trigger: 同材料、同电位的 KOH FE=20 与 NaOH FE=80：单材料显示“暂无平行实验”但 FE 50.00% ± 42.43% · n=2。全材料代表值=80、n=1；筛选 KOH 后=20、n=1。本轮调用实际 ViewModel 复现。

Root Cause: 图表/最佳电位按电位唯一键聚合，可比性检查不含电解液、测试模式、控制量；覆盖数却使用 getCompleteConditionKey。旧测试明确锁定了这一不一致，属已保留语义，不应称最近单次 UI 修改引入。

Recommended Fix: 先统一统计契约：按完整条件分组后展示趋势/最佳条件，或明确把跨条件汇总命名为描述性分布且不称平行。同步概览、Raw Records、电解液对比的 n/SD；不重算历史实验。

Regression Risk: 高：会改变现有洞察数值与排序，需明确预期及替换锁定旧行为的测试。

Suggested Phase: P1 科学统计语义

### A05 — 肟高级参数可选标曲/稀释倍数与实际计算绑定不一致

ID: A05

Severity: HIGH

Area: Calculate advanced parameters

Status: CONFIRMED

Evidence: src/ui/pages/CalculatePage.tsx:498,513,538,565；src/hooks/useCalculatePageState.ts:86；src/hooks/useElectroLab.ts:331,334；src/calculations/oxime.ts:80。

Impact: 用户在本次高级参数预览并保存某条以往 active 标曲，真正用于计算的却是该峰位当前标曲。可编辑稀释倍数也不影响肟计算，界面承诺与结果不一致。

Reproduction / Trigger: 构造 selectable 的 1.35 ppm 以往曲线 slope=0.2，选择该 ID；Hook 使用的 resolveSelectedOximeNmrPeak+oximeCalibrationForPeak 返回当前 curve-oxime-nmr-135（slope=0.09107）。同一输入把肟 dilutionFactor 从 1 改到 500，产率均为 16.01340948193697。

Root Cause: 肟解析把显式曲线 ID 仅作为峰位标识，再取峰位当前曲线；高级参数通用保存代码却允许选择任意 selectable 曲线并写入 dilutionFactor。肟公式没有使用 dilutionFactor。

Recommended Fix: 分清“切峰取该峰当前曲线”和“本次明确选择具体曲线”。让预览、保存、实际对象及快照一致。若肟稀释参数科学契约不适用，应隐藏或只读说明；不要在 UI 修复中贸然改变公式。

Regression Risk: 高：涉及已冻结公式/双峰默认选择，应先加入具体 ID 绑定测试并确认稀释语义。

Suggested Phase: P1 计算参数契约

### A06 — 依赖扫描仍有生产 critical 告警

ID: A06

Severity: HIGH

Area: Dependency security

Status: CONFIRMED advisory / UNCONFIRMED exploitability

Evidence: package.json:24（next=16.2.6）；package-lock.json；本轮 npm audit --json 和 --omit=dev --json 的实际结果；docs/DEPENDENCY_AUDIT_2026-09-30.md。

Impact: 存在需要发布前评估的供应链和 Web 服务风险。不能把测试/构建通过等同于依赖安全，也不能把 npm 的 critical 包计数直接等同于 Android 已可被远程利用。

Reproduction / Trigger: 完整树：141 个受影响包条目（low 68 / moderate 19 / high 53 / critical 1）；omit=dev：5（moderate 1 / high 3 / critical 1）。直接 next 命中含 Windows-hosted/AVIF Image API RCE 等告警。没有执行攻击验证。

Root Cause: 当前锁文件与工具链依赖的版本命中公告范围；production/dev 分类不是实际打包可达性边界，vinext/worker 服务端仍需独立分析。

Recommended Fix: 后续单独评估 mobile bundle、Vinext 服务、图片处理和工具服务的可达路径，受控升级并跑全套门禁。npm 标记 fixAvailable:false 不等于上游永远没有修复，不能自动 force fix。

Regression Risk: 高：跨 Next/Vinext/Vite/React RSC/Cloudflare 工具链，禁止混入本轮只读审计。

Suggested Phase: P2 依赖及发布安全

### A07 — 源码长期 dirty，多个不同包复用 1.0.58 / vc59

ID: A07

Severity: HIGH

Area: Release traceability

Status: CONFIRMED

Evidence: git status --short（第 13 节）；vite.mobile.config.ts:7,23；android/app/build.gradle:10；outputs/releases/1.0.58-vc59-*；docs/releases/。

Impact: HEAD 不能还原当前包；依赖未跟踪源码/测试/工作流。普通版本号不能唯一识别多个验证包，也不会触发基于 versionCode 的原生迁移。不是本轮 APK 不能安装的证据。

Reproduction / Trigger: HEAD=2a09164；审计前 66 tracked 变更条目、63 untracked 条目（目录为聚合，不是文件计数）。独立读取三个 1.0.58 副本均为 vc59，但 SHA 不同；本轮重建仍为同版本。

Root Cause: 阶段调试持续积累未提交修改，版本/副本以阶段路径区分，而非受控发布源码快照。Build ID/dirty 已嵌入但没有可恢复的完整 dirty source archive。

Recommended Fix: 经用户授权后单独建立源码提交/可恢复源码归档与包 manifest 映射；对发布按版本治理策略递增并核验签名。现有 dirty 变更先归属检查；不在审计里 commit/push/升版本。

Regression Risk: 高：覆盖升级、缓存迁移、签名身份、原始工作区修改都需保留。

Suggested Phase: P2 发布治理

### A08 — 底部仍使用未按 density 换算的原生 inset

ID: A08

Severity: MEDIUM

Area: Android bottom Safe Area

Status: CONFIRMED unit mismatch / UNCONFIRMED device symptom

Evidence: android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java:127,134；app/globals.css:102,1672,1678,2955；node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/plugin/SystemBars.java:251。

Impact: 有非零 inset 的高密度设备上，Sheet 尾空白/FAB 抬高/内容补偿可能过大；顶部 remaining-inset 修复不能证明底部正确。

Reproduction / Trigger: MainActivity 将 WindowInsets.bottom 原始物理像素直接写为 CSS px；Capacitor 官方实现会先除 density。示例 density=3、原始 72px 时应为 24 CSS px，当前自定义桥写 72px。设备实际 inset 是否非零未验证。

Root Cause: 两个 safe-area 提供者混用：顶部已统一 Capacitor 剩余 CSS inset，底部仍引用自定义 native 值与 env 的 max，且没有密度/已消费空间的统一职责。

Recommended Fix: 后续统一底部剩余 inset 的提供者与单位，避免重复补偿；为 0/非零、不同 density、手势/三键、IME 状态补测后再改。

Regression Risk: 中高：可能改变底部导航/FAB/弹层，不能只凭桌面视口断言修好。

Suggested Phase: P3 Android 真机

### A09 — 草稿保存及部分偏好/导出读取失败没有业务反馈

ID: A09

Severity: MEDIUM

Area: Persistence error feedback

Status: CONFIRMED missing handling / UNCONFIRMED user occurrence

Evidence: src/hooks/useElectroLab.ts:267,271,280；src/hooks/useRecordsPageState.ts:80；src/ui/pages/InsightsPage.tsx:389；src/ui/settings/SettingsPageContent.tsx:1346。

Impact: 草稿写失败可能成为未处理 Promise，用户误以为输入可在重启恢复；偏好存储失败可能触发异常；备份快照读取失败发生在导出 try 外，不能显示既有失败 Toast。

Reproduction / Trigger: 模拟 IndexedDB put 拒绝、localStorage quota/security 错误、readDatabaseSnapshot 拒绝时触发。未制造真实设备磁盘满场景；结论依据缺失 catch/try 边界。母版 update/restore 的 localStorage 写入已有 try，不应误报为同样缺失。

Root Cause: 持久化副作用和 UI 反馈分散；void persistExperimentDraft 不捕获拒绝，导出错误边界只包裹文件交付。

Recommended Fix: 分别捕获并显示草稿/偏好/备份读取错误，不误报成功；串行/去抖草稿写入可结合性能评估。避免静默吞掉异常。

Regression Risk: 中：需防止重试造成重入及 toast 噪声，保持已存记录不变。

Suggested Phase: P0 补充故障可观测性

### A10 — 恢复草稿后当前计算输入不与恢复结果同步

ID: A10

Severity: MEDIUM

Area: Backup restore UI state

Status: CONFIRMED code path / UI integration NOT VERIFIED

Evidence: src/hooks/useElectroLab.ts:214,676,704；src/features/backup/restore.ts:42；src/tests/indexeddb-revisions.test.ts:322。

Impact: includeDrafts 备份恢复的数据库草稿与屏幕旧输入不一致；下次编辑会把旧输入覆盖回 active 草稿。默认公开备份不包含草稿，影响范围主要是历史/含草稿导入。

Reproduction / Trigger: 当前计算有输入 A，导入包含 active 草稿 B 的合法备份。importBackup 更新模板/曲线/记录，但不加载 B 到 input；继续编辑时 autosave 保存 A 的变体。整页人工交互本轮未运行。

Root Cause: 草稿仅 boot 时读取，恢复编排没有输入同步或明确保留当前输入的冲突策略；也没有 restore-in-progress 统一互斥。

Recommended Fix: 定义成功恢复后的草稿策略并同步屏幕/持久层；暂停恢复期间自动写入，完成后再恢复；补 Hook 层成功/失败/并发集成测试。

Regression Risk: 中高：必须保留当前未保存输入的保护规则，不能静默清空。

Suggested Phase: P0 恢复编排

### A11 — 日历格子日期与保存记录日期错位

ID: A11

Severity: MEDIUM

Area: Insights calendar timezone

Status: CONFIRMED

Evidence: src/ui/pages/InsightsPage.tsx:115,127；src/viewmodels/insightsViewModel.ts:166；src/features/export/recordsExport.ts:39。

Impact: Asia/Shanghai 下显示 30 日的格子用 29 日查记录，日历标记/选中说明与实际日期不一致；UTC 导出时间不带时区说明也易造成误读。

Reproduction / Trigger: 本轮在 Node 进程设置 TZ=Asia/Shanghai：new Date(2026,8,30).toISOString().slice(0,10)='2026-09-29'；2026-09-30T08:00:00.000Z 记录 key='2026-09-30'。

Root Cause: 本地日历构造后转 UTC 截日期，而记录直接截保存的 ISO；缺少统一的业务日期/时区边界。

Recommended Fix: 明确按设备本地日期还是 UTC 分组并统一日期键；导出说明或保留时区。补跨午夜、正负时区和月份边界测试。

Regression Risk: 中：不改历史 createdAt，只调整读视图/标识。

Suggested Phase: P1 日期语义

### A12 — 共享弹层缺少焦点管理与 Web Escape 关闭边界

ID: A12

Severity: MEDIUM

Area: BottomSheet accessibility

Status: CONFIRMED static / browser interaction NOT VERIFIED

Evidence: src/components/shared/BottomSheet.tsx:17；src/ui/shared/FilterChip.tsx:19。

Impact: 虽然声明 aria-modal，键盘焦点仍可进入背景；打开/关闭后无焦点定位/恢复。筛选 X 是嵌在 button 内的 SVG click，不能独立以键盘聚焦清除。

Reproduction / Trigger: Tab/Shift+Tab/Escape 及屏幕阅读器场景。组件没有 focus trap、initial/return focus、inert 或通用 key handler；未进行屏幕阅读器实测。排序手柄 Escape 是独立局部逻辑，不等于弹层 Escape。

Root Cause: 共享外壳统一视觉/Android Back，但未统一键盘与无障碍行为。

Recommended Fix: 后续为共享弹层补焦点进入、限域、恢复及 Web Escape；为清除筛选提供语义明确的键盘操作。不要额外注册原生 Back 监听。

Regression Risk: 中：嵌套确认/选择器要只关闭顶层，且不破坏输入键盘和现有 DOM 优先级。

Suggested Phase: P3 交互边界

### A13 — 无可用标曲时静默回退内置曲线

ID: A13

Severity: MEDIUM

Area: Missing active calibration

Status: CONFIRMED

Evidence: src/features/standardCurves/curves.ts:89,99,111；src/hooks/useElectroLab.ts:334,340；src/ui/settings/SettingsPageContent.tsx:512。

Impact: 设置详情可显示“暂无当前标曲”，但计算仍使用未在当前可用列表中的内置 active 曲线；主产物与 NO₂⁻/附加 NH₃ 的缺曲线处理不一致。

Reproduction / Trigger: 把全部默认曲线设为 archived/isActive:false/isDefault:false（兼容导入可出现）。本轮纯函数结果：active 数=0，defaultCurveForType 返回 active 的 curve-nh3-default；1.95 ppm 返回内置 curve-oxime-nmr-195。普通 UI 停用当前标曲受到保护。

Root Cause: 曲线解析函数把历史 fallback 与业务缺失状态合并，未返回可识别的无曲线结果。

Recommended Fix: 区分首次种子/合法 legacy fallback 与正常缺少可用曲线；明确提示不能计算或告知使用内置默认，并保证预览/保存快照一致。

Regression Risk: 中高：不能破坏首次启动默认曲线与合法旧备份兼容。

Suggested Phase: P1 曲线选择契约

### A14 — UI 源码/SSR 契约测试不能证明运行时交互

ID: A14

Severity: MEDIUM

Area: Test reliability / mobile verification

Status: CONFIRMED coverage gap

Evidence: vitest.config.ts:7；src/tests/uiContracts.test.ts:9；src/tests/androidSafeArea.test.ts:4；src/tests/androidBack.test.ts:77；src/tests/uiConsistency.test.tsx:25；src/tests/templatePointerSort.test.ts:10。

Impact: 366 个绿灯不包含真实布局、pointer capture/scroll、React Effect 层注册、焦点、系统手势/IME、升级缓存行为；A01–A05 未被现有测试拦截。

Reproduction / Trigger: 环境是 node；UI 主要 readFileSync/正则和 renderToStaticMarkup。Back 有真实纯控制器/模拟插件测试，排序有几何算法测试，但不是挂载的 DOM/原生事件链。

Root Cause: 测试层级偏领域和静态契约；没有本轮可执行的端到端/真机矩阵。

Recommended Fix: 保留契约测试但补应用级故障/竞态集成、浏览器触摸/尺寸回归及 Android 多设备验收；按层标注测试证明范围。

Regression Risk: 低至中：先补测试，不要求用脆弱截图替代数学断言。

Suggested Phase: P0/P3 验收补齐

### A15 — 剩余大模块与兼容/脚手架路径需精确治理

ID: A15

Severity: LOW

Area: Architecture / cleanup

Status: CONFIRMED size / UNCONFIRMED removable code

Evidence: src/hooks/useElectroLab.ts:1；src/ui/settings/SettingsPageContent.tsx:1；src/ui/pages/CalculatePage.tsx:1；src/features/insights/parallel.ts:26；src/viewmodels/insightsViewModel.ts:249；worker/index.ts:1；db/index.ts:1。

Impact: 维护时容易把纯读取、副作用和 UI 状态混在一起（A03 即真实后果），但文件大本身不是架构故障。不能据此批量删除兼容或 Worker。

Reproduction / Trigger: 实际行数：Hook 802、SettingsPageContent 1505、CalculatePage 1100、全局 CSS 4289；SettingsPage 门面仅 7。生产检索未找到 calculateParallelGroups 调用；insightHeadline 为返回兼容字段无当前页面消费者；monthly/scatter 派生仍计算。

Root Cause: 拆分后部分所有权已明确但编排/标曲编辑仍集中；旧统计 API 和脚手架没有清晰去留清单。

Recommended Fix: 先做消费者清单与行为测试，再按职责小步拆分；移出初始化副作用优先于仅追求行数。标记候选 dead code，不自动删除 public/legacy API。

Regression Risk: 中：模块导出、旧备份、Web 部署可能仍依赖保留路径。

Suggested Phase: P4 低风险维护

### A16 — 主架构/数据流/设计文档存在过期条款

ID: A16

Severity: LOW

Area: Documentation consistency

Status: CONFIRMED

Evidence: docs/ARCHITECTURE.md:19,206；docs/DATA_FLOW.md:94；docs/DESIGN.md:41；docs/ui/CALCULATE_PAGE_SPEC.md；src/features/experiments/electrolytes.ts:56。

Impact: 后续按冻结文档开发会把已启用 NH₃ 母版回退为禁用，或把全材料最佳完整条件误改成只按电位；已落地的条件/页面边界容易被错误恢复。

Reproduction / Trigger: 对照代码：四反应 enabled=true；全材料调用 aggregateFeByCompleteCondition；SettingsPage 为 7 行门面。旧文档仍写 NH₃ 暂未启用、全材料复用电位聚合、SettingsPage 巨大。

Root Cause: 长期增量追加规格/历史章节，但未明确 superseded 条款。近期页级规格通常更新更完整。

Recommended Fix: 后续仅文档同步当前状态、明确替代关系并附测试契约；历史阶段报告保留当时事实而非改写成当前状态。

Regression Risk: 低：不要因文档旧条款擅自改变代码。兼容字段和历史限制继续保留。

Suggested Phase: P4 文档收口

### A17 — 单大 bundle 与非线性全量派生仍需容量基准

ID: A17

Severity: INFO

Area: Performance / build footprint

Status: CONFIRMED structure / latency NOT BENCHMARKED

Evidence: src/features/insights/material.ts:428,434；src/viewmodels/insightsViewModel.ts:138；src/database/db.ts:178；vite.mobile.config.ts:33；本轮构建输出。

Impact: 低端 WebView、大数据量可能有首屏/筛选延迟。当前没有性能基准，不能声称已经卡顿或内存泄漏。

Reproduction / Trigger: mobile 主 JS 1014.86 kB（gzip 297.76 kB）；scatter 交集使用 filter+some 为 O(n²)，数组扩展分组有重复复制；记录全量 toArray；每次输入自动保存草稿。未测 1万条真实用户数据。

Root Cause: 离线单 bundle、全内存 read model 和遗留派生共存；缺分页/容量预算。

Recommended Fix: 先测 100/1000/10000 条与低端设备，再考虑 Set 交集、惰性派生、分包/读模型优化；科学结果必须回归一致。

Regression Risk: 中：分包可能影响离线与原生资源，不能仅为消除构建警告而改配置。

Suggested Phase: P4 性能预算

### A18 — IndexedDB 与 localStorage 不是一个跨存储事务

ID: A18

Severity: INFO

Area: Cross-storage atomicity

Status: CONFIRMED limitation / UNCONFIRMED concurrent loss

Evidence: src/features/backup/databaseSnapshot.ts:12；src/features/backup/settingsRestore.ts:34；src/hooks/useElectroLab.ts:679,702,712,731。

Impact: 已有补偿回滚与部分回退错误信息，但不能承诺浏览器进程崩溃/多标签并发修改时严格全局原子。回退快照取得与真正恢复之间也没有全应用写锁。

Reproduction / Trigger: 数据库事务提交后、设置恢复前进程中断；或另一标签在快照/回退之间写入。当前测试证明 DB 内部回滚及 settings helper 局部失败回滚，不证明上述全局并发路径；本轮未复现真实用户写入丢失。

Root Cause: 两个独立持久化机制的物理限制，加上应用命令缺跨标签恢复互斥。正常流程明确没有伪称一个跨存储 ACID 事务。

Recommended Fix: 继续保留诚实的部分失败提示；后续评估恢复写锁、跨标签协调、持久化 journal/恢复中标记与下次启动修复。先补故障注入再决定治理成本。

Regression Risk: 高：任何全局协调/迁移方案会影响离线启动，不应混入 UI 清理。

Suggested Phase: P0 风险验证，必要时升级修复优先级

### A19 — Java 缓存迁移完成标记没有等待清理成功

ID: A19

Severity: MEDIUM

Area: Native cache migration

Status: CONFIRMED marker path / UNCONFIRMED device failure

Evidence: android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java:24,85,91,98；src/mobile/nativeCacheMigration.ts:6,26。

Impact: JS 层已做到失败不打成功标记，但 Java versionCode 迁移脚本吞掉异常，1 秒后仍标记完成；升级时 SW/CacheStorage 清理失败可能不按此 versionCode 重试。

Reproduction / Trigger: 升级 versionCode 时 unregister/cache delete 抛错或页面异步清理超时。CLEAR_STALE_WEB_ASSETS_SCRIPT 的 catch 忽略错误；evaluateJavascript 回调没有解析异步结果，postDelayed 无条件写 LAST_CLEARED_VERSION_CODE。未制造真实 WebView 失败。

Root Cause: Java 标记以固定延时代表异步任务成功；TS 的 MIGRATION_VERSION=3 是另一套独立标记，已有该标记的设备不会因此自动重跑 TS 清理。

Recommended Fix: 后续用明确成功握手/结果或安全的启动确认写标记；失败保留重试条件，避免无限 reload，保留 IndexedDB/localStorage 业务数据。

Regression Risk: 中高：启动/覆盖升级路径敏感，不能用卸载或清数据替代验证。

Suggested Phase: P3 升级缓存故障验证


## 5. Regression Review of F01–F09

| 原项目 | 当前审计结论 | 证据 / 说明 |
| --- | --- | --- |
| F01 备份恢复安全 | PARTIALLY CONFIRMED | 五表 Replace 在一个 rw 事务，count 检查和 DB 中途失败回滚通过；设置失败的补偿/部分回退报错存在。A01/A10/A18 阻止称“完整闭环”。 |
| F02 畸形备份校验 | NOT COMPLETE | 当前顶层 required null、非有限数、future DB version 等负例存在；legacyShape 完全跳过业务对象校验，draft 只有 ID 检查，A01 已复现。 |
| F03 标曲事务一致性 | COMMAND BOUNDARY PASS / GLOBAL BOUNDARY FAIL | save/default/activate/deactivate/delete 命令在 repository 事务内；并发命令测试通过。A03 的 seed/refresh 旁路覆盖不在现有测试中。 |
| F04 TypeScript 门禁 | CONFIRMED LOCAL | 当前 typecheck 0 错误，npm script 与 CI 有此步；远端 CI 未验证。 |
| F05 一致性备份快照 | CONFIRMED DB-ONLY | readDatabaseSnapshot 在五表同一个只读事务，现有并发快照测试通过；localStorage 后取样并明确不是同一原子边界。 |
| F06 缓存迁移重试 | TS PASS / NATIVE PARTIAL | TS cleanup 成功后才写 marker，失败重试单测通过；Java 固定延时写完成标记 A19，以及同 vc 不触发 A07，真机覆盖升级未测。 |
| F07 provenance 生命周期 | CONFIRMED TESTED PATHS | 新保存双来源；历史恢复保留目标 calculation 来源、原 creation 来源；缺旧来源不伪造。A02 历史编号竞态是独立开放问题。 |
| F08 架构收敛 | PARTIALLY CONFIRMED | calculations/statistics 无 React/Dexie/UI 依赖；platform 无 UI import；页面无 Dexie table access。Hook 仍协调 storage/backup/calculation，多处列表 helper 留在 db.ts，seed 隐式写入 A03。 |
| F09 发布/仓库追溯 | NOT CLOSED | 本地可读取 APK/version/signature/hash，Build ID/dirty 存在；大量源码/测试/CI 未跟踪及同版本多包 A07；不是正式 Release。 |

明确保留的真实测试（本轮全部通过）：

- src/tests/indexeddb-revisions.test.ts:388 — rolls back all five database tables when backup replacement fails mid-transaction：DB 故障注入、五表原始数据保持。
- :322 — atomically replaces local data and preserves Phase 4A snapshots：当前格式正常恢复。
- :452 — restores a supported dataVersion 4 backup and normalizes its legacy record：合法历史格式完整恢复。
- :516 — exports all database tables from one snapshot while record history and current curves are changing：DB 一致性快照。
- src/tests/standardCurveCommands.test.ts:50,65,80,96,111 — 命令并发与中途写失败回滚。
- src/tests/backup.test.ts:110 — same-format early backups without explicit app markers；:245 required null/malformed objects；:263 future DB version；:271 settings write rollback。
- src/tests/provenanceLifecycle.test.ts:117,134,185 — 双来源保存、历史来源恢复、legacy 不伪造。
- src/tests/nativeCacheMigration.test.ts:58,73,88 — TS 成功标记、SW 失败、部分清理失败重试。

以上证明合法正例与既有故障正例，不证明所有历史变体都已安全校验；不能因为 A01 而否认这些已有测试的价值。

## 6. Mobile / Android Review

统一边界已形成：

- App 层唯一 Android listener：src/platform/androidBack.ts + ElectroCatalysisApp 的 Effect；Web/iOS 不监听，异步注册晚于卸载时移除 handle。
- 纯 Back controller 优先 Overlay > Editor > Secondary > Internal > Root exit；相同层按 DOM/注册顺序。共用可见 X/返回回调，150ms 防重入，不写浏览器 history、不强制切 Calculate。
- BottomSheet、Settings header、标曲编辑器/详情、Record detail 和 Insights 展开注册共享 UI Back 层；卸载释放。嵌套浮层测试目前主要是模拟注册集合，不是完整 React DOM 运行。
- 顶部采用 Capacitor remaining CSS inset；显式 0px 优先于 env，Web 保留 32px。不再把 raw native top 或固定状态栏高度叠加。底部存在 A08，不可扩张为“全部 safe-area 已通过”。
- Sheet 内容自适应，普通上限 min(82dvh,760px)，list 上限 min(78dvh,760px)，header 不参与 body 滚动，close 44×44；drag handle 保留。尾部 22px+safe-area，有 A08 风险，非恒定大空白策略。
- 电解液行无左侧 check，浅绿 selected；13px/650、文字单行区域横滑，页面纵向滚动留给容器。双方向实际 touch 仲裁未验证。
- 母版排序仅 handle 设置 touch-action:none + pointer capture；主体 touch-action:pan-y；5px 激活、auto-scroll、160ms settle、取消/卸载清理；几何测试通过。真实快速拖动/边缘滚动/取消未验收。
- FAB 在 Settings/Records 深层页面由 App 共用 Calculator 图标和同一 CSS；不是“+”。Safe-area 底部位置待测。
- Native 禁止注册 Web SW；TS 与 Java 清理仅针对资源缓存，不删除业务 IndexedDB/localStorage。Java marker 风险见 A19。
- 未确认 predictive-back 动画或软键盘首次 Back 是否只收键盘；没有新增系统手势模拟代码。

必需标记：

~~~text
Safe Area real-device multi-device verification: NOT VERIFIED
Android Back gesture real-device verification: NOT VERIFIED
~~~

仍需小屏/高密度/刘海/手势导航/三键导航、软键盘、嵌套 Sheet、编辑未保存返回、根 Tab 退出和同签名覆盖升级矩阵。本轮没有 adb 安装、卸载、清数据、真实设备备份/恢复。

## 7. Data Integrity Review

### 数据库与持久化边界

Dexie schema v6，五表：reactionTemplates、standardCurves、experimentRecords、experimentDrafts、experimentRevisions。实验编号 &experimentId 唯一索引存在；revision 只有 id/experimentId/changedAt 索引，编号唯一性目前仅备份校验检查（A02）。

新实验+初始 revision 事务内生成同日编号，已有并发测试。历史恢复只有最后写入原子，读取/编号决策未封闭（A02）。标准曲线命令事务包含读取/决定/写入，删除引用校验同时锁 curves+records；正常刷新却重复 seed 全量写（A03）。备份/恢复与 snapshot 特许直接使用 db，不是页面重新直连。

Hook 不直接访问 db.table，但直接引入 ensureSeedData/getTemplates/getCurves/getActiveRecords 等初始化/列表 helper，不能声称“所有访问都已迁入 repository 文件”。存储偏好由 Hook/页面 localStorage 处理，跨存储错误处理不完全一致（A09）。

### Backup / Restore

ID、重复 experimentId/revisionNumber、关联模板/曲线、finiteNumbersOnly、future databaseVersion 检查存在。当前顶层 record/template/curve 字段有验证；草稿和 legacy/nested snapshot 仍不完整（A01）。允许历史缺 provenance 不是缺陷。Replace 不重算历史科学值，记录通过 shared compatibility normalize；不是逐字节复制所有 legacy 派生字段。

五表先 clear 再 write 均在同一事务，故障回滚单测真实使用 Dexie/fake-indexeddb。settingsRestore 局部 key 失败补偿存在；Hook 在后置设置/刷新失败时用旧快照回退，并区分 DB已回退设置失败 / 自动回退未完成，避免假称“未修改”。跨存储和多标签限制见 A18；未验证整个 Hook 在成功 restore、失败 rollback、进程中断的状态闭环。

reactionElectrolyteTemplates、hidden、数组顺序/custom、creationProvenance/calculationProvenance 随备份保存；顺序是数组顺序，不是另一个 sortOrder 字段。没有字段需要人为新增才可备份。

### 反应隔离 / 母版 / 历史条件

四 owner 独立 map：no2-to-oxime、no3-to-oxime、no2-to-nh3、no3-to-nh3。UI/计算通过 electrolyteTemplatesForReaction 或等价明确 owner 边界读取；命令只更改 state[owner]。两个肟分组置顶，氨母版已启用，六条用户提供氨配方保持原文和顺序。

新增/编辑/复制/重排只影响当前 owner。系统默认删除保留 hidden，custom 删除移除；restore 默认恢复内容/顺序/可见性并保留 custom，其他反应不变；明确空列表维持为空。Startup seed marker 与导入 normalize 分开；历史两肟分组和 legacy 共享配方有迁移测试。

当前反应切换重建条件，不带上前一反应的选择。记录保存条件文本快照，母版变化没有反向更新历史的路径。reactionElectrolyteTemplates.test.ts 的 B1–B8/round-trip/hidden/旧分组/失败回退，加 provenanceLifecycle 的历史条件快照测试提供领域证据。多标签同步和管理页本地 templates 副本对外部更新同步未验证，不据此认定跨反应污染。

### 计算与来源

golden cases 覆盖 NO3→NH3 n=8、NO2→NH3 n=6、NO3→Oxime n=6、NO2→Oxime n=4、NO3→NO2 n=2；标曲方向 C=(signal-b)/k，NH3 氮质量单位/稀释、NO2 三类单位、肟质量与秒→小时/面积一致。主 FE=理论电荷/总电荷×100；产率=质量/小时/面积。非法 charge/time/slope 明确错误，负浓度/FE>100 标记异常而非伪造正常值。没有因本轮审计改公式，也没有重新核对外部 Excel 或重算真实实验。

Oxime 的 1.35/1.95 峰位默认曲线/lifecycle scope 有隔离，备份保留字段，切峰重算；但“显式本次选曲”契约 A05 与“没有可用曲线” A13 不闭环。高级参数肟 dilution 不生效是 UI/参数契约发现，不直接宣称应改科学公式。

NH3/NO2 输入、稀释与结果分别存储；切反应会重建输入，可选检测受反应限制；附加 NH3 仅 no3-to-oxime。现有 additionalAnalytes/nitrite/calculation 测试通过；真实交互删除后又添加的页面状态链未进行浏览器验收。

保存记录冻结输入/参数/结果/calculation 快照。新建记录双 provenance，历史恢复不调用计算器；未知旧来源仍未知。单条实验只有当前 record 进入洞察，不按 revisions 重复计数。

## 8. Insights / Statistics Review

全材料当前逻辑正确满足已限定反应后、当前材料/电解液/时间筛选内：

完整条件 → 每条件记录级 FE Mean/样本 SD → 每材料取最高 Mean FE 条件 → 排名。

condition key 包含反应、材料、产物、电位、参比、体积、面积、保存电解液全文规范化、模式及控制量：恒时间按 duration 分组、恒库伦按 charge 分组，不能将恒时间的实际电荷作为设定条件。CYC/反应物浓度仍在保存全文中，不通过当前母版推断旧数据。legacy 模式按历史时间分组并保持未知，不臆造 current mode。

insightsBestCondition.test.ts 已覆盖不同 CYC 条件不平均、用户筛选优先、不同 reference/area/volume/duration/reactant、constant-time/constant-charge。隔离探针确认同电位不同电解液全材料选 80，筛选 KOH 后只选 20。没有全材料跨浓度直接平均的确认问题。

单材料六项基于当前筛选 records，最高/平均 FE 与平均产率受 comparability，实验总数为未删除过滤结果；有效实验是 status=normal、异常为 needsReview，不等于 finite FE 数。比较范围“有效记录”来自 finite/可比 FE 子集：这些含义不同，今后统一命名须保持定义。材料/条件数当前含保存的筛选记录，不额外排除 needsReview。

单材料核心最佳电位、图表 Mean ± SD 按电位；平行实验组按完整条件，因此有 A04。电解液对比又按电位+电解液分组，不含所有 duration/control 条件，不能无条件称其 n 为完整实验重复数；与 A04 一并统一契约。

n=1 的 detection、当前 potential point、core summary 没有 SD，± 不显示；样本 SD 用 n-1。legacy calculateParallelGroups 的 numeric std=0 兼容 API 仍存在，当前生产调用检索未命中，不能当作正在显示 ±0 的证据。若重用，需先升级该旧分组契约（它不含电解液，manual key 仅 groupId）。

单点图保留；电位按数值排序；percentage/tooltip/error bar 读 ViewModel，不重算实验。原始记录关联 point.recordIds。全部材料排名只展示高亮第一名、展开电位+电解液，没有重复 best-material summary；单材料展示最佳电位/FE/coverage+图。

日历本地与 UTC 错位 A11 已复现。小屏溢出、单点 ErrorBar 的最终 Recharts 样式、keyboard/tooltip 不在本轮视觉验证范围。

## 9. UI Consistency Review

总体仍是圆角 card、低饱和绿色强调、浅背景、中性色层级；主页面共享 page-header token 与底部导航。未发现页面复制第二套 BottomSheet/NumericRow/ConfirmSheet/SingleSelectSheet/FilterChip 实现。共享 CSS 带上下文变体是刻意设计，不等于重复组件。

| 范围 | 代码/契约状态 | 实际视觉/交互 |
| --- | --- | --- |
| Header | 同 page-header；Calculate 单独 gap=8px，其余14px；标题与反应选择同一 topbar | NOT VERIFIED |
| Calculate 输入 | 单外卡、顶部4px、56px参数行、去实验数据/检测数据重复标题、检测后清空、共享检测卡 | 静态契约 PASS；长文本真实高度未测 |
| 检测操作 | 移除/检测平行12px，移除加粗及44px hit-area；Oxime额外峰行/单分割线 | 静态契约 PASS |
| 高级参数 | 各模块修改15px，与同列标题一致；公式+R²共享 CurveSummary；公共参数末尾 | 显示结构 PASS；实际 Oxime 参数绑定 A05 |
| 标曲详情 | 不重复公式/k/b；R²与范围固定2列、值右对齐；source/basic嵌套于detail；新建入口末尾 | 代码一致；极端公式长度/大字号待视觉测 |
| Filters | Records/Insights共享 FilterChip/MaterialFilter、默认中性色，active/clear统一；所有反应有电解液筛选 | Clear键盘语义 A12；触摸待测 |
| Sheets | compact/list不同最大高度，共享header/close/body，拖动框保留 | Focus/Escape A12，safe bottom A08 |
| 母版编辑 | 母版名称+电解液配方，说明只保留必要文本；保存前后层级、复制/删除沉底 | 静态SSR PASS，真实pointer链待测 |
| Settings/About | 主题/默认参数/UI reset 可操作；native隐藏PWA安装；AppInfo版本/存储/说明/许可 | 静态契约 PASS |
| Diagnostics/FAB | version/vc/BuildID/Git/dirty/time/schema/calculation集中诊断；Settings/Records共用计算FAB | 真实安全区位置待测 |

没有将截图/源码字符串检查写成真实 UI 通过。Source-string 测试可防文案/选择器回退，但不能证明像素与事件结果。

## 10. Coverage Gaps

优先补现有测试未拦截的路径，而不是只增加数量：

1. 畸形 legacy 对象、含草稿导入、nested snapshot/type/peak/正值校验；保持合法旧数据正例（A01）。
2. 实际 application.restoreExperimentRevision 的双并发、不同目标、软删除交错及重复编号导出（A02）；旧 DB 测试主要手工构造事务，provenance 测试 mock repository。
3. seed/getCurves/getTemplates 与曲线切换/创建/删除交错，而不仅测 command 与 command（A03）。
4. 单材料跨电解液/时长/模式的 Mean/SD/n/coverage 统一预期；旧测试目前把混合行为锁成正确（A04）。
5. 肟明确 selected ID 的实际结果/快照与 UI 预览一致；可编辑 dilution 的适用性；缺当前曲线禁算/提示（A05/A13）。
6. autosave/backup snapshot 读取拒绝及界面反馈；restore 成功/补偿失败/草稿同步/多标签写入互斥（A09/A10/A18）。
7. UTC±时区、跨午夜日历/筛选/导出（A11）。
8. 挂载 UI 后的 Back layer Effect 更新、DOM层次、StrictMode卸载、焦点恢复、Escape、触摸拖动/横滑/纵滑（A12/A14）。
9. Java缓存脚本失败/延迟完成的成功标记，及同签名新vc覆盖升级；不是仅 TS 单测（A19/A07）。
10. 多设备 Safe Area/IME/手势 Back 矩阵，及大数据性能预算（A08/A14/A17）。

本轮没有新增测试，符合只审计要求。没有运行 coverage instrumentation，不能提供可信分支覆盖率百分比。

## 11. Dependency / Build / Release Review

### 依赖与工具链

完整 audit 141 条影响包（不是141个独立漏洞）；15 个直接声明包、126 个传递受影响条目。生产5包：next critical，postcss/nanoid/sharp high，baseline-browser-mapping moderate。工具链中的 vinext、react-server-dom-webpack、vite、wrangler 等虽在 devDependencies，可能参与构建/服务器执行；不能仅以 omit=dev 排除服务风险。Next公告可达性 A06 未验证。

本轮未升级或自动修复。当前 docs/DEPENDENCY_AUDIT_2026-09-30.md 数值与实测一致。签名由明确本地 debug.keystore 提供，应用版本 appMeta 与 Gradle一致；package.json 的0.1.0是 npm metadata，不误判为 APK 版本错误。

### APK / 磁盘只读扫描

扫描 outputs/**/*.apk 与 android/app/build/**/*.apk，58文件，总267,681,660 bytes（约255.28 MiB）。只是这两个根目录，不声称整块磁盘都扫过。没有删除/移动任何一个。

SHA 完全重复组仅一个：

- outputs/app-debug-1.0.8.apk 与 outputs/app-debug.apk。
- 两者4,426,137 bytes；SHA=5DE29E6B8E18863A0FC9C8B0CC7CA235E303F82AE365B9879B977704BDE59D0B。
- 仅候选重复；需要用户确认保留策略。通用 outputs/app-debug.apk 是历史旧包，不是当前构建路径。

近期独立副本已逐一用 apkanalyzer 读取 manifest（不只猜文件名）：

| 副本相对路径 | Version / vc | bytes | SHA-256 |
| --- | --- | ---: | --- |
| outputs/releases/1.0.56-vc57-2026-09-30/electrocatalysis-lab-1.0.56-vc57-debug.apk | 1.0.56 / 57 | 4,959,783 | A5C51E32CC76E12D5B9DCE5AED08CE5ED003925221F23A1120CC6988622603F9 |
| outputs/releases/1.0.57-vc58-2026-09-30/electrocatalysis-lab-1.0.57-vc58-debug-copy.apk | 1.0.57 / 58 | 4,621,961 | 6BE7E05C666CC20CAAC4577A2B6195A5F5757CA68AABEAE94D96276D73BFD152 |
| outputs/releases/1.0.58-vc59-2026-09-30/electrocatalysis-lab-1.0.58-vc59-debug-copy.apk | 1.0.58 / 59 | 4,621,897 | A108663448D480C9F91D39641C303F5EB21179D413F97515BD467AE6138586DD |
| outputs/releases/1.0.58-vc59-2026-09-30-safe-area/electrocatalysis-lab-1.0.58-vc59-safe-area-debug-copy.apk | 1.0.58 / 59 | 4,967,323 | 7051639671C0E25D6DD8BBE843BED5F5E9007BB929ADD1EAC1BB8E865F628F45 |
| outputs/releases/1.0.58-vc59-2026-09-30-android-back/electrocatalysis-lab-1.0.58-vc59-android-back-debug-copy.apk | 1.0.58 / 59 | 4,968,048 | D10F4EA120F754D52B240EBB517F2088683E3936A3F14128ECA2167268FAF897 |

单凭不同 hash 不证明功能不同（Build ID/time、签名也会改变）；但同版本多阶段路径、相差体积及已有阶段修改说明足以要求独立 manifest。其余老APK只核对文件/hash，不逐个解包宣称版本正确。历史 phase报告保存当时事实，不用今天新构建 hash 覆盖旧报告。

目录递归文件逻辑体积（不含文件系统分配、工具SDK、Git对象或设备 IndexedDB）：

| Directory | files | bytes | 属性/处理建议 |
| --- | ---: | ---: | --- |
| node_modules | 46,751 | 833,213,970 | 最大工具/依赖空间；可重装但本轮不删 |
| outputs | 83 | 263,409,184 | 历史包/manifest；仅人工批准后归档治理 |
| android | 710 | 26,096,828 | 含可重建产物及原生源码，不可整目录清理 |
| work | 144 | 16,390,311 | ignored辅助/历史文件；用途确认后再整理 |
| dist | 53 | 4,398,091 | Web生成物 |
| dist-mobile | 14 | 1,103,351 | Mobile生成物 |
| src | 128 | 903,618 | 业务源码/测试 |
| docs（写新报告前） | 58 | 352,175 | 文档 |
| .wrangler | 8 | 45,859 | 本地工具状态 |

APK总量包含 android 内文件，不能再与目录表相加冒充无重叠总量。node_modules约794.61 MiB，outputs约251.21 MiB，远大于src。没有磁盘可用空间/真实业务DB体积数据；不推断设备存储不足。

### 架构和文档状态

| 文档 | Currentness | 依据 |
| --- | --- | --- |
| docs/STATISTICS_ARCHITECTURE.md | CURRENT | 纯数学依赖方向、样本SD、legacy边界符合代码 |
| docs/DATABASE_ACCESS_ARCHITECTURE.md | PARTIALLY STALE | 模块表仍正确，但原子边界描述需补 A02/A03 的决策/初始化漏洞 |
| docs/APPLICATION_LAYER.md | PARTIALLY STALE | 命令分层正确，“restore revision transaction”不足以说明整个决策原子性 |
| docs/CALCULATION_VERSIONING.md | CURRENT | 双来源/legacy未知/恢复不重算测试符合 |
| docs/SETTINGS_PAGE_ARCHITECTURE.md | CURRENT | 门面/组合/母版页面/共享原语仍对应 |
| docs/ARCHITECTURE.md | PARTIALLY STALE | 全材料旧电位聚合描述、SettingsPage技术债段落过时 |
| docs/DATA_FLOW.md | PARTIALLY STALE | 仍写必须具体材料，旧图未表达全材料完整条件/电解液筛选 |
| docs/DESIGN.md | PARTIALLY STALE | 仍规定氨母版暂未启用，和最新需求/代码冲突；主视觉token仍适用 |
| docs/ui/GLOBAL_UI_SPEC.md | CURRENT（静态边界） | shared token、remaining top、Back/Sheet职责匹配；底部实测未保证 |
| docs/ui/CALCULATE_PAGE_SPEC.md | PARTIALLY STALE / implementation gap | 布局契约新；具体草稿选曲/缺曲线条款实现存在 A05/A13 |
| docs/ui/INSIGHTS_PAGE_SPEC.md | CURRENT UI / semantic gap | 当前双模式/筛选/日历结构匹配；A04/A11 不能由冻结状态证明正确 |
| docs/ui/RECORDS_PAGE_SPEC.md、SETTINGS_PAGE_SPEC.md | CURRENT（审阅范围） | Header/filters/深页FAB及信息架构匹配 |
| docs/BACKUP_RESTORE_INTEGRITY.md | PARTIALLY STALE | “验证所有业务对象”范围比实际广；事务内部描述正确 |
| docs/DEPENDENCY_AUDIT_2026-09-30.md | CURRENT | 实际141/5匹配 |
| docs/APK_HISTORY_AUDIT_2026-09-30.md | STALE AS CURRENT INVENTORY | 当时55文件快照合理，今天58，旧 original/archive pair已被正常重建打破 |
| docs/releases/ 与阶段报告 | HISTORICAL SNAPSHOT | 不当作今天门禁/库存，保留当时时间与hash事实 |

没有因目录存在 db/worker 就删脚手架：worker 仍是 Vinext/Cloudflare Web entry 与图片适配；db 的 D1 getDb 不是当前本地实验持久层。生产无调用的兼容候选 calculateParallelGroups、旧 headline/monthly派生以及空src/pages需清单确认。utils/fileDelivery.ts 在审计开始时已被删除，现有调用已走 platform/fileExport；该删除不是本轮动作。

## 12. Recommended Remediation Phases

这只是后续建议，不是本轮已执行的修复。

| 阶段 | 目标 | 验收重点 |
| --- | --- | --- |
| P0 | A01/A02/A03 数据与事务，A09/A10 故障反馈/恢复状态；先验证 A18 | 合法旧备份不误杀；畸形拒绝且数据库不动；并发restore编号唯一；刷新不覆盖切曲；失败不假报成功；草稿与界面策略一致 |
| P1 | A04/A05/A11/A13 参数、统计、日期语义 | 不改历史科学结果；指定ID预览/计算/快照一致；同条件Mean/SD/n与coverage一致；筛选优先；时间键统一；缺曲线可解释 |
| P2 | A06/A07 依赖及发布治理 | 独立升级分支/授权；完整门禁；可恢复源码+manifest+SHA；版本/签名一致；远端CI真实运行；不把Debug当Release |
| P3 | A08/A12/A14/A19 移动/交互/升级实测 | density/remaining inset统一；手势Back逐层；IME/嵌套层/焦点/触摸/排序；清理失败不误标成功；同签名覆盖升级数据保留 |
| P4 | A15/A16/A17 架构、文档、性能/空间 | 消费者证据再删兼容；更新规格不回退已批准功能；容量基准后优化；仅用户批准后清历史APK |

P0/P1应小步分开，避免一次同时改 db schema、计算公式、恢复/统计和UI。若A18在并发故障测试证实丢写，需升为HIGH/CRITICAL并优先治理；当前不假称已复现。

## 13. Do Not Fix List / Git Status / Scope Statement

本轮刻意不做：

- 不实施任何 Finding 修复、不补测试、不换算法/公式、不改输入与参数快照。
- 不改数据库/备份 schema、版本、Android 安全区/Back/缓存配置。
- 不运行 npm audit fix，不升级依赖，不格式化项目。
- 不删除大模块、legacy字段、兼容API、Cloudflare/D1脚手架、node_modules、work或旧APK。
- 不 commit/push/tag/release，不清业务数据，不卸载/安装设备应用。
- 不更新已有 design/architecture/阶段报告；只新建本审计报告。
- 不把代码静态契约/绿灯构建当作真机验收，不把包告警当成已利用漏洞。

构建前后已比较147个源码/测试/关键配置SHA，变化=0。Git tracked变更与审计前一致；审计新增且唯一新增的非生成物是本文件。此前的 src/utils/fileDelivery.ts 删除及所有其他 M/?? 都是进入本轮前已存在的状态。输出APK/资源是被文档允许的构建步骤重建的ignored生成物，独立副本不变。

以下为完成报告后的完整 git status --short（路径为当前仓库相对路径；63→64 untracked条目，目录项为聚合）：

~~~text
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
~~~

明确声明：本轮只审计。未修改生产代码。未修改测试、配置或版本号。未 commit。未 push。未发布正式 Release。未删除/移动历史 APK。
