import test from 'node:test';
import assert from 'node:assert/strict';
import { attackSector, aimedAt, sectorPath, setFieldInput } from '../src/battleField.js';
import { createTraining, beginTraining, toggleSync, syncAction } from '../src/trainingEngine.js';
import { TEMPLATE_DECK } from '../src/cards.js';

test('sector radius and angle grow with printed cost and cap at ten', () => {
  assert.equal(attackSector(0).radius,120);
  assert.equal(attackSector(5).radius,190);
  assert.equal(attackSector(10).radius,260);
  assert.ok(attackSector(5).angle > attackSector(0).angle);
  assert.deepEqual(attackSector(20),attackSector(10));
});
test('sector checks direction, range and angular boundaries', () => {
  const origin = {x:0,y:0}, right = {x:1,y:0};
  const at = (r,deg) => ({x:r*Math.cos(deg*Math.PI/180),y:r*Math.sin(deg*Math.PI/180)});
  assert.equal(aimedAt(origin,right,at(150,45),0),false);
  assert.equal(aimedAt(origin,right,at(150,45),5),true);
  assert.equal(aimedAt(origin,right,at(150,55),5),true);
  assert.equal(aimedAt(origin,right,at(150,56),5),false);
  assert.equal(aimedAt(origin,right,at(191,0),5),false);
  assert.equal(aimedAt(origin,{x:0,y:-1},{x:0,y:-150},5),true);
  assert.equal(aimedAt(origin,right,{x:-1,y:0},10),false);
  assert.ok(sectorPath(origin,right,5).includes('A 190 190'));
});
test('synchronized strike uses the scaled sector in combat', () => {
  let g=beginTraining(createTraining(TEMPLATE_DECK,42));
  g.board=[{uid:'a',id:'sindragosa',pos:{x:400,y:300}}];
  g.field.opponent={x:560,y:300,stationary:true};
  g=toggleSync(g); g=setFieldInput(g,1,0);
  g=setFieldInput(g,0,0);
  g=syncAction(g,'attack');
  assert.equal(g.total,200);
  assert.equal(g.time,0);
  assert.equal(g.field.action.kind,'attack');
});
