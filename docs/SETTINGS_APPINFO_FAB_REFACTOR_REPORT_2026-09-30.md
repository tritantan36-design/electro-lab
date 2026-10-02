# 设置、应用信息与计算快捷按钮重构报告

日期：2026-09-30。项目：`D:\GPT\projects\electrocatalysis-lab`。

## 1. 高级设置

- 删除不可配置的“数据显示”行。
- 按“显示 / 默认参数 / 界面与恢复”分组，保留主题切换。
- 安装入口仅在 Web/PWA 安装事件可用且尚未安装时显示，Android/Capacitor 原生环境隐藏。安装事件、prompt 与主题循环逻辑未修改。
- 默认参数行仅显示当前反应简称，点击继续打开原有恢复确认；影响范围说明仍保留在确认 Sheet。
- 重置界面偏好移至底部，继续调用原命令，不修改实验、曲线、草稿或业务参数。

## 2. 应用信息与诊断信息

- 应用信息只保留版本、数据存储、更新说明、开源许可四项。版本显示 `APP_VERSION · APP_VERSION_CODE`，未硬编码或升级版本。
- 移除重复 App 介绍、版本行的 Build ID、构建信息、运行状态及额外计算说明。
- 设置首页新增独立诊断信息入口，默认不展开；不在高级设置正文中铺开技术信息。
- 诊断页读取已有应用版本、versionCode、Build ID、Git commit、dirty/clean、构建时间、氨/肟计算版本、记录 Schema、Dexie 数据库版本、本机存储、平台和网络状态。没有新增或模拟诊断数据源。
- 更新说明与开源许可保持原来的说明展示方式，没有引入外部跳转或新的业务操作。

## 3. FAB

- 原 `Plus` 换为底部导航同款 `Calculator`，图标25px，accessible label“返回计算”。
- 视觉直径及实际点击目标由62px改为54px，缩小约12.9%，仍大于48px；保持青绿色，阴影减轻。
- 只显示在设置二级/深层页面，包括高级设置、应用信息、诊断信息、模板与标曲管理及其详情。计算、记录、洞察和设置首页不显示重复入口。
- 点击仅调用原 `setTab("calculate")`，不新增实验、清空草稿或更改当前反应。
- 底部位置保持导航高度+24px+安全区，取native/env安全区最大值。深层页补充底部滚动留白，允许最后条目滚离悬浮按钮。

## 4. 修改文件

| 路径（项目根目录下） | 目的及核心变化 |
| --- | --- |
| `src/ui/settings/SettingsPageContent.tsx` | 重组高级设置、简化应用信息、新增诊断子页，报告当前是否处于深层设置页 |
| `src/hooks/useSettingsPageState.ts` | 增加diagnostics页面状态，不增加业务写入 |
| `src/app/ElectroCatalysisApp.tsx` | 计算器FAB图标/语义及显示范围；保持快速切换计算页 |
| `app/globals.css` | 54px按钮、减轻阴影、安全区和内容避让留白 |
| `src/tests/settingsInformationUi.test.tsx` | 7项UI渲染/源码契约回归：分组、安装环境、四项应用信息、诊断字段、入口、导航语义、尺寸与安全区 |
| `docs/ui/SETTINGS_PAGE_SPEC.md` | 同步设置、诊断和FAB的冻结规格 |
| `docs/SETTINGS_APPINFO_FAB_REFACTOR_REPORT_2026-09-30.md` | 本报告 |

## 5. 实际验证

| 命令 | 结果 |
| --- | --- |
| `npm test` | PASS：39个测试文件，329项测试 |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `git diff --check` | PASS，无空白错误 |

构建仍有既有大于500kB资源包提示，Web构建另有vinext路由静态分类提示，均未阻塞。Git输出LF/CRLF提示但退出码0。

本轮完成自动验证，未进行浏览器点击验收或Android真机验收；未构建APK。版本号、Build ID生成、Git采集、默认参数值、计算逻辑、IndexedDB和数据库/backup schema未修改。

## 6. Git

未commit，未push。保留工作区原有改动。
