# Android 打包准备

## 当前环境（2026-10-02）

项目现位于 `D:/GPT/projects/electrocatalysis-lab`。当前使用系统 Temurin JDK 21（`JAVA_HOME` 指向 `C:/Program Files/Eclipse Adoptium/jdk-21.0.12.101-hotspot`），SDK 为项目外 `D:/GPT/tools/android-sdk`，由忽略的 `android/local.properties` 指定。已核对不再使用的项目内 `.jdk` / `.android-sdk` 副本在清理中删除；不要照下方历史示例设置旧路径。

日常构建命令仍是 `npm run android:sync`、`npm run android:debug`。生成目录可以清理，下次构建会重新产生。供安装的 APK 在 `outputs/releases/`，而非永久依赖 `android/app/build`。1.0.59 / vc60 的旧签名覆盖测试包与签名轮换候选包分开保存，详见 [文件保留规则](PROJECT_FILE_RETENTION_POLICY.md) 和 `outputs/releases/INDEX.md`。

## 历史准备记录（以下为当时环境，不代表现状）

当前阶段已加入 `capacitor.config.json`，用于后续将 PWA 包装为 Android App。

## 当前状态

- PWA 构建可通过 `npm run build` 生成。
- 移动端静态构建可通过 `npm run build:mobile` 生成到 `dist-mobile/`。
- Capacitor 配置文件已存在，`webDir` 指向 `dist-mobile`。
- 已安装 `@capacitor/core`、`@capacitor/cli`、`@capacitor/android`。
- 已生成 `android/` 原生工程目录。
- 已生成 Android debug APK：

```text
C:\Users\minc\Documents\Codex\2026-07-21\yo\android\app\build\outputs\apk\debug\app-debug.apk
```

当前 APK 文件大小：4,392,138 bytes。

## 常用命令

同步 Web 资源到 Android 工程：

```bash
npm run android:sync
```

尝试生成 debug APK：

```bash
npm run android:debug
```

成功后 APK 通常位于：

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

打开 Android Studio：

```bash
npx cap open android
```

首次执行 debug 构建时，Gradle 会下载发行包；如果网络较慢，可能需要较长时间。

## 注意事项

- 当前 App 的正式数据保存在设备本地 IndexedDB 中，不依赖服务器账号。
- Android WebView 会使用本地打包资源运行应用。
- PWA 的 service worker 在生产环境注册；Capacitor WebView 下主要依赖本地资源，不依赖 service worker 完成首次离线可用。
- 打包前建议在手机浏览器中先验证新增、编辑、导出、备份和恢复流程。
- 当前环境中已生成 Android 工程，`npm run android:sync` 已通过。
- Gradle 8.14.3 已下载完成。
- 当前项目使用 `@capacitor/android@8.4.2`，其 Android 库源码兼容级别为 Java 21。
- Android debug APK 构建使用项目本地 Temurin JDK 21：`.jdk\jdk-21.0.11+10`。
- Android SDK 使用项目本地目录：`.android-sdk`。
- `android\local.properties` 已指向该本地 SDK，并被 Android `.gitignore` 忽略。
- Codex 沙盒用户下 JDK `Path.toRealPath()` 可能无法访问工作区文件，导致 javac 读取 Android SDK `android.jar` 失败；Android Gradle 构建建议在非沙盒终端中执行，或授权 Codex 使用非沙盒权限执行。
- 已知非阻塞警告包括 Gradle `flatDir` 提示、Vite chunk 体积提示和 Java unchecked/unsafe operations 提示。

## 使用项目本地 JDK 21 构建

PowerShell 示例：

```powershell
$env:JAVA_HOME = "C:\Users\minc\Documents\Codex\2026-07-21\yo\.jdk\jdk-21.0.11+10"
$env:ANDROID_HOME = "C:\Users\minc\Documents\Codex\2026-07-21\yo\.android-sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"

npm run android:sync
npm run android:debug
```
