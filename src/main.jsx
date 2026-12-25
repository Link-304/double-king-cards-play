import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, BookOpen, ChevronRight, CircleHelp,
  Clipboard, Copy, Crown, Layers3, LockKeyhole, PackageOpen,
  Search, Settings2, SlidersHorizontal, Target, Users, X,
} from './pixelIcons.jsx';
import { ArenaArt, CardArt, Crest, DummyArt, MenuEmblem } from './art.jsx';
import { TYPES as CARD_TYPES, CARDS as PREVIEW_CARDS } from './cards.js';
import { useDeckStore } from './deckStore.js';
import { DeckBuilder } from './DeckBuilder.jsx';
import { TrainingArena } from './TrainingArena.jsx';
import './styles.css';
import './bright.css';
import './pixel-polish.css';

const MENU_ITEMS = [
  { id: 'build', title: '构筑', en: 'DECK BUILDER', desc: '管理卡组与编队', icon: Layers3, tone: 'teal', no: '01' },
  { id: 'cards', title: '卡包', en: 'CARD GALLERY', desc: '浏览卡牌与词条', icon: PackageOpen, tone: 'gold', no: '02' },
  { id: 'share', title: '分享', en: 'SHARING', desc: '分享卡牌与编队', icon: Clipboard, tone: 'violet', no: '03' },
  { id: 'more', title: '更多', en: 'SETTINGS', desc: '规则说明与设置', icon: SlidersHorizontal, tone: 'blue', no: '04' },
];
const ROUTES = ['home', 'online', 'training', 'build', 'cards', 'share', 'more', 'settings'];
function routeFromHash() {
  const route = window.location.hash.replace(/^#\/?/, '');
  return ROUTES.includes(route) ? route : 'home';
}
function readPrefs() {
  try { return JSON.parse(localStorage.getItem('dkc-ui-prefs') || '{}'); } catch { return {}; }
}
function Header({ route }) {
  return <header className="site-header">
    <div className="header-inner">
      <a href="#/home" className="brand" aria-label="双王斗卡，返回大厅">
        <Crest size={46}/><span><strong>双王斗卡</strong><small>DOUBLE KING CARDS</small></span>
      </a>
      <nav className="top-nav" aria-label="主导航">
        {[['home','游戏大厅'], ['training','训练场'], ['cards','卡牌图鉴']].map(([id, title]) =>
          <a key={id} href={`#/${id}`} className={route === id ? 'active' : ''}>{title}</a>)}
      </nav>
      <div className="header-right">
        <span className="local-badge"><i/>本地模式</span>
        <a href="#/settings" className="icon-button" aria-label="界面设置"><Settings2 size={19}/></a>
      </div>
    </div>
  </header>;
}
function Home() {
  return <>
    <section className="hero">
      <div className="frame-corners" aria-hidden="true"><i/><i/><i/><i/></div>
      <div className="hero-scene"><ArenaArt/></div>
      <div className="hero-fade"/>
      <div className="hero-content">
        <div className="eyebrow"><span className="pixel-mark"/> ARENA LOBBY <span className="eyebrow-line"/></div>
        <h1>竞技大厅</h1>
        <p>即时卡牌对战，从这里选择你的战场。</p>
        <div className="hero-actions">
          <a className="mode-button online-button" href="#/online">
            <span className="mode-icon"><Users size={21}/></span>
            <span className="mode-copy"><strong>联机对战</strong><small>房间与好友对战</small></span>
            <ChevronRight size={19} className="mode-arrow"/>
          </a>
          <a className="mode-button training-button" href="#/training">
            <span className="mode-icon"><Target size={22}/></span>
            <span className="mode-copy"><strong>站桩测试</strong><small>进入训练场测试卡组</small></span>
            <ChevronRight size={19} className="mode-arrow"/>
          </a>
        </div>
      </div>
      <div className="scene-tag"><span className="scene-dot"/> ARENA / 01</div>
      <div className="scene-caption"><span>双王竞技场</span><small>FIELD PREVIEW</small></div>
    </section>
    <section className="menu-section">
      <div className="section-heading"><div><span className="heading-mark"/><h2>功能菜单</h2></div><span className="section-en">GAME MODULES</span></div>
      <div className="menu-grid">
        {MENU_ITEMS.map(({id,title,en,desc,tone,no}) => <a key={id} href={`#/${id}`} className={`menu-tile ${tone}`}>
          <div className="tile-top"><span className="tile-no">{no} /</span><span className="tile-en">{en}</span></div>
          <div className="tile-emblem"><MenuEmblem name={id}/></div>
          <div className="tile-bottom"><div><h3>{title}</h3><p>{desc}</p></div><ArrowRight size={19}/></div>
        </a>)}
      </div>
    </section>
    <section className="guide-strip">
      <div className="guide-icon"><BookOpen size={22}/></div>
      <div className="guide-text"><strong>新手指南</strong><span>了解费用阶段、卡牌类型与基础对战规则</span></div>
      <a href="#/more" className="text-link">查看说明 <ArrowRight size={16}/></a>
    </section>
  </>;
}
function PageTitle({ icon: Icon, eyebrow, title, desc }) {
  return <>
    <div className="breadcrumbs"><a href="#/home">游戏大厅</a><ChevronRight size={14}/><span>{title}</span></div>
    <div className="page-title"><span className="page-icon"><Icon size={26}/></span><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div><div className="page-ornament" aria-hidden="true"><Crest size={100}/></div></div>
  </>;
}
function Tabs({ tabs, value, onChange }) {
  return <div className="tabs" role="tablist">{tabs.map(t => <button key={t} role="tab" aria-selected={value === t} className={value === t ? 'selected' : ''} onClick={() => onChange(t)}>{t}</button>)}</div>;
}
function PreviewNotice({ children = '此页面为界面预览，相关功能将在后续版本接入。' }) {
  return <div className="notice"><CircleHelp size={17}/><span>{children}</span></div>;
}
function Online() {
  const [tab,setTab] = useState('创建房间');
  return <>
    <PageTitle icon={Users} eyebrow="ONLINE BATTLE" title="联机对战" desc="与好友进入同一座竞技场。"/>
    <div className="panel narrow-panel">
      <Tabs tabs={['创建房间','加入房间']} value={tab} onChange={setTab}/>
      <div className="panel-body">
        <h2>{tab === '创建房间' ? '创建私人房间' : '加入好友房间'}</h2>
        <p className="muted">{tab === '创建房间' ? '房主创建房间后，好友可使用房间号加入。' : '输入好友提供的房间号与密码。'}</p>
        {tab === '加入房间' && <label className="field">房间号<input placeholder="输入房间号"/></label>}
        <label className="field">房间密码<input type="password" placeholder={tab === '创建房间' ? '设置房间密码' : '输入房间密码'}/></label>
        <button className="primary-action" disabled><LockKeyhole size={16}/>{tab} · 尚未开放</button>
        <PreviewNotice>联机功能尚未接入，当前仅展示房间菜单。</PreviewNotice>
      </div>
    </div>
  </>;
}
function Training({ store, onCard }) {
  return <>
    <PageTitle icon={Target} eyebrow="TRAINING ARENA" title="站桩测试" desc="选择编队，测试卡牌连动与伤害表现。"/>
    <TrainingArena store={store} onCard={onCard}/>
  </>;
}
function CardPreview({ card, onClick }) {
  return <button className="card-preview" onClick={() => onClick(card)}>
    <div className="card-image"><CardArt card={card}/><span className="cost">{card.cost}</span>{card.ace && <span className="ace-tag"><Crown size={12}/>王牌</span>}</div>
    <div className="card-info"><div><strong>{card.name}</strong><span className="card-type">{card.type}</span></div><p>{card.text}</p>{card.atk != null && <small>{card.atk} 攻击 / {card.hp} 生命</small>}</div>
  </button>;
}
function CardModal({ card, close }) {
  useEffect(() => {
    const key = e => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close]);
  return <div className="modal-backdrop" onMouseDown={close}>
    <div className="modal" role="dialog" aria-modal="true" aria-label={card.name} onMouseDown={e => e.stopPropagation()}>
      <button className="modal-close icon-button" onClick={close} aria-label="关闭"><X size={18}/></button>
      <div className="modal-art"><CardArt card={card}/></div>
      <div className="panel-body"><div className="eyebrow">{card.type} · {card.cost} 费 {card.ace && '· 王牌'}</div>
        <h2>{card.name}</h2><p className="muted">{card.text}</p>{card.atk != null && <div className="stat-row">{card.atk} 攻击 / {card.hp} 生命</div>}
        {card.generated && <div className="notice">此卡也可通过其他卡牌效果获得。</div>}
      </div>
    </div>
  </div>;
}
function CardGallery({ onCard }) {
  const [type,setType] = useState('全部');
  const [faction,setFaction] = useState('全部');
  const [search,setSearch] = useState('');
  const [sort,setSort] = useState('费用升序');
  const cards = useMemo(() => PREVIEW_CARDS.filter(c => (type === '全部' || c.type === type) &&
    (faction === '全部' || (c.faction||'碧蓝之龙誓约')===faction) && c.name.includes(search.trim()))
    .sort((a,b) => sort === '费用升序' ? a.cost-b.cost : b.cost-a.cost), [type,faction,search,sort]);
  return <>
    <PageTitle icon={Layers3} eyebrow="CARD GALLERY" title="卡包" desc="浏览各卡池的卡牌与衍生效果。"/>
    <div className="panel panel-body">
      <div className="gallery-tools">
        <label className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索卡牌名称"/></label>
        <select value={faction} onChange={e => setFaction(e.target.value)} aria-label="选择卡池">
          {['全部','碧蓝之龙誓约','太阳无影','虔诚祷告','禁忌'].map(f => <option key={f}>{f}</option>)}
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="卡牌排序"><option>费用升序</option><option>费用降序</option></select>
      </div>
      <Tabs tabs={CARD_TYPES} value={type} onChange={setType}/>
      <div className="gallery-count">卡牌图鉴 · {cards.length} 张</div>
      {cards.length ? <div className="card-grid">{cards.map(c => <CardPreview key={c.id} card={c} onClick={onCard}/>)}</div> : <div className="empty">没有符合条件的卡牌</div>}
    </div>
  </>;
}
function Builder({ store, onCard }) {
  return <>
    <PageTitle icon={Layers3} eyebrow="DECK BUILDER" title="构筑" desc="管理初始模板与本地编队。"/>
    <DeckBuilder store={store} onCard={onCard}/>
  </>;
}
function Share() {
  const [tab,setTab] = useState('分享卡牌');
  return <>
    <PageTitle icon={Clipboard} eyebrow="SHARING" title="分享" desc="卡牌清单与编队分享入口。"/>
    <div className="panel narrow-panel">
      <Tabs tabs={['分享卡牌','分享编队','导入']} value={tab} onChange={setTab}/>
      <div className="panel-body">
        <h2>{tab}</h2><p className="muted">{tab === '导入' ? '粘贴分享内容后，可在此预览导入信息。' : '选择内容后，将在此生成可分享的信息。'}</p>
        {tab === '导入' ? <label className="field">分享内容<textarea placeholder="粘贴分享内容" rows={3}/></label> : <div className="empty-state compact"><Copy size={24}/><p>尚未选择分享内容</p></div>}
        <button className="primary-action" disabled><LockKeyhole size={16}/>功能尚未开放</button>
      </div>
    </div>
  </>;
}
function More({ prefs, setPrefs, initialTab = '游戏指南' }) {
  const [tab,setTab] = useState(initialTab);
  return <>
    <PageTitle icon={Settings2} eyebrow="GAME SETTINGS" title="更多" desc="查看游戏说明与界面偏好。"/>
    <div className="panel panel-body">
      <Tabs tabs={['游戏指南','基础规则','界面设置']} value={tab} onChange={setTab}/>
      {tab === '游戏指南' && <div className="reading">
        <h2>从大厅开始</h2>
        {[['01','浏览卡牌','在卡包中查看卡牌类型、费用和示例效果。'],['02','了解构筑','标准卡组由 18 张普通卡与 2 张不同王牌组成。'],['03','进入训练','站桩测试将用于观察伤害与卡牌表现。']].map(([n,t,d]) => <div className="reading-row" key={n}><span>{n}</span><div><strong>{t}</strong><p>{d}</p></div></div>)}
      </div>}
      {tab === '基础规则' && <div className="reading"><h2>基础规则速览</h2>
        {[['费用阶段','双方同时行动，每 60 秒刷新费用并抽一张牌，费用上限最高为 10。'],['生命与护甲','主战者初始拥有 2,000 生命，护甲跨阶段保留。'],['疲劳','牌库为空时将弃牌堆洗回牌库，首次疲劳造成 200 伤害，之后每次增加 200。'],['卡牌类型','法术、随从、武器、阵地和陷阱各有不同的作用。']].map(([t,d]) => <div className="reading-row" key={t}><BookOpen size={19}/><div><strong>{t}</strong><p>{d}</p></div></div>)}
      </div>}
      {tab === '界面设置' && <div className="reading"><h2>界面偏好</h2>
        {[['reducedMotion','减少动态效果','关闭页面中的装饰动画。'],['compact','紧凑布局','缩小菜单与内容间距。']].map(([key,t,d]) => <div className="stat-row preference" key={key}><div><strong>{t}</strong><p>{d}</p></div><button className={`switch ${prefs[key] ? 'on' : ''}`} role="switch" aria-checked={!!prefs[key]} aria-label={t} onClick={() => setPrefs(p => ({...p,[key]: !p[key]}))}><i/></button></div>)}
      </div>}
    </div>
  </>;
}
function App() {
  const store = useDeckStore();
  const [route,setRoute] = useState(routeFromHash);
  const [card,setCard] = useState(null);
  const [prefs,setPrefs] = useState(readPrefs);
  useEffect(() => {
    const change = () => { setRoute(routeFromHash()); setCard(null); window.scrollTo(0,0); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => { try { localStorage.setItem('dkc-ui-prefs', JSON.stringify(prefs)); } catch {} }, [prefs]);
  const pages = {
    home: <Home/>, online: <Online/>, training: <Training store={store} onCard={setCard}/>, build: <Builder store={store} onCard={setCard}/>,
    cards: <CardGallery onCard={setCard}/>, share: <Share/>, more: <More key="more" prefs={prefs} setPrefs={setPrefs}/>,
    settings: <More key="settings" initialTab="界面设置" prefs={prefs} setPrefs={setPrefs}/>,
  };
  return <div className={`app ${route === 'training' ? 'training-route' : ''} ${prefs.reducedMotion ? 'reduced-motion' : ''} ${prefs.compact ? 'compact' : ''}`}>
    <Header route={route}/>
    <main className={route === 'home' ? 'main home-main' : `main inner-main ${route === 'training' ? 'training-main' : ''}`}>{pages[route]}</main>
    <footer className="site-footer"><span>双王斗卡 <i/> 本地测试</span><span>LOCAL PLAY · v0.2</span></footer>
    {card && <CardModal card={card} close={() => setCard(null)}/>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
