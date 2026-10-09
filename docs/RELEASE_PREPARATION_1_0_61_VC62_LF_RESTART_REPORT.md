# Release Preparation 1.0.61 / vc62 — LF restart — 2026-10-09

## 1. Executive Summary

```text
RELEASE PREPARATION 1.0.61 / vc62 PASS
FRESH SOURCE / ENGINEERING / SECURITY / SIGNING VERIFIED
RELEASE CANDIDATE BUILT AND FROZEN
ARTIFACT-AWARE PREFLIGHT PASS
READY FOR EXACT-APK DEVICE ACCEPTANCE
NOT STABLE — DEVICE ACCEPTANCE / STABLE PROMOTION NOT YET COMPLETE
```

本轮从新clean基线、独立fresh checkout重新执行，不复用此前阻断报告、安装或门禁PASS。最终exact RC SHA256为 `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf`。真机验收、offline recovery及Stable promotion仍未执行；旧Stable authority不变。

## 2. Starting Git State

开始时HEAD `37d6294`，仅上轮两个当前状态文档修改与一个阻断报告未提交，index为空。用户先授权仅规范化root lock CRLF→LF，再明确允许跳过无差异提交及精确提交这三份文档。cached diff check通过后提交：

```text
a666059970a362b12cd4e3482512a1c191dc5161
docs: record release preparation lock identity blocker
```

只stage CURRENT_DOCUMENTATION_INDEX、STABLE_PREPARATION_CHECKLIST、RELEASE_PREPARATION_1_0_61_VC62_REPORT；没有git add . / -A。提交后clean，后续工程、安全、构建及artifact验证一直保持该HEAD和clean Git。

## 3. Documentation Closeout / Authorized LF Normalization

此前docs-only提交 `e382ebf`（独立审计）与 `37d6294`（当前状态/有效UI契约入口）原样保留。本轮精确提交三份遗留文档，旧阻断报告与所有历史SHA/PASS/FAIL不改写；本报告独立记录重启成功。

唯一授权的工作区文件处理是root `package-lock.json`移除14793个CRLF中的CR。处理前raw SHA `5c0615c882552e8e3f21821a3437894a2629751ee474bc2e48605631811a3d29`；处理后raw SHA `1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab`。JSON逐项语义不变；处理后逐字节等于原HEAD已提交LF blob，所以Git没有文件diff，未伪造单文件或empty commit。用户已明确允许跳过该不存在的提交。

不改科学、UI、schema、依赖版本/解析、签名/security policy或App版本。A08只当前入口澄清，非全部关闭；A09–A11保持open。

## 4. Frozen Source Identity

| Identity | Actual frozen value |
| --- | --- |
| Release Preparation / build HEAD | a666059970a362b12cd4e3482512a1c191dc5161 |
| Last executable-source commit | 44216d0747413ffa721cff91c6fcff2caed6eb2e |
| Executable source SHA256 | b22baa033799115d824925235a7fdcee5b229c335091a66505f5530068e3b5e1 |
| Digest format | electrocatalysis-source-v2-lf（实际脚本读取） |
| Root lock raw SHA256 | 1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab |
| Tooling lock raw SHA256 | d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c |
| App / applicationId | 1.0.61 / vc62 / cn.minc.electrocatalysislab |
| Node / npm | v24.18.0 / 11.16.0 |
| DB / backup schema / backupVersion / record schema | 6 / 1 / 1 / 1 |
| Formula / calculation | electrocatalysis-core-v1 / ammonia-v1 / oxime-v1；NO₂⁻副产物nitrite-byproduct-v1 |

docs-only HEAD不同不等于executable source变更；LF处理亦不改变canonical source digest。

## 5. Fresh Checkout Identity

最终成功checkout：`D:/GPT/.rc61-hyywJh/checkout`，独立detached from a666059。新npm ci，无node_modules junction、旧patched依赖/旧build输出/APK/receipt复用。仅复制ignored SDK local.properties，按既有workflow创建ignored `.release-work`临时根。实际root/tooling lock raw SHA、source SHA、HEAD、schema/版本均与主工作区完全匹配。

fresh npm ci含正常postinstall，braces五postimages确定性patch真实执行；隔离tooling的script-disabled install沿用现有官方契约。所有receipt绑定当前HEAD/source。npm安装附带allow-scripts提示未通过改npm/依赖/授权脚本规避；实际构建与image worker检查最终通过。

