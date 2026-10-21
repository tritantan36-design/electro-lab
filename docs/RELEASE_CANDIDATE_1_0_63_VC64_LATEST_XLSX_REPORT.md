# 1.0.63 / vc64 最新源码 Release Candidate：等待 exact 真机验收

2026-10-21。Owner 请求“按照流程晋升为stable版本，需要人工验收时提醒我”。本轮已完成新候选技术验证，**尚未晋升 Stable**；现有任何旧 APK 的验收均不能代替本包。

## 冻结源码与实际产物

- 构建源码提交：`85c13af5b0d706107e3774c686f6718f8924daf2`，clean。
- Executable source：`9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`（`electrocatalysis-source-v2-lf`）。包含[最新独立记录交替底色](XLSX_EXPERIMENT_GROUP_COLORS_REPORT.md)，不是此前的跨 Sheet 配色。
- 版本：1.0.63 / vc64；package `cn.minc.electrocatalysislab`；Release，`debuggable=false`。
- APK SHA256：`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`；3,614,903 bytes。
- 旧证书 SHA256：`3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`；legacy-continuity，rotation deferred，新 RSA 未启用。
- 实际嵌入 buildId：`1.0.63-vc64-85c13af5b0d7-clean-9a937c7b4ddf3763-mobile-20261021075407929`。保存 APK 内原始 provenance 字节，不按当前 checkout 重新生成或替换。

统一交付目录：`outputs/apk/release-history/1.0.63-vc64-85c13af5b0d7-clean-9a937c7b4ddf3763-mobile-20261021075407929--6daecec8a0f4/`。

其中 `ElectrocatalysisLab-1.0.63-vc64-release-6daecec8a0f4.apk` 为本次待验收 exact 原包；`RELEASE_MANIFEST.json` SHA256 `51aff72678bb29e9fdb7aa259d47fe99c6519aa35053f5daa3b38a793f7d4ca2`；`RC_ARCHIVE_INVENTORY.json` SHA256 `200fe0f9dda38b1127a3f06101d82e962feaea1ee7f159e4d77de3424c98cb3e`。当前角色是 release-history / NOT PROMOTED，deviceAcceptance NOT CLAIMED。

## 本轮实际门禁

证据根目录：`outputs/rc63-latest-xlsx-20261021/`。所有 npm 使用原受管入口，每次运行隔离日志并原字节归档/hash 验证。

| 检查 | 实际结果 |
| --- | --- |
| 新候选 doctor、实际 Chromium 启动、原旧私钥就绪 | PASS |
| 主工作区完整重跑 | 101 文件 / 1294 项 PASS；lint/typecheck/Web/Mobile/Android Debug/diff-check PASS |
| 独立 fresh npm ci 与完整验证 | 101 文件 / 1294 项 PASS；其余同一工程门 PASS；Git/source/两份锁文件一致、node_modules 独立 |
| 现行安全 | main/fresh、manifest、实际 APK full 均重新执行实际检查；只原 braces 单公告 verified-backport 例外 CONDITIONAL PASS |
| 四项 audit | root-full exit1，仅原公告/8 High 关联条目；root omit-dev、Drizzle full/omit-dev exit0/零；不是 audit clean |
| live/fresh 例外验证 | 官方 advisory/registry 当前响应、原 patch/graph/32 项安全套件和实际独立安装验证，不扩大例外 |
| 旧签名 assembleRelease | PASS，18s / 245 tasks；未改签名策略或版本 |
| 实际 APK `--stable --full --manifest … --previous …` | PASS；101 文件 / 1294 项及全部工程门、当前实际安全验证；这里的 stable 是严格验证模式，不是晋升 |
| native metadata / signature / manifest / frozen inventory / 原始 provenance | PASS |
| 当前 targeted delivery 工具收录 | PASS；未改 Stable authority，未晋升 |

`PREBUILD_PASS.json` 显式要求 main/fresh 的 `securityGovernance.ok=true`，不依赖 debug-governance 外层 exit0。实际 APK 再由 `ARTIFACT_FULL_RESULT.json`、`FROZEN_RC_VERIFICATION.json` 和收录后只读 native/hash 检查核实。当前技术结果不继承旧源码的 PASS。

