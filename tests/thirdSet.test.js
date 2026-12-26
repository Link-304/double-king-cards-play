import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_BY_ID as C, BUILTIN_DECKS, TEMPLATE_DECK, validateTestDeck, validateDeck } from '../src/cards.js';
import { thirdSet, cloudDeck } from '../src/thirdSet.js';
import { createTraining, beginTraining, playTraining, chooseTraining, advanceTraining, simulateDeath,
  toggleSync, activateCard, cardCost } from '../src/trainingEngine.js';
import { createDuel, duelAction, duelView, tickDuel } from '../server/duel.mjs';
import { strongestMinion, attackTarget } from '../src/battleField.js';

const game = (ids=cloudDeck.ids) => beginTraining(createTraining(ids,25,{sandbox:true}));
function give(g,id,zone='hand') {
  const c={uid:'test-'+(++g.serial),id};
  g[zone].push(c);
  return c.uid;
}
function play(g,id,position) {
  g.mana=10;
  const uid=give(g,id);
  const after=playTraining(g,uid,position);
  assert.notEqual(after,g,id+' should resolve');
  return after;
}
const kill=(g,id)=>simulateDeath(g,g.board.find(u=>u.id===id).uid);
const nextStage=g=>{g.nextStage=g.time+50;return advanceTraining(g,50);};
const find=(g,id)=>g.board.filter(u=>u.id===id);

