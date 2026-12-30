/* Chhota (Husainabad) Imambara: the white hall with its black and white panels and bronze dome, the long tank with the green
   iron bridge, the tomb of Princess Zinat Asiya and its twin, the Husainabad mosque, the main gate with its arcaded range,
   and the two Husainabad gates over the road.
   The hall, the mosque's plot, walls and road are the mapped ones (OpenStreetMap); tank, terraces, tombs, lawns and the range are
   measured on the satellite view; heights, arches, domes and colours are read off photos.
   Everything lies in one frame: v runs from the hall down the tank to the main gate, u towards the mosque's side (metres).
   Uses its own random numbers and pictures, so nothing elsewhere in the city moves.  One ROADSIDE plug-in; load after univ.js. */
'use strict';
let ciS = 1839; const cir = () => (ciS = ciS * 16807 % 2147483647) / 2147483647;
const CIK = Object.fromEntries(Object.entries({ w: '#f0eee6', w2: '#fbfaf4', w3: '#cfccc2', blk: '#1d1e23', bz: '#a9733a', bz2: '#7f5328', gold: '#e0ab36', tomb: '#efe8d8', br: '#a57b66', br2: '#c9a48e', br3: '#7d5a4a', roof: '#a49d90', tile: '#8f4f42', grn: '#1f6b48', grn2: '#2f8a5e', iron: '#22272a', wat: '#46683f', pave: '#b7a48e', pave2: '#c4b6a2', red: '#a8503f', turf: '#73963f', hedge: '#3a652a', pot: '#b4432f', teal: '#3f8a94' }).map(([k, v]) => [k, col(v)]));

/* ---------- where things are ---------- */
const CI = { x: -2570.4, z: -4793.1, f: [.4207, -.9072], fr: VB.fr, in: VB.in, W: 44.5, trees: [], palms: [] };
CI.P = (u, v) => CI.fr(CI, u, v); CI.L = (x, z) => CI.in(CI, x, z);
{ const at = (u, v, a, b) => { const [x, z] = CI.P(u, v), r = [CI.f[1], -CI.f[0]]; return { x, z, f: [r[0] * a + CI.f[0] * b, r[1] * a + CI.f[1] * b] }; };
  CI.tomb = at(33, 75, -1, 0); CI.twin = at(-33, 75, 1, 0); CI.mos = at(54.5, 108.6, -1, 0); CI.gate = at(0, 136.2, 0, 1); CI.west = at(82, 157, 1, 0); CI.east = at(-83.4, 157, -1, 0); }
/* half width of the tank along v: a little wider at both ends */
CI.tank = [[38.7, 49.2, 5.4], [49.2, 100.2, 4.3], [100.2, 112.5, 5.4]]; CI.bridge = { v: 75.6, l: 6.6, h: 1.7, w: 1.25 };
CI.lawn = []; for (const s of [-1, 1]) for (const [a, b, c, d] of [[14.5, 42.4, 47, 62], [14.5, 22, 67.5, 73], [14.5, 22, 77, 83.5], [14.5, 30.5, 89, 98], [14.5, 30.5, 102.5, 116]]) CI.lawn.push([Math.min(a * s, b * s), Math.max(a * s, b * s), c, d]);
CI.pl = [{ o: CI, r: [-19.2, 19.2, -9, 23.5], y: 1.1, st: [[0, -13, 9], [0, 13, 9]] }, { o: CI.tomb, r: [-9.4, 9.4, -9.4, 9.4], y: .8, st: [[0, 0, 5]] }, { o: CI.twin, r: [-9.4, 9.4, -9.4, 9.4], y: .8, st: [[0, 0, 5]] }, { o: CI.mos, r: [-8.6, 8.6, -4.5, 20.5], y: 1.4, st: [[0, 0, 5]] }];
CI.pl.forEach(p => { p.n = Math.max(3, Math.round(p.y / .17)) * .31; });
CI.near = (x, z) => Math.abs(x + 2535) < 150 && Math.abs(z + 4870) < 150;
CI.y = (x, z) => {
  if (!CI.near(x, z)) return null; for (const p of CI.pl) { const [u, v] = CI.in(p.o, x, z), [u0, u1, v0, v1] = p.r; if (u >= u0 && u <= u1 && v >= v0 && v <= v1) return p.y; for (const [, c, w] of p.st) { const d = v - v1; if (Math.abs(u - c) < w / 2 && d > 0 && d < p.n) return Math.max(.08, p.y * (1 - d / p.n)); } }
  const [u, v] = CI.L(x, z), b = CI.bridge; return Math.abs(v - b.v) < b.w && Math.abs(u) < b.l ? Math.max(.1, b.h * (1 - (u / b.l) ** 2)) : null;
};
/* the old map block of the mosque and three made-up houses make room */
CI.hide = (x, z) => { if (!CI.near(x, z)) return false; const [u, v] = CI.L(x, z); return Math.abs(u) < 62 && v > -26 && v < 130 || Math.abs(u - 80.5) < 7 && Math.abs(v - 141.5) < 4 || Math.abs(u + 88) < 9 && Math.abs(v - 143) < 4; };
CI.hit = (x, z) => { if (!CI.near(x, z)) return false; const [u, v] = CI.L(x, z); return Math.abs(u) < 62 && v > -26 && v < 149; };

