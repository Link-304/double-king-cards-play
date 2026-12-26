import { MouseArt } from './MouseArt.jsx';
import React from 'react';
export { ModernHero as HeroSprite } from './ModernHero.jsx';

export const artUrl = name => `${import.meta.env.BASE_URL}art/${name}.png`;

function Sprite({ name, className = '' }) {
  return <img className={`pixel-sprite ${className}`} src={artUrl(name)} alt="" aria-hidden="true" draggable="false"/>;
}

export function Crest({ size = 42 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="pixel-icon">
    <image href={artUrl('crest')} width="64" height="64"/>
  </svg>;
}
export function ArenaArt() {
  return <Sprite name="arena-lobby" className="arena-art"/>;
}
export function DragonSprite() {
  return <Sprite name="dragon-blue" className="dragon-sprite"/>;
}
export function DummyArt() {
  return <Sprite name="training-dummy" className="dummy-art"/>;
}
export function MenuEmblem({ name, size = 66 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="pixel-icon">
    <image href={artUrl('icon-' + name)} width="64" height="64"/>
  </svg>;
}
export function CardArt({ card }) {
  if (card.faction) return <FactionArt card={card}/>;
  return <img className="card-art pixel-sprite" src={artUrl('card-' + card.id)} alt="" aria-hidden="true" draggable="false"/>;
}

// Layered, integer-grid illustrations keep the new factions crisp at card and field sizes.
export function FactionArt({ card, field=false }) {
  if (card.pool==='mouse') return <MouseArt id={card.id} field={field}/>;
  const palette = card.pool === 'cloud' ? ['#122f42','#125465','#27948b','#51d3ab','#cbffdb','#ffffee']
    : card.pool === 'sea' ? ['#121b42','#163570','#185d90','#32b4d7','#abeffa','#fff4ce']
    : card.pool === 'dream' ? ['#301d57','#644097','#b069bb','#ec97bb','#ffd99c','#fffff2']
    : card.faction === '太阳无影'
    ? ['#372742','#785277','#d88662','#ffbf55','#ffe69a','#fff9d9']
    : card.faction === '虔诚祷告'
      ? ['#24264e','#514788','#8773c9','#bd9be8','#e5ceff','#fff2d4']
      : ['#28233c','#61354e','#a94d57','#ec7955','#ffb66c','#ffe5a5'];
  const [ink, dark, mid, bright, light, white] = palette;
  const seed = [...card.id].reduce((n,c) => n+c.charCodeAt(0), 0);
  const motif = card.type === '随从' ? 0 : card.type === '阵地' ? 1 : card.type === '武器' ? 2 : card.type === '陷阱' ? 3 : 4;
  return <svg className="card-art pixel-sprite faction-art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true">
    <path fill={ink} d="M0 0h160v90H0z"/>
    <path d="M0 32h12V22h9v-6h8v10h12v-7h9v-8h10v18h12v-9h14v14h14V17h12v-6h8v15h12v-7h10v11h18v34H0z" fill={dark}/>
    {Array.from({length:18},(_,i) => {
      const x=i*10-4, y=27+(i*13+seed)%12;
      return <g key={'city'+i}><path d={`M${x} 62v-${62-y}h7v${62-y}z`} fill={i%2?mid:dark}/>
        <path d={`M${x+1} ${y+3}h2v4h-2zM${x+4} ${y+10}h2v3h-2z`} fill={light} opacity=".65"/></g>;
    })}
    <path d="M0 57h160v33H0z" fill={dark}/>
    <path d="M0 58h160v2H0zM0 70h160v1H0zM0 83h160v2H0z" fill={mid}/>
    {Array.from({length:16},(_,i)=><path key={'floor'+i} d={`M${i*12-10} 90l20-30h2l-19 30z`} fill={mid} opacity=".65"/>)}
    <path d="M7 64h19v2H7zM119 75h22v2h-22zM37 79h12v2H37zM135 63h15v2h-15z" fill={light} opacity=".6"/>
    {[0,1,2,3,4,5].map(i => <path key={i} fill={i%2 ? dark : mid} opacity=".25" d={`M${i*32-50} 90l76-90h12l-76 90z`}/>)}
    {Array.from({length:65},(_,i) => <rect key={i} x={(i*37+seed*7)%158} y={(i*23+seed)%88} width={i%5===0?3:1} height={i%5===0?3:1} fill={i%3 ? light : bright} opacity={.3+(i%4)*.14}/>)}
    <g transform="translate(80 44)">
      <path d="M-31-10h3v20h-3zM28-10h3v20h-3zM-10-33h20v3h-20zM-10 30h20v3h-20z" fill={bright} opacity=".65"/>
      <path d="M-34-18h3v3h-3zM31-18h3v3h-3zM-34 15h3v3h-3zM31 15h3v3h-3z" fill={white}/>
      <path d="M-19-29h38v3h7v7h5v38h-5v7h-7v3h-38v-3h-7v-7h-5v-38h5v-7h7z" fill={mid} opacity=".55"/>
      <path d="M-16-25h32v3h7v7h3v30h-3v7h-7v3h-32v-3h-7v-7h-3v-30h3v-7h7z" fill="none" stroke={bright} strokeWidth="2"/>
      {motif===0 && <>
        <path d="M-13 19v-16l5-7v-10l4-5h8l4 5v10l5 7v16z" fill={ink}/>
        <path d="M-10 18V2l6-5h8l6 5v16z" fill={mid}/><path d="M-6-14l3-5h6l4 5v9H-6z" fill={bright}/>
        <path d="M-5-12H5v5H-5zM-8 4h5v12h-5z" fill={light}/><path d="M-3-10h6v2h-6z" fill={ink}/>
      </>}
      {motif===1 && <>
        <path d="M-19 18v-27l5-5 4 4v-10l10-8 10 8v10l4-4 5 5v27z" fill={ink}/>
        <path d="M-15 15V-8l5-3v26zM10 15v-26l5 3v23zM-7 15v-33l7-6 7 6v33z" fill={mid}/>
        <path d="M-3 15V-8l3-4 3 4v23zM-18 17h36v3h-36z" fill={light}/>
      </>}
      {motif===2 && <>
        <path d="M-19 18l4-9 8 4 17-35 9-5-2 12-20 31 5 3-4 5-8-5-6 5z" fill={ink}/>
        <path d="M-6 11l18-31 5-4-4 12-17 25z" fill={light}/><path d="M-17 10l18 8-2 3-18-8z" fill={bright}/>
      </>}
      {motif===3 && <>
        <path d="M0-24l22 24L0 24-22 0z" fill={ink}/><path d="M0-19l17 19L0 19-17 0z" fill={mid}/>
        <path d="M0-13l5 9 8 4-8 4-5 9-5-9-8-4 8-4z" fill={light}/>
      </>}
      {motif===4 && <>
        <path d="M0-25l17 25L0 24-17 0z" fill={dark}/><path d="M0-21l12 21L0 19-12 0z" fill={bright}/>
        <path d="M0-21v40l-8-19z" fill={light}/><path d="M0-16l4 13-4 8-3-8z" fill={white}/>
      </>}
      <path d="M-23-17h3v3h-3zM20 14h3v3h-3zM-15 20h3v2h-3z" fill={white}/>
    </g>
    <path d="M0 84h160v2H0zM4 4h12v2H4zM4 4h2v12H4zM144 4h12v2h-12zM154 4h2v12h-2z" fill={light} opacity=".7"/>
  </svg>;
}
