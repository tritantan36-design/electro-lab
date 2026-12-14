<p align="center"><img src="public/icon-192.png" width="84" alt="Electrocatalysis Lab"></p>
<h1 align="center">Electrocatalysis Lab</h1>
<p align="center"><strong>电催化实验记录与计算 App</strong><br>Offline-first experiment tracking and analysis for electrocatalysis</p>
<p align="center"><a href="README.md">中文</a> · <a href="README.en.md">English</a> · <a href="docs/USER_GUIDE.md">用户使用手册</a></p>
<p align="center"><code>Local Stable 1.0.65 · vc66</code> <code>Android</code> <code>Web / PWA</code> <code>TypeScript</code> <code>React + Capacitor</code></p>

从吸光度或 NMR 相对积分计算法拉第效率（FE）和产率，按电位比较材料表现。实验记录保存在本机，核心计算离线可用。当前稳定版已完成本地验收，GitHub Releases 暂无公开 APK。

## 应用界面展示

> 以下为基于实际 App 界面制作的脱敏演示图。材料名称、实验条件、检测值及统计结果均为界面演示数据，不代表真实科研结果。四个页面共用同一组 6 条合成实验。

<table>
<tr><th width="25%">实验计算</th><th width="25%">实验记录</th><th width="25%">数据洞察</th><th width="25%">设置</th></tr>
<tr>
<td><a href="docs/images/screenshots/calculate.png"><img src="docs/images/screenshots/calculate.png" width="200" alt="实验计算 · 定量峰与脉冲条件"></a></td>
<td><a href="docs/images/screenshots/records.png"><img src="docs/images/screenshots/records.png" width="200" alt="实验记录 · 独立实验与 FE"></a></td>
<td><a href="docs/images/screenshots/insights.png"><img src="docs/images/screenshots/insights.png" width="200" alt="数据洞察 · 材料 FE 排名"></a></td>
<td><a href="docs/images/screenshots/settings.png"><img src="docs/images/screenshots/settings.png" width="200" alt="设置 · 模板、标曲和数据管理"></a></td>
</tr>
</table>

## 为什么开发这个工具

日常电催化实验通常需要在电化学工作站、光谱或核磁软件、Excel 和绘图工具之间反复切换。同一材料的不同电位、电解液以及脉冲条件也容易因人工整理而混淆。

Electrocatalysis Lab 将重复计算与记录整理集中到手机或浏览器，保留实际检测值、计算条件及结果来源，减少重复录入，并为后续数据复核和绘图提供统一入口。

> 本项目源于实际电催化实验的数据处理需求，重点服务于硝酸根/亚硝酸根还原制氨和电合成环己酮肟研究。它是实验计算与记录工具，不直接控制电化学工作站，也不替代原始仪器数据、实验室质量控制或科研人员对结果的判断。

## 支持的反应与检测方式

| 反应体系 | 主产物 | 定量方式 | 电子转移数 n |
| --- | --- | --- | ---: |
| NO₃⁻ → NH₃ | 氨 | 吸光度 / 标准曲线 | 8 |
| NO₂⁻ → NH₃ | 氨 | 吸光度 / 标准曲线 | 6 |
| NO₃⁻ → 环己酮肟 | 环己酮肟 | NMR 相对积分 / 标准曲线 | 6 |
| NO₂⁻ → 环己酮肟 | 环己酮肟 | NMR 相对积分 / 标准曲线 | 4 |

- 制氨体系支持标准曲线浓度换算及稀释修正；硝酸根制氨可按需增加亚硝酸根副产物检测（n = 2）。
- 制肟体系支持 1.35 ppm 与 1.95 ppm 两种可选核磁定量峰，并按所选峰位读取对应的标准曲线；可按需记录附加氨检测。
- 默认标曲仅作为预设参数，实际使用时应按照自己的检测方法、浓度单位及标定结果配置，不应将预设曲线直接视为通用标曲。

## 核心功能

应用由四个主要页面组成：

| 页面 | 功能 |
| --- | --- |
| **计算** | 录入实验条件、检测数据和脉冲参数，实时计算 FE、产率与电流密度等指标 |
| **记录** | 搜索、筛选、查看实验详情、修订历史、派生新实验、删除与恢复 |
| **洞察** | 单材料分析、多材料性能比较、电位与电解液条件比较、平行实验统计 |
| **设置** | 标准曲线、反应模板、电解液模板、主题、导入导出及备份恢复 |

### 1. 实验计算与连续录入

- 根据实验电位、实际电解时长、累计电荷量、电解液体积、电极面积及检测数据进行计算。
- 支持恒时间和恒库伦实验的连续录入。保存后可继承材料名称、电解液、测试备注、对应的时间或电荷量以及其他公共条件，同时清空新实验需要重新测量的字段。
- 支持检测平行录入，并将同一电解实验的多次检测与独立重复电解实验分别处理。
- 支持标准曲线和反应参数选择，并保留实际计算所使用的参数快照。