/* ---------- pictures: 4 x 4 cells of 256 px; the bottom left one stays plain ---------- */
const CIC = { door: [0, 0], cal: [1, 0], spn: [2, 0], leaf: [3, 0], wLo: [0, 1], wUp: [1, 1], bl: [2, 1], par: [3, 1], win: [0, 2], shop: [1, 2], stu: [2, 2], lat: [3, 2], flo: [1, 3], arc: [2, 3], tri: [3, 3] };
const ciAtlas = night => canvas(1024, 1024, g => {
  let q = 1842; const r = () => (q = q * 16807 % 2147483647) / 2147483647, S = 256; g.fillStyle = night ? '#000' : '#fff'; g.fillRect(0, 0, 1024, 1024);
  const cell = (n, bg, f, old = .35) => { const [x, y] = CIC[n]; g.save(); g.beginPath(); g.rect(x * S, y * S, S, S); g.clip(); g.translate(x * S, y * S); if (!night) { g.fillStyle = bg; g.fillRect(0, 0, S, S); } f(); if (!night) for (let i = 0; i < 26 * old; i++) { const X = r() * S, H = 14 + r() * 80, l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, 'rgba(52,50,46,.24)'); l.addColorStop(1, 'rgba(52,50,46,0)'); g.fillStyle = l; g.fillRect(X, 0, 1 + r() * 6, H); } g.restore(); };
  const box = (x, y, w, h, c) => { if (!night) { g.fillStyle = c; g.fillRect(x, y, w, h); } }, pane = (y, h, day = ['#3a3630', '#15130f'], warm = '#ffd994') => { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, night ? warm : day[0]); l.addColorStop(1, night ? '#8a5a24' : day[1]); g.fillStyle = l; g.fill(); }, fill = c => { if (!night) { g.fillStyle = c; g.fill(); } }, shade = (y, h, o = .35) => { if (night) return; const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, `rgba(40,38,34,${o})`); l.addColorStop(1, 'rgba(40,38,34,0)'); g.fillStyle = l; g.fillRect(0, y, S, h); };
  const arch = (x, y, w, h, rise = w * .55, lobes = 0) => { const m = x + w / 2, n = lobes ? 54 : 22; g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n, e = lobes ? w * .07 * (1 - Math.abs(Math.sin(i / n * Math.PI * lobes))) : 0; g.lineTo(m + t * (w / 2 - e), y + rise - rise * (.6 * Math.sqrt(1 - t * t) + .4 * (1 - Math.abs(t))) + e); } g.lineTo(x + w, y + h); g.closePath(); };
  const INK = '#1d1e23', WH = '#f0eee6', W2 = '#fdfcf6', W3 = '#c9c6bc';
  /* white scrollwork on black: stems that curl both ways, with leaves */
  const scroll = (x, y, w, h, s, lw = 4) => { if (night) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = INK; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = '#eceae2'; g.lineWidth = lw; g.lineCap = 'round'; for (let j = 0; j * s < h + s; j++) for (let i = 0; i * s < w + s; i++) { const X = x + i * s + (j % 2) * s / 2, Y = y + j * s, d = (i + j) % 2 ? 1 : -1; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * 5.2 * d + (d > 0 ? 0 : 3.1), R = s * (.46 - k * .024); g[k ? 'lineTo' : 'moveTo'](X + Math.cos(a) * R, Y + Math.sin(a) * R); } g.stroke(); for (const a of [.6, 2.6, 4.4]) { g.beginPath(); g.ellipse(X + Math.cos(a) * s * .5, Y + Math.sin(a) * s * .5, s * .15, s * .065, a + 1, 0, 7); g.fill(); } } g.restore(); };
  cell('door', '#2a241e', () => { g.beginPath(); g.rect(0, 0, S, S); pane(0, S, ['#231f1a', '#120f0c']); for (let i = 0; i < 3; i++) { arch(12 + i * 80, 96, 72, 160, 44); fill('#3a2415'); arch(20 + i * 80, 108, 56, 60, 34); pane(108, 60, ['#8fb8a4', '#476a60'], '#fff0c0'); box(46 + i * 80, 108, 4, 148, '#1c1009'); box(12 + i * 80, 172, 72, 5, '#1c1009'); } }, .05);
  cell('cal', INK, () => { if (night) return; g.strokeStyle = '#f3f1e8'; g.lineWidth = 7; g.strokeRect(9, 9, 238, 238); g.lineCap = 'round'; g.lineWidth = 11; for (let i = 0; i < 9; i++) { const x = 28 + i * 24; g.beginPath(); if (i % 3 === 0) { g.moveTo(x + 6, 42); g.lineTo(x, 178); } else { g.moveTo(x - 10, 150 + r() * 30); g.bezierCurveTo(x + 4, 214, x + 30, 200, x + 22, 118 + r() * 30); } g.stroke(); } g.lineWidth = 8; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(24 + i * 52, 208 + (i % 2) * 14); g.bezierCurveTo(44 + i * 52, 236, 74 + i * 52, 220, 80 + i * 52, 196); g.stroke(); } g.fillStyle = '#f3f1e8'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(24 + r() * 208, 34 + r() * 90, 6, 4, .7, 0, 7); g.fill(); } }, .1);
  cell('spn', INK, () => scroll(0, 0, S, S, 46, 6), .05);
  cell('leaf', WH, () => { scroll(16, 10, 224, 236, 44, 5); if (night) return; g.beginPath(); g.moveTo(128, 22); g.bezierCurveTo(222, 100, 206, 182, 128, 222); g.bezierCurveTo(50, 182, 34, 100, 128, 22); g.fillStyle = '#f0eee6'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; for (const k of [.78, .5, .24]) { g.beginPath(); g.moveTo(128, 125 - 100 * k); g.bezierCurveTo(128 + 94 * k, 125 - 25 * k, 128 + 78 * k, 125 + 57 * k, 128, 125 + 97 * k); g.bezierCurveTo(128 - 78 * k, 125 + 57 * k, 128 - 94 * k, 125 - 25 * k, 128, 125 - 100 * k); g.stroke(); } }, .1);
  for (const [n, up] of [['wLo', 0], ['wUp', 1]]) cell(n, WH, () => { box(0, 0, S, 30, W2); scroll(26, 8, 204, 18, 18, 3); shade(30, 12, .3); scroll(24, 40, 208, 190, 34, 4); arch(38, 62, 180, up ? 160 : 194, 92, 9); fill(W2); arch(52, 78, 152, up ? 136 : 178, 78, 9); pane(78, 170); if (up) { box(52, 170, 152, 44, W2); for (let i = 0; i < 11; i++) box(56 + i * 13.4, 176, 6, 34, '#2b2924'); box(24, 222, 208, 34, WH); scroll(30, 228, 196, 22, 20, 3); } else { box(125, 90, 5, 166, '#5b4632'); box(52, 156, 152, 5, '#5b4632'); } box(0, 30, 20, 226, W2); box(236, 30, 20, 226, W2); box(20, 30, 3, 226, W3); box(233, 30, 3, 226, W3); }, .2);
  cell('bl', WH, () => { box(0, 0, S, 16, W2); shade(16, 14, .22); arch(34, 48, 188, 208, 96, 0); fill(W3); arch(46, 62, 164, 194, 84, 0); fill('#e3e0d6'); if (!night) { g.save(); g.clip(); shade(58, 60, .3); g.restore(); } box(0, 30, 12, 226, W2); box(244, 30, 12, 226, W2); if (night) return; g.strokeStyle = W3; g.lineWidth = 3; g.strokeRect(24, 32, 208, 230); });
  cell('arc', WH, () => { box(0, 0, S, 16, W2); shade(16, 14, .25); arch(30, 44, 196, 212, 104, 9); fill(W2); arch(44, 60, 168, 196, 90, 9); pane(60, 196, ['#4a443a', '#26221c'], '#ffdf9e'); arch(84, 116, 88, 140, 48); pane(116, 140, ['#2d2822', '#14110e'], '#c98d44'); box(0, 30, 10, 226, W3); box(246, 30, 10, 226, W3); });
  cell('par', WH, () => { box(0, 0, S, 22, W2); for (let i = 0; i < 4; i++) { arch(10 + i * 64, 44, 44, 168, 30); pane(44, 168, ['#7c7f86', '#55585e'], '#6b4a20'); } box(0, 212, S, 44, W2); box(0, 214, S, 4, W3); });
  cell('win', WH, () => { arch(46, 30, 164, 226, 86); fill(W3); arch(60, 46, 136, 210, 72); fill('#e6e3d9'); for (const x of [70, 134]) { arch(x, 82, 52, 130, 34); pane(82, 130, ['#37342e', '#171512']); } box(122, 90, 12, 122, W2); box(52, 192, 152, 40, '#3f8a94'); for (let i = 0; i < 12; i++) box(56 + i * 12.6, 196, 6, 32, '#23464c'); box(44, 232, 168, 10, W2); });
  cell('tri', WH, () => { for (let i = 0; i < 3; i++) { arch(12 + i * 80, 40, 72, 216, 48); fill(W2); arch(20 + i * 80, 52, 56, 204, 40); pane(52, 204); } }, .1);
  cell('shop', '#d9d2c6', () => { box(0, 0, S, 14, '#f2ebdf'); shade(14, 20); const c = ['#2f6f9f', '#8d8f8c', '#a8432f', '#3f7a58']; for (let i = 0; i < 2; i++) { arch(10 + i * 124, 40, 112, 216, 60); fill('#efe6d8'); arch(20 + i * 124, 52, 92, 204, 52); pane(52, 204, ['#4a4038', '#241d17'], '#ffcf80'); const k = c[r() * 4 | 0]; box(20 + i * 124, 128, 92, 128, i ? k : '#5b4a3a'); for (let j = 0; j < 12; j++) box(20 + i * 124, 130 + j * 11, 92, 2, 'rgba(0,0,0,.3)'); box(16 + i * 124, 104, 100, 26, c[(r() * 4) | 0]); box(28 + i * 124, 113, 76, 7, '#f6eeda'); } }, .8);
  cell('stu', WH, () => { box(0, 0, 22, S, W2); box(234, 0, 22, S, W2); if (night) return; g.fillStyle = '#a9a59a'; for (let j = 0; j < 5; j++) for (const [x, y] of [[80, 26], [176, 26], [128, 51]]) { const Y = y + j * 51; g.beginPath(); g.moveTo(x, Y - 20); g.lineTo(x + 22, Y); g.lineTo(x, Y + 20); g.lineTo(x - 22, Y); g.fill(); } });
  cell('lat', '#174f36', () => { if (night) return; g.strokeStyle = '#49a87a'; g.lineWidth = 9; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * 64, 20); g.lineTo(i * 64 + 216, 236); g.moveTo(i * 64 + 216, 20); g.lineTo(i * 64, 236); g.stroke(); } box(0, 0, S, 24, '#2f8a5e'); box(0, 232, S, 24, '#2f8a5e'); box(0, 0, 10, S, '#2f8a5e'); }, .1);
  cell('flo', '#c6bcaa', () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(i * 64 + 1, j * 64 + 1, 62, 62, ['#cfc5b3', '#c3b8a4', '#d5ccbb', '#baae9a'][r() * 4 | 0]); }, .4);
});

