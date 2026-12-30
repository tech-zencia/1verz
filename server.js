/* The game's server for playing together. It does two jobs in one program, with nothing to install:
   1. hands out the game's files (index.html, the .js files, the voice clips), as nginx did before;
   2. keeps a live connection to every player (a WebSocket at /ws) and passes each player's position to the others in the same room.
   Run it:   node server.js [port]        then open http://localhost:8140/?room=new&name=Asha
   Rooms live in memory only: a restart empties them and the players join again by themselves.
   DEV=1 also serves tools/ (the test scripts). */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const ROOT = __dirname, PORT = +(process.argv[2] || process.env.PORT || 8140), DEV = process.env.DEV === '1';
const MAX_ROOM = 8, MAX_ROOMS = 200, MAX_MSG = 2048, IDLE_MS = 5 * 60e3, SILENT_MS = 45e3;

/* ---------- files ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const zipped = new Map();   /* path -> { m: time changed, z: gzip bytes } */
function allowed(rel) {
  if (rel.includes('..') || rel.includes('\0')) return false; const parts = rel.split('/');
  if (parts.length === 1) return rel === 'index.html'; if (parts[0] === 'js') return parts.length === 2 && rel.endsWith('.js') && (DEV || parts[1] !== 'me.js');   /* the owner's own avatar is never served from the live server */
  if (parts[0] === 'voice') return true; return DEV && parts[0] === 'tools' && /\.(js|json)$/.test(rel);
}
function serve(req, res) {
  let rel; try { rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'; } catch (e) { rel = '\0'; }
  if (rel === 'healthz' || rel === 'alive') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if ((req.method !== 'GET' && req.method !== 'HEAD') || !allowed(rel)) { res.writeHead(404); return res.end(); }
  const file = path.join(ROOT, rel);
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end(); }
    const ext = path.extname(file), head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': rel.startsWith('voice/') ? 'public, max-age=86400' : 'no-cache' };
    const tag = '"' + st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36) + '"'; head.ETag = tag;
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    const gz = /\.(js|html|json|svg)$/.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (!gz) { head['Content-Length'] = st.size; res.writeHead(200, head); return req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res); }
    const send = z => { head['Content-Encoding'] = 'gzip'; head.Vary = 'Accept-Encoding'; head['Content-Length'] = z.length; res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : z); };
    const hit = zipped.get(file); if (hit && hit.m === st.mtimeMs) return send(hit.z);
    fs.readFile(file, (e, buf) => { if (e) { res.writeHead(500); return res.end(); } zlib.gzip(buf, { level: 6 }, (e2, z) => { if (e2) { res.writeHead(500); return res.end(); } zipped.set(file, { m: st.mtimeMs, z }); send(z); }); });
  });
}