核心计算关系包括法拉第效率 `FE = n × F × N / Q × 100%`（N 为产物物质的量）、单位时间和面积的产率、电流密度及产物分电流密度。具体公式、浓度基准及单位见 [科学公式说明](docs/formulas.md)，不同产物的产率单位并不完全相同。

### 2. 脉冲电解实验

脉冲电解可在测试备注中启用，无需改变普通实验的主页面录入流程。

| 参数 | 说明 |
| --- | --- |
| 还原电位 | 与主测试电位同步 |
| 还原阶段时间 | 还原电位的设定持续时间 |
| 氧化电位 | 第二阶段设定电位，可为正、零或负值 |
| 第二阶段时间 | 第二阶段的设定持续时间 |

- 自动计算设定周期与还原阶段占空比；详情展示按参数绘制的理想电位波形（不是仪器实测曲线）。
- 最近三条备注与脉冲配置可快速复用；结构化参数与自由实验备注分别保存。
- 推荐实验文件名自动包含 Pulse 标识，方便与仪器原始文件对应。
- 连续实验可保留脉冲时长及第二阶段电位，待输入新测试电位后同步新的还原电位。
- 脉冲实验的 Q 应填写累计阴极还原电荷量的绝对值，测试时间填写包含两阶段在内的实际实验总时长；不会按占空比再次修正 Q。

<details>
<summary>查看演示实验的理想设定波形（非实测曲线）</summary>

<img src="docs/images/screenshots/pulse.png" width="340" alt="合成示例的还原段和恢复段，周期 75 秒，还原占空比 80%">

</details>

### 3. 实验记录与数据质量

- 每条独立实验保留实验身份、输入条件、检测值、计算结果以及适用的参数和版本快照。
- 支持实验详情、历史修订、来源追溯、派生草稿、软删除及恢复。
- 检查标曲范围、异常 FE、总 FE 超限及平行实验偏差等问题；异常提示用于提醒人工核查，不自动归一化 FE 或篡改检测数据。
- 完整条件分组考虑材料、反应、电位与参比、电解液、实验终止条件等既有维度；有效的结构化脉冲记录还纳入完整四参数，不限 MC 前缀，避免不同脉冲策略被误判为同条件重复。
- 历史自由文字备注不自动推断为结构化脉冲参数；缺失或不可信的配置不能冒充已知的同条件实验。

### 4. 数据洞察与材料对比

数据洞察以材料和真实保存的实验条件为基础，支持：

- 数据概览：最高 FE、最佳平均 FE、最高产率、实验数量及平行实验组等指标。
- 单材料不同电位下的性能分析，以及电解液条件比较。
- 多材料性能比较与条件内 Mean FE 统计，可回到对应的实验详情核查数据来源。
- 对名称为 MC 或以 MC 加空白开头的单个材料，在存在可比较条件时展示脉冲参数对比；沿用简洁的同电位最佳 Mean FE 列表。

**最高单次 FE 与最佳条件 Mean FE 是不同指标。** 最佳条件排名用于快速查看已取得的性能，不代表严格控制其他变量后的因果结论。独立重复实验与同一次实验中的重复检测也不可混为一谈。

### 5. 标准曲线与实验模板

支持氨、亚硝酸根和环己酮肟相关标准曲线管理，包括手动设置斜率/截距、标准点线性拟合、R² 和残差检查、曲线版本及默认曲线选择。

新实验可引用适用标曲，历史记录保留已保存的结果与实际参数，不会因为修改当前默认标曲而自动重算。反应模板及常用电解液模板用于减少重复设置。

### 6. 科研导出与备份

| 功能 | 用途 |
| --- | --- |
| Excel / XLSX | 科研整理、绘图和统计分析，保留独立实验、检测通道及原始点对应关系 |
| JSON 备份 | 保存和恢复实验数据库及支持的配置信息 |
| 标曲导出 | 保存标定数据，便于核对或后续处理 |

科研导出读取已经保存的实验数据，而不是使用当前标曲重新计算历史结果。Excel 表格区分逐点数据与只有历史汇总结果的记录，不凭空补造原始检测点。

JSON 备份用于数据恢复，Excel 用于科研分析，两者不能互相替代。含结构化脉冲数据的新版备份不保证能够被旧版应用读取；升级、替换或清除应用数据前请先保留独立备份。

## 推荐使用流程

[打开用户使用手册](docs/USER_GUIDE.md) · 从第一条记录到备份恢复

1. **准备标曲与模板**：选择反应、确认浓度单位、标曲和电解液。
2. **输入实验条件**：填写材料、电位、时间、阴极累计电荷、面积和体积；脉冲实验可填写四参数。
3. **输入检测值并计算**：填写吸光度或 NMR 相对积分，检查 FE、产率和异常提示。
4. **保存与继续实验**：记录实验结果，按恒时间或恒库伦模式快速开始下一条实验。
5. **比较和导出**：在洞察页查看材料或条件差异，使用 XLSX 进行后续科研分析，并定期导出 JSON 备份。

## 技术架构

