# Post-Remediation Full Audit — 2026-10-09

## 1. Executive Summary

审计对象：Phase 1 + Phase 2 整改后的当前真实仓库。AUDIT ONLY；历史报告仅作对照，下面的执行结果来自本轮重新运行，不继承旧 PASS。

```text
POST-REMEDIATION FULL AUDIT PASS
NO P0/P1 BLOCKERS
READY FOR RELEASE PREPARATION
CURRENT SOURCE STABLE-READY? NO — RELEASE ARTIFACT / DEVICE ACCEPTANCE STILL REQUIRED
```

结论范围：A01、A03–A07 修复重新验证通过；A02 安全整改重新验证通过。未发现新的 P0/P1/P2 运行阻断。A08–A11 仍为 P3 债务，其中当前文档入口未同步整改结果，测试负例覆盖明显改善，架构与性能维护债务仍在。本轮 70 文件/861 测试、24 文件/440 专项回归及全部要求的工程门通过。root full 的真实 npm audit 仍 exit 1、8 High 受影响包条目，但只有一个既有 braces advisory，且新鲜 backport validator 为 CONDITIONAL PASS；不是“原始 audit 零漏洞”。

没有修改业务源码、UI、科学公式、schema、依赖、版本、签名或安全政策；没有 Release 构建、Release manifest、Stable promotion、tag、push、公开分发或 Git commit。只新增本报告及 ignored 审计证据。既有 Stable authority 与 offline recovery 状态保持不变。

## 2. Current Git / Version / Schema Identity

审计开始及工程门结束时 Git working tree/index 均干净。报告生成后只允许本报告为 untracked；未精确暂存或提交。

| 身份 | 本轮实际值 |
| --- | --- |
| HEAD | `bfaad7b5ce1411dcfa9ac7fe061d7f64c2554cac` |
| Phase 1 | `b6c6dca` scientific/data-integrity 修复 |
| Phase 2 | `816cba0` Capacitor；`50b6d91` Next；`85acef6` scoped Sharp；`44216d0` source-map-js |
| Phase 2 docs closeout | `bfaad7b`，报告存在且已提交 |
| App / Android | 1.0.61 / vc62；`cn.minc.electrocatalysislab` |
| npm package | private `electrocatalysis-lab-pwa@0.1.0`，不是 Android 展示版本 |
| Node / npm | v24.18.0 / 11.16.0 |
| Dexie runtime / DB version | 4.4.4 / 6 |
| backup schema / backupVersion / record schema | 1 / 1 / 1 |
| Formula | `electrocatalysis-core-v1` |
| Calculation | `ammonia-v1` / `oxime-v1`；NO₂⁻ 副产物 `nitrite-byproduct-v1` |
| source SHA256 | `b22baa033799115d824925235a7fdcee5b229c335091a66505f5530068e3b5e1` |
| root package-lock SHA256 | `5c0615c882552e8e3f21821a3437894a2629751ee474bc2e48605631811a3d29` |
| tools/drizzle lock SHA256 | `d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c` |
| Android tooling | Java 21 / AGP 8.13.0 / Gradle 8.14.3 |

已重新读取 HEAD、15 条 log、status、unstaged/staged name-status、diff check；没有沿用历史 HEAD。当前 source SHA 与 Phase 2 已验证 source 相同，docs closeout 改变 HEAD 不等于改变 executable source。新 security fresh checkout 同样解析为本轮 HEAD/source。

## 3. Change Surface Map