### 保留的本地编排失败，不冒充产品PASS

- `.release-work/phase-release-prep-1.0.61-vc62-lf-restart-20261009/`：新fresh安装/身份PASS；861测试中851 PASS，10个security filesystem fixture因ignored `.release-work`根目录未初始化而ENOENT。未改测试；只补正ignored编排环境，按既有workflow初始化目录。
- `...lf-restart2-20261009/`：再建新checkout、重新npm ci、861 PASS；官方preflight尚未执行，ignored inline调用字符串转义错误产生SyntaxError。只修ignored编排字符串，不改官方脚本。
- `...lf-restart3-20261009/`：再建全新checkout、重新安装、全部完整门与专项及后续Release最终通过。以下PASS均取第三轮新运行；前两轮FAILURE/日志/checkout保留，不改写或替换为PASS。最早CRLF阻断报告也保留。

这两项是本地orchestration准备错误，不是产品源码修复。没有在fresh发现executable/source缺陷后静默改源码继续。

## 6. Fresh Engineering Gates

| Gate | Fresh actual result |
| --- | --- |
| 新npm ci / postinstall | exit0 |
| 显式npm run test -- --maxWorkers=2 | exit0；70文件/861 PASS；58.97s |
| 官方full preflight test | exit0；70文件/861 PASS；57.81s |
| lint / typecheck / build | 每项exit0 |
| build:mobile / android:debug | 每项exit0 |
| git diff --check | exit0 |
| npm ls --depth=0 | exit0 |
| check-local-images | exit0；PNG/JPEG/WebP/AVIF、actual Worker/Vinext IMAGES |
| 独立24文件专项 | exit0；440 PASS；42.56s |
| source/locks/Git after gates | 与冻结基线相同、clean |

专项包含Phase1 pure/browser、curveVersionedEditing/commands、production record derivation及application、backup/phase7a/7c、bestCondition/statistics/electrolyte/traceability、Calculate management、Android Back/IME/SafeArea/native/interaction、securityException/braces、releaseGovernance/signing、sourceIdentity。扫描skip/only/todo/skipIf/runIf无命中，未排除测试；官方preflight用原脚本，VITEST_MAX_WORKERS=2仅控制并发。重复运行的861与专项440有交叉，不相加冒充独立用例数。

## 7. Security Gate

fresh full、main pre-build、manifest generator、artifact-aware full都实际重新运行四组audit及standing validator；每次安全使用均产生新live metadata和独立security npm ci/32-test receipt，而非复制旧审计结果。

| Audit | Actual exit | Distinct advisories | Affected entries / severity |
| --- | --- | --- | --- |
| Root full | 1 | 1（GHSA-vfj7-8cjw-p6xm） | 8 High；其他0 |
| Root omit-dev | 0 | 0 | 全0 |
| Tooling full | 0 | 0 | 全0 |
| Tooling omit-dev | 0 | 0 | 全0 |

治理结果 `ok:true / CONDITIONAL PASS / exception.applied=true`，不是npm audit clean。唯一existing braces@3.0.3 verified-backport被精确匹配；无新advisory、无扩大例外。live advisory、registry latest、policy/spec/script/security-suite/postimages/graph/audit mapping与fresh installation重新核验，32/32 PASS；postimage set SHA `979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8`，policy SHA `8d76e711336bf21ac50cb215badca5238ccb28c22068320a5fe9432faadc72d9`。

新证据：fresh `security-exception-NrPJ1Y`（在fresh-evidence镜像）；main pre-build `security-exception-iIhg0l`；manifest `security-exception-A3phQg`；最终artifact full `security-exception-ZaxQQk`。最终verifiedAt `2026-10-09T03:55:08.065Z`；fresh security receipt `03:54:59.043Z`、当前HEAD/source、npm ci0、32测试。每组raw audit/exit均保留。

## 8. Signing Readiness

with-release-signing wrapper的新readiness与pre-build readiness均exit0 / LEGACY SIGNING CONTINUITY VERIFIED。release→signingConfigs.release，debuggable=false。实际APK verifier要求且确认只有一个批准signer，API36指纹：

`3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`

