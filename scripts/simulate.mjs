import { TEMPLATE_DECK, CARD_BY_ID as C } from '../src/cards.js';
import { createTraining, beginTraining, playTraining, advanceTraining, chooseTraining, cardCost } from '../src/trainingEngine.js';

const results = [];
for (let seed = 1; seed <= 20; seed++) {
  let g = beginTraining(createTraining(TEMPLATE_DECK, seed));
  for (let second = 0; second < 600 && g.status === 'playing'; second++) {
    // Simple repeatable policy: keep the opening hand, prefer minions, then expensive cards.
    for (let action = 0; action < 100 && g.status === 'playing'; action++) {
      if (g.pending) { g = chooseTraining(g, g.pending.options[0].value); continue; }
      const card = g.hand.filter(c => cardCost(g, c) <= g.mana &&
        (c.id !== 'vault' || g.hand.some(x => C[x.id].type === '随从')))
        .sort((a,b) => Number(C[b.id].type === '随从') - Number(C[a.id].type === '随从') || cardCost(g,b) - cardCost(g,a))[0];
      if (!card) break;
      const next = playTraining(g,card.uid);
      if (next === g) break;
      g = next;
    }
    g = advanceTraining(g,1000);
  }
  results.push({ seed, result: g.result || 'timeout', seconds: Math.round(g.time/1000), damage: g.total });
}
console.table(results);
const wins = results.filter(r => r.result === 'win');
console.log('胜利 ' + wins.length + ' / ' + results.length + '，平均击败时间 ' +
  (wins.length ? (wins.reduce((n,r) => n+r.seconds,0)/wins.length).toFixed(1) : '—') + ' 秒。');
console.log('此测试使用固定的简单出牌策略，不代表实际玩家胜率或卡牌平衡性。');
