import test from 'node:test';
import assert from 'node:assert/strict';
import { facingFromDelta, heroView } from '../src/actorFacing.js';

test('movement resolves eight directions and retains the last facing at rest', () => {
  const deltas = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  deltas.forEach(([x,y],i) => assert.equal(facingFromDelta(x,y), i));
  assert.equal(facingFromDelta(0,0,5), 5);
});

test('hero poses distinguish profile, front, rear and diagonal views on both sides', () => {
  const views = Array.from({length:8}, (_, i) => heroView(i));
  assert.deepEqual(views.map(v => v.flip), [false,false,false,true,true,true,false,false]);
  assert.deepEqual(views.map(v => v.profile), [true,false,false,false,true,false,false,false]);
  assert.deepEqual(views.map(v => v.rear), [false,false,false,false,false,true,true,true]);
  assert.deepEqual(views.map(v => v.diagonal), [false,true,false,true,false,true,false,true]);
});
