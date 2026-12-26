import React, { useEffect, useState } from 'react';
import { Activity, ChevronDown } from 'lucide-react';
import { CARD_BY_ID as C } from './cards.js';
import { orderLabels } from './mouseEffects.js';
import { wounds } from './mechanics.js';

const compactScreen = '(max-height: 590px), (max-width: 810px)';

export function BattleProgress({game}) {
  const [open, setOpen] = useState(() => !window.matchMedia(compactScreen).matches);
  useEffect(() => {
    const media = window.matchMedia(compactScreen);
    const collapse = () => { if (media.matches) setOpen(false); };
    media.addEventListener('change', collapse);
    return () => media.removeEventListener('change', collapse);
  }, []);
  const p = game.progress || {}, ext = game.ext;
  const cards = [...game.hand, ...game.deck, ...game.discard, ...game.board];
  const pools = new Set(cards.map(c => C[c.id].pool));
  const entries = [];
  const row = (...args) => entries.push(args);
  if (p.scene) row(p.scene === 'mountain' ? '梦中的青冈山' : '呼啸汪洋', '场地');
  if (pools.has('cloud') || p.dao || p.quest != null) {
    row('道', p.dao || 0);
    if (p.nextDao) row('下次刷新', '+' + p.nextDao);
    if (p.quest != null) row('探索藏经阁', p.quest, 10);
    if (p.thunder != null) {
      row('心法 · 护甲', p.thunder % 5, 5);
      row('心法 · 召唤', p.thunder % 20, 20);
      if (p.thunder >= 20) row('召唤加成', '+' + Math.floor(p.thunder/20)*100);
    }
    if (p.master) row('道法加成', '+' + p.master);
  }
  if (pools.has('dream') || p.departed || p.revived) {
    row('幻龙离场', p.departed || 0, p.departed >= 5 ? 10 : 5);
    row('弃牌堆入场', p.revived || 0, 10);
    if (p.echo) row('复生伤害', 200);
    if (p.babies) row('每阶段幼龙', p.babies);
    if (p.snow) row('每阶段雪人', p.snow);
  }
  if (pools.has('mouse') || p.mouse) {
    const m=p.mouse;
    row('鼠骑入场',m?.entered || 0);
    row('传令已触发',m?.triggered || 0);
    if (m?.charge) row('刺刀冲锋','生效中');
    for (const u of game.board.filter(c=>c.id==='mouseCaptain' && !c.silenced)) {
      row('风信子响应',u.recruits,3);
    }
    row('待触发传令',m?.queue.length || 0);
    m?.queue.forEach((key,i)=>row('第 '+(i+1)+' 条',orderLabels[key]));
  }
  const enemy = [game.dummy, ...(game.enemyBoard || [])].reduce((n,u)=>n+wounds(u),0);
  const own = [game.hero, ...game.board].reduce((n,u)=>n+wounds(u),0);
  if (p.ahab!=null) row('亚哈 · 召鲸',p.ahab,5);
  if (pools.has('sea') || enemy || own || p.crew) {
    row('敌方裂伤', enemy);
    if (own) row('己方裂伤', own);
    row('裂伤触发', p.triggers || 0);
    if (p.coat != null) row('被撕裂的创痕', p.coat, 4);
    if (p.whale != null) row('海族 · 召鲸', p.whale, 5);
    if (p.payStage === game.stage) row('裂伤代费', '可用');
  }
  if (ext?.quest) row('证影 · 阶段 ' + ext.quest, ext.questProgress, ext.quest === 3 ? 5 : 4);
  if (ext?.taboo || cards.some(c=>c.id.startsWith('taboo'))) row('禁忌值', ext?.taboo || 0, 16);
  if (ext?.delayed?.length) row('祷告中',ext.delayed.length);
  if (!entries.length) return null;
  return <aside className="battle-progress">
    <button aria-expanded={open} onClick={()=>setOpen(v=>!v)}><Activity size={15}/>状态与任务<ChevronDown size={14}/></button>
    {open && <section>{entries.map(([label,value,max],i)=><p key={label+i}>
      <span>{label}<b>{value}{max ? ' / '+max : ''}</b></span>
      {max && <progress aria-label={label} max={max} value={value}/>}
    </p>)}</section>}
  </aside>;
}
