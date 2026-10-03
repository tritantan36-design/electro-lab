# 项目文件分类与清理规则

本规则适用于 `D:/GPT/projects/electrocatalysis-lab`。2026-10-02 用户授权清理无用历史，并将项目内 APK 限制为最近三个不同 App 版本。本轮明确为 1.0.59、1.0.58、1.0.57，不是按文件名排序留下三个 APK，也不是在当前版本之外再保留三个旧版本。

## 保留与归属

| 类别 | 目录/文件 | 规则 |
| --- | --- | --- |
| 程序与测试 | src、app、mobile、worker、db、public、tests、scripts、build、examples | 保留；不能仅凭修改日期判断废弃 |
| 构建与依赖契约 | package/lock、tools/drizzle 的配置与锁、Android 工程、各配置文件、CI | 保留；根依赖和实际隔离工具链依赖不是历史垃圾 |
| 签名与本机设置 | .release-signing、android/local.properties、原外部 Debug key | 保留且不得提交；既不能清空，也不能重新生成来替代 |
| 当前规格与追溯 | docs、README、DEVELOPMENT_STATUS、Git 历史 | 保留有效设计合同、公式、测试使用的历史 fixture、发布证据；历史报告不冒充现状 |
| APK 交付 | outputs/releases | 读取 APK 内实际 appVersion/versionCode，只保留最近三个不同 App 版本；按版本、构建身份和签名用途分目录 |
| 审计产物 | outputs/audits | 文件清单、实际动作、恢复位置与校验记录；大清单可无损压缩 |
| 科学参考网页 | outputs/reference | 保留两份原始参考网页；不能把用户参考内容当构建垃圾删除 |
| 可再生成内容 | npm 缓存、dist、dist-mobile、Android build、tsbuildinfo、一次性安装探针 | 无活动任务且不含有效数据时可清理；首次后续构建会重新生成 |

## APK 保留细则

2026-10-04 当前交付入口调整：`outputs/apk/INDEX.md` 是统一查找入口，按完整 SHA256 去重镜像并分为 Debug、历史 Release、Stable 引用；原 `outputs/releases`、`outputs/device-tests` 和冻结来源保留不动。本次未删除，不释放空间。新生成包使用 `npm run apk:debug` 自动核验及收录，详见 [APK_DELIVERY_RULES](APK_DELIVERY_RULES.md)。下面主包/副本保留条款继续保护原历史证据，不要求在新入口存两份相同 hash，也不允许自动删原件。

同一版本的不同签名/来源 APK 不是自动可互换的重复文件。当前 1.0.59 的旧签名覆盖验证包与新密钥轮换候选包均保留；主包和用户要求的副本也保留。1.0.58 的三种历史构建保留，不擅自推断哪一种安装在手机上。原始 Gradle 输出与已归档包用途不同；已存在可验证档案后，可清除生成目录中的临时 APK。

更新版本时先确认新包有独立目录、真实版本/证书、实际哈希、包内来源以及校验记录，再重新计算三个版本边界。未知版本/损坏 APK 先人工审查，不能按文件名静默删除。任何旧包从项目清出，都记录原路径、哈希及处理方式。

## 删除与恢复边界

本轮缓存与确认不再使用的本地工具链副本直接删除，不能恢复原缓存字节，但能由包管理器/SDK 安装器重新获取；当前系统 JDK 与项目外 Android SDK 不删除。

53 个更老 APK、临时发布证据和旧 work 目录移到项目外的 `D:/GPT/cleanup-recovery/electrocatalysis-lab/2026-10-02`。这是可恢复清出，不是永久销毁，也不释放这些文件所在磁盘的空间。未来永久删除恢复目录须单独明确授权，不能拿它当新缓存目录继续堆积。

每次删除/移动前解析绝对路径、检查限定项目边界和 reparse point、确认未追踪输入及固定白名单；禁止清空项目根、Git、密钥目录或实验数据库。不得通过 git clean/reset 或修改旧 FAIL/PASS、版本、SHA 来“整理”历史。

清出 `.release-work` 历史内容后应保留/重建空目录：现有隔离工具链测试用它创建临时 fixture，直接删除目录会导致三个 mkdtemp 测试失败。本轮已恢复空目录，并重新运行完整测试；不为了清理改写测试或业务代码。根 README/DEVELOPMENT_STATUS 也属于当前 sourceDigest 输入，因此保留原字节，当前索引和清理报告写在 docs/ 下，不改变已交付 APK 的 source identity。
