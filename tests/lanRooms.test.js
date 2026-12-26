import test from 'node:test';
import assert from 'node:assert/strict';
import { on, once } from 'node:events';
import { WebSocket, WebSocketServer } from 'ws';
import { attachRooms } from '../server/rooms.mjs';
import { TEMPLATE_DECK } from '../src/cards.js';

async function connect(url) {
  const socket = new WebSocket(url);
  await once(socket, 'open');
  // Buffer broadcasts while assertions inspect the other player's view.
  const messages = on(socket, 'message', { close: ['close'] });
  async function receive(type = 'room', matches = () => true) {
    while (true) {
      const { value, done } = await messages.next();
      assert.ok(!done, '连接提前关闭');
      const message = JSON.parse(value[0]);
      assert.equal(message.type, type, message.message);
      if (matches(message)) return message;
    }
  }
  return {
    send: action => socket.send(JSON.stringify(action)),
    disconnect: () => socket.terminate(),
    receive,
    game: async matches => (await receive('room', room => matches(room.game))).game,
  };
}

const create = { type: 'create', name: '房主', password: '双王', deck: TEMPLATE_DECK };

async function setup(t) {
  const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  attachRooms(wss);
  t.after(async () => {
    for (const socket of wss.clients) socket.terminate();
    await new Promise(resolve => wss.close(resolve));
  });
  await once(wss, 'listening');
  const url = 'ws://127.0.0.1:' + wss.address().port + '/ws';
  const host = await connect(url);
  const guest = await connect(url);
  host.send(create);
  const room = await host.receive();
  assert.match(room.code, /^\d{6}$/);
  assert.equal(room.game, null);
  const join = { ...create, type: 'join', name: '好友', code: room.code };
  return { host, guest, join, url };
}

async function start(host, guest, join) {
  guest.send(join);
  const [left, right] = await Promise.all([host.receive(), guest.receive()]);
  assert.equal(left.opponent, join.name);
  assert.equal(right.opponent, create.name);
  assert.equal(left.game.status, 'mulligan');
  assert.equal(right.game.status, 'mulligan');
  const replaced = left.game.hand[0].uid;
  host.send({ type: 'ready', replace: [replaced] });
  assert.equal((await host.receive()).game.ready, true);
  const waiting = (await guest.receive()).game;
  assert.equal(waiting.opponentReady, true);
  assert.equal(waiting.status, 'mulligan');
  guest.send({ type: 'ready', replace: [] });
  const [a, b] = await Promise.all([host.receive(), guest.receive()]);
  assert.equal(a.game.status, 'playing');
  assert.equal(b.game.status, 'playing');
  assert.equal(a.game.hand.length, 4);
  assert.ok(!a.game.hand.some(card => card.uid === replaced));
  assert.deepEqual(b.game.hand, right.game.hand);
  return a.game;
}

test('房间拒绝错误密码、非法编队及第三名玩家', { timeout: 5000 }, async t => {
  const { host, guest, join, url } = await setup(t);
  guest.send({ ...join, password: '错误' });
  assert.match((await guest.receive('error')).message, /密码/);
  guest.send({ ...join, deck: TEMPLATE_DECK.slice(1) });
  assert.match((await guest.receive('error')).message, /编队/);
  guest.send(join);
  assert.equal((await host.receive()).code, join.code);
  assert.equal((await guest.receive()).code, join.code);
  const third = await connect(url);
  third.send({ ...join, name: '第三位玩家' });
  assert.match((await third.receive('error')).message, /已满/);
});

test('起手调度后双方收到相同移动坐标和相反的投降结果', { timeout: 5000 }, async t => {
  const { host, guest, join } = await setup(t);
  const initial = await start(host, guest, join);
  host.send({ type: 'move', x: 1, y: 0 });
  const moved = await host.game(g => g.field.hero.x > initial.field.hero.x);
  const observed = await guest.game(g => g.time >= moved.time);
  assert.equal(observed.time, moved.time);
  assert.deepEqual(observed.field.opponent, moved.field.hero);
  guest.send({ type: 'surrender' });
  const ended = g => g.status === 'ended';
  const [a, b] = await Promise.all([host.game(ended), guest.game(ended)]);
  assert.equal(a.result, 'win');
  assert.equal(b.result, 'loss');
  assert.equal(a.reason, '投降');
  assert.equal(b.reason, a.reason);
});

test('对战中断线后另一方获胜，原房间删除，在线玩家可重新建房', { timeout: 5000 }, async t => {
  const { host, guest, join } = await setup(t);
  await start(host, guest, join);
  guest.disconnect();
  const ended = await host.game(g => g.status === 'ended');
  assert.equal(ended.result, 'win');
  assert.match(ended.reason, /离开/);
  host.send(join);
  assert.match((await host.receive('error')).message, /房间号/);
  host.send(create);
  const fresh = await host.receive();
  assert.equal(fresh.game, null);
  assert.equal(fresh.name, create.name);
});

test('起手调度期间房主断开，好友收到房间关闭通知', { timeout: 5000 }, async t => {
  const { host, guest, join } = await setup(t);
  guest.send(join);
  assert.equal((await guest.receive()).game.status, 'mulligan');
  host.disconnect();
  await guest.receive('left');
  guest.send(join);
  assert.match((await guest.receive('error')).message, /房间号/);
});
