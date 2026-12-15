# 上游源码与适配映射

上游：[ranxianglei/billion-context](https://github.com/ranxianglei/billion-context)，基线 `ef4c78e8145d403fe6a2ae557465d343ee400c2e`，npm 包版本 `0.1.219`。

| 上游文件 | 本项目实现 | 适配内容 |
| --- | --- | --- |
| `plugins/codex/mcp-server.mjs` | `src/runtime.mjs`, `src/bridge.mjs`, `bin/mcp.mjs` | 入口探测及子进程透明转发，增加固定版本验证、独立运行时、Windows 路径解析与退出处理 |
| `plugins/codex/.codex-plugin/plugin.json`, `plugins/codex/.mcp.json` | 同名清单及 `.agents/plugins/marketplace.json` | 可独立安装的 Codex 插件，显式插件工作目录和环境传递 |
| `docs/clients.md` Codex 章节 | `bin/cli.mjs` | 调用原版 CLI 路由入口；保留上游认证和 TLS 策略 |
| `src/mcp.ts` | 固定 npm 引擎的 `dist/mcp.js` | 直接运行原版实现：动态 manifest、工具 HTTP 转发、Codex `_meta.threadId` 绑定 |

本项目没有复制压缩核心、改写代理请求或生成自制摘要替代原版；实际上下文折叠、恢复、索引与预算归上游。`engine.json` 同时记录 npm 版本和研究时的 Git commit；安装时校验包名/版本和入口存在性，不声称 npm tarball 与该 Git 树逐字节相同。
