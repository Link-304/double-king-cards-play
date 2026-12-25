import React, { useId } from 'react';

export function Crest({ size = 42 }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M4 9h40v22l-6 7-14 8-14-8-6-7z" fill="#694522"/>
    <path d="M6 7h36v23l-6 7-12 7-12-7-6-7z" fill="#e6b75d"/>
    <path d="M9 10h30v19l-5 6-10 6-10-6-5-6z" fill="#193c40"/>
    <path d="M10 17l5 4 3-9 4 8 3-3-1 11-11 2z" fill="#f3c96f"/>
    <path d="M23 19l4 3 4-10 4 9 4-4-3 13-11-1z" fill="#f3c96f"/>
    <path d="M14 29h10v3H14zM25 30h10v3H25z" fill="#c28a3e"/>
    <path d="M17 22h3v4h-3zM29 22h3v4h-3z" fill="#40c6b0"/>
    <path d="M8 12h3v3H8zM37 12h3v3h-3z" fill="#ffe1a0"/>
  </svg>;
}

function Knight({ x, y, scale = 3, enemy = false }) {
  const light = enemy ? '#f4c87d' : '#8be0cf';
  const mid = enemy ? '#c46d45' : '#329d95';
  const dark = enemy ? '#713e3e' : '#25646e';
  return <g transform={`translate(${x} ${y}) scale(${enemy ? -scale : scale} ${scale})`} shapeRendering="crispEdges">
    <path d="M5 37h24v3H3v-2h2z" fill="#142b35" opacity=".65"/>
    <path d="M8 15h10l5 9-3 10H6l-3-7z" fill={dark}/>
    <path d="M7 17h5l-3 15-5-4z" fill={mid}/>
    <path d="M10 28h7v6h-2v3H8v-3h2zM18 28h6v6h4v3h-9v-4z" fill="#273341"/>
    <path d="M10 29h5v4h-5zM19 29h4v4h-4z" fill="#8c9da5"/>
    <path d="M11 17h10l4 5-3 8H10l-3-7z" fill="#1e3440"/>
    <path d="M11 18h9l3 5-3 5h-9l-3-5z" fill={mid}/>
    <path d="M12 19h5v5h-5zM18 20h3v4h-3z" fill={light}/>
    <path d="M10 26h12v2H10z" fill="#d9ad61"/>
    <path d="M9 5h3V2h8v2h4v3h2v8h-3v3H12v-3H8V8h1z" fill="#253541"/>
    <path d="M10 6h3V4h7v2h4v3h1v5h-4v3h-8v-3h-3z" fill={mid}/>
    <path d="M12 6h8v2h-7v5h-3V9h2z" fill={light}/>
    <path d="M15 10h10v3H15z" fill="#182b35"/><path d="M20 10h3v1h-3z" fill="#f9d58b"/>
    <path d="M14 1h3v3h-5V2h2z" fill="#e4ae59"/>
    <path d="M21 19h4v3h3v4h-5l-3-4z" fill={dark}/><path d="M22 19h3v3h-3z" fill={light}/>
    <path d="M27 24h3v4h-3z" fill="#d0a571"/>
    <path d="M28 22h3v-4h3V9h2v11h-2v4h-4v3h-3z" fill="#b4cdd0"/>
    <path d="M30 20h2V13h2v-3h2v8h-2v3h-2v3h-2z" fill="#e6e5c9"/>
    <path d="M26 22h8v2h-8z" fill="#d8a652"/>
    <path d="M4 19h6l3 3v6l-5 5-5-5v-7z" fill="#9a6d3f"/>
    <path d="M4 20h5l3 3v4l-4 4-4-4z" fill="#e6b65d"/>
    <path d="M6 22h3v5H6z" fill={mid}/>
    <path d="M5 21h2v2H5zM9 25h2v2H9zM12 7h3v2h-3zM11 11h2v3h-2zM14 21h3v2h-3zM19 25h3v2h-3z" fill="#f2d393"/>
    <path d="M8 32h2v3H8zM20 32h2v3h-2zM24 23h2v2h-2z" fill="#546775"/>
    <path d="M13 5h5v1h-5zM10 8h2v2h-2zM14 19h3v1h-3zM19 21h2v1h-2zM5 23h1v3H5zM28 22h4v1h-4z" fill="#fff1b3"/>
    {enemy && <><path d="M10 5H7V1h3v2h4v2zM20 4h4V1h3v5h-4v2h-3z" fill="#dca65f"/>
      <path d="M5 17h4v4H5zM4 21h3v5H4z" fill="#b25a3c"/></>}
  </g>;
}

