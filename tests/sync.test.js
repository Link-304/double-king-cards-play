import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATE_DECK } from '../src/cards.js';
import { createTraining, beginTraining, toggleSync, syncAction, advanceTraining } from '../src/trainingEngine.js';
import { strongestMinion, setFieldInput } from '../src/battleField.js';

function fixture() {
  const g = beginTraining(createTraining(TEMPLATE_DECK, 42));
  g.board = [
    { uid:'a', id:'cloud', pos:{x:300,y:300} },
    { uid:'b', id:'sindragosa', pos:{x:400,y:300} },
  ];
  g.field.opponent = { x:460, y:300, stationary:true };
  return g;
}
test('sync ranks minions by cost, ace, then current health plus attack', () => {
  const g = fixture();
  assert.equal(strongestMinion(g).uid,'b');
  g.board = [
    { uid:'a', id:'kalecgos', hp:1000, atk:1000 },
    { uid:'b', id:'malygos', hp:1, atk:1 },
    { uid:'c', id:'sindragosa', hp:5, atk:2 },
  ];
  assert.equal(strongestMinion(g).uid,'c');
  g.board.push({uid:'d',id:'cloud',hp:10,atk:10});
  g.board = [g.board[0],g.board[3]];
  assert.equal(strongestMinion(g).uid,'a');
  g.board = [{uid:'a',id:'cloud',hp:1,atk:2},{uid:'b',id:'cloud',hp:3,atk:2}];
  assert.equal(strongestMinion(g).uid,'b');
});
test('sync moves only the selected minion, attacks in aim direction and dodges with cooldown', () => {
  let g = toggleSync(fixture());
  assert.equal(g.field.syncUid,'b');
  const hero = {...g.field.hero};
  g = setFieldInput(g,0,-1);
  g = advanceTraining(g,100);
  assert.deepEqual(g.field.hero,hero);
  assert.ok(g.board.find(u=>u.uid==='b').pos.y < 300);
  g.board.find(u=>u.uid==='b').pos = {x:400,y:300};
  g = setFieldInput(g,1,0);
  g=setFieldInput(g,0,0);
  g.board=g.board.filter(u=>u.uid==='b');
  const total = g.total;
  g = syncAction(g,'attack');
  assert.equal(g.total,total);
  g=advanceTraining(g,4999);
  assert.equal(g.total,total);
  g=advanceTraining(g,1);
  assert.equal(g.total,total+200);
  assert.equal(syncAction(g,'attack'),g);
  const pos = {...g.board.find(u=>u.uid==='b').pos};
  g = syncAction(g,'dodge');
  assert.notDeepEqual(g.board.find(u=>u.uid==='b').pos,pos);
  assert.equal(syncAction(g,'dodge'),g);
  assert.equal(toggleSync(g).field.syncUid,null);
});
