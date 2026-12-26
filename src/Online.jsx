import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Users } from 'lucide-react';
import { validateDeck } from './cards.js';
import { TrainingArena } from './TrainingArena.jsx';

const local = 'http://127.0.0.1:8787/#/online';
const loopback = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);

function HostGuide() {
  return <aside className="panel panel-body lan-help">
    <div className="eyebrow">LAN · 1 VS 1</div>
    <h2>如何和好友联机</h2>
    <ol>
      <li>两台电脑连接同一局域网，或先加入同一个 UU 云联机房间。</li>
      <li>房主双击「启动局域网联机.cmd」或运行 <code>npm run lan</code>，保持终端开启。默认端口为 TCP 8787。</li>
      <li>房主在终端提示的本机页面建房，选中好友能访问的网卡地址。使用 UU 时，核对虚拟 IP。</li>
      <li>好友用浏览器打开邀请链接，选择编队并加入。双方确认起手牌后开战。</li>
    </ol>
    <p className="muted">打不开邀请链接时，先核对房主 IP 和端口，再检查网络是否允许访问房主的 TCP 端口。</p>
  </aside>;
}

function Invite({ addresses, room, leave, locked }) {
  const [url,setUrl] = useState(addresses[0]?.url || (loopback ? '' : location.origin));
  const [copy,setCopy] = useState('复制邀请链接');
  const link = url && url+'/#/online?room='+room.code;
  const input = useRef(null);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy('已复制');
    } catch {
      input.current?.select();
      setCopy('链接已选中，请手动复制');
    }
  }
  return <section className="panel panel-body lan-invite">
    <div className="eyebrow">等待好友加入</div>
    <h2>房间号 <b>{room.code}</b></h2>
    <p className="muted">{room.name} 已就位。{locked && '请另行告知好友房间密码。'}</p>
    {addresses.length > 0 && <label className="field">邀请地址
      <select value={url} onChange={e => {setUrl(e.target.value); setCopy('复制邀请链接');}}>
        {addresses.map(a => <option key={a.url} value={a.url}>{a.name} · {a.url}</option>)}
      </select>
    </label>}
    {link ? <>
      <label className="field">好友打开此链接加入<input ref={input} readOnly value={link} onFocus={e => e.target.select()}/></label>
      <button className="primary-action enabled" onClick={copyLink}><Copy size={16}/>{copy}</button>
    </> : <p className="notice">未检测到可分享的网卡地址。请连接局域网或 UU 后重新建房。</p>}
    <button className="secondary-action wide" onClick={leave}>关闭房间</button>
  </section>;
}

export function Online({ store, onCard }) {
  const invite = new URLSearchParams(location.hash.split('?')[1]).get('room') || '';
  const [tab,setTab] = useState(invite || !loopback ? '加入房间' : '创建房间');
  const [code,setCode] = useState(invite);
  const [name,setName] = useState('');
  const [password,setPassword] = useState('');
  const [info,setInfo] = useState(location.hostname.endsWith('.github.io') ? false : null);
  const [error,setError] = useState('');
  const [room,setRoom] = useState(null);
  const [busy,setBusy] = useState(false);
  const socket = useRef(null);
  const join = tab === '加入房间';
  const decks = store.decks.filter(d => !validateDeck(d.ids));
  const deck = decks.find(d => d.id === store.activeId) || decks[0];

  useEffect(() => {
    if (location.hostname.endsWith('.github.io')) return;
    const controller = new AbortController();
    fetch('./api/lan',{signal:controller.signal})
      .then(r => r.json())
      .then(data => setInfo(Array.isArray(data.addresses) ? data : false))
      .catch(() => { if (!controller.signal.aborted) setInfo(false); });
    return () => {
      controller.abort();
      const ws = socket.current;
      socket.current = null;
      ws?.close();
    };
  }, []);
  useEffect(() => {
    if (!error || !room?.game) return;
    const timer = setTimeout(() => setError(''),3500);
    return () => clearTimeout(timer);
  }, [error,!!room?.game]);

  const send = useCallback(action => {
    const ws = socket.current;
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(action));
  }, []);
  function leave() {
    const ws = socket.current;
    socket.current = null;
    ws?.close();
    setRoom(null); setBusy(false); setError('');
  }
  function enter(e) {
    e.preventDefault();
    if (busy || !deck) return;
    leave();
    setBusy(true);
    const ws = new WebSocket(new URL('/ws',location.origin.replace(/^http/,'ws')));
    socket.current = ws;
    ws.onopen = () => {
      if (socket.current === ws) send({type:join?'join':'create',code,deck:deck.ids,password,
        name:name.trim() || (join?'挑战者':'房主')});
    };
    ws.onmessage = e => {
      if (socket.current !== ws) return;
      const data = JSON.parse(e.data);
      setBusy(false);
      if (data.type === 'error') setError(data.message);
      if (data.type === 'room') setRoom(data);
      if (data.type === 'left') { leave(); setError('对方已离开，房间已关闭。'); }
    };
    ws.onclose = () => {
      if (socket.current !== ws) return;
      leave();
      setError('与房主的连接已断开。请检查网络和联机服务，再重新建房或加入。');
    };
  }
  const notice = error && <p role="alert" className="lan-error">{error}</p>;
  if (room?.game) return <>
    <TrainingArena room={room} send={send} leave={leave} onCard={onCard}/>
    {notice}
  </>;
  return <div className="lan-layout">
    {info === null ? <p role="status">正在连接局域网服务…</p>
      : !info ? <div className="panel panel-body">
        <h2>请打开房主的联机页面</h2>
        <p className="muted">当前页面没有连接房间服务。房主启动服务后可从下方进入，好友请使用房主分享的链接。</p>
        <a className="primary-action enabled" href={local}>打开本机联机服务</a>
        <a className="secondary-action wide" href="https://github.com/Link-304/double-king-cards-play/archive/refs/heads/main.zip">下载房主端项目（ZIP）</a>
      </div>
      : room ? <Invite addresses={info.addresses} room={room} leave={leave} locked={!!password}/>
      : <section className="panel narrow-panel">
        <div className="tabs" role="tablist">{['创建房间','加入房间'].map(label =>
          <button role="tab" aria-selected={tab===label} className={tab===label?'selected':''} key={label}
            onClick={() => { leave(); setTab(label); }}>{label}</button>)}</div>
        <form className="panel-body" onSubmit={enter}>
          <p className="muted">已连接 {location.host}</p>
          <label className="field">昵称<input value={name} placeholder={join?'挑战者':'房主'} maxLength={16} onChange={e => setName(e.target.value)}/></label>
          <label className="field">选择编队<select disabled={!deck} value={deck?.id || ''} onChange={e => store.activate(e.target.value)}>
            {!deck && <option value="">暂无可用编队</option>}
            {decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select></label>
          {!deck && <a href="#/build" className="text-link">前往构筑，保存一套标准 20 张编队</a>}
          {join && <label className="field">房间号<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6 位游戏房间号" value={code} onChange={e => setCode(e.target.value.replace(/\D/g,''))}/></label>}
          <label className="field">房间密码（可选）<input type="password" autoComplete="off" value={password} maxLength={32} placeholder={join?'没有密码可留空':'仅用于本次房间'} onChange={e => setPassword(e.target.value)}/></label>
          {notice}
          <button className="primary-action enabled" disabled={!deck || busy}><Users size={16}/>{busy?'正在连接…':tab}</button>
        </form>
      </section>}
    <HostGuide/>
  </div>;
}