export function HeroSprite() {
  return <svg viewBox="0 0 40 42" aria-hidden="true" shapeRendering="crispEdges"><Knight x={1} y={1} scale={1}/></svg>;
}
export function DragonSprite() {
  return <svg viewBox="0 0 48 38" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M2 30h42v4H5z" fill="#142d35" opacity=".65"/>
    <path d="M7 23l-5-7 10 4 5-8 8 5 7-10 7 3 6 7-4 7-10 2-7 5H13l-4-4z" fill="#24485b"/>
    <path d="M10 22l-5-3 8 5 7-9 5 5 9-11 5 3 4 5-4 4-11 1-6 6H13z" fill="#5198a8"/>
    <path d="M14 21L8 5l12 7 8-8-3 15-8 6z" fill="#3b708c"/>
    <path d="M11 9l8 6 5-7-3 11-5 3z" fill="#a6d5d5"/>
    <path d="M29 13l2-9 4 8 4-6 1 8z" fill="#b5dcd8"/>
    <path d="M32 15l7-2 5 4-3 4-9-1z" fill="#81b8c1"/>
    <path d="M36 15h4v3h-4z" fill="#263745"/><path d="M38 15h2v2h-2z" fill="#f7d187"/>
    <path d="M14 26h5v6h-7v-3h2zM26 24h5v7h-7v-3h2z" fill="#31566a"/>
    <path d="M15 28h3v3h-3zM26 27h3v3h-3z" fill="#b0d2cd"/>
    <path d="M12 10l7 5 3-4-3 6zM22 19h3v2h-3zM29 18h4v2h-4zM33 21h6v1h-6zM12 25h3v2h-3z" fill="#c4ece3"/>
  </svg>;
}

