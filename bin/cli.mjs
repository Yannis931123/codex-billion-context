#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENGINE, resolveEngine, runtimeDir, packageManager, inspectEngine } from '../src/runtime.mjs';
const [command = 'help', ...args] = process.argv.slice(2);
function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', windowsHide: true, ...options });
    child.on('error', reject); child.on('close', code => code === 0 ? resolve() : reject(new Error('Child exited: ' + code)));
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill(signal));
  });
}
try {
  if (command === 'setup') {
    const directory = runtimeDir();
    // Setup touches this isolated versioned runtime only, never Codex config.toml or DSH.
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'package.json'), JSON.stringify({ name: 'codex-bili-runtime', private: true, dependencies: { [ENGINE.package]: ENGINE.version } }, null, 2) + '\n');
    const pm = packageManager();
    await run(pm.command, [...pm.prefix, 'install', '--ignore-scripts'], { cwd: directory });
    const engine = inspectEngine(path.join(directory, 'node_modules', ENGINE.package));
    console.log(JSON.stringify({ installed: engine.version, root: engine.root, next: 'node bin/cli.mjs doctor' }, null, 2));
  } else if (command === 'doctor') {
    const engine = resolveEngine();
    const { resolveProxyOrigin } = await import(pathToFileURL(engine.mcp).href);
    const origin = resolveProxyOrigin();
    let proxyReachable = false, toolsReachable = false;
    try {
      const response = await fetch(origin.replace(/\/+$/, '') + '/__bili/plugin/manifest', { signal: AbortSignal.timeout(5000) });
      if (response.ok) { const manifest = await response.json(); proxyReachable = true; toolsReachable = Array.isArray(manifest.tools?.anthropic) && manifest.tools.anthropic.length > 0; }
    } catch {}
    console.log(JSON.stringify({ runtimeVersion: engine.version, root: engine.root, proxy: origin, proxyReachable, toolsReachable,
      compressionActive: 'unverified: only a routed live session and acp_status can establish compression',
      cli: 'node bin/cli.mjs launch -- <Codex CLI arguments>',
      desktop: 'MCP tools alone do not route an already-running Codex Desktop model connection.' }, null, 2));
    if (!toolsReachable) process.exitCode = 2;
  } else if (command === 'launch') {
    const engine = resolveEngine();
    // Use the upstream launcher so auth, TLS routing, compaction, and cleanup stay upstream-owned.
    // This launches the Codex CLI, not an existing Desktop app. No shell expansion.
    await run(process.execPath, [engine.cli, 'codex', ...(args[0] === '--' ? args.slice(1) : args)]);
  } else if (command === 'proxy') {
    const engine = resolveEngine();
    if (!['start', 'stop', 'status'].includes(args[0]) || args.length !== 1) throw new Error('Usage: proxy start|stop|status');
    await run(process.execPath, [engine.cli, args[0]]);
  } else console.log('Usage: node bin/cli.mjs setup | doctor | launch -- <Codex args> | proxy start|stop|status\nUses billion-context and acp-kernel: https://github.com/ranxianglei/billion-context');
} catch (error) { console.error('[bili-codex] ' + error.message); process.exitCode = 1; }
