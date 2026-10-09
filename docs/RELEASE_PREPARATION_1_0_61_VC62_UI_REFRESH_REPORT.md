# Release Preparation 1.0.61 / vc62 — latest calibration UI — 2026-10-09

## 1. Executive summary

RELEASE PREPARATION PASS / VERIFIED SIGNED RELEASE CANDIDATE / ARTIFACT-AWARE PREFLIGHT PASS / READY FOR EXACT-APK DEVICE ACCEPTANCE / NOT STABLE.

新候选包含完整最新 UI 修复，exact APK SHA256 为 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。旧 RC、旧 Stable 保留，owner 此前报告的真机 PASS 不认证这个新包。本阶段未执行设备安装或 Stable 晋升。

## 2. Starting Git and authorized commit

开始 HEAD a666059，index 为空。用户明确允许精确提交 8 份文件：app/globals.css、src/calculations/standardCurve.ts、src/ui/settings/SettingsPageContent.tsx、src/tests/standardCurve.test.ts、src/tests/phase7eWorkflow.test.ts，以及 CURRENT_DOCUMENTATION_INDEX、STABLE_PREPARATION_CHECKLIST、上轮 LF_RESTART_REPORT。逐项核对 staged set 和 cached diff check 后提交：

`5b26010ceef4f13f4dc0297c3230c26a59533d3d` — `fix: refine calibration UI and record prior release preparation`。

没有 git add . / -A，没有提交 ignored 证据或密钥。提交后至最后发布门结束 main 始终 clean。

## 3. Change and documentation boundary

纳入已完成修复：Irelative→I 显示符号、窄屏 current/create 同行居中、只读单位行分隔线恢复、详情及编辑标题间距收紧，以及对应回归测试。只改显示，不改变科学公式、单位合同、数据逻辑或 schema。

既有 LF restart 报告按历史原文提交，不改它的 SHA、PASS/FAIL 或旧来源。此次独立新报告和当前入口更新在所有 gates 后写入，不能倒推为构建时 docs 内容。

## 4. Frozen source identity

| Identity | Actual value |
| --- | --- |
| Build HEAD / executable-source commit | 5b26010ceef4f13f4dc0297c3230c26a59533d3d |
| Source SHA256 | 985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc |
| Digest format | electrocatalysis-source-v2-lf |
| Root lock raw SHA256 | 1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab |
| Tooling lock raw SHA256 | d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c |
| Version / package | 1.0.61 / vc62 / cn.minc.electrocatalysislab |
| Node / npm | v24.18.0 / 11.16.0 |
| DB / backup schema / backupVersion / record schema | 6 / 1 / 1 / 1 |
| Formula / calculations | electrocatalysis-core-v1 / ammonia-v1 / oxime-v1 |

版本、两 lock、依赖、安全策略及旧签名均未改变。新 RSA identity inactive，rotation deferred。

## 5. Independent fresh checkout

`D:/GPT/.rc61-pz2JyI/checkout`，detached HEAD 5b26010。新 npm ci（含 postinstall、真实 braces patch 和隔离 tooling 安装），不复用 main node_modules、旧构建、APK 或 receipt。ignored SDK local.properties 按既有流程复制，测试前初始化 ignored .release-work。

fresh 的 HEAD、source、两 raw locks、版本/schema 均与冻结主基线完全相同。tracked skip/only/todo/skipIf/runIf 与密钥路径/常见 private-key/token 扫描无命中；不将有限扫描宣称为整个磁盘或历史 secret 审计。

## 6. Fresh engineering gates

- 新 npm ci、显式全量测试：exit 0；70 files / 863 PASS，68.73s，无 skip/only/todo。
- 官方 full preflight 再次全量：70 files / 863 PASS，59.75s。
- lint、typecheck、web build、mobile build、Android Debug、diff-check：各 exit 0。
- npm ls --depth=0、check-local-images：exit 0；实际 Worker/Vinext 本地 image binding 测试通过。
- 专项 27 files / 485 PASS，53.20s。包含原 24 文件关键专项，加最新 phase7eWorkflow、standardCurve 和 calibrationInteractionUi。与全量有重叠，不相加为独立用例数。
- 新增标曲 UI 回归实际覆盖四类标曲、手动/拟合、320–520px 五种屏宽、两个肟峰位及详情/编辑间距层级。

完整专项文件名、命令、exit、时间及各 gates 的 stdout/stderr 保存在 evidence；未删断言、跳过测试、调高超时或扩大例外。

## 7. Live security gates

fresh full、main pre-build、manifest generator、最终 artifact-aware full 均执行新联网核验，不复用旧 PASS。

| Actual audit | Exit | Findings |
| --- | --- | --- |
| root full | 1 | 1 distinct advisory GHSA-vfj7-8cjw-p6xm / 8 High affected entries |
| root omit-dev | 0 | 0 |
| tooling full | 0 | 0 |
| tooling omit-dev | 0 | 0 |

结果 ok=true / CONDITIONAL PASS / exception.applied=true，不是 audit clean。live advisory、registry latest、政策/patch spec/script/postimages、32 security tests、graph/audit mapping 和独立 fresh security 安装 receipt 均重新验证。无新 advisory、无扩大例外或依赖升级。

