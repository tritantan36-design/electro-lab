# Android系统Back统一适配交付

## 1. 修改前导航审计

- 一级导航：ElectroCatalysisAppInner的tab React state（计算/记录/洞察/设置），不是URL Router。
- 二级导航：Settings的useSettingsPageState reducer；标曲类型/详情/编辑通过局部React state。Records与Insights共用useRecordDetailNavigation及来源记录返回栈。
- Sheet/Modal：状态分散在页面中，全部带role=dialog的浮层最终使用共享BottomSheet；ConfirmSheet、SingleSelectSheet同样复用它。
- 编辑态：母版编辑Sheet、模板详情页、手动/拟合标曲编辑页。现有X/取消/onBack负责退出，没有统一dirty确认机制，本次复用其既有规则。
- 原有代码无backButton监听、无exitApp调用、未安装@capacitor/app；默认原生Back不理解React UI层级。因此不能依赖WebView canGoBack判断UI父层。

## 2. 最终优先级

Overlay → Editor → Secondary Page → Internal State → Exit。

同级浮层通过实际DOM先后顺序选最上层；没有DOM锚点时使用注册顺序。选择后仅执行一个close，不继续向下。150ms防重入保护等待React状态提交，不新增双击退出提示。

- Calculate选择电解液、反应、标曲、材料/筛选、确认及修订浮层：调用对应onClose。
- 母版删除确认：第一次取消确认并返回保留的编辑输入；第二次退出编辑回反应母版列表；再一次关闭列表回母版管理；之后回设置。
- 高级设置、应用信息、诊断、数据管理等：复用SettingsSubpageHeader的onBack。
- 标曲详情/编辑：复用当前父页面回调，类型详情回标曲管理、编辑回调用方；创建向导浮层复用现有关闭行为。
- 实验详情/来源记录：复用RecordDetailPage onBack及原来源返回栈。
- 洞察排名/原始实验展开：无详情时一次仅收起一个内部展开状态，不清空筛选。
- 四个Tab根节点没有注册层时退出，不调用快速计算FAB。

## 3. 实现结构

UI层只注册action；平台层只订阅事件，不import业务页面。

- src/navigation/backController.ts：纯resolver、轻量注册表、单层消费和防重入。
- src/navigation/useBackLayer.ts：组件生命周期注册/注销，更新最新callback；不创建任何原生监听。
- src/platform/androidBack.ts：只在Capacitor原生Android注册App.addListener('backButton')，root时调用App.exitApp；卸载仅remove自己的handle，晚到注册也清理。
- App根组件的空依赖effect创建监听。页面切换不重建监听；StrictMode/HMR卸载会清理及屏蔽已废弃回调。
- BottomSheet X与系统Back使用同一onClose；设置/记录/标曲的UI返回与系统Back使用同一onBack。没有新增dirty判断或数据写回。

依照[Capacitor App官方说明](https://github.com/ionic-team/capacitor-plugins/blob/main/app/README.md)，增加@capacitor/app 8.1.1并sync Android。同步生成的Gradle依赖包含capacitor-app；本地AppPlugin源码确认存在监听时通知JS而非WebView历史回退。未改MainActivity、Manifest、Predictive配置、横向滑动或Sheet拖动/视觉。

## 4. 修改文件

以下路径相对D:/GPT/projects/electrocatalysis-lab。

| 文件 | 修改目的及核心变化 |
| --- | --- |
| src/navigation/backController.ts | Back层优先级解析及一次消费 |
| src/navigation/useBackLayer.ts | UI action生命周期注册 |
| src/platform/androidBack.ts | 单一原生Android监听/退出与清理 |
| src/app/ElectroCatalysisApp.tsx | 根effect接入监听 |
| src/components/shared/BottomSheet.tsx | 所有共享浮层接入原onClose |
| src/ui/settings/shared/SettingsPrimitives.tsx | 设置二级页原onBack，模板编辑支持editor类别 |
| src/ui/settings/SettingsPageContent.tsx | 标曲管理/类型详情/两种编辑注册原返回；模板页明确editor优先级 |
| src/ui/pages/RecordDetailPage.tsx | 复用详情/来源记录原返回栈 |
| src/ui/pages/InsightsPage.tsx | 展开状态单层关闭，不更改筛选 |
| src/tests/androidBack.test.ts | 新增17项priority/lifecycle/契约测试 |
| package.json及package-lock.json | 新App插件依赖；保留已有修改和版本 |
| android/app/capacitor.build.gradle及android/capacitor.settings.gradle | cap sync生成App插件依赖 |
| docs/ui/GLOBAL_UI_SPEC.md | Android返回冻结契约 |
| docs/ANDROID_BACK_NAVIGATION_REPORT_2026-09-30.md | 本报告 |

## 5. 测试

17项新增测试覆盖：四级resolver、四Tab根退出、选择Sheet仅关闭自身、确认→编辑→列表逐层消费、快速重复事件、Advanced Settings/App Info/Curve Detail/Template Editor返回callback、层卸载、共享UI接入契约、Web/iOS不注册、Android事件/退出代理及卸载、异步监听晚于卸载清理。

这些为控制器单元测试及源码契约，不等于真机手势验证。共享UI原有测试均保留并通过。

## 6. 质量门及APK

| 命令 | 实际结果 |
| --- | --- |
| npm test | PASS，44文件/366测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS（android:sync内执行） |
| npm run android:debug | PASS，BUILD SUCCESSFUL |
| git diff --check | PASS |

APK：android/app/build/outputs/apk/debug/app-debug.apk，4,968,048字节，版本保持1.0.58/versionCode59。

SHA256：D10F4EA120F754D52B240EBB517F2088683E3936A3F14128ECA2167268FAF897。

未生成额外副本APK。构建仍有大chunk、Web路由静态分类、Gradle flatDir和deprecation非阻塞提示。npm安装报告整个现有依赖树27项安全问题（1 low/8 moderate/17 high/1 critical），未执行破坏性audit fix或扩大依赖升级范围；首次默认npm缓存写入受限，改用D:/GPT/npm-cache后安装成功。

## 7. 真机与Git

Android real-device Back verification NOT VERIFIED。

本环境未取得可用Android真机验证通道（现有SDK platform-tools/adb不可用），未安装到用户手机、未声称系统手势/三键Back已实测。仍需真机按Sheet、确认叠加、二级页、编辑、根退出顺序验收。

未改FE/产率、记录/数据库/backup/provenance、母版规则、筛选、Sheet视觉和版本号；保留其他工作区修改。未commit，未push。
