# APK 整理执行报告

日期：2026-10-04。范围：现有 APK 收录、统一交付目录、未来生成规则与工具验证。没有重新构建 APK、重签、改版本、提交、tag、push 或公开发布；此前未提交 UI 改动原样保留。

## 实际结果

项目全目录 APK 搜索（排除依赖、Git 与新镜像目录）确认原有 13 个 APK 路径，共 10 个完整 SHA256 身份。已在 `D:/GPT/projects/electrocatalysis-lab/outputs/apk/` 收录 10 份精确副本：7 个 Debug、2 个历史 Release、1 个已验收 Stable 引用。覆盖 1.0.57/vc58、1.0.58/vc59、1.0.59/vc60，仍在最近三个不同版本边界内。

统一入口：`outputs/apk/INDEX.md`；完整清单：`outputs/apk/CATALOG.json`；最新已生成 Debug 记录：`outputs/apk/LATEST_DEBUG.json`。原路径和完整证书/版本/hash 可在清单逐条查找。10 个 APK 二进制副本合计新增 44,717,226 bytes（约 42.65 MiB），另有小型 JSON/索引；没有删除原文件，没有释放空间。

| 分类 | 数量 | 边界 |
| --- | --- | --- |
| debug | 7 | 开发验收，不继承 Stable 真机 PASS |
| release-history | 2 | 历史旧签名覆盖包和轮换候选包；不是最新安装推荐 |
| stable-reference | 1 | 精确镜像原 accepted artifact；authority 仍为原归档 |

最新已生成 Debug 为 1.0.59/vc60，SHA256 `f180d3d5be74cf7d116e3821a5896c155086d6e596b425d77bc0959b13eee6c5`，Build ID `1.0.59-vc60-4604879be5fc-dirty-0a51acd2ce2c8c36-mobile-20261003161651519`。路径：

`outputs/apk/debug/1.0.59-vc60-4604879be5fc-dirty-0a51acd2ce2c8c36-mobile-20261003161651519--f180d3d5be74/ElectrocatalysisLab-1.0.59-vc60-debug-f180d3d5be74.apk`

这是原有最新 UI 包的精确副本。本轮新增工具/package scripts/test 是新源码输入，因此不能把这个旧构建认证为当前全部工作区的新构建；INDEX 已明确区分。

## 工具与验证

新增 `scripts/apk-delivery.mjs`、18 项 `src/tests/apkDelivery.test.ts`，package scripts 增加 `apk:collect` / `apk:debug`。[APK_DELIVERY_RULES](APK_DELIVERY_RULES.md) 规定命名、分区、来源/签名/hash 核对、不可覆盖副本和后续回复路径。当前索引、保留政策与发布治理已补充入口，不改写历史 PASS/FAIL/SHA。

- `npm run apk:collect`：PASS，真实 aapt 检查应用/版本/debug 状态，apksigner 在 API 36 验证所有已收录包的签名，副本完整 SHA256 一致。
- 再次收录：PASS，10 个独立身份不变、`newlyCopiedBytes=0`。复跑清单的 23 个 input paths 是 13 原路径 + 10 镜像，不是 23 个原始构建。
- 专项测试：18/18 PASS，覆盖分类、同版本不同 hash 分离、路径注入、缺失历史来源、来源/Git/版本漂移、普通与分 SDK 轮换证书及歧义拒绝。
- 完整回归：66 文件 / 758 测试 PASS。
- `npm run typecheck`：PASS；`npm run lint`：PASS；`git diff --check`：PASS，仅既有 CRLF 转 LF 提醒。
- 当前旧 Debug 直接进入 `--debug` 交付模式：按预期拒绝 `Debug APK/current source identity mismatch; rebuild first`。没有重写索引或冒充新构建。
- `npm run apk:debug` 新增完整构建命令本轮未执行；本轮只收录，不需要生成新 APK。后续真实构建必须走该命令并报告实际结果。

首次专项测试被沙箱临时缓存 rename EPERM 阻断，获准在沙箱外重跑后通过；不是隐藏失败或关闭测试。

## Stable 与剩余事项

Stable authority 仍为 SHA256 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，原归档：`outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/`。收录时实际复核原 APK、原 manifest hash 与 archive acceptance，并复核批准旧证书。镜像的 manifest/archive index 保留原字节；没有重写路径或制造新验收。

offline recovery 继续 `PENDING / NOT VERIFIED`，未宣称 public / immutable Stable distribution readiness。当前 Debug 人工真机验收没有新增结果；原 Stable exact-artifact PASS 不适用于 Debug 或新增工具。未执行自动历史删除；需要释放重复存储时，须另行授权可恢复清理，并排除冻结 authority 与必要证据。

Git：本轮修改未暂存、未提交，原未提交 UI 文件保留；APK、清单与镜像位于已忽略的 outputs 下，不进入 Git。
