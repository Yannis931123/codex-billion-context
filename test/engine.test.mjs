import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

test('pinned real engine discovers tools and routes native Codex metadata over HTTP', { skip: !process.env.BILI_TEST_ENGINE_ROOT, timeout: 15000 }, async t => {
  const calls = [];
  const server = createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    res.setHeader('content-type', 'application/json');
    if (req.url === '/__bili/plugin/manifest') return res.end(JSON.stringify({ tools: { anthropic: [{ name: 'acp_status', description: 'test status', input_schema: { type: 'object', properties: {} } }] } }));
    if (req.url === '/__bili/plugin/tool') { calls.push(JSON.parse(body)); return res.end(JSON.stringify({ ok: true, result: '状态正常🙂', outcome: 'success' })); }
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const child = spawn(process.execPath, [fileURLToPath(new URL('../bin/mcp.mjs', import.meta.url))], {
    env: { ...process.env, BILI_MCP_ENTRY: path.join(process.env.BILI_TEST_ENGINE_ROOT, 'dist', 'mcp.js'), BILI_MCP_PROXY: 'http://127.0.0.1:' + server.address().port, BILI_CONVERSATION_ID: 'stale-thread' },
    stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true,
  });
  let stderr = ''; child.stderr.on('data', chunk => { stderr += chunk; });
  const pending = new Map(); let sequence = 0;
  createInterface({ input: child.stdout }).on('line', line => { const m = JSON.parse(line); const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } });
  child.on('error', error => { for (const p of pending.values()) p.reject(error); });
  child.on('exit', code => { for (const p of pending.values()) p.reject(new Error('Engine exit ' + code + ': ' + stderr)); });
  t.after(async () => { child.stdin.end(); if (child.exitCode === null) { const closed = new Promise(resolve => child.once('close', resolve)); child.kill(); await closed; } server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  function request(method, params) { return new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); }); }
  await request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'integration-test', version: '1' } });
  const tools = await request('tools/list', {}); assert.equal(tools.tools[0].name, 'acp_status');
  const result = await request('tools/call', { name: 'acp_status', arguments: {}, _meta: { threadId: 'real-current-thread' } });
  assert.equal(result.isError, false); assert.equal(result.content[0].text, '状态正常🙂');
  assert.equal(calls.length, 1); assert.equal(calls[0].conversationId, 'real-current-thread'); assert.equal(calls[0].nativeCaller, true);
});
