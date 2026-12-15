// Codex MCP transport adapter, based on upstream plugins/codex/mcp-server.mjs.
// Upstream: Copyright (c) 2026 ranxianglei; see THIRD_PARTY_NOTICES.md.
import { spawn } from 'node:child_process';
import { resolveEngine } from './runtime.mjs';
export function startBridge({ env = process.env, input = process.stdin, output = process.stdout, errorOutput = process.stderr, spawnFn = spawn, engine = resolveEngine({ env }) } = {}) {
  // Carry JSON-RPC verbatim, including Codex _meta.threadId. The upstream engine owns binding.
  const child = spawnFn(process.execPath, [engine.mcp], { env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  input.pipe(child.stdin); child.stdout.pipe(output); child.stderr.pipe(errorOutput);
  child.stdin.on('error', error => { if (error.code !== 'EPIPE') errorOutput.write(error.message + '\n'); });
  input.once('end', () => child.stdin.end());
  child.once('close', () => input.unpipe(child.stdin));
  return child;
}
