import { CARD_BY_ID as C } from './cards.js';
import { active, activationCost, buff, cloud, crew, damageAll, damageRandom, dream, isSite, progress, requiredDao, revive, wound } from './mechanics.js';
import { knight, knightCard, mouseChoice, mouseEffect, mouseEnter, swordAttack,
  consumeOrders, triggerOrder, copyOrder } from './mouseEffects.js';
import { changeDao, cloudChoice, cloudEffect, usesDao } from './cloudEffects.js';
import { dreamChoice, dreamEffect, dreamEnter, dreamLeave, dreamStage } from './dreamEffects.js';
import { seaChoice, seaEffect, seaEnter, seaHand, seaLeave, seaStage } from './seaEffects.js';
import { spawnPosition, distance, ATTACK_RANGE, FIELD_WIDTH, FIELD_HEIGHT } from './battleField.js';

const MINUTE = 60000;
const kit = H=>({...H,deploy,enqueue,heal,heroDamage});
const spellLike = d=>['法术','任务','任务奖励'].includes(d.type);
export function entered(g,u,H) {
  if (!g.progress && !g.rival?.progress && !C[u.id].pool) return;
  const p=progress(g);
  if (cloud(u)) buff(g,u,100*Math.floor((p.thunder||0)/20)+(usesDao(u)?p.master:0));
  mouseEnter(g,kit(H),u);
  if (dream(u)) consumeOrders(g,kit(H),u,true);
  dreamEnter(g,kit(H),u);
  seaEnter(g,kit(H),u);
}
export function departed(g,u,H,died=true) {
  if (!g.progress && !g.rival?.progress && !C[u.id].pool) return;
  const K=kit(H);
  dreamLeave(g,K,u,died);
  seaLeave(g,K,u,died);
  if (!u.silenced) {
    if (u.id==='cloud61') changeDao(g,H,1);
    if (u.id==='cloud135') changeDao(g,H,5);
    if (u.id==='cloud100' && changeDao(g,H,-3)) H.draw(g);
  }
}
export function setAttack(g,u,H,target,dealt) {
  const K=kit(H);
  if (u.id==='mouseSword') swordAttack(g,H,u);
  if (crew(u) && target!==g.hero) for(const v of active(g,'sea196')) wound(target);
  if (u.id==='dream232') { heal(g,dealt,H); revive(g,K,dream); }
  if (u.id==='dream256') { H.removeUnit(g,u); damageRandom(g,K,200,u.id); }
  if (g.ext) flushExpanded(g,H);
}
export function beforeRefresh(g,H) {
  if (g.progress) seaStage(g,kit(H));
}
export function snowDeath(g,H) {
  revive(g,kit(H),c=>dream(c) && C[c.id].cost<=3);
}

