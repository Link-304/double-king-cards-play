import { randomInt } from 'node:crypto';
import { CARD_BY_ID as C } from '../src/cards.js';
import { setFieldCommand, setFieldInput, validSummon } from '../src/battleField.js';
import {
  activateCard, advanceTraining, beginTraining, chooseTraining, createTraining,
  exciteOrder, playTraining, syncAction, toggleSync,
} from '../src/trainingEngine.js';

export function createDuel(decks) {
  const players = decks.map((ids, i) => {
    const g = createTraining(ids, randomInt(1, 2 ** 32));
    g.duel = true;
    if (i) {
      g.field.hero.x = g.field.opponent.x;
      g.field.aim.x = -1;
    }
    return g;
  });
  return { players, ready: [null, null], first: 0, choiceMs: 0, reason: '' };
}

export function endDuel(match, loser, reason) {
  if (match.reason) return;
  match.reason = reason;
  match.players.forEach((g,i) => {
    g.status = 'ended';
    g.pending = null;
    g.result = loser == null ? 'draw' : i === loser ? 'loss' : 'win';
  });
}

// Link both views for one engine operation. structuredClone preserves shared
// references, so armor, health and board effects land directly on their owner.
function apply(match, seat, operation) {
  const own = match.players[seat], other = match.players[1-seat];
  for (const [g,enemy] of [[own,other],[other,own]]) {
    g.rival = enemy;
    g.dummy = enemy.hero;
    g.field.opponent = { ...enemy.field.hero, stationary: true };
    if (g.ext) {
      g.ext.enemyHand = enemy.hand;
      g.ext.enemyBoard = enemy.board;
    }
  }
  const next = operation(own);
  const opponent = next.rival;
  match.players[seat] = next;
  match.players[1-seat] = opponent;
  for (const g of match.players) {
    delete g.rival;
    if (g.ext) { g.ext.enemyHand = []; g.ext.enemyBoard = []; }
  }
  const lost = match.players.map(g => g.hero.hp <= 0 || g.result === 'loss');
  if (lost.some(Boolean)) endDuel(match, lost.every(Boolean) ? null : lost.indexOf(true),
    match.players.some(g => !g.hero.hp) ? '主战者倒下' : '触发判负条件');
  else if (match.players.some(g => g.status === 'ended')) endDuel(match,null,'效果结算中止');
  return next !== own;
}

export function duelAction(match, seat, a) {
  const g = match.players[seat];
  if (match.reason) return false;
  if (a.type === 'surrender') { endDuel(match,seat,'投降'); return true; }
  if (g.status === 'mulligan') {
    if (a.type !== 'ready' || match.ready[seat] || !Array.isArray(a.replace) ||
        a.replace.length > 4 || new Set(a.replace).size !== a.replace.length ||
        a.replace.some(uid => !g.hand.some(c => c.uid === uid))) return false;
    match.ready[seat] = a.replace;
    if (match.ready.every(Boolean)) {
      for (const i of [0,1]) {
        apply(match,i,p => beginTraining(p,match.ready[i]));
        if (match.reason) break;
      }
    }
    return true;
  }
  if (a.type === 'choose' && g.pending && typeof a.value === 'string') {
    const changed = apply(match,seat,p => chooseTraining(p,a.value));
    if (changed) match.choiceMs = 0;
    return changed;
  }
  if (a.type === 'move' && [a.x,a.y].every(n => Number.isFinite(n) && Math.abs(n) <= 3)) {
    return apply(match,seat,p => setFieldInput(p,a.x,a.y));
  }
  if (match.players.some(p => p.pending)) return false;
  switch (a.type) {
    case 'play': {
      const card = g.hand.find(c => c.uid === a.uid);
      if (!card) return false;
      const placed = ['随从','阵地'].includes(C[card.id].type);
      if (placed && !validSummon(g.field,a.point)) return false;
      return apply(match,seat,p => playTraining(p,card.uid,placed ? { x:a.point.x,y:a.point.y } : null));
    }
    case 'command': return apply(match,seat,p => setFieldCommand(p,a.command));
    case 'sync': return apply(match,seat,toggleSync);
    case 'action': return apply(match,seat,p => syncAction(p,a.action));
    case 'excite': return apply(match,seat,exciteOrder);
    case 'activate': return apply(match,seat,p => activateCard(p,a.uid));
    default: return false;
  }
}

export function tickDuel(match, ms) {
  if (match.players[0].status !== 'playing') return;
  const waiting = match.players.findIndex(g => g.pending);
  if (waiting !== -1) {
    match.choiceMs += ms;
    if (match.choiceMs >= 15000) duelAction(match,waiting,{
      type:'choose', value:match.players[waiting].pending.options[0].value,
    });
    return;
  }
  for (const i of [match.first,1-match.first]) {
    apply(match,i,g => advanceTraining(g,ms));
    if (match.reason) break;
  }
  match.first = 1-match.first;
}

// Send only the private data the current player can see, without shuffle
// state, deck order, queued effects or the opponent's hand and logs.
export function duelView(match,seat) {
  const g = match.players[seat], enemy = match.players[1-seat];
  const { status, result, time, stage, nextStage, mana, maxMana, dragonPlays, hero, hand, board,
    damage, total, orderUnlocked, orderUsedStage, orderArmed } = g;
  const ext = g.ext && {
    quest:g.ext.quest, questProgress:g.ext.questProgress,
    taboo:g.ext.taboo, locked:g.ext.locked, nextFree:g.ext.nextFree,
    prayerDiscount:g.ext.prayerDiscount,
    delayed:g.ext.delayed.map(({card,x,due}) => ({card:{id:card.id,uid:card.uid},x,due})),
  };
  const choosing = !!(g.pending || enemy.pending);
  return {
    duel:true, status, result, reason:match.reason, time, stage, nextStage, mana, maxMana,
    dragonPlays, hero, hand, board, damage, total, orderUnlocked, orderUsedStage, orderArmed, ext, progress:g.progress,
    deck:g.deck.map(c => c.id).sort().map(id => ({id})), discard:g.discard.map(c => ({id:c.id})),
    logs:g.logs.slice(0,35), ready:!!match.ready[seat], opponentReady:!!match.ready[1-seat],
    pending:g.pending && {kind:g.pending.kind,title:g.pending.title,options:g.pending.options},
    waiting:!g.pending && !!enemy.pending, choiceSeconds:choosing ? Math.ceil((15000-match.choiceMs)/1000) : 0,
    field:{ ...g.field, opponent:enemy.field.hero }, dummy:enemy.hero,
    enemyHandCount:enemy.hand.length, enemyDeckCount:enemy.deck.length,
    enemyBoard:enemy.board.map(({uid,id,pos,hp,atk,durability,wounds,scar,silenced,barrier,speedBonus,windup,cooldownUntil,knockedUntil}) => ({uid,id,pos,hp,atk,durability,wounds,scar,silenced,barrier,speedBonus,windup,cooldownUntil,knockedUntil})),
  };
}
