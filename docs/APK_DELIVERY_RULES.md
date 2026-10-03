# APK 生成与统一交付规则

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
