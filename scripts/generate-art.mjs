// Original pixel artwork. Run with node scripts/generate-art.mjs.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const out = fileURLToPath(new URL('../public/art/', import.meta.url));
mkdirSync(out, { recursive: true });
let seed = 72941;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const rgb = c => Array.isArray(c) ? c : [
  parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16),
];
function mix(a, b, t) {
  a = rgb(a); b = rgb(b); t = Math.max(0, Math.min(1, t));
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}
class Raster {
  constructor(w, h) { this.w = w; this.h = h; this.data = Buffer.alloc(w * h * 4); }
  dot(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const p = (y * this.w + x) * 4, v = rgb(c);
    this.data[p] = v[0]; this.data[p + 1] = v[1]; this.data[p + 2] = v[2]; this.data[p + 3] = 255;
  }
  rect(x, y, w, h, c) {
    for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, Math.round(y + h)); j++)
      for (let i = Math.max(0, Math.round(x)); i < Math.min(this.w, Math.round(x + w)); i++) this.dot(i, j, c);
  }
  line(x, y, X, Y, c, size = 1) {
    x = Math.round(x); y = Math.round(y); X = Math.round(X); Y = Math.round(Y);
    const dx = Math.abs(X - x), dy = -Math.abs(Y - y), sx = x < X ? 1 : -1, sy = y < Y ? 1 : -1;
    let e = dx + dy;
    while (true) {
      this.rect(x, y, size, size, c);
      if (x === X && y === Y) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x += sx; }
      if (e2 <= dx) { e += dx; y += sy; }
    }
  }
  poly(points, color) {
    const ys = points.map(p => p[1]);
    for (let y = Math.max(0, Math.ceil(Math.min(...ys))); y <= Math.min(this.h - 1, Math.floor(Math.max(...ys))); y++) {
      const xs = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [x1, y1] = points[j], [x2, y2] = points[i];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.max(0, Math.ceil(xs[i])); x <= Math.min(this.w - 1, Math.floor(xs[i + 1])); x++)
          this.dot(x, y, typeof color === 'function' ? color(x, y) : color);
    }
  }
  ellipse(x, y, rx, ry, c) {
    for (let j = Math.max(0, Math.ceil(y - ry)); j <= Math.min(this.h - 1, y + ry); j++)
      for (let i = Math.max(0, Math.ceil(x - rx)); i <= Math.min(this.w - 1, x + rx); i++)
        if (((i - x) / rx) ** 2 + ((j - y) / ry) ** 2 <= 1) this.dot(i, j, typeof c === 'function' ? c(i, j) : c);
  }
  blit(src, x, y, s = 1, flip = false) {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const p = (j * src.w + i) * 4;
      if (src.data[p + 3]) this.rect(x + (flip ? src.w-1-i : i) * s, y + j * s, s, s, [...src.data.subarray(p, p + 3)]);
    }
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type), payload = Buffer.concat([name, data]);
  let crc = 0xffffffff;
  for (const b of payload) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  const size = Buffer.alloc(4), end = Buffer.alloc(4);
  size.writeUInt32BE(data.length); end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, payload, end]);
}
function save(name, img, scale = 1) {
  const w = img.w * scale, h = img.h * scale, header = Buffer.alloc(13);
  header.writeUInt32BE(w); header.writeUInt32BE(h, 4); header[8] = 8; header[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const src = (Math.floor(y / scale) * img.w + Math.floor(x / scale)) * 4;
    const dst = y * (w * 4 + 1) + 1 + x * 4;
    img.data.copy(raw, dst, src, src + 4);
  }
  writeFileSync(join(out, name + '.png'), Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}
const ink = '#183344', gold = '#e4b963', glint = '#ffe6a2';
function refineSprite(src) {
  // Add half-pixel bevels and sparse surface glints to the authored silhouettes.
  const dst=new Raster(src.w*2,src.h*2);
  const sample=(x,y)=>{
    if(x<0||y<0||x>=src.w||y>=src.h) return null;
    const p=(y*src.w+x)*4;
    return src.data[p+3] ? [...src.data.subarray(p,p+3)] : null;
  };
  for(let y=0;y<src.h;y++) for(let x=0;x<src.w;x++) {
    const c=sample(x,y);
    if(!c) continue;
    const up=sample(x,y-1), left=sample(x-1,y), down=sample(x,y+1);
    const luminance=c[0]+c[1]+c[2];
    for(let v=0;v<2;v++) for(let u=0;u<2;u++) {
      let tone=c;
      if(luminance>240 && ((!up&&v===0)||(!left&&u===0))) tone=mix(c,'#f7e9bc',.24);
      else if(!down&&v===1) tone=mix(c,'#19384b',.22);
      else if(luminance>300 && (x*17+y*11)%13===0 && u===0 && v===0) tone=mix(c,'#fff0c7',.32);
      else if(u===1&&v===1) tone=mix(c,'#24475a',.045);
      dst.dot(x*2+u,y*2+v,tone);
    }
  }
  return dst;
}
function knight(warm = false) {
  const a = new Raster(56, 72);
  const dark = warm ? '#753f37' : '#21576b', mid = warm ? '#c86c40' : '#319c9a';
  const light = warm ? '#f0ab61' : '#80d9c2', shine = warm ? '#ffe09a' : '#c7f3d6';
  a.ellipse(27, 67, 23, 4, '#356963');
  // Cloak and its lit folds
  a.poly([[12,27],[28,24],[34,36],[30,56],[23,64],[7,61],[2,64],[6,47]], ink);
  a.poly([[13,29],[27,27],[30,39],[25,56],[20,61],[6,60],[10,43]], warm ? '#9b4938' : '#276779');
  a.poly([[13,33],[19,31],[14,54],[8,59]], mid);
  a.line(15,36,11,51,light); a.line(19,37,17,55,dark);
  // Far leg, boots and greaves
  a.poly([[23,46],[34,45],[39,57],[37,64],[44,65],[44,68],[31,68],[28,61]], ink);
  a.poly([[30,49],[34,49],[36,58],[33,63],[30,59]], dark);
  a.poly([[32,51],[35,53],[36,58],[32,59]], light);
  a.rect(32,64,10,2,'#73928e'); a.rect(34,64,6,1,'#bbd4b5');
  a.poly([[14,46],[25,47],[25,58],[20,64],[20,67],[7,68],[7,64],[13,61]], ink);
  a.poly([[16,49],[22,50],[21,58],[16,63],[12,62]], mid);
  a.poly([[16,50],[19,51],[17,58],[14,59]], light);
  a.rect(10,64,10,2,dark); a.rect(9,64,8,1,light); a.rect(8,67,12,1,'#607977');
  // Breastplate with separate bevels and a central gem
  a.poly([[15,27],[30,25],[38,31],[37,45],[31,51],[15,50],[10,40]], ink);
  a.poly([[16,29],[28,28],[35,32],[34,43],[29,47],[15,46],[12,39]], mid);
  a.poly([[16,30],[25,29],[29,32],[25,39],[15,40],[13,36]], light);
  a.poly([[29,32],[34,33],[33,43],[28,46],[24,43]], dark);
  a.line(15,32,23,30,shine); a.line(15,42,27,44,light);
  a.rect(15,46,17,3,'#76542e'); a.rect(15,46,16,1,gold);
  a.poly([[24,32],[27,36],[24,40],[21,36]], '#805733');
  a.poly([[24,33],[26,36],[24,38],[22,36]], '#fff0a6');
  a.dot(24,34,'#fffbd6'); a.rect(29,43,3,2,gold);
  // Helmet, visor, plume and gold trim
  a.poly([[12,11],[15,7],[25,5],[32,8],[36,13],[36,23],[32,28],[17,29],[11,24]], ink);
  a.poly([[14,12],[17,9],[26,8],[32,11],[34,15],[33,24],[29,26],[17,26],[13,22]], mid);
  a.poly([[15,13],[18,10],[26,9],[29,11],[20,12],[16,18]], light);
  a.line(16,13,22,10,shine); a.rect(13,17,3,5,gold);
  a.poly([[19,16],[34,15],[35,20],[30,22],[19,21]], '#142d40');
  a.line(21,16,32,16,'#5f8f92'); a.rect(27,18,5,1,'#ffdb79'); a.dot(30,18,'#fff0ad');
  a.rect(20,23,10,2,dark); a.rect(23,24,5,1,light);
  a.poly([[19,7],[16,3],[22,2],[28,5],[30,8],[25,8]], '#8d502e');
  a.poly([[18,3],[23,2],[28,5],[27,6],[21,5]], gold);
  a.line(19,3,24,3,glint);
  // Sword arm and blade
  a.poly([[33,29],[38,30],[41,38],[44,40],[42,45],[36,43],[31,36]], ink);
  a.poly([[34,30],[38,32],[39,37],[36,39],[32,35]], light);
  a.rect(37,39,6,4,'#ba8653'); a.rect(38,39,4,1,glint);
  a.poly([[39,39],[43,36],[50,10],[54,5],[54,15],[47,38],[43,42]], ink);
  a.poly([[42,36],[50,12],[53,8],[52,17],[45,37]], '#b6d4cd');
  a.line(44,33,52,12,'#eff5d9'); a.line(46,33,51,18,'#639ca8');
  a.line(37,37,47,40,'#815530',2); a.line(38,36,46,39,gold,2);
  // Shield with layered metal rim and enamel
  a.poly([[3,31],[14,28],[24,32],[23,45],[18,53],[12,57],[5,52],[1,43]], ink);
  a.poly([[4,33],[14,30],[22,34],[20,45],[16,51],[12,54],[6,49],[3,42]], '#916333');
  a.poly([[5,34],[14,32],[20,35],[18,44],[12,51],[7,47],[5,41]], gold);
  a.poly([[8,36],[14,34],[18,36],[17,43],[12,48],[8,44]], dark);
  a.poly([[9,37],[14,35],[16,37],[13,44],[9,43]], mid);
  a.poly([[13,36],[15,40],[12,44],[10,40]], light);
  a.dot(12,38,shine); a.dot(5,35,glint); a.dot(19,36,glint); a.dot(12,51,glint);
  // Rivets, engraved edges and a distinct crown on the opposing helm.
  for(const [x,y] of [[16,31],[19,30],[29,30],[32,33],[16,44],[30,43],[15,56],[18,55],[32,55]]) {
    a.dot(x,y,shine); a.dot(x+1,y+1,dark);
  }
  a.line(12,47,17,50,gold); a.dot(8,39,shine);
  if(warm) {
    a.poly([[13,12],[9,8],[8,3],[11,5],[17,9],[20,8]],ink);
    a.poly([[13,10],[10,5],[15,8],[18,9]],gold);
    a.poly([[29,9],[34,6],[37,2],[37,8],[33,13]],ink);
    a.poly([[31,9],[35,6],[36,4],[35,9],[33,11]],gold);
    a.line(14,9,19,7,glint);
  }
  return a;
}
const blueKnight = refineSprite(knight()), redKnight = refineSprite(knight(true));
save('knight-blue', blueKnight, 2); save('knight-gold', redKnight, 2);

function dummy() {
  const a = new Raster(52, 58);
  a.ellipse(26, 53, 23, 4, '#356963');
  a.poly([[12,43],[22,43],[21,52],[8,54],[7,50]], ink);
  a.poly([[30,43],[39,43],[43,50],[46,51],[46,54],[31,53]], ink);
  a.rect(10,50,10,2,'#a76d39'); a.rect(32,50,11,2,'#b77d41');
  a.poly([[9,20],[40,20],[45,26],[43,44],[36,48],[13,47],[7,40]], '#4d3531');
  a.poly([[11,22],[38,22],[42,27],[40,41],[34,45],[13,43],[9,38]], '#ad703e');
  for (let x = 12; x < 40; x += 6) {
    a.rect(x,25,2,17,'#75472f'); a.rect(x+2,25,1,14,'#d99c55');
    a.rect(x+3,28,2,1,'#e4aa61');
  }
  a.ellipse(25,34,10,10,'#5b3930'); a.ellipse(25,34,8,8,'#e0a357');
  a.ellipse(25,34,6,6,'#a95637'); a.ellipse(25,34,3,3,'#f4ce77');
  a.dot(24,33,'#fff2b1');
  a.rect(3,26,7,14,'#684631'); a.rect(4,27,5,10,'#c28a4d');
  a.rect(42,26,7,14,'#684631'); a.rect(43,27,5,10,'#d69b55');
  a.poly([[12,7],[17,3],[35,3],[40,8],[40,19],[36,23],[15,23],[11,19]], '#4f3931');
  a.poly([[14,8],[18,5],[34,5],[38,9],[37,18],[34,21],[16,20],[13,17]], '#bd8246');
  a.rect(15,6,20,2,'#e8b66c'); a.rect(17,8,2,11,'#8d5533'); a.rect(31,8,2,11,'#8d5533');
  a.rect(17,11,6,4,'#49352c'); a.rect(28,11,7,4,'#49352c');
  a.rect(18,11,3,1,'#f1c574'); a.rect(29,11,3,1,'#f1c574');
  a.rect(22,18,8,1,'#70432c'); a.rect(13,3,25,3,'#745032'); a.rect(14,3,23,1,'#efbc71');
  return a;
}
save('training-dummy', refineSprite(dummy()), 2);

function dragonSprite() {
  const a = new Raster(70, 54);
  a.ellipse(34,49,29,3,'#386b68');
  a.poly([[5,35],[1,24],[14,30],[22,22],[19,5],[35,16],[45,5],[44,23],[54,16],[65,20],[69,28],[65,35],[52,37],[46,45],[27,47],[13,43]],ink);
  a.poly([[8,34],[4,28],[16,34],[25,24],[23,10],[35,20],[42,12],[41,26],[55,19],[64,23],[66,29],[60,34],[48,34],[43,42],[28,44],[16,40]],'#367e9a');
  a.poly([[23,10],[35,20],[41,13],[37,30],[29,33]],'#65bec1');
  a.poly([[24,13],[32,21],[29,29]],'#b4e9cd');
  a.line(34,22,37,28,'#306d8b'); a.line(28,21,30,28,'#4e93a7');
  a.poly([[44,24],[52,19],[60,21],[65,26],[57,25],[50,29]],'#88d5ca');
  a.poly([[49,28],[60,26],[65,29],[60,33],[49,33]],'#4298ac');
  a.rect(54,25,7,3,'#20384b'); a.rect(57,25,3,2,'#ffe18a');
  a.poly([[49,19],[48,11],[53,16],[58,9],[58,19]],'#b9e5d4');
  a.line(58,33,64,31,'#b5e1c8'); a.rect(59,33,2,2,'#f3d798');
  a.poly([[20,39],[28,39],[29,47],[24,49],[16,49],[17,46],[20,44]],'#214d65');
  a.poly([[38,37],[46,36],[44,46],[50,48],[49,50],[37,49]],'#214d65');
  a.rect(19,46,6,2,'#81bcb3'); a.rect(39,46,6,2,'#81bcb3');
  for (const [x,y] of [[27,33],[31,35],[35,33],[39,35],[43,31]]) {
    a.poly([[x,y],[x+3,y+1],[x+1,y+4],[x-2,y+2]],'#75c4c1');
    a.dot(x,y,'#c4ead1');
  }
  return a;
}
save('dragon-blue', refineSprite(dragonSprite()), 2);

function cloud(a, x, y, s) {
  const pts = [[0,14],[8,14],[8,10],[19,10],[19,6],[28,6],[28,2],[41,2],[41,5],[51,5],[51,9],[61,9],[61,12],[73,12],[73,15],[0,15]];
  const tr = p => p.map(([u,v]) => [x+u*s,y+v*s]);
  a.poly(tr(pts),'#a1dcdd');
  a.poly(tr([[0,12],[10,12],[10,9],[20,9],[20,5],[29,5],[29,1],[41,1],[41,4],[50,4],[50,8],[59,8],[59,11],[69,11],[69,13],[0,13]]),'#e0f4e8');
  a.poly(tr([[20,9],[29,8],[30,5],[40,5],[43,8],[49,8],[49,10],[34,9]]),'#f5f8df');
  a.line(x+8*s,y+15*s,x+55*s,y+15*s,'#8bc9d4');
}
function ridge(a, y, amplitude, color, light, step) {
  const peaks=[];
  for(let x=-35;x<860;x+=step*(1.1+random()*1.8))
    peaks.push([x,y-amplitude*(.35+random()*.65)]);
  const points=[];
  for(let i=0;i<peaks.length-1;i++) {
    const [x0,y0]=peaks[i], [x1,y1]=peaks[i+1];
    for(let x=x0;x<x1;x+=3) {
      const t=(x-x0)/(x1-x0);
      const yy=y0+(y1-y0)*t + Math.sin(t*Math.PI)*amplitude*.25 + (random()-.5)*3;
      points.push([Math.round(x),Math.round(yy)]);
    }
  }
  a.poly([[0,370],...points,[800,370]],color);
  for(let i=0;i<peaks.length-1;i++) {
    const [x,Y]=peaks[i], [X]=peaks[i+1], w=X-x;
    a.poly([[x,Y+2],[x+w*.30,Y+amplitude*.35],[x+w*.73,y+4],[x+w*.1,y+2]],light);
    a.line(x,Y+2,x+w*.25,Y+amplitude*.28,light);
    for(let j=0;j<6;j++) {
      const xx=x+w*(.12+j*.085), yy=Y+amplitude*(.25+j*.1);
      if(yy<y) a.line(xx,yy,xx+4,yy+2,light);
    }
  }
}
function tower(a, x, y, w, h, roof = '#307a98') {
  const d=Math.round(w*.26);
  a.poly([[x,y],[x+w,y],[x+w+d,y+5],[x+w+d,y+h+4],[x+w,y+h],[x,y+h]],'#386a79');
  a.rect(x,y,w,h,'#82a9a2');
  a.poly([[x+w,y],[x+w+d,y+5],[x+w+d,y+h+4],[x+w,y+h]],'#4c8290');
  for (let yy=y+5;yy<y+h;yy+=6) {
    a.line(x,yy,x+w-1,yy,'#67948e');
    for (let xx=x+((yy-y)%12?3:0);xx<x+w;xx+=9) a.line(xx,yy-3,xx,yy,'#729991');
  }
  for (let yy=y+9;yy<y+h-7;yy+=15) for (let xx=x+5;xx<x+w-5;xx+=11) {
    a.rect(xx,yy,5,8,'#305f6c'); a.rect(xx+1,yy+1,3,5,'#e7b76a');
    a.rect(xx+1,yy+1,1,4,'#ffe6a0'); a.rect(xx-1,yy+8,7,1,'#a9c3aa');
  }
  a.rect(x-2,y-2,w+4,4,'#557d7b'); a.rect(x-2,y-3,w+4,2,'#b2c8a7');
  a.poly([[x-5,y-3],[x+w*.48,y-w*.72],[x+w+d+3,y+2],[x+w,y-1]],'#28566f');
  a.poly([[x-2,y-5],[x+w*.48,y-w*.68],[x+w-1,y-4]],roof);
  a.poly([[x+w*.48,y-w*.68],[x+w+d,y],[x+w-1,y-4]],'#245c7e');
  a.line(x-1,y-5,x+w*.48,y-w*.68,'#79c2bd');
  for (let n=1;n<5;n++) {
    const t=n/5, yy=y-w*.68*(1-t)-4;
    a.line(x+w*.48*(1-t)+x*t,yy,x+w*.48*(1-t)+(x+w-1)*t,yy,'#458d9c');
  }
  a.rect(x+w*.48-1,y-w*.72-5,2,6,'#d8aa57'); a.dot(x+w*.48-1,y-w*.72-6,glint);
}
function banner(a,x,y,s=1, warm=false) {
  a.rect(x,y,2*s,49*s,'#735b3f'); a.rect(x,y,1*s,47*s,'#e6c77b');
  a.rect(x-3*s,y,21*s,2*s,gold);
  const p = [[2,3],[16,3],[16,24],[11,21],[7,25],[2,22]].map(([u,v])=>[x+u*s,y+v*s]);
  a.poly(p,warm?'#ad553e':'#168b91');
  a.line(x+3*s,y+4*s,x+3*s,y+20*s,glint);
  a.poly([[x+9*s,y+7*s],[x+13*s,y+13*s],[x+9*s,y+19*s],[x+5*s,y+13*s]],gold);
  a.dot(x+9*s,y+12*s,glint);
}
function palace(a) {
  // A stepped gatehouse with a lit arch, copper roofs and projecting balconies.
  a.rect(573,152,72,25,'#426e76');
  a.rect(575,153,64,22,'#91aaa0');
  for(let y=156;y<175;y+=5) {
    a.line(575,y,639,y,'#718e89');
    for(let x=576+(y%2)*4;x<640;x+=9) a.line(x,y-3,x,y,'#7b9991');
  }
  a.poly([[569,151],[583,141],[636,141],[648,151],[641,155],[573,155]],'#285f79');
  a.poly([[571,149],[585,143],[633,143],[642,150]],'#388da0');
  for(let x=582;x<635;x+=5) a.line(x,145,x-3,150,'#64aeb0');
  a.rect(573,151,70,2,'#d6b16e');
  tower(a,597,128,27,46,'#38869c');
  a.ellipse(610,163,7,9,'#355f67'); a.rect(603,162,15,14,'#355f67');
  a.ellipse(610,163,5,7,'#e3b96c'); a.rect(605,163,11,12,'#a87b48');
  for(let x=607;x<=614;x+=3) a.line(x,165,x,173,'#d3a45f');
  a.rect(600,148,29,2,'#d1b477'); a.rect(600,150,29,2,'#526e6d');
  for(const x of [579,587,628,636]) {
    a.rect(x,158,4,9,'#426b70'); a.rect(x+1,159,2,6,'#e7bd74');
    a.rect(x-1,167,6,1,'#bdc2a0');
  }
  a.rect(593,173,35,3,'#a6b6a0'); a.rect(590,176,41,2,'#5c857e');
}
function gardenPlant(a,x,y,s=1) {
  const P=(pts,c)=>a.poly(pts.map(([u,v])=>[x+u*s,y+v*s]),c);
  a.ellipse(x,y,12*s,3*s,'#377a70');
  P([[-10,0],[-13,-9],[-6,-6],[-8,-15],[-2,-10],[0,-21],[4,-12],[9,-17],[8,-8],[14,-11],[10,-1]],'#397d68');
  P([[-9,-2],[-11,-8],[-4,-5],[-6,-12],[-1,-8],[1,-18],[3,-10],[8,-14],[6,-5],[12,-9],[8,-2]],'#69ad78');
  a.line(x-4*s,y-4*s,x-6*s,y-10*s,'#a3cf84');
  a.line(x+1*s,y-5*s,x+2*s,y-13*s,'#a3cf84');
  if(Math.round(x)%2===0) {
    a.rect(x+5*s,y-10*s,3*s,3*s,'#e49b61');
    a.dot(x+6*s,y-10*s,'#ffe0a0');
  }
}
function scene() {
  const a=new Raster(800,370);
  for (let y=0;y<370;y++) for (let x=0;x<800;x++) {
    let c = y<145 ? mix('#267fc5','#8bd7e3',y/145) : mix('#8bd7e3','#e3d59c',(y-145)/80);
    const glow=Math.max(0,1-Math.hypot(x-548,y-67)/110);
    if(y<145) c=mix(c,'#f4db9a',glow*glow*.55);
    a.dot(x,y,c);
  }
  // Sunlight has discrete colour bands and a stepped, textured edge.
  a.ellipse(548,67,34,34,'#bd955a');
  a.ellipse(547,65,32,32,(x,y)=>mix('#fff2b0','#edb768',(y-33)/68));
  for (let i=0;i<55;i++) {
    const x=520+random()*55,y=36+random()*57;
    if (((x-547)/30)**2+((y-65)/30)**2<1) a.rect(x,y,2+random()*5,1,'#f5d289');
  }
  for (const [x,y,s] of [[-20,34,1.3],[113,61,1],[219,19,.85],[336,48,1.1],[608,27,1.3],[725,68,1]]) cloud(a,x,y,s);
  for (let i=0;i<90;i++) {
    const x=random()*800,y=5+random()*110;
    a.rect(x,y,1+(i%4===0?2:0),1,'#a2d9df');
  }
  ridge(a,160,34,'#77aeb8','#88bdc0',32);
  ridge(a,181,31,'#52979c','#63a6a3',27);
  // Layered distant citadel and gardens
  a.rect(0,179,800,25,'#4a8b8b');
  for (let x=0;x<810;x+=9) {
    const y=170+Math.floor(random()*7);
    a.ellipse(x,y,9,5+random()*4,'#408980');
    a.ellipse(x-2,y-2,6,4,'#66ab8e');
    a.rect(x-4,y-4,3,1,'#8cc49c');
  }
  for (const [x,y,w,h] of [[24,135,24,40],[65,143,19,34],[103,128,29,48],[157,145,23,32],[650,139,25,37],[690,122,32,54],[747,138,26,40]]) tower(a,x,y,w,h);
  palace(a);
  for(let x=0;x<800;x+=7) {
    const y=178-Math.floor(random()*3);
    a.ellipse(x,y,6,4,'#397e73'); a.ellipse(x-2,y-2,4,3,'#68b48a');
    a.rect(x-4,y-4,3,1,'#a0cf8c');
    if(x%3===0) { a.rect(x,y-3,2,2,'#f1b36d'); a.dot(x,y-4,'#ffe4a3'); }
  }
  a.rect(0,182,800,7,'#315f72'); a.rect(0,181,800,2,'#b4c5a2');
  for (let x=0;x<800;x+=12) {
    a.rect(x,185,8,2,'#60999b'); a.rect(x+3,189,8,2,'#86ac9d');
  }
  a.rect(0,192,800,178,'#4d9693');
  for (let y=195;y<370;y+=9) {
    a.line(0,y,799,y,'#438680');
    for (let x=(y%18?0:10);x<800;x+=21) {
      a.line(x,y,x+2,y+7,'#438680');
      a.line(x+3,y+2,x+12,y+2,'#69aaa0');
    }
  }
  // Arena foundation and beveled sandstone steps
  const outer=[[86,290],[239,194],[563,194],[736,288],[755,300],[610,349],[220,349],[67,305]];
  a.poly(outer,'#244e5a');
  a.poly([[67,291],[221,335],[609,335],[749,291],[749,302],[608,351],[220,351],[67,304]],'#396f72');
  a.line(70,304,220,349,'#284e5b',2); a.line(220,349,609,349,'#284e5b',2);
  a.line(609,349,749,302,'#284e5b',2);
  for (let x=223;x<609;x+=13) {
    a.rect(x,340,9,4,'#57918a'); a.rect(x,339,8,1,'#80ad9c');
  }
  a.poly([[76,289],[221,329],[605,329],[741,288],[741,296],[607,340],[220,340],[76,299]],'#95683e');
  a.poly([[83,282],[222,322],[604,322],[736,281],[740,291],[607,334],[220,334],[79,294]],'#d3a25b');
  a.line(82,290,221,330,'#ffe1a0',2); a.line(221,330,607,330,'#ffe1a0',2); a.line(607,330,739,289,'#ffe1a0',2);
  const floor=[[104,280],[246,201],[558,201],[714,280],[596,316],[230,316]];
  a.poly([[92,283],[239,196],[563,196],[726,283],[601,325],[225,325]],'#e0b56e');
  a.poly(floor,'#62b6a6');
  // Project individually shaded floor tiles into the arena plane.
  const project=(u,v)=>{
    const far=246+312*u;
    const near=u<.2 ? 104+126*u/.2 : u>.8 ? 596+118*(u-.8)/.2 : 230+366*(u-.2)/.6;
    const nearY=280+36*Math.min(1,u/.2,(1-u)/.2);
    return [far+(near-far)*v,201+(nearY-201)*v];
  };
  const rows=12, cols=22;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const u0=c/cols,u1=(c+1)/cols,v0=r/rows,v1=(r+1)/rows;
    const p=[project(u0,v0),project(u1,v0),project(u1,v1),project(u0,v1)];
    const tone=mix((r+c)%2?'#5aafa4':'#69b9a6','#8dcab0',random()*.19);
    a.poly(p,tone);
    a.line(...p[0],...p[1],'#4b9992'); a.line(...p[0],...p[3],'#4d9d94');
    const q=project(u0+.007,v0+.013);
    a.line(q[0],q[1],q[0]+5+r*.2,q[1],'#8bceb4');
    if ((c+r)%3===0) a.rect(q[0]+2,q[1]+2,2,1,'#79c0aa');
  }
  a.line(402,202,400,314,'#d2bb76',2);
  const center=[[399,258],[430,272],[400,285],[368,272]];
  for(let i=0;i<4;i++) a.line(...center[i],...center[(i+1)%4],'#f0d38a',2);
  a.poly([[400,263],[408,271],[400,279],[392,271]],'#f4d88a');
  for (const [x,y,warm] of [[113,188,false],[690,184,true]]) banner(a,x,y,1,warm);
  a.ellipse(270,297,42,6,'#45877d'); a.ellipse(536,297,42,6,'#45877d');
  a.blit(blueKnight,214,151); a.blit(redKnight,482,151,1,true);
  // Tiny reflected glints on the metal and arena rim
  for (const [x,y] of [[244,173],[306,204],[512,172],[572,205],[222,320],[601,323]]) {
    a.line(x-2,y,x+2,y,'#fff2b4'); a.line(x,y-2,x,y+2,'#fff2b4');
  }
  for(const [x,y,s] of [[9,366,1.4],[27,369,1.2],[48,365,1],[70,371,1.3],
      [746,370,1.1],[766,367,1.3],[788,370,1.5]]) gardenPlant(a,x,y,s);
  return a;
}
save('arena-lobby', scene(), 2);

