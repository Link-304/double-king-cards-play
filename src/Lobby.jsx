import React from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Gamepad2, Layers3, LibraryBig, Radio, Settings, Share2, Swords, Target } from 'lucide-react';
import { HeroSprite, CardArt } from './art.jsx';
import { CARDS, CARD_BY_ID } from './cards.js';

const links = [
  ['home','游戏大厅'],['training','训练场'],['online','联机对战'],['cards','卡牌图鉴'],['build','构筑'],
];
export function Header({ route }) {
  return <header className="site-header">
    <div className="header-inner">
      <a href="#/home" className="brand" aria-label="双王斗卡，返回大厅">
        <img src={import.meta.env.BASE_URL+'mark.svg'} alt="" width="46" height="46"/>
        <span><strong>双王斗卡</strong><small>DOUBLE KING CARDS</small></span>
      </a>
      <nav className="top-nav" aria-label="主导航">
        {links.map(([id,title]) => <a key={id} href={'#/'+id} aria-current={route===id?'page':undefined} className={route===id?'active':''}>{title}</a>)}
      </nav>
      <div className="header-right">
        <a className="help-link" href="#/more"><BookOpen size={17}/>游戏指南</a>
        <a href="#/settings" className="icon-button" aria-label="界面设置"><Settings size={20}/></a>
      </div>
    </div>
  </header>;
}

function Showcase() {
  return <div className="showcase" aria-hidden="true">
    <div className="halo"/><div className="platform"/>
    <div className="contender"><HeroSprite facing={3}/></div>
    {['encourage','rage','hatchling'].map(id => <span key={id} className={'holo '+id}><CardArt card={CARD_BY_ID[id]}/></span>)}
  </div>;
}
export function Home({store}) {
  const {active} = store;
  const actions = [
    ['build','卡组构筑',store.decks.length+' 套编队',Layers3],
    ['cards','卡牌图鉴',CARDS.length+' 张卡牌',LibraryBig],
    ['share','分享中心','卡牌与编队预览',Share2],
    ['more','游戏指南','基础规则与操作',BookOpen],
  ];
  return <>
    <section className="lobby-stage">
      <Showcase/>
      <div className="lobby-copy">
        <div className="overline"><Swords size={17}/> REAL-TIME DUEL</div>
        <h1>双王<span>斗卡</span></h1>
        <p>即时出牌，走位闪避，与你的随从并肩作战。</p>
        <div className="play-modes">
          <a className="start-practice" href="#/training"><Target size={25}/><span>训练场<small>单人 · 站桩测试</small></span><ChevronRight size={19}/></a>
          <a className="start-duel" href="#/online"><Radio size={24}/><span>联机对战<small>双人 · 局域网</small></span><ChevronRight size={19}/></a>
        </div>
      </div>
    </section>
    <section className="current-team">
      <div className="deck-face" aria-hidden="true">{active ? <CardArt card={CARD_BY_ID[active.ids[0]]}/> : <Layers3/>}</div>
      <div className="team-name"><small>当前编队</small><strong>{active?.name || '尚未选择编队'}</strong></div>
      {active && <span className="team-detail">{active.ids.length} 张卡牌 <i/> {active.ids.filter(id => CARD_BY_ID[id].ace).length} 张王牌</span>}
      <a href="#/build">{active ? '管理编队' : '前往构筑'}<ArrowRight size={17}/></a>
    </section>
    <section className="quick-links">
      <h2><Gamepad2 size={22}/>快捷入口</h2>
      <div>{actions.map(([id,title,desc,Icon]) => <a href={'#/'+id} key={id} className={'module module-'+id}>
        <span className="module-icon"><Icon size={26}/></span><span><strong>{title}</strong><small>{desc}</small></span>
        <ArrowUpRight size={17}/>
      </a>)}</div>
    </section>
  </>;
}
