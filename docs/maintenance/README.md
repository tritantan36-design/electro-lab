# Active documentation maintenance

当前工程入口：[工程基线](../CURRENT_ENGINEERING_BASELINE.md)；分类入口：[文档索引](../CURRENT_DOCUMENTATION_INDEX.md)。
本目录只维护导航与文档一致性，不是新的发布权威、安全例外或日常产品开发阻断 gate。

```text
node --test docs/maintenance/check-current-documentation.test.mjs
node docs/maintenance/check-current-documentation.mjs
```

检查清单由 active-documentation.json 显式列出：活跃入口的直接本地链接/fragment、工程证据与冻结包来源分区、
current/previous角色和offline状态，以及两份历史入口对原Git文本的等价性。
工程证据引用最后一次已验证的receipt；开发HEAD可以前进，不能拿它改写旧APK来源。
历史报告/旧snapshot中的链接不逐项重新认证，文件存在也不表示旧二进制仍可复验。
外链不联网检查；不跟随reparse，不写文件、不自动修复、不构建、不签名、不改authority。

新增当前状态时替换短入口，不再把整轮日志叠加进去。历史事实写独立报告；需要保留旧入口时固定原Git文本及引用。
修改导航清单或历史pin要有对应审阅，不把缺失/损坏证据通过删除检查项变成PASS。
此检查并不取代exact artifact、live/fresh安全、签名或产品canonical回归。
