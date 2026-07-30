# 当前开发状态

项目名称：电催化实验数据 App

状态日期：2026-07-30

## 当前已完成

- 快速实验计算页面
- 四类反应模板
- 制氨和制肟计算逻辑
- 实验记录保存
- 记录搜索、筛选、详情、编辑、复制、删除和恢复
- 数据洞察与统计页面
- 设置与模板管理
- CSV、Excel、JSON 备份与恢复
- PWA 构建配置
- Capacitor Android 工程
- Android 静态资源同步
- 自动测试

## 当前验证结果

- `npm test`：通过，3 个测试文件，12 个测试用例通过
- `npm run build`：通过
- `npm run build:mobile`：通过
- `npm run android:sync`：通过

未执行：

- `npm run android:debug`

根据暂停要求，在 JDK 17 配置完成前不再继续执行 Android Gradle 构建。

## 当前阻塞

- 系统当前默认使用 Java 8
- 当前 Java 路径：

```text
C:\Program Files (x86)\Common Files\Oracle\Java\java8path\java.exe
```

- 当前 `java -version`：

```text
java version "1.8.0_441"
```

- 当前 `javac -version`：不可用，命令未识别
- Gradle / Android 构建需要 JDK 17
- 因此 `app-debug.apk` 尚未生成
- 这不是应用代码错误，而是本机 Java 开发环境版本问题

## 暂停期间不应修改

- 不再运行 `npm run android:debug`
- 不再修改 Gradle、Capacitor 或 Android 工程配置
- 不通过降级 Gradle 或 Android Gradle Plugin 绕过 Java 版本问题
- 不删除现有 Android 工程、Gradle 缓存或已下载依赖
- 不修改当前已验证通过的计算逻辑和页面功能

## 恢复开发前置条件

用户需要先完成：

1. 安装 64 位 JDK 17
   - 推荐 Eclipse Temurin JDK 17
   - 或使用 Android Studio 自带 JBR
2. 配置 `JAVA_HOME` 指向 JDK 17 安装目录
3. 将 `%JAVA_HOME%\bin` 放到 `Path` 前部
4. 避免旧 Java 8 路径优先于 JDK 17
5. 重启 Codex、终端、VS Code 或 Android Studio
6. 验证：

```bash
java -version
javac -version
where java
```

应显示 Java 17，并且不再优先使用 `java8path`。

7. 在 `android` 目录验证：

```bash
cd android
.\gradlew.bat --version
cd ..
```

其中 JVM 应显示 Java 17。

## 恢复开发后的执行顺序

JDK 17 配置完成后，严格按以下顺序继续：

1. 验证 Java 版本：

```bash
java -version
javac -version
where java
```

2. 验证 Gradle 使用的 JVM：

```bash
cd android
.\gradlew.bat --version
cd ..
```

3. 重新同步 Android 项目：

```bash
npm run android:sync
```

4. 构建 debug APK：

```bash
npm run android:debug
```

5. 构建成功后确认 APK 是否存在：

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

6. 汇报：

- 是否成功生成 APK
- APK 完整路径
- 文件大小
- 构建使用的 Java 版本
- 构建使用的 Gradle 版本
- 是否存在警告

## 待办事项

高优先级：

- 安装和配置 JDK 17
- 生成 Android debug APK
- 在真实 Android 手机上安装测试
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
