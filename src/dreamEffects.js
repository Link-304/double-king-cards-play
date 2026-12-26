import { CARDS, CARD_BY_ID as C } from './cards.js';
import { active, buff, damage, damageAll, damageRandom, drawMatch, dream, enemies, minion,
  pick, progress, prompt, revive, take } from './mechanics.js';

const cheap = max => c => dream(c) && C[c.id].cost<=max;
const zones = g => [...g.deck,...g.hand,...g.discard];
function summonSnow(g,H) {
  if (g.rival) H.deploy(g.rival,'dream276',H);
  else {
    // The passive training opponent only owns the targets we create for it.
    (g.enemyBoard ||= []).push(H.instance(g,'dream276',{hp:200,atk:0,pos:{...g.field.opponent}}));
  }
}
export function dreamStage(g,H) {
  const p=progress(g);
  for(let i=0;i<p.babies;i++) H.enqueue(g,'dream46',{summon:true});
  for(let i=0;i<p.snow;i++) summonSnow(g,H);
  if (p.revived>=10 && !p.banquet && take(g,H,zones(g).find(c=>c.id==='dream232'))) p.banquet=true;
}
export function dreamEnter(g,H,u) {
  const p=progress(g);
  if (dream(u)) {
    if (u.fromDiscard) {
      p.revived++;
      if (p.echo) damageRandom(g,H,200,'dream25');
    }
    const orders=p.commands;
    p.commands=0;
    for(let i=0;i<orders;i++) damageAll(g,H,100,'dream176');
    for (const chess of active(g,'dream239')) if (chess!==u) {
      damageRandom(g,H,200,chess.id);
      H.removeUnit(g,chess);
    }
    if (u.id==='dream46') for (const c of g.discard.filter(c=>c.id==='dream220')) take(g,H,c);
  }
  const d=C[u.id];
  if (d.cost>=3 && (dream(u) || d.type==='阵地' && d.tribe.includes('荒狂之地'))) {
    for (const c of g.discard.filter(c=>c.id==='dream256')) take(g,H,c);
  }
  if (d.generated && /幻龙|天气/.test(d.tribe)) for (const v of active(g,'dream214')) buff(g,v,100,0);
  if (minion(u)) {
    const bonus=active(g,'dream128').length*100;
    if (bonus) buff(g,u,bonus);
    if (u.id==='dream128' && !u.silenced) for (const v of g.board.filter(minion)) if (v!==u) buff(g,v,100);
  }
}
export function dreamLeave(g,H,u,died) {
  if (!minion(u)) return;
  if (dream(u) && ++progress(g).departed===10) take(g,H,zones(g).find(c=>c.id==='dream15'));
  for (const owner of [g,g.rival].filter(Boolean)) {
    if (died && /幻龙|植物/.test(C[u.id].tribe)) {
      for (const c of [...owner.hand,...owner.discard].filter(c=>c.id==='dream263')) c.discount=Math.min(4,(c.discount||0)+1);
    }
    for (const v of active(owner,'dream282')) revive(owner,H,c=>dream(c) && C[c.id].cost===C[u.id].cost);
  }
  if (u.silenced) return;
  if (u.drawOnLeave) H.draw(g);
  switch(u.id) {
    case 'dream46': if (died) revive(g,H,c=>cheap(3)(c) && c.id!=='dream54'); break;
    case 'dream54': H.enqueue(g,'dream46',{summon:true}); break;
    case 'dream128':
      for(const v of g.board.filter(minion)) {
        buff(g,v,-100);
        if (v.hp<=0) H.removeUnit(g,v);
      }
      break;
    case 'dream140': damageRandom(g,H,200,u.id,2); break;
    case 'dream245': if (died) revive(g,H,c=>minion(c) && C[c.id].cost<=3,{atk:0,hp:300}); break;
    case 'dream276': if (died && g.rival) revive(g.rival,H,cheap(3)); break;
  }
}
function discardHand(g,H,c) {
  if (!c || !g.hand.includes(c)) return;
  g.hand.splice(g.hand.indexOf(c),1);
  H.discard(g,c);
}
function friendly(g,exclude) {
  const list=[['hero','己方主战者'],...g.board.filter(c=>C[c.id].hp!=null)];
  return list.filter(c=>(c.uid||c[0])!==exclude);
}
function gold(g,u,n) {
  prompt(g,'旅行的金龙 · 第 '+n+' 次抉择','dream164',[['atk','攻击 +200'],['hp','生命 +200']],{unit:u.uid,n});
}
export function dreamEffect(g,H,id,u,stage) {
  const p=progress(g);
  if (stage) {
    if (id==='dream46' && !u.skipEnter) H.removeUnit(g,u);
    if (id==='dream117') revive(g,H,cheap(4));
    return;
  }
  switch(id) {
    case 'dream15': for(let i=0;i<2;i++) revive(g,H,cheap(5)); break;
    case 'dream25': p.echo=true; break;
    case 'dream31': p.babies++; H.enqueue(g,'dream46',{summon:true}); break;
    case 'dream38': prompt(g,'幻造之笔 · 选择创造的幻龙',id,
      CARDS.filter(c=>dream(c) && !c.generated).map(c=>[c.id,c.name+' · '+c.cost+' 费'])); break;
    case 'dream60': if (u.fromHand) revive(g,H,cheap(2)); break;
    case 'dream66': H.draw(g); break;
    case 'dream72': revive(g,H,cheap(p.departed>=5?5:3)); break;
    case 'dream77':
      if (g.board.some(c=>minion(c) && c!==u)) H.enqueue(g,id,{summon:H.instance(g,id,{skipEnter:true})});
      break;
    case 'dream83': if (!prompt(g,'迷糊的管理龙 · 弃一张手牌后抽牌',id,g.hand)) H.draw(g); break;
    case 'dream89': H.enqueue(g,'dream46',{summon:true}); break;
    case 'dream95': {
      const list=g.board.filter(dream);
      for (const c of list) buff(g,c,100);
      if (list.length>=5) for(let i=0;i<2;i++) buff(g,list.splice(Math.floor(H.random(g)*list.length),1)[0],100);
      break;
    }
    case 'dream106':
      for (const c of [...g.board,...enemies(g)].filter(minion)) if(c!==u) damage(g,H,c,100,id);
      break;
    case 'dream112': H.enqueue(g,'dream54',{summon:H.instance(g,'dream54',{drawOnLeave:true})}); break;
    case 'dream117': revive(g,H,cheap(4)); break;
    case 'dream123': H.draw(g); if(g.status==='playing') H.draw(g); break;
    case 'dream146': case 'dream152': prompt(g,C[id].name+' · 选择治疗目标',id,friendly(g)); break;
    case 'dream157': if (p.lastHit) prompt(g,'误入幻想的龙人 · 选择攻击 +200 的随从',id,g.board.filter(minion)); break;
    case 'dream164': gold(g,u,1); break;
    case 'dream170': if (g.board.filter(minion).length>=5) buff(g,u,200); break;
    case 'dream176': p.commands++; break;
    case 'dream182': {
      const list=[...g.deck], offer=[];
      while (offer.length<3 && list.length) offer.push(list.splice(Math.floor(H.random(g)*list.length),1)[0]);
      prompt(g,'龙渔夫 · 将一张牌置于牌库顶',id,offer,{offer:offer.map(c=>c.uid)});
      break;
    }
    case 'dream194': drawMatch(g,H,c=>C[c.id].type==='法术' && /幻龙|记忆/.test(C[c.id].tribe) && !g.usedNames?.includes(C[c.id].name)); break;
    case 'dream200': H.enqueue(g,'dream206',{summon:true}); break;
    case 'dream208': prompt(g,'白龙建筑师 · 对一个友方随从造成 100 伤害',id,g.board.filter(minion)); break;
    case 'dream220': discardHand(g,H,pick(g,H,g.hand)); break;
    case 'dream226': revive(g,H,c=>cheap(4)(c) || minion(c) && C[c.id].cost<=4 && C[c.id].tribe.includes('绵羊'),{atk:100,hp:100}); break;
    case 'dream251': {
      const n=g.hand.length, counts={};
      g.deck.push(...g.hand.splice(0));
      H.shuffle(g,g.deck);
      for(let i=0;i<n && g.status==='playing';i++) {
        const c=H.draw(g);
        if (c) { const cost=C[c.id].cost; counts[cost]=(counts[cost]||0)+1; }
      }
      if (Object.values(counts).some(n=>n>=4)) damageAll(g,H,400,id,c=>!!c.id);
      break;
    }
    case 'dream270': p.snow++; summonSnow(g,H); break;
    case 'dream282':
      if (u.fromHand) for(let n=0;n<=6;) {
        const c=revive(g,H,dream);
        if(!c) break;
        n+=C[c.id].cost;
      }
      break;
  }
}
export function dreamChoice(g,H,p,value) {
  const u=g.board.find(u=>u.uid===value);
  switch(p.effect) {
    case 'dream38': H.enqueue(g,value,{summon:true}); break;
    case 'dream83': discardHand(g,H,g.hand.find(c=>c.uid===value)); H.draw(g); break;
    case 'dream146': case 'dream152': {
      const n=p.effect==='dream146'?200:100;
      const max=u ? u.maxHp??C[u.id].hp : 2000;
      if (u) u.hp=Math.min(max,(u.hp??max)+n);
      else H.heal(g,n,H);
      if (n===200 && (u||g.hero).hp===max) H.addHand(g,'dream152');
      if (n===100 && !p.second) prompt(g,'剩饭 · 选择第二个目标',p.effect,friendly(g,value),{second:true});
      break;
    }
    case 'dream157': buff(g,u,200,0); break;
    case 'dream164': {
      const self=g.board.find(c=>c.uid===p.unit);
      if (self) {
        buff(g,self,value==='atk'?200:0,value==='hp'?200:0);
        if (p.n===1) gold(g,self,2);
      }
      break;
    }
    case 'dream182': {
      const list=g.deck.filter(c=>p.offer.includes(c.uid));
      g.deck=g.deck.filter(c=>!p.offer.includes(c.uid));
      for (const c of list) if(c.uid!==value) g.deck.splice(Math.floor(H.random(g)*(g.deck.length+1)),0,c);
      const top=list.find(c=>c.uid===value);
      if(top) g.deck.unshift(top);
      break;
    }
    case 'dream208':
      damage(g,H,u,100,p.effect);
      prompt(g,'白龙建筑师 · 选择生命 +300 的阵地','dreamBuild',g.board.filter(c=>C[c.id].type==='阵地'));
      break;
    case 'dreamBuild': buff(g,u,0,300); break;
  }
}
