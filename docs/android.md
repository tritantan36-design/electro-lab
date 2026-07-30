# Android 打包准备

当前阶段已加入 `capacitor.config.json`，用于后续将 PWA 包装为 Android App。

## 当前状态

- PWA 构建可通过 `npm run build` 生成。
- 移动端静态构建可通过 `npm run build:mobile` 生成到 `dist-mobile/`。
- Capacitor 配置文件已存在，`webDir` 指向 `dist-mobile`。
- 已安装 `@capacitor/core`、`@capacitor/cli`、`@capacitor/android`。
- 已生成 `android/` 原生工程目录。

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
- 当前环境默认使用 Java 8，且 `javac` 不可用。Android Gradle 构建需要 JDK 17，因此尚未产出 APK。
- 在 JDK 17 配置完成前，不再执行 `npm run android:debug`。
