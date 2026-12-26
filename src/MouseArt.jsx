import React from 'react';

// All pieces use the same 48-pixel grid so a knight can also be drawn on the field.
const colors = {
  mouseCaptain:'#ed5061', mouseScout:'#55d9bd', mouseTrooper:'#a7cc55',
  mouseSword:'#ff944e', mouseShield:'#639fec', mouseThrower:'#d893eb',
  mouseTwins:'#26c3d1', mouseEgg:'#ffcb47', mouseCharge:'#ff583e',
  mouseAid:'#e65e8f', mouseRally:'#efad39',
};
const ink='#251d38', gold='#ffc05b', steel='#91aec7', shine='#fff4d5';

function Blade({turn=0}) {
  return <g transform={'rotate('+turn+' 40 29)'}>
    <path fill={ink} d="M39 6h3v4h2v15h2v5h-4v7h-5v-7h-4v-5h4V10h2z"/>
    <path fill="#eaf9ff" d="M40 10h1v3h1v12h-3V13h1z"/>
    <path fill={steel} d="M41 14h1v11h-1z"/>
    <path fill={gold} d="M35 26h10v2H35zM39 31h2v4h-2z"/>
  </g>;
}
function Guard({color}) {
  return <g stroke={ink} strokeWidth="2">
    <path fill={gold} d="M4 23l8-3 8 3v12l-8 7-8-7z"/>
    <path fill={color} stroke="none" d="M6 25l6-2 6 2v9l-6 5-6-5z"/>
    <path fill={shine} stroke="none" d="M12 25l4 6-4 5-4-5z"/>
  </g>;
}
function Knight({id}) {
  const color=colors[id];
  const chief=id==='mouseCaptain';
  const egg=id==='mouseEgg';
  const twins=id==='mouseTwins';
  return <g>
    <path fill="none" stroke={ink} strokeWidth="4" d="M21 36H8v-3H4v-7h4"/>
    <path fill="none" stroke="#ed927e" strokeWidth="2" d="M21 36H8v-3H4v-7h4"/>
    <path fill={ink} d="M15 24h15v4h4v10h3v5H23v-4h-3v4H9v-5h4V28h2z"/>
    <path fill={color} d="M14 28h14v6H18v3H8z"/>
    <path fill={steel} d="M19 28h12v8H19zM12 39h6v2h-6zM25 39h9v2h-9z"/>
    <path fill={shine} d="M21 28h8v4h-8z"/>
    <path fill={gold} d="M19 34h13v2H19z"/>
    <path fill={color} stroke={ink} strokeWidth="2" d="M20 14V6l-7-2h10l5 3-4 7z"/>
    <path fill={ink} d="M17 10h10V7h8v2h3v8h-4v5h4v5h-6v3H16v-3h-4v-7H8V10h3V7h7z"/>
    <path fill="#efa08e" d="M11 11h5v6h-5zM30 10h5v5h-5z"/>
    <path fill="#bd8a6d" d="M16 14h14v9h4v4h-5v1H17v-4h-3v-6h2z"/>
    <path fill={shine} d="M21 22h11v2h3v2h-4v2h-9zM26 28h3v3h-3z"/>
    <path fill={ink} d="M25 18h4v5h-4zM33 22h4v3h-4zM18 23h3v1h-3z"/>
    <path fill="#fff" d="M26 18h2v2h-2z"/>
    <path fill={egg ? shine : chief ? gold : steel} stroke={ink} strokeWidth="1.5"
      d="M13 18v-4h3v-3h3V9h9v2h3v3h2v3h-9v4h-4v3h-6z"/>
    <path fill="#ffffff" d="M17 13h4v-2h4v2h-3v2h-5z"/>
    <path fill={chief ? '#d8752e' : '#546786'} d="M15 17h7v2h-4v3h-3z"/>
    <path fill={color} d="M16 28h5v2h9v2H19zM13 29h6v2h-6z"/>
    {chief && <path fill={gold} stroke={ink} strokeWidth="1.4" d="M15 5l6 3 3-6 3 6 5-3-2 7H17z"/>}
    {egg ? <path fill={shine} stroke={ink} strokeWidth="2" d="M11 30l7 4 5-5 6 6 6-4v6l-6 6H17l-6-6z"/>
      : id==='mouseThrower' ? <g>
        <path fill="#e79862" stroke={ink} strokeWidth="2" d="M32 29v-9l4 4h5l4-4v13H32z"/>
        <path fill={ink} d="M34 26h2v3h-2zM41 26h2v3h-2z"/>
        <path fill={shine} d="M37 29h3v2h-3z"/>
      </g> : id==='mouseShield' ? <g transform="translate(21 -4) scale(1.14)"><Guard color={color}/></g>
        : <Blade turn={id==='mouseSword' ? -12 : 10}/>}
    {twins && <g transform="translate(48 0) scale(-1 1)"><Blade turn={8}/></g>}
    {(chief || id==='mouseTrooper' || id==='mouseShield') && <Guard color={color}/>}
    {id==='mouseScout' && <path fill={shine} d="M0 19h10v2H0zM3 23h9v1H3zM1 39h7v1H1z"/>}
  </g>;
}

export function MouseArt({id,field}) {
  const color=colors[id];
  const charge=id==='mouseCharge', rally=id==='mouseRally', aid=id==='mouseAid';
  return <svg className="card-art pixel-sprite faction-art" viewBox={field?'0 0 48 48':'0 0 96 54'}
    aria-hidden="true" shapeRendering="crispEdges" preserveAspectRatio="xMidYMid slice">
    {!field && <g>
      <path fill="#241d39" d="M0 0h96v54H0z"/>
      <path fill={color} opacity=".26" d="M0 0h96v54H0z"/>
      <circle cx="48" cy="26" r="23" fill={color} opacity=".65"/>
      <circle cx="48" cy="26" r="19" fill={gold} opacity=".48"/>
      <path fill={ink} opacity=".72" d="M0 30h6V17h3v4h4v-4h3v14h6v-5h5v9h42V24h5v6h5V15h4v4h5v-4h3v16h5v23H0z"/>
      <path fill={gold} d="M12 25h2v4h-2zM82 23h2v5h-2zM87 24h2v4h-2zM1 44h94v1H1zM9 48h16v1H9zM70 48h14v1H70z"/>
      <path fill={shine} d="M19 8h1v5h-1zM17 10h5v1h-5zM74 34h1v5h-1zM72 36h5v1h-5zM13 34h2v2h-2zM70 9h2v2h-2z"/>
      <ellipse cx="48" cy="46" rx="19" ry="3" fill="#15132a"/>
    </g>}
    {rally && <><g transform="translate(5 17) scale(.72)"><Knight id="mouseShield"/></g>
      <g transform="translate(91 17) scale(-.72 .72)"><Knight id="mouseSword"/></g></>}
    {charge && <path fill={gold} d="M5 28h40v3H5zM11 34h25v3H11zM2 40h28v2H2z"/>}
    <g transform={field?'':charge?'translate(19 4) rotate(14 24 24)':'translate(24 3)'}>
      <Knight id={rally?'mouseCaptain':charge?'mouseSword':aid?'mouseTrooper':id}/>
    </g>
    {aid && <path fill={shine} stroke="#bc244a" strokeWidth="2" d="M64 9h6v6h6v6h-6v6h-6v-6h-6v-6h6z"/>}
    {charge && <path fill={shine} stroke={ink} strokeWidth="2" d="M63 10l16 16-16 16v-9l7-7-7-7z"/>}
  </svg>;
}