/* ---------- shapes ---------- */
class CIB extends UBB {
  uv(c, x0 = 0, x1 = 1, y0 = 0, y1 = 1) { const [x, y] = CIC[c], e = .008, X = t => (x + e + t * (1 - 2 * e)) / 4, Y = t => 1 - (y + 1 - e - t * (1 - 2 * e)) / 4; return [X(x0), Y(y0), X(x1), Y(y0), X(x1), Y(y1), X(x0), Y(y1)]; }
  face(a, b, y0, y1, c, n = 1, k, lit) { super.face(a, b, y0, y1, c, n, c && this.tint ? this.tint : k, lit); }
  /* black panel over an arch in the wall a-b, cut out along the arch */
  span(a, b, w, y0, hs, rise, top, half) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], o = .07, Q = (s, y) => [m[0] + t[0] * s - t[1] * o, y, m[1] + t[1] * s + t[0] * o], C = this.prof(w / 2 + .26, y0 + hs, rise + .28, .35, 24, 0, 0, y0 + hs), lo = y0 + hs, U = s => (s + half) / (2 * half), V = y => (y - lo) / (top - lo); C[0][0] = -half; C[C.length - 1][0] = half; C.splice(1, 0, [-w / 2 - .26, lo]); C.splice(C.length - 1, 0, [w / 2 + .26, lo]); for (let i = 0; i < C.length - 1; i++) { const p = C[i], q = C[i + 1]; if (q[0] - p[0] < .001) continue; const [ax, ay, bx, , , cy] = this.uv('spn'), X = s => lerp(ax, bx, U(s)), Y = y => lerp(ay, cy, V(y)); this.q(Q(...p), Q(...q), Q(q[0], top), Q(p[0], top), [.96, .96, .96], [X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), X(q[0]), Y(top), X(p[0]), Y(top)]); } }
  /* thin many-sided turret with a small pavilion top */
  gul(u, v, y, h, r, k, kd = CIK.iron) { this.turn(u, v, [[r * 1.3, y], [r * 1.3, y + .3], [r, y + .4], [r * .9, y + h * .6], [r * 1.35, y + h * .62], [r * 1.35, y + h * .67], [r * .8, y + h * .69], [r * .75, y + h * .88], [r * 1.4, y + h * .9], [r * 1.3, y + h * .94]], 8, k, 1, .39); this.turn(u, v, [[r * 1.05, y + h * .94], [r * 1.1, y + h * .99], [r * .6, y + h * 1.06], [r * .12, y + h * 1.1], [r * .3, y + h * 1.14], [0, y + h * 1.26]], 8, kd); }
  /* tall iron spire: rings of shrinking size on a rod, crescent on top */
  spire(u, v, y, h, r, k) { const p = [[r, y], [r * .3, y + h * .05]]; for (let i = 0; i < 5; i++) { const a = h * (.12 + i * .13), s = r * (.95 - i * .15); p.push([r * .16, y + a - h * .05], [s, y + a], [s * .8, y + a + h * .025], [r * .16, y + a + h * .05]); } p.push([r * .1, y + h * .84], [0, y + h * .9]); this.turn(u, v, p, 8, k); for (let i = 0; i < 10; i++) { const a = -.9 + i * .5, c = a + .5, q = t => this.P(u + Math.cos(t) * r * .55, y + h * .95 + Math.sin(t) * r * .55, v); if (a < 4) this.tube(q(a), q(c), r * .1, k, 5); } }
  wall(u0, u1, v0, v1, h = 3.8) { this.blk(u0, u1, 0, h, v0, v1, null, 'bl', 3.3, CIK.w); const L = u1 - u0 > v1 - v0, o = .06; for (const [a, b] of L ? [[[u0, v1 - o], [u1, v1 - o]], [[u1, v0 + o], [u0, v0 + o]]] : [[[u1 - o, v1], [u1 - o, v0]], [[u0 + o, v0], [u0 + o, v1]]]) this.merl(a, b, h, .75, .8, CIK.w2); this.sol(u0, u1, v0, v1, h + .5); }
}

/* ---------- the hall ---------- */
function ciHall() {
  const b = new CIB(CI), K = CIK, Y = 1.1, E = 9.1, F = 13.2, A = 10.2, W = 20.7, V0 = -8.5, V1 = 7; b.plat(...CI.pl[0].r, Y, { st: CI.pl[0].st, c: 'bl', w: 3, k: K.w, ks: K.w3, fl: 'flo', fs: 2.4 });
  /* wings: two floors of black and white panels */
  for (const [a, c] of [[[A, V1], [W, V1]], [[-W, V1], [-A, V1]], [[W, V1], [W, V0]], [[W, V0], [-W, V0]], [[-W, V0], [-W, V1]], [[A, F], [A, V1]], [[-A, V1], [-A, F]]]) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(L / 2.08); b.face(a, c, Y, 5, 'wLo', n); b.face(a, c, 5, 8.5, 'wUp', n); b.ledge(a, c, 4.9, 5.05, .12, K.w2); b.face(a, c, 8.5, E, 'cal', Math.max(1, Math.round(L / 3)));
    b.eav(a, c, E, 1.35, K.w2); b.face(a, c, E + .1, E + 1.35, 'par', Math.max(1, Math.round(L / 2.6))); b.face(c, a, E + .1, E + 1.35, null, 1, K.w); b.ledge(a, c, E + 1.35, E + 1.5, .12, K.w2); b.merl(a, c, E + 1.5, .55, .65, K.w2); for (let i = 0; i <= n; i++) b.bar(a, c, i * L / n, .3, Y, 8.6, .16, K.w2); for (let i = 0; i < n * 2; i++) b.bar(a, c, (i + .5) * L / n / 2, .16, E - .75, E - .1, .7, K.w2); b.ledge(a, c, Y, Y + .5, .12, K.w3);
  }
  /* front: five scalloped arches between leaf panels */
  { const a = [-A, F], c = [A, F], B = 3.36, w = 2.55; for (let i = 0; i < 5; i++) { const p = [-8.4 + i * B, F], q = [-8.4 + i * B + B, F]; b.sarch(p, q, Y, 7, w, 2.9, 1.6, 1.5, K.w, K.w3, K.w2, 'door', 9); b.span(p, q, w, Y, 2.9, 1.6, 6.75, B / 2 - .24); b.face([p[0] + .2, F + .06], [q[0] - .2, F + .06], 7.2, 8.35, 'cal', 2); }
    for (const s of [-1, 1]) { const u = s * 9.3; b.face([u - .9, F], [u + .9, F], Y, 7, null, 1, K.w); b.face([u - .68, F + .06], [u + .68, F + .06], Y + .5, 3.7, 'leaf', 1); b.face([u - .68, F + .06], [u + .68, F + .06], 3.95, 6.75, 'leaf', 1); b.face([u - .68, F + .06], [u + .68, F + .06], 7.2, 8.35, 'cal', 1); }
    b.face(a, c, 7, E, null, 1, K.w); for (let i = 0; i < 6; i++) { const u = -8.4 + i * B; b.turn(u, F + .16, [[.3, Y], [.3, Y + .5], [.17, Y + .7], [.15, 4.2], [.28, 4.5]], 8, K.w2); b.bar(a, c, u + A, .22, 4.5, 8.5, .12, K.w2); } for (const s of [0, 2 * A]) b.bar(a, c, s, .5, Y, E, .2, K.w2);
    b.ledge(a, c, 6.95, 7.1, .14, K.w2); b.ledge(a, c, 8.45, 8.6, .16, K.w2); for (let i = 0; i < 21; i++) b.bar(a, c, .5 + i * 1.02, .2, E - .85, E - .1, .95, K.w2); b.eav(a, c, E, 1.7, K.w2); b.face(a, c, E + .1, E + 1.35, 'par', 8); b.face(c, a, E + .1, E + 1.35, null, 1, K.w); b.ledge(a, c, E + 1.35, E + 1.5, .12, K.w2); b.merl(a, c, E + 1.5, .55, .65, K.w2);
    const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; p.push([Math.cos(t) * 1.5, E + 1.4 + Math.sin(t) * 1.3]); } b.slab(p, F - .5, F + .1, K.w2); b.slab(p.map(([x, y]) => [x * .72, E + 1.45 + (y - E - 1.4) * .72]), F, F + .14, K.gold); }
  b.q([-W, E + .12, V1], [W, E + .12, V1], [W, E + .12, V0], [-W, E + .12, V0], K.roof); b.q([-A, E + .12, F], [A, E + .12, F], [A, E + .12, V1], [-A, E + .12, V1], K.roof);
  /* upper storey round the dome's foot, then the dome */
  b.blk(-9.6, 9.6, E, 12.3, -6.6, 5.8, null, 'bl', 1.7, K.roof); b.band(-9.6, 9.6, -6.6, 5.8, 12.15, 12.4, .3, K.w2); b.bal(-9.6, 9.6, -6.6, 5.8, 12.4, .85, 'par', K.w2, 2.3); b.turn(0, 0, [[6, 12.3], [6, 12.8], [5, 12.9]], 24, K.w); b.ring(0, 0, 5, 12.8, 14.3, 20, 'arc', null); b.turn(0, 0, [[5, 14.3], [5.5, 14.4], [5.5, 14.65], [4.4, 14.8]], 24, K.w2);
  b.dm(0, 0, 14.7, 5.15, UVO, K.bz, K.bz2, 44, .022); b.turn(0, 0, [[1.6, 21.9], [1.5, 22.3], [.5, 22.9]], 12, K.bz2); b.spire(0, 0, 22.6, 7, .75, K.iron);
  for (const s of [-1, 1]) { b.turn(s * 12.6, -5.6, [[2.3, E], [2.3, E + 1.5], [2.6, E + 1.6], [2.6, E + 1.8]], 8, K.w, 1, .39); b.dm(s * 12.6, -5.6, E + 1.7, 2.15, UVO, K.bz, K.bz2, 24, .025); b.spire(s * 12.6, -5.6, E + 5.1, 2.4, .26, K.iron);
    for (const [u, v, h] of [[A, F, 4.4], [W, V1, 4.4], [W, V0, 4.4], [9.6, 5.8, 6.6], [9.6, -6.6, 6.6], [6.2, 5.8, 5.4]]) b.gul(s * u, v, E, h, .42, K.w2); }
  b.sol(-W, W, V0, V1, 12); b.sol(-A, A, V1, F, 12); return b;
}

