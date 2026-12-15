---
name: billion-context
description: Use billion-context compress, decompress, search_context and acp_status tools for a routed Codex conversation, or diagnose the local compression runtime.
---

This plugin uses billion-context and acp-kernel (https://github.com/ranxianglei/billion-context).
Before compressing, call acp_status to establish the actual current conversation and foldable ranges. Preserve decisions, constraints, pending work and exact identifiers in summaries. Recover exact source with decompress when needed; do not guess omitted code.
Compression only affects model requests that travel through the Bili proxy. Merely installing this plugin or starting the proxy does not intercept an already-running Codex Desktop connection. The tested routing path is the Codex CLI launched with node bin/cli.mjs launch -- <args>. Do not claim that Desktop compression is active without routed-session evidence.
Keep Codex _meta.threadId intact. Do not select the newest proxy conversation to work around a binding error; diagnose the current thread instead.
If setup is missing, run node bin/cli.mjs setup from this plugin directory. It installs a pinned engine into a versioned directory under CODEX_HOME/billion-context/runtime without modifying config.toml. Use doctor to inspect connectivity. It can report reachable tools while compression remains unverified.
No hooks, DSH process, model provider management, or hard model-window expansion is provided by this adapter.
