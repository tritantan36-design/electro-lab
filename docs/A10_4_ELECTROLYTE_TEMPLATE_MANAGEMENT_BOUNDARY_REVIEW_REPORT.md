# A10-4 Electrolyte Template Management Boundary Review Report

## 1. Executive Summary

2026-10-10。DECISION A: **NO FURTHER EXTRACTION NEEDED**。现有 Page、Editor、PointerSort 已有清晰 UI 边界；Settings 父层只有 route/context/entry 与回调接线。没有新 Shell/Container/Coordinator，没有生产源码迁移。唯一非文档改动为现有 Chromium suite 增加一项真实键盘排序回归。

## 2. Scope / Non-Scope

本轮仅审查电解液模板管理边界、复用现有测试并补强明确缺口、更新架构记录。
不改变四反应 owner、aggregate、schema、preferences、科学计算、LabApi、application commands、repository/Dexie、CSS/文案/图标、Calculate routing/Back、版本、依赖、签名和 security exception。未构建或签名 APK，未执行 Release/Stable promotion/tag/push。

## 3. Starting Git / Source Identity

起点实际 clean HEAD: `e5443e28ef91ef51223f2d3441d109f5877fa3d5`。
已检查 HEAD、最近20项 log、status、unstaged/staged names 和 diff --check；无已有修改或暂存项。
本轮重新运行 release-metadata.mjs 的 sourceDigest（electrocatalysis-source-v2-lf）：
`e96b3524a5e483f51bbd65a40500f9be43cae75b231c71edcca61a2c4bef0723`。
不是直接采用历史报告中的值。

## 4. Existing Electrolyte Architecture

```text
SettingsPageContent: section / Calculate owner / return callback
  → ElectrolyteTemplatesPage: selectedOwner / local list / editor / confirmations
      → ElectrolyteTemplateEditor: controlled form only
      → useTemplatePointerSort: pointer / keyboard / geometry / scroll / cleanup
      → electrolyteTemplateCommands: owner-scoped immutable commands
      → parent callbacks → useElectroLab → preferences
Calculate return → refreshCalculationSource("electrolytes") → preference normalize
```

实际文件为 src/features/experiments/electrolytes.ts，不另造 reactionElectrolyteTemplates 生产模块。
LabApi 是 ReturnType<typeof useElectroLab>；updateElectrolyteTemplates / restoreDefaultElectrolyteTemplates 仍属于原 hook。

## 5. Boundary Review

Page 是独立 UI owner：持有 selectedOwner、templates、editingId、draftName/Text、confirmDelete/Restore，组成原 BottomSheet/ConfirmSheet。
Editor 是纯受控表单：接受值和回调，无 state、storage、business command 或路由所有权。
PointerSort 是唯一排序生命周期 owner：pointer capture、5px activation、variable-height slot geometry、dead band、RAF edge scroll、160ms settling、keyboard selection、blur、cancel/unmount cleanup。
Settings 不重复管理上述 state 或生命周期。

## 6. Coupling Inventory

| 项目 | 结果 | 实际依据 |
| --- | --- | --- |
| A 父层含专用列表 JSX | NO | 仅 render ElectrolyteTemplatesPage |
| B 父层含专用 editor JSX | NO | editor/confirm composition 在 Page |
| C 父层实现 add/copy/delete/reorder | NO | Page 调用原 application commands |
| D 父层持有 pointer/key/scroll 生命周期 | NO | 独立 useTemplatePointerSort |
| E 父层组装过多专用 state/props | NO | 六个窄 props：owner、map、update、restore、Back、toast |
| F 父层仅 route/context/entry owner | YES | section 和管理上下文决定入口；原返回回调不动 |

不是因为文件仍有总行数就继续拆分；这些 props 是现有业务 owner 的正常桥接。

## 7. Decision

