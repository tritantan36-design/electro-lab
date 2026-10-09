# Audit Remediation Phase 1 — Scientific & Data Integrity

执行日期：2026-10-09（Asia/Shanghai）。依据：`electrocatalysis_lab_audit_remediation_phase_1_scientific_data_integrity_prompt.md`、`FULL_PROJECT_POST_CHANGE_AUDIT_2026_10_08.md`。

## 1. 范围、基线和 Git

本轮只处理 A01、A03–A07 及其回归，不处理 A02、A08–A11，不执行 Release 或 Stable promotion。

- Starting HEAD：`b5069331618ae38f4fdcd970ee30031cb5c2debb`。
- Final HEAD：`b5069331618ae38f4fdcd970ee30031cb5c2debb`（未提交）。
- 起始 tracked 工作区和 index 均无改动；唯一 untracked 文件为既有 `docs/FULL_PROJECT_POST_CHANGE_AUDIT_2026_10_08.md`，予以保留。
- 已实际执行起始 `rev-parse`、最近 12 条 log、status、工作区/index name-status、diff check；没有 reset/stash/clean。
- 最终代码与报告保留为未提交修改；index 为空，没有使用 `git add .` 或 `git add -A`。
- 最终 `git status --short`（12 个 tracked 修改、9 个 untracked；其中既有审计报告不是本轮改写）：

```text
 M src/application/standardCurves/standardCurveCommands.ts
 M src/calculations/ammonia.ts
 M src/calculations/oxime.ts
 M src/features/backup/backup.ts
 M src/features/experiments/records.ts
 M src/features/standardCurves/curves.ts
 M src/hooks/useElectroLab.ts
 M src/tests/calibrationInteractionUi.test.tsx
 M src/tests/phase7eWorkflow.test.ts
 M src/ui/pages/RecordsPage.tsx
 M src/ui/settings/SettingsPageContent.tsx
 M src/ui/settings/StandardCurveDetailPage.tsx
?? docs/AUDIT_REMEDIATION_PHASE_1_SCIENTIFIC_DATA_INTEGRITY_REPORT.md
?? docs/FULL_PROJECT_POST_CHANGE_AUDIT_2026_10_08.md
?? src/calculations/calibrationUnits.ts
?? src/features/standardCurves/editorValidation.ts
?? src/tests/auditRemediationPhase1.test.tsx
?? src/tests/auditRemediationPhase1Browser.test.ts
?? src/tests/fixtures/scientificIntegrity.html
?? src/tests/fixtures/scientificIntegrity.tsx
?? src/utils/dateOnly.ts
```

- App 仍为 **1.0.61 / vc62**；private tooling package 仍为 0.1.0。
- Dexie v6、backup schema v1 / backupVersion 1、record/snapshot schema 和 `electrocatalysis-core-v1` 均未修改。

## 2. 先红后绿证据

正式测试：

- `src/tests/auditRemediationPhase1.test.tsx`：修复前首轮 16 项中 11 FAIL、5 PASS，明确复现 unsupported NH3 command/calculation/UI、legacy derive、fitted range 入口、explicit peak 冲突和 duplicate current。
- `src/tests/auditRemediationPhase1Browser.test.ts`：修复前 Tokyo 浏览器实际保存 2026-10-09 后重开为 2026-10-08。首轮其他时区曾受测试导航竞态影响；不将这些超时冒充日期缺陷证据。修正测试等待目标页面和重新打开新 current 后，三个时区全部通过。
- 补查 A04 加载路径时，新增 `loading/normalization must not invent missing saved bounds from fit or builtin` 先 FAIL（实际 0，预期 undefined），再修改 normalization，使缺失范围在真实加载/再次编辑中也保持为空。
- 最终本阶段新测试为 **34 项单元/数据层 + 11 项浏览器 = 45 项**，定向复测全部通过。

Oxime unsupported unit 是本阶段读取固定 mmol/L calculation contract 后识别的同类输入边界问题；原审计直接复现的是 NH3。两者在报告中分开，不把新增发现描述为原审计已有真机发现。

## 3. A01 — 单位契约 / FIXED

### 根因

NH3 可以保存任意 concentrationUnit，但公式实际只解释 mg-N/L；Oxime 同样固定解释 mmol/L。原逻辑不能安全解释其他单位，却没有拒绝。

### 修复