/* ---------- tomb of Princess Zinat Asiya and its twin: a small brick and plaster Taj ---------- */
function ciTomb(o, C) {
  const b = new CIB(o), K = CIK, Y = .8, H = 8.6, R = 5.6; b.tint = C; b.plat(...CI.pl[1].r, Y, { st: CI.pl[1].st, c: 'bl', w: 2.4, k: C, ks: K.w3, fl: 'flo', fs: 2.3 });
  const S = [[-R, R], [R, R], [R, -R], [-R, -R]]; for (let i = 0; i < 4; i++) {
    const a = S[i], c = S[(i + 1) % 4], t = [(c[0] - a[0]) / 11.2, (c[1] - a[1]) / 11.2], at = s => [a[0] + t[0] * s, a[1] + t[1] * s];
    for (const [y0, y1, hs, rs] of [[Y, 4.7, 2, 1], [4.7, H, 1.9, 1]]) { for (let j = 0; j < 3; j++) b.la(at(2.75 + j * 1.9), at(4.65 + j * 1.9), y0, y1, 1.4, hs, rs, 1.1, C, K.w3, 'door', .4); for (const s of [0, 8.45]) b.face(at(s), at(s + 2.75), y0, y1, y0 < 1 ? 'bl' : 'win', 1); }
    b.ledge(a, c, 4.6, 4.8, .16, K.w2); b.ledge(a, c, H - .15, H + .05, .25, K.w2); b.merl(a, c, H, .7, .7, K.w2); for (const s of [0, 2.75, 8.45, 11.2]) b.bar(a, c, s, .3, Y, H, .13, K.w2); b.face(at(2.75), at(8.45), H, H + .9, 'cal', 0); b.ledge(a, c, Y, Y + .4, .15, K.w3);
  }
  b.q([-R, H, R], [R, H, R], [R, H, -R], [-R, H, -R], K.roof);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { b.ring(u * 4, v * 4, 1.75, H, H + 2.3, 8, 'arc', null, .39); b.turn(u * 4, v * 4, [[1.75, H + 2.3], [2.15, H + 2.35], [2.15, H + 2.5], [1.7, H + 2.6]], 16, K.w2); b.dm(u * 4, v * 4, H + 2.5, 1.78, UVO, C, K.w3, 20, .012); b.spire(u * 4, v * 4, H + 5.2, 2, .26, K.iron);
    /* corner minarets on the platform */
    b.turn(u * 8.5, v * 8.5, [[1.05, Y], [1.05, Y + .7], [.82, Y + .9], [.74, 4.4], [1.05, 4.6], [1.05, 4.8], [.72, 4.9], [.64, 8], [.95, 8.2], [.95, 8.4], [.6, 8.5], [.55, 10.6], [.95, 10.9], [.95, 11.1]], 10, C); b.chh(u * 8.5, v * 8.5, 11.05, .55, 1.3, K.w2, C, 6, 10); b.sol(u * 8.5 - .8, u * 8.5 + .8, v * 8.5 - .8, v * 8.5 + .8, 8); }
  b.ring(0, 0, 3.3, H, H + 2.5, 12, 'bl', null); b.turn(0, 0, [[3.3, H + 2.5], [3.7, H + 2.6], [3.7, H + 2.8], [3.2, H + 2.95]], 24, K.w2); b.dm(0, 0, H + 2.8, 3.35, UVO, C, K.w3, 32, .012); b.turn(0, 0, [[1.3, H + 7.3], [1.2, H + 7.9], [1.5, H + 8], [.6, H + 8.5]], 10, K.iron); b.spire(0, 0, H + 8.2, 3.6, .5, K.iron); b.sol(-R, R, -R, R, 11); return b;
}

/* ---------- Husainabad mosque: three domes, two slim minarets, two stout towers on the platform's edge ---------- */
function ciMosque() {
  const b = new CIB(CI.mos), K = CIK, Y = 1.4, p = CI.pl[3], U = 7.6, F = 4, H = 8.4; b.plat(...p.r, Y, { st: p.st, c: 'bl', w: 2.6, k: K.w, ks: K.w3, fl: 'flo', fs: 2.4, rail: 'par', kr: K.w2 });
  for (const [u0, u1, w, hs, r] of [[-U, -2.7, 2.6, 2.4, 1.4], [-2.7, 2.7, 3.3, 3, 1.9], [2.7, U, 2.6, 2.4, 1.4]]) { b.sarch([u0, F], [u1, F], Y, H, w, hs, r, 1.4, K.w, K.w3, K.w2, 'door', 9); b.face([u0 + .5, F + .05], [u1 - .5, F + .05], 7, 7.9, 'par', 2); }
  b.face([U, F], [U, -4.4], Y, H, 'bl', 3); b.face([U, -4.4], [-U, -4.4], 0, H, 'bl', 6); b.face([-U, -4.4], [-U, F], Y, H, 'bl', 3); b.band(-U, U, -4.4, F, H - .2, H + .1, .35, K.w2); for (const [a, c] of [[[-U, F], [U, F]], [[U, F], [U, -4.4]], [[U, -4.4], [-U, -4.4]], [[-U, -4.4], [-U, F]]]) b.merl(a, c, H + .1, 1, .8, K.w2); b.q([-U, H, F], [U, H, F], [U, H, -4.4], [-U, H, -4.4], K.roof);
  for (const [u, r] of [[0, 2.3], [-5, 1.8], [5, 1.8]]) { b.turn(u, -.4, [[r * .95, H], [r * .95, H + 1.1], [r * 1.12, H + 1.2], [r * .9, H + 1.4]], 16, K.w); b.dm(u, -.4, H + 1.25, r, UVO, K.w2, K.w3, 24, .015); b.fin(u, -.4, H + 1.2 + r * 1.6, 1.5, K.gold); }
  for (const s of [-1, 1]) {
    b.turn(s * U, F, [[.85, 0], [.85, 2], [.62, 2.2], [.55, 6], [.8, 6.2], [.8, 6.4], [.52, 6.5], [.48, 10.4], [.78, 10.6], [.78, 10.8], [.46, 10.9], [.42, 13.4], [.72, 13.6], [.72, 13.8]], 10, K.w); b.chh(s * U, F, 13.75, .44, 1.2, K.w2, K.w2, 6, 10); b.sol(s * U - .8, s * U + .8, F - .8, F + .8, 9);
    const u = s * 8.6, v = 20.6; b.turn(u, v, [[1.75, 0], [1.75, 1.5], [1.35, 1.7], [1.25, 4.9], [1.75, 5.1], [1.75, 5.3], [1.2, 5.4], [1.15, 6.6]], 8, K.w, 1, .39); b.ring(u, v, 1.2, 5.3, 9, 8, 'win', null, .39); b.turn(u, v, [[1.72, 5.3], [1.72, 6.1]], 8, K.iron, 1, .39); b.turn(u, v, [[1.2, 9], [1.7, 9.2], [1.7, 9.4], [1.1, 9.5]], 8, K.w2, 1, .39); b.dm(u, v, 9.4, 1.05, UVO, K.iron, K.bz2, 16, .03); b.fin(u, v, 11, 1.2, K.gold); b.sol(u - 1.5, u + 1.5, v - 1.5, v + 1.5, 9);
  }
  b.sol(-U, U, -4.4, F, 10); return b;
}

