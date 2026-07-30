# 当前开发状态

项目名称：电催化实验数据 App

状态日期：2026-07-31

## 当前已完成

- 快速实验计算页面
- 四类反应模板
- 制氨和制肟计算逻辑
- 实验记录保存
- 检测平行数据录入、统计、保存、详情和导出
- 记录搜索、筛选、详情、编辑、复制、删除和恢复
- 数据洞察与统计页面
- 设置与模板管理
- CSV、Excel、JSON 备份与恢复
- PWA 构建配置
- Capacitor Android 工程
- Android 静态资源同步
- Android debug APK 构建
- 自动测试

## 当前验证结果

- `npm test`：通过，3 个测试文件，12 个测试用例通过
- `npm run build`：通过
- `npm run build:mobile`：通过
- `npm run android:sync`：通过
- `npm run android:debug`：已完成前端同步和 Gradle 构建，APK 已生成
- `npm run lint`：通过
- `android\app\build\outputs\apk\debug\app-debug.apk`：已生成，4,392,138 bytes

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
```

## 构建注意事项

- 在 Codex 沙盒用户下，JDK `Path.toRealPath()` 对工作区文件会触发 `AccessDeniedException`，导致 javac 读取 Android SDK `android.jar` 失败。
- Android Gradle 构建需要在非沙盒权限下运行，或在用户本机终端中运行。
- 构建过程中存在非阻塞警告：
  - Gradle `flatDir` 警告，来自默认 Android/Capacitor 工程依赖配置
  - Vite chunk 大于 500 kB 的体积提示
  - Java unchecked/unsafe operations 编译提示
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

高优先级：

- 在真实 Android 手机上安装测试 debug APK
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
