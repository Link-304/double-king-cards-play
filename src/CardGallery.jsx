import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight, Crown, Droplet, Hammer, Heart, Search, Shield, Sparkles, Sun,
  Sword, X, Anchor, Cloud, Feather, Swords,
} from 'lucide-react';
import { CardArt } from './art.jsx';
import { CARDS, TYPES } from './cards.js';
import './card-collection.css';

const factions = {
  '鼠族骑士': { tone:'mouse', Icon:Swords },
  '青云': { tone:'qing', Icon:Cloud },
  '幻想中的龙': { tone:'dream', Icon:Feather },
  '出斑斓海': { tone:'sea', Icon:Anchor },
  '碧蓝之龙誓约': { tone: 'dragon', Icon: Droplet },
  '太阳无影': { tone: 'solar', Icon: Sun },
  '虔诚祷告': { tone: 'prayer', Icon: Sparkles },
  '禁忌': { tone: 'taboo', Icon: Shield },
};
export const factionName = card => card.faction || '碧蓝之龙誓约';
export const factionTone = card => factions[factionName(card)].tone;

export function CardFilters({ search, setSearch, faction, setFaction, children }) {
  return <div className="collection-filters">
    <label className="collection-search">
      <Search size={17} aria-hidden="true"/>
      <input type="search" placeholder="搜索卡牌名称" aria-label="搜索卡牌名称"
        value={search} onChange={e => setSearch(e.target.value)}/>
    </label>
    <select value={faction} onChange={e => setFaction(e.target.value)} aria-label="选择卡池">
      <option value="全部">全部卡池</option>
      {Object.keys(factions).map(f => <option key={f}>{f}</option>)}
    </select>
    {children}
  </div>;
}

function Faction({ card }) {
  const name = factionName(card);
  const { Icon } = factions[name];
  return <span className="collection-faction"><Icon size={14} aria-hidden="true"/>{name}</span>;
}
function Stats({ card }) {
  return <span className="collection-stats">
    {card.atk != null && <span title="攻击"><Sword size={15}/><span className="stat-label">攻击</span>{card.atk}</span>}
    {card.hp != null && <span title="生命"><Heart size={14}/><span className="stat-label">生命</span>{card.hp}</span>}
    {card.infinite && <span title="耐久"><Hammer size={15}/>∞</span>}
    {card.durability != null && <span title="耐久"><Hammer size={15}/><span className="stat-label">耐久</span>{card.durability}</span>}
  </span>;
}
function Artwork({ card }) {
  return <span className="collection-art">
    <CardArt card={card}/>
    <span className="collection-cost" aria-label={card.cost + ' 费'}>{card.cost}</span>
    {card.ace && <span className="collection-ace"><Crown size={13}/>王牌</span>}
  </span>;
}
const CardPreview = memo(function CardPreview({ card, onClick }) {
  return <button className="card-preview collection-card" data-faction={factionTone(card)} onClick={() => onClick(card)}>
    <Artwork card={card}/>
    <span className="collection-copy">
      <span className="collection-category"><Faction card={card}/><span>{card.type}</span></span>
      <strong>{card.name}</strong>
      <span className="collection-description">{card.text}</span>
    </span>
    <span className="collection-footer">
      {card.atk != null || card.hp != null || card.durability != null
        ? <Stats card={card}/> : <span>{card.tribe || card.type}</span>}
      {card.generated && <span className="collection-generated">衍生</span>}
      <ChevronRight size={15} aria-hidden="true"/>
    </span>
  </button>;
});

function Effect({ text }) {
  return <div className="collection-effect">{text.split('\n').map((line, index) =>
    <p key={index}>{line.split(/(〔[^〕]+〕|入场时：|在场时：|离场时：|使用时：|对战开始时：)/g)
      .map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part)}</p>)}</div>;
}
export function CardModal({ card, close }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="modal collection-dialog" data-faction={factionTone(card)}
    aria-label={card.name} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div>
      <button className="collection-close" onClick={close} aria-label="关闭"><X size={19}/></button>
      <Artwork card={card}/>
      <div className="collection-detail">
        <div className="collection-category">
          <Faction card={card}/><span>{card.type}{card.tribe && card.tribe !== factionName(card) && ' · ' + card.tribe}</span>
        </div>
        <h2>{card.name}</h2>
        <Stats card={card}/>
        <Effect text={card.text}/>
        {(card.pool==='mouse' || card.id==='dream176') && <p className="collection-note">打出下一张鼠族骑士牌时，按获得顺序触发全部待命传令。重复的传令分别结算。</p>}
        {card.type==='阵地' && <p className="collection-note">阵地固定在部署点，无法移动或获得攻击力。</p>}
        {card.generated && <p className="collection-note">此卡也可通过其他卡牌效果获得。</p>}
      </div>
    </div>
  </dialog>;
}

export function CardGallery({ onCard }) {
  const [type, setType] = useState('全部');
  const [faction, setFaction] = useState('全部');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('费用升序');
  const cards = useMemo(() => CARDS.filter(c => (type === '全部' || c.type === type) &&
    (faction === '全部' || factionName(c) === faction) && c.name.includes(search.trim()))
    .sort((a,b) => sort === '费用升序' ? a.cost-b.cost : b.cost-a.cost), [type,faction,search,sort]);
  function reset() { setSearch(''); setFaction('全部'); setType('全部'); }
  return <section className="collection">
    <div className="collection-filters-panel">
      <CardFilters {...{ search, setSearch, faction, setFaction }}>
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="卡牌排序">
          <option>费用升序</option><option>费用降序</option>
        </select>
      </CardFilters>
      <div className="collection-navigation">
        <div className="collection-tabs" role="tablist" aria-label="卡牌类型">{TYPES.map(t =>
          <button key={t} role="tab" aria-selected={type === t} onClick={() => setType(t)}>{t}</button>)}</div>
        <span className="collection-count" aria-live="polite">共 <b>{cards.length}</b> 张</span>
      </div>
    </div>
    {cards.length ? <div className="card-grid collection-grid">
      {cards.map(c => <CardPreview key={c.id} card={c} onClick={onCard}/>)}
    </div> : <div className="collection-empty">没有符合条件的卡牌<button className="secondary-action" onClick={reset}>重置筛选</button></div>}
  </section>;
}
