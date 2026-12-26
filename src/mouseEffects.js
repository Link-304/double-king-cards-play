import { CARD_BY_ID as C } from './cards.js';
import { active, buff, damageAll, drawMatch, enemies, minion, pick, progress, prompt } from './mechanics.js';
import { ATTACK_RANGE, distance, FIELD_HEIGHT, FIELD_WIDTH } from './battleField.js';

export const knightCard = c => C[c.id].tribe?.split('/').includes('鼠族骑士');
export const knight = c => minion(c) && knightCard(c);
export const orderLabels = {
  draw:'抽 1 张牌', trooper:'召唤奇兵', shield:'随机强化', thrower:'召唤投喵手',
  haste:'移速 +10%', ace:'抽鼠族王牌', dragon:'敌方全体 −100',
};
const orders = g => progress(g).mouse ||= {queue:[],history:[],triggered:0,entered:0};
const roster = g => g.board.filter(knight);
function issue(g,H,key) {
  orders(g).queue.push(key);
  H.log(g,'获得传令 · '+orderLabels[key],'effect');
}

// End next to the opposing leader, staying in bounds even at the edge.
// A hero guard prevents the hit if it cannot be reached from the landing point.
function rush(g,H,source) {
  const u=pick(g,H,roster(g));
  if (!u?.pos) return;
  const to=g.field.opponent;
  const angle=Math.atan2(u.pos.y-to.y,u.pos.x-to.x);
  for (let i=0;i<8;i++) {
    const a=angle+i*Math.PI/4;
    const x=to.x+52*Math.cos(a), y=to.y+52*Math.sin(a);
    if (x>=25 && y>=25 && x<=FIELD_WIDTH-25 && y<=FIELD_HEIGHT-25) {
      u.pos={x,y};
      u.moving=true;
      u.stoppedAt=g.time;
      break;
    }
  }
  H.log(g,source+' · '+C[u.id].name+'突进','effect');
  if (!u.atk || distance(u.pos,to)>ATTACK_RANGE) return;
  const guards=enemies(g).filter(c=>minion(c) && !c.silenced && C[c.id].text.includes('主战者守护'));
  const guard=guards.find(c=>c.pos && distance(u.pos,c.pos)<=ATTACK_RANGE);
  if (!guards.length || guard) H.startAttack(g,u,guard||g.dummy);
  else H.log(g,'主战者守护阻止了本次攻击。');
}
export function mouseEnter(g,H,u) {
  if (!knight(u)) return;
  orders(g).entered++;
  if (u.id==='mouseCaptain' && !u.silenced) {
    u.barrier=true;
    u.recruits=0;
  }
  for (const leader of active(g,'mouseCaptain')) {
    if (leader===u || leader.recruits>=3) continue;
    if (++leader.recruits===3) {
      for (const v of roster(g)) buff(g,v,100);
      H.log(g,'风信子响应 · 全体鼠族骑士 +100/+100','effect');
    }
  }
  for (const v of active(g,'mouseShield')) if (v!==u) issue(g,H,'shield');
}
export function swordAttack(g,H,u) {
  if (u.swordStage!==g.stage) {
    u.swordStage=g.stage;
    u.swordOrders=0;
  }
  if (u.swordOrders<2) {
    u.swordOrders++;
    issue(g,H,'draw');
  }
}

// Snapshot the old queue. Orders produced by summons, attacks or the played
// card belong to the next play and must never join the current batch.
export function consumeOrders(g,H,card,dragonOnly=false) {
  const m=g.progress?.mouse;
  if (!m?.queue.length) return;
  const batch=dragonOnly ? m.queue.filter(k=>k==='dragon') : m.queue;
  m.queue=dragonOnly ? m.queue.filter(k=>k!=='dragon') : [];
  for (const key of batch) H.enqueue(g,card.id,{order:key});
  if (card.id==='mouseEgg' && batch.length) H.enqueue(g,card.id,{copyOrder:batch});
}
export function triggerOrder(g,H,key) {
  const m=orders(g);
  m.triggered++;
  if (!m.history.includes(key)) m.history.push(key);
  H.log(g,'传令 #'+m.triggered+' · '+orderLabels[key],'effect');
  for (const c of g.hand) if (c.id==='mouseCharge') c.delta=Math.max(-C[c.id].cost,(c.delta||0)-1);
  switch (key) {
    case 'draw': H.draw(g); break;
    case 'trooper': H.deploy(g,'mouseTrooper',H,H.instance(g,'mouseTrooper',{atk:0})); break;
    case 'shield': buff(g,pick(g,H,roster(g)),100); break;
    case 'thrower':
      // Complete the throw before the next order. This summon is not a hand play.
      H.deploy(g,'mouseThrower',H,H.instance(g,'mouseThrower',{skipEnter:true}));
      rush(g,H,'投掷');
      break;
    case 'haste': for (const v of roster(g)) v.speedBonus=(v.speedBonus||0)+10; break;
    case 'ace': drawMatch(g,H,c=>knightCard(c) && C[c.id].ace); break;
    case 'dragon': damageAll(g,H,100,'dream176'); break;
  }
  if (m.charge && g.status==='playing') rush(g,H,'刺刀冲锋');
}
export function copyOrder(g,H,keys) {
  issue(g,H,pick(g,H,keys));
}
export function mouseEffect(g,H,id,u) {
  const m=orders(g);
  switch (id) {
    case 'mouseCaptain':
      if (u.fromHand) for (let i=0;i<2;i++) {
        const card=drawMatch(g,H,c=>knightCard(c) && C[c.id].cost<=2);
        if (card) card.freeStage=g.stage;
      }
      break;
    case 'mouseCharge': m.charge=true; break;
    case 'mouseScout': if (u.fromHand) issue(g,H,'draw'); break;
    case 'mouseTrooper': if (u.fromHand) issue(g,H,'trooper'); break;
    case 'mouseThrower':
      rush(g,H,'投掷');
      if (u.fromHand && g.board.filter(minion).every(knight)) issue(g,H,'thrower');
      break;
    case 'mouseTwins':
      if (u.fromHand) {
        H.deploy(g,id,H);
        issue(g,H,'haste');
      }
      break;
    case 'mouseAid': {
      const candidates=roster(g);
      if (!candidates.length) break;
      prompt(g,'鼠群“吱”援 · 选择要消灭的鼠族骑士',id,candidates.map((c,i)=>
        [c.uid,(i+1)+'. '+C[c.id].name+' · '+c.atk+'/'+c.hp+(c.barrier?' · 屏障':'')]));
      break;
    }
    case 'mouseRally':
      for (const v of g.board.filter(minion)) buff(g,v,100);
      if (!prompt(g,'鼠群，聚集起来吧 · 选择一条传令再次触发',id,
        m.history.map(key=>[key,orderLabels[key]]))) H.log(g,'本局还没有触发过传令。');
      break;
    case 'dream176': issue(g,H,'dragon'); break;
  }
}
export function mouseChoice(g,H,p,value) {
  if (p.effect==='mouseAid') {
    const u=roster(g).find(v=>v.uid===value);
    if (!u) return;
    H.removeUnit(g,u);
    drawMatch(g,H,knight);
    if (orders(g).entered>=3) issue(g,H,'ace');
  } else if (p.effect==='mouseRally' && orders(g).history.includes(value)) {
    triggerOrder(g,H,value);
  }
}
