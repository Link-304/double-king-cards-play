import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_DECKS } from '../src/cards.js';
import { isBuiltinDeck, removeSavedDeck } from '../src/deckStore.js';

const custom = { id: 'deck-local', name: '测试编队', ids: ['rage'] };
const other = { id: 'deck-other', name: '其他编队', ids: ['rain'] };
function store(activeId = custom.id) {
  return { activeId, decks: [...BUILTIN_DECKS, custom, other] };
}

test('删除当前本地编队后切换至初始模板', () => {
  const original = store();
  const next = removeSavedDeck(original, custom.id);
  assert.equal(next.activeId, BUILTIN_DECKS[0].id);
  assert.deepEqual(next.decks.map(d => d.id), [...BUILTIN_DECKS.map(d => d.id), other.id]);
  assert.ok(original.decks.includes(custom));
});

test('删除其他编队保留当前选择，内置模板与未知编队不可删除', () => {
  const original = store(other.id);
  assert.equal(removeSavedDeck(original, custom.id).activeId, other.id);
  for (const deck of BUILTIN_DECKS) {
    assert.ok(isBuiltinDeck(deck.id));
    assert.equal(removeSavedDeck(original, deck.id), original);
  }
  assert.equal(removeSavedDeck(original, 'missing'), original);
});
