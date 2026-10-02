# Phase 7D 真机验收清单

Real-device acceptance: USER-OWNED / NOT VERIFIED BY CODEX

本清单供用户执行；所有项目初始状态均为 NOT TESTED。自动化 DOM/Java 测试与 Android 编译不能代替真机。不得将以前版本的验收结果当作本轮验收。

## 测试包与设备记录

- 本轮 debug APK：android/app/build/outputs/apk/debug/app-debug.apk
- APP_VERSION：1.0.58；versionCode：59（按要求未提高）
- APK SHA256：B5E22D3180875F6224B4C433423057E242E9A0E6F46C7ED442D2FBCD2D2EA259
- 设备型号 / Android / WebView 版本：待用户填写
- 导航方式 / density / 显示缩放 / 字体缩放：待用户填写
- 安装方式 / 原版本 / 签名兼容性 / 测试日期：待用户填写
- 开始前自行保存备份；无需卸载，不删除 IndexedDB 或业务 localStorage 来模拟缓存故障。

## Safe Area

| 项目 | 操作与观察 | 初始状态 |
| --- | --- | --- |
| 手势导航 | 四个根页面、深层页面、Sheet 底部无额外倍数抬高/遮挡 | NOT TESTED |
| 三键导航 | 同一流程，内容与按钮不落入系统导航区域 | NOT TESTED |
| 不同 density | 条件允许时分别测试；检查 inset 是 CSS px，非原始物理 px | NOT TESTED |
| 显示/字体缩放 | 修改系统显示或字体大小后重新进入，无遮挡和横溢 | NOT TESTED |
| 挖孔/非挖孔 | 顶部留白不重复，横竖屏切换无重复补偿 | NOT TESTED |
| BottomSheet 底部 | 短内容、长列表、最后按钮可见，底部仅普通间距+剩余 inset | NOT TESTED |
| 深层页面 | Phase 7E 已移除 FAB；顶部返回/导航保留，不新增键盘补偿 | NOT TESTED |
| bottom navigation | 所有 Tab 导航区域可点击，不与系统栏重叠 | NOT TESTED |
| IME 打开/关闭 | 输入时不把键盘高度算入普通安全区；关闭后位置恢复 | NOT TESTED |
| 页面重载/旋转 | 缓存迁移成功重载后安全区仍正确 | NOT TESTED |

## Android IME / 底部导航补充（2026-10-01）

Real-device IME acceptance: USER-OWNED
Android keyboard + bottom navigation: NOT VERIFIED

- [ ] Calculate 数字输入键盘打开后 Bottom Nav 不上移 — NOT TESTED
- [ ] Calculate 文本输入键盘打开后 Bottom Nav 不上移 — NOT TESTED
- [ ] Settings 输入时 Bottom Nav 不上移 — NOT TESTED
- [ ] 模板编辑输入时 Bottom Nav 不上移 — NOT TESTED
- [ ] 标曲编辑输入时 Bottom Nav 不上移 — NOT TESTED
- [ ] Bottom Sheet 输入时不出现双重抬升 — NOT TESTED
- [ ] focused input 不被键盘遮挡 — NOT TESTED
- [ ] 键盘关闭后页面位置稳定 — NOT TESTED
- [ ] 手势导航模式 — NOT TESTED
- [ ] 三键导航模式 — NOT TESTED

同时记录普通/短/长浮层、旋转重载、Android 与 WebView 版本及键盘类型。Android 29 及以下的兼容 inset 属近似信息，须特别核对 IME 通知与输入 reveal；浮动/分屏键盘也不能用自动化模拟结果证明。所有项目由用户执行后填写。

## Android Back

| 项目 | 操作与观察 | 初始状态 |
| --- | --- | --- |
| 一级根页面 | 分别从四个根 Tab 返回，沿用退出语义，不强制跳计算 | NOT TESTED |
| 二级页面 | 一次返回只回上一层，与可见返回按钮一致 | NOT TESTED |
| Sheet / Select | 系统返回只关闭当前 Sheet，底层页面保留 | NOT TESTED |
| Confirm + Editor | 第一次关确认，第二次关编辑，不穿透两层 | NOT TESTED |
| 未保存 Editor | 系统返回和 X 触发同一个原有关闭/未保存处理 | NOT TESTED |
| 嵌套 overlay | 多层弹窗按最上层顺序返回，快速连按不重入 | NOT TESTED |
| 软键盘打开 | 观察系统 IME 与应用返回先后，记录 OEM 差异 | NOT TESTED |
| 恢复 busy | 备份恢复期间 Back/X/取消不能中途关闭或重复启动；完成后恢复正常 | NOT TESTED |

## Bottom Sheet / 交互

| 项目 | 操作与观察 | 初始状态 |
| --- | --- | --- |
| 短内容 | 保持内容自适应、拖动条和居中标题，不出现固定大空白 | NOT TESTED |
| 长列表 | 正文纵向滚动，header/关闭按钮不参与正文滚动 | NOT TESTED |
| 长电解液文字 | 只溢出的文本区域横滑，页面/Sheet 不整体横向滚动 | NOT TESTED |
| X / 遮罩 / 取消 / 确认 | 关闭对象正确，不误关底层，busy 时遵守保护 | NOT TESTED |
| 模板拖动 | 仅手柄可拖，正文正常 pan-y；拖动取消不重排、不残留动画 | NOT TESTED |
| 清除筛选 | X 可独立点击，不同时打开筛选；44px 热区手感正常 | NOT TESTED |
| 外接键盘（如有） | 初始焦点进入、Tab/Shift+Tab循环、Escape逐层关闭、关闭返回trigger | NOT TESTED |
| 屏幕阅读器（如有） | 标题、关闭、清除的名称可理解；记录焦点与背景读取行为 | NOT TESTED |

## Cache Migration / 覆盖升级

| 项目 | 操作与观察 | 初始状态 |
| --- | --- | --- |
| 旧版本覆盖安装 | 同签名安装；记录/草稿/标曲/模板保留 | NOT TESTED |
| 新 versionCode 覆盖安装 | 待之后获得单独授权的新 vc 测试包，验证 Java 迁移触发 | NOT TESTED |
| 缓存存在时升级 | 新包资源正确加载，不显示旧页面；业务数据不被清理 | NOT TESTED |
| 升级首次启动 | 清理完成才标记；结果成功后一次重载，不反复重载 | NOT TESTED |
| 第二次启动 | 已成功 marker 不重复清理；数据正常 | NOT TESTED |
| 清理失败/超时（如可构造） | 不写成功标记，原生迁移不阻塞 App，后续启动重试 | NOT TESTED |
| 失败后成功（如可构造） | 真实成功后才写 marker，之后不重复执行 | NOT TESTED |
| 同 vc59 调试包限制 | 已有 Java vc59 marker 不因源码变化自动重跑；TS marker 仍是独立版本3 | NOT TESTED |

当前包没有提高 versionCode；不能只用同 vc 覆盖安装证明新 vc 升级行为。已有旧成功 marker 不会被本轮自动删除；该发布治理限制属于 A07。

## 用户填写方式

执行后由用户将状态改为实际结果并记录设备、复现步骤、截图/日志、影响范围。无法执行的项目保持 NOT TESTED，不替换成推测通过。出现业务数据丢失、旧资源未更新或恢复部分失败时，停止扩大测试，保留备份与日志供后续定位。