/* ---------- main gate: white towards the garden, weathered brown towards the road; the arcaded range on both sides ---------- */
function ciGate() {
  const b = new CIB(CI.gate), K = CIK, U = 6.2, W = 9.3, D = 4.7, d = 3.7, Y1 = 7.5, H = 12, Hw = 8.7;
  for (const f of [1, -1]) {
    const T = f > 0 ? K.br2 : K.w, k2 = f > 0 ? K.br2 : K.w2, k3 = f > 0 ? K.br3 : K.w3, k = f > 0 ? K.br : K.w, seg = (a, c, z) => f > 0 ? [[a, z], [c, z]] : [[c, -z], [a, -z]]; b.tint = T;
    const [p, q] = seg(-2.9, 2.9, D); b.sarch(p, q, 0, Y1, 4.3, 3.7, 2.4, D, k, k3, f > 0 ? K.grn2 : k2, null, 9); b.arch(p, q, Y1, H, 4.2, 2, 1.7, 1.1, k, k3, 'tri', .4, 1);
    for (const s of [-1, 1]) { const u0 = s > 0 ? 2.9 : -U, u1 = s > 0 ? U : -2.9, [a, c] = seg(u0, u1, D), [e, g] = seg(s > 0 ? U : -W, s > 0 ? W : -U, d), L = 3.3; b.face(a, c, 0, 4, 'bl', 1); b.face(a, c, 4, Y1, 'win', 1); b.face(a, c, Y1, H, 'win', 1); for (const y of [4.25, 7.85]) { b.bar(a, c, L / 2, 2.1, y, y + .2, .8, k2); b.bar(a, c, L / 2, 2, y + .2, y + 1, .72, K.teal); }
      b.face(e, g, 0, 4.3, 'bl', 1); b.bar(e, g, 1.55, 1.25, 0, 2.7, .05, K.teal); b.face(e, g, 4.3, Hw, 'win', 1); b.ledge(e, g, 4.2, 4.4, .16, k2); b.ledge(e, g, Hw - .2, Hw, .25, k2); b.merl(e, g, Hw, .9, .8, k2); }
    const [a, c] = seg(-U, U, D); b.ledge(a, c, Y1 - .1, Y1 + .12, .22, k2); b.ledge(a, c, H - .15, H + .1, .3, k2); b.merl(a, c, H + .1, .8, .8, k2); for (const s of [0, 3.3, 9.1, 12.4]) { const L = [seg(-U, U, D)[0], seg(-U, U, D)[1]], w = .8, t = f > 0 ? 1 : -1, at = e => [L[0][0] + t * (s + e), L[0][1] + f * .22]; b.bar(a, c, s, w, 0, H + .5, .21, k2); b.face(at(-w / 2 + .03), at(w / 2 - .03), .4, H + .3, 'stu', 1); }
    /* balcony over the arch */
    { const pr = [[-2.6, D], [-1.6, D + 1.5], [1.6, D + 1.5], [2.6, D]].map(([x, y]) => [x * f, y * f]); for (let i = 0; i < 3; i++) { b.face(pr[i], pr[i + 1], Y1 + .1, Y1 + .4, null, 1, k2); b.face(pr[i], pr[i + 1], Y1 + .4, Y1 + 1.4, null, 1, K.teal); b.face(pr[i + 1], pr[i], Y1 + .4, Y1 + 1.4, null, 1, K.teal); b.ledge(pr[i], pr[i + 1], Y1 + 1.4, Y1 + 1.5, .08, k2); } b.q([pr[0][0], Y1 + .1, pr[0][1]], [pr[1][0], Y1 + .1, pr[1][1]], [pr[2][0], Y1 + .1, pr[2][1]], [pr[3][0], Y1 + .1, pr[3][1]], k3); b.q([pr[0][0], Y1 + .4, pr[0][1]], [pr[1][0], Y1 + .4, pr[1][1]], [pr[2][0], Y1 + .4, pr[2][1]], [pr[3][0], Y1 + .4, pr[3][1]], k2); }
    /* pediment */
    { const v = f * D; b.slab([[-3.3, H], [3.3, H], [0, H + 2.3]], Math.min(v, v - f * .8), Math.max(v, v - f * .8) + (f > 0 ? .06 : 0), k2); if (f < 0) { b.tri(b.P(3.3, H, v), b.P(-3.3, H, v), b.P(0, H + 2.3, v), k2); } }
  }
  b.tint = K.w; for (const s of [-1, 1]) { const e = (u, D0, y0, y1) => { const [p, q] = s > 0 ? [[u, D0], [u, -D0]] : [[-u, -D0], [-u, D0]]; b.face(p, q, y0, y1, 'bl', 3); }; e(U, D, 0, H); e(W, d, 0, Hw); }
  b.q([-U, H, D], [U, H, D], [U, H, -D], [-U, H, -D], K.roof); for (const s of [-1, 1]) { const [x0, x1] = s > 0 ? [U, W] : [-W, -U]; b.q([x0, Hw, d], [x1, Hw, d], [x1, Hw, -d], [x0, Hw, -d], K.roof); }
  /* gold-tipped pinnacles, and the gilded fish over the pediment */
  const pin = (u, v, y, h) => { b.turn(u, v, [[.42, y], [.42, y + h * .45], [.55, y + h * .5]], 8, K.w2, 1, .39); b.turn(u, v, [[.5, y + h * .5], [.3, y + h * .72], [.08, y + h * .95], [0, y + h * 1.12]], 8, K.gold); }; for (const v of [-D + .4, D - .4]) for (const u of [-5.9, -2.9, 2.9, 5.9]) pin(u, v, H, 2); for (const u of [-8.9, 8.9]) for (const v of [-3.3, 3.3]) pin(u, v, Hw, 1.8);
  for (const v of [-D + .4, D - .4]) { b.turn(0, v, [[.12, H + 2.1], [.08, H + 3.1], [0, H + 3.2]], 6, K.iron); ciFish(b, 0, H + 3.3, v, .8); }
  for (const s of [-1, 1]) { b.sol(...[s * 2.15, s * U].sort((x, y) => x - y), -D, D, 13); b.sol(...[s * U, s * W].sort((x, y) => x - y), -d, d, 10); }
  /* the range: arcades inside, shops outside */
  for (const s of [-1, 1]) { const u0 = s > 0 ? W : -76.5, u1 = s > 0 ? 75.5 : -W, v0 = -4.7, v1 = 2.8, h = 5, n = Math.round((u1 - u0) / 3.7), t = [K.w, K.br2]; b.tint = t[1]; b.face([u0, v1], [u1, v1], 0, h, 'shop', n); b.tint = t[0]; b.face([u1, v0], [u0, v0], 0, h, 'arc', n); b.face([u1, v1], [u1, v0], 0, h, 'bl', 2); b.face([u0, v0], [u0, v1], 0, h, 'bl', 2); b.q([u0, h, v1], [u1, h, v1], [u1, h, v0], [u0, h, v0], K.roof); b.ledge([u0, v1], [u1, v1], h - .15, h + .1, .4, K.br2); b.ledge([u1, v0], [u0, v0], h - .15, h + .1, .3, K.w2); b.merl([u0, v1], [u1, v1], h + .1, .95, .95, K.br2); b.merl([u1, v0], [u0, v0], h + .1, .95, .95, K.w2); b.sol(u0, u1, v0, v1, 6);
    for (let i = 0; i < n; i++) if (cir() < .55) { const u = u0 + (i + .5) * (u1 - u0) / n, k = [K.teal, K.red, K.grn2, col('#d9a441')][cir() * 4 | 0]; b.q([u - 1.6, 2.5, v1 + 1.5], [u + 1.6, 2.5, v1 + 1.5], [u + 1.6, 3.1, v1], [u - 1.6, 3.1, v1], k); b.q([u + 1.6, 2.5, v1 + 1.5], [u - 1.6, 2.5, v1 + 1.5], [u - 1.6, 3.1, v1], [u + 1.6, 3.1, v1], k.map(e => e * .7)); } }
  return b;
}
/* flat gilded fish, nose towards +u, seen from both sides */
function ciFish(b, u, y, v, s) { const p = [[-1, .34], [-.62, .08], [-.2, -.2], [.3, -.24], [.8, 0], [.3, .24], [-.2, .2], [-.62, -.02], [-1, -.34]], K = CIK.gold; for (let i = 1; i < 8; i++) { const a = [p[0], p[i], p[i + 1]].map(q => b.P(u + q[0] * s, y + q[1] * s, v)); b.tri(a[0], a[1], a[2], K); b.tri(a[0], a[2], a[1], K); } }

