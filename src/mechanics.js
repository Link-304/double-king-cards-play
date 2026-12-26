import { CARD_BY_ID as C } from './cards.js';

export const progress = g => g.progress ||= {
  dao:0, nextDao:0, master:0, departed:0, revived:0, triggers:0, crew:0,
  babies:0, snow:0,
};
export const isSite = u => C[u?.id]?.type === '阵地';
export const minion = c => C[c.id].type === '随从';
export const dream = c => minion(c) && C[c.id].tribe.includes('幻龙');
export const crew = c => minion(c) && C[c.id].tribe === '卡律布狄斯之腹';
export const cloud = c => minion(c) && C[c.id].pool === 'cloud';
export const active = (g,id) => g?.board.filter(u => u.id === id && !u.silenced) || [];
export const enemies = g => g.rival?.board ?? g.enemyBoard ?? [];
export const targets = g => [g.dummy, ...enemies(g).filter(c => C[c.id].hp != null)];
export const pick = (g,H,list) => list.length ? list[Math.floor(H.random(g)*list.length)] : null;
export const wounds = u => (u?.wounds || 0) + (u?.scar ? 1 : 0);
export const woundLabel = u => wounds(u) ? ' · 裂伤 ' + wounds(u) + (u.scar ? '⁺' : '') : '';
export const fieldUnits = g => [...targets(g),g.hero,...g.board];
export const totalWounds = list => list.reduce((n,u)=>n+wounds(u),0);
export const requiredDao = id => ({cloud74:10,cloud126:3,cloud131:5})[id] || 0;
export const activationCost = u => {
  if (u.silenced) return null;
  const base = C[u.id].activation ?? ({taboo0:1,taboo1:0,taboo11:2})[u.id];
  return base == null ? null : Math.max(0,base-(u.discount || 0));
};
export const canPayWounds = (g,c,cost) => minion(c) && cost > 0 && g.progress?.payStage === g.stage &&
  !woundsLocked(g) && fieldUnits(g).reduce((n,u)=>n+(u.wounds||0),0) >= cost;
export function woundsLocked(g) {
  return [...g.board, ...enemies(g)].some(u=>u.id==='sea92' && !u.silenced);
}
export function wound(u,n=1) {
  if (u.id==='sea113') return;
  u.wounds=(u.wounds||0)+n;
  u.wasWounded=true;
}
export function trackMotion(u,from,to,time,lock) {
  if (from.x!==to.x || from.y!==to.y) u.moving=true;
  else if (u.moving) u.moving=false;
  if (u.moving) u.stoppedAt=time;
  if (u.wounds && !lock && u.stoppedAt!=null && time-u.stoppedAt>=20000) {
    u.wounds=Math.max(0,u.wounds-5);
    delete u.stoppedAt;
  }
}
export function buff(g,u,a,h=a) {
  if (!u) return;
  const d=C[u.id];
  if (a && !isSite(u)) u.atk=Math.max(0,(u.atk??d.atk??0)+a);
  if (h) {
    u.maxHp=(u.maxHp??d.hp)+h;
    u.hp=(u.hp??d.hp)+h;
  }
  if (u.atk>0 && u.nextAttack==null && u.id!=='dream276' && minion(u)) u.nextAttack=g.time+1500;
}
export function drawMatch(g,H,test) {
  const c=g.deck.find(test);
  if (!c) return;
  g.deck.splice(g.deck.indexOf(c),1);
  g.deck.unshift(c);
  return H.draw(g);
}
export function take(g,H,c,extra={}) {
  if (!c) return;
  const zone=[g.discard,g.deck,g.hand].find(z=>z.includes(c));
  if (!zone) return;
  zone.splice(zone.indexOf(c),1);
  const source = zone===g.discard
    ? H.instance(g,c.id,{discount:c.discount,fromDiscard:true}) : c;
  H.enqueue(g,c.id,{summon:Object.assign(source,extra,{fromHand:zone===g.hand})});
  return c;
}
export function revive(g,H,test,extra) {
  return take(g,H,pick(g,H,g.discard.filter(test)),extra);
}
export function prompt(g,title,action,items,extra={}) {
  if (!items.length) return false;
  g.pending={kind:'expanded',action:'setChoice',effect:action,title,...extra,
    options:items.map(c=>Array.isArray(c) ? {value:c[0],label:c[1]} :
      {value:c.uid,label:C[c.id].name+' · '+C[c.id].cost+' 费'})};
  return true;
}
export function damage(g,H,target,n,id,attack=false) {
  if (!target || g.status!=='playing') return;
  const source=C[id].name;
  const spell=C[id].type==='法术';
  if (target===g.hero) H.heroDamage(g,n,H);
  else if (target===g.dummy) H.hit(g,n,source,{attack});
  else H.hitUnit(g,target,n,source,{attack,spell,id});
}
export function damageAll(g,H,n,id,filter=()=>true) {
  for (const target of targets(g).filter(filter)) damage(g,H,target,n,id);
}
export function damageRandom(g,H,n,id,count=1) {
  const list=targets(g).filter(t=>t.id!=='sea113' && !(C[id].type==='法术' && t.spellImmune));
  for (let i=0;i<count && list.length;i++) {
    const t=pick(g,H,list);
    list.splice(list.indexOf(t),1);
    damage(g,H,t,n,id);
  }
}