| Area | Current implementation | Recent remediation | Regression risk | Verification |
| --- | --- | --- | --- | --- |
| 科学输入 | calibrationUnits / 三计算入口 / 编辑器 | 单位白名单，非法单位拒绝 | 误解释单位 | 正式负例 + 独立生产模块探针 |
| Records derivation | records / useElectroLab | 保存时模板、曲线 ID 与峰位 | 偷用当前默认值 | production hook 浏览器六种源数据 |
| Calibration lifecycle | application commands → repository → Dexie | 保留 optional range、显式 ID/峰位一致性 | 覆盖旧曲线、双 current | versioning / commands / Phase 1 |
| Backup/restore | validator / transaction / coordinator | 同组多 current 预先拒绝 | 部分恢复、误杀合法旧数据 | 五表故障注入、兼容 round-trip |
| Insights | complete-condition grouping / statistics | 无本轮统计算法改动 | 单条极值替代组均值 | bestCondition / statistics / comparison |
| Settings | 共用管理路径、editor session | 单位、范围、date-only 边界 | 编辑/返回/保存回归 | real-browser editor + management workflow |
| Dependencies | root lock + scoped override / tools lock | Capacitor、Next、Sharp、source-map-js 定向补丁 | 原生/Worker 兼容 | 新四 audit / 两构建 / Worker / images |
| Android | BridgeActivity / IME provider / plugins | Capacitor 8.4.3 | bridge、键盘、权限 | Debug + host/native 自动化 + APK 检查 |
| Security governance | policy v2 standing identity | 重新匹配当前 graph | 旧 receipt 假绿 | 新 live advisory、fresh npm ci、32 安全测试 |
| Signing | approved legacy continuity | 无变更 | 证书不连续 | 只读 readiness PASS |
| Release preflight | structural guard + 独立 security gate | 无变更 | 工程 PASS 冒充 Stable | 只读 structural preflight + governance tests |

## 4. Phase 1 Regression Re-Audit

### A01 — 单位契约：FIX REVALIDATED

`src/calculations/calibrationUnits.ts` 定义 NH₃ 仅 `mg-N/L`、Oxime 仅 `mmol/L`；NO₂⁻ 仅 `mg-N/L`、`mg-NO2/L`、`mg-NO₂⁻/L`、`mmol/L`。Settings 的 CalibrationUnitRow 限制输入，save/set-current command 验证单位，计算入口再次拒绝非法数据。既有非法导入曲线不会被静默按 canonical 单位解释；保留数据与拒绝计算是不同动作。

重新运行 `auditRemediationPhase1.test.tsx`：`A01 command rejects unsupported NH3 units without writing or demoting current`、`A01 calculation rejects imported unsupported NH3 and Oxime units rather than converting silently`、支持单位参数化测试。真实浏览器验证 NH₃ 单位只读，直接 command 注入 mmol/L 拒绝且集合不变。额外独立生产模块探针验证各单位、非法计算及 DB 无写入；结果见 PROBES.json。

### A03 — Legacy derivation：FIX REVALIDATED

`features/experiments/records.ts` 与 `hooks/useElectroLab.ts:300` 以 source record 的 parameterSnapshot/template、保存 curve ID/峰位恢复派生上下文；源缺失、ID 不可用、类型或峰位不符时停止结果/保存，要求重新选择，不回退当前曲线。

浏览器用真实 production hook 重新构造 `normal / missing / invalid / type / peak / oxime195` 六类旧 inputSnapshot 无 curveId/overrides、当前 v3 已改变的情况。保存时 dilution=37、volume=17、area=2、reference、阈值被保留；合法路径结果等于原 resultSnapshot，保存为第二条新记录；非法路径无结果且拒绝保存，主动重选后恢复。原 record 全对象不变；版本化及 revision 回归另验证旧快照/修订不被回写。没有把仅测试使用的 buildUpdatedRecord 当作真实线上派生证据。

### A04 — Fitted range：FIX REVALIDATED

拟合编辑器暴露 compact optional bounds。浏览器实际缩小最大点 2→1.5，旧上限 2 被明确拒绝，可修改为 1.5 后保存；扩点到 3 不擅自扩大有意设置的 1.5；删除边界点后需把上限修正到 1。新版本及源点分别验证，旧版本只 demote current。缺省上下限载入、规范化及保存仍缺省，不从 fit 或 builtin 伪造。参数化测试包括更窄范围、反向范围、越界上下限和缺省。

