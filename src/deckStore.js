import { useEffect, useState } from 'react';
import { BUILTIN_DECKS, validateDeck, validateTestDeck } from './cards.js';

const initial = () => ({
  activeId: BUILTIN_DECKS[0]?.id ?? null,
  decks: BUILTIN_DECKS.map(deck => ({ ...deck, ids: [...deck.ids] })),
});
export const isBuiltinDeck = id => BUILTIN_DECKS.some(deck => deck.id === id);

export function removeSavedDeck(store, id) {
  if (!store.decks.some(deck => deck.id === id)) return store;
  const decks = store.decks.filter(deck => deck.id !== id);
  return {
    ...store,
    decks,
    activeId: store.activeId === id ? (decks[0]?.id ?? null) : store.activeId,
  };
}
export function restoreDeckStore(saved) {
  if (!saved || !Array.isArray(saved.decks)) return initial();
  const seen = new Set();
  const decks = saved.decks.filter(d => {
    if (!d || typeof d.id !== 'string' || seen.has(d.id) || typeof d.name !== 'string' ||
        (d.sandbox ? validateTestDeck(d.ids) : validateDeck(d.ids))) return false;
    seen.add(d.id);
    return true;
  });
  return { decks, activeId: decks.some(d => d.id === saved.activeId) ? saved.activeId : (decks[0]?.id ?? null) };
}
const templateVersion = 4;
export function migrateDeckStore(saved) {
  const store = restoreDeckStore(saved);
  if (!Array.isArray(saved?.decks)) return store;
  // Only introduce templates released after this save. Deleted decks stay deleted.
  for (const [version,id] of [[3,'builtin-cloud'],[4,'builtin-mouse']]) {
    if ((saved.templateVersion ?? 0) >= version || store.decks.some(d=>d.id===id)) continue;
    const deck=BUILTIN_DECKS.find(d=>d.id===id);
    store.decks.push({...deck,ids:[...deck.ids]});
    store.activeId ??= id;
  }
  return store;
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('dkc-decks-v1') || 'null');
    return migrateDeckStore(saved);
  } catch { return initial(); }
}
export function useDeckStore() {
  const [store, setStore] = useState(load);
  useEffect(() => {
    try { localStorage.setItem('dkc-decks-v1', JSON.stringify({...store,templateVersion})); } catch {}
  }, [store]);
  const active = store.decks.find(d => d.id === store.activeId) || null;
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
