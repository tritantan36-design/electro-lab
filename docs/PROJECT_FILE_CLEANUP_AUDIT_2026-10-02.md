# 项目文件审计与整理报告

日期：2026-10-02。范围：`D:/GPT/projects/electrocatalysis-lab` 内所有文件的清单、类别、占用、APK 真实身份及清理依赖；不是重新逐行审查第三方依赖源码或修改科学计算。本轮开始 HEAD 为 `61a6d80b6dd1d46ade3e78be07a3f49a3a8704e7`，工作区干净。

## 结果

| 指标 | 审计时实测 |
| --- | --- |
| 整理前文件数 | 75,986 |
| 整理后文件数 | 53,609；后续报告写入会略增 |
| 整理前逻辑字节 | 4,171,140,553 bytes，约 3.88 GiB |
| 整理后逻辑字节 | 1,057,015,331 bytes，约 0.98 GiB |
| 项目目录减少 | 3,114,125,222 bytes，约 2.90 GiB |
| 直接删除的可再生成内容 | 2,688,232,051 bytes，约 2.50 GiB |
| 可恢复清出内容 | 427,707,114 bytes，约 408 MiB；不释放所在磁盘空间 |
| APK | 66 → 8 个文件，仅 1.0.59、1.0.58、1.0.57 三个不同版本 |

容量为逐文件逻辑字节，不是 NTFS 实际分配空间；删除缓存可释放空间，移到同盘恢复目录只减少项目目录占用，不能把全部 2.90 GiB 宣称为磁盘新增可用空间。审计文件本身及验证时产生的微小缓存导致账面增减略有差异。

## 分类处理

| 类别 | 处理与证据 |
| --- | --- |
| 源码、测试、配置、Git、锁文件 | 保留；未删除追踪文件、未修改业务代码、未执行 reset/clean/强制依赖迁移 |
| 根依赖和实际隔离工具链 | 保留 node_modules（约 831 MiB）及 tools/drizzle（约 126 MiB）；它们仍用于当前测试/构建，不属于历史垃圾 |
| 缓存/构建 | 清理约 1.40 GiB npm 缓存、dist、dist-mobile、Android 构建产物、tsbuildinfo；验证重建后再次清除临时 Android APK |
| 不再使用的环境副本 | 清理项目内 .jdk（约 532 MiB）、.android-sdk（约 423 MiB）；JAVA_HOME 及实际 Java 来自系统 JDK，local.properties 指向项目外 D:/GPT/tools/android-sdk，且清理后 Android 重新构建成功 |
| 临时 Drizzle RC 探针 | 删除探针自身 node_modules（约 126 MiB）；实际 tools/drizzle 和应用 runtime ORM 不动；探针历史配置/输出随发布临时证据移到恢复目录 |
| APK 历史 | aapt 读取真实包名、版本、vc、debuggable，计算实际大小/哈希；1.0.57 之前 53 个 APK 连同 1.0.56 sidecar 清出，未凭文件名猜测身份 |
| 发布临时历史、旧 work | 清出 .release-work 的旧内容及 work；新建空 .release-work 保持测试可用。旧日志、性能证据、原型及打包参考可在恢复目录找回 |
| 科学参考网页 | outputs 根下两份不同于 work 版本的原始 HTML 移到 outputs/reference；没有因“旧”而删除用户参考内容 |
| 有效规格与阶段文档 | 原有 97 份 docs 内容约 0.9 MiB，涉及 UI 合同、科学语义、回归 fixture、发布/审计证据；不能当作垃圾盲删，也不移动到会破坏链接/测试的路径。通过当前索引和本报告区分现状/历史；旧 FAIL/PASS、版本、SHA、污染记录原样保留 |
| 隐私、数据与平台配置 | .release-signing 六个文件逐项哈希未变；原外部 Debug key、Git、平台连接配置、可能涉及状态的 .wrangler 均保留，不读取/暴露凭据正文；设备 IndexedDB 不在项目目录，本轮未触及 |

## APK 保留状态

