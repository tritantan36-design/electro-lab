# Worker 预览与工程 CI

本项目 Web 发布目标为 Cloudflare Worker。生产本地预览运行 `npm run build` 后执行 `npm start -- --host 127.0.0.1 --port 4173 --strictPort`。start 通过当前 Vite/Cloudflare 插件加载已构建 Worker。开发入口仍为 npm run dev。独立 Node SSR 部署作为另行评估任务。

预览验收需在隔离浏览器上下文确认首屏交互、脚本和样式、主要页面切换和刷新、service worker、离线重启与恢复联网。HTTP 200 只能证明请求响应。

普通 GitHub CI 使用现有 npm-run 包装器保存各轮原日志及hash，另执行四组实时安全审计。失败后上传范围仅为 outputs/npm-logs 与 outputs/ci-evidence，不包含签名目录、真实数据库或整个工作区。raw npm 日志来自固定公共registry工程命令和合成测试，不向命令注入签名凭据。上传失败不能视为证据保全成功。可处理的中断由包装器归档；强制杀死runner可能无法完成归档或上传，必须从对应run判断。

CI使用contents:read，不提供发布权限，不执行签名Release或Stable晋升。远程状态以对应提交的真实GitHub run为准。本轮仅本地修改配置和验证，REMOTE_CI_PENDING。

上传配置依据 [GitHub官方upload-artifact用法](https://github.com/actions/upload-artifact)。CI artifact有30天保留期，永久发布证据仍按项目本地证据保留制度管理。