### A05 — Date-only：FIX REVALIDATED

实际 Chromium contexts：Asia/Shanghai、Asia/Tokyo、America/Bogota。分别保存/重开 2026-10-09、2026-01-31、2026-12-31、2028-02-29；input date == reopened date。既有 ISO 存储编码 `dateT00:00:00.000Z` 由 dateOnly codec 处理，不通过当地时区偏移建立日期。非法日历日期被拒绝。createdAt/updatedAt 仍使用 new Date().toISOString() 时间戳，不变为 date-only；旧源时间戳由版本化测试保持。

### A06 — Explicit ID + peak：FIX REVALIDATED

正式参数化回归覆盖 1.35ID+1.35、1.95ID+1.95、1.95ID+omitted 均成功；1.95ID+explicit1.35、1.35ID+explicit1.95 返回 null；no ID+1.95 选择该峰 current。非 Oxime 正常 ID 解析仍通过既有回归。独立探针额外复核 explicit mismatch 与 omitted 区别。

### A07 — Duplicate-current restore：FIX REVALIDATED

正式参数化与独立 DB 探针分别注入双 NH₃ current、双 NO₂⁻ current、双 Oxime1.35 current，validate 与 replace 均在 validation 阶段拒绝，原 DB 不变。1.35/1.95 各一 current、parentless historical legacy 仍接受。真实浏览器 `A07 real restore coordinator rejects duplicate-current before changing database, settings or input` 再验证整个恢复入口的 DB/settings/input/localStorage 均未部分应用。浏览器重复组 fixture 为 NH₃，其余分析物通过共用 validator 的实际数据库负例覆盖，不冒称三个组各有独立 UI 场景。

## 5. Calibration Lifecycle

本轮单独重跑 `curveVersionedEditing.test.ts` 与 `standardCurveCommands.test.ts`，覆盖：

- current v2→新 ID v3；historical→新版本，parentCurveId 正确；旧 k/b/点/日期/时间戳保持，仅旧 current marker 按事务改变。
- insert-only 拒绝覆盖和重复提交；同 tick/并发保存唯一版本；current selection、activate/deactivate/delete race 不复活旧对象。
- `rolls back demotion when insertion fails midway through the real Dexie transaction`：在真实 fake-indexeddb/Dexie 写入中途抛错后，demotion 与插入一起回滚。
- `rolls back a current-curve change when a mid-transaction write fails`：原 current 完整保持。
- A→v1、B→v2 后创建 v3，A/B 引用、参数/结果快照及 points 不变，并经 backup/restore round-trip 保留。

新 ID、版本分配在 repository transaction 内；UI busy ref / dirty confirmation 与生产管理路径回归通过。fake-indexeddb 事务证据不是物理设备断电恢复证明。

## 6. Scientific / Insights Audit

完整 calculations、golden、replicates、nitriteByproduct、additionalAnalytes、statistics 回归通过。额外探针加载当前生产模块，独立以 nF 与 canonical 量推算 FE：

| Template | n | 生产 FE / 独立期望 FE（%） |
| --- | --- | --- |
| NO₃⁻→NH₃ | 8 | 5.513428571428571 / 5.513428571428572 |
| NO₂⁻→NH₃ | 6 | 4.135071428571428 / 4.135071428571429 |
| NO₃⁻→Oxime | 6 | 57.89099999999999 / 57.891000000000005 |
| NO₂⁻→Oxime | 4 | 38.594 / 38.594 |

NH₃ 探针为 1 mg-N/L、1L、dilution1、Q1000C；Oxime 为 1 mmol/L、1L、Q1000C。容差 1e-9。NO₂⁻ 单位换算分别用 N=14、NO₂=46.0055、mmol→mol 验证；NO₃⁻→NO₂⁻副产物电子数2、单样/平行汇总与产率由正式回归覆盖。没有修改公式或用探针结果写入用户数据。

