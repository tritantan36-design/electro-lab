# A10-1 Settings Home Presentation Extraction

2026-10-09 — **PASS / IMPLEMENTED / NO RELEASE WORK**。Owner直接授权“执行 A10-1”；本轮只落实既有架构计划的第一步，完成后停止。

## Scope and ownership

- 新增 `src/ui/settings/SettingsHomeSections.tsx`：只渲染原四组、七个入口，复用原 SettingsRow 与图标。接受原导航回调，不读 LabApi，不持有状态、hook、数据库或业务操作。
- `SettingsPageContent.tsx` 仅替换首页分组 JSX 并调整 import。原 header、class、文案、图标尺寸、入口顺序和视觉结构保持不变。
- 原 openSection/openCurveManager、reducer、Calculate managementContext、Back 注册、modal owners、编辑器及备份恢复协调全部保持原位。没有新增 router/store/repository，没有反向导入父组件。
- 新增真实浏览器测试，逐一打开反应模板、标准曲线、电解液母版、数据管理、高级设置、诊断信息、应用信息并返回设置首页；前后曲线和实验记录快照相同。

## Verification actually executed

| Gate | Actual result |
| --- | --- |
| Targeted settingsPageState/settingsInformationUi/phase7eProduct/phase7eWorkflow/calculateManagementWorkflow/androidBack/settingsTemplateDefaults | 7 files / 87 tests PASS, exit 0 |
| Full `npm test -- --maxWorkers=2` | 71 files / 886 tests PASS, exit 0; 78.14 s |
| `npm run lint` | PASS, exit 0 |
| `npm run typecheck` | PASS, exit 0 |
| `git diff --check` and exact staged `git diff --cached --check` | PASS |

新增测试名称：`A10-1 home entries retain their destinations and Back returns without mutating curves or records`。Calculate管理快捷入口与草稿返回、Back控制器及既有标曲/模板工作流回归全部保留，未 skip/only、放宽断言或修改测试超时。

本次是纯首页展示提取，未改变 shared hooks、routing logic、application/repository/backup 或生命周期所有权，按计划不触发 build/build:mobile/android:debug 强制门；本轮没有运行这些构建，没有生成或验收新 APK。主机浏览器及 Back 自动测试不是新一轮 Android 真机验收。

## Source and immutable release boundary

开始时 clean HEAD：`ef0c747bf440e8618699badb0b99e1859eda0017`。

开始时 source digest：`8bfb1556151e1db75c8881d56bef97fb93d901b21ede24f5e95ca144ad3d8316`。

实现后 source digest：`f41c061c40538bcf3f3dd66f517439061a6a46eca1ce6f0b1976cee2a8b92909`，格式 `electrocatalysis-source-v2-lf`；文档不参与该摘要。源码变化是开发变更，不覆盖冻结 Stable 的包内来源。

受保护快照逐文件核对：125 份文件，0 改变，包含 releases/apk 交付、authority、package/lock、签名与安全治理关键文件。当前版本仍 1.0.61 / vc62；科学计算、schema、持久化、依赖、CSS、签名和治理未改。

当前 Local Stable APK SHA256：`37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。

Stable archive：`outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`。

Manifest SHA256：`0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`。Canonical authority及交付镜像原字节均保持；authority SHA256为 `12a3aa71dd5f2e7856eb09aed9681b4182df03e3715c630d0846dd493468b043`。冻结 executable commit仍 `5b26010ceef4f13f4dc0297c3230c26a59533d3d`，冻结 source仍 `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`。

## Commit and stopping point

精确提交仅六文件：上述两个生产组件、phase7eWorkflow.test.ts、本报告、CURRENT_DOCUMENTATION_INDEX.md、POST_1_0_61_ARCHITECTURE_PLAN.md。提交名 `refactor: extract settings home presentation`；提交身份由 Git 历史及最终 handoff 给出，避免报告自引用 SHA。

A10-1完成；A10整体仍 OPEN，A10-2a及后续阶段未执行，需要另行授权。未 tag/push/Release/Stable promotion。Offline recovery继续 DEFERRED / PENDING / NOT VERIFIED；不因此宣称 public / immutable distribution readiness。历史报告不回写。
