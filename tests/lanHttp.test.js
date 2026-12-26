import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { WebSocket } from 'ws';
import { createLanHttp, isLoopback, lanAddresses } from '../server/http.mjs';

async function start(t) {
  const root = await mkdtemp(join(tmpdir(), 'dkc-http-'));
  await mkdir(join(root, 'assets'));
  await writeFile(join(root, 'index.html'), '双王斗卡');
  await writeFile(join(root, 'assets', 'game.js'), 'export const game = true;');
  const { server, wss } = createLanHttp(root);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    for (const socket of wss.clients) socket.terminate();
    await new Promise(resolve => server.close(resolve));
    await rm(root, { recursive: true, force: true });
  });
  const port = server.address().port;
  const origin = 'http://127.0.0.1:' + port;
  return { origin, port, wsUrl: 'ws://127.0.0.1:' + port + '/ws', wss };
}

test('局域网服务只读发布目录，支持主页和带查询参数的静态资源', async t => {
  const { origin } = await start(t);
  assert.equal(await (await fetch(origin + '/#/online')).text(), '双王斗卡');
  const script = await fetch(origin + '/assets/game.js?v=1');
  assert.match(script.headers.get('content-type'), /javascript/);
  assert.equal(await script.text(), 'export const game = true;');
  assert.equal((await fetch(origin + '/package.json')).status, 404);
  assert.equal((await fetch(origin, { method: 'POST' })).status, 405);
});

test('仅本机获取非内部 IPv4 地址，优先展示 UU 网卡', async t => {
  const { port, origin } = await start(t);
  const response = await fetch(origin + '/api/lan');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { addresses: lanAddresses(port) });
  assert.ok(isLoopback('127.0.0.1'));
  assert.ok(isLoopback('::1'));
  assert.ok(isLoopback('::ffff:127.0.0.1'));
  assert.equal(isLoopback('192.168.1.2'), false);
  assert.deepEqual(lanAddresses(8787, {
    WiFi: [{ family: 'IPv4', address: '192.168.1.2', internal: false }],
    Loopback: [{ family: 'IPv4', address: '127.0.0.1', internal: true }],
    UU: [{ family: 'IPv6', address: '::1', internal: true },
         { family: 'IPv4', address: '10.1.1.2', internal: false }],
  }), [
    { name: 'UU', url: 'http://10.1.1.2:8787' },
    { name: 'WiFi', url: 'http://192.168.1.2:8787' },
  ]);
});

test('同源 /ws 可收发消息，服务拒绝其他路径和跨站浏览器连接', async t => {
  const { origin, wsUrl, wss } = await start(t);
  wss.on('connection', client => client.on('message', data => client.send(data.toString())));
  const peer = new WebSocket(wsUrl, { origin });
  await once(peer, 'open');
  peer.send('测试消息');
  const [data] = await once(peer, 'message');
  assert.equal(data.toString(), '测试消息');
  peer.close();
  await once(peer, 'close');
  for (const [url, from] of [[wsUrl, 'http://example.com'], [wsUrl + '/other', origin]]) {
    await assert.rejects(once(new WebSocket(url, { origin: from }), 'open'), /403/);
  }
});

test('超过 16 KiB 的消息只关闭对应连接', async t => {
  const { origin, wsUrl } = await start(t);
  const peer = new WebSocket(wsUrl, { origin });
  await once(peer, 'open');
  peer.send('x'.repeat(16 * 1024 + 1));
  const [code] = await once(peer, 'close');
  assert.equal(code, 1009);
  const other = new WebSocket(wsUrl, { origin });
  await once(other, 'open');
  other.close();
  await once(other, 'close');
});
