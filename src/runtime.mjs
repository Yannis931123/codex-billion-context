import fs from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const ENGINE = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine.json'), 'utf8'));
const require = createRequire(import.meta.url);
export function runtimeDir(env = process.env, home = homedir()) {
  return env.BILI_CODEX_RUNTIME_DIR || path.join(env.CODEX_HOME || path.join(home, '.codex'), 'billion-context', 'runtime', ENGINE.version);
}
function isFile(file) { try { return fs.statSync(file).isFile(); } catch { return false; } }
export function inspectEngine(root) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  if (manifest.name !== ENGINE.package || manifest.version !== ENGINE.version) throw new Error('Expected billion-context@' + ENGINE.version + ', got ' + manifest.name + '@' + manifest.version);
  const mcp = path.join(root, 'dist', 'mcp.js'), cli = path.join(root, 'dist', 'index.js');
  if (!isFile(mcp) || !isFile(cli)) throw new Error('Engine is not built: ' + root);
  return { root, mcp, cli, version: manifest.version };
}
export function resolveEngine({ env = process.env, home = homedir(), localRoot = ROOT } = {}) {
  if (env.BILI_MCP_ENTRY) {
    // An explicit path is a binding, not a hint: reject it instead of silently falling back.
    if (!path.isAbsolute(env.BILI_MCP_ENTRY)) throw new Error('BILI_MCP_ENTRY must be an absolute dist/mcp.js path');
    const engine = inspectEngine(path.dirname(path.dirname(env.BILI_MCP_ENTRY)));
    if (path.resolve(engine.mcp) !== path.resolve(env.BILI_MCP_ENTRY)) throw new Error('BILI_MCP_ENTRY must point to dist/mcp.js');
    return engine;
  }
  const roots = [path.join(runtimeDir(env, home), 'node_modules', ENGINE.package), path.join(localRoot, 'node_modules', ENGINE.package)];
  try { roots.push(path.dirname(require.resolve('billion-context/package.json'))); } catch {}
  if (env.APPDATA) roots.push(path.join(env.APPDATA, 'npm', 'node_modules', ENGINE.package));
  roots.push(path.join(home, '.local', 'lib', 'node_modules', ENGINE.package), '/usr/local/lib/node_modules/billion-context', '/usr/lib/node_modules/billion-context');
  const errors = [];
  for (const root of [...new Set(roots)]) {
    if (!isFile(path.join(root, 'package.json'))) continue;
    try { return inspectEngine(root); } catch (error) { errors.push(error.message); }
  }
  throw new Error('billion-context@' + ENGINE.version + ' runtime not found. Run: node bin/cli.mjs setup\n' + errors.join('\n'));
}

export function packageManager({ execPath = process.execPath, env = process.env } = {}) {
  const adjacent = path.resolve(path.dirname(execPath), '..', 'node_modules');
  const directories = [adjacent, path.join(path.dirname(execPath), 'node_modules')];
  for (const folder of (env.PATH || '').split(path.delimiter).filter(Boolean)) {
    directories.push(path.join(folder, 'node_modules'), path.resolve(folder, '..', 'lib', 'node_modules'));
  }
  if (env.APPDATA) directories.push(path.join(env.APPDATA, 'npm', 'node_modules'));
  for (const directory of [...new Set(directories)]) {
    for (const [name, relative] of [['npm', 'npm/bin/npm-cli.js'], ['pnpm', 'pnpm/bin/pnpm.cjs']]) {
      const entry = path.join(directory, relative);
      if (isFile(entry)) return { name, command: execPath, prefix: [entry] };
    }
  }
  throw new Error('Cannot locate npm or pnpm JavaScript entry. Install Node.js with npm, or set BILI_MCP_ENTRY to an existing pinned engine.');
}
