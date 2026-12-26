import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLanHttp, lanAddresses } from './http.mjs';
import { attachRooms } from './rooms.mjs';

export function createLanServer() {
  const { server, wss } = createLanHttp();
  attachRooms(wss);
  return server;
}

function start() {
  const port = Number(process.env.PORT || 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('请将 PORT 设置为 1 到 65535 之间的整数。');
    process.exitCode = 1;
    return;
  }
  const server = createLanServer();
  server.on('error', error => {
    server.close();
    if (error.code === 'EADDRINUSE') {
      console.error('端口 ' + port + ' 已被占用。请先关闭已启动的服务，或在 PowerShell 中换个端口重试。');
      console.error("$env:PORT='" + (port === 8788 ? 8789 : 8788) + "'; npm run lan");
    } else {
      console.error('局域网服务启动失败', error.message);
    }
    process.exitCode = 1;
  });
  server.listen(port, '0.0.0.0', () => {
    console.log('本机打开  http://127.0.0.1:' + port + '/#/online');
    console.log('将 UU 云联机虚拟网卡或同一局域网对应的地址发给好友。');
    for (const { name, url } of lanAddresses(port)) console.log('  ' + name + '  ' + url + '/#/online');
    console.log('对战期间请保持此窗口开启，按 Ctrl+C 停止服务。');
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start();