function court() {
  const a=new Raster(600,300);
  for (let y=0;y<300;y++) for(let x=0;x<600;x++) {
    const row=Math.floor(y/25), u=(x+(row%2)*21)%42, v=y%25;
    const glow=Math.max(0,1-Math.hypot((x-300)/380,(y-112)/230));
    let c=mix('#5aa99b','#8bd0b5',.17+glow*.35+((Math.floor((x+(row%2)*21)/42)+row)%3)*.015);
    if(u===0||v===0) c=mix(c,'#398779',.34);
    else if(u===1||v===1) c=mix(c,'#a6dcc0',.30);
    else if(u===41||v===24) c=mix(c,'#438e80',.16);
    a.dot(x,y,c);
  }
  for(let ty=0;ty<12;ty++) for(let tx=0;tx<15;tx++) {
    const x=tx*42-(ty%2)*21,y=ty*25;
    for(let k=0;k<11;k++) {
      const xx=x+3+Math.floor(random()*35), yy=y+3+Math.floor(random()*18);
      a.rect(xx,yy,1+(k%3),1,k%2?'#79bfa8':'#64aa97');
    }
    a.line(x+4,y+3,x+10,y+3,'#8ccbb0');
    if((tx+ty)%4===0) {
      a.line(x+24,y+16,x+29,y+15,'#68ae98');
      a.line(x+29,y+15,x+32,y+13,'#68ae98');
    }
  }
  for(const inset of [5,8,11]) {
    const col=inset===5?'#397e78':inset===8?'#f0d38a':'#72b5a1';
    a.line(inset,inset,599-inset,inset,col); a.line(inset,299-inset,599-inset,299-inset,col);
    a.line(inset,inset,inset,299-inset,col); a.line(599-inset,inset,599-inset,299-inset,col);
  }
  a.line(300,12,300,288,'#d3b674',2);
  const diamond=[[300,112],[326,150],[300,188],[274,150]];
  for(let i=0;i<4;i++) a.line(...diamond[i],...diamond[(i+1)%4],'#f2d58b',2);
  a.poly([[300,132],[305,145],[314,150],[305,155],[300,168],[295,155],[286,150],[295,145]],'#ead087');
  for(const side of [0,1]) {
    const mirror=x=>side?599-x:x;
    for(let y=83;y<218;y++) {
      const x=12+Math.round(47*Math.sin((y-83)/135*Math.PI));
      a.rect(mirror(x),y,2,1,'#a2cfaa');
    }
    for(const y of [108,192]) a.line(mirror(12),y,mirror(43),y,'#dfc183');
    a.line(mirror(43),108,mirror(43),192,'#dfc183');
  }
  for(const [x,y] of [[14,14],[585,14],[14,285],[585,285]]) {
    a.rect(x-3,y-3,7,7,'#537f6d'); a.rect(x-2,y-2,5,5,'#b69c61');
    a.rect(x-1,y-1,3,3,'#edcb7a'); a.dot(x-1,y-1,glint);
  }
  return a;
}
save('court-stone', court(), 2);
function lobbyEngraving() {
  const a=new Raster(350,190), c='#a6dacc', g='#e3c37f';
  for(const [x,y,s] of [[286,135,28],[315,151,14],[257,151,14],[286,164,14]]) {
    const p=[[x,y-s],[x+s,y],[x,y+s],[x-s,y]];
    for(let i=0;i<4;i++) a.line(...p[i],...p[(i+1)%4],c);
    a.dot(x,y-s,g); a.dot(x-s,y,g);
  }
  for(let i=0;i<5;i++) {
    a.line(185+i*7,184,240+i*7,129,c);
    a.line(300+i*7,110,343+i*7,67,c);
  }
  a.line(4,181,128,181,c); a.line(130,181,145,166,c);
  a.line(4,177,92,177,c); a.rect(7,174,3,3,g);
  return a;
}
save('lobby-engraving',lobbyEngraving(),2);

