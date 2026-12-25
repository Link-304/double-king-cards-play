import React, { useEffect, useRef, useState } from 'react';
import { Check, Crown, Minus, Plus, Search, Save, Layers3, X } from './pixelIcons.jsx';
import { CARDS, CARD_BY_ID as C, TEMPLATE_DECK, validateDeck, validateTestDeck } from './cards.js';
import { CardArt } from './art.jsx';
import { isBuiltinDeck } from './deckStore.js';

function counts(ids) {
  return ids.reduce((map, id) => ({ ...map, [id]: (map[id] || 0) + 1 }), {});
}
function DeleteDeckDialog({ deck, active, nextDeck, onCancel, onConfirm }) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    cancel.current?.focus();
    function keydown(event) {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); }
      if (event.key === 'Tab') {
        const buttons = dialog.current?.querySelectorAll('button');
        if (!buttons?.length) return;
        if (event.shiftKey && document.activeElement === buttons[0]) {
          event.preventDefault(); buttons[buttons.length - 1].focus();
        } else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
          event.preventDefault(); buttons[0].focus();
        }
      }
    }
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      if (previous?.isConnected) previous.focus();
    };
  }, [onCancel]);
  return <div className="modal-backdrop" onMouseDown={onCancel}>
    <div className="modal delete-deck-dialog" role="alertdialog" aria-modal="true"
      aria-labelledby="delete-deck-title" aria-describedby="delete-deck-description"
      ref={dialog} onMouseDown={event => event.stopPropagation()}>
      <div className="panel-body">
        <h2 id="delete-deck-title">删除编队</h2>
        <p id="delete-deck-description" className="muted">确定删除「{deck.name}」吗？删除后无法恢复。
          {active && (nextDeck ? ' 当前编队将切换至「' + nextDeck.name + '」。' : ' 删除后将没有启用的编队。')}</p>
        <div className="delete-deck-actions">
          <button ref={cancel} className="secondary-action" onClick={onCancel}>取消</button>
          <button className="danger-action" onClick={onConfirm}>确认删除</button>
        </div>
      </div>
    </div>
  </div>;
}
export function DeckBuilder({ store, onCard }) {
  const [tab, setTab] = useState('卡组');
  const [draft, setDraft] = useState([...(store.active?.ids ?? [])]);
  const [name, setName] = useState(store.active ? store.active.name + ' · 改编' : '新编队');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [faction, setFaction] = useState('全部');
  const [sandbox, setSandbox] = useState(!!store.active?.sandbox);
  const [deleting, setDeleting] = useState(null);
  const closeDelete = React.useCallback(() => setDeleting(null), []);
  const tally = counts(draft);
  const activeCounts = counts(store.active?.ids ?? []);
  const aces = draft.filter(id => C[id].ace).length;
  const error = sandbox ? validateTestDeck(draft) : validateDeck(draft);
  function canAdd(id) {
    const c=C[id];
    return draft.length<20 && (tally[id]||0)<(c.ace?1:2) &&
      (sandbox || (c.ace ? aces<2 : draft.length-aces<18));
  }
  function newTestDeck() {
    setDraft([]); setName('新测试编队'); setSandbox(true); setFaction('全部');
    setMessage(''); setTab('编辑');
  }
  function loadTemplate() {
    setDraft([...TEMPLATE_DECK]); setName('碧蓝之龙誓约 · 改编'); setSandbox(false);
    setMessage('已载入初始模板到编辑区。'); setTab('编辑');
  }
  function load(deck) {
    store.activate(deck.id); setDraft([...deck.ids]); setSandbox(!!deck.sandbox); setName(deck.name + ' · 改编'); setMessage('已加载「' + deck.name + '」。'); setTab('卡组');
  }
  function change(id, delta) {
    setMessage('');
    if (delta > 0 && !canAdd(id)) return;
    setDraft(d => delta > 0 ? [...d, id] : d.filter((x, i) => x !== id || i !== d.lastIndexOf(id)));
  }
  function save() {
    if (store.save(name, draft, {sandbox})) { setMessage('已保存并启用新编队。'); setTab('编队'); }
  }
  return <div className="panel panel-body">
    <div className="tabs" role="tablist">{['卡组','编辑','编队'].map(t => <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? 'selected' : ''} onClick={() => { setTab(t); setMessage(''); }}>{t}</button>)}</div>
    {message && <div className="notice"><Check size={17}/>{message}</div>}
    {tab === '卡组' && (store.active ? <>
      <div className="subheading"><div><div className="eyebrow">ACTIVE DECK</div><h2>{store.active.name}</h2><p className="muted">当前使用的卡组 · {store.active.ids.length} 张</p></div><div className="command-buttons">
        <button className="secondary-action" onClick={newTestDeck}>新建测试编队</button>
        <button className="secondary-action" onClick={() => { setDraft([...store.active.ids]); setSandbox(!!store.active.sandbox); setName(store.active.name + ' · 改编'); setTab('编辑'); }}>编辑卡组</button></div></div>
      <div className="deck-list">{Object.entries(activeCounts).sort(([a],[b]) => C[a].cost-C[b].cost).map(([id,n]) =>
        <button className="deck-line" key={id} onClick={() => onCard(C[id])}><span className="mini-cost">{C[id].cost}</span><span>{C[id].name}</span>{C[id].ace && <Crown size={14}/>}<b>×{n}</b></button>)}</div>
    </> : <div className="empty-state">
      <h2>暂无启用的编队</h2><p>创建新编队，或从初始模板开始编辑。</p>
      <div className="delete-deck-actions">
        <button className="secondary-action" onClick={loadTemplate}>载入初始模板</button>
        <button className="primary-action enabled" onClick={newTestDeck}>新建测试编队</button>
      </div>
    </div>)}
    {tab === '编辑' && <div className="builder-preview">
      <div>
        <div className="subheading"><h2>可用卡牌</h2></div>
        <label className="field">卡池<select value={faction} onChange={e => setFaction(e.target.value)}>
          {['全部','碧蓝之龙誓约','太阳无影','虔诚祷告','禁忌'].map(f => <option key={f}>{f}</option>)}
        </select></label>
        <label className="search-box"><Search size={17}/><input placeholder="搜索卡牌名称" value={search} onChange={e => setSearch(e.target.value)}/></label>
        <div className="edit-list">{CARDS.filter(c => (!c.faction || !c.generated) && (faction==='全部' || (c.faction||'碧蓝之龙誓约')===faction) && c.name.includes(search.trim())).map(c => <div className="edit-line" key={c.id}>
          <button className="edit-card-name" onClick={() => onCard(c)}><span className="mini-cost">{c.cost}</span>{c.name}{c.ace && <Crown size={13}/>}</button>
          <button className="small-button" disabled={!tally[c.id]} onClick={() => change(c.id,-1)} aria-label={'移除' + c.name}><Minus size={15}/></button>
          <span className="quantity">{tally[c.id] || 0}</span>
          <button className="small-button" disabled={!canAdd(c.id)} onClick={() => change(c.id,1)} aria-label={'添加' + c.name}><Plus size={15}/></button>
        </div>)}</div>
      </div>
      <div className="build-summary"><h2>构筑统计</h2>
        <div className="stat-row"><span>普通卡</span><strong>{draft.length-aces}{sandbox?'':' / 18'}</strong></div>
        <div className="stat-row"><span>王牌</span><strong>{aces}{sandbox?'':' / 2'}</strong></div>
        <label className="field"><span><input type="checkbox" checked={sandbox} onChange={e => setSandbox(e.target.checked)}/> 测试编队（1 至 20 张）</span></label>
        <p className="muted">{error || '构筑合法，可以保存。'}</p>
        <label className="field">编队名称<input value={name} maxLength={24} onChange={e => setName(e.target.value)}/></label>
        <button className="primary-action enabled" disabled={!!error || !name.trim()} onClick={save}><Save size={16}/>保存为新编队</button>
        <button className="secondary-action wide" onClick={() => { setDraft([...TEMPLATE_DECK]); setSandbox(false); setMessage('已载入初始模板到编辑区。'); }}>载入初始模板</button>
      </div>
    </div>}
    {tab === '编队' && <div className="team-list">{!store.decks.length && <div className="empty-state">
      <p>暂无编队</p><button className="secondary-action" onClick={newTestDeck}>新建测试编队</button>
    </div>}{store.decks.map(d => <div className="team-entry" key={d.id}>
      <Layers3 size={22}/><div><strong>{d.name}</strong><p>{isBuiltinDeck(d.id) ? '初始模板' : '本地编队'} · {d.ids.length} 张</p></div>
      <div className="team-entry-actions">
        <button className="secondary-action" onClick={() => load(d)}>{d.id === store.activeId ? '查看当前' : '启用'}</button>
        <button className="danger-action" aria-label={'删除' + d.name} onClick={() => setDeleting(d)}><X size={16}/>删除</button>
      </div>
    </div>)}</div>}
    {deleting && <DeleteDeckDialog deck={deleting} active={deleting.id === store.activeId}
      nextDeck={store.decks.find(d => d.id !== deleting.id)} onCancel={closeDelete}
      onConfirm={() => {
        store.remove(deleting.id);
        if (deleting.id === store.activeId) {
          const next = store.decks.find(d => d.id !== deleting.id);
          setDraft([...(next?.ids ?? [])]); setSandbox(!!next?.sandbox);
          setName(next ? next.name + ' · 改编' : '新编队');
        }
        setMessage('已删除「' + deleting.name + '」。');
        setDeleting(null);
      }}/>}
  </div>;
}
