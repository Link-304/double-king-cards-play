import React, { useLayoutEffect, useRef, useState } from 'react';
import { Archive, Crown, Layers3, Shield, Sparkles, Swords, Target, Timer, X } from './pixelIcons.jsx';
import { CARD_BY_ID as C } from './cards.js';
import { createBattleField, validSummon, controlledMinion, strongestMinion, sectorPath, FIELD_WIDTH, FIELD_HEIGHT, SUMMON_RANGE } from './battleField.js';
import { artUrl, DragonSprite, DummyArt, HeroSprite, FactionArt } from './art.jsx';
import { clientToField } from './fieldViewport.js';
import { facingFromDelta } from './actorFacing.js';

function Court() {
  return <img className="court-art pixel-sprite" src={artUrl('court-maple')} alt="" aria-hidden="true" draggable="false"/>;
}
function positionStyle(p) {
  return { left: (p.x/FIELD_WIDTH*100) + '%', top: (p.y/FIELD_HEIGHT*100) + '%', '--actor-layer': Math.round(p.y/10)+2 };
}
function FieldActor({ pos, initialFacing = 0, className, label, children }) {
  const previous = useRef(pos);
  const [facing, setFacing] = useState(initialFacing);
  useLayoutEffect(() => {
    const dx = pos.x - previous.current.x, dy = pos.y - previous.current.y;
    previous.current = { x: pos.x, y: pos.y };
    setFacing(f => facingFromDelta(dx, dy, f));
  }, [pos.x, pos.y]);
  const flip = facing >= 3 && facing <= 5;
  return <div className={`field-actor ${className}`} style={positionStyle(pos)}>
    <span className="actor-label">{label}</span>
    {typeof children === 'function' ? children(facing) : <span className={`actor-sprite ${flip ? 'mirrored' : ''}`}>{children}</span>}
    <i/><svg className="facing-marker" viewBox="0 0 20 20" aria-hidden="true" style={{ transform: `translateX(-50%) rotate(${facing * 45}deg)` }}>
      <path d="M3 5 L17 10 L3 15 L7 10 Z"/>
    </svg>
  </div>;
}
export function Battlefield({ game, timeLabel = '01:00', placing = null, onFieldClick, onCancel, onCommand, onSync, onSyncAction, paused = false }) {
  const [pointer, setPointer] = useState(null);
  const field = game?.field || createBattleField();
  const ended = game?.status === 'ended';
  const controlled = game && controlledMinion(game);
  const canSync = game && strongestMinion(game);
  const action = field.action && game?.time < field.action.until ? field.action : null;
  const attackWait = Math.max(0, (field.manualAttackAt || 0) - (game?.time || 0));
  const dodgeWait = Math.max(0, (field.dodgeAt || 0) - (game?.time || 0));
  const inactive = !game || ended || paused || !!game.pending;
  const toPoint = e => {
    const r = e.currentTarget.getBoundingClientRect();
    return clientToField(r, e.clientX, e.clientY);
  };
  const valid = pointer && validSummon(field,pointer);
  const lastHit = game?.logs.find(l => l.kind === 'damage');
  return <div className={`battlefield ${game ? 'battlefield-live' : ''}`}>
    <div className="battle-hud">
      <div className="fighter-hud"><span className="fighter-icon ally-icon"><Crown size={19}/></span><div><strong>己方主战者</strong>
        <div className="health-track"><i style={{width: ((game?.hero.hp ?? 2000)/2000*100)+'%'}}/></div>
        <small>{(game?.hero.hp ?? 2000).toLocaleString()} / 2,000 · 护甲 {game?.hero.armor ?? 0}</small></div></div>
      <div className="battle-clock"><Timer size={15}/><strong>{timeLabel}</strong><small className="hud-mana">费用 {game?.mana ?? 1} / {game?.maxMana ?? 1}</small></div>
      <div className="fighter-hud enemy-hud"><div><strong>训练木桩</strong>
        <div className="health-track"><i style={{width: ((game?.dummy.hp ?? 6000)/6000*100)+'%'}}/></div>
        <small>{(game?.dummy.hp ?? 6000).toLocaleString()} / 6,000 · 护盾 {(game?.dummy.armor ?? 2000).toLocaleString()}</small></div><span className="fighter-icon enemy-icon"><Target size={19}/></span></div>
    </div>
    <div className="court-surround"><div className={`court ${placing ? 'placing' : ''}`} onPointerMove={e => placing && setPointer(toPoint(e))}
      onPointerLeave={() => setPointer(null)} onPointerDown={e => {
        if (e.button === 2) { onCancel?.(); return; }
        if (placing && e.button === 0 && !ended) { const point = toPoint(e); if (point) onFieldClick?.(point); }
      }} onContextMenu={e => { e.preventDefault(); onCancel?.(); }}>
      <Court/>
      {controlled?.pos && <svg className="summon-guide sync-sector-guide" viewBox="0 0 1200 600" aria-hidden="true">
        <path d={sectorPath(controlled.pos, field.aim || {x:1,y:0}, C[controlled.id].cost)}/>
      </svg>}
      {action && controlled?.pos && <svg className="summon-guide sync-effect" viewBox="0 0 1200 600" aria-hidden="true">
        {action.kind === 'dodge'
          ? <line x1={action.from.x} y1={action.from.y} x2={controlled.pos.x} y2={controlled.pos.y} stroke="#a6edff" strokeWidth="12" strokeDasharray="12 8"/>
          : <path d={sectorPath(action.from, action.aim, action.cost)} fill="#ffe49a99" stroke="#ffe49a" strokeWidth="4"/>}
      </svg>}
      {placing && <svg className="summon-guide" viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true">
        <circle cx={field.hero.x} cy={field.hero.y} r={SUMMON_RANGE} fill="#d8eaa51c" stroke="#e5d08c" strokeWidth="3" strokeDasharray="10 8"/>
        {pointer && <circle cx={pointer.x} cy={pointer.y} r="22" fill={valid ? '#8be5af66' : '#e0776666'} stroke={valid ? '#a2e7b1' : '#ed9279'} strokeWidth="3"/>}
      </svg>}
      <FieldActor className="hero-actor" pos={field.hero} label="己方">{facing => <HeroSprite facing={facing}/>}</FieldActor>
      <FieldActor className="dummy-actor" pos={field.opponent} initialFacing={4} label="木桩"><DummyArt/></FieldActor>
      {game?.board.map(u => <FieldActor className={`dragon-actor ${controlled?.uid === u.uid ? 'synced-actor' : ''}`} key={u.uid} pos={u.pos || field.hero} label={(controlled?.uid === u.uid ? '同步 · ' : '') + C[u.id].name}>
        {C[u.id].faction ? <FactionArt card={C[u.id]}/> : <DragonSprite/>}
      </FieldActor>)}
      {lastHit && game.time-lastHit.time < 1000 && <div className="field-hit" key={lastHit.id} style={positionStyle(field.opponent)}>{lastHit.text}</div>}
    </div></div>
    <div className="battle-controls">
      {placing && <><span className="placement-hint">点击范围内的地面召唤</span><button onClick={onCancel}><X size={15}/>取消</button></>}
      <div className="command-buttons">
        <button className={controlled ? 'active' : ''} disabled={inactive || !canSync} onClick={onSync}>{controlled ? '退出同步' : '同步'}</button>
        {controlled ? <>
          <button disabled={inactive || !!attackWait} onClick={() => onSyncAction?.('attack')}><Swords size={16}/>攻击{attackWait > 0 && ` ${Math.ceil(attackWait/1000)}秒`}</button>
          <button disabled={inactive || !!dodgeWait} onClick={() => onSyncAction?.('dodge')}><Shield size={16}/>闪避{dodgeWait > 0 && ` ${Math.ceil(dodgeWait/1000)}秒`}</button>
        </> : <>
          <button className={field.command === 'attack' ? 'active' : ''} disabled={inactive} onClick={() => onCommand?.('attack')}><Swords size={16}/>攻击</button>
          <button className={field.command === 'defend' ? 'active' : ''} disabled={inactive} onClick={() => onCommand?.('defend')}><Shield size={16}/>防御</button>
        </>}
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