const iconPalettes={
  teal:['#183f51','#246b78','#319e9b','#84d9bd','#d2efd1'],
  gold:['#5e3c2d','#996431','#d59a43','#f4c76b','#fff0a4'],
  violet:['#352d56','#594478','#8967ae','#bda0dc','#e9d4f3'],
  blue:['#203c59','#285e85','#3b93b7','#8bd6d6','#d4f3dc'],
  orange:['#592e32','#a44d36','#e28242','#ffbc62','#fff0a6'],
};
function icon(kind, palette='teal') {
  const a=new Raster(64,64), [d,s,m,l,h]=iconPalettes[palette];
  const P=(p,c)=>a.poly(p,c), L=(x,y,X,Y,c=l,n=1)=>a.line(x,y,X,Y,c,n);
  const R=(x,y,w,hh,c)=>a.rect(x,y,w,hh,c);
  const gem=(x,y,r)=>{
    P([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],d);
    P([[x,y-r+2],[x+r-2,y],[x,y+r-2],[x-r+2,y]],m);
    P([[x,y-r+2],[x,y],[x-r+2,y]],h);
    P([[x,y],[x+r-2,y],[x,y+r-2]],s); a.dot(x-1,y-2,h);
  };
  a.ellipse(32,56,22,4,d);
  if(kind==='save') {
    P([[12,10],[45,10],[53,18],[53,51],[12,53]],d);
    P([[15,13],[43,13],[50,20],[50,49],[15,50]],m);
    R(21,14,23,15,s); R(24,15,17,11,l); R(36,16,3,9,d);
    R(20,34,25,15,d); R(23,36,19,12,h); L(25,40,38,40,s); L(25,44,38,44,s);
    L(16,15,16,46,l,2);
  } else if(kind==='build'||kind==='layers3') {
    P([[8,19],[38,9],[56,17],[56,48],[24,59],[8,51]],d);
    P([[10,20],[24,26],[24,55],[10,49]],s);
    P([[25,26],[53,17],[53,46],[25,56]],m);
    P([[11,19],[39,10],[53,16],[25,25]],l);
    P([[15,20],[39,13],[49,17],[25,23]],h);
    for(let i=0;i<4;i++) L(27,47+i*2,51,39+i*2,i%2?l:s);
    P([[29,29],[49,23],[49,38],[29,45]],d);
    P([[31,30],[47,25],[47,37],[31,42]],s);
    P([[39,28],[44,32],[39,39],[34,35]],l);
    L(13,24,13,44,l,2); R(18,28,2,16,m); L(27,27,51,19,h);
  } else if(kind==='cards'||kind==='archive') {
    P([[7,29],[16,15],[47,13],[57,25],[57,48],[50,55],[13,53],[7,46]],d);
    P([[9,29],[17,17],[46,15],[54,25],[47,29]],l);
    P([[10,31],[49,30],[54,26],[54,45],[48,51],[13,49]],m);
    P([[11,34],[48,34],[48,39],[11,39]],s);
    for(const x of [17,40]) { R(x,19,4,29,s); R(x+1,19,2,28,l); }
    R(26,32,12,11,d); R(28,33,8,8,l); R(31,35,2,5,s);
    L(13,28,47,27,h,2); L(13,46,46,48,l);
  } else if(kind==='clipboard'||kind==='copy'||kind==='bookOpen') {
    if(kind==='bookOpen') {
      P([[6,17],[22,14],[32,20],[43,14],[58,17],[56,49],[42,48],[32,55],[21,48],[8,49]],d);
      P([[9,19],[22,17],[30,22],[30,48],[21,44],[10,46]],l);
      P([[34,22],[43,17],[55,19],[53,46],[42,44],[34,48]],m);
      for(let y=24;y<42;y+=5) { L(13,y,24,y-1,s); L(39,y-1,50,y,s); }
      L(32,22,32,49,h);
    } else {
      R(12,13,31,37,d); R(15,16,25,31,s); R(22,20,31,37,d);
      R(25,23,25,31,l); R(28,26,19,25,h);
      for(let y=31;y<48;y+=5) L(31,y,43,y,s);
      if(kind==='clipboard') { R(31,19,13,6,s); R(33,18,9,4,l); }
    }
  } else if(kind==='share') {
    L(16,39,32,19,s,5); L(33,20,48,40,s,5); L(17,42,47,42,s,4);
    gem(15,41,10); gem(32,17,11); gem(49,41,10);
    R(22,51,20,2,l);
  } else if(kind==='more'||kind==='settings2'||kind==='slidersHorizontal') {
    a.ellipse(32,31,23,23,d); a.ellipse(32,30,20,20,m); a.ellipse(32,30,16,16,s);
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4,x=32+21*Math.cos(t),y=30+21*Math.sin(t);
      R(x-3,y-3,7,7,d); R(x-2,y-3,5,5,l); R(x-1,y-3,3,1,h);
    }
    a.ellipse(32,30,11,11,d); a.ellipse(32,29,8,8,l); a.ellipse(32,30,5,5,s);
    R(30,25,4,5,h);
  } else if(kind==='dragon'||kind==='frostDragon') {
    P([[8,37],[13,26],[20,29],[15,11],[29,20],[39,6],[40,22],[51,14],[53,24],[59,29],[57,39],[46,44],[35,53],[18,50]],d);
    P([[12,37],[19,30],[25,33],[19,17],[29,24],[36,14],[34,29],[45,23],[51,20],[51,27],[57,31],[54,36],[44,39],[33,48],[20,46]],m);
    P([[20,19],[28,26],[33,20],[28,34]],l);
    P([[36,30],[45,25],[51,24],[54,29],[45,29],[39,34]],l);
    R(45,29,8,3,d); R(48,29,3,2,h); L(47,37,54,34,l);
    for(const [x,y] of [[22,37],[29,39],[35,36],[26,44]]) gem(x,y,3);
    if(kind==='frostDragon') { P([[24,25],[20,9],[28,18],[32,10],[31,24]],l); L(21,12,26,21,h); }
  } else if(kind==='ice'||kind==='rune'||kind==='wave') {
    P([[31,5],[44,19],[55,31],[45,49],[31,58],[17,50],[10,33],[21,20]],d);
    P([[31,7],[41,23],[36,42],[30,54],[19,33]],m);
    P([[31,8],[34,24],[29,47],[21,31]],l);
    P([[31,9],[29,28],[25,32]],h);
    P([[43,21],[51,32],[41,47],[37,41]],l);
    P([[14,32],[21,36],[24,48],[18,44]],l);
    L(37,25,34,39,h); R(31,19,2,3,h);
    if(kind==='rune') { L(26,34,36,34,d,2); L(31,29,31,40,d,2); }
    if(kind==='wave') { L(15,42,37,49,h,2); L(37,49,49,39,h,2); }
  } else if(kind==='scroll') {
    P([[13,13],[46,10],[54,16],[50,23],[49,45],[42,53],[14,54],[9,47],[14,40]],d);
    P([[16,16],[45,13],[49,17],[45,23],[45,43],[39,49],[15,50],[13,46],[18,40]],l);
    P([[19,18],[43,16],[42,40],[37,46],[18,46]],h);
    for(let y=23;y<42;y+=5) { L(22,y,38-(y%3)*2,y-1,s); }
    a.ellipse(15,47,6,5,s); a.ellipse(15,46,4,3,l); a.dot(14,45,h);
    L(46,15,49,18,h,2);
  } else if(kind==='fire') {
    P([[11,37],[16,26],[20,32],[23,17],[31,6],[34,18],[40,25],[47,17],[48,29],[54,34],[50,46],[40,55],[23,53],[13,46]],d);
    P([[14,37],[19,29],[23,36],[26,19],[31,10],[32,23],[41,31],[46,23],[50,36],[46,45],[38,51],[24,49],[17,44]],m);
    P([[21,39],[27,33],[30,21],[35,31],[41,37],[44,32],[44,42],[36,49],[27,47]],l);
    P([[27,40],[32,31],[36,39],[36,45],[29,46]],h);
  } else if(kind==='arrowRight'||kind==='chevronRight') {
    const p=kind==='arrowRight' ? [[7,27],[35,27],[35,14],[56,32],[35,50],[35,38],[7,38]] :
      [[19,12],[28,12],[49,32],[28,52],[19,52],[39,32]];
    P(p,d);
    P(p.map(([x,y])=>[32+(x-32)*.82,31+(y-32)*.80]),l);
    L(24,28,35,28,h);
  } else if(kind==='target') {
    a.ellipse(31,31,22,22,d); a.ellipse(31,30,19,19,l); a.ellipse(31,30,15,15,s);
    a.ellipse(31,30,11,11,m); a.ellipse(31,30,7,7,h); a.ellipse(31,30,3,3,s);
    L(40,21,54,7,d,4); L(40,20,53,7,h,2);
  } else if(kind==='crown') {
    P([[8,20],[20,29],[31,10],[43,29],[55,19],[50,47],[15,49]],d);
    P([[11,23],[21,32],[31,14],[42,32],[52,23],[47,44],[16,45]],m);
    P([[12,23],[22,31],[31,15],[30,34],[18,39]],l);
    R(15,43,33,5,s); R(16,43,30,2,h); gem(31,36,5);
    for(const [x,y] of [[11,21],[31,12],[52,21]]) a.ellipse(x,y,3,3,l);
  } else if(kind==='shield') {
    P([[9,17],[31,9],[54,17],[52,37],[43,48],[31,55],[17,47],[10,36]],d);
    P([[12,19],[31,12],[50,19],[48,36],[40,46],[31,51],[19,44],[13,34]],l);
    P([[17,22],[31,16],[45,22],[43,35],[36,43],[31,46],[22,41],[17,33]],s);
    P([[18,22],[31,18],[31,44],[23,39],[18,32]],m); gem(31,29,7);
  } else if(kind==='swords'||kind==='sword') {
    for(const flip of [false,true]) {
      const F=x=>flip?63-x:x;
      P([[F(12),43],[F(41),13],[F(53),8],[F(49),21],[F(21),48]],d);
      P([[F(15),42],[F(43),15],[F(50),11],[F(46),21],[F(20),45]],l);
      L(F(19),40,F(46),15,h);
      L(F(9),37,F(25),52,s,3); L(F(10),36,F(25),50,l,2);
      L(F(15),46,F(8),54,s,4); a.dot(F(8),54,h);
    }
  } else if(kind==='users') {
    for(const [x,y] of [[22,24],[42,24],[32,17]]) {
      a.ellipse(x,y,8,8,d); a.ellipse(x-1,y-1,6,6,l);
      P([[x-9,y+10],[x-5,y+7],[x+5,y+7],[x+10,y+13],[x+10,y+21],[x-10,y+21]],s);
      R(x-7,y+11,13,6,m); L(x-6,y+11,x+4,y+11,h);
    }
  } else if(kind==='search') {
    a.ellipse(27,26,16,16,d); a.ellipse(26,25,13,13,l); a.ellipse(27,26,9,9,s);
    L(38,38,53,53,d,6); L(39,38,52,51,m,3); L(20,22,25,18,h);
  } else {
    // Small controls have distinct engraved marks on a shared metal bezel.
    a.ellipse(32,30,22,22,d); a.ellipse(32,29,19,19,l); a.ellipse(32,30,16,16,s);
    const marks={
      play:[[27,19],[43,30],[27,41]], pause:[[23,19],[29,19],[29,40],[23,40]],
      plus:[[29,19],[35,19],[35,27],[43,27],[43,33],[35,33],[35,41],[29,41],[29,33],[21,33],[21,27],[29,27]],
      minus:[[21,27],[43,27],[43,33],[21,33]],
      check:[[19,29],[24,25],[30,33],[42,19],[46,23],[30,42]],
      x:[[22,20],[32,27],[41,19],[45,23],[36,31],[44,39],[40,43],[31,35],[22,43],[18,39],[27,30],[18,24]],
      flag:[[22,17],[25,17],[25,20],[41,20],[38,27],[42,33],[25,33],[25,43],[22,43]],
      timer:[[29,18],[35,18],[35,28],[40,31],[37,35],[29,31]],
      rotateCcw:[[20,22],[29,17],[40,20],[45,29],[42,38],[34,42],[25,39],[27,35],[34,37],[40,32],[39,25],[33,22],[26,23],[28,28],[19,27]],
      sparkles:[[32,16],[36,26],[46,30],[36,34],[32,44],[28,34],[18,30],[28,26]],
      circleHelp:[[25,22],[29,18],[37,19],[41,24],[40,29],[34,34],[34,36],[29,36],[29,32],[35,26],[35,24],[30,23],[28,27]],
      bookOpen:[[17,21],[25,20],[31,24],[37,20],[46,21],[45,39],[37,38],[31,42],[25,38],[17,39]],
      zap:[[34,16],[21,33],[30,33],[27,45],[43,26],[34,26]],
      arrowRight:[[19,27],[34,27],[34,20],[45,30],[34,40],[34,33],[19,33]],
      chevronRight:[[26,18],[39,30],[26,42],[22,38],[31,30],[22,22]],
      lockKeyhole:[[22,26],[24,19],[31,16],[39,19],[41,26],[43,27],[43,41],[20,41],[20,27]],
      copy:[[20,19],[36,19],[36,23],[42,23],[42,41],[25,41],[25,36],[20,36]],
      crown:[[19,22],[26,28],[32,17],[38,28],[45,22],[41,40],[23,40]],
    };
    P(marks[kind]||marks.sparkles,h);
    if(kind==='pause') R(34,19,6,21,h);
    if(kind==='timer') { a.ellipse(32,30,12,12,m); P(marks.timer,h); R(28,15,8,2,h); }
    if(kind==='circleHelp') R(29,38,5,4,h);
    L(20,19,26,16,h);
  }
  return a;
}
const icons={
  build:'teal',cards:'gold',share:'violet',more:'blue',dragon:'teal',frostDragon:'blue',
  ice:'blue',rune:'violet',wave:'violet',fire:'orange',scroll:'gold',target:'gold',crown:'gold',
  shield:'teal',swords:'gold',users:'teal',search:'blue',archive:'gold',
  layers3:'teal',save:'blue',clipboard:'violet',
  play:'teal',pause:'gold',plus:'teal',minus:'orange',check:'teal',x:'orange',
  flag:'gold',timer:'blue',rotateCcw:'blue',sparkles:'violet',circleHelp:'blue',
  bookOpen:'gold',zap:'gold',arrowRight:'blue',chevronRight:'blue',lockKeyhole:'gold',copy:'violet',
};
for(const [name,palette] of Object.entries(icons)) save('icon-'+name,icon(name,palette),2);
function crest() {
  const a=new Raster(64,64);
  a.poly([[5,12],[58,12],[57,40],[50,50],[32,61],[14,50],[6,40]],'#17384a');
  a.poly([[8,11],[55,11],[54,38],[47,48],[32,57],[17,48],[9,38]],'#d39a46');
  a.poly([[11,13],[52,13],[51,37],[44,46],[32,53],[19,46],[12,37]],'#ffe09a');
  a.poly([[14,16],[49,16],[48,36],[42,43],[32,50],[21,43],[15,36]],'#216779');
  a.poly([[16,18],[46,18],[43,25],[19,34]],'#31969a');
  for(const x of [17,32]) {
    a.poly([[x,26],[x+4,30],[x+8,20],[x+12,30],[x+15,26],[x+13,38],[x+2,38]],'#7c522e');
    a.poly([[x+1,26],[x+5,31],[x+8,22],[x+11,31],[x+14,26],[x+12,35],[x+3,35]],'#f4c46d');
    a.line(x+3,36,x+12,36,'#ffe6a3'); a.dot(x+8,29,'#fff3b9');
  }
  for(const [x,y] of [[10,15],[51,15],[16,40],[46,40],[31,51]]) {
    a.rect(x,y,2,2,'#fff0ae');
  }
  return a;
}
save('crest',crest(),2);
for(const [name,[d,s,m,l,h]] of Object.entries(iconPalettes)) {
  const a=new Raster(160,86);
  for(let y=0;y<86;y++) for(let x=0;x<160;x++) {
    const dist=Math.sqrt(((x-80)/95)**2+((y-42)/65)**2);
    a.dot(x,y,mix(s,d,Math.min(1,dist*.85)));
  }
  for(let x=-80;x<180;x+=18) a.line(x,85,x+64,0,s);
  for(let i=0;i<100;i++) {
    const x=random()*160,y=random()*86;
    a.rect(x,y,i%6===0?2:1,1,i%5===0?l:m);
  }
  a.line(0,82,159,82,s); a.line(0,83,159,83,d);
  save('card-bg-'+name,a,2);
}

