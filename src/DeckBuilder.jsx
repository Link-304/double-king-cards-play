import React, { useState } from 'react';
import { Check, Crown, Minus, Plus, Search, Save, Layers3 } from './pixelIcons.jsx';
import { CARDS, CARD_BY_ID as C, TEMPLATE_DECK, validateDeck } from './cards.js';
import { CardArt } from './art.jsx';

function counts(ids) {
  return ids.reduce((map, id) => ({ ...map, [id]: (map[id] || 0) + 1 }), {});
}
export function DeckBuilder({ store, onCard }) {
  const [tab, setTab] = useState('卡组');
  const [draft, setDraft] = useState([...store.active.ids]);
  const [name, setName] = useState(store.active.name + ' · 改编');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const tally = counts(draft);
  const activeCounts = counts(store.active.ids);
  const aces = draft.filter(id => C[id].ace).length;
  const error = validateDeck(draft);
  function load(deck) {
    store.activate(deck.id); setDraft([...deck.ids]); setName(deck.name + ' · 改编'); setMessage('已加载「' + deck.name + '」。'); setTab('卡组');
  }
  function change(id, delta) {
    setMessage('');
    if (delta > 0 && (draft.length >= 20 || (tally[id] || 0) >= (C[id].ace ? 1 : 2) ||
        (C[id].ace && aces >= 2) || (!C[id].ace && draft.length - aces >= 18))) return;
    setDraft(d => delta > 0 ? [...d, id] : d.filter((x, i) => x !== id || i !== d.lastIndexOf(id)));
  }
  function save() {
    if (store.save(name, draft)) { setMessage('已保存并启用新编队。'); setTab('编队'); }
  }
  return <div className="panel panel-body">
    <div className="tabs" role="tablist">{['卡组','编辑','编队'].map(t => <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? 'selected' : ''} onClick={() => { setTab(t); setMessage(''); }}>{t}</button>)}</div>
    {message && <div className="notice"><Check size={17}/>{message}</div>}
    {tab === '卡组' && <>
      <div className="subheading"><div><div className="eyebrow">ACTIVE DECK</div><h2>{store.active.name}</h2><p className="muted">当前使用的卡组 · 20 张</p></div><button className="secondary-action" onClick={() => { setDraft([...store.active.ids]); setName(store.active.name + ' · 改编'); setTab('编辑'); }}>编辑卡组</button></div>
      <div className="deck-list">{Object.entries(activeCounts).sort(([a],[b]) => C[a].cost-C[b].cost).map(([id,n]) =>
        <button className="deck-line" key={id} onClick={() => onCard(C[id])}><span className="mini-cost">{C[id].cost}</span><span>{C[id].name}</span>{C[id].ace && <Crown size={14}/>}<b>×{n}</b></button>)}</div>
    </>}
    {tab === '编辑' && <div className="builder-preview">
      <div>
        <div className="subheading"><h2>可用卡牌</h2></div>
        <label className="search-box"><Search size={17}/><input placeholder="搜索卡牌名称" value={search} onChange={e => setSearch(e.target.value)}/></label>
        <div className="edit-list">{CARDS.filter(c => c.name.includes(search.trim())).map(c => <div className="edit-line" key={c.id}>
          <button className="edit-card-name" onClick={() => onCard(c)}><span className="mini-cost">{c.cost}</span>{c.name}{c.ace && <Crown size={13}/>}</button>
          <button className="small-button" disabled={!tally[c.id]} onClick={() => change(c.id,-1)} aria-label={'移除' + c.name}><Minus size={15}/></button>
          <span className="quantity">{tally[c.id] || 0}</span>
          <button className="small-button" disabled={draft.length >= 20 || (tally[c.id] || 0) >= (c.ace ? 1 : 2) || (c.ace ? aces >= 2 : draft.length-aces >= 18)} onClick={() => change(c.id,1)} aria-label={'添加' + c.name}><Plus size={15}/></button>
        </div>)}</div>
      </div>
      <div className="build-summary"><h2>构筑统计</h2>
        <div className="stat-row"><span>普通卡</span><strong>{draft.length-aces} / 18</strong></div>
        <div className="stat-row"><span>王牌</span><strong>{aces} / 2</strong></div>
        <p className="muted">{error || '构筑合法，可以保存。'}</p>
        <label className="field">编队名称<input value={name} maxLength={24} onChange={e => setName(e.target.value)}/></label>
        <button className="primary-action enabled" disabled={!!error || !name.trim()} onClick={save}><Save size={16}/>保存为新编队</button>
        <button className="secondary-action wide" onClick={() => { setDraft([...TEMPLATE_DECK]); setMessage('已载入初始模板到编辑区。'); }}>载入初始模板</button>
      </div>
    </div>}
    {tab === '编队' && <div className="team-list">{store.decks.map(d => <div className="team-entry" key={d.id}>
      <Layers3 size={22}/><div><strong>{d.name}</strong><p>{d.id === 'builtin' ? '初始模板' : '本地编队'} · 20 张</p></div>
      <button className="secondary-action" onClick={() => load(d)}>{d.id === store.activeId ? '查看当前' : '启用'}</button>
    </div>)}</div>}
  </div>;
}
