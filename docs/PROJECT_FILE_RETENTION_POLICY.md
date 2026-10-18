# 项目文件分类与清理规则

## 本轮 Stable 保留结果 — 2026-10-18

1.0.62/vc63 已按 owner exact-artifact 人工 PASS 晋升，当前/紧邻上一版原 Stable APK 为 1.0.62 与 1.0.61。Owner 后续明确“那就删除1.0.59”，并授权必要的历史 metadata-only 严格兼容修复；1.0.59 APK 二进制已删除，全部原 manifest/index/验收/签名与报告保留原字节，不能由 metadata 重建旧包。新 Stable 直接引用 canonical archive，不长期保留 RC 重复二进制。具体删除及哈希见 `outputs/stable-promotion-1.0.62-vc63/BINARY_RETIREMENT.json` 和[晋升报告](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)。本轮没有清理 Debug 或其他 RC；下方旧 current/version/path 叙述是历史快照。普通只读 retention planner 对不可替代证据引用继续保守 BLOCKED，不自动授权退役删除。

## 删除前的发布引用检查 — 2026-10-18

清理候选必须是明确的项目内 APK 路径；先运行只读计划：`node scripts/apk-retention-plan.mjs <APK路径> ...`。该工具没有删除选项，不能代替 owner 的实际删除授权。

计划验证 canonical 当前/历史 Stable 归档，保护原件；检查保留的 manifest、archive index、delivery record、交付索引及 inventory 关联 JSON sidecar 内的绝对/相对 APK 引用。引用没有经过验证的可靠替代时 BLOCKED，不能只按同 SHA 去重。已失效的历史临时路径不通过改写 manifest 修复，而由共同可信定位器解析到原 Stable archive。

`DUPLICATE PLAN ONLY` 仅表示满足引用审查的重复候选；不执行删除。新 RC/Debug 没有自动清理权限，继续 OWNER REVIEW REQUIRED 或 BLOCKED。路径越界、reparse、证据损坏及身份不符均 fail closed；保留 current/previous Stable 及全部历史证据的现行规则不变。

索引代际目录只存小型 metadata/恢复 journal，不复制 APK；不能将 publication journal 误当可随意删除的构建垃圾。详见 [阶段 1–3 报告](RELEASE_TOOLCHAIN_REMEDIATION_STAGES_1_3.md)。

## 当前 APK 保留规则 — owner / 2026-10-11

2026-10-13 owner 另行授权永久删除旧恢复记录：`D:/GPT/cleanup-recovery/electrocatalysis-lab`、旧 APK 解包资源及两份 electro 构建日志已删除。下方 2026-10-02“可恢复清出”是历史事实，其恢复目录现已不存在，不能再承诺从该目录恢复；见[删除 manifest](EXTERNAL_HISTORY_DELETE_MANIFEST_2026_10_13.md)。当前/上一版 Stable 与主项目内的审计、验收、治理证据仍保留。

取代下方“最近三个 App 版本/主副本全保留”的历史 APK 保留边界：只保留当前 Local Stable 与紧邻上一版真正 Stable，各一份原 Stable archive APK。当前是 1.0.61/vc62 与 1.0.59/vc60；1.0.60 RC 未晋升，不能充作上一版 Stable。Debug、未晋升 RC、临时输出及相同 SHA 镜像 APK 均不长期保留。只删二进制，原 manifest、archive index、报告、验收和治理证据保留，不追改历史事实。

交付入口 outputs/apk/INDEX.md 直接链接两份原归档，不移动它们。authority 与 LATEST_STABLE 不改。历史 metadata 中已删路径只作 provenance，不保证 APK 仍可复验；当前/上一版 Stable 仍能原字节核验。删除清单见 [2026-10-11 manifest](APK_RETENTION_MANIFEST_2026_10_11.md)。

本次项目内 67 APK 删除，剩2；项目外 cleanup-recovery 不在范围内。后续 Debug/collector 原流程会再产生临时包/镜像，源码未改为自动两版保留；验收完成后须按本规则精确清理，不自动删新验收包、密钥或证据。以下旧 APK 保留条款属于历史快照，其它非 APK 保存规则不变。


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