// Individual card illustrations, composed from engraved objects and spell effects.
function poster(id, palette, subject) {
  const a=new Raster(160,86), [d,s,m,l,h]=iconPalettes[palette];
  for(let y=0;y<86;y++) for(let x=0;x<160;x++) {
    const glow=Math.max(0,1-Math.hypot((x-80)/86,(y-40)/60));
    a.dot(x,y,mix(d,m,glow*.8));
  }
  for(let x=-70;x<180;x+=19) a.line(x,85,x+58,0,s);
  for(let i=0;i<130;i++) {
    const x=random()*160,y=random()*86;
    a.rect(x,y,i%7===0?2:1,1,i%5===0?l:m);
  }
  const star=(x,y,r,c=h)=>{
    a.poly([[x,y-r],[x+1,y-2],[x+r,y],[x+2,y+1],[x,y+r],[x-2,y+2],[x-r,y],[x-2,y-1]],c);
    a.dot(x,y,'#fff6ce');
  };
  const ring=(x,y,rx,ry,c)=>{
    for(let t=0;t<Math.PI*2;t+=.035) a.dot(x+rx*Math.cos(t),y+ry*Math.sin(t),c);
  };
  const line=(x,y,X,Y,c,n=1)=>a.line(x,y,X,Y,c,n);
  ring(80,43,34,33,s); ring(80,43,31,30,m);
  for(let i=0;i<16;i++) {
    const t=i*Math.PI/8, x=80+35*Math.cos(t),y=43+34*Math.sin(t);
    a.rect(x,y,2,2,i%4===0?l:m);
  }
  a.ellipse(80,72,30,3,s);
  if(id==='encourage') {
    a.poly([[56,44],[79,33],[97,17],[102,20],[98,45],[82,55],[70,53],[65,59],[59,56]],d);
    a.poly([[59,43],[80,35],[97,20],[96,41],[81,51],[69,49]],l);
    a.poly([[63,45],[80,38],[95,25],[88,42],[76,48]],m);
    a.poly([[94,21],[102,17],[102,40],[97,45]],s);
    line(66,43,91,29,h,2); line(70,51,67,58,l,2);
    for(let r=5;r<=15;r+=5) {
      line(106+r/2,36-r,109+r/2,36-r/2,l);
      line(109+r/2,36-r/2,109+r/2,36+r/2,l);
      line(109+r/2,36+r/2,106+r/2,36+r,l);
    }
  } else if(id==='rain'||id==='stars') {
    for(const [x,y,r] of [[59,23,5],[83,33,9],[104,20,5],[65,53,7],[100,52,6]]) {
      line(x+4,y-4,x+15,y-16,m,2); line(x+6,y-4,x+17,y-14,l);
      star(x,y,r);
    }
    if(id==='stars') { ring(80,44,42,13,l); star(80,43,10); }
  } else if(id==='order') {
    a.ellipse(80,43,25,25,d); a.ellipse(80,41,23,23,l);
    a.ellipse(80,42,19,19,s); a.ellipse(80,42,16,16,m);
    for(let i=0;i<12;i++) {
      const t=i*Math.PI/6;
      a.rect(79+17*Math.cos(t),41+17*Math.sin(t),2,2,h);
    }
    a.poly([[80,26],[85,39],[95,42],[85,46],[80,57],[75,46],[65,42],[75,38]],l);
    a.ellipse(80,42,4,4,d); a.dot(79,40,h);
  } else if(id==='hatchling') {
    a.ellipse(80,44,19,27,d); a.ellipse(79,42,17,25,l);
    a.ellipse(82,45,14,21,m); a.ellipse(75,32,6,12,h);
    a.poly([[62,43],[69,46],[74,40],[79,48],[85,42],[91,46],[97,40],[94,49],[86,50],[79,54],[72,47],[68,51]],s);
    star(101,23,5); star(59,32,4);
  } else {
    const actual={
      sindragosa:'frostDragon',malygos:'frostDragon',oathstone:'rune',
      mirage:'frostDragon',mirror:'frostDragon',rage:'fire',vault:'cards',
      roar:'dragon',breath:'dragon',wanderer:'dragon',dance:'wave',
      cloud:'dragon',kalecgos:'dragon',
    }[id] || subject;
    if(id==='mirage'||id==='dance') a.blit(icon(actual,palette),33,12);
    if(id==='wanderer'||id==='cloud') {
      for(const [x,y] of [[48,53],[105,24],[111,54]]) {
        a.ellipse(x,y,11,3,s); a.ellipse(x-2,y-2,8,3,l);
        a.line(x-8,y+2,x+7,y+2,m);
      }
    }
    a.blit(icon(actual,palette),48,10);
    if(['sindragosa','malygos','kalecgos'].includes(id)) {
      a.poly([[73,21],[72,14],[78,18],[82,11],[86,18],[92,14],[89,23]],l);
      a.line(74,23,89,23,h);
    }
    if(id==='breath'||id==='roar') {
      for(let i=0;i<3;i++) {
        line(105+i*2,39-i*4,118+i*4,35-i*6,l,2);
        line(107+i*2,44+i,122+i*4,45+i*3,m,2);
      }
      if(id==='breath') star(124,36,7,'#ffd178');
    }
    if(id==='oathstone'||id==='vault') {
      star(55,31,4); star(106,49,5);
    }
    if(id==='sindragosa'||id==='malygos'||id==='mirror') {
      for(const [x,y] of [[53,29],[109,27],[106,58],[55,59]]) star(x,y,3,l);
    }
  }
  a.line(2,2,13,2,l); a.line(2,2,2,9,l);
  a.line(157,2,146,2,l); a.line(157,2,157,9,l);
  a.line(2,83,13,83,s); a.line(157,83,146,83,s);
  return a;
}
const cards={
  sindragosa:['blue','frostDragon'],malygos:['violet','frostDragon'],
  oathstone:['violet','rune'],order:['gold','scroll'],encourage:['blue','ice'],
  mirage:['blue','frostDragon'],mirror:['violet','frostDragon'],rain:['blue','ice'],
  rage:['orange','fire'],stars:['violet','wave'],vault:['blue','cards'],
  roar:['orange','dragon'],breath:['orange','dragon'],hatchling:['blue','dragon'],
  wanderer:['blue','dragon'],dance:['violet','wave'],cloud:['teal','dragon'],
  kalecgos:['violet','dragon'],
};
for(const [id,[palette,subject]] of Object.entries(cards)) save('card-'+id,poster(id,palette,subject),3);