const isLamp = c => c?.id?.startsWith('lamp');
const isPrayer = c => c?.id?.startsWith('prayer');
const isTaboo = c => c?.id?.startsWith('taboo');
const witness = c => c?.witness ?? !!C[c?.id]?.witness;
const prayerSpell = c => isPrayer(c) && /〔祷告(?:X|5)〕/.test(C[c.id].text);
const named = (g,id) => g.board.filter(c => c.id === id);
const pick = (xs,H,g) => xs.length ? xs[Math.floor(H.random(g)*xs.length)] : null;
const all = g => [...g.hand,...g.deck,...g.discard,...g.board];
const state = g => g.ext ||= {
  tasks: [], delayed: [], taboo: 0, locked: false, counter: null,
  witnessAll: false, witnessUntil: 0, blessing: 0, prayerDiscount: 0,
  prayerAdvance: 0, prayerDraw: false, quest: 0, questProgress: 0,
  playedInmi: 0, eggs: 0, inmiSpent: 0, usedAce: false, enemyWitness: 0,
  enemyCards: 0, enemyHand: [], enemyBoard: [], stageUsed: {}, nextFree: false,
  counters: {}, effects: [], processing: false,
};
function say(g,H,s) { H.log(g,s,'effect'); }
function count(g,key,n=1) { const e=state(g); e.counters[key]=(e.counters[key]||0)+n; return e.counters[key]; }
function taboo(g,n,H) {
  const e=state(g);
  if (n>0 && ![...g.hand,...g.deck,...g.discard].some(isTaboo) && !g.board.some(isTaboo)) {
    H.finish(g,'loss'); say(g,H,'缺少〔禁忌：X〕，判负。'); return;
  }
  e.taboo=Math.max(0,e.taboo+n);
  say(g,H,'禁忌值 '+e.taboo);
  if(e.taboo>=12 && n>0) {
    const equipped=g.board.find(c=>c.id==='taboo2');
    if(equipped) equipped.durability=3;
    else {
      const c=[...g.hand,...g.deck,...g.discard].find(c=>c.id==='taboo2');
      if(c) {
        const zone=[g.hand,g.deck,g.discard].find(z=>z.includes(c));
        zone.splice(zone.indexOf(c),1); enqueue(g,c.id,{equip:c});
      }
    }
  }
  if(e.taboo>=16) H.finish(g,'loss');
}
function heal(g,n,H) {
  const amount=Math.min(2000-g.hero.hp,n);
  if(amount>0) { g.hero.hp+=amount; if(tabooActive(g)) taboo(g,1,H); }
}
function tabooActive(g) { return [...g.hand,...g.deck,...g.discard,...g.board].some(isTaboo); }
function heroDamage(g,n,H) {
  if(g.ext?.blessing>g.time) n=Math.max(0,n-200);
  const armor=Math.min(g.hero.armor,n); g.hero.armor-=armor;
  g.hero.hp=Math.max(0,g.hero.hp-n+armor);
  if(!g.hero.hp) H.finish(g,'loss');
}
function drawN(g,n,H) { for(let i=0;i<n && g.status==='playing';i++) H.draw(g); }
function gain(g,id,H,extra={}) {
  const c=H.addHand(g,id,extra);
  if(id==='lamp4' && named(g,'lamp42').length) H.addHand(g,id,extra);
  return c;
}
function mark(c,g,H) {
  if(!c) return false;
  if(witness(c)) return true;
  c.witness=true; return false;
}
function markRandom(g,items,n,H) {
  const pool=[...items]; let old=0;
  for(let i=0;i<n && pool.length;i++) {
    const c=pick(pool,H,g); pool.splice(pool.indexOf(c),1);
    if(mark(c,g,H)) old++;
  }
  return old;
}
export function enqueue(g,id,extra={}) { state(g).tasks.push({id,...extra}); }
function choose(g,H,action,items,extra={}) {
  if(!items.length) return false;
  g.pending={kind:'expanded', action, ...extra, options:items.map(x=>({
    value: typeof x==='string'?x:x.uid,
    label: typeof x==='string'?x:C[x.id]?.name || x.id,
  }))};
  return true;
}
function option(g,H,action,labels,extra={}) {
  if(!labels.length) return false;
  g.pending={kind:'expanded',action,...extra,options:labels.map(([value,label])=>({value,label}))}; return true;
}
function deploy(g,id,H,source=null,position=null) {
  const d=C[id]; if(!d) return;
  const u=source || H.instance(g,id);
  if (d.pool) progress(g);
  if(d.type==='武器') {
    for(const old of [...g.board].filter(c=>C[c.id].type==='武器')) leaveExpanded(g,old,H);
    u.durability=u.durability ?? d.durability;
  }
  u.hp=u.hp ?? d.hp; u.atk=isSite(u) ? 0 : (u.atk ?? d.atk);
  if (d.hp!=null) {
    u.hp=(u.hp>0?u.hp:d.hp)+(u.extraHp||0);
    u.maxHp=u.hp;
    delete u.extraHp;
  }
  u.pos=spawnPosition(g,position);
  u.nextAttack=((d.type==='随从' && u.atk>0 && !d.tribe.includes('司辰')) || (d.type==='武器' && (u.atk>0 || id==='taboo2'))) ? g.time+1500 : null;
  g.board.push(u);
  if(id==='lamp13') {u.atk=0; u.nextAttack=null;}
  if(id==='lamp32') for(const v of g.board) mark(v,g,H);
  if(id==='lamp40') {u.inmiStart=state(g).inmiSpent; u.eggStart=state(g).eggs;}
  if(id==='lamp50') u.enteredAt=g.time;
  if(id==='prayer35') for(const v of g.board.filter(v=>isPrayer(v)&&C[v.id].type==='随从'&&!witness(v))) {
    v.atk=v.hp; if(v.atk>0 && v.nextAttack==null) v.nextAttack=g.time+1500;
  }
  if(d.type==='随从' && isPrayer(u) && named(g,'prayer35').length && !witness(u)) {
    u.atk=u.hp; if(u.atk>0) u.nextAttack=g.time+1500;
  }
  if(id==='prayer23') for(const p of state(g).delayed) p.returnHand=true;
  if(id==='lamp5') { state(g).eggs++; if(named(g,'lamp42').length && !u.extraEgg) { const copy=H.instance(g,id,{extraEgg:true}); enqueue(g,id,{summon:copy}); } }
  if(id==='lamp5') {
    state(g).lastEgg=true;
    if(named(g,'lamp32').length) gain(g,'lamp4',H);
  }
  if(id==='lamp26') u.expires=g.time+120000;
  if (!u.skipEnter && !u.silenced) enqueue(g,id,{enter:u.uid});
  entered(g,u,H);
  say(g,H,'入场「'+d.name+'」');
}
export function leaveExpanded(g,u,H) {
  const i=g.board.findIndex(c=>c.uid===u.uid); if(i<0) return;
  g.board.splice(i,1);
  const id=u.id;
  if(id==='taboo0') { /* 晓离场无额外效果 */ }
  if(id==='taboo1') taboo(g,6,H);
  if(id==='lamp5') {
    const c=pick(g.deck,H,g); if(c && mark(c,g,H)) { g.deck.splice(g.deck.indexOf(c),1); g.hand.push(c); onHandExpanded(g,c,H); }
  }
  if(id==='lamp9') for(const c of [...g.hand].filter(c=>!witness(c))) {g.hand.splice(g.hand.indexOf(c),1); H.discard(g,c);}
  if(id==='lamp26') enqueue(g,'lamp5',{summon:true});
  if(id==='lamp23') {gain(g,'lamp5',H); markRandom(g,g.hand.filter(c=>!witness(c)),1,H);}
  if(id==='lamp38' && !state(g).usedAce) returnDiscard(g,Infinity,H);
  if(id==='lamp40') H.hit(g,200*((state(g).inmiSpent-(u.inmiStart||0))+(state(g).eggs-(u.eggStart||0))),'暴裂的光芒');
  if(id==='lamp44') for(const enemy of state(g).enemyBoard) {
    if (!isSite(enemy)) enemy.atk=(enemy.atk||0)+600;
    enemy.hp=(enemy.hp||0)+600;
  }
  if(id==='prayer1') advancePrayers(g,2,H);
  if(id==='prayer34') for(const c of u.history||[]) enqueue(g,c.id,{resolve:H.instance(g,c.id),x:5});
  departed(g,u,H);
  H.discard(g,C[u.id].pool ? H.instance(g,id,{discount:u.discount,temporary:u.temporary}) : u);
}
function returnDiscard(g,n,H,predicate=()=>true) {
  for(let i=0;i<n;i++) {const c=pick(g.discard.filter(predicate),H,g); if(!c) break; g.discard.splice(g.discard.indexOf(c),1); g.deck.push(c);}
}
function advancePrayers(g,minutes,H,exclude=null) {
  const e=state(g);
  for(const p of e.delayed) if(p!==exclude) p.due-=minutes*MINUTE;
  if(named(g,'prayer17').length) count(g,'exorcistTicks',minutes);
  drainDue(g,H);
}
function drainDue(g,H) {
  const e=state(g);
  const due=e.delayed.filter(p=>p.due<=g.time);
  e.delayed=e.delayed.filter(p=>p.due>g.time);
  for(const p of due) enqueue(g,p.card.id,{resolve:p.card,x:p.x,delayed:true,returnHand:p.returnHand});
}
function makeChoice(g,c,H) {
  const id=c.id;
  if(id==='taboo5'||id==='taboo6'||id==='taboo10') {
    const labels={
      taboo5:[['1','造成 200 点伤害'],['2','禁忌 +1，造成两次 200 点伤害']],
      taboo6:[['1','移动己方主战者'],['2','禁忌 +1，选择移动方向']],
      taboo10:[['1','造成 100 点伤害，武器攻击 +200'],['2','造成 300 点伤害，获得 300 护甲']],
    };
    return option(g,H,'tabooMode',labels[id],{card:c});
  }
  return false;
}
export function onHandExpanded(g,c,H,reason='gain') {
  const e=state(g);
  if (C[c.id].pool==='sea') seaHand(g,H,c);
  if(e.witnessAll || e.witnessUntil>g.time) mark(c,g,H);
  if(c.id==='taboo0') {taboo(g,2,H); if(e.taboo>=10) {c.id='taboo1'; c.durability=5;}}
  if(c.id==='taboo3') {taboo(g,2,H); heroDamage(g,100,H);}
  if(c.id==='taboo4') option(g,H,'tabooHandMode',[['1','禁忌 -2，攻击力 +100'],['2','获得吸血，耐久 +1，失去护甲']],{card:c});
  if(reason==='draw' && !witness(c)) {
    const candle=named(g,'lamp13')[0];
    if(candle) {mark(c,g,H); candle.durability--; if(candle.durability<=0) leaveExpanded(g,candle,H);}
  }
  if(c.id==='lamp45' && e.playedInmi && e.eggs) {
    const i=g.hand.findIndex(x=>x.uid===c.uid);
    if(i>=0) {g.hand.splice(i,1); gain(g,pick(['lamp4','lamp5'],H,g),H); H.discard(g,c);}
  }
}
export function expandedCost(g,c,cost) {
  const e=state(g);
  if(witness(c)) return C[c.id].cost;
  if(c.freeStage===g.stage) return 0;
  if(c.id==='cloud111') cost-=Math.floor((c.daoProgress||0)/10);
  if(c.id==='dream123') cost-=Math.min(5,g.discard.filter(x=>C[x.id].tribe.includes('幻龙')).length);
  if(isPrayer(c) && e.prayerDiscount) cost-=e.prayerDiscount;
  if(isPrayer(c) && e.nextFree) cost=0;
  if(named(g,'lamp32').length || named(g,'lamp37').length) cost++;
  return Math.max(0,cost);
}
export function expandedCanPlay(g,c) {
  const e=state(g);
  if (c.id==='mouseAid' && !g.board.some(knight)) return false;
  if ((g.progress?.dao||0)<requiredDao(c.id)) return false;
  return !e.locked && c.id!=='taboo9' && (c.id!=='taboo2'||e.taboo>=6);
}
export function expandedNeedsX(c) { return isPrayer(c) && C[c.id].text.includes('〔祷告X〕'); }
export function beginExpanded(g,c,H,opts={}) {
  const e=state(g);
  if (knightCard(c)) consumeOrders(g,H,c);
  if(C[c.id].ace) e.usedAce=true;
  if (C[c.id].pool) progress(g);
  if (C[c.id].pool==='cloud' && g.initialDeck.includes('cloud16')) changeDao(g,H,1);
  if (C[c.id].pool && C[c.id].type==='随从') c.fromHand=true;
  if(witness(c)) {
    for(const u of named(g,'lamp9')) {u.barrier=true; g.mana=Math.min(g.maxMana,g.mana+1);}
    if(e.prayerDraw) {drawN(g,1,H); g.mana=Math.min(g.maxMana,g.mana+1);}
    if(e.effects.some(x=>x.id==='lamp3' && x.until>g.time)) {g.hero.armor+=100; heal(g,100,H); H.hit(g,100,'精炼与耀升');}
    if(isLamp(c) && c.id==='lamp4') e.playedInmi++;
    if(c.id==='lamp4') e.lastInmi=true;
    for(const w of named(g,'lamp29')) {
      deploy(g,'lamp5',H); w.durability--;
      if(w.durability<=0) leaveExpanded(g,w,H);
    }
    if(c.id==='lamp4') e.inmiSpent++;
    if(e.quest && ++e.questProgress >= (e.quest===3?5:4)) {
      e.questProgress=0;
      if(e.quest===1) {gain(g,'lamp4',H); e.quest=2;}
      else if(e.quest===2) {enqueue(g,'lamp5',{summon:true}); e.quest=3;}
      else {gain(g,'lamp8',H); e.quest=0;}
    }
  }
  if(isPrayer(c) && e.nextFree) e.nextFree=false;
  if(prayerSpell(c)) {
    const x=opts.x||5;
    const delay=Math.max(0,x*MINUTE-(e.prayerAdvance||0));
    const due=Math.max(g.time,g.nextStage+(x-1)*MINUTE-(e.prayerAdvance||0));
    e.delayed.push({card:c,x,due,returnHand:named(g,'prayer23').length>0});
    say(g,H,C[c.id].name+' 祷告 '+x+'，将在费用刷新后结算。');
    const copies=named(g,'prayer10').length+named(g,'prayer35').length+(e.repeatPrayer||0);
    if(e.repeatPrayer) e.repeatPrayer--;
    for(let i=0;i<copies;i++) e.delayed.push({card:H.instance(g,c.id),x,due:due+delay});
  } else if(spellLike(C[c.id])) {
    if(makeChoice(g,c,H)) return;
    enqueue(g,c.id,{resolve:c});
  } else if (knightCard(c)) {
    enqueue(g,c.id,{summon:c,position:opts.position});
  } else deploy(g,c.id,H,c,opts.position);
  flushExpanded(g,H);
}

