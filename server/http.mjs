import { existsSync, readdirSync, readFile } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'], ['.ico', 'image/x-icon'], ['.woff2', 'font/woff2'],
]);

// Index the built files once. Requests only select a key, never a filesystem path.
function indexFiles(directory, prefix = '/', files = new Map()) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = join(directory, entry.name);
    const url = prefix + entry.name;
    if (entry.isDirectory()) indexFiles(path, url + '/', files);
    else if (entry.isFile()) files.set(url, path);
  }
  return files;
}

export function lanAddresses(port, interfaces = networkInterfaces()) {
  const result = [];
  for (const [name, list] of Object.entries(interfaces)) {
    for (const { address, internal, family } of list ?? []) {
      if (!internal && family === 'IPv4') result.push({ name, url: 'http://' + address + ':' + port });
    }
  }
  const priority = entry => Number(/uu|网易/i.test(entry.name));
  return result.sort((a, b) => priority(b) - priority(a));
}

export function isLoopback(address) {
  return address === '::1' || /^(?:::ffff:)?127\./.test(address);
}

export function createLanHttp(root = dist) {
  // Room tests can run before Vite builds the frontend.
  const files = existsSync(root) ? indexFiles(root) : null;
  const server = createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-cache');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let path;
    try {
      path = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (path === '/api/lan') {
      const addresses = isLoopback(req.socket.remoteAddress) ? lanAddresses(req.socket.localPort) : [];
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ addresses }));
      return;
    }
    if (!files) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }).end('请用 npm run lan 构建并启动游戏。');
      return;
    }
    const file = files.get(path === '/' ? '/index.html' : path);
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': mime.get(extname(file)) ?? 'application/octet-stream',
        'Content-Length': data.length,
      });
      res.end(data);
    });
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    const { host, origin } = req.headers;
    if (req.url !== '/ws' || !host || (origin !== undefined && origin !== 'http://' + host)) {
      socket.on('error', () => socket.destroy());
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, ws => {
      ws.on('error', () => ws.terminate());
      wss.emit('connection', ws, req);
    });
  });
  server.on('close', () => wss.close());
  return { server, wss };
}