- 新增 type-specific `CALIBRATION_UNITS`：NH3 仅 `mg-N/L`；Oxime 仅 `mmol/L`；NO2 保留已实现的 `mg-N/L`、`mg-NO2/L`、`mg-NO₂⁻/L`（同一种单位的既有拼写）和 `mmol/L`。
- 手动/拟合编辑器：NH3/Oxime 单位只读；NO2 通过既有 SingleSelectSheet 选择已实现单位，不再允许自由输入。
- 已存在的不支持单位保留原值并明确提示，不偷偷改标签为 canonical；若需修正，应人工重新建立正确标曲。
- `saveStandardCurveCommand` 在写入/降级 current 前拒绝不支持单位；set-current 边界也拒绝这种标曲。
- NH3/Oxime calculation 入口先 assert 单位，沿现有 throw → calculationError/null result → 禁止保存合同 fail closed。
- 不增加新换算，不修改氮摩尔质量、电子数、FE/Yield 运算。NO2 原有换算实现不变。

### 复测与为何原复现不成立

command 直接提交 mmol/L NH3 返回 `ok:false`，曲线全表保持不变；import/legacy unsupported NH3/Oxime 直接 calculation 抛出明确单位错误，不再按固定单位静默输出。Chromium 真实页面确认 NH3 单位没有可编辑输入；绕过 UI 调 command 仍被拒绝。所有 analyte 已实现单位的 command 正例均通过。

## 4. A03 — 旧记录派生 / FIXED

### 根因

derived draft 直接展开旧 inputSnapshot，其中缺少 curveId/overrides 时，hook 使用 current curve 和当前 template defaults，忽略 parameterSnapshot 中真实保存的参数。

### 修复

- `buildDerivedExperimentInput` 从 parameterSnapshot 的 curve snapshot / 明确 ID / 保存的完整 curve 恢复 identity，而不是使用 current。
- 显式带入保存时稀释倍数、体积、面积、参比、FE 极差阈值以及 NO2 稀释设置；附加检测的已保存 curve identity/稀释参数也优先恢复。
- hook 使用 source record 的完整 template snapshot 作为派生基线；因此保存时的其余模板语义也不会被 current template 替代。草稿仍可通过现有入口显式修改参数。
- 恢复源 identity 不足时明确拒绝自动派生；Records 页面显示返回错误，不假装已成功载入。
- 源记录/模板不可用、源 curve 缺失或无效、type/明确 peak 不匹配时，不 fallback current，result 为 null，要求重新选择/创建。
- saved ID 对应的 Oxime peak 从保存时 snapshot 取值；用户显式重新选择其他有效 curve 后，才使用新的选择。
- 原记录、revision、历史 inputSnapshot、parameterSnapshot、result 均不回写。

### 复测与为何原复现不成立

正式 legacy input 无 curveId/overrides，而 parameterSnapshot 绑定 v1；之后 current 已变 v3。派生草稿仍绑定 v1，参数为 37 倍 / 17 mL / 2 cm² / saved reference / 阈值 4，而不是当前 999 倍 / 99 mL / 9 cm² / current reference / 阈值 50。

真实 Chromium + production hook 另测 normal、missing、invalid、type mismatch、peak mismatch、Oxime 1.95 六条路径：正常路径结果与原保存结果一致且可另存；异常路径不产生结果，保存被拒，显式重选后才恢复。源记录读取前后 deep equality 不变。新保存的是派生记录，不是覆盖原记录。

## 5. A04 — 可编辑有效范围 / FIXED

### 根因

fitted editor 隐藏旧 validMin/validMax，旧上限 2 与缩小后的最大点 1.5 冲突，用户无法修正；此外读取 normalization 会将缺失范围从 fit/builtin 隐式补出。

### 修复

- 恢复基本信息内的两个紧凑 NumericRow：有效下限、有效上限，不恢复大块结果/说明卡。
- bound 状态可修改，保存时保留空值；不自动扩展为标准点全区间。
- 共用范围校验：有限数、min ≤ max；有值的边界必须在当前标准点支持区间内。
- normalization 保留原 validMin/validMax，不从 fit/builtin 伪造缺失有效范围。拟合点区间仍用于拟合图和支持区间校验，与用户有效范围是不同概念。

### 复测与为何原复现不成立

浏览器将最大点 2→1.5、validMax 仍 2 时明确拒绝；将可见 validMax 改为 1.5 后成功保存新版本。扩大最大点为 3 时保留用户较窄的 1.5；删除边界点后旧范围被正确阻止，修正到 1 后可保存。空范围首次保存、加载和重开编辑均保持为空；旧版科学参数/points/timestamps 不变，仅 old current 标记按既有事务降级。

## 6. A05 — 建立日期 / FIXED

### 根因

local midnight → UTC ISO → slice(0,10) 混用了日期与时刻语义，UTC+ 时区重开时回退一天。

### 修复

