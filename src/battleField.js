import { CARD_BY_ID as C } from './cards.js';
import { active, enemies, isSite, trackMotion, wounds, woundsLocked } from './mechanics.js';

export const FIELD_WIDTH = 1120;
export const FIELD_HEIGHT = 600;
export const SUMMON_RANGE = 120;
export const ATTACK_RANGE = 72;
export const DUMMY_SPEED = 120;
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const bounded = p => ({ x: clamp(p.x,25,FIELD_WIDTH-25), y: clamp(p.y,25,FIELD_HEIGHT-25) });
export function createBattleField() {
  return {
    hero: { x: 145, y: 300 }, opponent: { x: FIELD_WIDTH-145, y: 300, stationary: false }, opponentDestination: null,
    input: { x: 0, y: 0 }, destination: null, command: 'attack',
    syncUid: null, aim: { x: 1, y: 0 }, manualAttackAt: 0, dodgeAt: 0,
  };
}
export function strongestMinion(g) {
  return g.board.filter(u => C[u.id]?.type === '随从' && !C[u.id].neutral).reduce((best, u) => {
    if (!best) return u;
    const a = C[u.id], b = C[best.id];
    const power = (u.atk ?? a.atk ?? 0) + (u.hp ?? a.hp ?? 0);
    const bestPower = (best.atk ?? b.atk ?? 0) + (best.hp ?? b.hp ?? 0);
    if (a.cost !== b.cost) return a.cost > b.cost ? u : best;
    if (!!a.ace !== !!b.ace) return a.ace ? u : best;
    return power > bestPower ? u : best;
  }, null);
}
export function controlledMinion(g) {
  return g.field.syncUid ? g.board.find(u => u.uid === g.field.syncUid && C[u.id]?.type === '随从' && !C[u.id].neutral) : null;
}
export function dodgePosition(pos, aim, opponent) {
  const n = Math.hypot(aim.x, aim.y);
  if (!n) return pos;
  let p = { ...pos };
  for (let i=0; i<9; i++) {
    const next = bounded({ x: p.x + aim.x/n*10, y: p.y + aim.y/n*10 });
    if (distance(next,opponent) < 43) break;
    p = next;
  }
  return p;
}
// Printed cost scales the sync sector from 0 to 10.
export function attackSector(cost = 0) {
  const level = clamp(Number.isFinite(cost) ? cost : 0, 0, 10);
  return { radius: 120 + 14 * level, angle: (80 + 6 * level) * Math.PI / 180 };
}
export function aimedAt(pos, aim, target, cost = 0) {
  const d = distance(pos,target), n = Math.hypot(aim.x,aim.y);
  const { radius, angle } = attackSector(cost);
  return !!n && d <= radius && (d === 0 ||
    ((target.x-pos.x)*aim.x+(target.y-pos.y)*aim.y)/(d*n) >= Math.cos(angle/2) - 1e-9);
}
export function sectorPath(pos, aim, cost = 0) {
  const { radius, angle } = attackSector(cost);
  const direction = Math.atan2(aim.y,aim.x);
  const start = direction-angle/2, end = direction+angle/2;
  const x1 = pos.x+radius*Math.cos(start), y1 = pos.y+radius*Math.sin(start);
  const x2 = pos.x+radius*Math.cos(end), y2 = pos.y+radius*Math.sin(end);
  return `M ${pos.x} ${pos.y} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
}
export function validSummon(field, p) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    p.x >= 25 && p.x <= FIELD_WIDTH-25 && p.y >= 25 && p.y <= FIELD_HEIGHT-25 &&
    distance(field.hero,p) <= SUMMON_RANGE;
}
export function spawnPosition(g, requested) {
  if (validSummon(g.field,requested)) return { x: requested.x, y: requested.y };
  const angle = (g.serial % 8) * Math.PI / 4;
  return bounded({ x: g.field.hero.x + Math.cos(angle)*48, y: g.field.hero.y + Math.sin(angle)*48 });
}
function moveToward(p, target, amount, stop = 0) {
  const d = distance(p,target);
  if (!d || d <= stop) return p;
  const step = Math.min(amount,d-stop);
  return bounded({ x: p.x+(target.x-p.x)*step/d, y: p.y+(target.y-p.y)*step/d });
}
function keepOutside(p, center, radius) {
  const d = distance(p,center);
  if (d >= radius) return p;
  const dx = d ? (p.x-center.x)/d : -1;
  const dy = d ? (p.y-center.y)/d : 0;
  return bounded({ x: center.x + dx*radius, y: center.y + dy*radius });
}
// Shared spatial rules. The training opponent wanders without playing cards or attacking.
export function advanceField(g, ms, random = Math.random) {
  if (ms <= 0) return;
  const f = g.field;
  const dt = ms/1000;
  const before = g.progress || g.rival?.progress || wounds(g.hero) || wounds(g.dummy)
    ? {hero:f.hero,opponent:{...f.opponent},units:g.board.map(u=>u.pos)} : null;
  const aura=active(g,'dream100').length*0.2;
  const speed=u=>1+aura+(u.speedBonus||0)/100;
  const controlled = controlledMinion(g);
  if (!controlled) f.syncUid = null;
  if (!f.opponent.stationary) {
    if (!f.opponentDestination || distance(f.opponent,f.opponentDestination) < 1) {
      f.opponentDestination = { x: 25 + random()*(FIELD_WIDTH-50), y: 25 + random()*(FIELD_HEIGHT-50) };
    }
    const p = moveToward(f.opponent,f.opponentDestination,DUMMY_SPEED*dt);
    f.opponent.x = p.x; f.opponent.y = p.y;
  }
  const length = Math.hypot(f.input.x,f.input.y);
  if (controlled) {
    if (length) {
      controlled.pos ||= spawnPosition(g);
      controlled.pos = keepOutside(bounded({x:controlled.pos.x+f.input.x/length*210*dt*speed(controlled),
        y:controlled.pos.y+f.input.y/length*210*dt*speed(controlled)}), f.opponent, 43);
    }
  } else if (length) {
    f.destination = null;
    f.hero = bounded({ x: f.hero.x + f.input.x/length*210*dt, y: f.hero.y + f.input.y/length*210*dt });
  } else if (f.destination) {
    f.hero = moveToward(f.hero,f.destination,210*dt);
    if (distance(f.hero,f.destination) < 1) f.destination = null;
  }
  if (!controlled) f.hero = keepOutside(f.hero,f.opponent,55);
  g.board.forEach((u,i) => {
    if (u.uid === controlled?.uid) return;
    if (!u.pos) u.pos = spawnPosition(g);
    if (C[u.id].type==='武器') {u.pos={x:f.hero.x,y:f.hero.y}; return;}
    if (C[u.id].type!=='随从') return;
    if (u.id==='sea230') {
      if (!u.wander || distance(u.wander,u.pos)<2)
        u.wander={x:25+random()*(FIELD_WIDTH-50),y:25+random()*(FIELD_HEIGHT-50)};
      u.pos=moveToward(u.pos,u.wander,135*dt);
      return;
    }
    const enemy = attackTarget(g,u);
    if (f.command === 'attack' || enemy || C[u.id].neutral) {
      const focus = enemy===g.hero ? f.hero : enemy?.pos ?? f.opponent;
      const angle = (g.duel && f.hero.x > focus.x ? 0 : Math.PI) + (i % 8) * Math.PI/4;
      const target = bounded({ x: focus.x + Math.cos(angle)*60, y: focus.y + Math.sin(angle)*60 });
      u.pos = keepOutside(moveToward(u.pos,target,155*dt*speed(u),1),f.opponent,43);
    } else {
      const angle = (i % 8) * Math.PI/4;
      const guard = bounded({ x: f.hero.x + Math.cos(angle)*65, y: f.hero.y + Math.sin(angle)*65 });
      u.pos = moveToward(u.pos,guard,155*dt*speed(u),2);
    }
  });
  if (before) {
    const locked=woundsLocked(g), time=g.time+ms;
    trackMotion(g.hero,before.hero,f.hero,time,locked);
    if (!g.rival) trackMotion(g.dummy,before.opponent,f.opponent,time,locked);
    g.board.forEach((u,i)=>{ if (u.pos && before.units[i]) trackMotion(u,before.units[i],u.pos,time,locked); });
  }
}
// Defenders intercept nearby attackers. A guarding follower protects the opposing hero.
export function attackTarget(g,unit) {
  if (!unit.pos) return null;
  if (unit.id==='sea113') {
    const options=[g.hero,g.dummy,...g.board,...enemies(g)].filter(c=>c!==unit && (!c.id || C[c.id].type==='随从'));
    const rank=c=>{
      const point=c===g.hero ? g.field.hero : c.pos||g.field.opponent;
      return distance(unit.pos,point) - FIELD_WIDTH*2*((c.id && /亚哈|以实玛利/.test(C[c.id].name)?4:0)+
        (!c.moving?1:0)+(wounds(c)?1:0));
    };
    const best=options.reduce((a,b)=>rank(a)<=rank(b)?a:b);
    return best===g.dummy ? null : best;
  }
  const defending = g.field.command === 'defend';
  let target = null, best = Infinity;
  for (const other of [...enemies(g),...g.board.filter(c=>C[c.id].neutral)]) {
    if (!other.pos || C[other.id].type !== '随从') continue;
    const guard = !other.silenced && (C[other.id].text.includes('主战者守护') ||
      C[other.id].text.includes('随从守护') && enemies(g).some(c=>c!==other && c.pos && distance(unit.pos,c.pos)<=ATTACK_RANGE));
    const d = distance(unit.pos,other.pos);
    if (defending ? distance(g.field.hero,other.pos) > 180 : !guard && !C[other.id].neutral && d > ATTACK_RANGE) continue;
    const score = d - (guard ? FIELD_WIDTH * 2 : 0);
    if (score < best) { target = other; best = score; }
  }
  return target;
}
export function canStrike(g, unit) {
  if (isSite(unit)) return false;
  const other=attackTarget(g,unit);
  return !!unit.pos && distance(unit.pos,other===g.hero ? g.field.hero : other?.pos ?? g.field.opponent) <= ATTACK_RANGE &&
    ((unit.atk ?? C[unit.id].atk ?? 0) > 0 || unit.id==='taboo2') &&
    (C[unit.id].type!=='武器' || g.field.command==='attack') && !C[unit.id].tribe?.includes('司辰');
}
export function setFieldInput(state, x, y, destination = null) {
  if (!state || state.status !== 'playing' || (state.pending && (x || y || destination))) return state;
  const g = structuredClone(state);
  g.field.input = { x, y };
  const n = Math.hypot(x,y);
  if (n) g.field.aim = { x: x/n, y: y/n };
  g.field.destination = destination ? bounded(destination) : null;
  return g;
}
export function setFieldCommand(state, command) {
  if (!state || state.status !== 'playing' || state.pending || !['attack','defend'].includes(command)) return state;
  const g = structuredClone(state); g.field.command = command; return g;
}