export function MenuEmblem({ name, size = 66 }) {
  const id = useId().replace(/:/g, '');
  const colors = {
    build: ['#28514e','#5cae9c','#b5e2b9'],
    cards: ['#63462b','#d1974b','#ffe1a0'],
    share: ['#493a64','#9578b9','#e4c6f5'],
    more: ['#304b65','#638fac','#b9dceb'],
  };
  const [dark, mid, light] = colors[name] || colors.build;
  return <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" aria-hidden="true">
    <defs><radialGradient id={id+'glow'}><stop stopColor={mid} stopOpacity=".36"/><stop offset="1" stopColor={mid} stopOpacity="0"/></radialGradient></defs>
    <path d="M3 3h58v58H3z" fill={`url(#${id}glow)`}/>
    <path d="M10 6h44v3h5v5h3v36h-3v5h-5v3H10v-3H5v-5H2V14h3V9h5z" fill={dark} opacity=".6"/>
    <path d="M11 9h42v3h5v5h2v30h-2v5h-5v3H11v-3H6v-5H4V17h2v-5h5z" fill="none" stroke={mid} strokeWidth="1" opacity=".6"/>
    <path d="M12 13h3v3h-3zM49 13h3v3h-3zM12 48h3v3h-3zM49 48h3v3h-3z" fill={light}/>
    {name === 'build' && <>
      <path d="M15 20l20-7 15 6v29l-20 7-15-6z" fill="#183236"/>
      <path d="M17 20l18-6 13 5-18 7zM17 23l13 6v23l-13-5z" fill={mid}/>
      <path d="M30 27l18-7v27l-18 6z" fill={light}/><path d="M33 29l12-5v20l-12 5z" fill={dark}/>
      <path d="M38 29l4 5-4 9-4-5z" fill={mid}/><path d="M19 27l3 1v14l-3-1z" fill={light}/>
    </>}
    {name === 'cards' && <>
      <path d="M12 28l6-8h28l7 8v20l-5 5H17l-5-5z" fill="#493323"/>
      <path d="M15 27l5-8h25l5 8z" fill={light}/><path d="M15 30h35v17l-4 4H19l-4-4z" fill={mid}/>
      <path d="M15 32h35v4H15zM20 21h3v29h-3zM42 21h3v29h-3z" fill={light}/>
      <path d="M27 31h12v12H27z" fill={dark}/><path d="M31 33h4v7h-4z" fill={light}/>
    </>}
    {name === 'share' && <>
      <path d="M14 36l17-17 3 3-17 17zM33 23l15 14-3 3-15-14zM18 40h27v3H18z" fill={mid}/>
      {[[12,34],[27,13],[43,34]].map(([x,y],i) => <g key={i} transform={`translate(${x} ${y})`}>
        <path d="M6 0l8 7-2 9-6 4-6-5-1-8z" fill={dark}/>
        <path d="M6 1l7 6-2 8-5 3-5-4-1-7z" fill={mid}/>
        <path d="M6 2l4 5-4 9-4-9z" fill={light}/>
      </g>)}
    </>}
    {name === 'more' && <>
      <path d="M28 13h8l2 6 5 2 6-3 6 6-3 6 2 5 6 2v8l-7 2-2 5-7-1-5 5h-9l-2-6-5-2-6 3-6-6 3-6-2-5-6-2v-8l7-2 2-5 6 2z" fill={mid} transform="translate(0 -3) scale(.96)"/>
      <path d="M26 25h12l6 6v10l-6 6H26l-6-6V31z" fill={light}/>
      <path d="M27 29h10l4 4v6l-4 4H27l-4-4v-6z" fill={dark}/>
      <path d="M29 32h6v7h-6z" fill={mid}/>
    </>}
  </svg>;
}

