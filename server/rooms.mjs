import { randomInt } from 'node:crypto';
import { WebSocket } from 'ws';
import { validateDeck } from '../src/cards.js';
import { createDuel, duelAction, duelView, endDuel, tickDuel } from './duel.mjs';

function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}
function publish(room) {
  room.members.forEach(({ws,name},seat) => {
    if (ws.bufferedAmount > 65536 && room.match?.players[seat].status === 'playing') return;
    send(ws, {
      type:'room', code:room.code, name, opponent:room.members[1-seat]?.name,
      game:room.match && duelView(room.match,seat),
    });
  });
}

export function attachRooms(wss) {
  const rooms = new Map();
  function leave(ws) {
    const room = ws.room;
    if (!room) return;
    rooms.delete(room.code);
    const seat = room.members.findIndex(m => m.ws === ws);
    if (room.match?.players[seat].status === 'playing') {
      endDuel(room.match,seat,'对方离开了房间');
      publish(room);
    } else if (!room.match?.reason) {
      for (const m of room.members) if (m.ws !== ws) send(m.ws,{type:'left'});
    }
    for (const m of room.members) m.ws.room = null;
  }
  function receive(ws,a) {
    const fail = message => send(ws,{type:'error',message});
    if (!a || typeof a.type !== 'string') return fail('无法识别操作。');
    if (a.type === 'leave') return leave(ws);
    if (ws.room) {
      const room = ws.room;
      if (!room.match || room.match.reason) return;
      const seat = room.members.findIndex(m => m.ws === ws);
      if (duelAction(room.match,seat,a)) {
        if (a.type !== 'move') publish(room);
      } else if (a.type === 'play') fail('出牌失败，请检查费用和召唤位置。');
      return;
    }
    if (!['create','join'].includes(a.type)) return;
    if (typeof a.name !== 'string' || !a.name.trim() || a.name.length > 16 ||
        typeof a.password !== 'string' || a.password.length > 32) return fail('请检查昵称和密码长度。');
    if (!Array.isArray(a.deck) || a.deck.some(id => typeof id !== 'string') || validateDeck(a.deck))
      return fail('需要一套符合构筑规则的 20 张卡编队。');
    let room;
    if (a.type === 'create') {
      let code;
      do { code = String(randomInt(100000,1000000)); } while (rooms.has(code));
      room = { code, password:a.password, members:[], match:null };
      rooms.set(code,room);
    } else {
      room = rooms.get(a.code);
      if (!room || room.password !== a.password) return fail('房间号或密码有误，请确认打开的是房主的地址。');
      if (room.members.length >= 2) return fail('房间已满。');
    }
    room.members.push({ws,name:a.name.trim(),deck:a.deck});
    ws.room = room;
    if (room.members.length === 2) room.match = createDuel(room.members.map(m => m.deck));
    publish(room);
  }

  wss.on('connection',ws => {
    ws.alive = true;
    ws.on('pong',() => { ws.alive = true; });
    ws.on('close',() => leave(ws));
    ws.on('message',(data,binary) => {
      if (binary) return;
      let message;
      try { message = JSON.parse(data.toString()); } catch { return; }
      try { receive(ws,message); }
      catch (err) { console.error(err); ws.close(1011,'Game error'); }
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate();
      else { ws.alive = false; ws.ping(); }
    }
  },10000);
  let broadcast = false;
  const timer = setInterval(() => {
    broadcast = !broadcast;
    for (const room of rooms.values()) {
      if (room.match?.players[0].status !== 'playing') continue;
      try {
        tickDuel(room.match,50);
        if (broadcast || room.match.reason) publish(room);
      } catch (err) {
        console.error(err);
        endDuel(room.match,null,'对局异常中止');
        publish(room);
      }
    }
  },50);
  wss.on('close',() => { clearInterval(timer); clearInterval(heartbeat); });
}
