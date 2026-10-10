# 当前开发状态

> HISTORICAL：本文是 2026-07-31 开发状态快照，原标题/状态不作为当前结论。请从 [当前工程基线](docs/CURRENT_ENGINEERING_BASELINE.md) 开始。

项目名称：电催化实验数据 App

状态日期：2026-07-31

## 当前已完成

- 快速实验计算页面
- 四类反应模板
- 制氨和制肟计算逻辑
- 实验记录保存
- 检测平行数据录入、统计、保存、详情和导出
- 记录搜索、筛选、详情、编辑、复制、删除和恢复
- 材料优先的数据洞察与统计页面
- 记录页自定义反应、时间、排序筛选弹层
- 设置与模板管理
- 标准曲线管理：氨、亚硝酸根、肟三类标曲，多版本、默认值、线性拟合、残差详情、拟合图和 CSV 导出
- 标准曲线与快速计算联动：新实验默认读取对应类型默认标曲，高级参数可临时选择其他同类标曲
- NO₃⁻ → NH₃ 可选 NO₂⁻副产物计算：默认隐藏，支持检测平行、NO₂⁻默认/临时标曲、稀释倍数、n=2 FE、已检测产物总 FE 和异常提示
- 完整参数快照：记录反应模板、标曲、体积、面积、稀释倍数、法拉第常数、公式版本、App 版本和计算时间
- 标曲质量控制增强：R² 提醒阈值、本次拟合残差详情和标曲残差保存
- 数据洞察可比性检查：混合反应、单位、参比电位、面积或体积不一致时不直接计算平均 FE/产率
- 检测平行与独立实验平行已区分：检测平行保存为 `signalValues`，独立电解实验可保存 `parallelGroupId`
- 保存后快捷操作：下一个电位、同条件再做、复制本条、清空新建和查看记录
- 异常提示详情：异常标题、原因说明和建议检查项
- 导出增强：宽表 CSV、长表 CSV、Excel、JSON 备份；导出包含检测平行、实验平行和 NO₂⁻副产物指标
- 启动错误兜底：数据库或渲染异常时显示恢复面板、复制诊断和清除本地数据入口
- Android 1.0.1 启动阻断修复：补齐快速计算高级参数中 `curveForTemplateType` 的具名 import，诊断信息增加 stack
- Android 1.0.2 NO₂⁻交互修复：NO₃⁻ → NH₃ 模板中 NO₂⁻ FE 可独立于 NH₃ 吸光度计算；NH₃/NO₂⁻检测输入同级展示；结果卡片使用 `NH₃ FE`、`NO₂⁻ FE` 和 `环己酮肟 FE` 产品级标签；NO₂-only 记录不保存伪造 NH₃ 0 值
- Android 1.0.3 标准曲线管理优化：管理首页新增“手动新增标曲”和“由标准点新建标曲”一级入口；标曲支持 `sourceType`、`status`、版本关系和归档；可直接编辑斜率/截距，已引用标曲编辑时创建新版本；历史标曲可查看、复制、重新启用，已引用标曲禁止永久删除
- Android 1.0.4 标准曲线创建流程修正：手动参数标曲与标准点拟合标曲拆分为独立页面；拟合页面不再出现可编辑斜率/截距输入，k、b、R²和残差仅由标准点实时回归生成；拟合标曲编辑只能通过修改标准点改变参数；支持复制为手动参数标曲
- Android 1.0.5 历史标曲重新启用修复：重新启用只将目标标曲改为 active/可用且保持非默认；修正历史分组不再把 supersededByCurveId 作为历史判据；设为当前标曲时同类型原默认标曲在同一事务内归档；新建/新版本标曲设为默认时旧默认自动进入历史
- Android 1.0.6 数据洞察筛选与图表修复：洞察页只使用最外层时间范围、催化剂/材料和反应类型筛选；未完整选择三项时不聚合、不渲染图表；实验数量、FE、产率、日历和详情列表统一使用同一份 filteredRecords；缺失 FE/产率不按 0 统计
- CSV、Excel、JSON 备份与恢复
- PWA 构建配置
- Capacitor Android 工程
- Android 静态资源同步
- Android debug APK 构建
- 自动测试
- JSON 完整备份与恢复闭环：版本化备份格式、只读校验、导入预览、按 ID 合并和事务替换；默认不导出未保存草稿
- 稳定性建设阶段 2：核心计算金标准测试与 `docs/calculation-golden-cases.md`
- 稳定性建设阶段 3：Capacitor Android 不注册 Service Worker，原生平台一次性清理旧 Cache Storage，移动端 buildId/版本/构建时间可见

## 当前验证结果

- `npm test`：通过，11 个测试文件，90 个测试用例通过
- `npm run lint`：通过
- `npm run build`：通过
- `npm run build:mobile`：通过
- `npm run android:sync`：通过
- `.\gradlew.bat assembleDebug --no-problems-report`：通过
- `android\app\build\outputs\apk\debug\app-debug.apk`：当前版本 1.0.9（versionCode 10），4,727,620 bytes，更新时间 2026-08-01 19:07:36
- `outputs\app-debug-1.0.9.apk`：已复制同版本 APK，4,727,620 bytes，更新时间 2026-08-01 19:07:36
- 移动端 buildId：`mobile-msa9o1of`；构建时间：`2026-08-01T11:06:55.743Z`
- 开发预览服务未保留；这不影响 Web 构建、移动端静态资源同步或 Android APK 产物
- 已针对覆盖安装保留旧缓存的情况修订：Web/PWA 保留 Service Worker；Capacitor Android 不注册 Service Worker，首次升级一次性注销旧 Worker 并清理 Cache Storage，不触碰 IndexedDB、Dexie 或业务 localStorage

