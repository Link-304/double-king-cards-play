import { useEffect, useState } from 'react';
import { BUILTIN_DECKS, validateDeck, validateTestDeck } from './cards.js';

const BUILTIN = BUILTIN_DECKS[0];
const initial = () => ({ activeId: 'builtin', decks: BUILTIN_DECKS });
export const isBuiltinDeck = id => BUILTIN_DECKS.some(deck => deck.id === id);

export function removeSavedDeck(store, id) {
  if (isBuiltinDeck(id) || !store.decks.some(deck => deck.id === id)) return store;
  return {
    ...store,
    decks: store.decks.filter(deck => deck.id !== id),
    activeId: store.activeId === id ? BUILTIN.id : store.activeId,
  };
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('dkc-decks-v1') || 'null');
    if (!saved || !Array.isArray(saved.decks)) return initial();
    const decks = [...BUILTIN_DECKS, ...saved.decks.filter(d => !BUILTIN_DECKS.some(b => b.id === d.id) && typeof d.id === 'string' &&
      typeof d.name === 'string' && !(d.sandbox ? validateTestDeck(d.ids) : validateDeck(d.ids)))];
    return { decks, activeId: decks.some(d => d.id === saved.activeId) ? saved.activeId : 'builtin' };
  } catch { return initial(); }
}
export function useDeckStore() {
  const [store, setStore] = useState(load);
  useEffect(() => {
    try { localStorage.setItem('dkc-decks-v1', JSON.stringify(store)); } catch {}
  }, [store]);
  const active = store.decks.find(d => d.id === store.activeId) || BUILTIN;
  function activate(id) {
    setStore(s => s.decks.some(d => d.id === id) ? { ...s, activeId: id } : s);
  }
  function save(name, ids, {sandbox=false} = {}) {
    if (!name.trim() || (sandbox ? validateTestDeck(ids) : validateDeck(ids))) return false;
    const deck = { id: 'deck-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), name: name.trim().slice(0, 24), ids: [...ids], sandbox };
    setStore(s => ({ activeId: deck.id, decks: [...s.decks, deck] }));
    return true;
  }
  function remove(id) {
    setStore(s => removeSavedDeck(s, id));
  }
  return { ...store, active, activate, save, remove };
}