test('三个卡池只新增文档给出的青云编队，衍生卡不可构筑',()=>{
  const thirdIds=new Set(thirdSet.map(c=>c.id));
  const presets=BUILTIN_DECKS.filter(d=>d.ids.some(id=>thirdIds.has(id)));
  assert.deepEqual(presets.map(d=>d.name),['青云']);
  assert.equal(validateDeck(cloudDeck.ids),'');
  assert.equal(thirdIds.size,thirdSet.length);
  assert.equal(cloudDeck.ids.includes('cloud26'),false);
  assert.match(validateTestDeck(['cloud16','dream66']),/全青云/);
  for (const c of thirdSet) assert.equal(!!validateTestDeck([c.id]),!!c.generated,c.name);
});
test('探索藏经阁固有起手，计入得失并只产生一次御雷心法',()=>{
  const ids=['cloud16','cloud26','cloud80','cloud69','cloud111','cloud135','cloud131','cloud140'];
  for (let i=1;i<=20;i++) assert.ok(createTraining(ids,i,{sandbox:true}).hand.some(c=>c.id==='cloud26'));
  let g=game(ids);
  g=play(g,'cloud26');
  g=play(g,'cloud16');
  assert.equal(g.progress.scene,'mountain');
  assert.equal(g.progress.dao,7);
  g=play(g,'cloud131');
  assert.equal(g.progress.dao,5);
  assert.equal(g.progress.quest,10);
  assert.equal(g.hand.filter(c=>c.id==='cloud30').length,1);
  assert.equal(cardCost(g,[...g.deck,...g.hand].find(c=>c.id==='cloud111')),4);
  g=play(g,'cloud30');
  g.progress.dao=20;
  g=play(g,'cloud37');
  assert.equal(g.pending.options.length,21);
  g=chooseTraining(g,'20');
  assert.equal(g.progress.dao,1);
  assert.equal(g.hero.armor,800);
  assert.equal(g.progress.thunder,20);
  assert.equal(g.board[0].spellImmune,true);
  assert.equal(g.board[0].atk,1000);
  g=play(g,'cloud80');
  assert.equal(g.board[1].atk,500);
  assert.equal(g.hand.filter(c=>c.id==='cloud30').length,1);
});
test('延迟得道、打出门槛、木剑递归和离场回道',()=>{
  let g=game();
  const uid=give(g,'cloud74');
  g.mana=10;
  assert.equal(playTraining(g,uid),g);
  g=play(g,'cloud69');
  g=play(g,'cloud85');
  g=nextStage(g);
  assert.equal(g.progress.dao,8);
  assert.equal(g.progress.nextDao,0);
  g=play(g,'cloud61');
  assert.equal(find(g,'cloud61').length,2);
  g=kill(kill(g,'cloud61'),'cloud61');
  assert.equal(g.progress.dao,9);
  g=play(g,'cloud90');
  assert.equal(find(g,'cloud90').length,2);
  assert.equal(g.progress.dao,5);
});
test('幻龙离场十次从牌库唤醒王牌，弃牌堆入场不继承死亡血量',()=>{
  let g=game(['dream15','dream66','dream77','dream54','dream95','dream100']);
  g.hand=[]; g.deck=[];
  give(g,'dream15','deck');
  g.progress.departed=9;
  give(g,'dream77','discard');
  g=play(g,'dream100');
  g=kill(g,'dream100');
  assert.equal(g.progress.departed,10);
  assert.equal(find(g,'dream15').length,1);
  assert.equal(g.progress.revived,2);
  assert.equal(find(g,'dream100').length,1);
  assert.equal(find(g,'dream77').length,2);
  assert.ok(g.board.every(u=>u.hp>0));
  assert.equal(new Set(g.board.map(u=>u.uid)).size,g.board.length);
});
test('幻龙复生响应、费用刷新、手牌入场和场上光环',()=>{
  let g=game(['dream89','dream31','dream60','dream256','dream123','dream128']);
  give(g,'dream220','discard');
  g=play(g,'dream31');
  assert.equal(find(g,'dream220').length,1);
  assert.equal(find(g,'dream46').length,1);
  g=nextStage(g);
  assert.equal(find(g,'dream46').length,1);
  assert.equal(g.progress.departed,1);
  g=play(g,'dream128');
  assert.equal(find(g,'dream31')[0].atk,300);
  g=kill(g,'dream128');
  assert.equal(find(g,'dream31')[0].atk,200);
  g=play(g,'dream60');
  assert.equal(find(g,'dream46').length,2);
});
test('幻造之笔、两次抉择、场上激发和敌方雪人',()=>{
  let g=game();
  g=play(g,'dream38');
  assert.ok(!g.pending.options.some(o=>C[o.value].generated));
  g=chooseTraining(g,'dream164');
  g=chooseTraining(chooseTraining(g,'atk'),'hp');
  assert.equal(find(g,'dream164')[0].hp,300);
  assert.equal(find(g,'dream164')[0].atk,300);
  g=play(g,'dream188');
  g=activateCard(g,find(g,'dream188')[0].uid);
  assert.equal(find(g,'dream188')[0].atk,200);
  assert.equal(g.mana,7);
  g=activateCard(g,find(g,'dream188')[0].uid);
  assert.equal(g.mana,7);
  assert.equal(find(g,'dream188')[0].atk,200);
  g=play(g,'dream270');
  assert.equal(g.enemyBoard.length,1);
  give(g,'dream77','discard');
  g=play(g,'dream263');
  g=activateCard(g,find(g,'dream263')[0].uid);
  assert.equal(g.enemyBoard.length,0);
  assert.ok(find(g,'dream77').length>0);
});
test('移动触发裂伤、手牌响应，低层攻击不减层，停止二十秒后减层',()=>{
  let g=game(['sea126','sea133','sea158','sea77','sea188','sea196','sea143']);
  g.hand=[];
  give(g,'sea133');
  g=play(g,'sea126');
  assert.equal(g.dummy.wounds,2);
  g=advanceTraining(g,50);
  g=play(g,'rage');
  assert.equal(g.total,300);
  assert.equal(g.progress.triggers,1);
  assert.equal(find(g,'sea133').length,1);
  g.field.opponent.stationary=true;
  g.field.command='defend';
  g.dummy.wounds=8;
  g=advanceTraining(g,19999);
  assert.equal(g.dummy.wounds,8);
  g=advanceTraining(g,1);
  assert.equal(g.dummy.wounds,3);
  g.field.opponent.x=g.board[0].pos.x+50;
  g.field.opponent.y=g.board[0].pos.y;
  g.field.command='attack';
  const prior=g.total;
  g=advanceTraining(g,5000);
  assert.ok(g.total>prior);
  assert.equal(g.dummy.wounds,3);
});
test('船长手牌响应、四次创痕、五次白鲸与中立目标优先级',()=>{
  let g=game(['sea77','sea92','sea126','sea158']);
  assert.ok(g.hand.some(c=>c.id==='sea86') && g.hand.some(c=>c.id==='sea101'));
  assert.equal(g.progress.scene,'ocean');
  for(let i=0;i<4;i++) g=play(g,'sea126');
  assert.equal(g.dummy.scar,true);
  assert.equal(g.dummy.hp,5900);
  g=play(g,'sea143');
  const whale=find(g,'sea113')[0];
  assert.ok(whale);
  assert.equal(attackTarget(g,whale).id,'sea143');
  assert.notEqual(strongestMinion(g).id,'sea113');
  g.board=[whale];
  assert.equal(toggleSync(g),g);
});
test('轮机长允许支付裂伤，不能重复抵费',()=>{
  let g=game(['sea143','sea181','sea188','sea126']);
  g=play(g,'sea143');
  g=play(g,'sea181');
  g=play(g,'sea188');
  g=play(g,'sea126');
  assert.equal(g.pending.kind,'payment');
  g=chooseTraining(g,'wounds');
  assert.equal(g.mana,10);
  assert.equal(g.progress.payStage,undefined);
  assert.equal(g.dummy.wounds,2);
});
test('法术失协阻止指向性法术，范围法术仍有效，法术无效抵挡两者',()=>{
  let g=game();
  g.enemyBoard=[
    {id:'sea77',uid:'protected',hp:500,spellUntargetable:true},
    {id:'cloud37',uid:'immune',hp:400,spellImmune:true},
    {id:'dream60',uid:'plain',hp:200},
  ];
  g.progress.dao=20;
  g=play(g,'cloud126');
  assert.deepEqual(g.pending.options.map(o=>o.value),['hero','plain']);
  g=chooseTraining(g,'hero');
  g=play(g,'cloud74');
  assert.deepEqual(g.enemyBoard.map(u=>u.hp),[200,400]);
});
test('联机同步任务、裂伤、选择和场地，不泄露对方状态',()=>{
  const d=createDuel([cloudDeck.ids,TEMPLATE_DECK]);
  for (const i of [0,1]) duelAction(d,i,{type:'ready',replace:[]});
  const use=(i,id)=>{
    const g=d.players[i];
    g.mana=10;
    assert.ok(duelAction(d,i,{type:'play',uid:give(g,id),point:g.field.hero}));
  };
  use(0,'cloud26');
  use(0,'cloud16');
  assert.equal(duelView(d,0).progress.quest,6);
  assert.equal(duelView(d,1).progress.scene,'mountain');
  assert.ok(!duelView(d,1).progress.quest);
  use(1,'sea126');
  assert.equal(duelView(d,0).hero.wounds,2);
  assert.equal(duelView(d,1).dummy.wounds,2);
  use(1,'dream164');
  assert.ok(duelView(d,1).pending.title.includes('金龙'));
  assert.equal(duelView(d,0).pending,null);
  tickDuel(d,15000);tickDuel(d,15000);
  assert.equal(duelView(d,1).pending,null);
  assert.equal(find(d.players[1],'dream164')[0].atk,500);
});