**DECISION A / NO FURTHER EXTRACTION NEEDED**。
不执行最小迁出，不新增 forwarding-only 文件。原 ElectrolyteListContainer 是 Page 私有展示 helper，不改其 Settings sheet / Calculate scoped secondary page 分支。
生产代码零改动；允许的必要测试补强见第12节。

## 8. Owner / Reaction Isolation

四个 owner 分别为 no2-to-oxime、no3-to-oxime、no2-to-nh3、no3-to-nh3。
commands 只 replace 当前 map key；相同默认 ID 不导致跨 owner 编辑。
normalize 保留显式空列表/顺序/hidden；legacy shared edits 只兼容到 Oxime。startup ammonia seeding 与 backup normalize 分离。
reactionElectrolyteTemplates suite 的 B1/B3、B2、copy/edit、B4、B5、B6、B7 和 scoped backup roundtrip 覆盖这些契约；未改业务测试或数据模型。

## 9. Add / Edit / Copy / Delete / Restore

Page save 保留名称/文本非空检查和原 createId；成功才关闭 editor。
save/copy/delete/reorder 通过原 commands → onUpdateTemplates(owner, next[owner])。
默认项删除为 hidden，自定义项真实移除；restore 恢复默认内容/顺序/hidden，保留自定义，其他 owner 不动。
对应测试：
- "keeps copy and edit inside the owner even when default IDs match another reaction"
- "B4: truly removes custom NH3 templates without changing Oxime"
- "B6: restores hidden/edited system defaults and default order, preserving custom templates"
- "round-trips every scoped list, order, hidden default, custom and explicit empty list through backup and settings restore"
- "rolls back every scoped list and earlier settings writes when restoring settings fails mid-operation"

持久化仍为 best-effort preferences，不宣称此页面新增 Dexie 事务。原 hook 两入口先检查 restoreRef.current.busy；写失败仍保留 hook 内存值并返回失败消息，而 Page local list 仅在 ok 时接收新值。此次不修订或强化该既有失败语义。

## 10. Pointer / Keyboard / Scroll Lifecycle

templatePointerSort suite 覆盖 activation/dead band、variable-height offsets、bounded edge velocity、owner-scoped reorder/hidden persistence 和 UI source contracts。
phase7dInteraction 原真实 Chromium 测试 "pointer drag starts only on handle; pointercancel settles without reorder; body remains pan-y" 覆盖 handle-only、cancel 后 no reorder 与 busy settle。
本轮增加 "A10-4 keyboard sorting activates explicitly, respects edges and clears on blur or finish"：未激活方向键不排序、Space/Enter 激活/结束、上下边界不提交、有效方向键触发回调、blur 清除、Escape 关闭/reopen 后未激活且不 busy。
既有 fixture 不变；该 fixture 回调只计数，不伪称新增测试已验证整个持久化链。真实列表排序持久化由原 command roundtrip 测试覆盖。
Page source 已核对 sort.busy 禁止编辑/新建/恢复操作，close 调用 cancel；hook cleanup 取消 RAF/timer。完整键盘/边缘滚动/卸载的每种组合并非全部有端到端测试，报告区分源码审查、数学测试与真实 DOM 证据，不夸大覆盖。

## 11. Settings / Calculate Navigation

Settings 内部通过原 section 入口进入 aggregate 页面；backHome 返回设置。
phase7eWorkflow "A10-1 home entries retain their destinations and Back returns without mutating curves or records" 实测电解液入口/返回。
Calculate managementContext 传固定 reactionId，直接显示 scoped list；backHome 仍用 onReturnCalculate，未引入新 route owner。
calculateManagementWorkflow 四反应参数化 "%s scopes all three managers and returns unchanged draft" 覆盖 owner、返回、focus/draft。
"electrolyte edit refreshes selector without rewriting snapshot; editor Back1 then Calculate Back2" 实测编辑刷新但保留原实验条件，第一次 Back 关闭 editor、第二次返回 Calculate。
"%s leading action remains keyboard reachable with nested Escape/trap and original focus return" 覆盖 electrolyte selector 键盘/焦点。
App 返回先 await refreshCalculationSource，失败保留管理界面/草稿并 toast。refresh 不 setInput，历史快照仍冻结。
androidBack suite 验证 overlay/editor/secondary 顺序、重复 Back 防护及注册清理。

