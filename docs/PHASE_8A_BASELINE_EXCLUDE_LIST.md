# Phase 8A baseline exclude list

2026-10-02 · EXCLUDE FROM COMMIT不是删除授权。所有既有历史包、报告、manifest/SHA/raw原地保留。8A不运行git clean/reset/restore/stash、不移动或删除。

## Generated / cache / scratch exclusions

| Path / pattern | Current status / category | Why excluded | Action |
| --- | --- | --- | --- |
| node_modules/ | ignored/vendor | npm ci从lock重建，47,512文件扫描快照 | GENERATED — DO NOT COMMIT |
| dist/、dist-mobile/ | ignored/build output | Web/mobile可重建，不是source baseline | GENERATED — DO NOT COMMIT |
| android/app/build/、android/build/、android/.gradle/ | ignored/Gradle输出 | mutable APK/classes/缓存 | GENERATED — DO NOT COMMIT |
| android/app/src/main/assets/public/ | ignored/Capacitor复制bundle | 从dist-mobile复制；不要误排除同目录native-cache-cleanup.js | GENERATED — DO NOT COMMIT |
| android/app/src/main/assets/capacitor.config.json、capacitor.plugins.json | ignored/generated | cap sync配置输出 | GENERATED — DO NOT COMMIT |
| android/app/src/main/res/xml/config.xml | ignored/generated | Cordova/Capacitor配置输出 | GENERATED — DO NOT COMMIT |
| android/capacitor-cordova-android-plugins/ | ignored/generated | cap sync重建 | GENERATED — DO NOT COMMIT |
| android/local.properties | ignored/machine-local | SDK绝对路径，不可携带到其他机器 | GENERATED — DO NOT COMMIT |
| .release-work/ | ignored/raw/diagnostic evidence | 性能raw、profile、GC、bundle、Debug sidecar、本轮audit JSON；保留供本机复现 | GENERATED — DO NOT COMMIT |
| .wrangler/ | ignored/dev state | 本地Worker状态/日志 | GENERATED — DO NOT COMMIT |
| .npm-cache/、.jdk/、.android-sdk/ | ignored/local tools/cache | 安装环境而非repo源码 | GENERATED — DO NOT COMMIT |
| .reasonix/、reasonix.toml、tsconfig.tsbuildinfo | ignored/local/incremental | 本地会话和TS增量缓存 | GENERATED — DO NOT COMMIT |
| outputs/、work/ | ignored/history/local | APK副本、历史产物、一次性研究输出；不自动清理 | KEEP AS HISTORY |
| scripts/analyze_steps.mjs | untracked/local-only | 本机科研TXT绝对路径，非App/benchmark/release消费者 | KEEP UNTRACKED UNTIL REVIEW |
| .env*、*.jks/*.keystore/*.pem/*.key/*.p12 | 当前项目内未发现；既有ignore规则覆盖主要模式 | 私密配置/签名材料不能stage | GENERATED — DO NOT COMMIT |

这张表的Action只表示候选处理，不改.gitignore。扫描暂未发现*.tmp/bak/old/orig/rej/~、DS_Store/Thumbs.db候选，不生成虚假待删项。
项目外标准Android Debug keystore已存在；仅确认存在/Debug角色，未读内容；它不是release私钥、不在本仓库index。未来release signing config/keystore.properties等必须重新检查ignored/not tracked/not staged，当前未发现此类文件。默认Debug配置不等价于正式签名授权。

## Source/generated exceptions — DO INCLUDE

- `android/app/src/main/assets/native-cache-cleanup.js`：MainActivity读取的正式source asset，不能整目录排除assets。
- 已tracked `android/app/capacitor.build.gradle`、`android/capacitor.settings.gradle`：可重建但有意版本化的插件Gradle集成。保持existing约定，不把它们当意外binary bundle。
- `worker/cloudflare-env.d.ts`、测试fixtures、Gradle wrapper、public PNG/SVG、schema/migrations：构建/类型/回归输入，不按扩展名武断排除。
- docs历史报告/manifest/SHA256SUMS：KEEP AS HISTORY并纳入候选，不因旧失败/污染/冲突删除。

## APK snapshot — preserve all

项目内58个APK，无tracked/staged APK；全部ignored。以下列的是路径/扫描字节数，不重新认证旧来源，不据文件名判定版本，不删重复。mutable Debug可能在完整构建门中变化；最后来源由本轮主报告说明，旧7J sidecar只能作为当时证据。

| Path | Role | Action |
| --- | --- | --- |
| `android/app/build/outputs/apk/debug/app-debug.apk` | mutable verification output | KEEP AS HISTORY |
| `outputs/app-debug-1.0.1.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.10-candidate.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.10.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.11.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.12.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.13.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.14.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.15.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.16.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.17-phase2e.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.17.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.2.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.3.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.4.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.5.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.6.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.7.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.8.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug-1.0.9.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/app-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.19-phase3e-phase3f-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.20-settings-refactor-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.21-global-header-spacing-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.22-phase3g-insights-traceability-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.23-phase4a-data-traceability-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.24-phase4b-export-backup-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.25-oxime-dual-nmr-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.25-phase4c-records-summary-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.26-oxime-ui-traceability-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.27-phase5a-experiment-id-filename-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.28-phase5b-oxime-electrolyte-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.29-phase5b-optimized-electrolyte-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.30-phase5c-record-card-visual-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.31-phase5b-electrolyte-templates-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.32-phase5d-experiment-continuation-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.33-phase5b-electrolyte-selector-fix-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.34-phase5b-electrolyte-template-ui-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.35-phase5f-calibration-profile-management-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.36-phase5f-calibration-creation-flow-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.37-electrolyte-template-compact-layout-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.38-standard-curve-current-past-ui-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.39-curve-detail-electrolyte-sections-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.40-reaction-owned-electrolyte-templates-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.41-curve-detail-traceability-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.42-curve-detail-deduplicated-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.43-curve-detail-hierarchy-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.44-fixed-curve-summary-and-create-order-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.45-oxime-insights-electrolyte-dedup-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.46-electrolyte-selector-long-text-layout-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.46-phase5g-oxime-electrolyte-comparison-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.47-electrolyte-selector-background-only-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/electro-lab-1.0.47-phase5h-stability-audit-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/releases/1.0.56-vc57-2026-09-30/electrocatalysis-lab-1.0.56-vc57-debug.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/releases/1.0.57-vc58-2026-09-30/electrocatalysis-lab-1.0.57-vc58-debug-copy.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/releases/1.0.58-vc59-2026-09-30-android-back/electrocatalysis-lab-1.0.58-vc59-android-back-debug-copy.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/releases/1.0.58-vc59-2026-09-30-safe-area/electrocatalysis-lab-1.0.58-vc59-safe-area-debug-copy.apk` | historical artifact/copy | KEEP AS HISTORY |
| `outputs/releases/1.0.58-vc59-2026-09-30/electrocatalysis-lab-1.0.58-vc59-debug-copy.apk` | historical artifact/copy | KEEP AS HISTORY |

既有APK归档和历史manifest/SHA不动；新增APK归档本轮未授权也未执行。需要逐个APK的实际版本/hash/冲突复核时使用已有apk-audit（另授权后），本轮不据旧sidecar补造新identity。

## Scratch decision needed before a future clean commit

`scripts/analyze_steps.mjs`当前被sourceDigest计入，尽管不属于产品baseline。本轮识别了用途，并明确排除候选，没有unknown production source。
仅执行两个批准提交而把它留在原位，会仍有一个untracked文件，**不能称clean known baseline**。后续需用户明确批准其中一种保留方式：

- 保留内容并迁到已忽略的项目scratch区（先验证具体源/目的路径）；或
- 精确添加仅该脚本的ignore规则（改变.gitignore，须授权及重新计算digest）。

不得自动采用其中任何方案，不能用git clean/stash/delete隐藏它。新的source digest与7J不同是预期的输入集合变化，需记录原因与新commit身份，而非伪称938c…仍代表clean基线。用户若选择纳入产品仓库，应重新审查绝对科研路径/非产品用途并批准include列表变更。
