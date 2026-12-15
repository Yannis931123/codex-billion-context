import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ENGINE, runtimeDir, resolveEngine, inspectEngine, packageManager } from '../src/runtime.mjs';

async function fixture(t, version = ENGINE.version) {
  const root = await mkdtemp(path.join(tmpdir(), 'bili-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'dist'));
  await writeFile(path.join(root, 'package.json'), JSON.stringify({ name: 'billion-context', version }));
  await writeFile(path.join(root, 'dist', 'mcp.js'), ''); await writeFile(path.join(root, 'dist', 'index.js'), '');
  return root;
}
test('uses versioned isolated runtime honoring CODEX_HOME', () => {
  assert.equal(runtimeDir({ CODEX_HOME: '/custom' }, '/user'), path.join('/custom', 'billion-context', 'runtime', ENGINE.version));
  assert.equal(runtimeDir({ BILI_CODEX_RUNTIME_DIR: '/override' }), '/override');
});
test('explicit engine entry is validated and preserved exactly', async t => {
  const root = await fixture(t); const entry = path.join(root, 'dist', 'mcp.js');
  assert.equal(resolveEngine({ env: { BILI_MCP_ENTRY: entry } }).mcp, entry);
});
test('rejects version mismatch, unbuilt runtime, and relative explicit paths', async t => {
  const root = await fixture(t, '0.0.1');
  assert.throws(() => inspectEngine(root), /Expected/);
  assert.throws(() => resolveEngine({ env: { BILI_MCP_ENTRY: 'relative/mcp.js' } }), /absolute/);
  const built = await fixture(t); await rm(path.join(built, 'dist', 'mcp.js'));
  assert.throws(() => resolveEngine({ env: { BILI_MCP_ENTRY: path.join(built, 'dist', 'mcp.js') } }), /not built/);
});
test('an explicit invalid engine never falls back to a different installation', async t => {
  const root = await fixture(t);
  assert.throws(() => resolveEngine({ env: { BILI_MCP_ENTRY: path.join(root, 'dist', 'other.js') } }), /dist\/mcp.js/);
});
test('finds package manager JS beside Node, without a shell shim', async t => {
  const root = await fixture(t);
  const manager = path.join(root, 'node_modules', 'pnpm', 'bin'); await mkdir(manager, { recursive: true });
  await writeFile(path.join(manager, 'pnpm.cjs'), '');
  const execPath = path.join(root, 'bin', 'node.exe');
  const pm = packageManager({ execPath, env: {} });
  assert.equal(pm.command, execPath); assert.equal(pm.name, 'pnpm'); assert.equal(pm.prefix[0], path.join(manager, 'pnpm.cjs'));
});
