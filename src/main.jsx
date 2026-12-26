import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BookOpen, ChevronRight,
  Clipboard, Copy, Layers3, LockKeyhole, PackageOpen,
  Settings2, Target, Users,
} from 'lucide-react';

import { Header, Home } from './Lobby.jsx';
import { useDeckStore } from './deckStore.js';
import { TrainingArena } from './TrainingArena.jsx';
import './styles.css';
import './bright.css';
import './pixel-polish.css';
import './immersive-battle.css';
import { Online } from './Online.jsx';
import './online.css';
import './lobby.css';
import { DeckBuilder } from './DeckBuilder.jsx';
import { CardModal, CardGallery } from './CardGallery.jsx';

const ROUTES = ['home', 'online', 'training', 'build', 'cards', 'share', 'more', 'settings'];
function routeFromHash() {
  const route = window.location.hash.split('?')[0].replace(/^#\/?/, '');
  return ROUTES.includes(route) ? route : 'home';
}
function readPrefs() {
  try { return JSON.parse(localStorage.getItem('dkc-ui-prefs') || '{}'); } catch { return {}; }
}
function PageTitle({ icon: Icon, eyebrow, title, desc }) {
  return <>
    <div className="breadcrumbs"><a href="#/home">游戏大厅</a><ChevronRight size={14}/><span>{title}</span></div>
    <div className="page-title"><span className="page-icon"><Icon size={26}/></span><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div><div className="page-ornament" aria-hidden="true"><img src={import.meta.env.BASE_URL+'mark.svg'} alt=""/></div></div>
  </>;
}
function Tabs({ tabs, value, onChange }) {
  return <div className="tabs" role="tablist">{tabs.map(t => <button key={t} role="tab" aria-selected={value === t} className={value === t ? 'selected' : ''} onClick={() => onChange(t)}>{t}</button>)}</div>;
}
function Training({ store, onCard }) {
  return <>
    <PageTitle icon={Target} eyebrow="TRAINING ARENA" title="训练场" desc="选择编队，测试卡牌联动与伤害表现。"/>
    <TrainingArena store={store} onCard={onCard}/>
  </>;
}
function Builder({ store, onCard }) {
  return <>
    <PageTitle icon={Layers3} eyebrow="DECK BUILDER" title="卡组构筑" desc="管理初始模板与本地编队。"/>
    <DeckBuilder store={store} onCard={onCard}/>
  </>;
}
function Share() {
  const [tab,setTab] = useState('分享卡牌');
  return <>
    <PageTitle icon={Clipboard} eyebrow="SHARING" title="分享中心" desc="卡牌清单与编队分享入口。"/>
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
    <PageTitle icon={Settings2} eyebrow="GAME SETTINGS" title={initialTab === '界面设置' ? '界面设置' : '游戏指南'} desc="查看游戏说明与界面偏好。"/>
    <div className="panel panel-body">
      <Tabs tabs={['游戏指南','基础规则','界面设置']} value={tab} onChange={setTab}/>
      {tab === '游戏指南' && <div className="reading">
        <h2>从大厅开始</h2>
        {[['01','浏览卡牌','在图鉴中查看卡牌类型、费用和示例效果。'],['02','了解构筑','标准卡组由 18 张普通卡与 2 张不同王牌组成。'],['03','进入训练','使用 WASD、方向键或摇杆移动，点击随从牌后在圈内选择部署位置。'],['04','同步与指挥','点击同步可直接操控最强随从，移动调整朝向，点击攻击或闪避。同步攻击立即判定，自动攻击蓄力 5 秒，判定后均冷却 5 秒。退出同步后可切换全队攻防。'],['05','局域网对战','双方连接同一局域网，房主启动联机服务并创建房间。好友打开邀请链接，双方确认起手牌即可开战。']].map(([n,t,d]) => <div className="reading-row" key={n}><span>{n}</span><div><strong>{t}</strong><p>{d}</p></div></div>)}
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
    home: <Home store={store}/>,
    online: <>
      <PageTitle icon={Users} eyebrow="ONLINE BATTLE" title="联机对战" desc="选择编队，与好友在同一局域网内对战。"/>
      <Online store={store} onCard={setCard}/>
    </>,
    training: <Training store={store} onCard={setCard}/>, build: <Builder store={store} onCard={setCard}/>,
    cards: <><PageTitle icon={PackageOpen} eyebrow="CARD GALLERY" title="卡牌图鉴" desc="按卡池、类型和费用查找卡牌，点击查看完整效果。"/><CardGallery onCard={setCard}/></>,
    share: <Share/>, more: <More key="more" prefs={prefs} setPrefs={setPrefs}/>,
    settings: <More key="settings" initialTab="界面设置" prefs={prefs} setPrefs={setPrefs}/>,
  };
  const arena = route === 'training' || route === 'online';
  return <div className={`app ${arena ? 'training-route' : ''} ${prefs.reducedMotion ? 'reduced-motion' : ''} ${prefs.compact ? 'compact' : ''}`}>
    <Header route={route}/>
    <main className={route === 'home' ? 'main home-main' : `main inner-main ${arena ? 'training-main' : ''}`}>{pages[route]}</main>
    <footer className="site-footer"><span>双王斗卡 <i/> 测试版</span><a href="#/settings">界面设置</a></footer>
    {card && <CardModal card={card} close={() => setCard(null)}/>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