export function ArenaArt({ training = false }) {
  const id = useId().replace(/:/g, '');
  const stars = Array.from({ length: 66 }, (_, i) => ({ x: (i * 137 + 31) % 800, y: (i * 43 + 9) % 150, s: i % 7 === 0 ? 3 : 1.5 }));
  return <svg className="arena-art" viewBox="0 0 800 370" preserveAspectRatio="xMidYMid slice" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <linearGradient id={id + 'sky'} x2="0" y2="1"><stop stopColor="#348cce"/><stop offset=".48" stopColor="#71c8e1"/><stop offset=".82" stopColor="#b4dfcf"/><stop offset="1" stopColor="#ffe1a2"/></linearGradient>
      <pattern id={id + 'brick'} width="34" height="14" patternUnits="userSpaceOnUse"><path d="M0 0h34v2H0zM16 2h2v12h-2z" fill="#273e47" opacity=".8"/></pattern>
      <pattern id={id + 'dots'} width="16" height="16" patternUnits="userSpaceOnUse"><path d="M1 2h2v2H1zM10 10h2v2h-2z" fill="#e5bc71" opacity=".25"/></pattern>
      <clipPath id={id+'floor'}><path d="M137 231l130-33h288l136 33 25 49-126 37H239l-128-37z"/></clipPath>
      <linearGradient id={id+'stone'} x2="0" y2="1"><stop stopColor="#9bd7c0"/><stop offset="1" stopColor="#55a798"/></linearGradient>
    </defs>
    <path d="M0 0h800v370H0z" fill={`url(#${id}sky)`}/>
    <g fill="#e8fbef" opacity=".8">
      <path d="M18 38h27v-3h13v-5h24v4h17v4h23v3H18zM543 27h22v-4h15v-5h28v5h17v4h22v3H543z"/>
      <path d="M160 64h24v-3h15v-4h17v4h18v4h15v3h-89zM660 75h19v-4h17v-4h23v4h16v4h22v3h-97z"/>
    </g>
    {stars.map((s, i) => <rect key={i} x={s.x} y={s.y} width={s.s} height={s.s} fill={i % 3 ? '#b6d4bd' : '#f4cd85'} opacity=".7"/>)}
    <g fill="#f4c77b" opacity=".075">
      <path d="M455 74l-165 109h55l125-99zM479 81l73 103h45L490 75zM464 80l-45 103h23l32-97z"/>
    </g>
    <g opacity=".95">
      <path d="M444 22h47v4h15v6h11v10h9v15h5v38h-5v15h-9v10h-11v7h-15v5h-47v-5h-15v-7h-11v-10h-9V95h-5V57h5V42h9V32h11v-6h15z" fill="#e8b968" opacity=".12" transform="translate(-29 -12) scale(1.08)"/>
      <path d="M445 31h45v4h13v6h10v10h7v13h4v31h-4v13h-7v10h-10v6h-13v4h-45v-4h-13v-6h-10v-10h-7V95h-4V64h4V51h7V41h10v-6h13z" fill="#e6b96f"/>
      <path d="M420 88h21v3h-21zM476 52h24v3h-24zM452 111h39v3h-39zM499 75h16v2h-16z" fill="#d4a45f"/>
      <path d="M439 44h22v2h-22zM465 40h18v2h-18zM427 64h11v2h-11zM444 76h19v2h-19zM482 94h20v2h-20zM449 102h12v2h-12zM472 64h9v2h-9z" fill="#ffe1a1" opacity=".65"/>
    </g>
    <g fill="#d8f3eb" opacity=".8">
      <path d="M32 52h40v-5h16v-5h24v5h18v5h24v4H32zM570 46h30v-4h15v-5h28v5h15v4h31v4H570z"/>
      <path d="M202 82h28v-4h20v-4h25v4h20v5h18v3H202z"/>
    </g>
    <path d="M0 143h29v-10h21v-13h19v-11h16v-12h14v-10h15v12h12v13h16v13h14v12h22v-9h17v-14h13v-12h13v-12h13v11h13v14h18v13h22v11h20v-14h17v-12h14v-12h14v-9h12v11h13v15h16v13h22v12h29v-8h21v-10h22v-8h18v-13h14v-12h14v-10h13v11h14v13h16v14h16v10h24v-8h20v-12h16v-12h16v-11h14v11h14v11h17v14h24v10h35v51H0z" fill="#70aaa6"/>
    <path d="M0 165l25-9 23 5 18-11 25 3 22-10 31 8 23-9 21 9 24-7 26 11 23-9 26 11 29-6 28 10 26-7 25 9 25-5 28 10 25-9 27 6 25-11 22 4 24-11 25 8 26-10 22 6 23-9 21 8 25-10 23 7 22-8 25 5 24-7 27 9v58H0z" fill="#438e90"/>
    <g fill="#397782">
      {[25, 140, 258, 602, 718].map((x, i) => <g key={x} transform={`translate(${x} ${i % 2 ? 111 : 122})`}>
        <path d="M0 32h34v29H0zM-3 27h40v6H-3zM0 17h7v10H0zM13 17h8v10h-8zM27 17h7v10h-7z" />
        <path d="M8 39h4v9H8zM23 39h4v9h-4z" fill="#719186"/>
      </g>)}
    </g>
    <g transform="translate(590 104)">
      <path d="M0 66h110v15H0zM8 42h94v25H8zM16 30h18v35H16zM76 26h20v40H76zM41 36h33v31H41z" fill="#39788b"/>
      <path d="M12 30l13-20 13 20zM71 26l15-25 15 25zM37 36l20-17 21 17z" fill="#27739c"/>
      <path d="M16 26l9-14 3 4-8 10zM75 22l11-18 3 5-10 13zM41 33l16-12 4 4-14 8z" fill="#66b3c9"/>
      <path d="M22 10V2h3v8zM84 1v-8h3v8zM54 19v-6h3v6z" fill="#d0a36c"/>
      <path d="M18 34h14v3H18zM78 30h16v3H78zM42 39h30v3H42z" fill="#80b9b1"/>
      <path d="M10 56h9v2h-9zM29 55h9v2h-9zM43 59h8v2h-8zM67 54h7v2h-7zM90 53h9v2h-9zM5 70h15v2H5zM26 73h14v2H26zM75 71h17v2H75z" fill="#9bc9bd"/>
      <path d="M22 42h5v10h-5zM83 38h5v11h-5zM47 46h5v8h-5zM63 46h5v8h-5z" fill="#c9a474"/>
      <path d="M53 56h9v13h-9z" fill="#142c3c"/>
      <path d="M23 43h2v7h-2zM84 39h2v8h-2zM48 47h2v6h-2zM64 47h2v6h-2z" fill="#ffe3a0"/>
      <path d="M17 32h3v2h-3zM28 32h4v2h-4zM77 28h4v2h-4zM91 28h4v2h-4zM43 37h4v2h-4zM67 37h4v2h-4z" fill="#b6e1c9"/>
    </g>
    <g transform="translate(112 125)" fill="#294854">
      <path d="M0 38h90v13H0zM9 21h15v24H9zM65 17h17v27H65zM31 27h30v17H31z"/>
      <path d="M5 21l12-16 11 16zM61 17l13-17 12 17zM28 27l18-12 18 12z"/>
      <path d="M14 25h4v8h-4zM71 22h4v9h-4z" fill="#b69b70"/>
    </g>
    <path d="M0 183h800v187H0z" fill="#448b99"/>
    <path d="M0 186h800v5H0z" fill="#a5a17a"/>
    <path d="M0 192h800v178H0z" fill={`url(#${id}brick)`}/>
    <path d="M113 236l143-43h309l154 43 40 69-151 48H228L69 305z" fill="#172d37"/>
    <path d="M118 231l141-39h303l151 39 34 63-145 44H231L81 294z" fill="#8b623b"/>
    <path d="M120 225l141-38h299l149 38 32 63-143 43H232L88 288z" fill="#e2b96e"/>
    <path d="M126 228l138-35h294l146 35 29 56-139 40H235L97 284z" fill="#55a9a3"/>
    <path d="M137 231l130-33h288l136 33 25 49-126 37H239l-128-37z" fill={`url(#${id}stone)`}/>
    <g clipPath={`url(#${id}floor)`}>
      {Array.from({length: 18}, (_,i) => <path key={'shine'+i} d={`M${145+(i*47)%540} ${216+(i*17)%83}h8v2h-8z`} fill="#d4efc5" opacity=".45"/>)}
      {Array.from({length: 6}, (_,row) => Array.from({length: 14}, (_,col) => (row+col)%2 === 0 &&
        <path key={row+'-'+col} d={`M${235+col*26-row*8} ${198+row*21}h${25+row*3}l3 20h-${27+row*3}z`} fill="#b3c1a2" opacity=".17"/>))}
    <g stroke="#386662" strokeWidth="2" fill="none" opacity=".85">
      {[0,1,2,3,4,5].map(i => <path key={i} d={`M${160-i*10} ${228+i*10}h${510+i*20}`}/>)}
      {Array.from({length: 12}, (_,i) => <path key={i} d={`M${267+i*26} 198L${239+i*32} 317`}/>)}
    </g>
    </g>
    <path d="M400 198l-2 119" stroke="#c7bc80" strokeWidth="3" strokeDasharray="7 4"/>
    <path d="M371 257l31-10 31 10 13 12-28 9h-36l-27-9z" fill="none" stroke="#d5bc7a" strokeWidth="3"/>
    <path d="M399 251l6 7 12 4-12 3-6 8-6-8-12-3 12-4z" fill="#e8cc85" opacity=".85"/>
    <path d="M88 288l143 44h365l145-44v9l-145 46H231L88 300z" fill="#91683d"/>
    <path d="M99 298l132 41h365l134-42v4l-134 45H231L99 305z" fill="#e0ad61"/>
    <g>
      {[{x:95,y:162,c:'#d29a51'},{x:700,y:157,c:'#d29a51'}].map(({x,y,c}) => <g key={x} transform={`translate(${x} ${y})`}>
        <path d="M0 0h4v67H0z" fill="#ceb077"/><path d="M-3-4h10v5H-3z" fill="#f2c67a"/>
        <path d="M4 4h26v24l-7-4-6 7-7-6-6 3z" fill={x < 200 ? '#2b9b91' : '#c16b4b'}/>
        <path d="M9 8h15v3H9zM14 13h5v8h-5z" fill={c}/>
      </g>)}
    </g>
    {!training && <>
      <g opacity=".52" fill="#203c40"><path d="M211 306h105v7H205v-4h6zM489 306h108v7H483v-4h6z"/></g>
      <Knight x={215} y={153} scale={4.05}/>
      <Knight x={599} y={153} scale={4.05} enemy/>
    </>}
    <g fill="#f5cf85">
      {Array.from({length: 22}, (_,i) => <rect key={i} x={180+(i*71)%460} y={145+(i*37)%105} width={i%4===0?3:2} height={i%4===0?3:2} opacity={.35+(i%4)*.13}/>)}
    </g>
    <g fill="#e6c47e" opacity=".8"><path d="M350 210h3v3h-3zM453 200h3v3h-3zM478 226h2v2h-2zM324 235h2v2h-2z"/></g>
    <path d="M0 344h800v26H0z" fill={`url(#${id}dots)`}/>
  </svg>;
}

