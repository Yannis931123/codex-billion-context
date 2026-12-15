# Codex Billion Context

Codex 的 billion-context 集成适配器：提供独立引擎安装、MCP 转发、诊断和 Codex CLI 启动入口。**本项目使用 [billion-context](https://github.com/ranxianglei/billion-context) 和 [acp-kernel](https://github.com/ranxianglei/acp-kernel)**；实际压缩、恢复、检索与代理路由由原版引擎提供。

原版已经包含 Codex 支持。本项目基于它的 `plugins/codex/mcp-server.mjs` 做独立打包及运行时适配，固定 `billion-context@0.1.219`，不依赖 DSH，不使用钩子，也不重写压缩引擎。

**只安装 MCP 插件不会让已运行的 Codex Desktop 聊天流量自动经过压缩代理。** 本项目提供的模型路由入口是原版 `bili codex` CLI 启动器；Desktop 可加载工具，但完整压缩必须有宿主流量路由及当前会话绑定的证据。也不会改变模型自身的硬上下文上限。

## 安装与启动

需要 Node.js 22+、npm 或 pnpm，以及可用的 Codex CLI。当前本机验证是 Windows / Codex 0.178.0-alpha.5。

先安装独立运行时；无需安装本项目的 npm 依赖：

```sh
git clone https://github.com/Yannis931123/codex-billion-context.git
cd codex-billion-context
node bin/cli.mjs setup
```

setup 安装固定版本到 `CODEX_HOME/billion-context/runtime/0.1.219`，默认 CODEX_HOME 为用户目录 `.codex`。只写独立版本目录，使用 `--ignore-scripts`；不修改 Codex 的 config.toml。引擎自己的代理启动、证书和路由行为由上游管理。

安装 Codex 插件：

```sh
codex plugin marketplace add Yannis931123/codex-billion-context
codex plugin add codex-billion-context@yannis-billion-context
```

在源码目录检查代理，再通过原版入口启动一场新的 Codex CLI 会话：

```sh
node bin/cli.mjs proxy status
# 如果尚未运行代理：
node bin/cli.mjs proxy start
node bin/cli.mjs doctor
node bin/cli.mjs launch --
```

可以把 Codex 参数放在 `launch --` 后面。启动器原样调用上游 `bili codex`，由上游负责当前版本的认证、代理、TLS 及清理。不要同时另装同名 `bili` MCP 服务；若原版已注入服务，以 `codex mcp list` 和宿主工具列表为准，避免重复工具。上游的系统及认证要求见 [Codex 客户端文档](https://github.com/ranxianglei/billion-context/blob/ef4c78e8145d403fe6a2ae557465d343ee400c2e/docs/clients.md)。

Desktop 使用时，重开会话以加载 MCP。可诊断、调用工具，但 doctor 的 `toolsReachable: true` 仅代表工具接口可达，`compressionActive` 会明确显示 `unverified`。本项目没有修改 Desktop 的供应商或网络配置。

## 工具与会话绑定

工具列表直接读取原版代理 manifest，通常包含 `compress`、`decompress`、`search_context`、`acp_status`，不在适配器里复制 schema。

先调用 `acp_status` 确认当前会话和可折叠范围，再进行压缩；保留决策、约束、待办和精确标识，必要时通过 decompress 找回原始细节。会话未路由时，工具报错或返回不可压缩状态应如实处理。

Codex 原生 `_meta.threadId` 会原样经过 MCP 桥接，原版引擎用它覆盖过时的环境会话 ID。不要通过“最近会话”兜底来操作其他聊天。

## 配置

| 环境变量 | 含义 |
| --- | --- |
| `CODEX_HOME` | Codex 数据根目录及默认隔离运行时所在目录 |
| `BILI_CODEX_RUNTIME_DIR` | 替换版本运行时目录；setup 与 MCP 需使用相同值 |
| `BILI_MCP_ENTRY` | 显式指定固定版本的 `dist/mcp.js` 绝对路径；无效则报错，不静默回退 |
| `BILI_MCP_PROXY` | 使用已有的 Bili 代理地址；未设置时由原版发现配置 |
| `BILI_CONVERSATION_ID` | 原版环境绑定渠道；原生每次工具调用的 threadId 优先 |

查找顺序：显式入口 → 隔离版本目录 → 项目依赖 → 常见全局安装目录。所有候选都必须是固定版本且包含构建文件。更换引擎版本需要修改 engine.json 并重新验证，不能以浮动 latest 替代。

## 验证与许可证

```sh
node --test
```

默认测试检查路径优先级、版本拒绝和包含中文/emoji 的字节透明传输。额外的真实引擎集成测试使用本地模拟 HTTP 代理验证工具发现和原生会话绑定，不修改用户代理：

```powershell
$env:BILI_TEST_ENGINE_ROOT = Join-Path $env:USERPROFILE '.codex/billion-context/runtime/0.1.219/node_modules/billion-context'
node --test
```

没有设置该变量时集成测试会跳过。真实模型流量的端到端压缩需在已路由会话中验证，本项目不把工具可达或模拟代理测试当作完整压缩成功。

适配代码使用 [MIT](LICENSE)；上游引擎及衍生桥接部分需保留 [上游完整许可与额外署名条款](UPSTREAM_LICENSE)。来源及映射见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 和 [SOURCE_MAPPING.md](SOURCE_MAPPING.md)。本项目非 OpenAI 或上游官方版本。