- 新增 `encodeDateOnly` / `decodeDateOnly`，手动/拟合编辑器及详情建立日期统一使用。
- 新 date-only 按 UTC midnight 编码，并按其 UTC 日历日期解码，不受查看设备时区影响。
- 验证 YYYY-MM-DD 和实际日历日期，拒绝非法日期。
- 既有 builtin UTC-midnight 日期保留日历值；旧 editor 非 UTC-midnight ISO 按本地日期解码，以兼容同一时区的旧保存行为，不批量写回历史。
- 未添加 schema，不更改 createdAt/updatedAt 真实时间戳语义。

### 复测与为何原复现不成立

真实 Chromium 分别使用 Shanghai（UTC+8）、Tokyo（UTC+9）、Bogota（固定 UTC−5），每个时区验证普通日期、月末、年末、闰日：2026-10-09、2026-01-31、2026-12-31、2028-02-29，断言输入日期 = 重开日期，同时核对新存储 ISO。拟合编辑器另验证 2026-12-31 重开。非法日期单元负例通过。

兼容边界：旧 ISO 若没有记录创建时区，无法无损推断用户在另一个时区输入时的原始 calendar date；本阶段不猜测或迁移这类历史元数据。新编码不存在该歧义。

## 7. A06 — explicit ID / explicit peak / FIXED

以前函数参数默认 peak=1.35，但 explicit ID 分支忽略 peak。现在参数是 optional：

| 请求 | 结果 |
| --- | --- |
| explicit 1.35 + explicit 1.35 | exact ID |
| explicit 1.95 + explicit 1.95 | exact ID |
| explicit 1.95 + omitted peak | exact ID 决定 peak |
| explicit 1.95 + explicit 1.35 | null |
| explicit 1.35 + explicit 1.95 | null |
| no ID + peak 1.95 | 1.95 current |

无 ID 且无 peak 的既有默认 1.35 行为保持；非 Oxime 不受 peak 匹配影响。正式矩阵通过，真实派生 1.95 路径也通过；原冲突调用现在返回 null，而不是偷偷返回 1.95。

## 8. A07 — 恢复 current 一致性 / FIXED

### 根因和修复

过去只校验字段、ID 和引用，未限制同 selection group current 数量。现在 validateBackup 以 type + Oxime peak 分组，最多一个 current；保留旧 builtin default 推断兼容，但不写入 incoming 数据。current Oxime 必须有可识别 peak，否则无法确定 selection group，明确拒绝。

不要求合法 historical curve 拥有 parentCurveId/supersededBy 或新 lineage metadata；不提升 backup schema，也不重算或重标历史记录。

### 复测与为何原复现不成立

- 两个 NH3 current、两个 NO2 current、两个 Oxime 1.35 current 都被 validation 拒绝，error 明确指出多个 current。
- `replaceDatabaseFromBackup` 在事务 clear/bulkPut 之前抛 validation phase error，曲线表前后相同。
- 1.35/1.95 分别各一个 current、正常 current + parentless history 都可通过并完整恢复；既有当前/历史备份及 normalize 兼容回归继续运行。
- production hook + RestoreCoordinator 浏览器测试确认，拒绝 ambiguous backup 后 curves、records、templates、revisions、localStorage、当前 input 全部保持一致，没有部分应用 settings/UI。

## 9. 修改文件

产品源码（直接对应六项 finding）：

```text
src/calculations/calibrationUnits.ts                         A01 allowlist/assert
src/calculations/ammonia.ts                                  A01 entry guard only
src/calculations/oxime.ts                                    A01 entry guard only
src/application/standardCurves/standardCurveCommands.ts       A01 save/set-current guard
src/features/experiments/records.ts                          A03 derived draft
src/hooks/useElectroLab.ts                                   A03 saved baseline and fail-closed
src/ui/pages/RecordsPage.tsx                                 A03 visible derive error
src/features/standardCurves/curves.ts                        A04 missing bounds / A06 peak contract
src/features/standardCurves/editorValidation.ts              A04 range validation
src/utils/dateOnly.ts                                       A05 helper
src/ui/settings/SettingsPageContent.tsx                      A01/A04/A05 editors
src/ui/settings/StandardCurveDetailPage.tsx                  A05 date-only display
src/features/backup/backup.ts                                A07 validation
```

测试/夹具：

```text
src/tests/auditRemediationPhase1.test.tsx
src/tests/auditRemediationPhase1Browser.test.ts
src/tests/fixtures/scientificIntegrity.html
src/tests/fixtures/scientificIntegrity.tsx
src/tests/calibrationInteractionUi.test.tsx
src/tests/phase7eWorkflow.test.ts
```

