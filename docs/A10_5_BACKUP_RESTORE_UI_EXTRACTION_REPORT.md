# A10-5 Backup / Restore UI Extraction Report

## 1. Executive Summary

2026-10-10。DECISION B: **MINIMAL UI EXTRACTION JUSTIFIED**。仅将数据管理页面展示与备份预览 body 迁入一个 props-only 文件，未迁移文件输入、preview/confirm 状态、对话框生命周期、校验/恢复/导出回调或任何 persistence owner。
新增两个真实 Chromium 边界回归，复用原 product fixture 与真实 useElectroLab/Coordinator/Dexie 恢复链。

## 2. Scope / Non-Scope

生产改动仅 SettingsPageContent.tsx 与 backup/BackupRestorePresentation.tsx。
新文件导出 BackupRestoreSection、BackupPreviewContent；前者渲染按钮/存储信息，后者渲染已校验 payload 摘要和取消/恢复按钮。
不修改科学计算、schema、compatibility、RestoreCoordinator、draft queue、snapshot/replacement、settings/UI compensation、delivery、Back registration、busy guards、版本/依赖/签名/security。无新 Context/Store/Service，无 Release/Stable promotion/tag/push。

## 3. Starting Git / Source Identity

实际 clean START_HEAD:
`18562a5bf7d2cfda2116eb02b77312bc182f29e7`。
已检查 HEAD、log -25、status、unstaged/staged name-status、diff --check；A10-4 完整存在，无已有 owner 修改。
重新计算 canonical electrocatalysis-source-v2-lf START_SOURCE_DIGEST:
`693cb115a4805985e5b6e95043e3c40dc67685e13c5bb28e4cfd3ab29b561be8`。
历史 identity 仅作参考，不直接采用。

## 4. Existing Backup / Restore Architecture

以下调用链来自实际源码，不是新设计：

```text
Settings exportJson
 → deliverBackup(lab.createBackup, serialize, deliver)
 → useElectroLab.createBackup
 → readDatabaseSnapshot: one readonly transaction, five tables
 → normalizeExperimentRecord + createBackupPayload
 → JSON.stringify
 → saveOrShareFile: Web download / Capacitor cache-write + share + cache cleanup
 → summarizeBackup + success toast only after awaited delivery

Settings fileRef / hidden input → importJson
 → file.text → JSON.parse → validateBackup → warnings / preview state
 → existing BottomSheet preview → existing ConfirmSheet
 → restoreBackup → lab.importBackup
 → save-in-flight guard → RestoreCoordinator.run / duplicate busy guard
 → pause: isRestoreInProgress + preference lock + await draftQueue.pause()
 → snapshot: DB + settings + localStorage keys + input + compensating payload
 → replaceDatabaseFromBackup: validation + rw five-table transaction + count verification
 → restoreBackupSettings → theme / threshold / electrolyte UI state
 → synchronize: reload templates/curves/draft/records + await input React commit
 → coordinator finish(safe): unlock prefs / restore flag / epoch / autosaveBlocked
 → guarded effect resumes from committed input
failure after replacement:
 → rollbackDatabase → rollbackSettings → rollbackUi (all attempted)
 → explicit compensated / incomplete-compensation error
 → finish(safe), unsafe case keeps autosave blocked
```

readDatabaseSnapshot 的真实集合为 reactionTemplates、standardCurves、experimentRecords、experimentDrafts、experimentRevisions。导出 hook 默认 payload 不 includeDrafts；read snapshot 仍读五表，补偿 payload 明确 includeDrafts=true。这些范围完全保持，不因为展示文案推断额外导出域。

## 5. Responsibility / Ownership Map

| Concern | Current owner | Extract? | Risk |
| --- | --- | --- | --- |
| Backup/import/record-export/recycle rows + storage counts | new BackupRestoreSection | YES, presentation only | Low |
| Preview summary / action body | new BackupPreviewContent | YES, presentation only | Low |
| fileRef / hidden input / file.text / parse | SettingsPageContent | NO | Medium |
| validateBackup / warnings / preview state | canonical validator + parent/reducer | NO | High |
| ConfirmSheet content and confirmRestore state | SettingsPageContent / shared primitive | NO | Medium |
| exportJson / restoreBackup / toast timing | SettingsPageContent | NO | High |
| createBackup / importBackup / UI resync | useElectroLab | NO | Critical |
| duplicate restore / compensation order | RestoreCoordinator | NO | Critical |
| pause/drain/latest-pending-wins | DraftPersistence / hook effects | NO | Critical |
| DB replacement / transaction rollback | backup/restore.ts / Dexie | NO | Critical |
| settings key compensation | settingsRestore.ts / coordinator | NO | Critical |
| file delivery | platform/fileExport.ts | NO | High |

## 6. Boundary Review

