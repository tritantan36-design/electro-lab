# 电催化实验记录与计算 App

手机端优先的电催化实验工具，支持硝酸根/亚硝酸根制氨及制肟的计算、实验记录与修订、数据洞察、标曲和反应/电解液模板管理、导出及备份恢复。计算在浏览器或 Android WebView 本地执行；实验数据库使用 IndexedDB，偏好与电解液母版由现有偏好存储管理。

## 开发入口

需要 Node >=22.13.0。在项目根目录安装锁定依赖后运行：

```powershell
npm ci
npm run dev
npm test -- --maxWorkers=2
npm run lint
npm run typecheck
```

Web 构建使用 `npm run build`，移动端资源使用 `npm run build:mobile`。开发 APK 统一构建/收录入口为 `npm run apk:debug`；Debug 不等于 Stable。Release、版本调整及公开发布需独立授权和完整门禁。

## 文档入口

- [当前工程基线](docs/CURRENT_ENGINEERING_BASELINE.md)：阶段结论、开发与冻结 Stable 的边界、剩余事项。
- [文档索引](docs/CURRENT_DOCUMENTATION_INDEX.md)：契约、架构、治理与历史证据分类。
- [架构](docs/ARCHITECTURE.md)与[Settings 边界](docs/SETTINGS_PAGE_ARCHITECTURE.md)：了解模块职责。
- [设计规范](docs/DESIGN.md)及[当前标曲 UI 契约](docs/CURRENT_CALIBRATION_UI_CONTRACT.md)：所有新增/修改 UI 必须遵循；冲突优先级见索引。
- [科学公式](docs/formulas.md)、[计算金标准](docs/calculation-golden-cases.md)：涉及计算先核对科学契约与回归。
- [发布治理](docs/RELEASE_GOVERNANCE.md)、[APK 规则](docs/APK_DELIVERY_RULES.md)：交付与签名规则。

Current Local Stable 的唯一机器权威为 [LOCAL_STABLE_AUTHORITY.json](docs/LOCAL_STABLE_AUTHORITY.json)，找包使用 [APK 索引](outputs/apk/INDEX.md)。开发 HEAD 不代表冻结包包含新修改。Offline recovery 仍为 **DEFERRED / PENDING / NOT VERIFIED**；本地可计算与已验收 Local Stable 不等于 public / immutable Stable distribution readiness。