fresh 只复用 23,710 个逐字节 hash 校验过的现有浏览器/Gradle 工具文件，不复制 node_modules、私钥或旧 PASS。`CACHE_PRIMING.json` / `CACHE_TOOL_PROVENANCE.json` 记录来源；实际 npm ci 和所有工程/安全检查仍独立执行。这不是离线恢复认证。

## 原失败与保留事项

首次 `MAIN_FULL.log`：1293 PASS / 1 FAIL，`phase7eWorkflow.test.ts:370` 的四种标曲详情工作流触发原 30000ms 超时。另有 registry TLS 连接在建立前断开，审计和 live advisory 不能完成，安全 FAIL CLOSED。首次 fresh 安装有大量 ECONNRESET，未留下完成结果，只能记 INCOMPLETE，不能称为 PASS。

后续官方 registry/advisory 实测 HTTP 200；原浏览器套件单独 29 PASS（其 npm 原始归档 `run-6CmD6v-e6lVQO` / manifest `51281197cea0508ff9ca7b300c36346977ef27929133c7d9024b60fa97ac0186`），但没有用它替代 full FAIL。之后主/fresh/实际 APK 三次完整检查分别实际 PASS。**没有修订测试、提高 timeout、降低原 2 workers 或修改产品/依赖/安全源码；一次浏览器超时的瞬时根因尚未确定，不能宣称已根治。**

原首次失败/未完成日志、四审计和安全结果已按原字节复制到 `initial-failure-evidence/` 并 hash 核验；69 份 main/fresh/manifest/artifact 安全原始文件另保留于 `retained-security/`，索引 `RETAINED_SECURITY.json`。`NPM_ARCHIVES.json` 列出 9 份核心原始归档（含首次 FAIL），收录运行归档在 `COLLECTION.log`，均保留并复核，不改旧 receipt。

## 保护与身份

原 102 保护路径中，仅新 RC targeted collection 正常更新 `outputs/apk/CATALOG.json`、`INDEX.md`、`CURRENT_DELIVERY.json` 三个派生索引；其他 99 项未变。LATEST_STABLE、LATEST_DEBUG、canonical authority、两版 Stable 原包/manifest/receipt/provenance 以及旧 RC `161b9a6de9cfd357e63ab8dbc80526c188ac0d876a677d81881e85125e4701df` 全目录不变。收录/提交后结果见 `COLLECTED.json` / `POST_COMMIT.json`。

Current Local Stable 仍是 **1.0.62 / vc63**，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；Previous 仍 1.0.61 / vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。本轮新构建的是候选，不重建/重签这些旧包，不删除历史 APK。

Offline Recovery **PENDING / NOT VERIFIED**。原两份 2107 bytes 日志 RETENTION FAIL、17 条历史二进制缺失与远程 Linux CI 未认证状态不变。无 tag、push、GitHub Release 或公开分发，不宣称 public / immutable Stable distribution readiness。

## 现在需要 Owner 真机验收

只对上述 **6daecec8… exact APK** 验收：

1. 建议先保存 JSON 备份；不卸载、不清数据，使用该包覆盖安装。确认版本 1.0.63 / vc64、启动与原记录保留。
2. 打开原记录、标曲、反应/电解液模板和设置；完成 Calculate 保存、Records、Insights/材料对比等基本回归。
3. 导出 XLSX：同材料多条独立记录绿/蓝交替；同记录所有检测平行/产物同色；每材料从绿开始；总表/仅汇总表不染色，原始值及逐点 FE/产率对应不变。
4. 回复本 SHA256 的人工验收 PASS 或具体失败。验收前无 DEVICE ACCEPTANCE PASS，不创建虚假人工批准记录。

Owner 确认 exact PASS 后，才准备接受的 immutable archive、精确验收/授权凭证，并执行现行 release:lifecycle plan/prepare/apply 及当时的实际安全/authority/mirror/角色/原包校验。将来晋升同一 exact APK，不重新 build/resign，不替换原 provenance。只允许正常精确 closeout commit，仍不公开发布。
