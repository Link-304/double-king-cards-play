import React, { useState } from 'react';
import { Archive, Crown, Layers3, Shield, Sparkles, Swords, Target, Timer, X } from 'lucide-react';
import { CARD_BY_ID as C } from './cards.js';
import { createBattleField, validSummon, FIELD_WIDTH, FIELD_HEIGHT, SUMMON_RANGE } from './battleField.js';
import { DragonSprite, DummyArt, HeroSprite } from './art.jsx';

function Court() {
  return <svg className="court-art" viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <pattern id="courtTiles" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M0 0h60v60H0z" fill="#62b9ab"/><path d="M0 0h30v30H0zM30 30h30v30H30z" fill="#71c5b4"/>
        <path d="M0 0h60v2H0zM0 0h2v60H0z" fill="#479c92"/>
        <path d="M3 3h25v1H3zM33 33h24v1H33z" fill="#a1dfca" opacity=".8"/>
        <path d="M6 7h4v2H6zM10 9h2v2h-2zM48 49h5v2h-5zM39 12h3v2h-3z" fill="#a5dfc3" opacity=".65"/>
        <path d="M19 23h4v2h-4zM38 42h3v2h-3z" fill="#4da79a" opacity=".6"/>
      </pattern>
      <linearGradient id="courtShade" x2="0" y2="1"><stop stopColor="#e4fff0" stopOpacity=".16"/><stop offset=".5" stopColor="#173f39" stopOpacity="0"/><stop offset="1" stopColor="#246e74" stopOpacity=".12"/></linearGradient>
    </defs>
    <path d="M0 0h1200v600H0z" fill="url(#courtTiles)"/>
    <path d="M0 0h1200v600H0z" fill="url(#courtShade)"/>
    <g fill="none">
      <path d="M15 15h1170v570H15z" stroke="#3c897f" strokeWidth="14"/>
      <path d="M22 22h1156v556H22z" stroke="#ffe098" strokeWidth="3"/>
      <path d="M600 23v554" stroke="#e6c97e" strokeWidth="4"/>
      <path d="M600 230l54 70-54 70-54-70z" stroke="#ffe29a" strokeWidth="5"/>
      <path d="M600 247l40 53-40 53-40-53z" stroke="#a8dbc0" strokeWidth="3"/>
      <path d="M22 165h110q105 135 0 270H22M1178 165h-110q-105 135 0 270h110" stroke="#a1d3b7" strokeWidth="4"/>
      <path d="M23 215h65v170H23M1177 215h-65v170h65" stroke="#e4c987" strokeWidth="3"/>
    </g>
    <g fill="#ffe09a">
      <path d="M600 264l8 22 20 14-20 8-8 25-8-25-20-8 20-14z"/>
      {[ [28,28],[1156,28],[28,556],[1156,556] ].map(([x,y],i) => <path key={i} d={`M${x} ${y}h16v4h-12v12h-4z`}/>)}
    </g>
  </svg>;
}
function positionStyle(p) {
  return { left: (p.x/FIELD_WIDTH*100) + '%', top: (p.y/FIELD_HEIGHT*100) + '%', '--actor-layer': Math.round(p.y/10)+2 };
}
export function Battlefield({ game, timeLabel = '01:00', placing = null, onFieldClick, onCancel, onCommand, onCard }) {
  const [pointer, setPointer] = useState(null);
  const field = game?.field || createBattleField();
  const ended = game?.status === 'ended';
  const toPoint = e => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX-r.left)/r.width*FIELD_WIDTH, y: (e.clientY-r.top)/r.height*FIELD_HEIGHT };
  };
  const valid = pointer && validSummon(field,pointer);
  const lastHit = game?.logs.find(l => l.kind === 'damage');
  return <div className="battlefield">
    <div className="battle-hud">
      <div className="fighter-hud"><span className="fighter-icon ally-icon"><Crown size={19}/></span><div><strong>己方主战者</strong>
        <div className="health-track"><i style={{width: ((game?.hero.hp ?? 2000)/2000*100)+'%'}}/></div>
        <small>{(game?.hero.hp ?? 2000).toLocaleString()} / 2,000 · 护甲 {game?.hero.armor ?? 0}</small></div></div>
      <div className="battle-clock"><Timer size={15}/><strong>{timeLabel}</strong><small>阶段 {game?.stage ?? 1}</small></div>
      <div className="fighter-hud enemy-hud"><div><strong>训练木桩</strong>
        <div className="health-track"><i style={{width: ((game?.dummy.hp ?? 6000)/6000*100)+'%'}}/></div>
        <small>{(game?.dummy.hp ?? 6000).toLocaleString()} / 6,000 · 护盾 {(game?.dummy.armor ?? 2000).toLocaleString()}</small></div><span className="fighter-icon enemy-icon"><Target size={19}/></span></div>
    </div>
    <div className={`court ${placing ? 'placing' : ''}`} onPointerMove={e => placing && setPointer(toPoint(e))}
      onPointerLeave={() => setPointer(null)} onPointerDown={e => {
        if (e.button === 2) { onCancel?.(); return; }
        if (e.button === 0 && !ended) onFieldClick?.(toPoint(e));
      }} onContextMenu={e => { e.preventDefault(); onCancel?.(); }}>
      <Court/>
      {placing && <svg className="summon-guide" viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true">
        <circle cx={field.hero.x} cy={field.hero.y} r={SUMMON_RANGE} fill="#d8eaa51c" stroke="#e5d08c" strokeWidth="3" strokeDasharray="10 8"/>
        {pointer && <circle cx={pointer.x} cy={pointer.y} r="22" fill={valid ? '#8be5af66' : '#e0776666'} stroke={valid ? '#a2e7b1' : '#ed9279'} strokeWidth="3"/>}
      </svg>}
      <div className="field-actor hero-actor" style={positionStyle(field.hero)}><span className="actor-label">己方</span><HeroSprite/><i/></div>
      <div className="field-actor dummy-actor" style={positionStyle(field.opponent)}><span className="actor-label">木桩</span><DummyArt/><i/></div>
      {game?.board.map(u => <div className="field-actor dragon-actor" key={u.uid} style={positionStyle(u.pos || field.hero)}>
        <span className="actor-label">{C[u.id].name}</span><DragonSprite/><i/>
      </div>)}
      {lastHit && game.time-lastHit.time < 1000 && <div className="field-hit" key={lastHit.id} style={positionStyle(field.opponent)}>{lastHit.text}</div>}
    </div>
    <div className="battle-controls">
      {placing ? <><span className="placement-hint">点击范围内的地面召唤</span><button onClick={onCancel}><X size={15}/>取消</button></> :
        <span className="field-hint">{game ? 'WASD / 方向键移动 · 点击地面移动' : '战场预览'}</span>}
      <div className="command-buttons">
        <button className={field.command === 'attack' ? 'active' : ''} disabled={!game || ended} onClick={() => onCommand?.('attack')}><Swords size={16}/>攻击</button>
        <button className={field.command === 'defend' ? 'active' : ''} disabled={!game || ended} onClick={() => onCommand?.('defend')}><Shield size={16}/>防御</button>
      </div>
    </div>
  </div>;
}
export function BattlePiles({ game, onExcite }) {
  const [pile,setPile] = useState(null);
  const cards = pile === '牌库' ? game.deck : game.discard;
  const counts = {};
  cards.forEach(c => { counts[c.id] = (counts[c.id] || 0) + 1; });
  return <div className="battle-piles">
    <button onClick={() => setPile('牌库')}><Layers3 size={16}/>牌库 <b>{game.deck.length}</b></button>
    <button onClick={() => setPile('弃牌堆')}><Archive size={16}/>弃牌堆 <b>{game.discard.length}</b></button>
    <span><span className="mana-pill">{game.mana} / {game.maxMana}</span> 费用</span>
    {game.orderUnlocked && <button disabled={game.status === 'ended' || game.orderUsedStage === game.stage} onClick={onExcite}><Sparkles size={15}/>激发 0</button>}
    {game.orderArmed && <span className="table-effect-note">下次刷新从牌库底抽牌</span>}
    {pile && <div className="modal-backdrop" onMouseDown={() => setPile(null)}>
      <div className="modal choice-modal" role="dialog" aria-modal="true" aria-label={pile} onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close icon-button" onClick={() => setPile(null)} aria-label="关闭"><X size={17}/></button>
        <div className="panel-body"><div className="eyebrow">CARD PILE</div><h2>{pile} · {cards.length} 张</h2>
          <p className="muted">{pile === '牌库' ? '按费用展示，抽牌顺序隐藏。' : '当前弃牌堆内容。'}</p>
          <div className="choice-list">{Object.entries(counts).sort(([a],[b]) => C[a].cost-C[b].cost).map(([id,n]) =>
            <div className="deck-line" key={id}><span className="mini-cost">{C[id].cost}</span>{C[id].name}<b>×{n}</b></div>)}</div>
          {!cards.length && <p className="muted">暂无卡牌</p>}
        </div>
      </div>
    </div>}
  </div>;
}