export function DummyArt() {
  return <svg viewBox="0 0 64 68" className="dummy-art" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M7 61h49v4H7z" fill="#15272d" opacity=".8"/>
    <path d="M19 52h10v9h-4v3H12v-5h7zM37 52h10v7h8v5H39v-4h-2z" fill="#694530"/>
    <path d="M20 54h8v6h-8zM39 54h7v6h-7z" fill="#c08a50"/>
    <path d="M16 23h33l5 7v23l-8 5H20l-8-6V31z" fill="#62422f"/>
    <path d="M17 25h30l4 6v20l-6 4H21l-6-5V32z" fill="#b77b40"/>
    <path d="M20 26h4v27h-4zM32 26h4v28h-4zM44 27h3v24h-3z" fill="#8c5835"/>
    <path d="M21 34h20v3h3v12h-4v3H24v-3h-4V37h1z" fill="#593b30"/>
    <path d="M24 36h15v2h3v10h-4v2H26v-3h-4V39h2z" fill="#e0aa64"/>
    <path d="M28 39h9v2h3v5h-3v2h-9v-2h-3v-5h3z" fill="#a45536"/>
    <path d="M30 41h5v5h-5z" fill="#f3c478"/>
    <path d="M20 8h11v2H20zM18 12h2v8h-2zM27 9h7v2h-7zM23 28h7v2h-7zM38 28h8v2h-8zM17 32h3v14h-3zM46 33h3v12h-3zM10 33h3v3h-3z" fill="#f6c77c"/>
    <path d="M11 28h5v18h-6v-4H7V33h4zM50 28h5v4h4v11h-4v5h-5z" fill="#8c5b38"/>
    <path d="M9 32h6v9H9zM52 33h5v9h-5z" fill="#cc9252"/>
    <path d="M20 5h24v3h4v15h-4v4H20v-4h-4V9h4z" fill="#62422f"/>
    <path d="M20 7h23v3h3v12h-4v3H21v-4h-3V11h2z" fill="#c38b4d"/>
    <path d="M23 9h4v13h-4zM37 9h4v13h-4z" fill="#9a6338"/>
    <path d="M22 13h7v4h-7zM35 13h7v4h-7z" fill="#44382d"/>
    <path d="M28 21h9v2h-9z" fill="#674633"/>
    <path d="M18 4h29v4H18zM15 8h35v3H15z" fill="#d6a45d"/>
  </svg>;
}

