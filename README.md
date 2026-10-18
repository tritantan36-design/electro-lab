# 电催化实验记录与计算 App

手机端优先的电催化实验工具，支持硝酸根/亚硝酸根制氨及制肟的计算、实验记录与修订、数据洞察、标曲和反应/电解液模板管理、导出及备份恢复。计算在浏览器或 Android WebView 本地执行；实验数据库使用 IndexedDB，偏好与电解液母版由现有偏好存储管理。

## 开发入口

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

Current Local Stable 的唯一机器权威为 [LOCAL_STABLE_AUTHORITY.json](docs/LOCAL_STABLE_AUTHORITY.json)，找包使用 [APK 索引](outputs/apk/INDEX.md)。开发 HEAD 不代表冻结包包含新修改。Offline recovery 仍为 **DEFERRED / PENDING / NOT VERIFIED**；本地可计算与已验收 Local Stable 不等于 public / immutable Stable distribution readiness。
