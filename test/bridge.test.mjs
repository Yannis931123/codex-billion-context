import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { startBridge } from '../src/bridge.mjs';

test('bridge preserves tool metadata and every byte in both directions, including fragmented Unicode', async () => {
  const input = new PassThrough(), output = new PassThrough(), stderr = new PassThrough();
  let child, invocation;
  const env = { BILI_CONVERSATION_ID: 'stale-id', BILI_MCP_PROXY: 'http://localhost:8787' };
  startBridge({ input, output, errorOutput: stderr, env, engine: { mcp: '/engine/dist/mcp.js' }, spawnFn(command, args, options) {
    invocation = { command, args, options }; child = new EventEmitter();
    child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough(); return child;
  } });
  const payload = Buffer.from(JSON.stringify({ id: 1, method: 'tools/call', params: { name: 'compress', arguments: { summary: '中文🙂' }, _meta: { threadId: 'actual-thread-id' } } }) + '\n');
  const received = []; child.stdin.on('data', data => received.push(data));
  for (let i = 0; i < payload.length; i += 3) input.write(payload.subarray(i, i + 3));
  input.end();
  assert.deepEqual(Buffer.concat(received), payload); assert.equal(invocation.options.env, env);
  assert.equal(invocation.options.windowsHide, true); assert.equal(invocation.options.shell, undefined);
  const back = []; output.on('data', data => back.push(data));
  const answer = '{"id":1,"result":{"isError":false}}\n'; child.stdout.write(answer);
  assert.equal(Buffer.concat(back).toString(), answer);
});