起点父层清单：
A data/backup JSX YES；B preview 内容 YES；C confirm dialog YES；D fileRef/input YES；E JSON parse YES；F validator调用 YES；G preview state 接线 YES；H confirmRestore YES；I export delivery callback YES；J import/restore UI orchestration YES；K coordinator/pause-drain implementation NO；L compensation implementation NO；M UI success/failure toast timing YES。
只迁 A/B 的纯展示；C–J/M 都有合理 UI orchestration ownership，默认原位保留。K/L 已在 canonical business/persistence owner。
新文件不 import 父文件，不调用 useElectroLab / localStorage / Dexie / validator / coordinator，不注册 overlay，不新增 state。
对比 git HEAD 的 normalized source slice：importJson/exportJson/restoreBackup 三回调完整连续块一致；hidden input 行一致；confirmRestore ConfirmSheet 行一致。

## 7. Decision: No-op or Minimal Extraction

**DECISION B / MINIMAL UI EXTRACTION JUSTIFIED**。
原数据管理 rows/counts 与 preview body 是可机械移动、可独立理解的展示职责；一个文件两个纯组件足够。没有把 callback/state/overlay owner 搬到子组件，没有为行数制造 service 或 forwarding shell。
保留既有 classes、文案、图标、结构顺序、按钮行为与所有状态切换时机。

## 8. Export Semantics

deliverBackup 依次 await read → serialize → await deliver；只有成功返回才 summarize/toast。
phase7cPersistence 的 read/serialize/delivery 三故障参数化测试和 BigInt 序列化故障覆盖不假成功；"successful backup export reports success only after delivery resolves" 覆盖 awaited delivery。
本轮新增真实页面故障注入：URL.createObjectURL 抛错，让原 Web delivery 失败；只显示失败，不出现成功 toast，完整 DB/settings 不变。仅注入平台末端故障，不 mock restore 核心。
Web 成功定义仍为 browser download API 完成调度，不宣称用户已保存到永久介质；Android share 成功与缓存 cleanup 原位不变。

## 9. Import / Validation / Preview

file input 仍在父层原位置，onChange 原样调用 importJson；读取/parse/validateBackup 未复制。
validator 持续负责 schema、合法历史格式、引用、唯一性/current constraints。父层只协调错误/警告与 preview。第二次 DB replacement 仍再次验证。
原 warning 与 preview 同时存在时的 overlay 顺序不变；此轮测试使用无警告的真实导出备份。
BackupPreviewContent 只读取已校验 payload 的 metadata/counts，不构造 payload、不 normalize、不决定是否恢复。
backup suite 的 legacy/early-marker compatibility、roundtrip 与 indexeddb-revisions 的合法 dataVersion 4 restore 均保留。

## 10. RestoreCoordinator / Autosave Boundary

原 application-local lock 不代表 multi-tab/crash 原子性。
pause 在 destructive replacement 之前 await 队列：丢弃尚未启动的 stale pending 值，drain 已开始 write；latest-pending-wins 逻辑不变。
真实故障回归保留：
- "rapid writes serialize an in-flight A before latest C, dropping queued B"
- "restore waits for old in-flight autosave and rejects writes and duplicate restore during pause"
- "started old autosave finishes BEFORE replacement, never after restored B"
- "restored active B synchronizes UI and DB, immediate editing saves B-derived state"
同步成功需 await inputCommitRef 的 React commit；finish 通过 restoreEpoch 与 guarded effect 恢复 autosave，不使用旧 closure。

## 11. Compensation / Failure Semantics

replaceDatabaseFromBackup 的 five-table rw 事务中途错误回滚；coordinator 的 replaced=false 路径不会执行 post-replacement compensation。
settings 后续失败/同步失败则尝试 DB/settings/UI 三种补偿；任一补偿失败给出明确错误，safe=false，自动保存保持暂停。不是跨 IndexedDB/localStorage/React 的真正原子事务。
原 failure-injection assertions 未删改，包括：
- indexeddb-revisions: "rolls back all five database tables when backup replacement fails mid-transaction"
- phase7cPersistence: "real database transaction failure leaves all five tables and UI unchanged; settings never written"
- "DB success and partial settings write failure compensate both stores and UI"
- "post-restore repository/logic failure compensates before reporting failure"
- rollbackDatabase/rollbackSettings/rollbackUi 三失败分支
- auditRemediationPhase1Browser: A07 real coordinator invalid-current rejection
没有将真实 Coordinator、replacement、settings compensation 整链 mock。

## 12. Back / Dialog / File Input Lifecycle