| 层级 | 技术 / 职责 |
| --- | --- |
| 界面 | React、TypeScript、Tailwind CSS |
| Web / PWA | Next.js / Vinext、Vite 相关构建链 |
| Android | Capacitor、Android WebView、Gradle |
| 本地数据 | IndexedDB、Dexie |
| 可视化与导出 | Recharts、write-excel-file |
| 自动化验证 | Vitest、Testing Library、Playwright、计算金标准及发布专项检查 |

核心计算、统计、应用命令、数据持久化和 UI 分层，Web 与 Android 复用主要业务逻辑。实验计算不依赖云端 API；Web 初次访问、资源获取及宿主部署仍可能需要网络。浏览器清理站点数据或卸载 App 可能导致本地数据丢失，请定期备份。

```mermaid
flowchart LR
    A["Web / Android"] --> B["实验录入与检测"]
    B --> C["计算与质量检查"]
    C --> D["本地实验记录"]
    D --> E["数据洞察"]
    D --> F["XLSX / JSON"]
```

## 版本与获取方式

仓库维护的 **Local Stable 1.0.65 / vc66** 已记录正式签名 APK 的人工验收通过。该版本重点完善连续实验继承、脉冲参数分组和异常提示。

- 当前本地稳定版身份以 [Local Stable 权威记录](docs/LOCAL_STABLE_AUTHORITY.json) 为准。
- 公开源码可供查看；当前未在 GitHub Releases 提供公开 APK 下载。开发者可按下方步骤运行或构建 Debug APK。
- Local Stable 仅代表项目本地稳定版，不等同于公开分发或不可变发布认证。Offline Recovery 仍为 PENDING / NOT VERIFIED。

## 开发入口

首次体验建议先运行 Web 版。当前 Android Debug 配置引用维护者本机的调试密钥库，仓库不提供该文件。其他环境需自行配置本地调试签名，不能假定自签包可覆盖已安装的稳定版。

需要 Node >=22.13.0、Java 21（测试会实际编译原生边界）。在项目根目录运行：

```powershell
npm ci
npm run browser:install
npm run browser:check
npm run dev
npm test
npm run lint
npm run typecheck
```

Web 构建使用 `npm run build`，移动端资源使用 `npm run build:mobile`。开发 APK 统一构建/收录入口为 `npm run apk:debug`；Debug 不等于 Stable。Release、版本调整及公开发布需独立授权和完整门禁。

浏览器库由 lockfile 固定，Chromium 安装在本 checkout 的 `.release-work/browsers`，不读取 Codex/个人 Playwright 缓存，也不在测试失败时自动下载或跳过。Linux CI 先执行 `npm run browser:install -- --with-deps`；缺少系统依赖时使用同一命令准备。正式测试默认沿用双 worker，原 timeout/断言不变，可传单个测试路径作定向验证。

命令 launcher 将 TEMP/TMP/TMPDIR、npm、浏览器、Gradle 与 Android 用户缓存设置到本项目；只修改子进程环境，不修改系统设置。测试 scratch 自带归属/路径校验。直接调用 Vitest 也加载同样的测试 setup。Android 构建另需本机 Android SDK（`android/local.properties` 或 `ANDROID_HOME`）及 Java 21；设置 `JAVA_HOME` 后 launcher 会使用其 bin，不猜测个人安装目录。SDK/JDK 本身可使用既有外部安装，项目 scratch 不写到其目录。

只读核对 owner 明确指定的目标：`npm run release:target -- --version <目标版本> --version-code <目标vc>`；新候选加 `--candidate` 检查相对 current Stable 的严格递增。这个命令不构成构建/发布授权，也不代替现有 Release gates。详见[阶段 1 报告](docs/DEVELOPMENT_FRICTION_PHASE_1_REPORT.md)。

## 文档入口

- [当前工程基线](docs/CURRENT_ENGINEERING_BASELINE.md)：阶段结论、开发与冻结 Stable 的边界、剩余事项。
- [文档索引](docs/CURRENT_DOCUMENTATION_INDEX.md)：契约、架构、治理与历史证据分类。
- [架构](docs/ARCHITECTURE.md)与[Settings 边界](docs/SETTINGS_PAGE_ARCHITECTURE.md)：了解模块职责。
- [设计规范](docs/DESIGN.md)及[当前标曲 UI 契约](docs/CURRENT_CALIBRATION_UI_CONTRACT.md)：所有新增/修改 UI 必须遵循；冲突优先级见索引。
- [科学公式](docs/formulas.md)、[计算金标准](docs/calculation-golden-cases.md)：涉及计算先核对科学契约与回归。
- [发布治理](docs/RELEASE_GOVERNANCE.md)、[APK 规则](docs/APK_DELIVERY_RULES.md)：交付与签名规则。

Current Local Stable 的唯一机器权威为 [LOCAL_STABLE_AUTHORITY.json](docs/LOCAL_STABLE_AUTHORITY.json)，本地工作区找包使用 `outputs/apk/INDEX.md`（不属于当前公开仓库中的下载入口）。开发 HEAD 不代表冻结包包含新修改。Offline recovery 仍为 **DEFERRED / PENDING / NOT VERIFIED**；本地可计算与已验收 Local Stable 不等于 public / immutable Stable distribution readiness。

