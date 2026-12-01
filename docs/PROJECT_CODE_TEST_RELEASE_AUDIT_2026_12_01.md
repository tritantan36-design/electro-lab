# 产品代码、测试与发布晋升审计

审计日期 2026-12-01。审计提交 `507c848ad64a4421a022c8f5b6d0177ebfc82edc`，开始时 main 与 origin/main 一致，工作区及 index clean。本轮进行审计和报告编写。

## 总体结论

当前产品具备分层结构、真实数据库事务回归、历史记录兼容、科研资格统一判定和独立发布验证。最近的 exact RC 已通过主工作区、隔离候选、独立检出的完整门禁。本次没有发现足以确认科学公式错误、备份事务破坏或 Stable authority 被污染的新证据。

已复现一个直接影响下一轮候选准备的诊断阻塞。另有安全结果表达、日志归档覆盖、部署入口、文档与验证编排方面的改进项。不能将所有测试通过解释为全部平台和发布路径均已验收。

当前 Local Stable 为 1.0.63 / vc64，SHA256 `6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`。1.0.64 / vc65 为待真机验收 Release RC，SHA256 `136911db6b98089d81b785e9b86d3f77a7139700e86c6052b244fa6a8df9d5ca`。Offline Recovery 继续 PENDING / NOT VERIFIED。

## 范围与证据

抽查了 application、repository、compatibility、calculations、experiments/insights/export、viewmodels/UI、测试配置、GitHub workflow、npm 日志、安全审计、manifest、冻结验证、交付 generation 和 lifecycle 晋升代码。产品文件采用风险导向抽样，未逐行形式化证明全部源码。

本轮实际执行如下检查。

| 检查 | 实测结果 |
| --- | --- |
| 科研资格、Dexie事务、历史/当前安全例外等定向回归 | 5 文件、116 项通过 |
| releaseProfiles、releaseLifecycle、releaseGovernance、npmLogRetention | 4 文件、117 项通过 |
| 根完整、根生产、Drizzle完整、Drizzle生产 npm 审计 | 全部 exit 0、零发现，NORMAL PASS，例外未应用 |
| new-candidate doctor，目标 1.0.64/vc65 | FAIL，current-security-identity 报依赖图改变 |
| Git | 开始时 clean，HEAD 与 origin/main 一致 |

首次定向命令还列入不存在的 releaseDoctor.test.ts，Vitest 只执行了另外五个实际文件。随后已明确执行真实的 releaseProfiles.test.ts。116 项结果不包含不存在的测试文件。

原始证据位于 [本轮证据目录](../outputs/audits/code-test-release-20261201/)，包含 TARGETED.log、RELEASE_TESTS.log、SECURITY.log、CANDIDATE_DOCTOR.log 及 PROTECTED_CHECK.json。已重验103项非交付索引保护路径，零变化；排除的三项索引是上一轮已授权RC归集更新项，本轮没有改写。Stable及RC实际APK哈希与其冻结身份一致。本轮未重跑完整Release，以同一HEAD已有完整结果为最近完整验证依据。

最近完整门禁沿用同一源码提交的原始结果，三份完整运行各 104 文件、1321 项通过，包含 lint、typecheck、Web、Mobile、Android Debug、diff 和实时安全审计。本轮没有再次构建 APK，也没有把上述历史完整结果改写成本轮执行。

[本轮原始证据](../outputs/audits/project-20261201/) · [完整RC报告](../outputs/rc-1.0.64-vc65-final-20261130/TOOLCHAIN_MIGRATION_AND_RC_REPORT.md) · [完整APK门禁](../outputs/rc-1.0.64-vc65-final-20261130/ARTIFACT_FULL.log)

## 发现与建议

### A01　P1　候选诊断强制套用已不适用的例外依赖图

定位 `scripts/release-doctor.mjs:50`。new-candidate 模式无条件调用 approvedException 和 patchIdentity。后者绑定旧 Vinext/ESLint 依赖图，当前正常升级后的树触发 `Patch identity/dependency graph changed`。本轮以真实 CLI 复现，同时实时四审计均正常。

正式 `checkSecurityExceptions` 在零发现时直接返回 NORMAL PASS，doctor 与发布 gate 的适用性判断不一致。严格拒绝为改变的依赖图颁发旧例外是正确行为，错误在于诊断把例外资格当成所有候选的先决条件。

