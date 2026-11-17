# 测试截图输出隔离修复 — 2026-10-26

**SCREENSHOT OUTPUT ISOLATION FIX PASS**。本轮仅修复测试截图及配套布局测量产物的输出，不修改产品、科学计算、数据库/schema、UI、依赖、版本、安全/签名策略。**此前1张截图的原字节未恢复仍为RETENTION FAIL，本修复不能代替原件恢复。**

## 根因及最小修改

三组测试仍直接写固定`outputs/*.png`、`outputs/quick-reference/*.png`、`outputs/phase8b-ui/*.png`或历史`visual-current`目录。Playwright写入同名文件不会自动保留旧版本；前轮由完整验证实际触发覆盖，见[清理与保留偏差报告](PROJECT_CLEANUP_CONFIRMATION_2026_10_26.md)。

本轮仅修改5份tracked测试/证据文件：

| 文件 | 修改边界 |
| --- | --- |
| `scripts/browser-evidence.mjs` | 沿用现有mkdtemp独立run目录、原字节manifest及状态；新增内存捕获→原子`wx`写入，拒绝同名覆盖；支持受限于项目outputs的自定义父目录并复核路径各级identity |
| `src/tests/phase7eWorkflow.test.ts` | 15处固定路径截图改为本套件独立run；页面操作/断言/矩阵不变 |
| `src/tests/calculateManagementWorkflow.test.ts` | 2处固定路径截图改为独立run；原浏览器诊断保留 |
| `src/tests/calibrationBehaviorContract.test.ts` | 1处截图和配套测量JSON迁入同一run；P4_VISUAL_DIR保留为父目录，不再覆写其根文件 |
| `src/tests/browserEvidence.test.ts` | 保留原6项测试，新增6项防覆盖、失败/中断和路径替换回归 |

新增的捕获接口先检查run归属/文件名，截图不传磁盘path而返回内存数据，再复核归属并通过`wx`独占创建保存。并发同名写入只允许一份成功，不靠“先判断不存在”代替原子拒绝覆盖。

beforeAll在启动浏览器前创建run；失败时保留FAILED状态，突然中断仍为IN_PROGRESS而没有虚假完成manifest；afterAll关闭资源后封存并验证原字节hash。原先已经隔离的材料对比套件不改源码，纳入兼容回归。

## 新输出规则

- `outputs/test-evidence/phase7e-workflow/run-<唯一ID>/`
- `outputs/test-evidence/calculate-management/run-<唯一ID>/`
- `outputs/test-evidence/calibration-contract/run-<唯一ID>/`
- 指定P4_VISUAL_DIR时：`<P4_VISUAL_DIR>/calibration-contract/run-<唯一ID>/`；父目录只能位于本项目outputs内。

每个run包含RUN.json、PNG/必要测量JSON及MANIFEST.json。日志输出实际run路径和manifest SHA256；不创建覆盖式LATEST镜像。新截图优先使用`captureBrowserEvidence(run, name, () => page.screenshot(options))`，options不含path。既有`browserEvidencePath`默认调用保持兼容；禁止重新引入固定旧输出路径。

## 行为保护及真实验证

对三组修改套件以TypeScript AST逐条比较原有matcher完整文本：Calculate85处、Calibration67处、Phase7E288处，合计 **440处原断言保留**；仅各新增1处manifest验证。原并发maxWorkers=2、既有超时、测试名称、输入/主题/尺寸/业务操作不变；没有删除或放宽测试。

| 验证 | 实际结果 |
| --- | --- |
| 证据隔离单元测试 | 12/12 PASS，含6项新增回归 |
| 5文件定向回归（含材料对比旧调用） | 98/98 PASS |
| P4自定义输出父目录真实浏览器回归 | 21/21 PASS，48张PNG进入独立子目录，父目录哨兵原hash不变 |
| 完整npm test | **101文件 / 1300测试全部PASS**，原1294项加6项新回归 |
| lint | exit0，0错误/1条原有警告：旧10月25日审计辅助check-evidence.mjs未使用变量root；本轮未改旧脚本消警 |
| typecheck、git diff --check | PASS |

新增回归实际覆盖：连续两次同名截图而旧哨兵/首轮原hash不变；同run并发冲突及再次捕获被拒绝；捕获失败不伪造PNG或PASS；自定义父目录隔离与越界拒绝；异步捕获期间目录被替换拒绝写入；子进程中断不生成虚假完成manifest。

定向、custom、full、lint、typecheck五步均通过现有npm运行隔离机制留存原始日志并校验归档hash。验证产生9份新运行归档、**330张真实PNG**，逐份检查PNG签名和manifest；默认迁移三套件每轮分别为32/6/48张，材料对比既有调用每轮55张，自定义父目录另48张。

## 历史与发布保护

执行前对全部既有outputs文件和tracked输入建立7,102项当前字节基线，并提前独立备份1,984份旧PNG/相关布局数据。每轮后逐项核验，**7,102项全部原字节不变，原始备份hash均一致**；不仅依赖测试本身PASS来推断没有覆盖。

既有23份默认运行归档仍可按原API验证，18份COMPLETED、5份FAILED状态不变。未把旧失败改成通过，也未删除旧目录或恢复记录。

- 102项发布保护文件hash未变。
- 全部16份APKhash未变，两版Stable实际原生签名/manifest/inventory/验收/provenance校验PASS。
- Current Local Stable仍 **1.0.63 / vc64 / 6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130**；Previous仍1.0.62 / vc63。
- 未修改authority、镜像、版本或原APK provenance，未构建/重签/晋升、未tag/push/公开分发。
- 以前未恢复的`outputs/insights-expanded-ui-light-320.png`，原expected `4347c07c2b94925880a283568d4223817ebb6b249379a18c763185b9c84ca104`仍未找回；当前已知新图`809945c05cfa2a1d648def4a4ebb5ae3449221b32e23d5685e1fe3cd609759de`在本轮也未变化。这里的“未变化”只是相对修复开始时，不代表原件恢复，不追改原RETENTION FAIL。
- 原2份2107 bytes日志RETENTION FAIL、17条历史二进制缺件、远程Linux CI及Offline Recovery PENDING / NOT VERIFIED均不变。

当前未提交工程source digest为 `22bfba2924238e87dbe6c724b6a89d1830037e0f55fe2df2627fdbe397716bd9`，因为测试/证据脚本属于工程摘要输入；这不替换原Stable构建source `9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`，也不是新Release/真机认证。

## 证据和Git边界

[独立证据目录](../outputs/audits/screenshot-isolation-20261026/)保留BEFORE.json、prerun-originals/、ASSERTION_PRESERVATION.json、各步原始log/RESULT、INTEGRITY_*.json、VALIDATION_PASS.json及DELIVERY_VERIFICATION.json。截图run自身另有独立manifest，原始npm日志位于各RESULT记录的受管归档。

本轮新增本报告，不改前五份未跟踪清理文档。Git HEAD、index、refs和worktree登记不变；5份tracked测试/机制文件有未提交修改，加本报告共6份未跟踪文档。**未执行Git提交，不声称工作区clean。**没有继续清理目录或丢弃旧原始证据。
