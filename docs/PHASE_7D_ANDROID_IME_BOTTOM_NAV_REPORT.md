# Phase 7D Supplement — Android IME / Bottom Navigation

日期：2026-10-01。版本：1.0.58 / versionCode 59，未提高。

## 1. 原因定位

审计已安装 Capacitor 8.4.2 的 SystemBars.java：insetsHandling=css 时，WebView>=140 passthrough 分支会向 WebView parent 写入 imeInsets.bottom padding；旧 Android>=35 分支也有 IME parent padding。它同时在 keyboardVisible 时将安全区 bottom 归零。原 Manifest 没有显式 soft-input mode。即使 CSS 没直接消费键盘高度，parent 尺寸缩短仍会改变 fixed 导航的定位窗口。该代码链可解释用户现象，但没有现场设备日志，不宣称已证明所有设备上的原因。

## 2. 当前 WindowInsets / viewport 链路

MainActivity 启停 AndroidImeViewport → decorFitsSystemWindows=false / adjustNothing → 全窗口 WebView parent 不添加 inset padding → 唯一应用 listener 分离持久 systemBars/navigationBars/cutout 与 ime → physical px / density 转为 CSS px → safe-area CSS 与 electroLab:ime 事件分别传递。

SystemBars.insetsHandling=disable，仅关闭其 inset 布局处理，保留已有系统栏样式/显隐能力。派发给 WebView 的系统栏/IME inset 清零，避免内部二次避让。page commit（包括缓存迁移重载）、layout/旋转重新发布；去重普通事件。缓存迁移和 Android Back 处理没有修改。

[Android adjustNothing 定义](https://developer.android.com/reference/android/view/WindowManager.LayoutParams#SOFT_INPUT_ADJUST_NOTHING)明确不 resize/pan；[WindowInsetsCompat 文档](https://developer.android.com/reference/androidx/core/view/WindowInsetsCompat)指出旧 API 的 inset 类型存在近似、IME 支持边界。这里不据此推断真机通过：API<=29、OEM、WebView 与浮动/分屏键盘的实际事件仍待用户验证。没有品牌分支或固定键盘高度兜底。

## 3. Safe area 与 IME 分离

AndroidImeInsets.safeBottom 只转换持久导航/系统栏 bottom，IME visible/height 不改变结果；显式0有效。应用 provider 写 --safe-area-inset-*；现有 --app-bottom-safe-space 继续唯一消费。androidKeyboard 仅写 --app-ime-bottom、内容可见高度、内容滚动空间与 sheet body 遮挡量，不写 safe tokens。navigation=24 / IME=0或300，safe 始终24。

## 4. Bottom Navigation 最终锚点

原 .bottom-nav 规则未改：fixed + bottom:calc(10px + --app-bottom-safe-space)。完整 WebView 不随 IME resize，导航仍锚定完整窗口，允许被键盘覆盖；没有隐藏、位移、动画或 visualViewport 导航补偿。Web 原有32px顶部视觉间距与 env fallback 保留，iOS 没有安装新增处理。

## 5. Focused input reveal

src/mobile/main.tsx 安装一个 Android-only document focusin / native IME / resize / scroll handler，覆盖 Calculate、Records 搜索、Settings、模板/标曲编辑、高级参数与深层输入，不分页面复制。根据原生 IME top 与 visualViewport 可见边界，保留16px舒适间距；已经可见或键盘关闭不请求滚动。普通内容滚动 document，浮层只滚动 .sheet-body，不 translate AppShell。超高 textarea 优先露出顶部。

正文尾部空间由 contentScrollSpace 计算；关闭 IME 后只保留当前 scrollY 所需最小空间，防止尾部骤减触发浏览器 scroll clamp；用户向上滚动后自然释放。这是内容空间，不是导航 offset。事件 RAF 合并，cleanup 移除 listener/tokens，非法或负数 native state 拒收。

## 6. Bottom Sheet 处理

frame 锚点不随 IME 平移；Android IME 输入时短 Sheet 可临时增高至安全顶部下的窗口高度。header/close 留在 body 外，body 独立滚动。底部 padding 为22px + max(safe bottom, 实测 body 超出可见边界的遮挡)，不是 safe + IME 两次相加；关闭键盘恢复原 compact/list 布局。没有修改关闭、确认、焦点陷阱或 Back 业务。

## 7. 自动化测试

- androidIme.test.ts：18项，实际 javac/java 编译执行生产 AndroidImeInsets 数值探针（含24/0、24/300、density、隐藏/零）；实际 TS helper 覆盖非法数据、边界、可见/被遮挡/关闭 reveal、关闭后滚动空间与 Web/iOS no-op。
- phase7dInteraction.test.ts：20项，其中新增4项。Chromium 使用真实 CSS/生产 handler，模拟原生 IME 协议：computed 导航 bottom/y/display 不变、safe24不变、普通输入 reveal、关闭无 scrollY 跳动、短/长 Sheet bottom 不变且输入可见、body 滚动和44px关闭热区、已经可见不滚动、cleanup。
- androidSafeArea 回归继续检查唯一 provider、显式0与 Web 安全区；旧 phase7dNative 中 SystemBars 数值测试保留为已禁用实现的参考审计，不冒充新 provider 的运行时测试。
- 没有连接 Android 设备/模拟器；Chrome 模拟事件不证明 Android 实际 WindowInsets delivery 或物理键盘遮挡。

## 8. 真机 pending 项

Real-device IME acceptance: USER-OWNED
Android keyboard + bottom navigation: NOT VERIFIED

docs/PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md 已补10项，全部 NOT TESTED。用户需分别验证 Calculate 数字/文本、Settings、模板、标曲、短/长 Sheet、focused input、关闭稳定、手势/三键导航。还需核对旋转/重载与旧 Android 兼容事件。未把既往测试包结果移植到本轮。

APK：android/app/build/outputs/apk/debug/app-debug.apk。
SHA256：B5E22D3180875F6224B4C433423057E242E9A0E6F46C7ED442D2FBCD2D2EA259。
同 vc59 包不能证明新 versionCode 缓存迁移；按文档不修改版本号，不删除业务数据。

## 9. Quality gates

修改前：npm test（52文件/545测试）、lint、typecheck、build、build:mobile、git diff --check 全部 PASS。

修改后：npm test（53文件/567测试）PASS；lint / typecheck / web build / build:mobile / android:debug PASS；git diff --check PASS（退出码0，仅现有 LF/CRLF 提示）。Android 最后构建 BUILD SUCCESSFUL，184 tasks（27 executed /157 up-to-date）。现存 bundle>500KB、vinext route classification、Gradle flatDir/deprecation 提示未导致失败；没有为本任务升级依赖。

## 10. Git status / 边界

进入时工作树已有大量跨阶段修改与未跟踪文件，本轮保留，没有 reset/checkout/删除。当前补充仅涉及 Manifest、MainActivity、两个 Android IME helper、capacitor.config、mobile 入口、androidKeyboard、globals CSS、测试及此报告/清单/UI规格；没有修改 calculations/statistics/backup/restore/标曲或 Insights/Record 业务逻辑。未修改 schema、数据、版本号或依赖；未 commit / push / tag / release。此前阶段的业务 diff 不归为本轮修改。
