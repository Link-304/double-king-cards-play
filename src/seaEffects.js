import { CARD_BY_ID as C } from './cards.js';
import { distance, FIELD_WIDTH, FIELD_HEIGHT } from './battleField.js';
import { active, buff, crew, damage, drawMatch, fieldUnits, isSite, minion, pick,
  progress, prompt, revive, take, targets, totalWounds, wound, wounds, woundsLocked } from './mechanics.js';

const officer = c => !!c.id && minion(c) && /亚哈|以实玛利/.test(C[c.id].name);
const whale = g => fieldUnits(g).find(c=>c.id==='sea113');
const affected = g => targets(g).filter(t=>t.id!=='sea113');
export function seaHand(g,H,c) {
  const p=progress(g);
  if (c.id==='sea77') H.addHand(g,'sea86');
  if (c.id==='sea92') H.addHand(g,'sea101');
  if (c.id==='sea86') p.coat??=0;
  if (c.id==='sea101') {
    p.whale??=0; p.scene='ocean';
    if (g.rival) progress(g.rival).scene='ocean';
  }
}
// Damage and attack checks are separate. Remaining scars cannot be spent or removed.
export function woundDamage(g,H,t,amount,attack) {
  const n=wounds(t);
  if (!n) return amount;
  if (t.moving) {
    amount+=100*n;
    for (const owner of [g,g.rival].filter(Boolean)) {
      progress(owner).triggers++;
      for (const u of active(owner,'sea77')) buff(owner,u,100,0);
      for (const c of owner.hand.filter(c=>c.id==='sea133')) {
        take(owner,H,c);
        H.draw(owner);
      }
      for (const ship of active(owner,'sea196')) buff(owner,pick(owner,H,owner.board.filter(crew)),100,0);
    }
    H.log(g,'裂伤 '+n+' 层 · 移动伤害 +'+100*n,'damage');
  }
  if (attack && n>3 && !woundsLocked(g)) t.wounds=Math.max(0,(t.wounds||0)-5);
  return amount;
}
export function spendWounds(g,cost) {
  let left=cost;
  for(const t of fieldUnits(g)) {
    const n=Math.min(left,t.wounds||0);
    if(n) { left-=n; t.wounds-=n; }
    if(!left) break;
  }
  delete g.progress.payStage;
}
function pull(g,H,u,t,n,knock=false) {
  if (!t || !u.pos || t.id==='sea113' || t.unstoppable || t.effectImmune) return;
  const point=t===g.dummy ? g.field.opponent : t.pos;
  if (!point) return;
  const sign=u.pos.x>FIELD_WIDTH/2?-1:1;
  const move=dx=>{
    if (isSite(t)) return;
    point.x=Math.max(25,Math.min(FIELD_WIDTH-25,u.pos.x+sign*dx));
    point.y=Math.max(25,Math.min(FIELD_HEIGHT-25,u.pos.y));
    if (t===g.dummy && g.rival) g.rival.field.hero={x:point.x,y:point.y};
    t.moving=true;
    t.stoppedAt=g.time;
  };
  move(48);
  if (n) damage(g,H,t,n,u.id);
  else if (u.atk>0) H.startAttack(g,u,t);
  if (knock) move(205);
}
function summonWhale(g,H) {
  const w=whale(g);
  if (w) {
    // Refreshing a whale cannot skip an attack already in progress or its cooldown.
    w.hp=w.maxHp=w.atk=1000;
    w.silenced=false;
  } else if (!g.ext?.tasks.some(t=>t.id==='sea113' && t.summon)) {
    H.enqueue(g,'sea113',{summon:true});
  }
}
export function seaEnter(g,H,u) {
  if (!minion(u)) return;
  for(const ship of active(g.rival,'sea204')) wound(u);
  for(const ship of active(g,'sea204')) pull(g,H,u,pick(g,H,affected(g).filter(t=>!t.id || minion(t))),0);
  if (C[u.id].neutral) return;
  const p=progress(g);
  const firstWhale=p.ahab===4;
  if (p.ahab!=null && p.ahab<5) p.ahab++;
  if (firstWhale) {
    H.log(g,'亚哈 · 己方随从入场 5 次，苍白嘶鸣。','effect');
    summonWhale(g,H);
  }
  if (!crew(u)) return;
  p.crew++;
  if (u.id==='sea77') buff(g,u,p.triggers*100,0);
  if (p.coat!=null && ++p.coat===4) {
    p.coat=0;
    for(const t of affected(g)) {
      if (wounds(t)) {
        if (!woundsLocked(g)) t.wounds=Math.max(0,(t.wounds||0)-2);
        t.scar=true;
      }
      t.hp=Math.max(0,(t.hp??C[t.id].hp)-100);
      if (t.hp===0) {
        if (t===g.dummy) H.finish(g,'win');
        else if (g.rival) H.removeUnit(g.rival,t);
        else H.removeEnemy(g,t);
      }
    }
  }
  if (p.whale!=null && ++p.whale===5) {
    p.whale=0;
    if (!firstWhale) summonWhale(g,H);
  }
}
export function seaLeave(g,H,u,died) {
  if (u.wasWounded && active(g.rival,'sea222').length) H.enqueue(g,'sea230',{summon:true});
  if (u.silenced) return;
  const count=totalWounds(targets(g));
  if (died && u.id==='sea143' && count>=3) for(const v of g.board.filter(crew)) buff(g,v,100,0);
  if (died && u.id==='sea151') {
    drawMatch(g,H,crew);
    if (count<5) H.enqueue(g,u.id,{summon:H.instance(g,u.id,{silenced:true})});
  }
  if (u.id==='sea230') { wound(g.hero); wound(g.dummy); }
}
export function seaStage(g,H) {
  for(const c of g.deck.filter(c=>c.id==='sea222')) {
    const list=fieldUnits(g);
    if(totalWounds(list)<=8) break;
    take(g,H,c);
    if (!woundsLocked(g)) for(const t of list) if(t.wounds) t.wounds--;
  }
}
export function seaEffect(g,H,id,u) {
  const p=progress(g);
  const list=affected(g);
  const count=()=>totalWounds(list);
  switch(id) {
    case 'sea77':
      for(const t of list) if (wounds(t)) wound(t,wounds(t));
      if(count()>7) for (const v of g.board.filter(minion)) v.spellUntargetable=true;
      break;
    case 'sea92': for(const t of list.filter(t=>!t.id || minion(t))) pull(g,H,u,t,300,true); break;
    case 'sea126': {
      const t=pick(g,H,list);
      wound(t,wounds(t)?1:2); break;
    }
    case 'sea143': drawMatch(g,H,officer); break;
    case 'sea158':
      for(const t of list) if(wounds(t)) wound(t);
      if (count()>=3) prompt(g,'斯塔巴克 · 从弃牌堆召唤随从',id,
        g.discard.filter(c=>minion(c) && !C[c.id].ace && C[c.id].cost<count()));
      break;
    case 'sea165': {
      for(const c of g.hand) if(C[c.id].tribe==='卡律布狄斯之腹') wound(pick(g,H,list));
      if (count()>=5) {
        const copy=pick(g,H,g.initialDeck.filter(key=>C[key].tribe==='卡律布狄斯之腹'));
        if(copy) H.addHand(g,copy);
      }
      break;
    }
    case 'sea174':
      for(let i=0;i<2 && list.length;i++) wound(list.splice(Math.floor(H.random(g)*list.length),1)[0]);
      if (totalWounds(targets(g))>=3) revive(g,H,c=>crew(c) && C[c.id].cost<=3);
      break;
    case 'sea181': if (whale(g) || fieldUnits(g).some(officer)) p.payStage=g.stage; break;
    case 'sea188':
      for(const t of list) if(!t.spellImmune) wound(t,2);
      if(count()>=8 && whale(g)) prompt(g,'沸腾之血与流金之油 · 选择入场随从',id,[...g.hand,...g.discard].filter(officer));
      break;
    case 'sea214': {
      const dist=t=>distance(u.pos,t.pos||g.field.opponent);
      for (const t of list.sort((a,b)=>dist(b)-dist(a)).slice(0,whale(g)?2:1)) pull(g,H,u,t,200);
      break;
    }
  }
}
export function seaChoice(g,H,p,value) {
  take(g,H,[...g.hand,...g.discard].find(c=>c.uid===value));
}