const palettes = {
  teal: ['#1c4448','#398c80','#8dd5b5'], blue: ['#243f58','#477e9d','#a6d7db'],
  orange: ['#553729','#c2733d','#f5c278'], violet: ['#3e345b','#795f9c','#cfb6e3'],
  gold: ['#51412b','#aa783c','#f1c56d'],
};
export function CardArt({ card }) {
  const [dark, mid, light] = palettes[card.color] || palettes.teal;
  const id = useId().replace(/:/g, '');
  const art = card.art;
  return <svg className="card-art" viewBox="0 0 160 86" preserveAspectRatio="xMidYMid slice" aria-hidden="true" shapeRendering="crispEdges">
    <defs><radialGradient id={id + 'a'}><stop stopColor={mid}/><stop offset="1" stopColor={dark}/></radialGradient></defs>
    <path d="M0 0h160v86H0z" fill={`url(#${id}a)`}/>
    <g stroke={light} opacity=".12" strokeWidth="2">
      <path d="M0 73L59 0M20 86L89 0M62 86L130 0M103 86l57-67M0 30l160 25"/>
    </g>
    <g fill={light} opacity=".5">{Array.from({length: 15}, (_,i) => <rect key={i} x={(i*43+11)%153} y={(i*19+7)%78} width={i%3+1} height={i%3+1}/>)}</g>
    <g transform="translate(47 8) scale(1.65)">
      {(art === 'dragon' || art === 'frostDragon') && <>
        <path d="M2 20l7-9 8 3 5-11 3 7 8-5-2 11 7 5-4 9-12 5-13-3-7 3 4-10z" fill={dark}/>
        <path d="M5 20l7-6 7 4 5-11 1 8 8-6-3 10 6 4-4 7-11 5-11-4-5 3 4-9z" fill={mid}/>
        <path d="M17 18l7-8 1 8 8-5-3 8 5 3-7 2-5-4-7 4-8-2z" fill={light}/>
        <path d="M24 20l7-2-2 5h-5z" fill={dark}/><path d="M26 20h4v2h-4z" fill="#ffe6a8"/>
        <path d="M14 22l8 3 9-1-2 5-10 3-6-4z" fill={mid}/>
        <path d="M20 28h3v3h-3zM26 27h3v3h-3zM8 19l5-2 2 4-5 2z" fill={light}/>
        {art === 'frostDragon' && <path d="M10 14L7 4l7 6 3-9 3 9-4 7zM5 22l-3-8 6 5z" fill={light}/>}
      </>}
      {art === 'ice' && <>
        <path d="M20 1l9 12 7 5-5 15-11 5-12-6-5-14 9-6z" fill={mid}/>
        <path d="M20 3l4 15-5 17-7-15zM29 12l5 7-7 12-3-10zM8 17l6 5-3 8-6-11z" fill={light}/>
        <path d="M20 5l-4 15 4 10 3-12z" fill="#e4f3ed"/>
      </>}
      {art === 'scroll' && <>
        <path d="M8 5h24l4 5-3 5v16l-5 5H7l-4-5 4-5V10z" fill={mid}/>
        <path d="M10 8h19l3 3-3 4v15H9l2-4V12z" fill={light}/>
        <path d="M14 14h12v2H14zM13 19h13v2H13zM13 24h9v2h-9z" fill={dark}/>
        <path d="M6 29h24l-2 4H8z" fill={mid}/>
      </>}
      {art === 'helm' && <><path d="M3 12h4V7h7V3h15v4h5v5h4v18h-5v5H9v-5H3z" fill={dark}/><path d="M6 13h4V9h7V5h10v4h6v4h3v14h-5v6H12v-5H6z" fill={mid}/><path d="M9 13h5V9h12v4H14v8H9z" fill={light}/><path d="M15 18h20v5H15z" fill={dark}/><path d="M24 19h6v2h-6z" fill={light}/></>}
      {art === 'fire' && <><path d="M17 2h4v8h5v6h4v-5h3v10h4v9l-7 6H13l-8-7v-9h4v5h4V13h4z" fill={mid}/><path d="M19 12h4v10h5v-4h3v10l-6 7H15l-5-6v-6h5v4h4z" fill={light}/><path d="M20 24h4v8h-7z" fill="#fff0b0"/></>}
      {art === 'shield' && <><path d="M4 7l16-5 16 5v17l-5 8-11 7-11-7-5-8z" fill={dark}/><path d="M7 9l13-4 13 4v14l-4 7-9 6-9-6-4-7z" fill={light}/><path d="M11 12l9-3 9 3v10l-4 6-5 4-5-4-4-6z" fill={mid}/><path d="M18 13h4v14h-4zM14 18h12v3H14z" fill={light}/></>}
      {art === 'trap' && <><path d="M3 28l17-9 17 9-17 10z" fill={mid}/><path d="M3 25l17-9 17 9-17 9z" fill={light}/><path d="M9 25l11-6 11 6-11 6z" fill={dark}/><path d="M15 23l-4-13 8 9 2-16 4 16 7-9-5 16-7 4z" fill={mid}/><path d="M19 16h4v9h-4z" fill={light}/></>}
      {art === 'rune' && <><path d="M20 2l17 17-17 18L3 19z" fill={mid}/><path d="M20 5l14 14-14 15L6 19z" fill={light}/><path d="M20 9l10 10-10 11-10-11z" fill={dark}/><path d="M19 12h3v5h5v3h-5v7h-3v-7h-5v-3h5z" fill={light}/></>}
      {art === 'wave' && <><path d="M3 25l9-9 6 3 9-10 10 5-5 9-8-1-8 10z" fill={mid}/><path d="M3 22l9-9 6 3 9-10 10 5-4 5-6-3-9 10-6-3-7 7z" fill={light}/><path d="M8 31l9-8 6 3 9-7 4 4-12 10-7-3-6 5z" fill={light}/></>}
      {art === 'sword' && <><path d="M29 1h7v9L19 27l-5-5z" fill={mid}/><path d="M30 3h4v6L18 25l-3-3z" fill={light}/><path d="M9 19l13 12-3 3L6 22z" fill={light}/><path d="M13 26l4 4-8 8-4-4z" fill={mid}/></>}
      {art === 'banner' && <><path d="M8 3h4v35H8z" fill={light}/><path d="M12 5h23v22l-6-4-6 6-6-5-5 3z" fill={mid}/><path d="M16 9h15v3H16zM21 14h5v7h-5z" fill={light}/></>}
      {art === 'battery' && <><path d="M13 3h14v4h5v25h-5v4H13v-4H8V7h5z" fill={mid}/><path d="M12 9h16v20H12z" fill={dark}/><path d="M20 10h5l-5 8h5l-10 10 3-9h-4z" fill={light}/></>}
      {art === 'staff' && <><path d="M21 14h4L15 38h-4z" fill={light}/><path d="M24 1l10 7-4 11-9 3-6-9 2-8z" fill={mid}/><path d="M24 5l6 5-4 7-6-5z" fill={light}/></>}
      {art === 'crown' && <><path d="M3 9l8 7 8-13 8 13 9-7-4 22H8z" fill={light}/><path d="M8 26h24v6H8z" fill={mid}/><path d="M17 17h5v7h-5z" fill={dark}/><path d="M9 33h22v3H9z" fill={light}/></>}
    </g>
  </svg>;
}