/* ---------- the two Husainabad gates: three flame-edged arches over the road ---------- */
function ciPhatak(o) {
  const b = new CIB(o), K = CIK, F = 3.4, N = 40; b.tint = K.w;
  const one = (c, w, hs, r, t, ow, ohs, or, ot, z) => {
    const I = b.prof(w, hs, r, t, N), O = b.prof(ow, ohs, or, ot, N), mix = k => I.map((q, i) => [lerp(q[0], O[i][0], k), lerp(q[1], O[i][1], k)]), A = mix(.72), B = mix(.6), C = mix(.3), E = mix(.2);
    for (const f of [1, -1]) { const S = (p, y, q, x, k) => f > 0 ? b.strip(p, y, q, x, k, c) : b.strip(p.slice().reverse(), -y, q.slice().reverse(), -x, k, c); S(O, z, A, z, K.w); S(A, z, A, z - .45, K.w3); S(A, z - .45, B, z - .45, K.w2); S(B, z - .45, B, z - .8, K.w3); S(B, z - .8, C, z - .8, K.w); S(C, z - .8, C, z - 1.1, K.w3); S(C, z - 1.1, E, z - 1.1, K.w2); S(E, z - 1.1, E, z - 1.35, K.w3); S(E, z - 1.35, I, z - 1.35, K.w); { const L = b.prof(w, hs, r, t, N, 13, w * .11); S(I, z - 1.4, L, z - 1.4, K.w2); } }
    b.strip(O, z, O, -z, K.w3, c); b.strip(I, z - 1.35, I, -z + 1.35, K.w3, c);
    /* petals along the crest, both faces */
    let run = 0; for (let i = 1; i < O.length - 2; i++) { const a = O[i], e = O[i + 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]); run += l; if (run < .66 || a[1] < ohs) continue; run = 0; const n = [-(e[1] - a[1]) / l, (e[0] - a[0]) / l]; for (const v of [z - .3, .3 - z]) { const Q = d => b.P(c + a[0] + n[0] * d, a[1] + n[1] * d + d * .15, v); b.tube(Q(-.1), Q(.5), .1, K.w3, 5, .16); b.tube(Q(.5), Q(1.05), .24, K.w2, 6, .03); } }
  };
  one(0, 4.1, 5, 3.9, .5, 6.1, 7, 6.6, .75, F); for (const s of [-1, 1]) one(s * 8.9, 1.9, 3.7, 2.4, .5, 3.4, 5.2, 4.2, .75, F - .5);
  for (const s of [-1, 1]) { for (const v of [-1, 1]) { b.turn(s * 6, v * (F - .35), [[.75, 0], [.75, 1], [.6, 1.2], [.55, 8.6], [.8, 8.8], [.8, 9.1], [.5, 9.2], [.48, 10.6]], 8, K.w, 1, .39); b.chh(s * 6, v * (F - .35), 10.6, .55, 1.3, K.w2, K.w3, 6, 10); b.turn(s * 12.2, v * (F - .9), [[.6, 0], [.6, .8], [.45, 1], [.42, 6], [.65, 6.2], [.65, 6.5]], 8, K.w, 1, .39); b.chh(s * 12.2, v * (F - .9), 6.5, .45, 1.1, K.w2, K.w3, 6, 10); } b.sol(...[s * 4.1, s * 7].sort((x, y) => x - y), -F, F, 12); b.sol(...[s * 10.8, s * 12.7].sort((x, y) => x - y), -F, F, 9); }
  b.turn(0, 0, [[.9, 13], [.9, 13.7], [1.1, 13.8]], 8, K.w, 1, .39); b.chh(0, 0, 13.7, .8, 1.5, K.w2, K.w3, 8, 12); return b;
}

