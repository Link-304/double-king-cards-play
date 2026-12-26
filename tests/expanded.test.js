import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, BUILTIN_DECKS, validateDeck, validateTestDeck } from '../src/cards.js';
import { createTraining, beginTraining, playTraining, chooseTraining, advanceTraining, activateCard, simulateEnemyAction } from '../src/trainingEngine.js';

function game(ids) {
  return beginTraining(createTraining(ids, 123, {sandbox:true}));
}
function put(g,id) {
  const c={id,uid:'test-card-'+id,delta:0,bonus:0};
  g.hand.push(c); g.mana=g.maxMana=10; return c.uid;
}
function answer(g) {
  for(let i=0;g.pending && i<30;i++) g=chooseTraining(g,g.pending.options[0].value);
  return g;
}
test('文档牌表及自由测试编队合法',()=>{
  assert.equal(BUILTIN_DECKS.length,3);
  for(const d of BUILTIN_DECKS) assert.equal(validateDeck(d.ids),'');
  assert.equal(validateTestDeck(['taboo5','taboo5','taboo0']),'');
  assert.ok(validateTestDeck(['taboo5','taboo5','taboo5']));
});
test('启迪教皇的描述止于随从加攻效果，不附带预设牌表',()=>{
  const pope=CARDS.find(c=>c.id==='prayer35');
  assert.match(pope.text,/自己场上的祷告随从获得等于HP数值的ATK。$/);
});
test('祷告按费用刷新延迟结算',()=>{
  let g=game(['prayer6','prayer11','prayer18','prayer4','prayer5','prayer7']);
  const uid=put(g,'prayer6'); g=playTraining(g,uid);
  assert.equal(g.pending.action,'prayerX');
  g=chooseTraining(g,'2');
  assert.equal(g.ext.delayed.length,1);
  const armor=g.hero.armor;
  g=advanceTraining(g,60000); assert.equal(g.hero.armor,armor);
  g=advanceTraining(g,60000); assert.equal(g.hero.armor,armor+400);
});
test('禁忌激发与反制消耗耐久',()=>{
  let g=game(['taboo0','taboo5','taboo6','taboo8','taboo10','taboo11']);
  g=answer(playTraining(g,put(g,'taboo0')));
  const u=g.board.find(c=>c.id==='taboo0'); assert.ok(u);
  g=activateCard(g,u.uid);
  g=simulateEnemyAction(g,{type:'法术'});
  assert.equal(g.board.find(c=>c.uid===u.uid).durability,2);
});
test('新增卡牌可进入结算与选择流程',()=>{
  for(const c of CARDS.filter(c=>c.faction && !c.generated)) {
    const g=game(['taboo5','prayer6','lamp12','lamp17','prayer11','taboo11']);
    g.pending=null; g.ext.taboo=6;
    const uid=put(g,c.id);
    const result=answer(playTraining(g,uid,{x:145,y:300}));
    assert.ok(result && result.status, c.name);
  }
});
