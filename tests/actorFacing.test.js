import test from 'node:test';
import assert from 'node:assert/strict';
import { facingFromDelta, knightView } from '../src/actorFacing.js';

test('movement resolves eight directions and retains the last facing at rest', () => {
  const deltas = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  deltas.forEach(([x,y],i) => assert.equal(facingFromDelta(x,y), i));
  assert.equal(facingFromDelta(0,0,5), 5);
  assert.equal(knightView(4).flip, true);
  assert.equal(knightView(2).name, 'knight-blue-front');
  assert.equal(knightView(6).name, 'knight-blue-back');
});
