# Common Electrolyte Quick Reference Report

2026-10-16 · Settings → 实验速查 → 常用电解液配方。

## 1. Executive Summary

新增固定500 mL、100%纯度的 Na/K 与 NO₂⁻/NO₃⁻ 只读配方。3张主卡、每卡Na/K各3行质量，无输入、计算器、编辑或联动。Owner 明确批准 KOH 28.05 g 修正为28.06 g，并保留此前 NMR 合并结构；因此最终为4个入口，而不是附件沿用旧结构的5个入口。

## 2. Scope / Non-Scope

仅静态 reference data、现有无状态呈现、相关测试/文档。不修改科学计算、schema、DB、LabApi、repository、preferences、backup payload、Settings shared hooks/native lifecycle。其他三模块序列化内容hash测试要求不变。

## 3. Starting Git / Source Identity

按附件先 STOP，发现9 modified + 1 untracked（前轮10文件）。Owner 授权后精确提交10文件为 `94d3e0f3c64e49f9c8de45a9cbcd9b7810b6767b`，随后工作区/index clean。START_HEAD 为该值；START_SOURCE_DIGEST（electrocatalysis-source-v2-lf）：`d35650a69dbf776dd280a23355ef38d9ab01e9d21f43692c93b24c9319b293e2`。没有git add . / -A。

读取真实 data/UI/reducer/Back controller/platform handler/共享Header、工程基线、初始功能报告及实际测试。原三个模块JSON SHA256：`ab36e964be4d7af815fea1b7e0346c8ac9b27ca362c0cb4c7b3d2e29e9c4f284`，新增测试强制保持。

## 4. Information Architecture

列表顺序：标曲配置方案 → 显色/检测试剂配置 → 常用电解液配方 → 环己酮肟NMR定量。新增union ID `common-electrolytes`，复用SettingsRow与reducer，不新增route/store。详情头使用原Header，Back回列表再回Settings。新数据的groups表达卡内Na/K区块，footer表达页尾低权重说明，复用现有参数行和检测试剂细分隔线；没有第四张说明卡。

## 5. Recipe Calculation Contract

V=0.500 L，purity=1，m=C×V×Mᵣ。唯一内容来源experimentReferenceData.ts，保存只读摩尔质量元数据：NaOH40.00、KOH56.11、NaNO₂69.00、NaNO₃85.00、KNO₂85.10、KNO₃101.10 g·mol⁻¹。静态质量统一两位小数/g；production没有动态质量计算或纯度换算入口。

Owner批准的修正：1 M KOH为1×0.500×56.11=28.055 g，十进制四舍五入到28.06 g，两处配方一致。测试用整数运算独立复核所有18个展示质量，避免28.055/21.275/25.275二进制浮点舍入误差；未为了匹配旧示例改变Mr。

## 6. Recipe 1

1 M MOH + 0.5 M MNO₂ / MNO₃，500 mL：Na体系NaOH20.00、NaNO₂17.25、NaNO₃21.25 g；K体系KOH28.06、KNO₂21.28、KNO₃25.28 g。

## 7. Recipe 2

0.5 M MOH + 0.5 M MNO₂ / MNO₃，500 mL：Na体系10.00/17.25/21.25 g；K体系14.03/21.28/25.28 g，组分顺序同上。

## 8. Recipe 3

1 M MOH + 0.1 M MNO₂ / MNO₃，500 mL：Na体系20.00/3.45/4.25 g；K体系28.06/4.26/5.06 g，组分顺序同上。

## 9. Purity / Preparation Notes

页尾明确氢氧化物+一种盐，NO₂⁻/NO₃⁻盐二选一，不同时加入；纯度100%，实际质量=理论质量÷纯度，98%=0.98。先以部分水溶解，NaOH/KOH放热，近室温后定容500 mL。Na/K称量换算不等同实验条件，NO₂⁻/NO₃⁻切换不代表反应条件等价。

## 10. Read-only / Persistence Boundary

无新增依赖、数据库、状态管理、偏好或备份字段。真实browser访问四模块前后对比原五表+preferences快照，覆盖records/draft/curves/templates/revisions/preferences，原时间戳不剔除。新模块也回归实际Back controller。没有人工真机验收声明。

## 11. Tests

修改前6文件84 tests PASS，67.84s；包括experimentReference/settingsPageState/settingsInformationUi/phase7eWorkflow/androidBack/uiContracts。使用已有Chromium；TEMP/TMP/npm cache及Chrome诊断日志均进程级指向项目内部。

新增数据/结构专项14 tests PASS。`npm test -- --maxWorkers=2`：73文件929 tests PASS，125.94s，21:24:41开始；包括全部原有科学/数据/Settings/browser测试，无skip或timeout调整。`npm run lint`、`npm run typecheck`、`git diff --check` PASS。新增静态质量/十进制计算/原内容hash/3主卡6子组18行/只读/Back断言；浏览器新增电解液详情Back用例、四入口及质量展示验证、320/375浅深色无溢出及数值不截断检查。

四张 `outputs/quick-reference/common-electrolytes-{light|dark}-{320|375}.png` 均已目视检查，标题自然换行、数值右对齐、Na/K分隔清楚。原固定底部导航在全页截图中处于viewport高度，实际阅读沿既有滚动方式，未改导航/布局策略。

## 12. Build Gates