/* ---------- walls, side courts, bath house, bridge, statues, tank edges ---------- */
function ciYard() {
  const b = new CIB(CI), K = CIK, W = CI.W, h = .3; b.wall(-W - h, -W + h, -10, 131.6); b.wall(W - h, W + h, -10, 97); b.wall(W, 60, 96.7, 97.3); b.wall(60 - h, 60 + h, 97, 121); b.wall(W, 60, 120.7, 121.3); b.wall(W - h, W + h, 121, 131.6); b.wall(-W, W, -10.6, -10);
  for (const s of [-1, 1]) { const [u0, u1] = s > 0 ? [21.2, W - .3] : [-W + .3, -21.2]; b.blk(u0, u1, 0, 4.4, -9.8, 3.4, null, 'bl', 3.2, K.tile); b.merl([u0, 3.4], [u1, 3.4], 4.4, .8, .85, K.w2); b.sol(u0, u1, -9.8, 3.4, 5); const m = (u0 + u1) / 2; b.blk(m - 1.3, m + 1.3, 0, 3.1, 3.4, 3.46, null, 'door', 2.6, K.w); for (const e of [-5.5, 5.5]) b.q([m + e - 3, 4.45, 2.4], [m + e + 3, 4.45, 2.4], [m + e + 3, 5.5, -3], [m + e - 3, 5.5, -3], K.tile); for (const e of [-5.5, 5.5]) b.q([m + e + 3, 4.45, -8.6], [m + e - 3, 4.45, -8.6], [m + e - 3, 5.5, -3], [m + e + 3, 5.5, -3], K.tile); }
  /* royal bath: low, thick walls, three flat domes */
  { b.tint = K.br2; b.blk(-43.6, -36, 0, 3.8, 96, 110, null, 'bl', 3.5, K.roof); b.tint = 0; b.band(-43.6, -36, 96, 110, 3.6, 3.9, .3, K.br2); for (const v of [99, 103, 107]) b.dome(-39.8, v, 3.8, 1.7, K.br2, 14, .75); b.sol(-43.6, -36, 96, 110, 5); }
  /* stone edge of the tank, stepping out at both ends */
  { const e = .5, y = .55, R = (u0, u1, v0, v1) => { b.blk(u0, u1, 0, y, v0, v1, K.w, null, 4, K.w2); }; for (const s of [-1, 1]) { for (const [v0, v1, w] of CI.tank) R(...[s * w, s * (w + e)].sort((x, y2) => x - y2), v0, v1); for (const v of [49.2, 100.2]) R(...[s * 4.3, s * 5.9].sort((x, y2) => x - y2), v === 49.2 ? v : v - e, v === 49.2 ? v + e : v); } R(-5.9, 5.9, 38.7 - e, 38.7); R(-5.9, 5.9, 112.5, 112.5 + e); for (const [v0, v1, w] of CI.tank) b.sol(-w - e, w + e, v0 - (v0 < 40 ? e : 0), v1 + (v1 > 110 ? e : 0), .6);
    /* fountain jets in the long tank, small tank before the terrace */
    for (const v of [44, 57, 66, 85, 94, 106]) b.turn(0, v, [[.5, .3], [.42, .55], [.12, .6], [.06, 1.1], [.16, 1.2], [0, 1.35]], 8, K.w3); const T = [[-5.2, 5.2, 24.6, 25.1], [-5.2, 5.2, 30.1, 30.6], [-5.2, -4.7, 25.1, 30.1], [4.7, 5.2, 25.1, 30.1]]; for (const [a, c, d, f] of T) b.blk(a, c, 0, .95, d, f, K.w, null, 4, K.w2); b.sol(-5.2, 5.2, 24.6, 30.6, 1); b.turn(0, 27.6, [[1.1, .3], [1, 1], [.3, 1.1], [.25, 1.7], [.8, 1.9], [.75, 2], [.15, 2], [0, 2.6]], 12, K.w2); }
  /* the green iron bridge */
  { const B = CI.bridge, n = 16, Y = u => Math.max(.08, B.h * (1 - (u / B.l) ** 2)); for (let i = 0; i < n; i++) { const a = -B.l + 2 * B.l * i / n, c = a + 2 * B.l / n; b.q([a, Y(a), B.v + B.w], [c, Y(c), B.v + B.w], [c, Y(c), B.v - B.w], [a, Y(a), B.v - B.w], [.96, .96, .96], b.uv('flo')); for (const s of [1, -1]) for (const f of [1, -1]) { const [p, q] = f > 0 ? [a, c] : [c, a], z = B.v + s * (B.w + .04) + f * .03; b.q([p, Y(p) - .28, z], [q, Y(q) - .28, z], [q, Y(q) + .95, z], [p, Y(p) + .95, z], [.96, .96, .96], b.uv('lat')); } for (const s of [-1, 1]) b.tube(b.P(a, Y(a) + .98, B.v + s * (B.w + .04)), b.P(c, Y(c) + .98, B.v + s * (B.w + .04)), .06, K.grn2, 5); b.q([c, Y(c) - .25, B.v + B.w], [a, Y(a) - .25, B.v + B.w], [a, Y(a) - .25, B.v - B.w], [c, Y(c) - .25, B.v - B.w], K.grn); } for (const s of [-1, 1]) { b.sol(-B.l, B.l, B.v + s * (B.w + .05) - .08, B.v + s * (B.w + .05) + .08, 2.7); for (const e of [-1, 1]) { b.turn(e * B.l, B.v + s * (B.w + .1), [[.22, 0], [.22, 1.2], [.32, 1.3], [.2, 1.6], [0, 1.9]], 8, K.grn); } } }
  /* the golden figures that hold the lightning chain, and the fish weathervane between them */
  for (const s of [-1, 1]) { const u = s * 7.6, v = 125.5; b.blk(u - .75, u + .75, 0, 1.1, v - .75, v + .75, K.w2); b.man(u, 1.1, v, 2, K.gold, K.gold); b.sol(u - .85, u + .85, v - .85, v + .85, 3); let p = [u + s * .3, 2.3, v]; for (let i = 1; i <= 8; i++) { const t = i / 8, q = [lerp(u + s * .3, s * 8.9, t), lerp(2.3, 10, t) - Math.sin(t * Math.PI) * .9, lerp(v, 132.6, t)]; b.tb(p, q, .035, K.iron, 4); p = q; } }
  b.blk(-.6, .6, 0, .9, 119.4, 120.6, K.w2); b.turn(0, 120, [[.09, .9], [.06, 5.6], [0, 5.7]], 6, K.iron); ciFish(b, 0, 5.9, 120, .8); b.sol(-.7, .7, 119.3, 120.7, 4);
  /* green lamp pillars at the tank's corners; white lamp posts down the walks */
  for (const s of [-1, 1]) { for (const v of [38, 54, 97, 113.4]) { const u = s * (v > 50 && v < 100 ? 6 : 7); b.turn(u, v, [[.38, 0], [.38, .5], [.24, .6], [.24, 1.7], [.42, 1.8], [.42, 2]], 8, K.grn, 1, .39); b.turn(u, v, [[.36, 2], [.3, 2.4], [0, 2.7]], 8, K.gold); b.sol(u - .35, u + .35, v - .35, v + .35, 2.5); } for (const v of [46, 61, 69, 83, 91, 106]) b.lamp(s * 6.9, v, 0, 3.4, K.w2); }
  return b;
}

/* ---------- paving, lawns, hedges, pots, water ---------- */
function ciGround(s, pv, tl, gr) {
  const K = CIK, pl = (b, u0, u1, v0, v1, y, k) => poly(b, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(q => CI.P(...q)), y, k); for (const [a, c, v0, v1] of [[-44.5, 44.5, 3, 25], [-44.5, -5, 25, 30], [5, 44.5, 25, 30], [-44.5, 44.5, 30, 38.4], [-44.5, 44.5, 112.8, 131.6], ...CI.tank.flatMap(([v0, v1, w], i) => { const a = i ? v0 : 38.4, c = i < 2 ? v1 : 112.8; return [[-44.5, -w - .2, a, c], [w + .2, 44.5, a, c]]; })]) pl(pv, a, c, v0, v1, .06, K.pave); pl(pv, 44.5, 60, 97, 121, .06, K.pave); pl(pv, -76, 75, 139, 151, .06, K.pave2); pl(pv, -2.2, 2.2, 131, 141.5, .07, K.pave2);
  for (const e of [-1, 1]) pl(tl, ...[e * 9.2, e * 11.4].sort((x, y) => x - y), 31, 129, .085, K.red); pl(tl, -11.4, 11.4, 127, 129, .086, K.red); pl(tl, -2, 2, 129, 131.5, .086, K.red); for (const e of [-1, 1]) pl(tl, ...[e * 11.4, e * 24].sort((x, y) => x - y), 74, 76, .086, K.red);
  const box = (u0, v0, u1, v1, w, y, h, k, t) => cbBox(s, ...CI.P(u0, v0), ...CI.P(u1, v1), w, y, h, k, t), free = (u, v) => ![CI.tomb, CI.twin, CI.mos].some((o, i) => { const [a, b] = CI.in(o, ...CI.P(u, v)), r = CI.pl[i + 1].r; return a > r[0] - .6 && a < r[1] + .6 && b > r[2] - .6 && b < r[3] + 2.6; });
  for (const [a, c, d, e] of CI.lawn) { pl(gr, a, c, d, e, .12, K.turf); for (const [p, q, x, y] of [[a, d, c, d], [c, d, c, e], [c, e, a, e], [a, e, a, d]]) box(p, q, x, y, .24, 0, .26, K.w3); for (const [p, q, x, y] of [[a + .7, d + .6, c - .7, d + .6], [a + .7, e - .6, c - .7, e - .6]]) { const n = Math.max(1, Math.round((x - p) / 1.6)); for (let i = 0; i < n; i++) box(lerp(p, x, i / n), q, lerp(p, x, (i + 1) / n), y, .7, .1, .5 + cir() * .1, K.hedge, K.hedge.map(z => z * 1.25)); } }
  /* flower bed before the main gate */
  pl(gr, -4, 4, 115.4, 124, .12, K.turf); for (const [p, q, x, y] of [[-4, 115.4, 4, 115.4], [4, 115.4, 4, 124], [4, 124, -4, 124], [-4, 124, -4, 115.4]]) { box(p, q, x, y, .5, .05, .55, K.hedge, K.hedge.map(z => z * 1.25)); cbSol(...CI.P(p, q), ...CI.P(x, y), .5, .6); }
  /* clipped cones and red pots along both walks */
  const f = new CIB(CI); for (const e of [-1, 1]) for (let i = 0; i < 24; i++) { const v = 36 + i * 3.6; if (Math.abs(v - 75) < 3) continue; const u = e * 13.4; if (i % 2) { f.turn(u, v, [[.55, .1], [.62, .4], [.4, 1.1], [0, 1.9]], 9, K.hedge); } else { f.turn(u, v, [[.26, .05], [.4, .55], [.44, .55], [.44, .66], [.3, .66]], 9, K.pot); f.turn(u, v, [[.3, .6], [.55, .9], [.5, 1.25], [0, 1.55]], 8, K.hedge); } } for (const e of [-1, 1]) for (const v of [25, 28, 31]) f.turn(e * 6.2, v, [[.26, .05], [.4, .55], [.44, .66], [.3, .66], [.55, .95], [0, 1.6]], 9, [K.pot, K.pot, K.hedge, K.hedge, K.hedge]); lmJoin(s, f);
  /* water */
  const w = new B(); for (const [v0, v1, a] of CI.tank) pl(w, -a, a, v0, v1, .4, K.wat); pl(w, -4.7, 4.7, 25.1, 30.1, .8, K.wat); upward(w); CI.water = w; CI.free = free;
}
/* houses of the quarter, where the old, too wide courtyard used to reach */
function ciHouses() { const L = []; for (const s of [-1, 1]) for (let v = -14; v < (s > 0 ? 90 : 122);) { const w = 6.5 + cir() * 3.5, d = 9 + cir() * 3, u = s * (46.2 + d / 2), k = 'pmbp'[cir() * 4 | 0]; L.push({ p: [[-d / 2, 0], [d / 2, 0], [d / 2, w - .3], [-d / 2, w - .3]].map(q => CI.P(u + q[0], v + q[1])), h: 4 + cir() * 7, k, to: CI.P(u, v + w / 2), own: 1 }); v += w + (cir() < .2 ? 1.8 : 0); } return L; }