new RSA inactive、rotation deferred，未换key/重签旧包。当前tracked secret路径和常见private-key/token模式无命中，ignored配置不纳入提交，不输出secret内容；不认证全部Git历史或外部磁盘。

## 9. Release Build

所有fresh前置门通过后才调用现有workflow：main新android:sync/mobile provenance→新live security→新readiness→with-release-signing→Gradle assembleRelease。各exit0，assembleRelease成功26s；不是直接绕开治理手工调用裸Gradle。

main与fresh同一冻结HEAD/source/locks，Release embedded clean known identity匹配。Build ID：`1.0.61-vc62-a666059970a3-clean-b22baa033799115d-mobile-20261009035057655`。包内buildTime `2026-10-09T03:50:57.655Z`（北京时间11:50:57.655），为本次mobile构建配置时间；不是重新从当前checkout伪造旧APKprovenance。

## 10. APK Identity

| Actual APK inspection | Result |
| --- | --- |
| applicationId / versionName / versionCode | cn.minc.electrocatalysislab / 1.0.61 / 62 |
| minSdk / targetSdk / compileSdk / platform | 24 / 36 / 36 / Android16 |
| debuggable | false |
| Signers | exactly one，approved legacy，crypto verification PASS |
| Permissions | INTERNET + app-specific signature DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION；无新增危险权限 |
| FileProvider | cn.minc.electrocatalysislab.fileprovider；exported=false；grantUriPermissions=true |
| Plugins | App、Filesystem、Share正常注册 |
| SHA256 | 07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf |
| Bytes | 3600531 |

实际aapt badging/permissions/xmltree、插件原字节、signature verification均保存。上述检查不是Android16真机验收，不把host/native测试冒充覆盖安装PASS。

## 11. Release Manifest

以当前官方release-manifest generator从新APK embedded provenance、actual APK及verified previous Stable生成manifestVersion1，不复制旧manifest改字。canonical字段/embedded identity均保留；optional releasePreparation sidecar补充冻结HEAD、last executable commit、两lock SHA、Node/npm、fresh身份、工程receipt摘要与hash，均来自本轮真实证据，不修改产品/schema。补充后重新校验再冻结manifest hash。

Manifest SHA256：`c6bcf0228fa7cc61a5f19e7c8a62cf8bc54860fe43b17a268c7fbc214b21834b`。

manifest/apk package/version/bytes/hash/signer与包内buildId/source/format/schema/formula/calculation versions双向一致；previousStable指向原18a53e authority，firstStable=false。securityAudit真实保留rootFull exit1以及其余0，securityException记录exact backport和新fresh身份。未重写旧1.0.59 manifest。

## 12. Artifact-aware Preflight

实际执行原官方 `--stable --full --manifest <NEW_MANIFEST> --previous <VERIFIED_1.0.59_MANIFEST>`，mode=stable、ok=true、errors=[]，对新exact APK/manifest验证，而非manifest-not-supplied/gates=[]。

70文件/861测试再次PASS（60.58s）；lint/typecheck/web/mobile/Android Debug/diff均exit0，四组audit真实exit1/0/0/0，security CONDITIONAL PASS。`--stable`是更严格artifact gate模式，**不是Stable promotion**，未改变authority。最终门可能重建无关mutable Debug输出；冻结Release APK/manifest前后hash完全不变，没有重新构建替换候选。

## 13. Frozen RC Identity / Unified Delivery

统一交付目录（collector的release-history bucket不代表此候选过时，最新RC pointer/status另明确标识）：

`D:/GPT/projects/electrocatalysis-lab/outputs/apk/release-history/1.0.61-vc62-a666059970a3-clean-b22baa033799115d-mobile-20261009035057655--07ee5c752179/`

- APK：`ElectrocatalysisLab-1.0.61-vc62-release-07ee5c752179.apk`
- Manifest：`RELEASE_MANIFEST.json`
- BUILD_PROVENANCE、SIGNATURE_VERIFICATION、INDEPENDENT_ARTIFACT_VERIFICATION、PLUGIN_REGISTRATION、DELIVERY_RECORD、RELEASE_CANDIDATE_STATUS。
- EXACT_ARTIFACT_DEVICE_ACCEPTANCE_CHECKLIST.md为待人工执行清单，不是PASS记录。