// Maple flooring, painted lanes and regulation-style court markings.
function basketballCourt() {
  const a = new Raster(1200, 600);
  a.rect(0, 0, 1200, 600, '#244b70');
  for (let y = 0; y < 600; y++) for (let x = 0; x < 1200; x++) {
    const glow = Math.max(0, 1 - Math.hypot((x-600)/800, (y-210)/500));
    a.dot(x,y,mix('#244b70','#396b8a',glow*.65));
  }
  for (let row=0; row<34; row++) {
    const y=24+row*16;
    for (let x=24-(row%3)*58; x<1176; x+=174) {
      const left=Math.max(24,x), right=Math.min(1176,x+174);
      if (right<=left) continue;
      const shade=.20+random()*.34;
      const base=mix('#b97735','#f2c77b',shade+.23);
      a.rect(left,y,right-left,16,base);
      a.line(left,y,right-1,y,mix(base,'#ffe3a1',.46));
      a.line(left,y,left,y+15,mix(base,'#855126',.40));
      for (let k=0;k<6;k++) {
        const xx=left+Math.floor(random()*Math.max(1,right-left-12));
        const yy=y+2+Math.floor(random()*12);
        a.line(xx,yy,Math.min(right-2,xx+5+Math.floor(random()*35)),yy,
          mix(base,k%2?'#f5d38e':'#9e642c',.20));
      }
    }
  }
  // Blue painted key areas retain a subtle plank pattern.
  for (const side of [0,1]) {
    const mx=x=>side?1199-x:x;
    for (let y=210;y<=390;y++) for(let x=34;x<=200;x++) {
      let c=mix('#326b8b','#4a89a1',.28+((y-210)%16)/80);
      if((y-210)%16===0) c=mix(c,'#204d70',.30);
      a.dot(mx(x),y,c);
    }
  }
  const white='#fff1d1', edge='#90602e';
  function outline(points,color,width=3) {
    for(let i=0;i<points.length;i++) a.line(...points[i],...points[(i+1)%points.length],color,width);
  }
  function arc(cx,cy,r,start,end,color,width=3) {
    let prev=null;
    for(let i=0;i<=180;i++){
      const t=start+(end-start)*i/180, p=[cx+Math.cos(t)*r,cy+Math.sin(t)*r];
      if(prev) a.line(...prev,...p,color,width);
      prev=p;
    }
  }
  outline([[32,32],[1166,32],[1166,566],[32,566]],white,3);
  a.line(599,33,599,566,white,3);
  a.ellipse(600,300,62,62,'#396f8b');
  arc(600,300,64,0,Math.PI*2,white);
  arc(600,300,48,0,Math.PI*2,'#81abb7',2);
  a.poly([[600,279],[615,300],[600,321],[585,300]],'#e1b974');
  for(const side of [0,1]){
    const mx=x=>side?1199-x:x;
    outline([[mx(34),210],[mx(200),210],[mx(200),390],[mx(34),390]],white);
    arc(mx(200),300,70,0,Math.PI*2,white);
    const cx=mx(65);
    arc(cx,300,220,side?Math.PI/2:-Math.PI/2,side?Math.PI*1.5:Math.PI/2,white);
    for(const y of [80,520]) a.line(mx(34),y,mx(65),y,white,3);
    a.line(mx(65),272,mx(65),328,edge,4);
    arc(mx(78),300,12,0,Math.PI*2,'#df7c35',3);
    for(const y of [242,272,316,346]) a.line(mx(190),y,mx(200),y,white,2);
  }
  return a;
}
save('court-maple', basketballCourt());

