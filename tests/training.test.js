import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_BY_ID as C, TEMPLATE_DECK, validateDeck } from '../src/cards.js';
import {
  createTraining, beginTraining, playTraining, advanceTraining, chooseTraining,
  cardCost, exciteOrder, simulateDeath, stopTraining,
} from '../src/trainingEngine.js';
import { setFieldInput, setFieldCommand, distance, validSummon } from '../src/battleField.js';

function fixture() {
  const g = beginTraining(createTraining(TEMPLATE_DECK, 12345));
  g.hand = []; g.board = []; g.deck = []; g.discard = []; g.logs = [];
  g.mana = 10; g.maxMana = 10; g.dummy = { hp: 6000, armor: 2000 };
  return g;
}
function add(g, zone, id, extra = {}) {
  const card = { id, uid: 'test' + (++g.serial), delta: 0, bonus: 0, onEnter: false, onUse: false, ...extra };
  g[zone].push(card); return card.uid;
}
test('模板合法，开局调度及女王加入两张王牌', () => {
  assert.equal(TEMPLATE_DECK.length, 20);
  assert.equal(validateDeck(TEMPLATE_DECK), '');
  const opening = createTraining(TEMPLATE_DECK, 123);
  assert.equal(opening.dummy.armor, 2000);
  assert.equal(opening.hand.length, 4);
  const returned = opening.hand.map(c => c.uid);
  const g = beginTraining(opening, returned);
  assert.ok(g.hand.every(c => !returned.includes(c.uid)));
  assert.equal(g.hand.length + g.deck.length, 22);
  assert.equal([...g.hand,...g.deck].filter(c => c.id === 'malygos').length, 1);
  assert.equal([...g.hand,...g.deck].filter(c => c.id === 'oathstone').length, 1);
});
test('费用刷新、护甲与递增疲劳', () => {
  const g = fixture(); add(g,'discard','rage');
  const next = advanceTraining(g,60000);
  assert.equal(next.stage, 2); assert.equal(next.mana,10);
  assert.equal(next.dummy.armor,2500); assert.equal(next.fatigue,200);
  assert.equal(next.hero.hp,1800); assert.equal(next.hand.length,1);
  const empty = advanceTraining(next,60000);
  assert.equal(empty.status,'ended'); assert.equal(empty.result,'loss');
});
test('女王与王子的减费按其他龙及阶段计算', () => {
  const g = fixture(); add(g,'board','sindragosa');
  const spell = { id:'breath', delta:0 };
  assert.equal(cardCost(g,spell),4);
  add(g,'board','kalecgos');
  assert.equal(cardCost(g,spell),2);
  assert.equal(cardCost(g,{id:'cloud'}),1);
  g.dragonPlays = 1;
  assert.equal(cardCost(g,{id:'cloud'}),3);
});
test('玛里苟斯重复龙语魔法且只支付一次', () => {
  let g = fixture(); add(g,'board','malygos'); add(g,'board','hatchling');
  const uid = add(g,'hand','rain');
  g = playTraining(g,uid);
  assert.equal(g.mana,8);
  assert.equal(g.hand.filter(c => c.id === 'rage').length,2);
  assert.ok(g.hand.filter(c => c.id === 'stars').every(c => c.bonus === 100));
  assert.equal(g.discard.filter(c => c.id === 'rain').length,1);
});
test('龙之宝库选择授予效果，原始复制不继承附魔', () => {
  let g = fixture(); add(g,'board','mirror');
  const dragon = add(g,'hand','cloud');
  add(g,'hand','hatchling');
  const spell = add(g,'hand','rage');
  const vault = add(g,'hand','vault');
  g = playTraining(g,vault); assert.equal(g.pending.kind,'vaultDragon');
  g = chooseTraining(g,dragon); assert.equal(g.pending.kind,'vaultSpell');
  g = chooseTraining(g,spell);
  assert.equal(g.hand.find(c => c.uid === dragon).onEnter,true);
  assert.equal(g.hand.find(c => c.uid === spell).onUse,true);
  g = playTraining(g,dragon);
  assert.ok(g.hand.some(c => c.id === 'cloud' && !c.onEnter));
  assert.equal(g.pending.kind,'cloud');
});
test('雏龙复制到牌库顶后抽牌并在弃牌时销毁', () => {
  let g = fixture(); add(g,'board','mirror');
  const hatch = add(g,'hand','hatchling');
  const target = add(g,'hand','cloud');
  g = playTraining(g,hatch);
  assert.ok(g.pending.options.some(o => o.value === target + ':top'));
  g = chooseTraining(g,target + ':top');
  assert.equal(g.deck[0].id,'cloud'); assert.equal(g.deck[0].temporary,true);
  add(g,'deck','rage');
  const temp = g.deck.shift(); g.hand.push(temp); g.board.push(temp);
  g = simulateDeath(g,temp.uid);
  assert.ok(g.deadDragons.includes('cloud'));
  assert.ok(!g.discard.some(c => c.uid === temp.uid));
});
test('誓言石召唤死亡龙，木桩伤害不计过量', () => {
  let g = fixture(); g.deadDragons = ['hatchling','mirror'];
  const stone = add(g,'hand','oathstone');
  g = playTraining(g,stone);
  assert.equal(g.board.length,2); assert.equal(g.pending,null);
  // No eligible hand dragon means the hatchling choice is skipped.
  g.dummy = {hp:50,armor:0};
  const rage = add(g,'hand','rage');
  g = playTraining(g,rage);
  assert.equal(g.result,'win'); assert.equal(g.total,50);
});
test('秩序法盘整理牌库并可激发底抽', () => {
  let g = fixture(); add(g,'deck','cloud'); add(g,'deck','rage'); add(g,'deck','mirror');
  const order = add(g,'hand','order');
  g = playTraining(g,order);
  assert.equal(g.deck[0].id,'rage'); assert.equal(g.orderUnlocked,true);
  g = exciteOrder(g); assert.equal(g.orderArmed,true);
  assert.equal(exciteOrder(g),g);
  const bottom = g.deck.at(-1).uid;
  g = advanceTraining(g,60000);
  assert.equal(g.hand.at(-1).uid,bottom); assert.equal(g.orderArmed,false);
});
test('自动攻击、暂停选择及手动结束', () => {
  let g = fixture(); const uid = add(g,'hand','cloud'); add(g,'hand','hatchling');
  g.field.opponent.stationary = true;
  g = playTraining(g,uid); assert.ok(g.pending);
  assert.equal(advanceTraining(g,1000),g);
  g = chooseTraining(g,g.pending.options[0].value);
  g = advanceTraining(g,1500);
  assert.equal(g.total,0);
  g = advanceTraining(g,10000);
  assert.ok(g.total >= 200);
  assert.equal(stopTraining(g).result,'stopped');
});
test('主战者与木桩均可移动，召唤限制与攻防指令生效', () => {
  let g = fixture();
  const enemy = { ...g.field.opponent };
  assert.equal(validSummon(g.field,{x:1100,y:300}),false);
  assert.equal(validSummon(g.field,{x:160,y:300}),true);
  assert.equal(validSummon(g.field,{x:g.field.hero.x+120,y:g.field.hero.y}),true);
  assert.equal(validSummon(g.field,{x:g.field.hero.x+121,y:g.field.hero.y}),false);
  g = setFieldInput(g,1,0);
  g = advanceTraining(g,1000);
  assert.ok(g.field.hero.x > 145);
  assert.notDeepEqual(g.field.opponent,enemy);
  assert.ok(g.field.opponent.x >= 25 && g.field.opponent.x <= 1175);
  assert.ok(g.field.opponent.y >= 25 && g.field.opponent.y <= 575);
  g = setFieldInput(g,0,0);
  g = setFieldCommand(g,'defend');
  assert.equal(g.field.command,'defend');
  const uid = add(g,'hand','hatchling');
  assert.equal(playTraining(g,uid,{x:1100,y:300}),g);
  g = playTraining(g,uid,{x:g.field.hero.x,y:g.field.hero.y});
  assert.ok(distance(g.board[0].pos,g.field.hero) < 1);
});