/* ---------- trees, parked vehicles, people ---------- */
function ciLife() {
  const tree = (u, v, k) => { const [x, z] = CI.P(u, v); (k === 4 ? CI.palms : CI.trees).push([x, z, k]); if (k < 5) OCS.push([x, z, 1, 0, .22, .22, 5]); }; for (const [u, v, k] of [[38, 12, 0], [31, 22, 1], [39, 30, 0], [33, 40, 3], [25, 34, 2], [-38, 10, 1], [-30, 18, 0], [-39, 26, 0], [-34, 38, 3], [-26, 32, 1], [-34, 90, 0], [-41, 92, 1], [-34, 113, 0], [-41, 115, 0], [-35, 121, 1], [-41, 124, 0], [-27, 122, 3], [38, 91, 0], [40, 127, 0], [29, 122, 1], [22, 126, 2], [38, 55, 0], [-38, 55, 1], [28, 54, 5], [-28, 54, 5], [30, 142, 1], [-34, 143.5, 0]]) tree(u, v, k);
  for (const e of [-1, 1]) for (const v of [94, 109]) tree(e * 22, v, 4); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { tree(e * (17 + i * 4.6), 58.6, 5); tree(e * 27, 90.5 + i * 1.2, 5); }
  const far = (x, z) => [CI.west, CI.east].every(o => { const [u, v] = CI.in(o, x, z); return Math.abs(v) > 6 || Math.abs(u) > 14; }); for (const [k, L] of SPOTS) SPOTS.set(k, L.filter(o => { if (!CI.near(o.x, o.z)) return true; const [u, v] = CI.L(o.x, o.z); return far(o.x, o.z) && !(Math.abs(u) < 6 && v > 135 && v < 156) && !(v > -10 && v < 139 && Math.abs(u) < 60); }));
  const a0 = Math.atan2(CI.f[1], CI.f[0]), P = (k, u, v, a) => { const q = CI.P(u, v); RS.park(k, q[0], q[1], a0 + a); }; for (const u of [-66, -62.8, -48, -44.8, 41, 44.2, 47.4]) P(cir() < .5 ? 'car' : 'hatch', u, 144.5, 0); for (let i = 0; i < 9; i++) P('moto', 12 + i * .9, 144.6, .15); for (const [k, u] of [['erick', -9], ['auto', -12.5], ['auto', -16], ['cart', 24], ['cart', -23], ['cart', 60]]) P(k, u, 146, 1.57);
  const walk = (p, n, w = 1.6, y = .12) => { p = p.map(q => CI.P(...q)); const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); for (let i = 0; i < n; i++) PATHS.push({ p, cum, L: cum[cum.length - 1], w, id: -9, baz: 1, y }); };
  CI.walks = [[[[10.3, 34], [10.3, 128]], 7, 2], [[[-10.3, 34], [-10.3, 128]], 7, 2], [[[0, 129], [0, 147]], 4, 2.4], [[[10, 129], [0, 129.5], [-10, 129]], 3, 1], [[[12, 75], [21, 75]], 2, 1.2], [[[-12, 75], [-21, 75]], 2, 1.2], [[[-60, 141.2], [-12, 141.2], [-8, 143.4], [8, 143.4], [11, 141.2], [58, 141.2]], 9, .6], [[[13, 65], [40, 65]], 2, 1], [[[-40, 65], [-13, 65]], 2, 1], [[[12, 86.3], [40, 86.3]], 2, 1.2], [[[13, 100.2], [30, 100.2]], 2, 1.2], [[[-13, 32.5], [13, 32.5]], 3, 1], [[[13, 27], [36, 44], [13, 44.8]], 2, 1.4]]; for (const [p, n, w] of CI.walks) walk(p, n, w); walk([[-15, 16], [15, 16], [15, 21], [-15, 21]], 5, 1.4, 1.1);
}

/* ---------- plug-in ---------- */
ROADSIDE.push({
  name: 'Chhota Imambara', hide: CI.hide, hit: CI.hit, y: CI.y,
  lamps() { for (const s of [-1, 1]) for (const [u, v] of [[14.2, 34], [14.2, 62.9], [14.2, 86.3], [14.2, 118]]) { const [x, z] = CI.P(u * s, v), r = [CI.f[1], -CI.f[0]]; LAMPS.push([x, z, -r[0] * s, -r[1] * s, 3]); } },
  build(put) {
    const keep = seed; seed = 1839; const i0 = D.blds.findIndex(b => { const [u, v] = CI.L(b[0][0], b[0][1]); return Math.abs(u) < 62 && v > 90 && v < 125; }); if (i0 >= 0) { const c = CI.P(56, 108); D.blds[i0] = [[c[0], c[1], c[0] + 1, c[1], c[0], c[1] + 1], 1, D.blds[i0][2]]; }      // its place is taken by the mosque
    const cl = (m, f, u) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = f; c.polygonOffsetUnits = u; return c; }, day = ciAtlas(false), dark = ciAtlas(true); day.anisotropy = 8; const lit = kbMat(day, dark, .55), dim = kbMat(day, dark, .22);
    put('Chhota Imambara', ciHall(), lit); put('Tomb of Princess Zinat Asiya', ciTomb(CI.tomb, CIK.tomb), lit); put('Chhota Imambara treasury', ciTomb(CI.twin, CIK.w), lit); put('Husainabad Mosque', ciMosque(), lit); put('Chhota Imambara gate', ciGate(), lit); put('Husainabad east gate', ciPhatak(CI.east), lit); put('Husainabad west gate', ciPhatak(CI.west), lit); put('Chhota Imambara garden', ciYard(), dim);
    if (UV.dim) { const h = new UBB(CI); uvBlocks(h, ciHouses()); put('Husainabad houses', h, UV.dim); }
    const s = new B(), pv = new B(), tl = new B(), gr = new B(); ciGround(s, pv, tl, gr); ciLife(); for (const b of [pv, tl, gr]) upward(b); add(surface, pv, cl(CM.sett, -3.4, -16), { recv: 1 }); add(surface, tl, cl(CM.sett, -3.8, -18), { recv: 1 }); add(surface, gr, cl(CM.grass, -4, -19), { recv: 1 }); add(surface, CI.water, CM.water, { recv: 1 }); add(surface, s, MAT.solid, { cast: 1, recv: 1, far: .6 }); seed = keep;
  },
  plant(kinds, leafM, frondM) { const h = hbS; hbS = 1839; hbPlant(kinds, leafM, frondM, CI.trees, CI.P(0, 70), 190); hbPlant(kinds, leafM, frondM, CI.palms, CI.P(0, 100), 150); hbS = h; },
});