function knightVertical(back) {
  const a=new Raster(56,72), teal='#319c9a', light='#80d9c2', dark='#21576b', trim='#d4a04e';
  a.ellipse(28,67,22,4,'#356963');
  // Cape and boots
  a.poly([[14,27],[39,27],[45,58],[39,64],[12,64],[8,58]],ink);
  a.poly([[16,29],[37,29],[42,58],[35,62],[13,60]],dark);
  for(const x of [17,29]){
    a.poly([[x,46],[x+10,46],[x+9,61],[x+12,65],[x+11,68],[x-2,68],[x-2,63]],ink);
    a.poly([[x+2,49],[x+8,49],[x+6,62],[x,63]],teal);
    a.line(x+2,51,x+1,58,light);
    a.rect(x-1,64,11,2,dark); a.line(x-1,64,x+7,64,light);
  }
  a.poly([[15,27],[39,27],[42,36],[38,49],[17,50],[12,38]],ink);
  a.poly([[17,29],[36,29],[39,36],[36,46],[18,47],[15,37]],teal);
  a.poly([[18,30],[28,29],[27,39],[17,41]],light);
  a.poly([[33,31],[38,34],[36,44],[30,46]],dark);
  a.rect(17,45,20,4,'#76542e'); a.line(18,45,35,45,trim);
  if(back){
    a.poly([[16,29],[37,29],[40,56],[34,63],[17,62],[12,57]],ink);
    a.poly([[17,30],[35,30],[37,55],[33,60],[17,59],[14,56]],dark);
    a.poly([[19,31],[27,31],[22,57],[16,56]],teal);
    a.line(20,34,17,52,light); a.line(31,34,30,55,teal);
    a.line(17,31,35,31,trim,2);
  } else {
    a.poly([[27,32],[31,37],[27,42],[23,37]],trim);
    a.poly([[27,34],[29,37],[27,39],[25,37]],'#fff0a6');
  }
  for(const x of [10,37]){
    a.poly([[x,29],[x+7,29],[x+9,38],[x+7,46],[x,44],[x-2,36]],ink);
    a.poly([[x+1,30],[x+6,31],[x+7,37],[x+1,38]],light);
    a.rect(x,39,6,4,teal);
  }
  // Sword and shield on opposite sides
  a.poly([[44,41],[45,12],[49,5],[50,13],[48,41]],ink);
  a.poly([[46,37],[47,14],[49,9],[48,35]],'#c7ded4');
  a.line(44,38,51,38,trim,2);
  a.poly([[3,34],[11,31],[18,35],[16,46],[10,53],[4,48],[1,40]],ink);
  a.poly([[4,35],[11,33],[16,36],[14,45],[10,50],[5,46]],trim);
  a.poly([[6,37],[11,35],[14,37],[12,45],[10,47],[6,43]],teal);
  a.dot(9,38,light);
  a.poly([[15,12],[20,7],[30,6],[37,10],[40,17],[38,25],[33,29],[20,28],[14,23]],ink);
  a.poly([[17,13],[22,9],[30,8],[36,12],[38,18],[35,25],[21,26],[16,21]],teal);
  a.poly([[18,13],[23,10],[30,9],[32,11],[22,13],[18,18]],light);
  if(back){
    a.line(18,22,36,22,trim,2); a.line(27,13,27,20,dark,2);
  } else {
    a.poly([[18,16],[35,16],[37,20],[33,23],[19,22]],'#142d40');
    a.line(20,17,34,17,'#5f8f92'); a.line(22,19,25,19,'#ffdb79'); a.line(30,19,33,19,'#ffdb79');
    a.line(22,24,32,24,dark);
  }
  a.poly([[21,8],[18,4],[24,2],[31,4],[34,8],[28,7]],'#8d502e');
  a.line(21,4,28,4,trim,2);
  return a;
}
save('knight-blue-front',refineSprite(knightVertical(false)),2);
save('knight-blue-back',refineSprite(knightVertical(true)),2);
