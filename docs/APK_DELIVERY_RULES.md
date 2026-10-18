# APK 生成与统一交付规则

## Retired Stable metadata — 2026-10-18

已删除 APK 的历史 Stable 验收只能通过 canonical authority `retiredStable` 明确 hash-pinned 的收据、原 manifest、原 archive index 和其余 inventory 核验后只读保留；不能仅凭 PASS 文本放行。详见[兼容契约](RETIRED_STABLE_METADATA_COMPATIBILITY.md)。目录明确区分 historical acceptance 与 `BINARY ABSENT / NOT REVERIFIED`，不授予当前/上一版 Stable 身份，也不提供不存在的安装链接。当前和紧邻上一版仍必须原 APK/签名完整可验证。1.0.62 晋升实绩见[报告](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)；下方“本次未晋升”为此前修复快照。

## 发布工具修复后的交付契约 — 2026-10-18

本段优先于下方历史快照中的镜像/收录实现描述；不改变 Stable 晋升、安全例外、签名或人工验收规则。执行证据见 [阶段 1–3 修复报告](RELEASE_TOOLCHAIN_REMEDIATION_STAGES_1_3.md)。

- `apk:collect` 先验证所有输入与既有交付记录，再发布。已知 `NOT CLAIMED` 与 `PENDING / NOT VERIFIED` 仅按未验收语义兼容读取，原 DELIVERY_RECORD 字节保留；未知状态或无证明的 PASS 拒绝，身份字段继续严格校验。
- 需要多文件一致快照的程序读取 `CURRENT_DELIVERY.json` 一次，再通过 `readDeliveryGeneration` 校验并读取 `.index-generations/<generation>/` 中的完整索引集合。该指针不是第二个 Stable authority；Stable 仍只以 `docs/LOCAL_STABLE_AUTHORITY.json` 为准。根 INDEX/CATALOG/LATEST 文件是兼容镜像，不声称四个文件能同时原子替换。
- 普通写入异常会回滚旧镜像及本次新建文件。进程意外终止时，旧指针仍引用旧代；保留 lock/journal，确认原进程退出后显式运行 `node scripts/delivery-publication.mjs --recover`。恢复拒绝覆盖活进程或与当前 Stable authority 冲突；不自动删除未提交的 artifact。未认证磁盘损坏/突然断电下的持久性，不替代 offline recovery 验证。
- `--collect` 没有当前 Gradle Debug 时仍可收录 Release，并明确记录 Debug unavailable；`--debug` 仍必须通过当前源码身份校验。已删二进制的历史 receipt 单列为 `BINARY ABSENT / NOT REVERIFIED`，不伪造可用 APK 或恢复旧 Debug 指针。
- Stable 引用直接链接已验证原归档，不再新建 Stable APK 镜像。当前及历史 Stable 仅由 canonical authority 的明确引用提名，验证归档、manifest、inventory、签名及 exact 验收后使用；不按目录、文件时间或任意 acceptance 文本推断晋升。
- 旧 manifest 中临时 APK 路径仅为原始 provenance；上一版校验使用与原 manifest 完整一致、hash 验证的 canonical archive，再执行原 APK/包内 provenance/签名检查。禁止修改旧 manifest 或恢复临时别名来维持流程。

本次没有重建/重签 APK，没有晋升 Stable。offline recovery 保持 PENDING / NOT VERIFIED。

## 当前 APK 保留规则 — owner / 2026-10-11

取代下方“最近三个 App 版本/主副本全保留”的历史 APK 保留边界：只保留当前 Local Stable 与紧邻上一版真正 Stable，各一份原 Stable archive APK。当前是 1.0.61/vc62 与 1.0.59/vc60；1.0.60 RC 未晋升，不能充作上一版 Stable。Debug、未晋升 RC、临时输出及相同 SHA 镜像 APK 均不长期保留。只删二进制，原 manifest、archive index、报告、验收和治理证据保留，不追改历史事实。

交付入口 outputs/apk/INDEX.md 直接链接两份原归档，不移动它们。authority 与 LATEST_STABLE 不改。历史 metadata 中已删路径只作 provenance，不保证 APK 仍可复验；当前/上一版 Stable 仍能原字节核验。删除清单见 [2026-10-11 manifest](APK_RETENTION_MANIFEST_2026_10_11.md)。

本次项目内 67 APK 删除，剩2；项目外 cleanup-recovery 不在范围内。后续 Debug/collector 原流程会再产生临时包/镜像，源码未改为自动两版保留；验收完成后须按本规则精确清理，不自动删新验收包、密钥或证据。以下旧 APK 保留条款属于历史快照，其它非 APK 保存规则不变。


## Current Local Stable authority — 2026-10-09

当前正式 Local Stable 以 tracked [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json) 为准，交付镜像为 `outputs/apk/LATEST_STABLE.json`。1.0.61/vc62 exact SHA `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` 已 owner 人工验收并晋升，见[晋升报告](STABLE_PROMOTION_1_0_61_VC62_REPORT.md)。归档 APK/manifest 不改字节。