## Android 构建环境

- 当前系统默认 Java 已从 Java 8 调整为 Temurin JDK 17
- `@capacitor/android` 当前版本为 `8.4.2`
- Capacitor Android 8.4.2 的 `capacitor/build.gradle` 使用 `JavaVersion.VERSION_21`
- 因此 Android debug APK 构建实际需要 JDK 21，而不是 JDK 17
- 已在项目本地 `.jdk\jdk-21.0.11+10` 准备 Temurin JDK 21
- 已在项目本地 `.android-sdk` 准备 Android SDK command-line tools、platform-tools、Android SDK Platform 36、Build Tools 35/36
- 已写入本地文件 `android\local.properties` 指向项目本地 SDK；该文件被 Android `.gitignore` 忽略

构建使用版本：

```text
Java: Temurin 21.0.11+10
Gradle: 8.14.3
Android SDK Platform: android-36
APK: C:\Users\minc\Documents\Codex\2026-07-21\yo\android\app\build\outputs\apk\debug\app-debug.apk
应用包名: cn.minc.electrocatalysislab
versionName: 1.0.9
versionCode: 10
buildId: mobile-msa9o1of
APK size: 4,727,620 bytes
APK SHA-256: 3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094
```

## 构建注意事项

- 在 Codex 沙盒用户下，JDK `Path.toRealPath()` 对工作区文件会触发 `AccessDeniedException`，导致 javac 读取 Android SDK `android.jar` 失败。
- Android Gradle 构建需要在非沙盒权限下运行，或在用户本机终端中运行。
- 构建过程中存在非阻塞警告：
  - Gradle `flatDir` 警告，来自默认 Android/Capacitor 工程依赖配置
  - Vite chunk 大于 500 kB 的体积提示
  - Java unchecked/unsafe operations 编译提示
- 本次最终 Gradle 构建使用 `--no-problems-report`，避免已存在的 Gradle problems report HTML 在收尾阶段触发覆盖异常；未修改 Gradle 或 Android 工程配置。
- 当前没有发现这些警告阻止 APK 生成。

## 暂停期间不应修改

- 不修改当前已验证通过的计算逻辑和页面功能
- 不为绕过环境问题而降级 Gradle、Android Gradle Plugin 或 Capacitor
- 不删除现有 Android 工程、Gradle 缓存、项目本地 Android SDK 或项目本地 JDK
- 不随意改动 `android/` 原生工程配置，除非后续真机测试明确需要

## 后续恢复/复现构建步骤

推荐在非沙盒终端中执行，或使用 Codex 非沙盒授权执行：

1. 指向项目本地 JDK 21 和 Android SDK。

```powershell
$env:JAVA_HOME = "C:\Users\minc\Documents\Codex\2026-07-21\yo\.jdk\jdk-21.0.11+10"
$env:ANDROID_HOME = "C:\Users\minc\Documents\Codex\2026-07-21\yo\.android-sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
```

2. 验证 Java 版本。

```bash
java -version
javac -version
where java
```

3. 验证 Gradle 使用的 JVM。

```bash
cd android
.\gradlew.bat --version
cd ..
```

4. 同步 Android 项目。

```bash
npm run android:sync
```

5. 构建 debug APK。

```bash
npm run android:debug
```

6. 确认 APK。

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

## 待办事项

## 稳定候选版本 1.0.10

- 本地分支：`main`（由 `stabilize/1.0.10` 整理而来）
- versionName：`1.0.10`
- versionCode：`11`
- 已构建 APK：`outputs/app-debug-1.0.10.apk`（与 Android build 输出 SHA-256 一致）
- 已加入 `fake-indexeddb`，用于真实 Dexie IndexedDB 事务测试
- 已纳入所有生产运行时依赖模块，clean checkout 可构建
- 真实 Dexie 测试：12 个测试文件、103 项测试通过
- 最终构建时提交状态显示为 clean，APK buildId 和 commit 记录在构建报告中

高优先级：

- 在真实 Android 手机上安装测试 debug APK
- 真机检查标准曲线管理、标准点录入、拟合图、默认标曲切换和本次临时标曲选择
- 检查输入框、键盘、安全区域和底部导航
- 检查离线使用
- 检查 IndexedDB 数据持久化
- 检查 CSV/JSON 导出
- 检查 App 重启后的草稿恢复

中优先级：

- 修复真机测试发现的 UI 问题
- 检查深色模式
- 检查不同屏幕尺寸
- 检查 Android 返回键行为
- 检查状态栏与启动图
- 设置正式 App 名称、包名和图标

低优先级：

- 生成签名 release APK/AAB
- 完善数据洞察
- 优化图表
- 完善项目文档
