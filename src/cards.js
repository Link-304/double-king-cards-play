import { mouseCards, mouseDeck } from './mouseCards.js';
import { thirdSet, cloudDeck } from './thirdSet.js';
import expandedCards from './expandedCards.json' with { type: 'json' };

const dragon = (id, name, cost, atk, hp, text, color = 'blue', extra = {}) => ({
  id, name, cost, type: '随从', tribe: '龙', atk, hp, text, art: 'dragon', color, ...extra,
});
const spell = (id, name, cost, text, dragonMagic = true, extra = {}) => ({
  id, name, cost, type: '法术', tribe: dragonMagic ? '龙语魔法' : '', text,
  art: dragonMagic ? 'ice' : 'scroll', color: dragonMagic ? 'blue' : 'gold', ...extra,
});

export const CARDS = [
  dragon('sindragosa', '碧蓝女王•辛达苟萨', 5, 200, 800, '对战开始时：将王牌「碧蓝之王•玛里苟斯」和王牌「碧蓝誓言石」加入自己的牌库。在场时：如果自己场上存在其他龙随从，自己的龙语魔法花费 -2。', 'blue', { ace: true, art: 'frostDragon' }),
  dragon('malygos', '碧蓝之王•玛里苟斯', 5, 200, 800, '在场时：如果自己场上存在其他龙随从，自己使用龙语魔法时额外使用 1 次。', 'violet', { ace: true, art: 'frostDragon' }),
  spell('oathstone', '碧蓝誓言石', 8, '召唤在本局对战中自己死亡过的所有龙的原始复制。', true, { ace: true, art: 'rune', color: 'violet' }),
  spell('order', '秩序法盘', 2, '将自己牌库所有的随从卡随机放置在牌库底。那之后，在本局对战的剩余时间内，使主战者获得〔激发 0：自己下次费用刷新时的抽卡从牌库底抽〕。', false, { ace: true }),
  spell('encourage', '龙声鼓舞', 1, '从牌库抽 1 张龙随从。如果自己场上存在龙随从，改为从牌库抽 1 张龙语魔法。'),
  spell('mirage', '龙暇', 1, '召唤 1 个「龙影镜像」。如果自己场上存在「龙影镜像」以外的龙随从，再召唤 1 个。'),
  dragon('mirror', '龙影镜像', 1, 0, 100, '〔随从守护〕', 'violet', { generated: true, art: 'frostDragon' }),
  spell('rain', '龙星落雨', 2, '获得 1 张「龙之怒」和 1 张「龙星群」。如果自己场上有龙随从，那些卡伤害 +100。'),
  spell('rage', '龙之怒', 0, '对 1 个敌方单位造成 100 点伤害。', true, { generated: true, art: 'fire', color: 'orange' }),
  spell('stars', '龙星群', 6, '对 1 个敌方单位造成 500 点伤害，抽 1 张卡。', true, { generated: true, art: 'wave', color: 'violet' }),
  spell('vault', '龙之宝库', 2, '选择自己手卡的 1 个龙随从，其获得〔入场时：己方主战者获得 1 张原始复制〕。如果自己场上存在龙随从，再选择自己手卡的 1 张龙语魔法，其获得〔使用时：随机获得自己场上 1 只龙随从的原始复制〕。', true, { art: 'rune' }),
  spell('roar', '龙威咆哮', 3, '随机 1 个敌方非主战者单位返回敌方牌库。如果自己场上存在龙随从，选择自己手卡 1 只龙随从，获得其 1 张原始复制。', true, { art: 'fire', color: 'orange' }),
  spell('breath', '龙息喷涌', 4, '自己手卡和场上每有 1 只龙随从，对随机 1 个敌方单位造成 100 点伤害。', true, { art: 'fire', color: 'orange' }),
  dragon('hatchling', '碧蓝之泉雏龙', 1, 100, 200, '入场时：选择自己手卡 1 只龙随从，将其 1 张复制放置于牌库最下面；如果自己场上存在其他龙随从，也可以改为放置于牌库最上面。'),
  dragon('wanderer', '天水游龙', 2, 200, 200, '入场时：获得 1 张「龙之舞」。如果自己场上存在龙随从，那张「龙之舞」花费 -1。'),
  spell('dance', '龙之舞', 3, '从牌库各抽 1 张龙语魔法和龙随从。如果自己场上存在龙随从，再获得那张随从的 1 张原始复制。', true, { generated: true, art: 'wave', color: 'violet' }),
  dragon('cloud', '云中翔龙', 3, 200, 300, '入场时：选择自己手卡的 1 只龙随从，获取 1 张原始复制；如果自己场上存在其他龙，那张复制花费 -1。', 'teal'),
  dragon('kalecgos', '碧蓝王子•卡雷苟斯', 4, 200, 400, '在场时：如果自己场上存在其他龙随从，自己每个费用阶段使用的第 1 只龙随从花费 -2。', 'violet'),
  ...expandedCards, ...thirdSet, ...mouseCards,
  { id: 'prayerFaith', name: '信众', type: '随从', tribe: '祷告', faction: '虔诚祷告',
    cost: 0, atk: 0, hp: 100, generated: true, color: 'violet', text: '〔主战者守护〕' },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const TYPES = ['全部', '法术', '随从', '武器', '阵地', '陷阱', '任务', '任务奖励'];
export const TEMPLATE_NAME = '碧蓝之龙誓约';
export const TEMPLATE_DECK = [
  'sindragosa','order','encourage','encourage','mirage','mirage','rain','rain',
  'vault','vault','roar','breath','breath','hatchling','hatchling',
  'wanderer','wanderer','cloud','cloud','kalecgos',
];
const byName = name => CARDS.find(c => c.name === name)?.id;
const copies = (name, n = 1) => Array(n).fill(byName(name));
export const BUILTIN_DECKS = [
  { id: 'builtin', name: TEMPLATE_NAME, ids: TEMPLATE_DECK },
  { id: 'builtin-prayer', name: '虔诚祷告', ids: [
    'prayer1','prayer2', ...['纷争祷文','防护祷文'].flatMap(n => copies(n,2)),
    ...['默言祷文','洁净祷文','苦修士'].flatMap(n => copies(n)),
    ...['战争祷文','声援祷文'].flatMap(n => copies(n,2)),
    ...['轻盈祷文','圣祷图章','奉礼执事','福生祷文'].flatMap(n => copies(n)),
    ...copies('堤首神父',2), ...copies('圣经祷文'),
  ] },
  cloudDeck, mouseDeck,
];
function cloudRestriction(ids) {
  return ids.includes('cloud16') && ids.some(id => CARD_BY_ID[id]?.pool !== 'cloud')
    ? '「幻想中的青云观」仅限全青云卡组' : '';
}
export function validateDeck(ids) {
  if (!Array.isArray(ids) || ids.length !== 20) return '卡组需要恰好 20 张牌';
  if (ids.some(id => !Object.hasOwn(CARD_BY_ID, id))) return '卡组含有未知卡牌';
  if (cloudRestriction(ids)) return cloudRestriction(ids);
  const counts = {};
  ids.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  const aces = Object.keys(counts).filter(id => CARD_BY_ID[id].ace);
  if (aces.length !== 2 || aces.some(id => counts[id] !== 1)) return '需要两张不同的王牌';
  if (Object.entries(counts).some(([id, n]) => !CARD_BY_ID[id].ace && n > 2)) return '普通卡同名最多两张';
  if (ids.some(id => CARD_BY_ID[id].faction && CARD_BY_ID[id].generated)) return '衍生卡和技能不能加入初始牌组';
  return '';
}
export function validateTestDeck(ids) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 20) return '测试编队需要 1 至 20 张牌';
  if (ids.some(id => !Object.hasOwn(CARD_BY_ID,id) || (CARD_BY_ID[id].faction && CARD_BY_ID[id].generated))) return '含有未知或衍生卡牌';
  if (cloudRestriction(ids)) return cloudRestriction(ids);
  const counts = {};
  ids.forEach(id => { counts[id]=(counts[id]||0)+1; });
  if (Object.entries(counts).some(([id,n]) => n>(CARD_BY_ID[id].ace?1:2))) return '同名普通卡最多两张，王牌最多一张';
  return '';
}
