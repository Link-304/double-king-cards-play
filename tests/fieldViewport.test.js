import test from 'node:test';
import assert from 'node:assert/strict';
import { clientToField } from '../src/fieldViewport.js';

test('maps scaled and offset play surfaces to unchanged logical coordinates', () => {
  for (const rect of [
    { left: 40, top: 76, width: 1200, height: 600 },
    { left: 180, top: 100, width: 800, height: 400 },
  ]) {
    assert.deepEqual(clientToField(rect, rect.left + rect.width / 2, rect.top + rect.height / 2), { x: 600, y: 300 });
    assert.deepEqual(clientToField(rect, rect.left, rect.top), { x: 0, y: 0 });
    assert.deepEqual(clientToField(rect, rect.left + rect.width, rect.top + rect.height), { x: 1200, y: 600 });
    assert.equal(clientToField(rect, rect.left - 1, rect.top), null);
  }
  assert.equal(clientToField({ width: 0, height: 0 }, 0, 0), null);
});