既有 UI 断言仅按新要求改动：拟合范围由“没有”变为“存在”；字体断言精确定位“标曲类型”，避免只读单位新增后产生 strict mode 多匹配。没有删除或跳过失败用例。

必要新增文档为本报告；既有全项目审计报告保持原文，未顺手清理历史记录/状态。

## 10. 验证结果与证据

最终全门结果：**全部 PASS**。最终完整验证在 2026-10-09 09:44–09:47（Asia/Shanghai）执行；所有命令 exit code 0。

| 实际验证命令/范围 | 最终结果 |
| --- | --- |
| 定向 Vitest，14 个文件，maxWorkers=2 | 235/235 PASS |
| `npm run test -- --maxWorkers=2`，全部测试 | 70 files / 861 tests PASS；无 skipped/unhandled error |
| `npm run lint` | PASS；0 warning/error |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `npm run android:debug` | PASS；assembleDebug 成功 |
| `git diff --check` | PASS |
| `npm ls --depth=0` | PASS |
| `node scripts/check-local-images.mjs` | PASS；真实 Worker/Vinext 本地图片路径及非法宽度验证 |

定向集合包含：本阶段两份新测试、curveVersionedEditing、standardCurveCommands、applicationCommands、records、backup、phase7cPersistence、phase7bSemantics、calculateManagementWorkflow、androidBack、phase7dInteraction、phase7dNative、phase7eWorkflow。覆盖真实 Dexie 插入失败事务回滚、历史曲线/实验不可变、备份恢复兼容、dirty confirmation、保存失败保留及重试、Android Back 合同与 host/浏览器 IME sanity。

本阶段新测试 45/45 PASS；它们包含在 861 项全量结果中，不重复累计为 906 项。

日志目录：`.release-work/audit-remediation-phase1-20261009/verified/`（ignored，每命令 log + JSON receipt + GATE_RESULTS.json）。

第一轮失败日志保留在父目录：旧 UI 定位器多匹配，以及默认高并发引发 Windows `UNKNOWN watch` / `Insufficient system resources`。第二轮 `final/` 保留 A04 normalization 补充负例的真实失败。最终验证限制测试 worker=2，只减少并发，不缩减用例或降低断言；未改 package scripts、测试全局配置或安全策略。

## 11. 保持不变和验收边界

- 未批量改 curve.unit、未重算旧实验、未覆盖旧 snapshot/result/revision。
- 保留原版本化 insert-only、版本分配、current demotion、Dexie transaction/rollback；没有重写事务。
- FE/Yield 核心公式、摩尔质量、电子数、NO2 换算、Insights complete-condition/Mean/SD/n/ranking/electrolyte comparison 均未修改。
- schema、依赖和 lockfile、braces patch/exception、signing、Release scripts、版本号均未修改。
- 只构建 Android Debug 验证工程可编译；不将浏览器/host Back/IME 测试冒充真机验收，不构建或签名 Release，不产生新的 Stable authority。
- 原 Stable artifact 实际复核 SHA256 仍为 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，未改归档/manifest。
- offline recovery 仍为 PENDING / NOT VERIFIED；不宣称 public/immutable Stable distribution readiness。
- 测试使用隔离浏览器和 synthetic DB，未改用户正在预览的真实记录/标曲。

## 12. Remaining open

| Finding | 状态 |
| --- | --- |
| A02 dependency security | OPEN；本轮未升级、未扩大 exception、未重跑安全豁免发布流程，发布仍被阻断 |
| A08 documentation drift | OPEN；未统一改设计规格/历史状态 |
| A09 broader test debt | OPEN；仅补本阶段必要回归与精确定位，不宣称已清偿全部测试债务 |
| A10 architecture | OPEN；无架构重构或死代码清理 |
| A11 performance/build maintenance | OPEN；既有 chunk/Gradle 警告不作为本阶段已解决 |

## 13. 最终结论

```text
AUDIT REMEDIATION PHASE 1 PASS
A01 FIXED
A03 FIXED
A04-A07 FIXED
NO P0 SCIENTIFIC-CORRECTNESS FINDING REMAINS IN PHASE-1 SCOPE
READY FOR AUDIT REMEDIATION PHASE 2 — DEPENDENCY SECURITY
```

这是本阶段范围内的修复通过，不是整个项目无问题或 Stable-ready 的结论。A02 仍 open，发布继续阻断，offline recovery 仍 PENDING / NOT VERIFIED。

**STOP。本轮不提交代码、不自动开始 A02、不升级依赖、不构建 Release、不 bump 版本、不升级 Stable；等待 owner 审阅本报告。**
