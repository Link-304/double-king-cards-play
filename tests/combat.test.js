import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_BY_ID as C, TEMPLATE_DECK } from '../src/cards.js';
import { advanceTraining, beginTraining, createTraining, playTraining, simulateDeath,
  syncAction, toggleSync } from '../src/trainingEngine.js';
import { attackPhase, knockback, knockbackDistance, startAttack } from '../src/combat.js';
import { distance, FIELD_WIDTH } from '../src/battleField.js';
import { createDuel, duelAction, duelView, tickDuel } from '../server/duel.mjs';

function fresh(ids=TEMPLATE_DECK) {
  const g=beginTraining(createTraining(ids,98,{sandbox:true}));
  g.field.opponent={x:460,y:300,stationary:true};
  return g;
}
function play(g,id,point) {
  const c={uid:'x'+(++g.serial),id};
  g.hand.push(c);
  g.mana=10;
  const result=playTraining(g,c.uid,point);
  assert.notEqual(result,g);
  return result;
}
function ready() {
  const g=fresh();
  g.board=[{uid:'local',id:'mouseSword',atk:100,hp:100,pos:{x:400,y:300}}];
  return g;
}
test('首次自动命中在第 5 秒，冷却结束后重新蓄力，第 15 秒才会再次命中',()=>{
  let g=advanceTraining(ready(),4999);
  const phase=()=>attackPhase(g.board[0],g.time)?.name;
  assert.equal(phase(),'蓄力');
  assert.equal(g.total,0);
  assert.equal(g.field.opponent.x,460);
  g=advanceTraining(g,1);
  assert.equal(g.total,100);
  assert.equal(g.field.opponent.x,484);
  assert.equal(phase(),'冷却');
  g=advanceTraining(g,4999);
  assert.equal(phase(),'冷却');
  g=advanceTraining(g,1);
  assert.equal(phase(),'蓄力');
  g=advanceTraining(g,4999);
  assert.equal(g.total,100);
  g=advanceTraining(g,1);
  assert.equal(g.total,200);
  assert.equal(phase(),'冷却');
  assert.equal(advanceTraining(ready(),15000).total,200);
});
test('同步按下立即命中，切换同步、强制攻击和费用刷新都不能跳过 5 秒冷却',()=>{
  let g=toggleSync(ready());
  g.nextStage=2000;
  g=syncAction(g,'attack');
  assert.equal(g.total,100);
  assert.equal(g.board[0].windup,undefined);
  assert.equal(g.board[0].cooldownUntil,5000);
  g=advanceTraining(g,3000);
  assert.equal(g.stage,2);
  g=toggleSync(toggleSync(g));
  assert.equal(syncAction(g,'attack'),g);
  assert.equal(startAttack(g,g.board[0],g.dummy),false);
  g=advanceTraining(g,1999);
  assert.equal(syncAction(g,'attack'),g);
  assert.equal(g.total,100);
  g=advanceTraining(g,1);
  g=syncAction(g,'attack');
  assert.equal(g.total,200);
  assert.equal(g.board[0].cooldownUntil,10000);
});
test('同步期间刺刀冲锋立即攻击，传令与手动攻击共用冷却',()=>{
  let g=toggleSync(play(ready(),'mouseCharge'));
  g.progress.mouse.queue=['draw'];
  g=play(g,'mouseEgg');
  assert.equal(g.total,100);
  assert.equal(g.board[0].windup,undefined);
  assert.equal(g.board[0].cooldownUntil,5000);
  assert.equal(syncAction(g,'attack'),g);
});
test('接管将要完成蓄力的随从不会自动出手，退出后恢复自动蓄力',()=>{
  let g=advanceTraining(ready(),4999);
  assert.equal(g.board[0].windup.until,5000);
  g=toggleSync(g);
  assert.equal(g.board[0].windup,undefined);
  g=advanceTraining(g,1);
  assert.equal(g.total,0);
  g=syncAction(g,'attack');
  assert.equal(g.total,100);
  g=advanceTraining(toggleSync(g),5000);
  assert.equal(g.board[0].windup.until,15000);
  assert.equal(advanceTraining(g,4999).total,100);
  assert.equal(advanceTraining(g,5000).total,200);
});
test('接管后不保留已中止的自动攻击，其他随从照常蓄力',()=>{
  let g=ready();
  g.board.push({...g.board[0],uid:'second',pos:{x:405,y:320}});
  g=toggleSync(advanceTraining(g,3000));
  assert.equal(g.board[1].windup.until,5000);
  assert.equal(g.board[0].windup,undefined);
  g=advanceTraining(g,2000);
  assert.equal(g.total,100);
  assert.equal(g.board[0].cooldownUntil,undefined);
});
test('落空不产生受击、攻击后传令或伤害，仍冷却 5 秒；移除攻击者会中止蓄力',()=>{
  let g=toggleSync(ready());
  g.field.opponent.x=810;
  g=syncAction(g,'attack');
  assert.equal(g.total,0);
  assert.equal(g.field.opponent.x,810);
  assert.equal(g.board[0].cooldownUntil,5000);
  assert.ok(!g.progress?.mouse?.triggered);
  g=advanceTraining(ready(),4999);
  g=simulateDeath(g,g.board[0].uid);
  assert.equal(advanceTraining(g,6000).total,0);
});
test('击退取受击者攻击力，沿远离攻击者的方向位移，边界截停，阵地和霸体免疫',()=>{
  const g=ready(), u=g.board[0];
  const other={id:'cloud100',atk:300,hp:400,pos:{x:430,y:340}};
  knockback(g,u,other);
  assert.deepEqual(other.pos,{x:466,y:388});
  assert.ok(knockbackDistance(300)>knockbackDistance(100));
  assert.equal(knockbackDistance(10000),144);
  u.pos={x:1010,y:300};
  other.pos={x:1090,y:300};
  knockback(g,u,other);
  assert.equal(other.pos.x,FIELD_WIDTH-25);
  for(const extra of [{id:'cloud140'},{id:'cloud100',unstoppable:true}]) {
    const victim={...extra,atk:100,hp:300,pos:{x:980,y:300}};
    knockback(g,u,victim);
    assert.deepEqual(victim.pos,{x:980,y:300});
  }
  assert.equal(play(g,'rage').field.opponent.x,460);
});
test('联机两方同 UID 时命中正确的随从，双方视图立即同步位移和冷却',()=>{
  const d=createDuel([TEMPLATE_DECK,TEMPLATE_DECK]);
  for(const seat of [0,1]) {
    duelAction(d,seat,{type:'ready',replace:[]});
    d.players[seat].board=[{uid:'same',id:seat?'cloud100':'mouseScout',atk:seat?300:100,
      hp:500,pos:{x:400+seat*60,y:300}}];
  }
  for (const seat of [0,1]) duelAction(d,seat,{type:'sync'});
  assert.ok(duelAction(d,0,{type:'action',action:'attack'}));
  assert.equal(duelView(d,1).enemyBoard[0].windup,undefined);
  assert.equal(duelAction(d,0,{type:'action',action:'attack'}),false);
  assert.equal(d.players[0].board[0].hp,500);
  assert.equal(d.players[1].board[0].hp,400);
  assert.equal(d.players[1].board[0].pos.x,520);
  assert.deepEqual(duelView(d,0).enemyBoard[0].pos,duelView(d,1).board[0].pos);
  assert.equal(duelView(d,1).enemyBoard[0].cooldownUntil,5000);
  tickDuel(d,4999);
  assert.equal(duelAction(d,0,{type:'action',action:'attack'}),false);
});
test('已锁定主战者后对手部署守护，攻击落空并进入冷却',()=>{
  const g=ready();
  g.rival={board:[{uid:'guard',id:'cloud100',pos:{x:500,y:300}}]};
  const guard=g.rival.board.pop();
  assert.ok(startAttack(g,g.board[0],g.dummy,'auto'));
  g.rival.board.push(guard);
  const result=advanceTraining(g,5000);
  assert.equal(result.total,0);
  assert.equal(result.board[0].cooldownUntil,10000);
});
test('场外亚哈从开局计数，所有卡池的随从和衍生召唤都可触发，仅第五次入场召鲸',()=>{
  const ids=['sea92','cloud140','mouseTwins','dream77','dream54','cloud80','dream100','dream83'];
  let state=createTraining(ids,1,{sandbox:true});
  const opening=state.hand.filter(c=>c.id==='sea92').map(c=>c.uid);
  let g=beginTraining(state,opening);
  assert.ok(g.deck.some(c=>c.id==='sea92'));
  assert.equal(g.progress.whale,undefined);
  assert.equal(g.progress.ahab,0);
  g=play(g,'cloud140');
  g=play(g,'mouseTwins');
  g=play(g,'dream77');
  assert.equal(g.progress.ahab,4);
  assert.equal(g.board.filter(c=>c.id==='sea113').length,0);
  g=play(g,'cloud80');
  assert.equal(g.progress.ahab,5);
  const w=g.board.find(c=>c.id==='sea113');
  assert.equal(C[w.id].name,'苍白嘶鸣：穆尔巴库帝');
  g=simulateDeath(g,w.uid);
  for(let i=0;i<5;i++) g=play(g,'cloud80');
  assert.ok(!g.board.some(c=>c.id==='sea113'));
  assert.equal(g.progress.ahab,5);
  assert.equal(fresh(['sea126']).progress.ahab,undefined);
});
test('亚哈与捕鲸枪同时达标只召一只白鲸，原有海族刷新不会跳过冷却',()=>{
  let g=fresh(['sea92','sea126']);
  for(let i=0;i<5;i++) g=play(g,'sea126');
  const whales=()=>g.board.filter(u=>u.id==='sea113');
  assert.equal(whales().length,1);
  assert.equal(g.progress.ahab,5);
  assert.equal(g.progress.whale,0);
  whales()[0].hp=100;
  whales()[0].cooldownUntil=4999;
  for(let i=0;i<5;i++) g=play(g,'sea126');
  assert.equal(whales().length,1);
  assert.equal(whales()[0].hp,1000);
  assert.equal(whales()[0].cooldownUntil,4999);
});
test('投喵手和裴阔德号都只能启动一次蓄力，不能直接完成攻击',()=>{
  let g=fresh(['mouseThrower','sea204']);
  g=play(g,'sea204');
  g=play(g,'mouseThrower');
  assert.equal(g.total,0);
  assert.equal(g.board[1].windup.until,5000);
  assert.ok(distance(g.board[1].pos,g.field.opponent)<=72);
  g=advanceTraining(g,4999);
  assert.equal(g.total,0);
  g=advanceTraining(g,1);
  assert.equal(g.total,100);
  assert.equal(g.board[1].cooldownUntil,10000);
});