建议 doctor 保持只读、离线诊断性质，分别表达政策文件完整性、例外是否适用、实时审计尚未执行。图不匹配不等同于候选依赖不安全，正式发布仍必须通过实时审计。新增 doctor 顶层行为测试，覆盖零发现新图、原例外图、撤销/篡改政策、不可读安装树和网络未验证状态。不得改变批准哈希或让 doctor 冒充正式安全 PASS。

### A02　P2　非 Stable 完整检查的顶层 ok 可能掩盖安全失败

定位 `scripts/release-preflight.mjs:90`。只有 stable 模式会把 securityGovernance.ok=false 加入 errors，非 Stable --full 的顶层 ok 与退出码主要取决于工程门。本轮当前审计为零，没有触发此故障；此项来自明确控制流。

调用方若只检查 exit code/ok，会把工程通过理解为完整发布通过。既有 RC 归集脚本额外检查嵌套 securityGovernance，当前 APK 验证没有因此绕过安全。

建议明确区分工程诊断命令与候选认证命令，至少输出独立 engineeringOk/securityOk/artifactCertified，并为候选模式规定安全失败必须非零。保留普通开发允许查看工程结果的能力。回归覆盖根审计非零、工具链审计失败、网络错误及正常零发现，测试顶层状态和退出码。

### A03　P2　部分安全/CI命令绕过永久 npm 原日志归档

定位 `scripts/check-security-exceptions.mjs:13,38–75` 和 `.github/workflows/quality.yml`。安全脚本通过裸 npm audit 和 npm ci 启动，fresh 安全工作区 finally 移除。现行代码保留 stdout/stderr、审计JSON和补丁receipt，未显式把 fresh npm 调试原日志归档后校验，再批准清理。CI 同样使用裸 npm，未配置失败证据上传。

`scripts/npm-run.mjs` 已有按轮隔离、原字节归档和hash校验，117项相关体系回归本轮通过。覆盖缺口在调用入口，不能据此断言所有旧日志已丢失，也不能宣称所有 npm 执行均永久保留。

建议仅对要求保留证据的安全/候选/CI入口接入现有包装器或同一归档API。删除 fresh 工作区前必须成功验证归档，归档失败保留现场并失败。加入失败、中断、网络错误和归档失败阻止清理的集成测试。旧两份2107 bytes缺件继续 RETENTION FAIL，旧receipt保持原样。

### A04　P2　正式默认 start 与实际 Worker 部署契约不一致

package.json 的 start 经 run-project-command 调用 vinext start。最近迁移记录显示独立 Node 入口遇到 cloudflare: 导入，独立 OG Node 诊断也遇到动态 fs require 限制。实际生产 Worker 的浏览器回归通过。

此为已记录兼容边界，本轮未重新启动服务器。建议明确支持的部署目标，将常用生产预览指向受支持 Worker，并增加启动、客户端资源、路由和离线烟雾验证。若确实要求独立 Node 部署，应另设兼容任务。仅 HTTP 200 不能作为客户端可用的验收。

### A05　P2　当前工程文档入口落后于已推送源码

CURRENT_ENGINEERING_BASELINE.md 和 CURRENT_DOCUMENTATION_INDEX.md 保留大量逐轮状态，主要入口仍集中于 1.0.63 与旧条件例外。最新 1.0.64 零发现RC报告位于 outputs，未进入这些当前入口。新成员容易采用已过时的命令或认为升级仍受旧漏洞阻塞。

建议新增当前源码/最新验证/候选/Stable/待验事项五项简洁摘要并链接独立报告。旧阶段报告及历史FAIL保留原字节。文档回归检查当前入口能到达新RC、Stable身份不混淆、历史快照仍可访问。不要重写旧报告中的版本、SHA和结论。

### A06　P2　验证通过不覆盖远程CI及新包真机

GitHub workflow 已配置测试、lint、typecheck、Web/Mobile和元数据检查；最后一步 release:check 未带 --full，不能单独代表完整安全审计或 Android Release。此项是覆盖范围差异，不能据此断言远程CI失败。