- 1.0.59 / vc60：旧签名覆盖验证包及其副本、新签名轮换候选包及其副本，共 4 个。两种身份不能视为普通重复文件；轮换包仍有用户报告的安装失败，旧签名包真机结果尚未知。
- 1.0.58 / vc59：原构建、Android 返回构建、安全区构建，共 3 个；同版本不同来源不擅自合并。
- 1.0.57 / vc58：1 个。
- 其余 53 个老 APK 在恢复目录中全部存在且 SHA256 与清理前一致。另 5 个 1.0.59 临时/诊断/原始生成 APK 已清出或随生成目录删除，正式安装档案不动。
- 保留的 8 个 APK 路径与哈希均未改变。索引：`outputs/releases/INDEX.md`。旧签名覆盖包仍位于此前给用户的路径，不需重新下载另一来源包。

## 清理后验证

- 全量测试最终 634 / 634 PASS，61 / 61 files PASS。
- ESLint、TypeScript：exit 0。
- 实际 `:app:assembleDebug`：成功；确认不依赖已经删除的项目内 JDK/SDK 副本。临时生成 APK 随后清理，避免再次留下多余版本档案。
- 新/旧签名密钥及轮换 readiness：PASS；保留档案与移出老 APK 哈希检查：PASS。
- `git diff --check`：PASS；没有追踪源码删除。当前变更仅为 docs 中的清理规则、审计报告、当前索引和环境注记，未提交/推送。
- sourceDigest 仍为 `0df1b6f491dd00ed9ec8b6c6b9d208aebbc43813b8be9226fbbbfb954fda0d93`，与已交付 APK 来源一致。根 README/DEVELOPMENT_STATUS 也属于 digest 输入，保留原字节，避免仅为目录说明改变已验证包的来源身份。
- 首次测试 631 PASS / 3 FAIL：现有 Drizzle 测试的 mkdtemp 依赖 .release-work 空目录；清出目录后失败。已仅重建空目录，最终完整测试 PASS。原始失败日志保留，不把失败覆盖成 PASS，不借此修改测试/业务源码。

本轮没有重复执行联网 audit 或完整 Web/Release 构建；依赖版本、锁及源码未变，先前 1.0.59 构建的四项 0 漏洞审计是历史证据，不冒充本轮重新审计。没有生成新正式发布身份、提升旧签名包为 Stable、做手机安装、对外发布或改写既有 APK manifest。

## 证据与恢复

详细证据位于 `outputs/audits/2026-10-02-cleanup/`：

- FILES_BEFORE.json.gz / FILES_AFTER.json.gz：全文件路径/大小清单，无损压缩；不含文件正文。
- APK_BEFORE.json / APK_AFTER.json：实际 APK 版本、包名、哈希、冲突/副本盘点。
- CLEANUP_PLAN.json：执行前白名单与限定绝对路径；CLEANUP_ACTIONS.json：实际删除/移动及恢复位置；SUMMARY.json：实测容量。
- TEST.log：首次失败原始日志；TEST_FINAL.log：修复空目录后的全测试；LINT.log、TYPECHECK.log、ANDROID_REBUILD.log：实际独立检查。
- Cleanup.ps1：执行脚本，包含目标边界、reparse point、追踪输入保护和密钥/保留包保护；已执行的恢复目录拒绝重复覆盖，不能直接拿旧计划反复删除未来新增文件。

恢复目录：`D:/GPT/cleanup-recovery/electrocatalysis-lab/2026-10-02`。可按动作清单从恢复目录移回原路径；恢复前确认目标不存在，避免覆盖现有文件。直接删除的缓存/工具副本只能由包管理器、SDK 安装器或构建重新生成，不能保证恢复旧缓存字节。恢复目录本轮未永久销毁，后续删除它必须单独明确授权。

长期管理规则见 [PROJECT_FILE_RETENTION_POLICY](PROJECT_FILE_RETENTION_POLICY.md)。后续安装包按实际版本最多保留三个不同版本，签名用途和构建来源单独标识；正常工作依赖、密钥、当前规格与数据不按“历史文件”处理。
