# Android 打包准备

当前阶段已加入 `capacitor.config.json`，用于后续将 PWA 包装为 Android App。

## 当前状态

- PWA 构建可通过 `npm run build` 生成。
- Capacitor 配置文件已存在。
- 尚未安装 `@capacitor/core`、`@capacitor/cli`、`@capacitor/android`。
- 尚未生成 `android/` 原生工程目录。

## 建议打包步骤

在可以联网安装依赖并已安装 Android Studio / JDK 的环境中执行：

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android --save-dev
npx cap add android
npm run build
npx cap sync android
npx cap open android
```

如果只想生成调试包，可在 Android Studio 中选择 Build APK。

## 注意事项

- 当前 App 的正式数据保存在设备本地 IndexedDB 中，不依赖服务器账号。
- Android WebView 会使用本地打包资源运行应用。
- PWA 的 service worker 在生产环境注册；Capacitor WebView 下主要依赖本地资源，不依赖 service worker 完成首次离线可用。
- 打包前建议在手机浏览器中先验证新增、编辑、导出、备份和恢复流程。
