import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_DECKS } from '../src/cards.js';
import { removeSavedDeck, restoreDeckStore } from '../src/deckStore.js';

const custom = { id: 'deck-local', name: '测试编队', ids: ['rage'], sandbox: true };
function store(activeId = BUILTIN_DECKS[0].id) {
  return { activeId, decks: [...BUILTIN_DECKS, custom] };
}

test('所有编队均可删除，删除当前编队时选择剩余第一项', () => {
  const original = store();
  const next = removeSavedDeck(original, BUILTIN_DECKS[0].id);
  assert.equal(next.activeId, BUILTIN_DECKS[1].id);
  assert.equal(next.decks.length, original.decks.length - 1);
  assert.ok(original.decks.some(d => d.id === BUILTIN_DECKS[0].id));
  assert.equal(removeSavedDeck(next, custom.id).activeId, next.activeId);
  assert.equal(removeSavedDeck(next, 'missing'), next);
});

test('删除最后一个编队后保持空列表，刷新不会恢复模板', () => {
  let next = store();
  for (const deck of [...next.decks]) next = removeSavedDeck(next, deck.id);
  assert.deepEqual(next, { activeId: null, decks: [] });
  assert.deepEqual(restoreDeckStore(JSON.parse(JSON.stringify(next))), next);
});

test('首次使用提供模板，已有存档保留用户删除结果', () => {
  assert.deepEqual(restoreDeckStore(null).decks.map(d => d.id), BUILTIN_DECKS.map(d => d.id));
  const saved = { activeId: 'missing', decks: [custom, null, custom] };
  const restored = restoreDeckStore(saved);
  assert.deepEqual(restored.decks, [custom]);
  assert.equal(restored.activeId, custom.id);
});
