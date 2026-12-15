#!/usr/bin/env node
import { startBridge } from '../src/bridge.mjs';
try {
  const child = startBridge();
  child.once('error', error => { console.error('[bili-codex] ' + error.message); process.exitCode = 1; });
  child.once('exit', code => { process.exitCode = code ?? 1; process.stdin.destroy(); });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { child.kill(signal); });
} catch (error) { console.error('[bili-codex] ' + error.message); process.exitCode = 1; }