原冻结目录：`D:/GPT/projects/electrocatalysis-lab/.release-work/phase-release-prep-1.0.61-vc62-lf-restart3-20261009/frozen/`；内同名APK和manifest必须保留，manifest.apkFile忠实指向该原冻结路径。mutable Release输出、冻结APK及统一副本hash一致；两份manifest字节相同。完整SHA/bytes/signer/HEAD/source见第4/8/10/11节，不以短hash验收。

`outputs/apk/LATEST_RELEASE_CANDIDATE.json`及INDEX中的Latest verified Release candidate明确指向此exact SHA；不要安装索引内另一个最新Debug来替代RC。旧Stable APK/hash `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`、manifest hash `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`重新核验未变，未移动/重命名/覆盖。

## 14. Exact Artifact Device Acceptance Checklist

**PENDING / NOT VERIFIED FOR THIS EXACT SHA256**。owner后续必须先确认安装对象完整hash为 `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf`，不得只记录“1.0.61测过”。本阶段不安装或代用户填写PASS。

1. 不卸载、不清数据，从现有已安装版本直接覆盖成功。
2. 正常启动。
3. 显示1.0.61/vc62。
4. 现有Records保留。
5. 标曲current/history保留。
6. 反应模板保留。
7. 电解液模板保留。
8. 设置保留。
9. Calculate正常。
10. 新实验计算与保存正常。
11. Records打开/详情正常。
12. Insights正常。
13. current curve编辑→新版本正常。
14. history curve→新版本正常。
15. 旧实验仍引用原curve。
16. Oxime1.35/1.95隔离正常。
17. Android Back正常。
18. IME/输入框/底部导航正常。
19. backup/export基本路径正常。
20. 无明显崩溃/白屏/数据丢失。

在独立清单记录设备/Android版本、升级前版本、exact hash、日期、逐项结果；任一异常先报告，不通过卸载/清数据隐藏覆盖升级问题。旧APK人工PASS不继承；offline recovery不包含在上述基本导出检查中。

## 15. Remaining A09–A11

OPEN / NON-BLOCKING P3：测试实现/等待与runtime维护、SettingsPageContent耦合/test-only helper、大chunk/Gradle/Vinext告警与大列表规范化成本。未在本阶段修复、删断言、扩大timeout/例外或调高warning threshold。A08更广文档债务仍在，只更新当前状态/有效契约指针。

## 16. Offline Recovery Boundary

**PENDING / NOT VERIFIED**。本次RC成功不证明public / immutable disaster-recovery readiness。当前唯一Stable authority继续1.0.59/vc60 exact18a53e；新1.0.61仅Release Candidate。没有真机验收、Stable promotion、tag、push、GitHub Release或公开分发。

## 17. Final Verdict / Git and Evidence

```text
RELEASE PREPARATION 1.0.61 / vc62 PASS
FRESH SOURCE / ENGINEERING / SECURITY / SIGNING VERIFIED
RELEASE CANDIDATE BUILT AND FROZEN
ARTIFACT-AWARE PREFLIGHT PASS
READY FOR EXACT-APK DEVICE ACCEPTANCE
NOT STABLE — DEVICE ACCEPTANCE / STABLE PROMOTION NOT YET COMPLETE
```

STOP，等待owner对本exact APK进行覆盖安装与数据保留验收。本轮不重新构建/签名已冻结候选。

最终HEAD仍a666059；source/两lock保持第4节身份，无executable source commit。index为空；构建/验证结束clean，随后仅新增本报告与两个当前状态入口更新未提交；所有APK、manifest、编排/日志及清单均ignored。没有自动提交新报告、tag或push。

成功执行证据根：`.release-work/phase-release-prep-1.0.61-vc62-lf-restart3-20261009/`，含STARTING_IDENTITY、FRESH_IDENTITY、PREBUILD_PASS、fresh-evidence、RESULT、fresh-full与artifact-aware-full JSON、各command.log/exit及frozen验证。行尾处理证据在lf-restart目录LOCK_NORMALIZATION/ROOT_LOCK_BEFORE_CRLF；此前失败目录完整保留。最终fresh checkout `D:/GPT/.rc61-hyywJh/checkout`及两个编排失败checkout亦保留，不自动删除其独立依赖；不是交付APK路径。
