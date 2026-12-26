import { CARD_BY_ID as C } from './cards.js';
import { active, buff, cloud, damage, damageAll, damageRandom, minion, progress, prompt, targets } from './mechanics.js';

export const usesDao = u => cloud(u) && /消耗|获得\d+层道/.test(C[u.id].text);
export function changeDao(g,H,amount) {
  const p=progress(g);
  if (!amount || p.dao+amount<0) return false;
  p.dao+=amount;
  H.log(g,'道 '+(amount>0?'+':'')+amount+' · 当前 '+p.dao,'effect');
  for (const c of [...g.deck,...g.hand].filter(c=>c.id==='cloud111')) {
    c.daoProgress=Math.min(20,(c.daoProgress||0)+Math.abs(amount));
  }
  if (p.quest!=null && p.quest<10) {
    p.quest=Math.min(10,p.quest+Math.abs(amount));
    if (p.quest===10) H.addHand(g,'cloud30');
  }
  if (amount<0) {
    for (const u of active(g,'cloud95')) {
      const n=(u.spent||0)-amount;
      buff(g,u,100*Math.floor(n/5));
      u.spent=n%5;
    }
    if (p.thunder!=null) {
      g.hero.armor+=200*(Math.floor((p.thunder-amount)/5)-Math.floor(p.thunder/5));
      p.thunder-=amount;
    }
  }
  return true;
}
export function cloudEffect(g,H,id,u,stage) {
  const p=progress(g);
  if (stage) {
    if (id==='cloud105' && changeDao(g,H,-3)) H.draw(g);
    if (id==='cloud140') changeDao(g,H,4);
    if (id==='cloud145') prompt(g,'讲道场 · 选择获得 +100/+100 的随从',id,g.board.filter(cloud));
    if (id==='cloud160' && changeDao(g,H,-5)) buff(g,u,200);
    return;
  }
  switch (id) {
    case 'cloud16': changeDao(g,H,5); break;
    case 'cloud26': p.quest=0; break;
    case 'cloud30': p.thunder??=0; break;
    case 'cloud37':
      if (p.dao>=10) prompt(g,'符天岳 · 选择消耗的道',id,
        Array.from({length:1+Math.min(20,p.dao)},(_,i)=>[String(i),i?'消耗 '+i+' 层 · 自身 +'+100*Math.floor(i/5)+(i===20?' · 法术无效':''):'不消耗']),{unit:u.uid});
      break;
    case 'cloud54': {
      const c=H.draw(g);
      if (c && minion(c) && /群星会|青云/.test(C[c.id].tribe)) c.extraHp=(c.extraHp||0)+100;
      break;
    }
    case 'cloud61':
      if (p.dao>=5 && changeDao(g,H,-2)) H.enqueue(g,id,{summon:H.instance(g,id,{skipEnter:true})});
      break;
    case 'cloud69': p.nextDao+=4; break;
    case 'cloud74':
      if (changeDao(g,H,-5)) damageAll(g,H,300,id,t=>t.id && minion(t));
      break;
    case 'cloud80': changeDao(g,H,3); break;
    case 'cloud85': H.draw(g); p.nextDao+=2; break;
    case 'cloud90': if (p.dao>=10 && changeDao(g,H,-5)) H.enqueue(g,id,{summon:true}); break;
    case 'cloud105': H.heal(g,200,H); break;
    case 'cloud116': if (changeDao(g,H,-4)) H.draw(g); break;
    case 'cloud121': if (p.dao>=10 && changeDao(g,H,-5)) buff(g,u,300); break;
    case 'cloud126': {
      if (!changeDao(g,H,-3)) break;
      const list=targets(g).filter(t=>!t.spellUntargetable && !t.spellImmune && t.id!=='sea113');
      if (list.length===1) damage(g,H,g.dummy,200,id);
      else prompt(g,'试验法术 · 选择伤害目标',id,list.map(t=>t.id?t:['hero','敌方主战者']));
      break;
    }
    case 'cloud131': if (changeDao(g,H,-3)) { H.draw(g); if (g.status==='playing') H.draw(g); } break;
    case 'cloud150': if (changeDao(g,H,-3)) g.hero.armor+=400; break;
    case 'cloud155':
      if (g.discard.length && changeDao(g,H,-5)) prompt(g,'寄宿的赶尸人 · 将一张弃牌加入手牌',id,g.discard);
      break;
    case 'cloud160': for(let i=0;i<2;i++) H.enqueue(g,'cloud95',{summon:true}); break;
  }
}
export function cloudChoice(g,H,p,value) {
  const u=g.board.find(u=>u.uid===p.unit);
  if (p.effect==='cloud37' && u && changeDao(g,H,-Number(value))) {
    buff(g,u,100*Math.floor(value/5));
    const bonus=100*Math.floor(value/10);
    progress(g).master+=bonus;
    for (const v of g.board.filter(usesDao)) buff(g,v,bonus);
    if (+value===20) u.spellImmune=true;
  }
  if (p.effect==='cloud145') buff(g,g.board.find(v=>v.uid===value),100);
  if (p.effect==='cloud155') {
    const i=g.discard.findIndex(v=>v.uid===value);
    if (i>=0) {
      const [c]=g.discard.splice(i,1);
      H.addHand(g,c.id,{discount:c.discount});
    }
  }
  if (p.effect==='cloud126') {
    const target=targets(g).find(t=>value==='hero'?t===g.dummy:t.uid===value);
    damage(g,H,target,200,p.effect);
    if (target?.id && minion(target) && target.hp<=0) damageRandom(g,H,300,p.effect);
  }
}
