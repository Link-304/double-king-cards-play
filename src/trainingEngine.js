import { CARD_BY_ID as C, validateDeck, validateTestDeck } from './cards.js';
import { canPayWounds, crew, enemies, isSite, progress } from './mechanics.js';
import { canAttack, knockback, finishAttack, startAttack, syncStrike, WEAPON_INTERVAL } from './combat.js';
import { spendWounds, woundDamage } from './seaEffects.js';
import { createBattleField, spawnPosition, validSummon, advanceField, canStrike, attackTarget,
  strongestMinion, controlledMinion, dodgePosition } from './battleField.js';
import {
  enqueue, beforeRefresh, entered, departed, setAttack, snowDeath, flushExpanded, onHandExpanded, expandedCost, expandedCanPlay, expandedNeedsX, beginExpanded,
  expandedChoose, expandedNext, tickExpanded, stageExpanded, attackExpanded,
  leaveExpanded, enemyTestExpanded, activateExpanded, reactToCard,
} from './expandedEngine.js';

const STAGE = 60000;
const isDragon = c => !!c && C[c.id]?.type === '随从' && C[c.id]?.tribe === '龙';
const isMagic = c => !!c && C[c.id]?.type === '法术' && C[c.id]?.tribe === '龙语魔法';
const dragons = g => g.board.filter(isDragon);
const helpers = () => ({ enqueue, random, shuffle, log, hit, hitUnit, startAttack:forcedAttack, removeUnit, removeEnemy, draw, addHand, instance, discard, finish, playTraining });
function handEntered(g,c,reason='gain') {
  if (C[c.id].faction || g.ext) onHandExpanded(g,c,helpers(),reason);
}
function random(g) {
  let x = g.seed | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  g.seed = x >>> 0;
  return g.seed / 4294967296;
}
function shuffle(g, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random(g) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function instance(g, id, extra = {}) {
  return { id, uid: 'i' + (++g.serial), delta: 0, bonus: 0, onEnter: false, onUse: false, ...extra };
}
function log(g, text, kind = 'info') {
  g.logs.unshift({ time: g.time, text, kind, id: ++g.eventId });
  g.logs = g.logs.slice(0, 100);
}
function discard(g, card) {
  if (card.temporary) log(g, '临时加入牌库的「' + C[card.id].name + '」进入弃牌堆时销毁。');
  else g.discard.push(card);
}
function finish(g, result) {
  if (g.status !== 'playing') return;
  g.status = 'ended'; g.result = result; g.pending = null; g.queue = [];
  if (g.duel) return;
  log(g, result === 'win' ? '木桩已被击败。' : result === 'loss' ? '训练因疲劳或无牌可抽而结束。' : '已手动结束训练。', 'end');
}
function removeEnemy(g,u) {
  const i=g.enemyBoard?.indexOf(u);
  if (i>=0) {
    g.enemyBoard.splice(i,1);
    if (u.id==='dream276') snowDeath(g,helpers());
  }
}
function hitUnit(g, unit, amount, source, options={}) {
  if (g.status !== 'playing' || !Number.isFinite(amount) || amount <= 0) return;
  if (!unit || unit===g.dummy) return hit(g,amount,source,options);
  if (unit===g.hero) {
    amount=woundDamage(g,helpers(),unit,amount,options.attack);
    const armor=Math.min(amount,g.hero.armor);
    g.hero.armor-=armor;
    g.hero.hp=Math.max(0,g.hero.hp-amount+armor);
    if (!g.hero.hp) finish(g,'loss');
    return;
  }
  const own=g.board.includes(unit);
  if (!own && !enemies(g).includes(unit)) return;
  if (!options.attack && ((!own && unit.id==='sea113') || unit.spellImmune && (options.spell || !options.id))) return;
  if (unit.id==='sea113' && options.id && crew({id:options.id})) amount*=2;
  if (unit.barrier) { unit.barrier = false; return; }
  const life = unit.hp ?? C[unit.id].hp ?? unit.durability;
  if (life == null) return;
  amount=woundDamage(g,helpers(),unit,amount,options.attack);
  const damage = Math.min(life,amount);
  if (unit.durability != null && unit.hp == null) unit.durability = Math.max(0,life-1);
  else unit.hp = life-damage;
  if (!own) {
    g.total += damage;
    g.damage[source] = (g.damage[source] || 0) + damage;
  }
  log(g,source+' 对「'+C[unit.id].name+'」造成 '+damage+' 点伤害','damage');
  if (!(unit.hp ?? unit.durability)) {
    if (own || g.rival) removeUnit(own?g:g.rival,unit);
    else removeEnemy(g,unit);
  }
  return damage;
}
function hit(g, amount, source, options={}) {
  if (g.status !== 'playing' || amount <= 0) return;
  amount=woundDamage(g,helpers(),g.dummy,amount,options.attack);
  if (g.rival?.ext?.blessing > g.time) amount = Math.max(0,amount-200);
  const armor = Math.min(g.dummy.armor, amount);
  const hp = Math.min(g.dummy.hp, amount - armor);
  g.dummy.armor -= armor; g.dummy.hp -= hp;
  if (!g.dummy.hp && g.ext?.noDeathUntil>g.time) g.dummy.hp=1;
  g.damage[source] = (g.damage[source] || 0) + armor + hp;
  g.total += armor + hp;
  if (hp+armor && g.progress) g.progress.hit=true;
  log(g, source + ' 造成 ' + (armor + hp) + ' 点伤害', 'damage');
  if (g.rival) log(g.rival,'受到'+source+'的 '+(armor+hp)+' 点伤害','warning');
  if (!g.dummy.hp) finish(g, 'win');
  return armor+hp;
}
function draw(g, bottom = false) {
  if (!g.deck.length) {
    if (!g.discard.length) { finish(g, 'loss'); return null; }
    g.deck = shuffle(g, g.discard.splice(0));
    g.fatigue += 200;
    const blocked = Math.min(g.hero.armor, g.fatigue);
    g.hero.armor -= blocked; g.hero.hp = Math.max(0, g.hero.hp - g.fatigue + blocked);
    log(g, '疲劳 ' + g.fatigue + '，护甲抵挡 ' + blocked, 'warning');
    if (!g.hero.hp) { finish(g, 'loss'); return null; }
  }
  const card = bottom ? g.deck.pop() : g.deck.shift();
  if (card) { g.hand.push(card); log(g, '抽到「' + C[card.id].name + '」'); handEntered(g,card,'draw'); }
  return card || null;
}
function tutor(g, predicate) {
  const i = g.deck.findIndex(predicate);
  if (i < 0) { log(g, '牌库中没有符合条件的牌。'); return null; }
  const [card] = g.deck.splice(i, 1);
  g.hand.push(card); log(g, '检索到「' + C[card.id].name + '」'); handEntered(g,card);
  return card;
}
function addHand(g, id, extra = {}) {
  const card = instance(g, id, extra);
  g.hand.push(card);
  log(g, '获得「' + C[id].name + '」');
  handEntered(g,card);
  return card;
}
function prepend(g, tasks) { g.queue.unshift(...tasks); }
function summon(g, id) {
  const unit = instance(g, id, { pos: spawnPosition(g) });
  g.board.push(unit);
  entered(g,unit,helpers());
  log(g, '召唤「' + C[id].name + '」');
  return { kind: 'enter', unit };
}
function ask(g, kind, predicate, positions = false) {
  const eligible = g.hand.filter(predicate);
  if (!eligible.length) { log(g, '没有符合条件的手牌，跳过选择。'); return false; }
  const options = eligible.flatMap(c => positions
    ? [{ value: c.uid + ':bottom', label: C[c.id].name + ' · 牌库底' },
       ...(dragons(g).length > 1 ? [{ value: c.uid + ':top', label: C[c.id].name + ' · 牌库顶' }] : [])]
    : [{ value: c.uid, label: C[c.id].name + ' · ' + C[c.id].cost + ' 费' }]);
  g.pending = { kind, options };
  return true;
}
function resolveSpell(g, card) {
  const bonus = card.bonus || 0;
  switch (card.id) {
    case 'order': {
      const minions = shuffle(g, g.deck.filter(c => C[c.id].type === '随从'));
      g.deck = [...g.deck.filter(c => C[c.id].type !== '随从'), ...minions];
      g.orderUnlocked = true;
      log(g, '随从已随机置于牌库底，主战者获得激发 0。'); break;
    }
    case 'encourage': tutor(g, dragons(g).length ? isMagic : isDragon); break;
    case 'mirage': {
      const extra = dragons(g).some(c => c.id !== 'mirror');
      const tasks = [summon(g, 'mirror')];
      if (extra) tasks.push(summon(g, 'mirror'));
      prepend(g, tasks); break;
    }
    case 'rain': {
      const b = dragons(g).length ? 100 : 0;
      addHand(g, 'rage', { bonus: b }); addHand(g, 'stars', { bonus: b }); break;
    }
    case 'rage': hit(g, 100 + bonus, '龙之怒'); break;
    case 'stars': hit(g, 500 + bonus, '龙星群'); if (g.status === 'playing') draw(g); break;
    case 'vault':
      if (dragons(g).length) prepend(g, [{ kind: 'vaultSpellChoice' }]);
      ask(g, 'vaultDragon', isDragon); break;
    case 'roar':
      if (g.rival) {
        const enemy = g.rival;
        const list=enemy.board.filter(c=>!c.spellImmune && c.id!=='sea113');
        const unit = list[Math.floor(random(g)*list.length)];
        if (unit) removeUnit(enemy,unit,true);
      } else log(g, '训练木桩固定在场，无法返回牌库。');
      if (dragons(g).length) ask(g, 'copyDragon', isDragon);
      break;
    case 'breath': {
      const n = g.hand.filter(isDragon).length + dragons(g).length;
      for (let i = 0; i < n && g.status === 'playing'; i++) {
        const targets = g.rival?.board || [];
        const target = targets.length ? targets[Math.floor(random(g)*(targets.length+1))] : null;
        hitUnit(g,target,100+bonus,'龙息喷涌');
      }
      break;
    }
    case 'dance': {
      tutor(g, isMagic);
      const unit = tutor(g, isDragon);
      if (unit && dragons(g).length) addHand(g, unit.id);
      break;
    }
    case 'oathstone': {
      const tasks = g.deadDragons.map(id => summon(g, id));
      prepend(g, tasks); break;
    }
  }
}
function drain(g) {
  let guard = 0;
  while (g.status === 'playing' && !g.pending && g.queue.length && guard++ < 500) {
    const task = g.queue.shift();
    if (task.kind === 'spell') resolveSpell(g, task.card);
    else if (task.kind === 'discard') discard(g, task.card);
    else if (task.kind === 'onUse') {
      if (task.card.onUse && dragons(g).length) {
        const pool = dragons(g);
        addHand(g, pool[Math.floor(random(g) * pool.length)].id);
      }
    } else if (task.kind === 'vaultSpellChoice') {
      if (dragons(g).length) ask(g, 'vaultSpell', isMagic);
    } else if (task.kind === 'enter') {
      const unit = g.board.find(c => c.uid === task.unit.uid);
      if (!unit) continue;
      if (unit.onEnter) addHand(g, unit.id);
      if (unit.id === 'hatchling') ask(g, 'hatchling', isDragon, true);
      if (unit.id === 'wanderer') {
        // The newly entered wanderer itself satisfies “存在龙随从”.
        addHand(g, 'dance', { delta: dragons(g).length ? -1 : 0 });
      }
      if (unit.id === 'cloud' && ask(g, 'cloud', isDragon)) {
        g.pending.discount = dragons(g).some(u => u.uid !== unit.uid) ? -1 : 0;
      }
    }
  }
  if (guard >= 500 && g.queue.length) {
    log(g, '效果队列过长，训练已停止。', 'warning'); finish(g, 'stopped');
  }
}
export function createTraining(deck, seed = Date.now() >>> 0, {sandbox=false} = {}) {
  const error = sandbox ? validateTestDeck(deck) : validateDeck(deck);
  if (error) throw new Error(error);
  const g = {
    status: 'mulligan', result: null, seed: seed || 1, serial: 0, eventId: 0,
    time: 0, stage: 1, nextStage: STAGE, mana: 1, maxMana: 1, dragonPlays: 0,
    deck: [], hand: [], discard: [], board: [], deadDragons: [], field: createBattleField(), initialDeck: [...deck],
    hero: { hp: 2000, armor: 0 }, dummy: { hp: 6000, armor: 2000 },
    fatigue: 0, damage: {}, total: 0, logs: [], queue: [], pending: null,
    orderUnlocked: false, orderArmed: false, orderUsedStage: 0,
  };
  g.deck = shuffle(g, deck.map(id => instance(g, id)));
  g.hand = g.deck.splice(0, 4);
  const innate=c=>c.id==='lamp7' || C[c.id].innate;
  for (const c of g.deck.filter(innate)) {
    const i=g.hand.findIndex(x=>!innate(x));
    if(i<0) break;
    g.deck[g.deck.indexOf(c)]=g.hand[i];
    g.hand[i]=c;
  }
  if (deck.some(id=>C[id].pool)) progress(g);
  return g;
}
export function beginTraining(state, replace = []) {
  if (state.status !== 'mulligan') return state;
  const g = structuredClone(state);
  const selected = new Set(replace);
  const returned = g.hand.filter(c => selected.has(c.uid));
  g.hand = g.hand.filter(c => !selected.has(c.uid));
  g.hand.push(...g.deck.splice(0, returned.length));
  g.deck = shuffle(g, [...g.deck, ...returned]);
  g.status = 'playing';
  if (g.initialDeck.includes('sea92')) {
    progress(g).ahab=0;
    log(g,'亚哈 · 第 5 次己方随从入场时召唤白鲸。','effect');
  }
  if (g.initialDeck.includes('cloud16')) {
    progress(g).scene='mountain';
    if (g.rival) progress(g.rival).scene='mountain';
  }
  for (const c of [...g.hand]) handEntered(g,c);
  // Start-of-battle effects are based on the original deck, including the opening hand.
  const queens = [...g.hand, ...g.deck].filter(c => c.id === 'sindragosa').length;
  for (let i = 0; i < queens; i++) {
    g.deck.push(instance(g, 'malygos', { temporary: true }), instance(g, 'oathstone', { temporary: true }));
    shuffle(g, g.deck);
    log(g, '辛达苟萨将两张王牌加入牌库。', 'effect');
  }
  log(g, (g.duel ? '对战' : '训练')+'开始，进入第 1 费用阶段。', 'effect');
  return g;
}
export function cardCost(g, card) {
  const def = C[card.id];
  let cost = def.cost + (card.delta || 0);
  if (isMagic(card) && g.board.some(u => u.id === 'sindragosa' && dragons(g).some(d => d.uid !== u.uid))) cost -= 2;
  if (isDragon(card) && g.dragonPlays === 0 &&
      g.board.some(u => u.id === 'kalecgos' && dragons(g).some(d => d.uid !== u.uid))) cost -= 2;
  return (def.faction || g.ext) ? expandedCost(g,card,cost) : Math.max(0, cost);
}
export function playTraining(state, uid, position = null, opts = {}) {
  if (state.status !== 'playing' || state.pending) return state;
  const card = state.hand.find(c => c.uid === uid);
  if (!card) return state;
  const cost=cardCost(state,card);
  const alternate=canPayWounds(state,card,cost);
  if (cost>state.mana && !alternate) return state;
  if ((C[card.id].faction || state.ext) && !expandedCanPlay(state,card)) return state;
  if (C[card.id].faction && expandedNeedsX(card) && !opts.x) {
    const g=structuredClone(state);
    g.pending={kind:'expanded',action:'prayerX',uid,options:[1,2,3,4,5].map(x=>({value:String(x),label:'祷告 '+x+' · '+x+' 次费用刷新'}))};
    return g;
  }
  if (C[card.id].faction && ['随从','阵地'].includes(C[card.id].type) && position && !validSummon(state.field,position)) return state;
  if (isDragon(card) && position && !validSummon(state.field, position)) return state;
  // Vault requires a dragon in hand other than itself.
  if (card.id === 'vault' && !state.hand.some(isDragon)) return state;
  const g = structuredClone(state);
  const c = g.hand.find(x => x.uid === uid);
  if (alternate && !opts.payment && cost<=g.mana) {
    g.pending={kind:'payment',uid,position,title:'轮机长 · 选择支付方式',options:[
      {value:'mana',label:'消耗 '+cost+' 费用'},{value:'wounds',label:'移除 '+cost+' 层裂伤'}]};
    return g;
  }
  if (alternate && (opts.payment==='wounds' || cost>g.mana)) spendWounds(g,cost);
  else g.mana-=cost;
  if (g.progress && !(g.usedNames||=[]).includes(C[c.id].name)) g.usedNames.push(C[c.id].name);
  g.hand = g.hand.filter(x => x.uid !== uid);
  delete c.freeStage;
  if (c.id==='mouseCharge') c.delta=0;
  log(g, '使用「' + C[c.id].name + '」', 'effect');
  if (g.rival) {
    const def = C[c.id];
    log(g.rival,'对手使用「'+def.name+'」','effect');
    const cancelled = reactToCard(g.rival, { type:def.type, ace:def.ace, witness:c.witness ?? def.witness }, helpers());
    if (cancelled) { discard(g,c); log(g,'「'+def.name+'」被反制。','warning'); return g; }
  }
  if (C[c.id].faction) {
    beginExpanded(g,c,helpers(),{...opts,position});
  } else if (isDragon(c)) {
    g.dragonPlays++;
    delete c.windup;
    delete c.cooldownUntil;
    c.pos = spawnPosition(g,position);
    g.board.push(c); entered(g,c,helpers()); prepend(g, [{ kind: 'enter', unit: c }]);
  } else {
    const repeat = isMagic(c) &&
      g.board.some(u => u.id === 'malygos' && dragons(g).some(d => d.uid !== u.uid));
    const tasks = [];
    for (let i = 0; i < (repeat ? 2 : 1); i++) tasks.push({ kind: 'onUse', card: c }, { kind: 'spell', card: c });
    tasks.push({ kind: 'discard', card: c });
    prepend(g, tasks);
  }
  drain(g);
  if(g.ext) flushExpanded(g,helpers());
  if(g.rival?.ext) flushExpanded(g.rival,helpers());
  return g;
}
export function chooseTraining(state, value) {
  if (!state.pending || state.status !== 'playing' || !state.pending.options.some(o => o.value === value)) return state;
  if (state.pending.kind==='payment') {
    const g=structuredClone(state), p=g.pending;
    g.pending=null;
    return playTraining(g,p.uid,p.position,{payment:value});
  }
  if (state.pending.kind==='expanded') return expandedChoose(structuredClone(state),value,helpers());
  const g = structuredClone(state);
  const { kind, discount } = g.pending;
  g.pending = null;
  const [uid, position] = value.split(':');
  const card = g.hand.find(c => c.uid === uid);
  if (!card) return state;
  if (kind === 'vaultDragon') { card.onEnter = true; log(g, '「' + C[card.id].name + '」获得入场复制效果。'); }
  if (kind === 'vaultSpell') { card.onUse = true; log(g, '「' + C[card.id].name + '」获得使用复制效果。'); }
  if (kind === 'copyDragon') addHand(g, card.id);
  if (kind === 'cloud') addHand(g, card.id, { delta: discount || 0 });
  if (kind === 'hatchling') {
    const copy = instance(g, card.id, {
      temporary: true, delta: card.delta || 0, bonus: card.bonus || 0,
      onEnter: !!card.onEnter, onUse: !!card.onUse,
    });
    if (position === 'top') g.deck.unshift(copy); else g.deck.push(copy);
    log(g, '将「' + C[card.id].name + '」的复制放入牌库' + (position === 'top' ? '顶。' : '底。'));
  }
  drain(g);
  if(g.ext) flushExpanded(g,helpers());
  if(g.rival?.ext) flushExpanded(g.rival,helpers());
  return g;
}
export function exciteOrder(state) {
  if (state.status !== 'playing' || state.pending || !state.orderUnlocked || state.orderUsedStage === state.stage) return state;
  const g = structuredClone(state);
  g.orderUsedStage = g.stage; g.orderArmed = true;
  log(g, '激发 0：下次费用刷新从牌库底抽牌。', 'effect');
  return g;
}
export function simulateDeath(state, uid) {
  if (state.status !== 'playing' || state.pending) return state;
  const g = structuredClone(state);
  const unit = g.board.find(c => c.uid === uid);
  if (!unit) return state;
  removeUnit(g,unit);
  return g;
}
function removeUnit(g, unit, returnToDeck = false) {
  const index = g.board.indexOf(unit);
  if (index < 0) return;
  if (g.field.syncUid === unit.uid) g.field.syncUid = null;
  if (returnToDeck) {
    g.board.splice(index,1);
    departed(g,unit,helpers(),false);
    g.deck.splice(Math.floor(random(g)*(g.deck.length+1)),0,instance(g,unit.id,{temporary:unit.temporary}));
    log(g,'「'+C[unit.id].name+'」返回牌库。','warning');
    return;
  }
  if (C[unit.id].faction && !unit.silenced) {
    leaveExpanded(g,unit,helpers()); tickExpanded(g,helpers()); return;
  }
  g.board.splice(index,1);
  departed(g,unit,helpers());
  if (isDragon(unit)) g.deadDragons.push(unit.id);
  discard(g,C[unit.id].pool ? instance(g,unit.id,{temporary:unit.temporary}) : unit);
  if(g.ext) flushExpanded(g,helpers());
  log(g, (g.duel ? '' : '模拟')+'「' + C[unit.id].name + '」死亡。', 'warning');
}
function strikeUnit(g, unit, target=attackTarget(g,unit)??g.dummy) {
  if (isSite(unit) || !g.board.includes(unit)) return;
  if (!unit.silenced && unit.id === 'taboo3') attackExpanded(g,unit,helpers());
  const dealt=hitUnit(g,target,unit.atk??C[unit.id].atk,C[unit.id].name,{attack:true,id:unit.id}) || 0;
  knockback(g,unit,target);
  if (!unit.silenced && g.progress) setAttack(g,unit,helpers(),target,dealt);
  if (!unit.silenced && C[unit.id].faction && unit.id !== 'taboo3') attackExpanded(g,unit,helpers());
}
function forcedAttack(g,u,target) {
  return g.field.syncUid===u.uid
    ? syncStrike(g,u,target,'forced',strikeUnit)
    : startAttack(g,u,target);
}
export function toggleSync(state) {
  if (state.status !== 'playing' || state.pending) return state;
  const current = controlledMinion(state), target = current ? null : strongestMinion(state);
  if (!current && !target) return state;
  const g = structuredClone(state);
  g.field.syncUid = target?.uid ?? null;
  g.field.input = { x: 0, y: 0 }; g.field.destination = null;
  g.field.action = null;
  if (target) {
    const unit=controlledMinion(g);
    unit.pos ??= spawnPosition(g);
    // Taking control cancels an unfinished swing, never a completed swing's cooldown.
    delete unit.windup;
  }
  log(g, current ? '同步结束。' : '已同步「' + C[target.id].name + '」。', 'effect');
  return g;
}
export function syncAction(state, action) {
  if (state.status !== 'playing' || state.pending) return state;
  const unit = controlledMinion(state);
  if (!unit?.pos || !['attack','dodge'].includes(action)) return state;
  if (action==='dodge' && state.time<state.field.dodgeAt) return state;
  const g = structuredClone(state), u = controlledMinion(g);
  const aim = g.field.aim || { x: 1, y: 0 }, from = { ...u.pos };
  if (action==='attack') {
    if (!syncStrike(g,u,attackTarget(g,u)??g.dummy,'manual',strikeUnit)) return state;
    if (g.rival?.ext) flushExpanded(g.rival,helpers());
    return g;
  }
  g.field.dodgeAt=g.time+2000;
  u.pos = dodgePosition(u.pos, aim, g.field.opponent);
  g.field.action = { kind: action, uid: u.uid, from, aim: { ...aim }, cost: C[u.id].cost, until: g.time + 300 };
  return g;
}
// The per-unit clock follows the follower through sync and command changes.
function startReadyAttacks(g) {
  for (const u of g.board) {
    if (u.windup || u.cooldownUntil>g.time || u.uid===g.field.syncUid || !canAttack(g,u)) continue;
    if (canStrike(g,u)) startAttack(g,u,attackTarget(g,u)??g.dummy,'auto');
  }
}
export function advanceTraining(state, ms) {
  if (state.status !== 'playing' || state.pending || ms <= 0) return state;
  const g = structuredClone(state);
  const end = g.time + Math.min(ms, STAGE);
  startReadyAttacks(g);
  while (g.status === 'playing' && !g.pending && g.time < end) {
    let next = Math.min(end,g.nextStage,g.time+50,Math.max(g.time,expandedNext(g)));
    for (const u of g.board) {
      const due=u.windup?.until ?? u.cooldownUntil;
      if (due>g.time) next=Math.min(next,due);
      if (C[u.id].type==='武器' && u.nextAttack!=null) next=Math.min(next,Math.max(g.time,u.nextAttack));
    }
    advanceField(g,next-g.time,() => random(g));
    g.time = next;
    if (g.nextStage === next) {
      beforeRefresh(g,helpers());
      g.stage++; g.maxMana = Math.min(10, g.maxMana + 1); g.mana = g.maxMana;
      g.nextStage += STAGE; g.dragonPlays = 0;
      if (!g.duel) g.dummy.armor += 500;
      log(g, '第 ' + g.stage + (g.duel ? ' 阶段，费用刷新。' : ' 阶段，木桩获得 500 护盾。'), 'effect');
      draw(g, g.orderArmed); g.orderArmed = false;
      stageExpanded(g,helpers());
    }
    tickExpanded(g,helpers());
    for (const unit of [...g.board]) {
      if (g.status !== 'playing') break;
      if (!g.board.includes(unit)) continue;
      if (unit.windup?.until<=next) finishAttack(g,unit,strikeUnit);
      if (C[unit.id].type==='武器' && unit.nextAttack!=null && unit.nextAttack<=next) {
        if (canStrike(g,unit)) {
          unit.nextAttack = next+WEAPON_INTERVAL;
          strikeUnit(g,unit);
        } else unit.nextAttack = next+50;
      }
    }
    if (g.status==='playing' && !g.pending) startReadyAttacks(g);
  }
  return g;
}
export function simulateEnemyAction(state,event) {
  if(state.status!=='playing' || state.pending) return state;
  return enemyTestExpanded(structuredClone(state),event,helpers());
}
export function activateCard(state,uid) {
  if(state.status!=='playing' || state.pending) return state;
  return activateExpanded(structuredClone(state),uid,helpers());
}
export function stopTraining(state) {
  if (state.status !== 'playing') return state;
  const g = structuredClone(state); finish(g, 'stopped'); return g;
}
