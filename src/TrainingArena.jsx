import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Crown, Flag, Pause, Play, RotateCcw, Sparkles, Target, Timer, Zap } from './pixelIcons.jsx';
import { CARD_BY_ID as C } from './cards.js';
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
  const playable = game.status === 'playing' && cost <= game.mana &&
    (!(C[card.id].faction || game.ext) || expandedCanPlay(game,card)) &&
    (card.id !== 'vault' || game.hand.some(c => C[c.id].type === '随从'));
  return <div className={`hand-card ${selected ? 'marked' : ''} ${!mulligan && !playable ? 'unavailable' : ''}`}>
    <button className="hand-main" title={def.name + ' · ' + cost + ' 费'} disabled={!mulligan && !playable} onClick={() => mulligan ? onSelect(card.uid) : onPlay(card.uid)}>
      <div className="hand-image"><CardArt card={def}/><span className="cost">{cost}</span>{def.ace && <span className="ace-tag"><Crown size={11}/>王牌</span>}</div>
      <div className="hand-copy"><strong>{def.name}</strong><span>{def.type}{card.bonus ? ' · 伤害 +' + card.bonus : ''}{card.delta ? ' · 费用 ' + card.delta : ''}</span><p>{def.text}</p>
        {(card.onEnter || card.onUse) && <small>附加 {card.onEnter ? '入场复制' : ''} {card.onUse ? '使用复制' : ''}</small>}
        {mulligan && selected && <small>将替换</small>}
      </div>
    </button>
    <button className="hand-detail" onClick={() => onCard(def)}>查看详情</button>
  </div>;
}
function Choice({ pending, choose }) {
  const titles = {
    vaultDragon: '选择获得入场复制效果的龙随从',
    vaultSpell: '选择获得使用复制效果的龙语魔法',
    copyDragon: '选择要获得原始复制的龙随从',
    cloud: '选择要复制的龙随从',
    hatchling: '选择龙随从及放置位置',
  };
  return <div className="modal-backdrop">
    <div className="modal choice-modal" role="dialog" aria-modal="true" aria-label="效果选择">
      <div className="panel-body"><div className="eyebrow">EFFECT CHOICE</div><h2>效果选择</h2><p className="muted">{titles[pending.kind] || '请选择效果或目标'}</p>
        <div className="choice-list">{pending.options.map(o => <button className="deck-line" key={o.value} onClick={() => choose(o.value)}>{o.label}<ArrowRight size={15}/></button>)}</div>
        <p className="muted">选择期间训练时钟暂停。</p>
      </div>
    </div>
  </div>;
}
export function TrainingArena({ store, onCard }) {
  const [game, setGame] = useState(null);
  const [selected, setSelected] = useState([]);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [placing, setPlacing] = useState(null);
  const [handMode, setHandMode] = useState('compact');
  const keys = useRef(new Set());
  const stick = useRef({ x: 0, y: 0 });
  const updateMovement = useCallback(() => {
    let { x, y } = stick.current;
    keys.current.forEach(k => { const d = directions[k]; if (d) { x += d[0]; y += d[1]; } });
    setGame(g => g && (g.field.input.x !== x || g.field.input.y !== y) ? setFieldInput(g,x,y) : g);
  }, []);
  const moveStick = useCallback((x,y) => {
    stick.current = { x, y };
    updateMovement();
  }, [updateMovement]);
  useEffect(() => {
    if (paused || game?.status !== 'playing' || game.pending) return;
    const timer = window.setInterval(() => setGame(g => advanceTraining(g, 100 * speed)), 100);
    return () => window.clearInterval(timer);
  }, [paused, speed, game?.status, !!game?.pending]);
  useEffect(() => {
    const hide = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  useEffect(() => {
    if (game?.status !== 'playing' || game.pending || paused) {
      keys.current.clear();
      stick.current = { x: 0, y: 0 };
      if (game?.field?.input.x || game?.field?.input.y) setGame(g => setFieldInput(g,0,0));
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
  function select(uid) { setSelected(s => s.includes(uid) ? s.filter(x => x !== uid) : [...s, uid]); }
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
  if (game.status === 'mulligan') return <div className="panel panel-body">
    <div className="eyebrow">OPENING HAND</div><h2>起手调度</h2>
    <p className="muted">选择要替换的卡牌，确认后抽取等量新牌。</p>
    <div className="hand-row">{game.hand.map(c => <HandCard key={c.uid} game={game} card={c} onCard={onCard} mulligan selected={selected.includes(c.uid)} onSelect={select}/>)}</div>
    <button className="primary-action enabled" onClick={() => setGame(g => beginTraining(g, selected))}>确认调度，进入训练 <ArrowRight size={17}/></button>
    <button className="secondary-action wide" onClick={() => setGame(null)}>返回训练准备</button>
  </div>;
  const ended = game.status === 'ended';
  const ranking = Object.entries(game.damage).sort((a,b) => b[1]-a[1]);
  return <div className="training-game immersive-game">
    {ended && <div className="result-banner"><Crown size={23}/><strong>{game.result === 'win' ? '训练完成 · 木桩击败' : game.result === 'loss' ? '训练结束 · 疲劳或无牌可抽' : '训练已结束'}</strong><span>用时 {clock(game.time)} · 总伤害 {game.total.toLocaleString()}</span></div>}
    <div className="game-layout">
      <div className="battle-main">
        <Battlefield game={game} timeLabel={clock(game.nextStage-game.time)} placing={placing} paused={paused}
          onSync={() => {
            keys.current.clear(); stick.current = { x: 0, y: 0 }; setPlacing(null);
            setGame(toggleSync);
          }}
          onSyncAction={action => setGame(g => syncAction(g,action))}
          onCancel={() => setPlacing(null)} onCommand={command => setGame(g => setFieldCommand(g,command))}
          onFieldClick={point => {
            if (placing && validSummon(game.field,point)) {
              setGame(g => playTraining(g,placing,point)); setPlacing(null);
            }
          }}/>
        <DirectionJoystick disabled={paused || ended || !!game.pending} onChange={moveStick}/>
        <BattlePiles game={game} onExcite={() => setGame(exciteOrder)}/>
        <div className="battle-side-tools">
    <details className="panel battle-summary">
      <summary>伤害统计与战斗日志</summary>
      <div className="panel-body battle-side">
        <div className="eyebrow">DAMAGE METER</div><h2>伤害排行</h2>
        <div className="stat-row"><span>总伤害</span><strong>{game.total.toLocaleString()}</strong></div>
        <div className="stat-row"><span>每秒伤害</span><strong>{game.time ? (game.total/(game.time/1000)).toFixed(1) : '0'}</strong></div>
        <div className="damage-list">{ranking.length ? ranking.map(([name,n],i) => <div key={name}><div><span>{i+1}. {name}</span><strong>{n.toLocaleString()}</strong></div><i style={{width: (n / ranking[0][1] * 100) + '%'}}/></div>) : <p className="muted">暂无伤害记录</p>}</div>
        <h2 className="log-title">战斗日志</h2>
        <div className="battle-log">{game.logs.map(l => <p className={l.kind} key={l.id}><time>{clock(l.time)}</time> {l.text}</p>)}</div>
      </div>
    </details>
        <details className="panel battle-tools">
          <summary>训练工具 · 场上随从 {game.board.length}</summary>
          <div className="expanded-tools">
            {game.ext && <p className="muted">禁忌值 {game.ext.taboo} · 祷告中 {game.ext.delayed.length} 张</p>}
            {game.ext?.delayed.map(p => <p className="muted" key={p.card.uid}>{C[p.card.id].name} · 祷告 {p.x} · 剩余 {Math.max(0,Math.ceil((p.due-game.time)/1000))} 秒</p>)}
            {game.ext && <div className="command-buttons">
              {[['法术',false],['随从',true],['法术',true]].map(([type,witness],i) => <button className="small-button" key={i} onClick={() => setGame(g => simulateEnemyAction(g,{type,witness}))}>模拟敌方{witness?'证影':''}{type}</button>)}
            </div>}
          </div>
          <div className="board-list">{game.board.map(u => <div className="board-unit" key={u.uid}>
            <strong>{C[u.id].name}</strong><span>{u.atk ?? C[u.id].atk ?? 0} 攻 / {u.hp ?? C[u.id].hp ?? u.durability ?? '—'} {C[u.id].type==='武器'?'耐久':'血'}</span>
            <div><button className="small-button" onClick={() => onCard(C[u.id])}>详情</button>
              {['taboo0','taboo1','taboo11'].includes(u.id) && <button className="small-button" disabled={ended} onClick={() => setGame(g => activateCard(g,u.uid))}>激发</button>}
              <button className="small-button" disabled={ended} onClick={() => setGame(g => simulateDeath(g,u.uid))}>模拟死亡</button></div>
          </div>)}</div>
        </details>
          <div className="training-toolbar panel">
            <div><span className="eyebrow">训练控制 · 阶段 {game.stage}</span><strong><Timer size={16}/>已用时 {clock(game.time)}</strong></div>
            <div className="toolbar-actions">
              {!ended && <><select value={speed} aria-label="训练速度" onChange={e => setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={5}>5×</option><option value={10}>10×</option></select>
                <button className="small-button" onClick={() => setPaused(p => !p)}>{paused ? <Play size={16}/> : <Pause size={16}/>} {paused ? '继续' : '暂停'}</button></>}
              <button className="small-button" onClick={() => setGame(null)}><RotateCcw size={16}/>重开</button>
              {!ended && <button className="small-button" onClick={() => setGame(stopTraining)}><Flag size={16}/>结束</button>}
              <a className="small-button" href="#/home">大厅</a>
            </div>
          </div>
        </div>
      </div>
      <aside className={`panel battle-hand-panel hand-${handMode}`}>
          <div className="hand-heading"><strong>手牌 · {game.hand.length}</strong>
            <button onClick={() => setHandMode(m => m === 'expanded' ? 'compact' : 'expanded')} aria-expanded={handMode === 'expanded'}>{handMode === 'expanded' ? '收起详情' : '展开详情'}</button>
            <button onClick={() => setHandMode(m => m === 'hidden' ? 'compact' : 'hidden')}>{handMode === 'hidden' ? '显示手牌' : '隐藏'}</button>
          </div>
          <p className="hand-instruction">{placing ? '在战场范围内点击部署' : '点击卡牌使用'}</p>
          <div className="hand-row">{game.hand.map(c => <HandCard key={c.uid} game={game} card={c} onCard={onCard} selected={placing === c.uid} onPlay={uid => {
            if (['随从','阵地'].includes(C[c.id].type)) setPlacing(p => p === uid ? null : uid);
            else { setPlacing(null); setGame(g => playTraining(g,uid)); }
          }}/>)}</div>
          {!game.hand.length && <p className="muted">手牌为空，等待费用刷新抽牌。</p>}
      </aside>
    </div>
    {game.pending && <Choice pending={game.pending} choose={value => setGame(g => chooseTraining(g,value))}/>}
  </div>;
}