fresh 安全证据 security-exception-l6yv6G（镜像于 fresh-evidence）；最终 main 证据 `.release-work/security-exception-BJI8S3/`。manifest 保留生成时实际 securityAudit、securityException 与 fresh receipt；最终 full 再独立验证 applicability。

## 8. Signing readiness

现有 with-release-signing wrapper 的 readiness 及 pre-build readiness exit 0。Release → signingConfigs.release，不回退 Debug。apksigner 独立核验 exactly one approved legacy signer，API36 证书：

`3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`。

未输出密码、修改 key/ACL、启用新 RSA 或重签旧包。

## 9. Release build

fresh 全部门通过后才在相同 clean main 调用 android:sync → 新 live security → 签名 readiness → wrapper/assembleRelease。Release 构建 exit 0（40s）。

Build ID：`1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779`。包内 buildTime 2026-10-09T08:36:33.779Z（北京时间16:36:33.779），来自本轮实际 mobile 构建，不是重造旧包 provenance。

## 10. Actual APK identity

1.0.61 / vc62 / cn.minc.electrocatalysislab；minSdk24、target/compileSdk36、Android16；debuggable=false；exactly one approved signer。权限 INTERNET 与本包 signature DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION，无新增危险权限。FileProvider 和 App/Filesystem/Share 插件实际注册与 aapt xmltree 证据保留。

APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`；bytes 3600591。

## 11. Manifest and provenance

使用原官方 manifest generator，对新 APK 的 embedded snapshot、aapt、签名及 verified 1.0.59 previousStable 生成 manifestVersion1。附加 releasePreparation 实际 fresh 来源、lock hashes、工程 receipt 摘要/hash；不修改 canonical APK/source 字段，不复制旧 manifest 改字。

Manifest SHA256：`0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`。

actual APK、embedded、manifest、source、签名、版本/schema 及 previousStable 双向一致。firstStable=false；previousStable 仍指向 exact 18a53e authority。

## 12. Artifact-aware final preflight

官方 `--stable --full --manifest <NEW_MANIFEST> --previous <VERIFIED_1.0.59_MANIFEST>` 真实执行：mode=stable、ok=true、errors=[]。

70 files / 863 PASS（78.64s）；lint/typecheck/web/mobile/Android Debug/diff 各 exit0；四审计真实 1/0/0/0，security CONDITIONAL PASS。该 stable mode 是严格 gate，不是 Stable 晋升。期间只产生可变验证输出，已冻结 Release APK 和 manifest 前后 hashes 不变。

## 13. Frozen RC and delivery

Evidence/frozen 根：`.release-work/phase-release-prep-1.0.61-vc62-ui-refresh-20261009/`；全部命令日志、exit receipts、STARTING/FRESH identity、PREBUILD_PASS、RESULT、fresh-full、artifact-aware-full 与独立验证保留。

统一目录：`outputs/apk/release-history/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/`。

包含 APK、RELEASE_MANIFEST、BUILD_PROVENANCE、SIGNATURE_VERIFICATION、INDEPENDENT_ARTIFACT_VERIFICATION、PLUGIN_REGISTRATION、DELIVERY_RECORD、RELEASE_CANDIDATE_STATUS、EXACT_ARTIFACT_DEVICE_ACCEPTANCE_CHECKLIST。APK/manifest 副本与冻结原字节相同。manifest.apkFile 忠实指向原冻结路径，不为交付目录改写 manifest。

LATEST_RELEASE_CANDIDATE 与 INDEX 指向本 exact 新候选；release-history 为收录 bucket，不代表新 RC 过时。旧 07ee5c752179 RC 和 manifest 保持原 hash，未替换或删除。

## 14. Exact-artifact device checklist

新 SHA 真机验收 PENDING / NOT VERIFIED。完整 25 项清单位于交付目录及 frozen 根，记录设备、Android、升级前版本、时间、完整 SHA、逐项结果；未提供字段 NOT RECORDED。

不卸载、不清数据直接覆盖；核对全部核心数据/功能、历史 curve reference、versioning/峰位隔离、Back/IME、日期/单位/范围、基本 backup/export，以及最新 I 简写、同行标题、分隔线、间距修复。owner 之前的 PASS 不继承到本 exact APK。

## 15. Remaining debt

A08 更广文档债务、A09–A11 测试维护、Settings 耦合、性能/大 chunk 与 Gradle/Vinext 告警仍 OPEN / NON-BLOCKING P3。未顺手修复或降低门禁。

## 16. Authority and offline boundary

旧 Stable 1.0.59/vc60 SHA `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` 及原 manifest SHA `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0` 核验未变。

offline recovery PENDING / NOT VERIFIED；不宣称 public / immutable distribution readiness。无新 Stable、tag、push、GitHub Release、公开分发或设备安装。

## 17. Final verdict and Git

RELEASE PREPARATION 1.0.61 / vc62 PASS。STOP，等待 owner 对 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` 单独进行真机覆盖/数据保留验收。

最终 HEAD 为 5b26010，executable source digest 同第4节。所有完整 gates 结束时 clean，随后新增本报告并更新两个当前入口，形成 docs-only 未提交修改；index 空。用户本轮精确提交授权仅覆盖上述原8份文件，未自动提交新 closeout 文档。generated binaries/evidence ignored；独立 fresh checkout 保留，不自动清理或归档。
