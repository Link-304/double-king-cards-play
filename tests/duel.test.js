import assert from 'node:assert/strict';
import test from 'node:test';
import { TEMPLATE_DECK } from '../src/cards.js';
import { createDuel, duelAction, duelView, tickDuel } from '../server/duel.mjs';

function start() {
  const duel = createDuel([TEMPLATE_DECK, TEMPLATE_DECK]);
  for (const i of [0,1]) assert.ok(duelAction(duel,i,{type:'ready',replace:[]}));
  return duel;
}
function give(duel,i,id) {
  const g = duel.players[i];
  g.hand = [{uid:'test-'+id,id}];
  g.mana = g.maxMana = 10;
  return {type:'play',uid:g.hand[0].uid};
}

test('仅展示己方手牌和无序牌库，隐藏对方手牌及效果选择',() => {
  const d = start();
  const play = give(d,1,'prayer6');
  assert.ok(duelAction(d,1,play));
  const a = duelView(d,0);
  assert.equal(a.waiting,true);
  assert.equal(a.pending,null);
  assert.equal(a.enemyHandCount,1);
  assert.doesNotMatch(JSON.stringify(a),/prayer6|test-prayer6|祷告 1|initialDeck|seed|enemyHand"/);
  assert.ok(a.deck.every(c => Object.keys(c).length === 1));
  assert.equal(duelAction(d,0,{type:'choose',value:'2'}),false);
  tickDuel(d,15000);
  assert.equal(duelView(d,0).waiting,false);
  assert.equal(d.players[1].ext.delayed[0].x,1);
  tickDuel(d,60000);
  assert.equal(d.players[1].hero.armor,200);
  assert.equal(d.players[0].hero.armor,0);
  assert.equal(duelView(d,0).dummy.armor,200);
  assert.deepEqual(d.players.map(g => [g.stage,g.time]),[[2,60000],[2,60000]]);
});

test('联机召唤验证落点，进攻随从造成实际伤害，双方胜负相反',() => {
  const d = start();
  const play = give(d,0,'hatchling');
  assert.equal(duelAction(d,0,play),false);
  assert.equal(duelAction(d,0,{...play,point:{x:1000,y:320}}),false);
  assert.equal(duelAction(d,1,play),false);
  assert.equal(duelAction(d,1,{type:'move',x:Infinity,y:0}),false);
  assert.ok(duelAction(d,0,{...play,point:{x:240,y:300}}));
  assert.equal(duelView(d,1).enemyBoard[0].id,'hatchling');
  assert.equal(duelAction(d,0,{type:'simulateDeath',uid:play.uid}),false);
  d.players[1].hero = {hp:150,armor:50};
  for(let i=0;i<115;i++) tickDuel(d,50);
  assert.equal(duelView(d,0).dummy.hp,150);
  const end=duelView(d,1).enemyBoard[0].windup.until;
  while(d.players[0].time<end) tickDuel(d,50);
  assert.equal(duelView(d,0).dummy.hp,100);
  assert.equal(duelView(d,0).dummy.armor,0);
  assert.ok(d.players[1].field.hero.x>975);
  for(let i=0;i<199;i++) tickDuel(d,50);
  assert.equal(d.players[0].total,100);
  tickDuel(d,50);
  assert.equal(d.players[0].total,200);
  assert.equal(d.players[1].hero.hp,0);
  assert.deepEqual(d.players.map(g => g.result),['win','loss']);
  assert.equal(duelAction(d,0,{type:'surrender'}),false);
});

test('双方场上单位可受伤和离场，龙威咆哮将对手单位送回对方牌库',() => {
  const d = start();
  const summon = id => duelAction(d,1,{...give(d,1,id),point:{x:1000,y:320}});
  assert.ok(summon('hatchling'));
  const deckSize=d.players[1].deck.length;
  assert.ok(duelAction(d,0,give(d,0,'roar')));
  assert.equal(d.players[1].deck.length,deckSize+1);
  assert.equal(d.players[1].board.length,0);
  assert.ok(summon('hatchling'));
  assert.ok(duelAction(d,1,{type:'command',command:'defend'}));
  assert.ok(duelAction(d,0,give(d,0,'prayer12')));
  assert.ok(duelAction(d,0,{type:'choose',value:'2'}));
  for (let i=0;i<2;i++) tickDuel(d,60000);
  assert.deepEqual(d.players[1].deadDragons,['hatchling']);
  assert.equal(d.players[1].board.length,0);
  assert.equal(d.players[0].hero.hp,2000);
});

test('反制消耗对手手牌和费用，法术效果不结算',() => {
  const d = start();
  assert.ok(duelAction(d,1,give(d,1,'taboo0')));
  assert.ok(duelAction(d,1,{type:'activate',uid:'test-taboo0'}));
  assert.ok(duelAction(d,0,give(d,0,'stars')));
  assert.equal(d.players[0].mana,4);
  assert.equal(d.players[0].hand.length,0);
  assert.equal(d.players[1].hero.hp,2000);
  assert.equal(d.players[1].board[0].durability,2);
});