/* ---------- rooms ---------- */
const rooms = new Map();   /* code -> Map(id -> player) */
let nextId = 1;
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'rape', 'chut', 'madarch', 'bhosd', 'lund', 'randi', 'gaand', 'harami'];
const clean = (s, n) => String(s == null ? '' : s).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
function nameOf(s) { let n = clean(s, 16); const low = n.toLowerCase().replace(/[ ._-]/g, ''); if (!n || BAD.some(b => low.includes(b))) n = 'Player'; return n; }
function newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; for (;;) { let c = ''; for (let i = 0; i < 5; i++) c += A[crypto.randomInt(A.length)]; if (!rooms.has(c)) return c; } }
const others = (p, f) => { const r = rooms.get(p.room); if (r) for (const q of r.values()) if (q !== p) f(q); };
function leave(p, why) {
  if (p.gone) return; p.gone = true; const r = rooms.get(p.room);
  if (r) { r.delete(p.id); if (!r.size) rooms.delete(p.room); else for (const q of r.values()) send(q, { t: 'left', id: p.id }); }
  if (why) send(p, { t: 'bye', m: why }); try { p.sock.end(frame(8, Buffer.alloc(0))); } catch (e) { } setTimeout(() => p.sock.destroy(), 500);
}
const HIT = { punch: 10, hook: 15, kick: 18, roundhouse: 22 };
function onMessage(p, text) {
  const now = Date.now(); p.heard = now;
  if (now - p.win > 1000) { p.win = now; p.count = 0; } if (++p.count > 40) return;   /* far more than the game sends: ignore the rest of this second */
  let m; try { m = JSON.parse(text); } catch (e) { return; } if (!m || typeof m !== 'object') return;
  if (m.t === 'join' && !p.room) {
    let code = clean(m.room, 8).toUpperCase().replace(/[^A-Z]/g, '');
    if (m.room === 'new' || !code) { if (rooms.size >= MAX_ROOMS) return leave(p, 'The server is full. Try again later.'); code = newCode(); }
    else if (code.length !== 5) return leave(p, 'That room code is not valid.');
    let r = rooms.get(code); if (!r && m.room !== 'new' && !m.again && clean(m.room, 8)) return leave(p, 'There is no room with that code.');   /* again: a player coming back after a dropped connection or a server restart */
    if (!r) { if (rooms.size >= MAX_ROOMS) return leave(p, 'The server is full. Try again later.'); rooms.set(code, r = new Map()); }
    if (r.size >= MAX_ROOM) return leave(p, 'That room is full (' + MAX_ROOM + ' players).');
    p.room = code; p.name = nameOf(m.name); p.ch = clean(m.ch, 12) || 'a'; p.moved = now; r.set(p.id, p);
    send(p, { t: 'hi', id: p.id, room: code, name: p.name, max: MAX_ROOM, peers: [...r.values()].filter(q => q !== p).map(q => ({ id: q.id, name: q.name, ch: q.ch, p: q.last })) });
    others(p, q => send(q, { t: 'join', id: p.id, name: p.name, ch: p.ch }));
  } else if (m.t === 's' && p.room && Array.isArray(m.p) && m.p.length <= 16 && m.p.every(v => typeof v === 'number' ? isFinite(v) : typeof v === 'string' && v.length <= 12)) {
    const a = p.last; if (!a || Math.abs(a[0] - m.p[0]) > .05 || Math.abs(a[2] - m.p[2]) > .05) p.moved = now;
    p.last = m.p; const out = frame(1, Buffer.from(JSON.stringify({ t: 's', id: p.id, p: m.p }))); others(p, q => raw(q, out));
  } else if (m.t === 'h' && p.room && HIT[m.m] && now - (p.hitAt || 0) > 250) {
    /* a punch or kick on another player: both must be on foot, in view and within reach as the server last heard, and the server sets the damage */
    const q = rooms.get(p.room).get(m.to), a = p.last, b = q && q.last; if (!q || q === p || !a || !b || a[6] || b[6] || a[11] || b[11] || Math.hypot(a[0] - b[0], a[2] - b[2]) > 3.5 || Math.abs(a[1] - b[1]) > 2) return;
    p.hitAt = now; send(q, { t: 'h', id: p.id, m: m.m, d: HIT[m.m] });
  } else if (m.t === 'ping') send(p, { t: 'pong', n: m.n });
}
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) for (const p of r.values()) { if (now - p.moved > IDLE_MS) leave(p, 'idle'); else if (now - p.heard > SILENT_MS) leave(p); }
  for (const p of waiting) { if (now - p.heard > 15e3) { waiting.delete(p); p.sock.destroy(); } else raw(p, frame(9, Buffer.alloc(0))); }
  for (const r of rooms.values()) for (const p of r.values()) raw(p, frame(9, Buffer.alloc(0)));
}, 20e3).unref();
const waiting = new Set();   /* connected, not in a room yet */

/* ---------- the live connection (WebSocket, RFC 6455), written out so that there is nothing to install ---------- */
function frame(op, data) {
  const n = data.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 127; b.writeUInt32BE(0, 2); b.writeUInt32BE(n, 6); return b; })();
  return Buffer.concat([h, data]);
}
const raw = (p, buf) => { if (!p.gone && p.sock.writable && p.sock.writableLength < 262144) p.sock.write(buf); };   /* a player who cannot keep up misses updates and does not fill the memory */
const send = (p, o) => { if (p.sock.writable) p.sock.write(frame(1, Buffer.from(JSON.stringify(o)))); };
function upgrade(req, sock) {
  const key = req.headers['sec-websocket-key'];
  if (req.url.split('?')[0] !== '/ws' || !key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { sock.destroy(); return; }
  const host = req.headers.host, origin = req.headers.origin; if (origin) { let oh = ''; try { oh = new URL(origin).host; } catch (e) { } if (oh !== host) { sock.destroy(); return; } }   /* only the game's own page may connect */
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  sock.setNoDelay(true); sock.setTimeout(0);
  const p = { id: nextId++, sock, room: '', name: '', ch: '', last: null, heard: Date.now(), moved: Date.now(), win: 0, count: 0, gone: false }; waiting.add(p);
  let buf = Buffer.alloc(0);
  const drop = () => { waiting.delete(p); leave(p); };
  sock.on('data', d => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    for (;;) {
      if (buf.length < 2) return; const op = buf[0] & 15, fin = buf[0] & 0x80, masked = buf[1] & 0x80; let n = buf[1] & 127, at = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) return drop();
      if (!masked || !fin || n > MAX_MSG) return drop(); if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), data = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3]; buf = buf.subarray(at + 4 + n);
      if (op === 8) return drop(); if (op === 9) raw(p, frame(10, data)); else if (op === 10) p.heard = Date.now();
      else if (op === 1) { try { onMessage(p, data.toString('utf8')); } catch (e) { console.error(e); } if (p.room) waiting.delete(p); if (p.gone) return; }
    }
  });
  sock.on('close', drop); sock.on('error', drop);
}

const server = http.createServer(serve); server.on('upgrade', upgrade);
server.listen(PORT, () => console.log('Lucknow game server on http://localhost:' + PORT + (DEV ? ' (with tools/)' : '')));