`npm run build` Web PASS、`npm run build:mobile` PASS；保留既有>500kB chunk、plugin timings及Vinext route Unknown提示，不降低门槛。`npx cap sync android` PASS；随后 `android/gradlew.bat -p android assembleDebug --offline --no-daemon --stacktrace` PASS（18s，184 tasks：28 executed/156 up-to-date）。原flatDir及Gradle deprecation提示保留。

Android环境：既有JDK21/SDK/Debug key，不安装或启用新key；为遵守目录边界，将既有Gradle caches/wrapper只读源复制进`.release-work/quick-reference/gradle/`，所有新写入使用该副本，原缓存不改；Android用户目录/TEMP/TMP也仅进程级项目内部。第一次以既有Gradle可执行文件尝试构建，被沙箱阻止loopback daemon连接（Permission denied: getsockopt），失败保留；提升执行权限后用项目wrapper离线成功，未改源码/网络安全策略/门禁。

Debug产物1.0.61/vc62、debuggable=true、4,658,248 bytes，SHA256 `c364e176798eb48c74a645a3c8fdff2dac8c9c1f8902edb047e72488ef791010`。包内provenance和实际开发源码一致：source `49b658388603d61d1064500d8a93a8afc3ba78afb8014e34282c87ad67c64666`、HEAD94d3e0f、gitDirty=true。仅构建验证，不是Stable或新的人工验收包。按保留规则，验证并记录身份后清理本轮临时Debug APK及复制的可重建caches/wrapper，保留日志/身份/截图，原用户缓存及原Stable产物不动。所有工具新建目录限定本项目；不调用会建立项目外fresh checkout的安全Release脚本。

## 13. Stable Boundary

当前Local Stable保持1.0.61/vc62，exact APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。outputs/releases、outputs/apk、authority、package/lock/appMeta、安全/签名政策97文件路径与hash起终点复核一致。不tag/push/promotion，offline recovery仍DEFERRED/PENDING/NOT VERIFIED，不宣称public/immutable readiness。

## 14. Final Git / Source Identity

当前开发source（electrocatalysis-source-v2-lf）：`49b658388603d61d1064500d8a93a8afc3ba78afb8014e34282c87ad67c64666`。HEAD保持START_HEAD。本轮未自动提交新增修改；9 modified + 1 untracked报告，index空。用户本轮明确授权的10文件旧修改提交已在开工前完成，未混入本轮功能。开发source不是冻结Stable provenance。

## 15. Final Verdict

COMMON ELECTROLYTE QUICK REFERENCE PASS。

- REFERENCE INDEX：4 MODULES / VERIFIED（owner保留NMR合并要求，覆盖附件旧5模块）。
- DEFAULT VOLUME：500 mL；DEFAULT PURITY：100%。
- Na/K、NO₂⁻/NO₃⁻ RECIPES：VERIFIED，包括owner批准的28.06 g修正。
- READ-ONLY / NO PERSISTENCE / BACK / RESPONSIVE：VERIFIED。
- FULL TEST / LINT / TYPECHECK / DIFF-CHECK / WEB / MOBILE / ANDROID DEBUG BUILD：PASS。
- STABLE：UNCHANGED。
- NEXT：OWNER UI / CONTENT REVIEW；不自动添加体积/纯度切换、自定义配方或发布APK。

## 16. Owner Acceptance / Closeout — 2026-10-16

- Owner UI / Content Review：PASS（用户明确“人工验收通过”）。对应最新Debug SHA256 `73d651535c1a1ffd29f42e1df7e2f3f5f621d9706b8fcf225183d107f99924ac`，1.0.61/vc62、debuggable=true；仅记录所述UI/内容验收，不补造覆盖安装/数据迁移步骤、不晋升Stable。原包及交付时PENDING receipt/provenance保持历史原字节。
- Scope：起点94d3e0f，10 modified + 1 untracked；比第14节多出的CSS/UI/test为Owner后续确认的NH₃ A/B/C留白，不是未知变更。逐文件核对后精确提交11文件，无版本/依赖/政策变更。
- Automated evidence：929项全量PASS在留白调整前；调整后15项定向data/browser及eslint/diff-check PASS，最终交付前typecheck/mobile/sync/Android Debug PASS（48s）。本轮未改源码，不重复full/build，不生成新APK；配方/4入口、签名、包hash只读复核通过。
- Final source-bearing commit：`35fc20e0d6a8897a67e2cbe01438d5e97014ffeb`（feat: complete experiment quick reference updates）。
- Final Source Digest：`21878eaa1a00f8b816c169715f899a0feddfaa6c218bc8b4aff516706001586a`（electrocatalysis-source-v2-lf，提交后实读，与验收APK源码一致）。
- Worktree / Index：CLEAN（上方功能提交后实读）。本段为随后独立docs-only收尾；其实际commit可用 `git log -1 --format=%H -- docs/EXPERIMENT_QUICK_REFERENCE_COMMON_ELECTROLYTE_RECIPES_REPORT.md` 查询，不预填未来SHA；完成后再次核验clean。
- Stable：UNCHANGED，103个受保护文件逐路径/hash一致。Local Stable仍1.0.61/vc62 / `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，与验收Debug区分。Offline recovery仍PENDING/NOT VERIFIED；无Release/RC/版本/签名/Stable、tag或push。
- COMMON ELECTROLYTE QUICK REFERENCE CLOSEOUT PASS / COMPLETE；第10/14/15节保留原阶段历史状态。Next：NORMAL FEATURE / UI DEVELOPMENT，当前停止。