parent 原 BottomSheet/ConfirmSheet 不迁移，register/back priority 不变。shared ConfirmSheet busy 时禁用按钮与关闭；父层 restoreBackup 也检查 isRestoreInProgress，coordinator 同步 busy 继续拒绝并发。
第二项新增浏览器测试使用实际导出的 JSON、真实页面与真实恢复：
preview Escape 只关闭 overlay，仍在数据管理；confirm Cancel 回到 preview；两者 DB/settings 全量相等。
随后确认恢复成功，原 hidden input value 变为空；同一文件再次选择能重新进入 preview。
既有取消/失败不清空 file input 的语义保持：测试明确断言取消后仍含文件名，再次取消路径中先人工清空选择后重选。没有把 Playwright setInputFiles 自动重触发误称为“失败后原生可直接重选同一文件”。失败/取消原生同文件 onchange 限制属于既有行为，本轮未授权修改。
未模拟 Android 真机验收；androidBack 与真实 Escape/browser evidence 仅覆盖其各自层级。

## 13. A09 Test Maintenance

新增2项真实浏览器测试，复用 auditRemediationPhase1Browser / product fixture；无新夹具/恢复状态机。
settingsPageState 原边界测试增强：子组件无 storage/Coordinator/validator/state/overlay；父层 fileRef/confirm/callback owner 仍存在。
原 source guards、failure injection/rollback assertions 保留，未 skip/only/扩大 timeout/删除失败分支。无因迁移失效的 source-location assertions 被弱化。
首次新增测试出现2个“取消”目标（scrim + button）的 strict locator error；仅限制到 confirm-actions 中的按钮后原断言通过，未改 production 解决测试问题。

## 14. Tests / Gates

- 生产修改前 baseline：10 files / 216 tests PASS（真实存在的核心指定 suites；平台入口 suite 实际名 runtime）。
- 扩展最终 targeted：13 files / 242 tests PASS；包含 indexeddb-revisions、settingsInformationUi、runtime、reactionElectrolyteTemplates。
- npm test -- --maxWorkers=2：72 files / 911 tests PASS。
- npm run typecheck：初次与修改最终测试后两次均 PASS。
- npm run lint：PASS，0 warnings；full 完成后复查。
- git diff --check：PASS；精确 stage 后再跑 cached --check。

严格仅迁纯 JSX/body，file input/confirm/preview state/shared hook/Back registration/LabApi callback owners 都没动。按文档 gate 不强制 build/mobile/Android Debug，本轮不执行。禁止 Release build/signing。

## 15. Stable Artifact Boundary

重新递归枚举 outputs/releases、outputs/apk，另枚举 canonical authority、package/root+tooling locks、appMeta、signing/security policy：
实际126 files；比较前后 path set 与逐文件 SHA256，0 unexpected path/hash change。
canonical docs/LOCAL_STABLE_AUTHORITY.json 与 outputs/apk/LATEST_STABLE.json 字节相等。
实际 APK/manifest 重新读取 hash：
- Local Stable 1.0.61 / vc62
- APK: `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`
- manifest: `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`
- frozen executable: `5b26010ceef4f13f4dc0297c3230c26a59533d3d`
- frozen source: `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`
- archive: outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/

没有新 APK，security exception 未改/未重新认证；offline recovery 仍 DEFERRED / PENDING / NOT VERIFIED，不宣称 public/immutable distribution readiness。

## 16. Final Git / Source Identity

END_SOURCE_DIGEST（electrocatalysis-source-v2-lf）:
`cee026d2dab57077c4badb7cd2a086cf92211b63ad27ab005176bbd1bcfea496`。
开发 identity 仅因2生产文件+2测试文件合法变化，所有 canonical business/persistence files 未改；不覆盖冻结 Stable provenance。
包含报告自身的最终 commit SHA 不写入自身；实际 END_HEAD 与 clean Git 状态、提交后 source/protected 比较在最终 handoff 给出。

## 17. Commit / Stopping Point

精确 stage 上述4代码/测试文件、本报告、CURRENT_DOCUMENTATION_INDEX、POST_1_0_61_ARCHITECTURE_PLAN。cached name-status / --check 通过后提交：
`refactor: isolate backup restore settings ui`。
不 git add . / add -A。
A10-1～A10-5 各阶段已执行；**A10 COMPLETE / READY FOR CLOSEOUT REVIEW** 不等于整体架构债务已 RESOLVED。停止在 A10-5，下一步仅为另行授权的 A10 Architecture Refactor Closeout Review；未执行 A11/A08/新功能/Release Preparation。

## 18. Final Verdict

**A10-5 BACKUP / RESTORE UI EXTRACTION PASS**。最终 full 门已通过。
PURE UI: EXTRACTED / VERIFIED。
RESTORE COORDINATOR / AUTOSAVE PAUSE-DRAIN / DB REPLACEMENT / SETTINGS COMPENSATION: UNCHANGED。
FILE INPUT / CONFIRM / BACK / EXPORT SUCCESS-FAILURE: VERIFIED within the test scope described above。
STABLE: UNCHANGED。
A10: COMPLETE / READY FOR CLOSEOUT REVIEW。
