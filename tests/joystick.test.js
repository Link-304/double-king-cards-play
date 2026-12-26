import test from 'node:test';
import assert from 'node:assert/strict';
import { joystickVector } from '../src/joystick.js';

test('joystick applies a dead zone and clamps the knob while preserving direction', () => {
  assert.deepEqual(joystickVector(2, 0, 30), { x: 0, y: 0, offsetX: 0, offsetY: 0 });
  assert.deepEqual(joystickVector(60, 0, 30), { x: 1, y: 0, offsetX: 30, offsetY: 0 });
  assert.deepEqual(joystickVector(0, -15, 30), { x: 0, y: -1, offsetX: 0, offsetY: -15 });
  assert.equal(joystickVector(1, 1, 0).x, 0);
});