建议普通CI增加独立安全结果与失败证据上传，发布仍执行本地签名/Android及exact验收。确认新推送对应的远程Linux运行状态后，才声明跨平台通过。1.0.64 新包需要绑定其exact SHA的人工验收，旧Debug或旧Stable验收不能替代。

### A07　P3　大型组件与记录缓存形成维护约束

本轮按非空行统计，CalculatePage约1080行、useElectroLab约803行、InsightsPage约619行。UI、表单联动和保存入口集中，后续局部改动容易扩大回归面。scientificValidity 与 recordDerivation 的 WeakMap 以对象身份缓存，依赖一轮选择器内记录不可原地修改。

尚未发现原地修改导致错误缓存的实际调用，故缓存问题仅为维护风险。建议先补不可变输入契约和聚焦回归，再随相关功能按可见子块机械拆分。保持一个保存应用入口、统一科研资格入口和现有类型边界，避免为缩短行数增加跨层抽象。

### A08　P3　过期override与无边界lint扩大工具链认知成本

package.json 仍含 miniflare@4.20260722.1 的 scoped sharp override，当前迁移树使用 miniflare 5。该规则在当前树没有实际作用。lint 扫描整个仓库，最近完整门禁扫描到历史 outputs 审计脚本的未使用变量警告。

建议通过锁文件可达性报告标记无效override，独立最小提交删除确认未命中的规则并复跑审计。Lint明确覆盖受维护源码、脚本和测试，证据文件另做格式/hash/链接检查。不能通过忽略维护脚本来消除真实问题，也不必为通过Lint重写历史证据。

## 产品和数据路径的审计判断

记录与初始revision在同一Dexie事务保存；修改与恢复也有事务边界。真实indexeddb-revisions包含中途恢复失败回滚五表、记录与revision写失败回滚、并发写入等测试。本轮重新执行相关文件通过。仍需真实设备验证浏览器/Android存储故障边界。

科学资格集中于 scientificValidity，按各指标资格返回 FE、产率、j、jp。严格100%阈值及历史单位/标曲范围等有显式测试。不能为了便利把所有异常记录统一排除或自动改写旧结果。没有本轮发现支持重写科学计算。

XLSX以永久ID区分独立电解，排序后整组平行相邻，通道原始值和保存结果分别取源。没有发现本次代码重新引入条件合并。导出真实回读覆盖沿用上一轮完整结果，本轮未重复执行整个导出测试文件。

晋升通过exact acceptance、manifest和inventory hash、原包来源、当前安全覆盖、计划/guard/journal及generation发布实现；有故障恢复回归。建议保留这些保护。减少开发阻塞应从适用条件和调用编排入手，不能删除验收、事务回滚、签名或hash检查。

## 修复执行计划

| 阶段 | 范围与顺序 | 验收条件 |
| --- | --- | --- |
| 1 | A01及其顶层诊断回归，先修复明确误阻塞 | 零发现新图可进入后续正式校验；旧例外图改变仍拒绝借用旧例外；保留政策hash |
| 2 | A02命令结果契约及A03证据入口 | 候选安全失败非零；失败/中断原日志归档hash通过；归档失败保留现场；旧缺件状态不改 |
| 3 | A04支持的Worker预览及A06 CI可观测性 | 浏览器实际启动/资源/路由通过；CI真实run可追溯；失败产物完整；不把CI认作签名认证 |
| 4 | A05当前入口和A08维护范围 | 当前入口与HEAD/RC/Stable角色一致；历史文档不改写；override清理前后依赖语义和安全结果可比 |
| 5 | A07随功能演进的机械提取 | 提取前后保存/恢复/筛选/图表行为一致；无计算/schema变化；相关与全量回归通过 |

阶段1–4可分别形成精确提交。每阶段先定向验证，触及工具链/发布命令的最终候选再从干净提交做独立安装、完整验证。当前冻结APK只做原字节验证，修改验证工具不能宣称其来自新源码。新产品或构建源码若进入后续RC，需要重新构建、重新绑定来源和对应真机验收。Stable晋升仍由Owner另行授权。

本报告不授权清理目录、删除历史依赖/证据、降低安全要求、修改签名或推送新提交。本轮留下报告和原始审计证据，产品与治理源码未修改。没有虚构耗时、磁盘或维护效率收益。
