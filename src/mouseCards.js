const faction = '鼠族骑士';
const knight = (id,name,cost,text,extra={}) => ({
  id,name,cost,type:'随从',atk:100,hp:100,text,...extra,
});
const spell = (id,name,cost,text,extra={}) => ({ id,name,cost,type:'法术',text,...extra });

export const mouseCards = [
  knight('mouseCaptain','鼠族小骑士长·风信子',4,
    '〔屏障〕\n从手牌入场时，从牌库抽 2 张费用不高于 2 的鼠族骑士牌。本费用阶段内，它们的费用变为 0。\n〔响应〕入场后，另有 3 个己方鼠族骑士随从入场时，己方所有鼠族骑士随从获得 +100/+100。',{ace:true}),
  spell('mouseCharge','刺刀冲锋！',8,
    '在手牌中时，每触发一次〔传令〕，此牌费用降低 1。\n打出后，本局每触发一次〔传令〕，随机一个友方鼠族骑士随从立即冲向敌方主战者，并尝试攻击一次。',{ace:true}),
  knight('mouseScout','鼠骑冲锋手',1,'从手牌入场时，获得一条抽 1 张牌的〔传令〕。'),
  knight('mouseTrooper','小鼠奇兵',1,'从手牌入场时获得〔传令〕，召唤一个 0/100 的「小鼠奇兵」。'),
  knight('mouseSword','鼠骑大剑',1,'攻击后获得〔传令〕，抽 1 张牌。每个费用阶段最多获得两次。'),
  knight('mouseShield','鼠骑巨盾阵',3,'在场时，每有一个其他己方鼠族骑士随从入场，获得〔传令〕，使随机一个友方鼠族骑士随从获得 +100/+100。'),
  knight('mouseThrower','鼠骑投喵手',2,
    '入场时，随机将一个友方鼠族骑士随从投向敌方主战者，并尝试攻击一次。\n从手牌入场且己方场上的随从都是鼠族骑士时，获得〔传令〕，召唤一个「鼠骑投喵手」。'),
  knight('mouseTwins','鼠骑双刀',2,'从手牌入场时，召唤一个「鼠骑双刀」，并获得〔传令〕，使己方场上所有鼠族骑士随从的移动速度提高 10%。'),
  spell('mouseAid','鼠群“吱”援',1,'消灭一个友方鼠族骑士随从，从牌库抽 1 张鼠族骑士随从牌。如果本局已有至少 3 个己方鼠族骑士随从入场，获得〔传令〕，抽 1 张鼠族骑士王牌。'),
  knight('mouseEgg','新兵鼠蛋',1,'若打出此牌时触发了其他鼠族骑士牌的〔传令〕，随机获得本次触发的一个〔传令〕。'),
  spell('mouseRally','鼠群，聚集起来吧',3,'己方所有随从获得 +100/+100。选择并触发一个本局已触发过的〔传令〕。'),
].map(card=>({...card,tribe:faction,faction,pool:'mouse'}));

export const mouseDeck = {
  id:'builtin-mouse', name:faction,
  ids:mouseCards.flatMap(c=>c.ace?[c.id]:[c.id,c.id]),
};
