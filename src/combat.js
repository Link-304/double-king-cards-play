import { CARD_BY_ID as C } from './cards.js';
import { ATTACK_RANGE, FIELD_HEIGHT, FIELD_WIDTH, aimedAt, attackTarget, distance } from './battleField.js';
import { enemies, isSite, minion } from './mechanics.js';

export const WINDUP_MS = 5000;
export const COOLDOWN_MS = 5000;
export const WEAPON_INTERVAL = 1500;

export function attackPhase(unit,time) {
  if (unit?.windup?.until>time) return {name:'蓄力',until:unit.windup.until,duration:WINDUP_MS};
  if (unit?.cooldownUntil>time) return {name:'冷却',until:unit.cooldownUntil,duration:COOLDOWN_MS};
  return null;
}

export function canAttack(g,u) {
  return minion(u) && (u.atk??C[u.id].atk)>0 && u.id!=='dream276' &&
    !C[u.id].tribe?.includes('司辰') && (u.id!=='dream206' ||
      g.board.some(v=>v!==u && C[v.id].tribe?.includes('崇岩')));
}

function available(g,u) {
  return !!u.pos && g.board.includes(u) && canAttack(g,u) && !u.windup && !(u.cooldownUntil>g.time);
}

// Synchronized followers resolve immediately. Only a button press uses the
// aim sector. A card-driven attack still has to reach its specified target.
export function syncStrike(g,u,target,mode,strike) {
  if (g.field.syncUid!==u.uid || !available(g,u)) return false;
  resolveAttack(g,u,target,mode,strike);
  return true;
}

// Keep only the seat and id, never an object reference to a rival's state.
// Both seats generate their own unit ids, so the id alone is insufficient.
export function startAttack(g,u,target,mode='forced') {
  if (g.field.syncUid===u.uid || !available(g,u)) return false;
  u.windup={
    mode, until:g.time+WINDUP_MS,
    own:target===g.hero || g.board.includes(target),
    uid:target.uid ?? null,
  };
  return true;
}
export function finishAttack(g,u,strike) {
  const attack=u.windup;
  if (!attack || attack.until>g.time) return;
  delete u.windup;
  const target=attack.uid==null ? (attack.own?g.hero:g.dummy) :
    (attack.own?g.board:enemies(g)).find(c=>c.uid===attack.uid);
  resolveAttack(g,u,target,attack.mode,strike);
}
function resolveAttack(g,u,target,mode,strike) {
  u.cooldownUntil=g.time+COOLDOWN_MS;
  if (!target || !canAttack(g,u)) return;
  const pos=position(g,target);
  if (!pos) return;
  const manual=mode==='manual';
  if (manual) {
    g.field.action={kind:'attack',uid:u.uid,from:{...u.pos},aim:{...g.field.aim},cost:C[u.id].cost,until:g.time+300};
  }
  const reaches=manual ? aimedAt(u.pos,g.field.aim,pos,C[u.id].cost) : distance(u.pos,pos)<=ATTACK_RANGE;
  if (!reaches) return;
  if (target===g.dummy && !C[u.id].neutral &&
      enemies(g).some(c=>!c.silenced && C[c.id].text.includes('主战者守护'))) return;
  if (target.uid && !g.board.includes(target) && mode!=='forced') {
    const defender=attackTarget(g,u);
    if (defender && defender!==target && !defender.silenced && C[defender.id].text.includes('随从守护')) return;
  }
  strike(g,u,target);
}

function position(g,target) {
  return target===g.hero ? g.field.hero : target===g.dummy ? g.field.opponent : target.pos;
}
export function knockbackDistance(atk) {
  return Math.min(144,24+Math.max(0,atk||0)*0.12);
}
export function knockback(g,u,target) {
  if (isSite(target) || target.unstoppable || target.immune || target.hp===0) return;
  const pos=position(g,target);
  if (!pos || !u.pos) return;
  const d=distance(u.pos,pos);
  const dx=d ? (pos.x-u.pos.x)/d : (g.field.hero.x>g.field.opponent.x?-1:1);
  const dy=d ? (pos.y-u.pos.y)/d : 0;
  const owner=target===g.hero ? g : target===g.dummy ? g.rival : null;
  const weapon=owner?.board.find(c=>C[c.id].type==='武器');
  const atk=target.atk ?? C[target.id]?.atk ?? weapon?.atk ?? 0;
  // Stop at the first wall on the ray, without sliding along the edge.
  const edge=(p,v,size)=>v>0 ? (size-25-p)/v : v<0 ? (25-p)/v : Infinity;
  const step=Math.min(knockbackDistance(atk),edge(pos.x,dx,FIELD_WIDTH),edge(pos.y,dy,FIELD_HEIGHT));
  if (step<=0) return;
  pos.x+=dx*step;
  pos.y+=dy*step;
  if (target===g.dummy && g.rival) Object.assign(g.rival.field.hero,{x:pos.x,y:pos.y});
  if (target===g.hero && g.rival) Object.assign(g.rival.field.opponent,{x:pos.x,y:pos.y});
  target.moving=true;
  target.stoppedAt=g.time;
  target.knockedUntil=g.time+240;
}