Insights 正式测试 `A2: averages the parallel condition before comparison, retaining sample SD and source records`、`A3: chooses the highest condition mean, not the highest individual measurement`、`A4: respects the explicit electrolyte/concentration and date filters before choosing a condition` 通过。完整条件包含反应/材料/电位及参比/模式与控制设定/电解液与反应物/体积/面积等；同组 Mean、sample SD、n、recordIds 来自相同记录集合。n=1→sd=null；最佳与全材料排名使用最高组 Mean FE，不退化为最高单条 FE；电解液过滤先于分组。comparison 继续使用同电位组均值/样本 SD，等价电解液文字去重未回归。

## 7. Records / Templates Audit

`src/viewmodels/recordDetailViewModel.ts` 仅由保存的 record/parameterSnapshot/calculationSnapshot 建立详情：curve k/b、template、electrolyte、potential、charge、duration、积分区域与计算来源。没有以 current defaults 反向补齐历史计算来源；缺完整 snapshot 的 legacy 显式注明。可靠性“当前规则复核”不等于改写历史科学结果。

四模板逐一 canonical 验证电子数6/8/4/6；template editor 的电子数只读、future-default semantics 与历史快照不变由 UI/commands 回归及源码复核确认。Settings 与 Calculate 的 curve manager、reaction templates、electrolyte templates 共用 LabApi 数据源/管理路径；`calculateManagementWorkflow.test.ts` 验证四模板与两个入口的 context、草稿及返回行为，无本轮 stale-cache 回归。Record/source/revision、续做/派生测试一并通过。

## 8. Backup / Restore Audit

本轮重新跑 backup、phase7aHardening、phase7cPersistence、curveVersionedEditing。正常 envelope 与 dataVersion4 历史备份、early missing app markers、旧 revision 可选字段缺省、pre-snapshot fields、single signal/缺 curve metadata/peak 均 restore→export→validate 成功。缺省 provenance 不伪造，结果/草稿保留；lineage、current/history、points/ranges、records/snapshots/templates/revisions 正常 round-trip。A07 未误杀独立峰 current 或无 parent 的合法历史。

`replaceDatabaseFromBackup` 在 clear 前校验；五表 clear/bulkPut/count 位于同一 Dexie rw transaction。真实五表中途注入测试名称：`real database transaction failure leaves all five tables and UI unchanged; settings never written`，本轮 PASS。

coordinator 顺序仍 pause/drain writes→snapshot→DB restore→settings restore→UI commit→resume。另重新通过 snapshot 读取失败、DB 成功后 partial settings failure 补偿、post-restore logic failure 补偿、旧 autosave 必须先完成、重复 restore/paused writes 拒绝、preferences quota/security/remove 失败处理。补偿失败维持 autosave 暂停并报告，不假称成功。

边界：DB + localStorage/UI 是受控恢复与补偿，不是跨存储/多 tab/进程崩溃的原子事务；本轮未验证断电或多设备恢复。现有机制与这些限制未被整改旁路，不新增未证实的阻断 finding。

## 9. Android / Navigation Audit

新 build:mobile 与 android:debug 通过。读取新 Debug APK 的 aapt badging/permissions，使用已安装的35.0.0只读检查工具；不因此改变 compile SDK36。

| 属性 | 新 Debug 实际检查 |
| --- | --- |
| Package/version | cn.minc.electrocatalysislab / 1.0.61 / 62 |
| min/target/compile | 24 / 36 / 36 |
| Plugins | App、Filesystem、Share 注册类正常 |
| Permissions | INTERNET + application-specific DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION；未新增危险权限 |
| FileProvider | `${applicationId}.fileprovider`、exported=false、grantUriPermissions=true |
| Bridge/IME | MainActivity extends BridgeActivity；既有 AndroidImeViewport；adjustNothing |