## 12. A09 Test Maintenance

仅 src/tests/phase7dInteraction.test.ts 增加35行/1项键盘行为测试；复用既有 interaction fixture、生产 hook 和浏览器启动配置。
没有新增 production/helper/hook owner，没有复制昂贵端到端 suite，没有将 owner persistence unit 测试冒充 DOM 测试。
source digest 因测试文件属于 canonical source 集合而合法变化；不是“生产未改所以 digest 必须不变”。

## 13. Tests / Gates

- 起点定向 baseline：11 files / 147 tests PASS。
- 起点额外全量：72 files / 908 tests PASS（新增测试前加载）。
- 最终定向（原11 suites + phase7dInteraction）：12 files / 168 tests PASS。
- 最终全量：72 files / 909 tests PASS。
- npm run lint：PASS，0 warnings。
- npm run typecheck：初次和补测后两次均 PASS。
- git diff --check：PASS；提交前另查 cached --check。

Review-only 路径无 production/shared hook/routing/Back/LabApi/storage 改动，不要求 build/build:mobile/Android Debug；本轮均未执行。额外全量用于确认测试维护未污染现有套件，不构成 APK 验证。

## 14. Stable Artifact Boundary

重新递归枚举 outputs/releases、outputs/apk；另枚举 docs/LOCAL_STABLE_AUTHORITY.json、package.json、root/tooling locks、src/config/appMeta.ts、release-signing-policy.json/.mjs、security-exception-policy.mjs。
逐路径读取 SHA256，比较起点/终点路径并集：实际126文件，0 path/hash变化（数量不是通过条件）。
canonical authority 与 outputs/apk/LATEST_STABLE.json 逐字节一致。
实际冻结 Local Stable 1.0.61 / vc62：
- APK SHA256: `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`
- manifest SHA256: `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`
- executable commit: `5b26010ceef4f13f4dc0297c3230c26a59533d3d`
- frozen source: `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`
- archive: outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/

以上 APK/manifest 为本轮重新读取实际文件的 hash。当前 development digest 不覆盖这些 provenance。
security exception 未改/未重新认证，offline recovery 仍 DEFERRED / PENDING / NOT VERIFIED；不声明 public/immutable distribution readiness。

## 15. Final Git / Source Identity

最终 development source: `693cb115a4805985e5b6e95043e3c40dc67685e13c5bb28e4cfd3ab29b561be8`。
与 START 不同，仅因第12节的单测试文件变化；全部生产源码保持原字节。
报告、索引和架构计划不计入 canonical source。
本报告不嵌入包含自身提交的 SHA（避免自引用）；提交完成后的实际 HEAD、clean status、相同 digest/protected 比较记录在本轮最终 handoff。

## 16. Commit / Stopping Point

精确 stage 单测试文件、本报告、CURRENT_DOCUMENTATION_INDEX.md、POST_1_0_61_ARCHITECTURE_PLAN.md，检查 cached names 与 cached --check；不 add . / add -A。
提交主题：`docs: record electrolyte settings boundary review`（包含必要测试补强，无空 refactor commit）。
A10 overall **OPEN**。停在 A10-4；下一步 A10-5 Backup / Restore UI Boundary Review / Extraction 未执行，需另行授权。

## 17. Verdict

边界判断：**A10-4 BOUNDARY REVIEW PASS / NO FURTHER EXTRACTION NEEDED**。
最终定向、全量和静态门均 PASS；精确提交后实际 Git 状态见最终 handoff。没有宣称新 Release/Stable 或执行下一阶段。