以下2026-10-04规则中固定18a53e的authority描述是晋升前历史快照。2026-10-09定向修复后，`apk-delivery.mjs` 从 canonical authority 读取并验证当前Stable，不再包含历史Stable SHA/目录常量；它仍是发现/收录工具，**不负责批准或晋升Current Stable**。

`apk:collect` 或 `apk:debug` 先完整验证 authority、archive index/inventory、APK/manifest身份与hash、legacy签名和exact验收，然后派生INDEX/CATALOG及byte-identical LATEST_STABLE镜像。authority缺失、损坏、版本不支持、路径越界、artifact缺失或hash不匹配均fail closed，不改既有输出，也不回退到旧Stable、最高版本、最新RC或Debug。历史Stable从实际验证的archive metadata发现；stable-reference目录只是已晋升归档的镜像，是否Current另由canonical authority决定。1.0.59保持Historical Stable，07ee旧RC为NOT PROMOTED。见[修复报告](STABLE_DELIVERY_AUTHORITY_HARDCODED_REFERENCE_REMEDIATION.md)。本轮仅在隔离副本运行collector，真实生产INDEX/CATALOG/指针及artifact均不重写。

offline recovery仍PENDING / NOT VERIFIED，未tag/push/公开发布。Local Stable不等于public/immutable readiness。

生效日期：2026-10-04。统一交付入口为 `D:/GPT/projects/electrocatalysis-lab/outputs/apk/INDEX.md`。后续回复 APK 位置时优先提供该入口及其中具体 APK 链接，不把 Gradle 临时输出或多处分散副本作为交付入口。

## 目录结构

```text
outputs/apk/
  INDEX.md                    人工查找入口
  CATALOG.json                所有已收录包的真实元数据和原路径
  LATEST_DEBUG.json           最近一次 Gradle 已生成 Debug 包的副本记录
  debug/<BuildID>--<SHA12>/    开发/真机验收包
  release-history/<ID>--<SHA12>/ 历史 Release，非当前推荐安装包
  stable-reference/<ID>--<SHA12>/ 原验收 Stable 的精确镜像和 authority 引用
```

每个目录保存一份 APK、`DELIVERY_RECORD.json`，包内有 provenance 时另存其原字节 `BUILD_PROVENANCE.json`。文件名为 `ElectrocatalysisLab-<版本>-vc<code>-<debug或release>-<SHA12>.apk`。缺少包内来源的历史包明确标记 `legacy-no-provenance`，不以当前源码补造旧来源。

同一 SHA256 在统一入口只存一份；不同源码、签名、时间或不同 SHA 的同版本 APK 分开保存。目录/文件的短 hash 仅便于识别，实际校验使用完整 SHA256；任何目录碰撞或已有文件字节不同都停止，不覆盖证据。

## 生成流程

- 新 Debug 验收包：运行 `npm run apk:debug`。顺序为 mobile 构建、Capacitor sync、Gradle assembleDebug、源码/版本/Git 身份核对、旧签名核对、复制并完整 hash 校验、更新统一入口。任何步骤失败均不得宣称生成成功。
- 收录现有包：运行 `npm run apk:collect`。只读取既有 APK 并生成校验副本与索引，不构建、不重签、不改版本、不删除原文件。
- `LATEST_DEBUG` 指向当前 Gradle 已生成的包，不按文件名或修改时间猜测。仅收录时不证明旧包等于当前工作区；源码改动后须重新执行 `apk:debug`。
- Debug 允许 dirty 开发来源，但不能冒充 Release/Stable。版本以 `src/config/appMeta.ts` 为准；不自动递增、复用为新 Stable 或启用新密钥。
- 签名核验记录 Android 16 / API 36 对应证书；历史轮换包可能有不同 API 的证书，保留实际身份并隔离为历史，不据此批准轮换密钥或承诺覆盖安装。
- 用户所说“副本 APK”就是统一入口内与原构建 SHA256 一致的交付文件，不再另建含糊的 `copy2` / 临时日期文件夹。
- 交付时注明版本/vc、Debug 或 Release、具体路径、完整 SHA256、签名核验、人工验收是否 pending。不能用旧包的真机 PASS 认证新包。

## Stable 与历史保留边界

`DELIVERY_RECORD.json` 是收录记录，不是新 Release manifest 或发布批准。正式 Release 仍必须遵循 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md) 的完整门和单独授权；本工具没有 Stable 晋升入口。

现有 Stable authority 始终为 SHA256 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`。原目录 `outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/`、原 manifest、验收与其他 provenance 不移动、不重写。`stable-reference` 保存 APK 与原 manifest/archive index 的原字节副本，原 manifest 内历史路径也不改写。只有此 exact artifact 引用其已有 DEVICE ACCEPTANCE PASS；其他包一律不继承。

`offline recovery=PENDING / NOT VERIFIED`，不宣称 public / immutable Stable distribution readiness。禁止本工具重建/重签 Stable、扩大 braces 安全例外、tag/push/公开发布。

最近三个不同 App 版本的历史保留边界继续适用（目前 1.0.57、1.0.58、1.0.59）；升级后清理须核对新旧版本和完整证据，另行明确授权并记录可恢复路径。不可自动删除未知包、密钥或 authority。此次只统一索引和精确镜像，原路径全部保留，会增加磁盘占用，不宣称已释放空间。