当前依赖与原生配置未发现新增 tracking/analytics SDK 或异常网络 SDK；本结论基于清单/注册/依赖变更范围，不是全量网络流量认证。Back priority、dirty editor、modal/back-layer、IME reveal、安全区/底部导航的 host/browser/Java 回归通过。**没有本轮 Android16 真机或 exact Release APK 覆盖验收**，不能继承旧包验收。

实际构建 Worker 重新启动，SSR `/`200 HTML、RSC `/.rsc`200 component stream、icon及manifest200、hydration 后 Calculate/Records/Insights/Settings 导航无 pageerror。`check-local-images.mjs` 重新通过 PNG/JPEG/WebP/AVIF IMAGES 转换及实际 `/_vinext/image` handler；非法 width400、无效图片非可解码结果的边界保持。

## 10. Security / Dependency Audit

新证据目录 `.release-work/security-exception-OMlNNO/`。四组 audit 联网重新执行，未复用 Phase 2 receipt。

| Audit | Actual exit | Distinct advisories | Affected entries | Severity |
| --- | --- | --- | --- | --- |
| root full | 1 | 1 | 8 | High8；其他0 |
| root omit-dev | 0 | 0 | 0 | 全0 |
| tooling full | 0 | 0 | 0 | 全0 |
| tooling omit-dev | 0 | 0 | 0 | 全0 |

唯一 advisory：GHSA-vfj7-8cjw-p6xm（braces）。8个传递受影响条目为 @next/eslint-plugin-next、braces、eslint-config-next、fast-glob、micromatch、vinext、vite-plugin-commonjs、vite-plugin-dynamic-import；不是8个独立漏洞。没有本轮新增 Low/Moderate/High/Critical advisory。npm原始结果仍 exit1；治理只对该 exact advisory/身份接受现有验证 backport，不掩盖原始 audit。

实际版本：@capacitor/android/core/cli8.4.3；next16.3.8；scoped Miniflare sharp0.35.5（Next安全0.35.5副本正常去重）；source-map-js1.2.2；braces3.0.3+既有backport。Vinext0.0.50、Cloudflare Vite1.48.0、Wrangler4.115.0和eslint-config-next16.3.6保持既有兼容图。未发现 Phase 2 后版本漂移或新增不兼容 override；Drizzle工具链检查 PASS。

`node scripts/check-security-exceptions.mjs` 新运行 exit0 / `ok:true / governanceResult:CONDITIONAL PASS`。policyVersion2、standing-security-identity、security-identity-only、project/package/applicationId/major1范围不变。live-advisory、registry-latest、patch/spec/script/postimage/security-suite hash、graph及audit mapping均重新验证，errors=[]。

| 新鲜 identity | 值 |
| --- | --- |
| Fresh checkout HEAD | bfaad7b5ce1411dcfa9ac7fe061d7f64c2554cac |
| Fresh source | b22baa033799115d824925235a7fdcee5b229c335091a66505f5530068e3b5e1 |
| Fresh npm ci | exit0 |
| Fresh security suite | 32/32 PASS；2026-10-09T03:07:30.591Z receipt |
| Installed postimage set SHA | 979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8 |
| Policy SHA | 8d76e711336bf21ac50cb215badca5238ccb28c22068320a5fe9432faadc72d9 |
| Validator verifiedAt | 2026-10-09T03:07:51.351Z |

Fresh 是本轮独立安装/补丁/安全 suite，不是当前新源码的 fresh 全工程/Release验收。安全单元测试的模拟分支不能代替上面的真实 audit；两者本轮均已执行。现有例外是临时、可失效、需每次发布复核的例外，不是整个项目永久无漏洞认证。

## 11. Signing / Release Governance

