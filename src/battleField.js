import { CARD_BY_ID as C } from './cards.js';

export const FIELD_WIDTH = 1200;
export const FIELD_HEIGHT = 600;
export const SUMMON_RANGE = 120;
export const ATTACK_RANGE = 72;
export const DUMMY_SPEED = 120;
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const bounded = p => ({ x: clamp(p.x,25,FIELD_WIDTH-25), y: clamp(p.y,25,FIELD_HEIGHT-25) });
export function createBattleField() {
  return {
    hero: { x: 145, y: 300 }, opponent: { x: 1055, y: 300, stationary: false }, opponentDestination: null,
    input: { x: 0, y: 0 }, destination: null, command: 'attack',
  };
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
  if (!f.opponent.stationary) {
    if (!f.opponentDestination || distance(f.opponent,f.opponentDestination) < 1) {
      f.opponentDestination = { x: 25 + random()*(FIELD_WIDTH-50), y: 25 + random()*(FIELD_HEIGHT-50) };
    }
    const p = moveToward(f.opponent,f.opponentDestination,DUMMY_SPEED*dt);
    f.opponent.x = p.x; f.opponent.y = p.y;
  }
  const length = Math.hypot(f.input.x,f.input.y);
  if (length) {
    f.destination = null;
    f.hero = bounded({ x: f.hero.x + f.input.x/length*210*dt, y: f.hero.y + f.input.y/length*210*dt });
  } else if (f.destination) {
    f.hero = moveToward(f.hero,f.destination,210*dt);
    if (distance(f.hero,f.destination) < 1) f.destination = null;
  }
  f.hero = keepOutside(f.hero,f.opponent,55);
  g.board.forEach((u,i) => {
    if (!u.pos) u.pos = spawnPosition(g);
    if (C[u.id].type==='武器') {u.pos={x:f.hero.x,y:f.hero.y}; return;}
    if (C[u.id].type!=='随从') return;
    if (f.command === 'attack') {
      const angle = Math.PI + (i % 8) * Math.PI/4;
      const target = bounded({ x: f.opponent.x + Math.cos(angle)*60, y: f.opponent.y + Math.sin(angle)*60 });
      u.pos = keepOutside(moveToward(u.pos,target,155*dt,1),f.opponent,43);
    } else {
      const angle = (i % 8) * Math.PI/4;
      const guard = bounded({ x: f.hero.x + Math.cos(angle)*65, y: f.hero.y + Math.sin(angle)*65 });
      u.pos = moveToward(u.pos,guard,155*dt,2);
    }
  });
}
export function canStrike(g, unit) {
  return !!unit.pos && distance(unit.pos,g.field.opponent) <= ATTACK_RANGE &&
    ((unit.atk ?? C[unit.id].atk ?? 0) > 0 || unit.id==='taboo2') &&
    (C[unit.id].type!=='武器' || g.field.command==='attack') && !C[unit.id].tribe?.includes('司辰');
}
export function setFieldInput(state, x, y, destination = null) {
  if (!state || state.status !== 'playing' || (state.pending && (x || y || destination))) return state;
  const g = structuredClone(state);
  g.field.input = { x, y };
  g.field.destination = destination ? bounded(destination) : null;
  return g;
}
export function setFieldCommand(state, command) {
  if (!state || state.status !== 'playing' || state.pending || !['attack','defend'].includes(command)) return state;
  const g = structuredClone(state); g.field.command = command; return g;
}
