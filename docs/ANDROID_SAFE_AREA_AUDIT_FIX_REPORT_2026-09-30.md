# Android 顶部安全区审计与修复

日期：2026-09-30。项目：`D:\GPT\projects\electrocatalysis-lab`。先只读审计，后最小修复。

## 1. 审计结论

| 层级 | 修复前实际行为与证据 |
| --- | --- |
| Android | targetSdk/compileSdk 36，minSdk24。MainActivity没有手动setPadding、fitsSystemWindows或禁用edge-to-edge。主题没有额外状态栏高度。原生状态栏实际处理不能只看MainActivity，须检查已安装Capacitor源码 |
| Capacitor | 安装的SystemBars默认insetsHandling为css；项目未装单独StatusBar插件，无overlaysWebView配置。已安装的SystemBars.java根据WebView major版本和viewport-fit=cover判断是否透传，较旧路径在Android API35+给WebView父容器加systemBars/displayCutout padding，清零向Web层传递的系统inset；可透传路径不加顶部padding，注入剩余CSS inset |
| WebView | mobile/index.html已有viewport-fit=cover。SystemBars将原生物理像素按density换算，注入--safe-area-inset-top。它不是MainActivity旧的--native-safe-area-top变量 |
| MainActivity桥接 | 在WebView上读取insets，写入--native-safe-area-top/bottom。CSS当前没有消费native-top，因此不能将问题误报为该变量被重复相加。原有缓存升级逻辑与底部桥接本轮未修改 |
| AppShell | .app-shell始终padding-top:32px，即--app-top-safe-space；不区分原生是否已经避让，亦不根据真实剩余inset调整 |
| PageHeader | 全页面共享10px普通margin-top，48px一级顶栏。二级sticky Header复用外壳安全位置，不额外占用顶部布局高度 |
| 页面spacing | Calculate只缩短Header到正文间距；Records、Insights、Settings、高级设置、应用信息、电解液管理、标曲管理没有各自再次读取top系统inset |

已安装依赖源码是本次行为判断依据；未使用手机品牌、截图像素或更新版依赖API推断当前实现。官方配置说明可参阅[Capacitor配置文档](https://next.capacitorjs.com/docs/next/config)，以本项目安装版本的源码分支为准。

## 2. 根因与确认范围

静态代码确认的额外留白链路：**Capacitor原生父容器已避让状态栏 → AppShell仍添加固定32px“安全留白” → Header再加10px正常视觉间距**。

另一种设备路径是edge-to-edge，原生顶部padding为0，但同样使用固定32px，无法准确适配实际状态栏/挖孔高度。因此不能笼统称为env与native-top相加：修复前top CSS没有使用这两个变量；问题是固定安全补偿与运行时原生策略不一致。

该链路已经通过源码和浏览器几何夹具确认。用户两台实际设备的WebView版本、真实insets与对应原生路径尚未采集，不宣称已经在设备上确认或消除留白。

## 3. 最小修复

- 保持SystemBars现有css策略，在capacitor.config.json显式声明，不禁用edge-to-edge，也不更换原生系统栏实现。
- 移动入口在首次React渲染之前用现有getRuntimePlatform设置html data-runtime。
- Android专用规则将--app-top-safe-space改为 `var(--safe-area-inset-top, env(safe-area-inset-top, 0px))`。注入的显式0必须优先，不能与env取max或相加。
- AppShell是唯一Web主内容顶部inset消费者：原生已完整避让时消费0；edge-to-edge时消费SystemBars提供的剩余真实inset。
- 保留10px普通Header间距、原二级sticky位置、Sheet、底部导航及滚动机制。Web版保留原32px视觉留白。
- 没有固定状态栏高度、负margin、厂商特判或页面专用补偿。

## 4. 修改文件

| 项目相对路径 | 目的与核心变化 |
| --- | --- |
| app/globals.css | Android根变量使用真实剩余inset，保留外壳单一消费点 |
| src/mobile/main.tsx | 首次渲染前标记运行平台，覆盖正常/启动/错误外壳 |
| capacitor.config.json | 显式锁定既有SystemBars css策略 |
| src/tests/androidSafeArea.test.ts | 3项顶部责任、平台初始化和跨页面源码契约回归 |
| docs/ui/GLOBAL_UI_SPEC.md | 将固定Android32px契约改为剩余inset责任模型 |
| docs/ANDROID_SAFE_AREA_AUDIT_FIX_REPORT_2026-09-30.md | 本报告 |
| work/safe-area-audit.html、work/android-safe-area-model-393.png | 独立浏览器布局夹具和截图，不是产品页面或真实设备数据；未打入本次APK |

Capacitor sync还重新生成Android资产目录中的配置和Web资源，属于构建产物。MainActivity、主题、manifest、版本号、计算、记录、母版、筛选、provenance、数据库与backup schema均未修改。

## 5. 页面与几何回归

393×852浏览器视口逐页检查：Calculate、Records、Insights、Settings、高级设置、应用信息的Header顶部均为42px（Web原32px+10px），无横向溢出；二级返回按钮与返回计算按钮点击正常。该检查证明Web没有布局回退，不代替Android真机状态栏检查。

独立夹具复用实际构建CSS，检查三种Android模式：

| 模拟场景 | 原生避让 | CSS剩余inset | Header顶部 | 扣除系统inset后的视觉间距 |
| --- | ---: | ---: | ---: | ---: |
| 原生已避让 | 24px | 0px | 34px | 10px |
| Edge-to-edge | 0px | 24px | 34px | 10px |
| 更大挖孔/刘海inset | 0px | 48px | 58px | 10px |

这些24/48px仅是测试输入，不是生产代码假设的状态栏高度。真实浏览器测量确认显式0不额外消费、不同inset之后视觉间距一致；截图标明非真机。Header/外壳布局未新增滚动或导航机制，Sheet实现与返回语义未修改。

## 6. 多设备状态

**Real-device multi-device verification NOT VERIFIED.** 本机没有可用的两台Android设备/模拟器验收结果。正常设备A与过空设备B仍需分别真机验证，尤其检查状态栏不遮挡标题、旋转/返回不跳动、Sheet和底部导航不回退。

## 7. 实际质量门与APK

| 命令 | 结果 |
| --- | --- |
| npm test | PASS：41文件，340项测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS（由android:debug内android:sync实际执行） |
| npm run android:debug | PASS：Gradle BUILD SUCCESSFUL，154 tasks，27 executed/127 up-to-date |
| git diff --check | PASS |

非阻塞提示：Vite资源包大于500kB、vinext静态路由分类、Gradle flatDir/弃用与Git LF/CRLF。

本次debug APK：`D:\GPT\projects\electrocatalysis-lab\android\app\build\outputs\apk\debug\app-debug.apk`，4,967,323字节。版本保持1.0.58/versionCode59，本轮未生成独立副本APK，未执行安装。测试夹具在APK构建完成后生成，不包含在APK中。

## 8. Git

未commit，未push。保留已有工作区修改。