只读 signing readiness exit0：`LEGACY SIGNING CONTINUITY VERIFIED`。Release→approved legacy signingConfig、debuggable=false；批准指纹 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`。新 RSA key inactive、rotation deferred；未读出/输出密码、启用新key或重新签名。

当前448 tracked路径内无 jks/keystore/p12/pfx/dpapi/signing.properties；已存在的 legacy keystore、两份 DPAPI、android/local.properties 均 git check-ignore 命中。选定源码/配置类型的 private-key/token pattern 扫描无命中，仅输出文件名集合不输出内容。不能据此认证全部Git历史/外部磁盘/所有秘密模式绝无泄露。

只读 `release-preflight.mjs` exit0、mode=debug-governance、manifest not supplied、gates=[]，只表明 structural checks 通过，不是 Stable/artifact certification。本轮工程门与实时 security validator 另行实际运行并在第13节列明；未把 structural preflight 空 gates 当成全门通过。

原 Stable APK重新hash保持：

```text
outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/ElectrocatalysisLab-1.0.59-vc60-release.apk
SHA256 18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc
RELEASE_MANIFEST.json SHA256 4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0
```

没有覆盖/移动/改写旧 Stable。当前1.0.61 Debug不是Release，更不是Stable；现有其他候选或旧真机结果不替代本source的新exact artifact验收。engineering ready=YES；security ready=CONDITIONAL PASS；signing prerequisite=YES；new Release/artifact/device acceptance=NOT EXECUTED；offline recovery=PENDING / NOT VERIFIED。

## 12. A08–A11 Reassessment

| ID | 本轮判断 | 变化 |
| --- | --- | --- |
| A08 | 仍存在，当前入口漂移扩大 | 旧UI覆盖段仍互斥；index/checklist顶部仍宣称整改前12fa723/816测试/security blocked，未反映Phase1/2完成 |
| A09 | 明显减轻，仍存在 | 新增45正式测试含真实production-hook及日期/范围/恢复负例；exact text/DOM/源码regex、等待预算和外部浏览器runtime依赖仍在 |
| A10 | 仍存在 | SettingsPageContent1186物理行，多流程state/render/model职责；旧helper/test-only路径仍在 |
| A11 | 仍存在，本轮未见显著恶化 | 大chunk、Gradle/Vinext告警和全曲线规范化成本未收口；不是已测出的性能SLO失败 |

本轮新bundle与Phase2对比：

| Item | Phase2 bytes | 本轮 bytes | 本轮 gzip bytes |
| --- | --- | --- | --- |
| Web app chunk | 851290 | 851290 | 242908 |
| Framework | 189805 | 189805 | 59034 |
| Total client JS（含sw，11文件） | 1141712 | 1141712 | 各文件见SUMMARY.json |
| Mobile main | 1055450 | 1055450 | 306899 |
| Debug APK | 5012078 | 5012079 | 不适用 |

source相同但HEAD/生成provenance不同，gzip/hash微差与APK+1 byte不代表计算变化；没有明显包体恶化。大于500kB、Vinext route classification unknown、Gradle9不兼容/flatDir告警仍真实存在，未调整阈值或擅自升级工具链。

## 13. Full Gate Results

执行日期2026-10-09（本地约11:06–11:15）；逐命令原始日志与exit见 `.release-work/post-remediation-full-audit-20261009/`。计数口径交叉，专项440不能加到全量861当总测试数。

| Command / Check | Actual result |
| --- | --- |
| npm run test -- --maxWorkers=2 | exit0；70文件/861 PASS；73.97s |
| npm run lint | exit0 |
| npm run typecheck | exit0 |
| npm run build | exit0 |
| npm run build:mobile | exit0 |
| npm run android:debug | exit0；assembleDebug successful |
| git diff --check | exit0 |
| npm ls --depth=0 | exit0 |
| node scripts/check-local-images.mjs | exit0；actual worker/image binding |
| 独立24文件专项 Vitest | exit0；440 PASS；51.43s |
| security validator | exit0；CONDITIONAL PASS；fresh32/32 |
| signing readiness（with-release-signing wrapper） | exit0 |
| structural release-preflight（无full/stable/manifest） | exit0；不认证artifact |
| check-drizzle-toolchain | exit0 |
| 构建Worker SSR/RSC/assets/hydration/nav | exit0 |
| 新生产模块独立科学/DB负例探针 | exit0；PROBES.ok=true |
| 当前测试skip扫描 | .skip/.only/.todo/skipIf/runIf均无命中 |

专项实际包含 Phase1 pure/browser、versionedEditing、standardCurveCommands、records、applicationCommands、backup、phase7aHardening、phase7cPersistence、bestCondition、statistics、electrolyteComparison、traceability、calculateManagementWorkflow、Android Back/IME/SafeArea、phase7d interaction/native、securityExceptions、bracesSecurityPatch、releaseGovernance/signing、sourceIdentityReproducibility。

Vitest include正常，无通过排除关键suite制造假绿；maxWorkers2限制并发不跳过测试。审计辅助collect首轮误写tools目录为tooling而ENOENT，仅修正ignored脚本路径后重新执行成功，未调整产品或门禁。缺省fixture/新模块检查不触及用户浏览器DB。

Evidence index：`gates-receipts.json`、`targeted-receipts.json`、`security-receipts.json`、各command.log、`SUMMARY.json`、`PROBES.json`、`worker-smoke.log`、`apk-badging.log`、`apk-permissions.log`、`preflight.log`、`drizzle.log`；完整安全raw及fresh receipt另在 `.release-work/security-exception-OMlNNO/`。ignored evidence不是已提交永久归档，报告保留关键身份/结果供复核。

## 14. Findings by P0/P1/P2/P3

P0=0；P1=0；P2=0；P3=4（延续A08–A11）。这是本轮范围内未发现阻断，不是宣称穷尽所有输入/设备/历史。原A01/A02/A03–A07状态为修复经重新验证，不修改旧审计结论或旧FAIL。

### A08 — P3 / Documentation drift

- Evidence：`docs/DESIGN.md:9–37`、`docs/ui/SETTINGS_PAGE_SPEC.md:17–55`、`docs/ui/GLOBAL_UI_SPEC.md:11`；`CURRENT_DOCUMENTATION_INDEX.md`及`STABLE_PREPARATION_CHECKLIST.md:5`顶部；当前源码与本报告gates。
- Trigger：按CURRENT/FROZEN规范或当前索引规划下一次改动/发布。
- Actual：页尾注明与“规则最后折叠”、四类型与旧三类、范围入口修复与旧“删除范围”互斥；当前索引/清单仍陈述12fa723、816测试、14High+1Critical/production2High及需另授权整改，已落后于当前完成的Phase1/2。
- Expected：当前契约和当前状态单一明确；旧状态明确历史并保持原报告SHA/PASS/FAIL。
- Impact：容易依旧规范回退UI或误判仍被旧安全问题阻断；实际validator仍fail-closed，不构成新运行/发布绕过。
- Confidence：High。
- Recommendation：未来经授权更新当前入口、合并有效规范并链接历史；不追改旧报告。本轮只报告，未同步修改index/checklist。

### A09 — P3 / Test coverage and fragility debt

- Evidence：新增 `auditRemediationPhase1*.test.*`；`uiContracts.test.ts`源码读取断言、`phase7dNative.test.ts`源码regex、`phase7eWorkflow.test.ts`和browser editor的exact-text/DOM selectors与时间预算。
- Trigger：语义不变的组件重构、运行环境更换或主机变慢。
- Actual：关键科学负例已成为正式回归，旧A09核心缺口明显缩小；部分测试仍绑定实现细节、文本及外部Codex Playwright来源，环境缺失会失败而非skip。
- Expected：稳定可观察行为断言、可重现浏览器依赖；保留事务和科学负例，不靠扩大timeout掩盖失败。
- Impact：维护成本及误报风险；本轮未观察到测试失败/跳过，不声称已有持续flaky故障。
- Confidence：High（实现依赖）；Medium（未来波动影响）。
- Recommendation：未来定向替换脆弱等待/断言并明确CI runtime安装契约，继续保留真实production-hook/DB覆盖。

### A10 — P3 / Architecture and stale-code maintenance

- Evidence：`src/ui/settings/SettingsPageContent.tsx`1186物理行，manager/editor/template/backup多流程；`features/experiments/records.ts:268`及`features/standardCurves/lifecycle.ts:122/130/143`调用清单。
- Trigger：继续调整编辑器、模板及恢复管理。
- Actual：Settings同时拥有导航、状态、校验、模型拼装、图表与backup UI；buildUpdatedRecord、splitCurvesByStatus、buildManualStandardCurve只有测试调用，summarizeCurveTypes只有定义。
- Expected：UI/application/repository边界继续明确，真实生产路径与测试路径一致。
- Impact：文件耦合与两套构造路径误用风险；未发现当前生产事务被旁路，没有立即删除旧helper的充分依据。
- Confidence：High。
- Recommendation：另行规划小步提取与调用者评估，保留真实路径测试；本轮不重构/删除。

### A11 — P3 / Performance and build maintenance

- Evidence：本轮build/Android日志及SUMMARY；SettingsPageContent:333 `lab.curves.map(curveForDisplay).filter(...)`；`features/standardCurves/curves.ts`规范化带points时拟合。
- Trigger：历史曲线/标准点大量增长或工具链major升级。
- Actual：>500kB bundle warning、Gradle deprecation/flatDir及Vinext route unknown仍存在；列表render先规范化全部曲线后筛选，有重复拟合成本。当前包体无明显恶化。
- Expected：用真实大库基准确认热点，再实施缓存/延迟加载/列表优化与工具链计划。
- Impact：潜在大库延迟与未来构建维护风险；本轮没有新增性能SLO或真机耗时证明，不将风险写成已发生卡顿。
- Confidence：High（告警/代码），Medium（大库实际影响）。
- Recommendation：后续测量再优化，不提高warning threshold或直接升级Gradle9消警；本轮不改。

## 15. Continue-Development Verdict

**SAFE TO CONTINUE DEVELOPMENT**。Phase1科学/历史数据负例与Phase2跨端安全兼容复核通过，未发现P0/P1/P2阻断。继续开发时保留单位拒绝、保存时快照、事务/补偿和exact security identity门禁。A08–A11列为后续经授权的P3维护项，不借审计自动修复。

## 16. Release-Preparation Verdict

**READY FOR RELEASE PREPARATION**。No P0/P1 blockers；Phase1/2重新验证；production/tooling audit zero、root full仅exact approved braces；fresh validator CONDITIONAL PASS；全工程门、signing readiness、source identity coherent；工作区只新增本审计报告。

此结论允许owner决定进入下一阶段，不是本轮构建/签名授权。下一次Release须从届时精确源码/干净提交重新执行完整治理（含独立fresh全工程验证、实时安全校验、签名与artifact provenance），不得直接拿本报告给未来变化背书。

## 17. Stable-Readiness Verdict

**CURRENT SOURCE STABLE-READY? NO — RELEASE ARTIFACT / DEVICE ACCEPTANCE STILL REQUIRED**。

当前源码的新Release build、exact artifact验证、exact APK覆盖安装/数据保留人工验收尚未执行；offline recovery继续 **PENDING / NOT VERIFIED**，不能宣称public / immutable Stable distribution readiness。唯一沿用的旧Stable authority仍为 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，旧验收仅属于该exact hash。

本轮在审计报告后停止：不bump、不assembleRelease、不生成Release manifest、不真机验收、不Stable promotion、不tag/push。最终HEAD/source/locks保持第2节身份；暂存区空；仅本报告untracked，ignored审计日志不纳入Git提交。
