import { DirectionJoystick } from './DirectionJoystick.jsx';
import { attackPhase, canAttack } from './combat.js';
import { woundLabel } from './mechanics.js';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Archive, Crown, GalleryHorizontalEnd, Layers3, Link2, Shield, Sparkles, Swords, Target, Timer, X, Zap } from 'lucide-react';
import { CARD_BY_ID as C } from './cards.js';
import { createBattleField, validSummon, controlledMinion, strongestMinion, sectorPath, FIELD_WIDTH, FIELD_HEIGHT, SUMMON_RANGE } from './battleField.js';
import { DragonSprite, DummyArt, HeroSprite, FactionArt } from './art.jsx';
import { clientToField } from './fieldViewport.js';
import { facingFromDelta } from './actorFacing.js';

function positionStyle(p) {
  return { left: (p.x/FIELD_WIDTH*100) + '%', top: (p.y/FIELD_HEIGHT*100) + '%', '--actor-layer': Math.round(p.y/10)+2 };
}
function AttackTimer({unit,time}) {
  const phase=attackPhase(unit,time);
  if (!phase) return null;
  const left=phase.until-time;
  const fill=(phase.name==='蓄力'?1-left/phase.duration:left/phase.duration)*100;
  return <span className={'attack-timer '+(phase.name==='蓄力'?'charging':'cooling')}
    style={{'--fill':fill+'%'}}>{phase.name} {Math.ceil(left/1000)}s</span>;
}
function FieldActor({ pos, initialFacing = 0, className, label, unit, time, children }) {
  const previous = useRef(pos);
  const [facing, setFacing] = useState(initialFacing);
  const [moving, setMoving] = useState(false);
  const hero = typeof children === 'function';
  useLayoutEffect(() => {
    const dx = pos.x - previous.current.x, dy = pos.y - previous.current.y;
    previous.current = { x: pos.x, y: pos.y };
    setFacing(f => facingFromDelta(dx, dy, f));
    if (!hero || (!dx && !dy)) return;
    // The engine publishes positions every 100 ms. Keep walking between updates.
    setMoving(true);
    const stop = window.setTimeout(() => setMoving(false), 180);
    return () => window.clearTimeout(stop);
  }, [pos.x, pos.y, hero]);
  const flip = facing >= 3 && facing <= 5;
  return <div className={`field-actor ${className} ${unit?.knockedUntil>time ? 'knocked' : ''}`} style={positionStyle(pos)}>
    <span className="actor-label">{label}</span>
    {hero ? children(facing, moving) : <span className={`actor-sprite ${flip ? 'mirrored' : ''}`}>{children}</span>}
    <AttackTimer unit={unit} time={time}/>
    <i/><svg className="facing-marker" viewBox="0 0 20 20" aria-hidden="true" style={{ transform: `translateX(-50%) rotate(${facing * 45}deg)` }}>
      <path d="M3 5 L17 10 L3 15 L7 10 Z"/>
    </svg>
  </div>;
}
function FighterHud({ name, enemy = false, hp, max, armor, dummy = false, hand, deck }) {
  const Icon = dummy ? Target : Crown;
  const health = Math.max(0, Math.min(100, hp / max * 100));
  return <div className={`fighter-hud ${enemy ? 'enemy-hud' : ''}`}>
    <span className="fighter-icon"><Icon size={23} strokeWidth={2.25}/></span>
    <div className="fighter-info">
      <div className="fighter-status">
        <strong title={name}>{name}</strong>
        {hand != null && <span className="fighter-counts">
          <span title="对手手牌"><GalleryHorizontalEnd size={13}/><span className="hud-label">手牌</span>{hand}</span>
          <span title="对手牌库"><Layers3 size={13}/><span className="hud-label">牌库</span>{deck}</span>
        </span>}
      </div>
      <div className="health-track" role="meter" aria-label={name+'生命'} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.max(0, Math.min(max, hp))}>
        <i style={{width: health+'%'}}/>
      </div>
      <div className="fighter-values">
        <span><b>{hp.toLocaleString()}</b> / {max.toLocaleString()}</span>
        <span className="hud-armor" title={dummy ? '护盾' : '护甲'}><Shield size={12}/><span className="hud-label">{dummy ? '护盾' : '护甲'}</span>{armor.toLocaleString()}</span>
      </div>
    </div>
  </div>;
}
export function Battlefield({ children, game, opponent, timeLabel = '01:00', placing = null, onMove, onFieldClick, onCancel, onCommand, onSync, onSyncAction, paused = false }) {
  const [pointer, setPointer] = useState(null);
  const field = game?.field || createBattleField();
  const ended = game?.status === 'ended';
  const controlled = game && controlledMinion(game);
  const canSync = game && strongestMinion(game);
  const action = field.action && game?.time < field.action.until ? field.action : null;
  const phase=attackPhase(controlled,game?.time);
  const dodgeWait = Math.max(0, (field.dodgeAt || 0) - (game?.time || 0));
  const inactive = !game || ended || paused || !!game.pending;
  const toPoint = e => {
    const r = e.currentTarget.getBoundingClientRect();
    return clientToField(r, e.clientX, e.clientY);
  };
  const valid = pointer && validSummon(field,pointer);
  const lastHit = game?.logs.find(l => l.kind === 'damage');
  const enemyMax = game?.duel ? 2000 : 6000;
  return <div className={`battlefield ${game ? 'battlefield-live' : ''}`}>
    <div className="battle-hud">
      <FighterHud name="己方主战者" hp={game?.hero.hp ?? 2000} max={2000} armor={game?.hero.armor ?? 0}/>
      <div className="battle-clock">
        <div><span><Timer size={13}/>阶段 {game?.stage ?? 1}</span><strong>{timeLabel}</strong></div>
        <div className="hud-mana"><span><Zap size={13}/>费用</span><strong>{game?.mana ?? 1}<small> / {game?.maxMana ?? 1}</small></strong></div>
      </div>
      <FighterHud name={game?.duel ? opponent : '训练木桩'} enemy dummy={!game?.duel} hp={game?.dummy.hp ?? enemyMax}
        max={enemyMax} armor={game?.dummy.armor ?? 2000} hand={game?.enemyHandCount} deck={game?.enemyDeckCount}/>
    </div>
    <div className="court-surround"><div className={`court ${game?.progress?.scene || ''} ${placing ? 'placing' : ''}`} onPointerMove={e => placing && setPointer(toPoint(e))}
      onPointerLeave={() => setPointer(null)} onPointerDown={e => {
        if (e.button === 2) { onCancel?.(); return; }
        if (placing && e.button === 0 && !ended) { const point = toPoint(e); if (point) onFieldClick?.(point); }
      }} onContextMenu={e => { e.preventDefault(); onCancel?.(); }}>
      {controlled?.pos && <svg className="summon-guide sync-sector-guide" viewBox={`0 0 ${FIELD_WIDTH} ${FIELD_HEIGHT}`} aria-hidden="true">
        <path d={sectorPath(controlled.pos, field.aim || {x:1,y:0}, C[controlled.id].cost)}/>
      </svg>}
      {action && controlled?.pos && <svg className="summon-guide sync-effect" viewBox={`0 0 ${FIELD_WIDTH} ${FIELD_HEIGHT}`} aria-hidden="true">
        {action.kind === 'dodge'
          ? <line x1={action.from.x} y1={action.from.y} x2={controlled.pos.x} y2={controlled.pos.y} stroke="#2487aa" strokeWidth="12" strokeDasharray="12 8"/>
          : <path d={sectorPath(action.from, action.aim, action.cost)} fill="#ffe49a99" stroke="#a9670b" strokeWidth="4"/>}
      </svg>}
      {placing && <svg className="summon-guide" viewBox={`0 0 ${FIELD_WIDTH} ${FIELD_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        <circle cx={field.hero.x} cy={field.hero.y} r={SUMMON_RANGE} fill="#58cbb622" stroke="#258074" strokeWidth="3" strokeDasharray="10 8"/>
        {pointer && <circle cx={pointer.x} cy={pointer.y} r="22" fill={valid ? '#8be5af66' : '#e0776666'} stroke={valid ? '#1a805b' : '#be4329'} strokeWidth="3"/>}
      </svg>}
      <FieldActor className="hero-actor" unit={game?.hero} time={game?.time} pos={field.hero} initialFacing={field.hero.x>field.opponent.x ? 4 : 0} label={'己方'+woundLabel(game?.hero)}>{(facing,moving) => <HeroSprite facing={facing} moving={moving}/>}</FieldActor>
      {game?.duel ? <FieldActor className="hero-actor rival" unit={game.dummy} time={game.time} pos={field.opponent} initialFacing={field.hero.x>field.opponent.x ? 0 : 4} label={'对手'+woundLabel(game?.dummy)}>{(facing,moving) => <HeroSprite facing={facing} moving={moving}/>}</FieldActor>
        : <FieldActor className="dummy-actor" unit={game?.dummy} time={game?.time} pos={field.opponent} initialFacing={4} label={'木桩'+woundLabel(game?.dummy)}><DummyArt/></FieldActor>}
      {game?.enemyBoard?.map(u => <FieldActor className="dragon-actor rival" key={'enemy-'+u.uid} unit={u} time={game.time} pos={u.pos || field.opponent} label={'敌 · '+C[u.id].name + (u.barrier ? ' · 屏障' : '') + woundLabel(u)}>
        {C[u.id].faction ? <FactionArt card={C[u.id]} field/> : <DragonSprite/>}
      </FieldActor>)}
      {game?.board.map(u => <FieldActor className={`dragon-actor ${controlled?.uid === u.uid ? 'synced-actor' : ''}`} key={u.uid} unit={u} time={game.time} pos={u.pos || field.hero} label={(controlled?.uid === u.uid ? '同步 · ' : '') + C[u.id].name + (u.barrier ? ' · 屏障' : '') + woundLabel(u)}>
        {C[u.id].faction ? <FactionArt card={C[u.id]} field/> : <DragonSprite/>}
      </FieldActor>)}
      {game && <DirectionJoystick disabled={inactive || !!placing} onChange={onMove}/>}
      {lastHit && game.time-lastHit.time < 1000 && <div className="field-hit" key={lastHit.id} style={positionStyle(field.opponent)}>{lastHit.text}</div>}
    </div></div>
    <div className={game ? 'battle-dock' : undefined}>
    {children}
    <div className="battle-controls">
      {placing && <div className="placement-controls"><span className="placement-hint">点击范围内的地面召唤</span><button onClick={onCancel}><X size={15}/>取消</button></div>}
      <div className="command-buttons">
        <button className={controlled ? 'active' : ''} aria-pressed={!!controlled} disabled={inactive || !canSync} onClick={onSync}><Link2 size={16}/>{controlled ? '退出同步' : '同步'}</button>
        {controlled ? <>
          <button disabled={inactive || !!phase || !canAttack(game,controlled)} onClick={() => onSyncAction?.('attack')} title="立即攻击当前扇形范围，随后冷却 5 秒">
            <Swords size={16}/>{phase ? phase.name+' '+Math.ceil((phase.until-game.time)/1000)+'秒' : '攻击'}
          </button>
          <button disabled={inactive || !!dodgeWait} onClick={() => onSyncAction?.('dodge')}><Shield size={16}/>闪避{dodgeWait > 0 && ` ${Math.ceil(dodgeWait/1000)}秒`}</button>
        </> : <>
          <button className={field.command === 'attack' ? 'active' : ''} aria-pressed={field.command === 'attack'} disabled={inactive} onClick={() => onCommand?.('attack')}><Swords size={16}/>攻击</button>
          <button className={field.command === 'defend' ? 'active' : ''} aria-pressed={field.command === 'defend'} disabled={inactive} onClick={() => onCommand?.('defend')}><Shield size={16}/>防御</button>
        </>}
      </div>
    </div>
    </div>
  </div>;
}
export function BattlePiles({ game, onExcite }) {
  const [pile,setPile] = useState(null);
  const cards = pile === '牌库' ? game.deck : game.discard;
  const counts = {};
  cards.forEach(c => { counts[c.id] = (counts[c.id] || 0) + 1; });
  return <><div className="battle-piles">
    <button onClick={() => setPile('牌库')}><Layers3 size={16}/>牌库 <b>{game.deck.length}</b></button>
    <button onClick={() => setPile('弃牌堆')}><Archive size={16}/>弃牌堆 <b>{game.discard.length}</b></button>
    {game.orderUnlocked && <button disabled={game.status === 'ended' || game.orderUsedStage === game.stage} onClick={onExcite}><Sparkles size={15}/>激发 0</button>}
    {game.orderArmed && <span className="table-effect-note">下次刷新从牌库底抽牌</span>}
  </div>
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
  </>;
}