function getUnit(g,uid) { return g.board.find(c=>c.uid===uid); }
function removeHand(g,c,H) { const i=g.hand.indexOf(c); if(i>=0) {g.hand.splice(i,1); H.discard(g,c);} }
function addMana(g,n) { g.mana=Math.min(g.maxMana,g.mana+n); }
function markAll(g) { for(const c of all(g)) c.witness=true; }
function chooseZone(g,H,action,zone,predicate=()=>true,extra={}) {
  return choose(g,H,action,g[zone].filter(predicate),extra);
}
function resolve(g,id,H,x=5,ctx={}) {
  if(C[id]?.pool) {
    const u=getUnit(g,ctx.enter);
    if(ctx.enter && (!u || u.silenced)) return;
    if (id==='dream176') return mouseEffect(g,kit(H),id,u);
    const handler={dream:dreamEffect,cloud:cloudEffect,sea:seaEffect,mouse:mouseEffect}[C[id].pool];
    return handler(g,kit(H),id,u,ctx.stage);
  }
  const e=state(g);
  switch(id) {
    case 'lamp0': chooseSkill(g,H,getUnit(g,ctx.enter)); break;
    case 'lamp1': drawN(g,2,H); addMana(g,2); gain(g,'lamp4',H); gain(g,'lamp5',H); enqueue(g,'lamp4',{resolve:H.instance(g,'lamp4')}); deploy(g,'lamp5',H); break;
    case 'lamp2': H.hit(g,Math.floor(e.enemyWitness/2)*100,'曙光的静观'); e.witnessUntil=g.time+120000; markAll(g); break;
    case 'lamp3': e.effects.push({id,until:g.time+120000}); break;
    case 'lamp4':
      if(g.board.length) chooseZone(g,H,'inmiTarget','board',c=>C[c.id].type==='随从');
      break;
    case 'lamp5': break;
    case 'lamp6':
      if(all(g).every(witness)) {e.enemyAllWitness=true; e.enemyWitness=e.enemyCards;}
      else {e.witnessAll=true; markAll(g);} break;
    case 'lamp7': e.quest=1; e.questProgress=0; break;
    case 'lamp8': drawN(g,1,H); addMana(g,1); e.prayerDraw=true; break;
    case 'lamp9': gain(g,'lamp4',H); gain(g,'lamp5',H); break;
    case 'lamp10': chooseZone(g,H,'tutorMark','deck'); break;
    case 'lamp11': choose(g,H,'gainLamp',['lamp4','lamp5']); break;
    case 'lamp12': {
      const c=pick(g.hand.filter(c=>!witness(c)),H,g);
      if(c) mark(c,g,H); else gain(g,'lamp5',H); break;
    }
    case 'lamp13': break;
    case 'lamp14': case 'lamp19': case 'lamp24': case 'lamp30': case 'lamp35':
    case 'lamp40': case 'lamp45': case 'lamp50': break;
    case 'lamp15': {
      const cards=[]; for(let i=0;i<2;i++) {const c=H.draw(g); if(c && !witness(c)) c.delta=(c.delta||0)+1; cards.push(c);} break;
    }
    case 'lamp16': break;
    case 'lamp17': chooseZone(g,H,'markHand','hand'); break;
    case 'lamp18': {
      const n=markRandom(g,g.hand,1,H)+markRandom(g,e.enemyHand,1,H);
      for(let i=0;i<n;i++) gain(g,pick(['lamp4','lamp5'],H,g),H);
      if(ctx.enter) {const u=getUnit(g,ctx.enter); if(u) u.atk=Math.max(0,u.atk-100);} break;
    }
    case 'lamp20': choose(g,H,'markTwo',[...g.hand,...g.deck]); break;
    case 'lamp21': break;
    case 'lamp22': H.hit(g,100,'明光门徒'); if(e.enemyWitness || e.enemyAllWitness) H.hit(g,100,'明光门徒'); break;
    case 'lamp23': gain(g,'lamp5',H); markRandom(g,g.hand.filter(c=>!witness(c)),1,H); break;
    case 'lamp25': if(e.playedInmi && e.eggs) deploy(g,'lamp26',H); break;
    case 'lamp26': gain(g,'lamp4',H); break;
    case 'lamp27': gain(g,'lamp4',H); gain(g,'lamp5',H); break;
    case 'lamp28': {
      const n=markRandom(g,g.hand,1,H)+markRandom(g,e.enemyHand,1,H);
      for(let i=0;i<n;i++) H.hit(g,200,'四目之人'); break;
    }
    case 'lamp29': chooseZone(g,H,'markHand','hand'); break;
    case 'lamp31': {
      const n=markRandom(g,g.hand,g.hand.length,H);
      for(let i=0;i<n;i++) H.hit(g,200,'烁光祷文'); break;
    }
    case 'lamp32': for(const c of g.hand) if(!witness(c)) c.delta=(c.delta||0)+1; break;
    case 'lamp33':
      if(e.playedInmi && e.eggs) {addMana(g,1); drawN(g,1,H); const n=markRandom(g,g.hand,1,H)+markRandom(g,e.enemyHand,1,H); H.hit(g,n*100,'先见着');}
      break;
    case 'lamp34': {
      const eggs=named(g,'lamp5').slice(0,2);
      if(eggs.length===2) {for(const u of eggs) leaveExpanded(g,u,H); deploy(g,'lamp26',H);} break;
    }
    case 'lamp36': {
      const spent=g.hand.filter(c=>['lamp4','lamp5'].includes(c.id));
      for(const c of spent) {removeHand(g,c,H); markRandom(g,g.deck,1,H);}
      for(let i=0;i<Math.floor(spent.length/2);i++) drawN(g,1,H);
      break;
    }
    case 'lamp37': break;
    case 'lamp38': {
      const c=pick([...g.deck,...g.discard].filter(c=>C[c.id].ace),H,g);
      if(c) {const zone=g.deck.includes(c)?g.deck:g.discard; zone.splice(zone.indexOf(c),1); g.hand.push(c); onHandExpanded(g,c,H);}
      {const u=getUnit(g,ctx.enter); if(u) {u.atk=0; u.hp=0; leaveExpanded(g,u,H);}}
      break;
    }
    case 'lamp39': {const u=getUnit(g,ctx.enter); if(u) u.durability+=Math.floor([...g.deck,...e.enemyHand].filter(witness).length/6); break;}
    case 'lamp41': {
      const eggs=named(g,'lamp5').slice(0,3);
      for(const u of eggs) {leaveExpanded(g,u,H); deploy(g,'lamp26',H);} break;
    }
    case 'lamp42': gain(g,'lamp5',H); gain(g,'lamp4',H); break;
    case 'lamp43': addMana(g,Math.floor([...g.discard,...e.enemyBoard].filter(witness).length/6)); break;
    case 'lamp44': for(let i=0;i<3;i++) gain(g,'lamp4',H); break;
    case 'lamp46': H.hit(g,e.inmiSpent*100,'照明之秘'); break;
    case 'lamp47': heroDamage(g,all(g).filter(c=>!witness(c)).length*200,H); break;
    case 'lamp48': e.entryTax=true; break;
    case 'lamp49': {const u=getUnit(g,ctx.enter); if(u) u.durability+=Math.floor(e.eggs/6); break;}
    case 'taboo5': H.hit(g,200,'红刃'); if(ctx.mode==='2') {taboo(g,1,H); H.hit(g,200,'红刃');} break;
    case 'taboo6': option(g,H,'dash',[['left','向左'],['right','向右'],['up','向上'],['down','向下']],{mode:ctx.mode}); break;
    case 'taboo7':
      H.hit(g,300,'散华'); taboo(g,1,H);
      option(g,H,'scatterMode',[['1','选择手牌武器 +200 攻击'],['2','随机敌方随从受伤']]); break;
    case 'taboo8':
      if(ctx.mode==='2') {taboo(g,2,H); H.hit(g,200,'乱刃'); e.locked=true;} else H.hit(g,300,'乱刃'); break;
    case 'taboo10':
      e.locked=true;
      if(ctx.mode==='2') {H.hit(g,300,'乱流'); g.hero.armor+=300;}
      else {H.hit(g,100,'乱流'); const u=g.board.find(c=>C[c.id].type==='武器'); if(u) u.atk=(u.atk||0)+200;}
      break;
    case 'prayer0':
      if (!g.rival) H.hit(g,50*(x+1)*(x+2),'崇高祷文');
      else for(let i=0;i<(x+1)*(x+2)/2;i++) H.hitUnit(g,pick([null,...g.rival.board],H,g),100,'崇高祷文');
      break;
    case 'prayer1': e.prayerDiscount=1; e.prayerAdvance=MINUTE; break;
    case 'prayer2': chooseZone(g,H,'balance','deck',c=>isPrayer(c)&&C[c.id].text.includes('〔祷告X〕') &&
      (C[c.id].cost===6 || g.deck.some(d=>d.uid!==c.uid && isPrayer(d) && C[d.id].text.includes('〔祷告X〕') && C[d.id].cost===6-C[c.id].cost))); break;
    case 'prayer3':
      for(const id of g.initialDeck||[]) if(C[id].tribe==='祷文') enqueue(g,id,{freeCard:H.instance(g,id),x:5}); break;
    case 'prayer4':
      for(let i=0;i<x+1;i++) H.hitUnit(g,g.rival && pick([null,...g.rival.board],H,g),100,'纷争祷文');
      break;
    case 'prayer5': case 'prayer25': {
      const pool=[...(g.rival?.board || [])].filter(c=>!c.spellImmune && c.id!=='sea113');
      for(let i=0;i<x && pool.length;i++) {
        const u=pick(pool,H,g);
        pool.splice(pool.indexOf(u),1);
        if(id==='prayer25') H.removeUnit(g.rival,u);
        else {u.silenced=true; u.lifesteal=false; u.barrier=false;}
      }
      break;
    }
    case 'prayer12':
      for (const u of [...(g.rival?.board || g.enemyBoard || [])]) H.hitUnit(g,u,x*100,'战争祷文');
      break;
    case 'prayer27':
      for(let i=0;g.rival && i<Math.ceil(x/2) && g.rival.hand.length;i++) {
        const c=pick(g.rival.hand,H,g);
        g.rival.hand.splice(g.rival.hand.indexOf(c),1);
        g.rival.deck.splice(Math.floor(H.random(g)*(g.rival.deck.length+1)),0,c);
      }
      break;
    case 'prayer6': g.hero.armor+=200*x; break;
    case 'prayer7': returnDiscard(g,x,H); break;
    case 'prayer8': advancePrayers(g,1,H); break;
    case 'prayer14': {
      const pool=(g.initialDeck||[]).filter(id=>isPrayer({id}) && C[id].type==='随从' && C[id].cost===x);
      const id=pick(pool,H,g); if(id) deploy(g,id,H); break;
    }
    case 'prayer9': case 'prayer26': {
      const pool=[...g.deck,...g.discard].filter(c=>isPrayer(c) &&
        C[c.id].cost<=(id==='prayer9'?e.delayed.length:3));
      const n=id==='prayer26'?x:1;
      for(let i=0;i<n && pool.length;i++) {
        const c=pick(pool,H,g); pool.splice(pool.indexOf(c),1);
        const zone=g.deck.includes(c)?g.deck:g.discard; zone.splice(zone.indexOf(c),1);
        enqueue(g,c.id,{freeCard:c,x:3});
      } break;
    }
    case 'prayer10': case 'prayer17':
    case 'prayer24': case 'prayer30':
    case 'prayer33': case 'prayer34': case 'prayer35': break;
    case 'prayer11': heal(g,x*200,H); break;
    case 'prayer15': {
      const n=e.delayed.length; advancePrayers(g,1,H);
      if(e.delayed.length<n) drawN(g,1,H); break;
    }
    case 'prayer20': e.blessing=Math.max(e.blessing,g.time+x*20000); break;
    case 'prayer21':
      for(const u of [...g.board,...(g.rival?.board||[])].filter(u=>C[u.id].type==='随从' && !u.spellImmune && u.id!=='sea113' && !witness(u))) u.atk=Math.max(0,(u.atk??C[u.id].atk??0)-x*100);
      break;
    case 'prayer28': e.repeatPrayer=3; break;
    case 'prayer13': {
      const u=H.instance(g,'prayerFaith',{atk:x*100,hp:x*100}); deploy(g,'prayerFaith',H,u); break;
    }
    case 'prayer16': choose(g,H,'speedPrayers',e.delayed.map(p=>p.card),{minutes:1}); break;
    case 'prayer18': drawN(g,x+1,H); break;
    case 'prayer19': advancePrayers(g,Math.ceil(x/2),H); break;
    case 'prayer22': choose(g,H,'sealPrayer',e.delayed.map(p=>p.card)); break;
    case 'prayer23': e.prayerReturn=true; break;
    case 'prayer29': {
      const c=g.deck.find(isPrayer);
      if(c) {g.deck.splice(g.deck.indexOf(c),1); g.hand.push(c); onHandExpanded(g,c,H);}
      chooseZone(g,H,'castFive','hand',isPrayer); break;
    }
    case 'prayer31': {
      const aces=(g.initialDeck||[]).filter(id=>C[id].ace);
      const id2=pick(aces,H,g); if(id2) enqueue(g,id2,{freeCard:H.instance(g,id2),x:5}); break;
    }
    case 'prayer32':
      for(const p of e.delayed) p.returnHand=true;
      advancePrayers(g,2,H); break;
    default: break;
  }
}
function chooseSkill(g,H,u) {
  if(!u) return;
  const used=u.skills||[];
  option(g,H,'skill',['lamp1','lamp2','lamp3'].filter(id=>!used.includes(id)).map(id=>[id,C[id].name]),{unit:u.uid});
}
export function flushExpanded(g,H) {
  const e=state(g);
  if(e.processing) return;
  e.processing=true;
  let n=0;
  try {
    while(e.tasks.length && !g.pending && g.status==='playing' && n++<150) {
      const task=e.tasks.shift();
      if(task.order) triggerOrder(g,kit(H),task.order);
      else if(task.copyOrder) copyOrder(g,H,task.copyOrder);
      else if(task.summon) deploy(g,task.id,H,typeof task.summon==='object'?task.summon:null,task.position);
      else if(task.equip) deploy(g,task.id,H,task.equip);
      else if(task.freeCard) {
        const c=task.freeCard, d=C[c.id];
        if(d.type!=='法术' && named(g,'lamp37').length && !['lamp5','lamp26'].includes(c.id)) {
          const cost=expandedCost(g,c,d.cost);
          if(g.mana<cost) {H.discard(g,c); continue;}
          g.mana-=cost;
        }
        if(prayerSpell(c)) e.delayed.push({card:c,x:task.x||5,due:Math.max(g.time,g.nextStage+((task.x||5)-1)*MINUTE-e.prayerAdvance)});
        else if(spellLike(d)) enqueue(g,c.id,{resolve:c,x:task.x});
        else deploy(g,c.id,H,c);
      }
      else if(task.schedule) {
        const x=task.x||5;
        e.delayed.push({card:task.schedule,x,due:Math.max(g.time,g.nextStage+(x-1)*MINUTE-e.prayerAdvance)});
      } else {
        resolve(g,task.id,H,task.x||5,task);
        if(task.delayed && isPrayer({id:task.id})) {
          if(task.resolve?.prayerEcho) {
            drawN(g,1,H); returnDiscard(g,1,H,isPrayer);
          }
          if(named(g,'prayer34').length) {
            e.nextFree=true;
            for(const u of named(g,'prayer34')) (u.history||=[]).push(task.resolve);
          }
          for(const u of named(g,'prayer33')) {
            u.hp=(u.hp||0)+100;
            e.delayed.push({card:H.instance(g,task.id,{prayerEcho:true}),x:3,due:g.nextStage+2*MINUTE,echo:true});
          }
          for(const u of named(g,'prayer30')) {
            const key=u.uid; const used=e.stageUsed[key]||0;
            if(used<4 && !task.returnHand) {e.stageUsed[key]=used+1; task.returnHand=true;}
          }
        }
        if(task.resolve && task.returnHand) {g.hand.push(task.resolve); onHandExpanded(g,task.resolve,H);}
        else if(task.resolve && !C[task.id].tribe?.includes('司辰技能')) H.discard(g,task.resolve);
      }
    }
    if(n>=150) {e.tasks=[]; H.log(g,'效果链达到训练保护上限。','warning');}
  } finally {e.processing=false;}
}
export function expandedChoose(g,value,H) {
  const p=g.pending; if(!p || p.kind!=='expanded') return g;
  if(p.action==='prayerX') return H.playTraining({...g,pending:null},p.uid,null,{x:+value});
  g.pending=null;
  const e=state(g), card=all(g).find(c=>c.uid===value);
  switch(p.action) {
    case 'setChoice': {
      const fn=p.effect.startsWith('mouse')?mouseChoice:p.effect.startsWith('cloud')?cloudChoice:
        p.effect.startsWith('sea')?seaChoice:dreamChoice;
      fn(g,kit(H),p,value); break;
    }
    case 'skill': {
      const u=getUnit(g,p.unit); if(u) u.skills=[...(u.skills||[]),value];
      enqueue(g,value,{resolve:H.instance(g,value)}); gain(g,'lamp4',H); gain(g,'lamp5',H); break;
    }
    case 'gainLamp': gain(g,value,H); break;
    case 'inmiTarget': if(card) {if(witness(card)) {card.hp=Math.max(0,(card.hp??C[card.id].hp)- (card.atk??C[card.id].atk??0)); if(!card.hp) leaveExpanded(g,card,H);} else mark(card,g,H);} break;
    case 'tutorMark': if(card) {g.deck.splice(g.deck.indexOf(card),1); card.delta=(card.delta||0)+1; g.hand.push(card); onHandExpanded(g,card,H);} break;
    case 'markHand': if(card && mark(card,g,H)) gain(g,'lamp4',H); break;
    case 'markTwo': {
      if(card) {
        const old=mark(card,g,H), total=(p.total||0)+(old?1:0);
        if(!p.second && choose(g,H,'markTwo',[...g.hand,...g.deck].filter(c=>c.uid!==value),{second:true,total})) break;
        for(let i=0;i<total;i++) deploy(g,'lamp5',H);
      }
      drawN(g,1,H); break;
    }
    case 'tabooMode':
      if(p.card.id==='taboo4') {
        if(value==='1') {taboo(g,-2,H); p.card.atk=(p.card.atk||200)+100;}
        else {p.card.lifesteal=true; p.card.durability=4; g.hero.armor=0;}
        deploy(g,p.card.id,H,p.card);
      } else enqueue(g,p.card.id,{resolve:p.card,mode:value});
      break;
    case 'tabooHandMode':
      if(value==='1') {taboo(g,-2,H); p.card.atk=(p.card.atk||200)+100;}
      else {p.card.lifesteal=true; p.card.durability=4; g.hero.armor=0;}
      break;
    case 'scatterMode':
      if(value==='1') chooseZone(g,H,'weaponBuff','hand',c=>C[c.id].type==='武器');
      break;
    case 'weaponBuff': if(card) card.atk=(card.atk||C[card.id].atk||0)+200; break;
    case 'dash': {
      if(p.mode==='2') taboo(g,1,H);
      const f=g.field.hero, d={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[value];
      if(d) {f.x=Math.max(25,Math.min(FIELD_WIDTH-25,f.x+d[0]*50)); f.y=Math.max(25,Math.min(FIELD_HEIGHT-25,f.y+d[1]*50));} break;
    }
    case 'balance':
      if(card) {
        const selected=[card]; let remaining=6-C[card.id].cost;
        while(remaining>0) {const c=g.deck.find(c=>isPrayer(c)&&C[c.id].cost===remaining&&!selected.includes(c)&&C[c.id].text.includes('〔祷告X〕')); if(!c) break; selected.push(c); remaining=0;}
        if(remaining===0) {for(const c of selected) {g.deck.splice(g.deck.indexOf(c),1); enqueue(g,c.id,{schedule:c,x:5});} advancePrayers(g,3,H);}
        else {g.pending=null; H.log(g,'牌库中无法组成合计 6 费的祷文。','warning');}
      } break;
    case 'speedPrayers': {
      const task=e.delayed.find(d=>d.card.uid===value); if(task) task.due-=MINUTE; drainDue(g,H); break;
    }
    case 'sealPrayer': {
      const task=e.delayed.find(d=>d.card.uid===value); if(task) enqueue(g,task.card.id,{schedule:H.instance(g,task.card.id),x:5});
      advancePrayers(g,1,H); break;
    }
    case 'castFive': if(card && isPrayer(card)) {
      const i=g.hand.indexOf(card); if(i>=0) g.hand.splice(i,1);
      enqueue(g,card.id,{freeCard:card,x:5});
    } break;
    default: break;
  }
  flushExpanded(g,H); return g;
}

export function expandedNext(g) {
  if(!g.ext) return Infinity;
  return Math.min(Infinity,...g.ext.delayed.map(p=>p.due),...g.board.map(c=>c.expires??Infinity));
}
export function tickExpanded(g,H) {
  if(!g.ext) return;
  for(const u of [...g.board]) if(u.expires!=null && u.expires<=g.time) leaveExpanded(g,u,H);
  const e=state(g);
  if(e.playedInmi && e.eggs && !e.glassAwakened) {
    e.glassAwakened=true;
    for(const zone of [g.deck,g.discard]) {
      const c=zone.find(c=>c.id==='lamp45');
      if(c) {zone.splice(zone.indexOf(c),1); g.hand.push(c); onHandExpanded(g,c,H);}
    }
    for(const c of [...g.hand].filter(c=>c.id==='lamp45')) onHandExpanded(g,c,H);
  }
  drainDue(g,H); flushExpanded(g,H);
}
export function stageExpanded(g,H) {
  if(!g.ext) return;
  const e=state(g);
  e.locked=false; e.stageUsed={};
  if (g.progress) {
    const p=g.progress;
    p.lastHit=!!p.hit; p.hit=false;
    if (p.nextDao) { changeDao(g,H,p.nextDao); p.nextDao=0; }
    dreamStage(g,kit(H));
  }
  if(tabooActive(g)) {
    if(g.hero.hp!==2000) taboo(g,1,H);
    if(g.hero.hp<=1500) taboo(g,1,H);
    if(g.hero.hp<=1000) taboo(g,1,H);
  }
  if(g.status!=='playing') return;
  for(const u of [...g.board]) {
    if (['cloud105','cloud140','cloud145','cloud160','dream46','dream117'].includes(u.id))
      enqueue(g,u.id,{enter:u.uid,stage:true});
    switch(u.id) {
      case 'lamp0': if(!g.pending) chooseSkill(g,H,u); break;
      case 'lamp11': enqueue(g,'lamp11',{enter:u.uid}); u.hp-=100; break;
      case 'lamp16': u.hp-=300; break;
      case 'lamp17': if(!witness(u)) {u.atk=Math.max(0,u.atk-100);u.hp-=100;} gain(g,'lamp4',H); break;
      case 'lamp21': break;
      case 'lamp27': if(e.lastInmi && e.lastEgg) deploy(g,'lamp26',H); break;
      case 'lamp28': enqueue(g,'lamp28',{enter:u.uid}); if(!witness(u)) {u.hp-=200;heroDamage(g,200,H);} break;
      case 'lamp32': break;
      case 'lamp39': addMana(g,2); u.durability--; break;
      case 'lamp43': gain(g,'lamp4',H); gain(g,'lamp5',H); break;
      case 'lamp44': {
        const cards=g.hand.filter(c=>c.id==='lamp4').slice(0,3);
        if(cards.length===3) cards.forEach(c=>removeHand(g,c,H)); else u.durability--;
        deploy(g,'lamp26',H); break;
      }
      case 'lamp34': {
        const c=pick(g.hand,H,g); if(c && !witness(c)) c.delta=(c.delta||0)+1;
        const n=named(g,'lamp26').length; drawN(g,n,H); addMana(g,n); if(!n) u.durability=0; break;
      }
      case 'prayer23': advancePrayers(g,1,H); break;
      case 'prayer24': advancePrayers(g,2,H); break;
      case 'prayer34': e.nextFree=true; break;
    }
    if((u.hp!=null && u.hp<=0)||(u.durability!=null && u.durability<=0)) leaveExpanded(g,u,H);
  }
  e.lastInmi=false; e.lastEgg=false;
  drainDue(g,H); flushExpanded(g,H);
}
export function attackExpanded(g,u,H) {
  if(!g.ext) return;
  if(u.id==='taboo3') {
    if(!u.firstStrike) {state(g).noDeathUntil=g.time+120000; u.firstStrike=true;}
    H.hit(g,100,'阡');
  }
  if(u.id==='taboo2') state(g).discardTax=true;
  if(u.lifesteal) heal(g,u.atk||0,H);
  if(C[u.id].type==='武器' && u.durability!=null) {
    u.durability--; if(u.durability<=0) leaveExpanded(g,u,H);
  }
}
// Training has a passive opponent. These events exercise reactive cards explicitly.
export function enemyTestExpanded(g,event,H) {
  reactToCard(g,event,H);
  return g;
}
export function reactToCard(g,event,H) {
  const e=state(g);
  const tagged=!!event.witness;
  e.enemyCards++; if(tagged) e.enemyWitness++;
  let cancelled=false;
  if(e.counter==='counter') {
    cancelled=true; e.counter=null;
    const weapon=g.board.find(c=>['taboo0','taboo1'].includes(c.id));
    if(weapon && --weapon.durability<=0) leaveExpanded(g,weapon,H);
  }
  const kill=g.hand.find(c=>c.id==='taboo9');
  if(!cancelled && kill && event.type==='法术' && g.mana>=2) {
    g.mana-=2; taboo(g,event.ace?4:2,H); removeHand(g,kill,H); cancelled=true;
  }
  for(const u of [...g.board]) {
    if(cancelled) break;
    if(u.silenced) continue;
    if((u.id==='lamp14'||u.id==='lamp19'||u.id==='lamp30'||u.id==='lamp35'||u.id==='lamp40'||u.id==='lamp50') && tagged) {
      if(u.id==='lamp19'||u.id==='lamp30'||u.id==='lamp35') cancelled=true;
      if(u.id==='lamp30') {deploy(g,'lamp5',H);deploy(g,'lamp5',H);}
      if(u.id==='lamp40' && e.enemyWitness%6===0) cancelled=true;
      if(u.id==='lamp50' && e.enemyCards%3===0) cancelled=true;
      if(cancelled) leaveExpanded(g,u,H);
    }
    if(u.id==='lamp21' && tagged) {addMana(g,1);u.hp-=200;g.hero.armor+=200;}
    if(u.id==='lamp9' && tagged) g.mana=Math.max(0,g.mana-1);
    if(u.id==='taboo11' && event.type==='随从') {u.hp-=100; H.hit(g,0,'血飞沫'); cancelled=true;}
    if(u.hp!=null && u.hp<=0) leaveExpanded(g,u,H);
  }
  if (!g.duel || cancelled) say(g,H,(g.duel?'敌方':'模拟敌方')+event.type+'：'+(cancelled?'已反制或移除':'事件已处理'));
  flushExpanded(g,H); return cancelled;
}
export function activateExpanded(g,uid,H) {
  const u=getUnit(g,uid); if(!u) return g;
  const cost=activationCost(u);
  if(cost==null || g.mana<cost || state(g).locked || u.activatedAt===g.stage) return g;
  u.activatedAt=g.stage;
  g.mana-=cost;
  if (u.id==='dream188') buff(g,u,200);
  else if (u.id==='dream263') { u.discount=0; damageAll(g,kit(H),200,u.id); flushExpanded(g,H); }
  else if(u.id==='taboo11') {taboo(g,1,H); H.hit(g,300,'血飞沫');}
  else {state(g).counter='counter'; say(g,H,'已准备反制敌方下一张卡牌。');}
  return g;
}
