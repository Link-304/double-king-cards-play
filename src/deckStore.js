import { useEffect, useState } from 'react';
import { TEMPLATE_DECK, TEMPLATE_NAME, validateDeck } from './cards.js';

const BUILTIN = { id: 'builtin', name: TEMPLATE_NAME, ids: TEMPLATE_DECK };
const initial = () => ({ activeId: 'builtin', decks: [BUILTIN] });
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('dkc-decks-v1') || 'null');
    if (!saved || !Array.isArray(saved.decks)) return initial();
    const decks = [BUILTIN, ...saved.decks.filter(d => d.id !== 'builtin' && typeof d.id === 'string' &&
      typeof d.name === 'string' && !validateDeck(d.ids))];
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
  function save(name, ids) {
    if (!name.trim() || validateDeck(ids)) return false;
    const deck = { id: 'deck-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), name: name.trim().slice(0, 24), ids: [...ids] };
    setStore(s => ({ activeId: deck.id, decks: [...s.decks, deck] }));
    return true;
  }
  return { ...store, active, activate, save };
}
