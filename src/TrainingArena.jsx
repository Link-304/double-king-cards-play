import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChartNoAxesColumn, Check, ChevronDown, Crown, Eye, EyeOff, Flag, GalleryHorizontalEnd, Info, ListCollapse, ListTree, Pause, Play, RotateCcw, Timer, Users } from 'lucide-react';
import { CARD_BY_ID as C } from './cards.js';
import { BattleProgress } from './BattleProgress.jsx';
import { activationCost, canPayWounds, requiredDao, woundLabel } from './mechanics.js';
import { expandedCanPlay } from './expandedEngine.js';
import { CardArt } from './art.jsx';
import { Battlefield, BattlePiles } from './Battlefield.jsx';
import { DirectionJoystick } from './DirectionJoystick.jsx';
import { setFieldInput, setFieldCommand, validSummon } from './battleField.js';
import {
  createTraining, beginTraining, playTraining, advanceTraining, chooseTraining,
  cardCost, exciteOrder, simulateDeath, stopTraining, simulateEnemyAction, activateCard, toggleSync, syncAction,
} from './trainingEngine.js';

function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
const directions = { w:[0,-1], ArrowUp:[0,-1], s:[0,1], ArrowDown:[0,1], a:[-1,0], ArrowLeft:[-1,0], d:[1,0], ArrowRight:[1,0] };
function HandCard({ game, card, onPlay, onCard, selected, onSelect, mulligan = false }) {
  const def = C[card.id];
  const cost = mulligan ? def.cost : cardCost(game, card);
  const daoThreshold = requiredDao(card.id);
  const free = !mulligan && card.freeStage===game.stage && !cost;
  const blockedByDao = !mulligan && (game.progress?.dao || 0) < daoThreshold;
  const playable = game.status === 'playing' && !game.waiting && !game.pending && (cost <= game.mana || canPayWounds(game,card,cost)) &&
    (!(C[card.id].faction || game.ext) || expandedCanPlay(game,card)) &&
    (card.id !== 'vault' || game.hand.some(c => C[c.id].type === '随从'));
  return <div className={`hand-card ${selected ? 'marked' : ''} ${!mulligan && !playable ? 'unavailable' : ''}`}>
    <button className="hand-main" title={def.name + ' · ' + cost + ' 费' + (blockedByDao ? ' · 需要 '+daoThreshold+' 层道' : '')} disabled={!mulligan && !playable} onClick={() => mulligan ? onSelect(card.uid) : onPlay(card.uid)}>
      <div className="hand-image">
        <CardArt card={def}/><span className="cost">{cost}</span>
        {def.ace && <span className="ace-tag"><Crown size={11}/>王牌</span>}
        {blockedByDao && <span className="playable-tag">需 {daoThreshold} 道</span>}
        {!mulligan && playable && <span className="playable-tag">{selected ? <Check size={11}/> : free ? '本阶段免费' : '可用'}</span>}
      </div>
      <div className="hand-copy"><strong>{def.name}</strong><span>{def.type}{free ? ' · 本阶段免费' : ''}{card.bonus ? ' · 伤害 +' + card.bonus : ''}{card.delta ? ' · 费用 ' + card.delta : ''}</span><p>{def.text}</p>
        {(card.onEnter || card.onUse) && <small>附加 {card.onEnter ? '入场复制' : ''} {card.onUse ? '使用复制' : ''}</small>}
        {mulligan && selected && <small>将替换</small>}
      </div>
    </button>
    <button className="hand-detail" onClick={() => onCard(def)}><Info size={12}/>查看详情</button>
  </div>;
}
function Choice({ pending, choose, seconds }) {
  const titles = {
    vaultDragon: '选择获得入场复制效果的龙随从',
    vaultSpell: '选择获得使用复制效果的龙语魔法',
    copyDragon: '选择要获得原始复制的龙随从',
    cloud: '选择要复制的龙随从',
    hatchling: '选择龙随从及放置位置',
  };
  return <div className="modal-backdrop">
    <div className="modal choice-modal" role="dialog" aria-modal="true" aria-label="效果选择">
      <div className="panel-body"><div className="eyebrow">EFFECT CHOICE</div><h2>效果选择</h2><p className="muted">{pending.title || titles[pending.kind] || '请选择效果或目标'}</p>
        <div className="choice-list">{pending.options.map(o => <button className="deck-line" key={o.value} onClick={() => choose(o.value)}>{o.label}<ArrowRight size={15}/></button>)}</div>
        <p className="muted">{seconds ? '双方暂停，'+seconds+' 秒后自动选择第一项。' : '选择期间训练时钟暂停。'}</p>
      </div>
    </div>
  </div>;
}
export function TrainingArena({ store, onCard, room, send, leave }) {
  const [localGame, setGame] = useState(null);
  const game = room?.game ?? localGame;
  const [selected, setSelected] = useState([]);
  const [localPause, setPaused] = useState(false);
  const paused = room ? game.waiting : localPause;
  const [speed, setSpeed] = useState(1);
  const [placing, setPlacing] = useState(null);
  const [handMode, setHandMode] = useState('compact');
  const keys = useRef(new Set());
  const stick = useRef({ x: 0, y: 0 });
  const dispatch = useCallback((action) => {
    if (send) return send(action);
    setGame(g => {
      switch (action.type) {
        case 'move': return g && (g.field.input.x !== action.x || g.field.input.y !== action.y) ? setFieldInput(g,action.x,action.y) : g;
        case 'ready': return beginTraining(g,action.replace);
        case 'play': return playTraining(g,action.uid,action.point);
        case 'choose': return chooseTraining(g,action.value);
        case 'command': return setFieldCommand(g,action.command);
        case 'sync': return toggleSync(g);
        case 'action': return syncAction(g,action.action);
        case 'excite': return exciteOrder(g);
        case 'activate': return activateCard(g,action.uid);
        default: return g;
      }
    });
  }, [send]);
  const updateMovement = useCallback(() => {
    let { x, y } = stick.current;
    keys.current.forEach(k => { const d = directions[k]; if (d) { x += d[0]; y += d[1]; } });
    dispatch({type:'move',x,y});
  }, [dispatch]);
  const moveStick = useCallback((x,y) => {
    stick.current = { x, y };
    updateMovement();
  }, [updateMovement]);
  useEffect(() => {
    if (send || paused || game?.status !== 'playing' || game.pending) return;
    const timer = window.setInterval(() => setGame(g => advanceTraining(g, 100 * speed)), 100);
    return () => window.clearInterval(timer);
  }, [send, paused, speed, game?.status, !!game?.pending]);
  useEffect(() => {
    if (send) return;
    const hide = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [send]);
  useEffect(() => {
    if (game?.status !== 'playing' || game.pending || paused) {
      keys.current.clear();
      stick.current = { x: 0, y: 0 };
      if (game?.field?.input.x || game?.field?.input.y) updateMovement();
      return;
    }
    function down(e) {
      if (['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)) return;
      if (e.key === 'Escape') { setPlacing(null); return; }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!directions[key]) return;
      e.preventDefault();
      if (!keys.current.has(key)) { keys.current.add(key); updateMovement(); }
    }
    function up(e) {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (keys.current.delete(key)) updateMovement();
    }
    function blur() { keys.current.clear(); stick.current = { x: 0, y: 0 }; updateMovement(); }
    window.addEventListener('keydown',down); window.addEventListener('keyup',up); window.addEventListener('blur',blur);
    return () => { window.removeEventListener('keydown',down); window.removeEventListener('keyup',up); window.removeEventListener('blur',blur); };
  }, [game?.status, !!game?.pending, paused, updateMovement]);
  function start() {
    if (!store.active) return;
    setGame(createTraining(store.active.ids,undefined,{sandbox:!!store.active.sandbox})); setSelected([]); setPaused(false); setPlacing(null);
  }
  function select(uid) { if (!game.ready) setSelected(s => s.includes(uid) ? s.filter(x => x !== uid) : [...s, uid]); }
  if (!game) return <div className="training-layout">
    <Battlefield/>
    <div className="panel panel-body">
      <div className="eyebrow">TARGET PROFILE</div><h2>训练准备</h2>
      <label className="field">选择编队<select value={store.activeId ?? ''} disabled={!store.decks.length} onChange={e => store.activate(e.target.value)}>
        {!store.decks.length && <option value="">暂无编队</option>}
        {store.decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select></label>
      <div className="stat-row"><span>木桩生命</span><strong>6,000</strong></div>
      <div className="stat-row"><span>初始护盾</span><strong>2,000</strong></div>
      <div className="stat-row"><span>每阶段护盾</span><strong>+500</strong></div>
      <button className="primary-action enabled" disabled={!store.active} onClick={start}><Play size={17}/>开始训练</button>
      {!store.active && <p className="muted"><a className="text-link" href="#/build">前往构筑创建编队</a></p>}
      <div className="notice">木桩会在全场随机移动。随从接近目标后自动攻击。</div>
    </div>
  </div>;
  if (game.status === 'mulligan') return <div className="panel panel-body opening-hand">
    <div className="eyebrow">OPENING HAND</div><h2>起手调度</h2>
    {room && <p className="stat-row">房间 {room.code} · 对手 {room.opponent} {game.opponentReady ? '已确认' : '正在调度'}</p>}
    <p className="muted">{game.ready ? '已确认调度，等待对手。' : '选择要替换的卡牌，确认后抽取等量新牌。'}</p>
    <div className="hand-row">{game.hand.map(c => <HandCard key={c.uid} game={game} card={c} onCard={onCard} mulligan selected={selected.includes(c.uid)} onSelect={select}/>)}</div>
    <button className="primary-action enabled" disabled={game.ready} onClick={() => dispatch({type:'ready',replace:selected})}>{game.ready ? '等待对手' : room ? '确认调度，准备对战' : '确认调度，进入训练'} <ArrowRight size={17}/></button>
    <button className="secondary-action wide" onClick={room ? leave : () => setGame(null)}>{room ? '离开房间' : '返回训练准备'}</button>
  </div>;
  const ended = game.status === 'ended';
  const ranking = Object.entries(game.damage).sort((a,b) => b[1]-a[1]);
  return <div className="training-game immersive-game">
    {ended && <div className="result-banner"><Crown size={23}/><strong>{room
      ? ({win:'胜利',loss:'败北',draw:'平局'}[game.result]+' · '+game.reason)
      : game.result === 'win' ? '训练完成 · 木桩击败' : game.result === 'loss' ? '训练结束 · 疲劳或无牌可抽' : '训练已结束'}</strong><span>用时 {clock(game.time)} · 总伤害 {game.total.toLocaleString()}</span>
      {room && <button className="small-button" onClick={leave}>返回房间菜单</button>}</div>}
    {game.waiting && <div className="result-banner" role="status">等待对手选择 · {game.choiceSeconds} 秒</div>}
    <div className="game-layout">
      <div className="battle-main">
        <Battlefield game={game} opponent={room?.opponent} timeLabel={clock(game.nextStage-game.time)} placing={placing} paused={paused}
          onSync={() => {
            keys.current.clear(); stick.current = { x: 0, y: 0 }; setPlacing(null);
            dispatch({type:'sync'});
          }}
          onSyncAction={action => dispatch({type:'action',action})}
          onCancel={() => setPlacing(null)} onCommand={command => dispatch({type:'command',command})}
          onFieldClick={point => {
            if (placing && validSummon(game.field,point)) {
              dispatch({type:'play',uid:placing,point}); setPlacing(null);
            }
          }}>
        <BattlePiles game={game} onExcite={() => dispatch({type:'excite'})}/>
        <div className="battle-side-tools">
    <details name="battle-tools" className="panel battle-summary">
      <summary><ChartNoAxesColumn size={16}/>日志<ChevronDown size={15}/></summary>
      <div className="panel-body battle-side">
        <div className="eyebrow">DAMAGE METER</div><h2>伤害排行</h2>
        <div className="stat-row"><span>总伤害</span><strong>{game.total.toLocaleString()}</strong></div>
        <div className="stat-row"><span>每秒伤害</span><strong>{game.time ? (game.total/(game.time/1000)).toFixed(1) : '0'}</strong></div>
        <div className="damage-list">{ranking.length ? ranking.map(([name,n],i) => <div key={name}><div><span>{i+1}. {name}</span><strong>{n.toLocaleString()}</strong></div><i style={{width: (n / ranking[0][1] * 100) + '%'}}/></div>) : <p className="muted">暂无伤害记录</p>}</div>
        <h2 className="log-title">战斗日志</h2>
        <div className="battle-log">{game.logs.map(l => <p className={l.kind} key={l.id}><time>{clock(l.time)}</time> {l.text}</p>)}</div>
      </div>
    </details>
        <details name="battle-tools" className="panel battle-tools">
          <summary><Users size={16}/>随从 <b>{game.board.length}</b><ChevronDown size={15}/></summary>
          <div className="tool-popover">
          <div className="expanded-tools">
            {!game.board.length && <p className="muted">暂无场上单位</p>}
            {game.ext?.delayed.map(p => <p className="muted" key={p.card.uid}>{C[p.card.id].name} · 祷告 {p.x} · 剩余 {Math.max(0,Math.ceil((p.due-game.time)/1000))} 秒</p>)}
            {!room && game.ext && <div className="command-buttons">
              {[['法术',false],['随从',true],['法术',true]].map(([type,witness],i) => <button className="small-button" key={i} onClick={() => setGame(g => simulateEnemyAction(g,{type,witness}))}>模拟敌方{witness?'证影':''}{type}</button>)}
            </div>}
          </div>
          <div className="board-list">{game.board.map(u => <div className="board-unit" key={u.uid}>
            <strong>{C[u.id].name}{woundLabel(u)}{u.spellImmune ? ' · 法术无效' : u.spellUntargetable ? ' · 法术失协' : ''}</strong><span>{C[u.id].type==='阵地' ? '固定阵地 · ' : (u.atk ?? C[u.id].atk ?? 0)+' 攻 / '}{u.hp ?? C[u.id].hp ?? u.durability ?? (C[u.id].infinite ? '∞' : '—')} {C[u.id].type==='武器'?'耐久':'血'}{u.barrier && ' · 屏障'}{u.speedBonus>0 && ' · 移速 +'+u.speedBonus+'%'}</span>
            <div><button className="small-button" onClick={() => onCard(C[u.id])}>详情</button>
              {activationCost(u) != null && <button className="small-button" disabled={ended || u.activatedAt===game.stage || game.mana < activationCost(u)} onClick={() => dispatch({type:'activate',uid:u.uid})}>{u.activatedAt===game.stage ? '已激发' : '激发 '+activationCost(u)}</button>}
              {!room && <button className="small-button" disabled={ended} onClick={() => setGame(g => simulateDeath(g,u.uid))}>模拟死亡</button>}</div>
          </div>)}</div>
          </div>
        </details>
          {room ? <div className="training-toolbar panel" role="group" aria-label="对战控制">
            <div><span className="eyebrow">房间 {room.code}</span><strong><Timer size={14}/>{clock(game.time)}</strong></div>
            {!ended && <button className="small-button" onClick={() => { if (window.confirm('确定投降并结束这场对战？')) dispatch({type:'surrender'}); }}><Flag size={14}/>投降</button>}
          </div> : <div className="training-toolbar panel" role="group" aria-label="训练控制">
            <div><span className="eyebrow">训练控制</span><strong><Timer size={14}/>{clock(game.time)}</strong></div>
            {!ended && <select value={speed} aria-label="训练速度" onChange={e => setSpeed(Number(e.target.value))}>
              <option value={1}>1×</option><option value={5}>5×</option><option value={10}>10×</option>
            </select>}
            <div className="toolbar-actions">
              {!ended && <button className="small-button" onClick={() => setPaused(p => !p)}>{paused ? <Play size={16}/> : <Pause size={16}/>} {paused ? '继续' : '暂停'}</button>}
              <button className="small-button" onClick={() => setGame(null)}><RotateCcw size={16}/>重开</button>
              {!ended && <button className="small-button" onClick={() => setGame(stopTraining)}><Flag size={16}/>结束</button>}
              <a className="small-button" href="#/home">大厅</a>
            </div>
          </div>}
        </div>
        </Battlefield>
        <BattleProgress game={game}/>
        <DirectionJoystick disabled={paused || ended || !!game.pending} onChange={moveStick}/>
      </div>
      <aside className={`panel battle-hand-panel hand-${handMode}`}>
          <div className="hand-heading"><strong><GalleryHorizontalEnd size={15}/>手牌 <b>{game.hand.length}</b></strong>
            <button onClick={() => setHandMode(m => m === 'expanded' ? 'compact' : 'expanded')} aria-expanded={handMode === 'expanded'} title={handMode === 'expanded' ? '收起详情' : '展开详情'}>
              {handMode === 'expanded' ? <ListCollapse size={15}/> : <ListTree size={15}/>}<span>{handMode === 'expanded' ? '收起详情' : '展开详情'}</span>
            </button>
            <button onClick={() => setHandMode(m => m === 'hidden' ? 'compact' : 'hidden')} title={handMode === 'hidden' ? '显示手牌' : '隐藏手牌'}>
              {handMode === 'hidden' ? <Eye size={15}/> : <EyeOff size={15}/>}<span>{handMode === 'hidden' ? '显示手牌' : '隐藏'}</span>
            </button>
          </div>
          <p className="hand-instruction">{placing ? '在战场范围内点击部署' : '点击卡牌使用'}</p>
          <div className="hand-row">{game.hand.map(c => <HandCard key={c.uid} game={game} card={c} onCard={onCard} selected={placing === c.uid} onPlay={uid => {
            if (['随从','阵地'].includes(C[c.id].type)) setPlacing(p => p === uid ? null : uid);
            else { setPlacing(null); dispatch({type:'play',uid}); }
          }}/>)}</div>
          {!game.hand.length && <p className="muted">手牌为空，等待费用刷新抽牌。</p>}
      </aside>
    </div>
    {game.pending && <Choice pending={game.pending} seconds={game.choiceSeconds} choose={value => dispatch({type:'choose',value})}/>}
  </div>;
}
