/* Real landmarks beside the Red Line, modelled from their mapped footprints: Charbagh station, Vidhan Sabha, GPO,
   KD Singh Babu Stadium, Lucknow University, Isabella Thoburn College, Terminal 3, Phoenix United and Lok Bhawan.
   Load after city.js and before game.js; call buildLandmarks() after buildCity().  All of it is one texture atlas and
   two materials, one mesh per landmark. */
'use strict';
/* mapped buildings that city.js must leave to this file, and extra ground its generated houses must keep off: [x, z, r] */
const LM_NAMES = new Set(['Lucknow Charbagh Station', 'Vidhan Sabha', 'GPO Lucknow', 'Canning College', 'Isabella Thoubern Building', 'IT Chapel', 'Terminal 3', 'Phoenix United Mall', 'Lok Bhawan']);
const LM_KEEP = [];
/* the stadium pitch as mapped in OpenStreetMap (way 121392248): centre and half axes, then the depth of the terraces */
const KDS = { x: 763, z: -2812.8, a: 99, b: 88, d: 17 };

/* made-up houses and trees that stand on the real grounds of a landmark go, before the city is built */
{
  const box = (a, b, c, d) => (x, z) => x > a && x < b && z > c && z < d, ell = (x, z) => ((x - KDS.x) / (KDS.a + 27)) ** 2 + ((z - KDS.z) / (KDS.b + 27)) ** 2 < 1;
  const houses = [box(-705, -440, -245, -130), ell, box(596, 700, -2935, -2690), box(655, 868, -3800, -3600), box(1135, 1312, -4624, -4570), box(-5250, -4880, 7030, 7310), box(1229, 1262, -1606, -1562), box(1368, 1398, -1566, -1536)];
  const trees = [box(-690, -607, -245, -130), box(-607, -505, -188, -130), ell, box(712, 790, -3790, -3700), box(1195, 1250, -4617, -4570), box(-5230, -4900, 7098, 7310)];
  const hit = (L, x, z) => L.some(f => f(x, z)), gone = new Set();
  const g = D.gen; let n = 0; for (let i = 0; i < g.length; i += 7) { if (hit(houses, g[i], g[i + 1])) { gone.add(g[i] + ',' + g[i + 1]); continue; } for (let j = 0; j < 7; j++) g[n++] = g[i + j]; } g.length = n;
  const t = D.trees; n = 0; for (let i = 0; i < t.length; i += 2) if (!hit(trees, t[i], t[i + 1])) { t[n++] = t[i]; t[n++] = t[i + 1]; } t.length = n;
  for (const [k, L] of SOLID) SOLID.set(k, L.filter(q => !gone.has(q[0] + ',' + q[1])));
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, x = KDS.x + Math.cos(a) * (KDS.a + 9), z = KDS.z + Math.sin(a) * (KDS.b + 9), k = Math.floor(x / 60) + ',' + Math.floor(z / 60); LM_KEEP.push([x, z, 14]); if (!SOLID.has(k)) SOLID.set(k, []); SOLID.get(k).push([x, z, 10, 9]); }
}

/* ---------- one atlas, 8 x 8 cells of 256 px; the bottom left cell stays plain white for untextured parts ---------- */
const LMC = {
  cbBig: [0, 0], cbArc: [1, 0], cbLo: [2, 0], cbUp: [3, 0], vsLo: [4, 0], vsUp: [5, 0], gpLo: [6, 0], gpUp: [7, 0],
  luLo: [0, 1], luUp: [1, 1], itLo: [2, 1], itUp: [3, 1], lkWin: [4, 1], lkArch: [5, 1], hall: [6, 1], clock: [7, 1],
  t3: [0, 2], phP: [1, 2], phG: [2, 2], tile: [3, 2], stW: [4, 2], stO: [5, 2], seat: [6, 2], bird: [7, 2],
  sHi: [0, 3, 2], sEn: [2, 3, 2], sUr: [4, 3, 2], sPh: [6, 3, 2], sIt: [0, 4, 4], sKd: [4, 4, 4],
};
const lmAtlas = night => canvas(2048, 2048, g => {
  let q = 77; const r = () => (q = q * 16807 % 2147483647) / 2147483647, S = 256;
  g.fillStyle = night ? '#000' : '#fff'; g.fillRect(0, 0, 2048, 2048);
  const cell = (n, bg, f) => { const [x, y, w = 1] = LMC[n]; g.save(); g.beginPath(); g.rect(x * S, y * S, w * S, S); g.clip(); g.translate(x * S, y * S); if (!night) { g.fillStyle = bg; g.fillRect(0, 0, w * S, S); } f(); if (!night) for (let i = 0; i < 260 * w; i++) { g.fillStyle = `rgba(${r() < .6 ? '70,58,44' : '255,255,255'},${r() * .07})`; g.fillRect(r() * w * S, r() * S, 2 + r() * 12, 1 + r() * 4); } g.restore(); };
  const box = (x, y, w, h, c) => { if (!night) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
  const arch = (x, y, w, h, rise = .5, tip = 0) => { const s = y + w * rise, m = x + w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, s); g.bezierCurveTo(x, s - w * rise * .62, x + w * (.24 - tip * .06), y + w * rise * tip * .22, m, y); g.bezierCurveTo(x + w * (.76 + tip * .06), y + w * rise * tip * .22, x + w, s - w * rise * .62, x + w, s); g.lineTo(x + w, y + h); g.closePath(); };
  const fill = c => { if (!night) { g.fillStyle = c; g.fill(); } }, line = (c, w) => { if (!night) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
  /* glass inside the current path: sky reflections by day, warm rooms by night */
  const pane = (y, h, warm = '#ffd08a', day = ['#4d5f6b', '#1b2329']) => { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, night ? warm : day[0]); l.addColorStop(1, night ? '#7a4d22' : day[1]); g.fillStyle = l; g.fill(); };
  const win = (x, y, w, h, warm) => { g.beginPath(); g.rect(x, y, w, h); pane(y, h, warm); };
  const shade = (x, y, w, h, o = .35) => { if (night) return; const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, `rgba(30,20,12,${o})`); l.addColorStop(1, 'rgba(30,20,12,0)'); g.fillStyle = l; g.fillRect(x, y, w, h); };
  const course = (n, c) => { for (let i = 1; i < n; i++) box(0, i * S / n, S, 1.6, c); }, disc = (x, y, a, c) => { g.beginPath(); g.arc(x, y, a, 0, 7); fill(c); };
  const RED = '#b5463c', RED2 = '#9c382f', WH = '#f3ede1', DK = '#2a2320';
  /* Charbagh's old pictures (the station itself is in charbagh.js): kept because the random touches of the cells after them follow on */
  /* the big screened arches of the main hall, the low arcade in front, the two-storey wings */
  cell('cbBig', RED, () => { box(0, 0, S, 30, WH); for (let i = 0; i < 9; i++) box(8 + i * 28, 9, 15, 13, RED); shade(0, 30, S, 14); box(0, 30, 12, 226, WH); box(244, 30, 12, 226, WH); arch(22, 50, 212, 206, .42, .5); fill(WH); arch(36, 64, 184, 192, .42, .5); fill('#e9dfd0'); for (let i = 0; i < 5; i++) { const h = [70, 104, 122, 104, 70][i]; arch(46 + i * 34, 200 - h, 27, h, .6, .6); pane(200 - h, h); line(WH, 3); box(46 + i * 34, 200 - h * .45, 27, 4, WH); } box(30, 206, 196, 10, WH); for (let i = 0; i < 15; i++) box(36 + i * 12.6, 218, 6, 38, '#d8ccba'); disc(34, 58, 9, WH); disc(222, 58, 9, WH); });
  cell('cbArc', WH, () => { box(0, 14, S, 26, RED); box(0, 44, S, 5, '#cfc4b2'); shade(0, 49, S, 16); disc(24, 80, 14, RED); disc(232, 80, 14, RED); arch(42, 76, 172, 180, .52, .3); fill('#fffaf0'); line(RED, 5); arch(60, 98, 136, 158, .55, .3); pane(98, 158, '#ffb765', ['#1a1412', '#3b2c24']); box(0, 178, 34, 78, RED); box(222, 178, 34, 78, RED); });
  cell('cbLo', RED, () => { box(0, 0, S, 22, WH); shade(0, 22, S, 18); box(0, 22, 26, 234, WH); box(230, 22, 26, 234, WH); arch(50, 58, 156, 198, .5, .4); fill(WH); arch(68, 78, 120, 178, .5, .4); pane(78, 178, '#ffc67c', ['#33291f', '#1c1613']); box(68, 142, 120, 6, WH); box(125, 142, 6, 114, WH); });
  cell('cbUp', WH, () => { box(0, 26, S, 34, RED); box(0, 60, S, 8, '#d8ccba'); shade(0, 68, S, 26, .5); for (let i = 0; i < 3; i++) { win(18 + i * 80, 76, 58, 112); box(18 + i * 80, 116, 58, 5, WH); box(44 + i * 80, 76, 5, 112, WH); } box(0, 188, S, 10, WH); box(0, 198, S, 58, RED2); for (let i = 0; i < 14; i++) box(4 + i * 18.4, 202, 9, 44, WH); });
  /* Vidhan Sabha: Mirzapur sandstone, rusticated arches below, framed windows above */
  const ST1 = '#e2d1a5', ST2 = '#cdb987', ST3 = '#f0e3c0';
  cell('vsLo', ST1, () => { course(9, 'rgba(110,88,50,.4)'); box(0, 0, S, 16, ST3); shade(0, 16, S, 12); arch(58, 46, 140, 210, .5); fill(ST3); line('rgba(110,88,50,.5)', 4); arch(76, 66, 104, 190, .5); pane(66, 190); box(76, 150, 104, 6, ST3); box(125, 66, 6, 190, ST3); box(116, 38, 24, 34, ST3); });
  cell('vsUp', ST1, () => { box(0, 0, S, 30, ST3); for (let i = 0; i < 12; i++) box(5 + i * 21.4, 16, 12, 14, ST2); shade(0, 30, S, 20); box(0, 30, 22, 210, ST3); box(234, 30, 22, 210, ST3); box(74, 74, 108, 142, ST3); box(64, 64, 128, 14, ST3); shade(74, 78, 108, 12); win(88, 92, 80, 116); box(125, 92, 6, 116, ST3); box(88, 134, 80, 5, ST3); box(0, 240, S, 16, ST2); });
  /* General Post Office: cream arcades, deep round arches upstairs */
  const GP = '#efe9da', GP2 = '#fbf8ef', GP3 = '#cfc6b2';
  cell('gpLo', GP, () => { course(8, 'rgba(120,108,84,.3)'); box(0, 0, S, 14, GP2); shade(0, 14, S, 12); box(70, 66, 116, 190, GP2); win(84, 82, 88, 160); box(125, 82, 6, 160, GP2); for (const y of [122, 172]) box(84, y, 88, 5, GP2); });
  cell('gpUp', GP, () => { box(0, 0, S, 22, GP2); shade(0, 22, S, 16); arch(26, 44, 204, 200, .5); fill(GP2); line(GP3, 5); arch(46, 64, 164, 180, .5); pane(64, 180); for (const x of [84, 168]) box(x, 64, 8, 180, GP2); box(46, 146, 164, 8, GP2); arch(46, 64, 164, 180, .5); line(GP3, 4); disc(14, 84, 8, GP3); disc(242, 84, 8, GP3); box(0, 236, S, 20, GP2); });
  /* Lucknow University: cream yellow, cusped arches */
  const LU = '#efe2a6', LU2 = '#fbf6dc', LU3 = '#d9c67f';
  cell('luLo', LU, () => { box(0, 0, S, 18, LU2); shade(0, 18, S, 16); arch(56, 54, 144, 202, .52, .7); fill(LU2); line(LU3, 5); arch(76, 80, 104, 176, .52, .7); pane(80, 176, '#ffc67c', ['#3a352b', '#1d1a16']); box(76, 152, 104, 6, LU2); box(0, 18, 20, 238, LU2); box(236, 18, 20, 238, LU2); });
  cell('luUp', LU, () => { box(0, 0, S, 28, LU2); for (let i = 0; i < 16; i++) box(3 + i * 16, 14, 9, 14, LU3); shade(0, 28, S, 18, .5); for (let i = 0; i < 3; i++) { arch(18 + i * 77, 62, 66, 146, .6, .7); fill(LU2); arch(25 + i * 77, 74, 52, 134, .6, .7); pane(74, 134, '#ffc67c', ['#2c2820', '#4a4334']); } box(10, 206, 236, 12, LU2); for (let i = 0; i < 18; i++) box(14 + i * 13, 220, 6, 26, LU2); shade(0, 246, S, 10); });
  /* Isabella Thoburn College */
  const IT = '#eadfae', IT2 = '#f8f1d2', IT3 = '#c9bb84';
  cell('itLo', IT, () => { course(10, 'rgba(130,112,60,.45)'); box(0, 0, S, 12, IT2); shade(0, 12, S, 10); arch(72, 56, 112, 200, .5); fill(IT2); arch(86, 72, 84, 184, .5); pane(72, 184); box(86, 150, 84, 5, IT2); box(125, 72, 5, 184, IT2); });
  cell('itUp', IT, () => { box(0, 0, S, 24, IT2); shade(0, 24, S, 16); course(10, 'rgba(130,112,60,.28)'); box(78, 78, 100, 116, IT2); win(90, 90, 76, 96); box(125, 90, 6, 96, IT2); box(90, 134, 76, 5, IT2); box(70, 194, 116, 10, IT3); });
  /* Lok Bhawan */
  const LK = '#d9cba8', LK2 = '#ece1c4', LK3 = '#b7a781';
  cell('lkWin', LK, () => { course(8, 'rgba(110,92,56,.3)'); box(0, 0, S, 18, LK2); shade(0, 18, S, 12); box(0, 18, 18, 238, LK2); box(238, 18, 18, 238, LK2); for (const x of [46, 142]) { box(x - 8, 56, 84, 156, LK2); win(x, 66, 68, 136); box(x + 31, 66, 5, 136, LK3); box(x - 12, 212, 92, 10, LK3); } });
  cell('lkArch', LK, () => { course(8, 'rgba(110,92,56,.35)'); box(0, 0, S, 16, LK2); shade(0, 16, S, 12); arch(62, 44, 132, 212, .5); fill(LK2); arch(78, 62, 100, 194, .5); pane(62, 194); box(78, 146, 100, 6, LK3); box(125, 62, 6, 194, LK3); });
  /* inside of a great doorway: shadow by day, lamps by night */
  cell('hall', '#4a3d30', () => { g.beginPath(); g.rect(0, 0, S, S); pane(0, S, '#ffcf8c', ['#2a221b', '#54463a']); if (!night) { box(84, 96, 88, 160, '#241a14'); box(88, 100, 38, 156, '#5b3a22'); box(130, 100, 38, 156, '#5b3a22'); } else { g.fillStyle = 'rgba(40,20,8,.7)'; g.fillRect(84, 96, 88, 160); } });
  cell('clock', '#f2efe6', () => { g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fillStyle = night ? '#fff3cf' : '#fffdf5'; g.fill(); g.strokeStyle = '#23201c'; g.lineWidth = 12; g.stroke(); g.save(); g.translate(128, 128); g.fillStyle = '#23201c'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillRect(-5, -104, 10, 24); } g.fillRect(-6, -84, 12, 92); g.rotate(1.05); g.fillRect(-7, -58, 14, 66); g.restore(); });
  /* airport glass, mall cladding */
  cell('t3', '#9fb4bd', () => { win(0, 0, S, S, '#ffe2ae'); if (!night) { const l = g.createLinearGradient(0, 0, S, S); l.addColorStop(0, 'rgba(190,215,225,.75)'); l.addColorStop(1, 'rgba(70,95,108,.6)'); g.fillStyle = l; g.fillRect(0, 0, S, S); } g.fillStyle = night ? '#1a1206' : '#e4e8e8'; for (let i = 0; i <= 4; i++) g.fillRect(i * 63, 0, 5, S); for (const y of [0, 84, 168]) g.fillRect(0, y, S, 5); });
  cell('phP', '#77736a', () => { for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) box(i * 16, j * 32, 15, 31, ['#7d796f', '#8a867c', '#6d695f', '#94907f'][(r() * 4) | 0]); });
  cell('phG', '#3e5f78', () => { win(0, 0, S, S, '#ffdfae'); if (!night) { const l = g.createLinearGradient(0, 0, S, S); l.addColorStop(0, 'rgba(120,175,215,.8)'); l.addColorStop(1, 'rgba(40,75,105,.7)'); g.fillStyle = l; g.fillRect(0, 0, S, S); } g.fillStyle = night ? '#150f08' : '#b7c3ca'; for (let i = 0; i < 5; i++) { g.fillRect(i * 51, 0, 3, S); g.fillRect(0, i * 51, S, 3); } });
  cell('tile', '#a63b2c', () => { for (let j = 0; j < 16; j++) { box(0, j * 16, S, 3, 'rgba(50,14,8,.45)'); for (let i = 0; i < 16; i++) box(i * 16 + (j % 2) * 8, j * 16, 2, 16, 'rgba(50,14,8,.25)'); } });
  /* stadium: white hostel blocks, outer wall of the terraces, seats */
  cell('stW', '#eeeeea', () => { box(0, 0, S, 16, '#fff'); shade(0, 16, S, 12); box(24, 50, 208, 12, '#fff'); shade(30, 62, 196, 16); win(40, 66, 78, 104); win(138, 66, 78, 104); for (const x of [76, 174]) box(x, 66, 5, 104, '#f4f4f0'); box(0, 206, S, 50, '#d9dbd8'); });
  cell('stO', '#d8d3c6', () => { box(0, 0, S, 26, '#b5483a'); box(0, 26, S, 10, '#f2eee4'); box(0, 36, 22, 220, '#c2bcae'); arch(74, 96, 108, 160, .3); pane(96, 160, '#6b4a22', ['#39332b', '#26211c']); shade(0, 36, S, 26); });
  cell('seat', '#2f5f9c', () => { for (let j = 0; j < 4; j++) { box(0, j * 64 + 40, S, 24, '#9b9a94'); for (let i = 0; i < 16; i++) box(i * 16 + 2, j * 64 + 6, 12, 32, ['#2f63a8', '#2a5791', '#3a70b5'][(r() * 3) | 0]); } });
  cell('bird', '#c7ccce', () => { g.fillStyle = night ? '#ff4a38' : '#d3231f'; for (const t of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 128 + t * (112 - i * 17), y = 34 + i * 25; g.beginPath(); g.moveTo(128 + t * 8, 176); g.quadraticCurveTo(128 + t * (92 - i * 14), 168 - i * 4, x, y); g.quadraticCurveTo(128 + t * (62 - i * 9), 132 - i * 2, 128 + t * 8, 146); g.fill(); } g.beginPath(); g.moveTo(128, 236); g.quadraticCurveTo(98, 190, 116, 128); g.quadraticCurveTo(110, 92, 134, 84); g.lineTo(154, 98); g.lineTo(140, 106); g.quadraticCurveTo(156, 180, 128, 236); g.fill(); });
  const sign = (n, bg, ink, t, px, w) => cell(n, bg, () => { if (night) { g.fillStyle = bg; g.fillRect(0, 0, w, S); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${px}px ${HF}`; g.fillText(t, w / 2, 136, w - 40); });
  if (typeof ocCells === 'function') ocCells({ S, g, r, night, cell, box, arch, fill, line, pane, win, shade, course, disc, sign });      // oldcity.js
  sign('sHi', '#1f5f9f', '#fff', 'लखनऊ', 190, 512); sign('sEn', '#1f5f9f', '#fff', 'LUCKNOW', 130, 512); sign('sUr', '#1f5f9f', '#fff', 'لکھنؤ', 170, 512); sign('sPh', '#26282b', '#fff', 'Phoenix United', 82, 512);
  cell('sIt', IT2, () => { if (!night) { g.fillStyle = '#7d6f45'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 82px Georgia, serif'; g.fillText('ISABELLA THOBURN COLLEGE 1922', 512, 134, 960); } });
  sign('sKd', '#b5362b', '#fff', 'के. डी. सिंह बाबू स्टेडियम', 112, 1024);
});

/* ---------- builder in a landmark's own frame: u to the right as you face the front, v out of the front ---------- */
class LMB extends B {
  constructor(x, z, fx, fz) { super(); const l = Math.hypot(fx, fz); this.o = [x, z]; this.f = [fx / l, fz / l]; this.r = [fz / l, -fx / l]; }
  P(u, y, v) { return [this.o[0] + this.r[0] * u + this.f[0] * v, y, this.o[1] + this.r[1] * u + this.f[1] * v]; }
  loc(x, z) { const a = x - this.o[0], b = z - this.o[1]; return [a * this.r[0] + b * this.r[1], a * this.f[0] + b * this.f[1]]; }
  N(u, y, v) { return [this.r[0] * u + this.f[0] * v, y, this.r[1] * u + this.f[1] * v]; }
  q(a, b, c, d, k, uv, nm) { this.quad(this.P(...a), this.P(...b), this.P(...c), this.P(...d), k, uv, nm); }
  uv(c, x0 = 0, x1 = 1, y0 = 0, y1 = 1) { const [x, y, w = 1] = LMC[c], e = .006, X = t => (x + e + t * (w - 2 * e)) / 8, Y = t => 1 - (y + 1 - e - t * (1 - 2 * e)) / 8; return [X(x0), Y(y0), X(x1), Y(y0), X(x1), Y(y1), X(x0), Y(y1)]; }
  /* wall seen from outside with a on the left and b on the right, cut into n painted bays; about half the bays are lit at night */
  face(a, b, y0, y1, c, n = 1, k, lit = .55) { for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], e = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], w = rnd() < lit ? 1 : .96; this.q([p[0], y0, p[1]], [e[0], y0, e[1]], [e[0], y1, e[1]], [p[0], y1, p[1]], k || [w, w, w], c ? this.uv(c) : null); } }
  /* block without a floor; c paints the four sides in bays of about w metres */
  blk(u0, u1, y0, y1, v0, v1, k, c, w = 4, top) { const n = l => Math.max(1, Math.round(l / w)), K2 = c ? null : k; this.face([u0, v1], [u1, v1], y0, y1, c, c ? n(u1 - u0) : 1, K2); this.face([u1, v1], [u1, v0], y0, y1, c, c ? n(v1 - v0) : 1, K2); this.face([u1, v0], [u0, v0], y0, y1, c, c ? n(u1 - u0) : 1, K2); this.face([u0, v0], [u0, v1], y0, y1, c, c ? n(v1 - v0) : 1, K2); this.q([u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [u0, y1, v0], top || k); }
  /* ledge standing out from a wall */
  ledge(a, b, y0, y1, o, k) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1] * o, d[0] * o], A = [a[0] + n[0] - d[0] * o, a[1] + n[1] - d[1] * o], C = [b[0] + n[0] + d[0] * o, b[1] + n[1] + d[1] * o]; this.face(A, C, y0, y1, null, 1, k); this.q([A[0], y1, A[1]], [C[0], y1, C[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], k); this.q([a[0], y0, a[1]], [b[0], y0, b[1]], [C[0], y0, C[1]], [A[0], y0, A[1]], k); }
  band(u0, u1, v0, v1, y0, y1, o, k) { this.ledge([u0, v1], [u1, v1], y0, y1, o, k); this.ledge([u1, v1], [u1, v0], y0, y1, o, k); this.ledge([u1, v0], [u0, v0], y0, y1, o, k); this.ledge([u0, v0], [u0, v1], y0, y1, o, k); }
  /* turned shape: prof = [[radius, y], ...] from the bottom up; k may be a list, one colour per step */
  turn(u, v, prof, n, k, flat, rot = 0) {
    const nr = []; for (let j = 0; j < prof.length - 1; j++) { const a = prof[j + 1][1] - prof[j][1], b = prof[j][0] - prof[j + 1][0], l = Math.hypot(a, b) || 1; nr.push([a / l, b / l]); }
    const mix = (i, j) => { const a = nr[j], b = nr[i]; if (!b || a[0] * b[0] + a[1] * b[1] < .6) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1]; if (r0 === r1 && y0 === y1) continue; const n0 = mix(j - 1, j), n1 = mix(j + 1, j), kk = Array.isArray(k[0]) ? k[j % k.length] : k; for (let i = 0; i < n; i++) { const a = rot + i / n * 6.28319, b = rot + (i + 1) / n * 6.28319, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); this.q([u + cb * r0, y0, v + sb * r0], [u + ca * r0, y0, v + sa * r0], [u + ca * r1, y1, v + sa * r1], [u + cb * r1, y1, v + sb * r1], kk, null, flat ? null : [this.N(cb * n0[0], n0[1], sb * n0[0]), this.N(ca * n0[0], n0[1], sa * n0[0]), this.N(ca * n1[0], n1[1], sa * n1[0]), this.N(cb * n1[0], n1[1], sb * n1[0])]); } }
  }
  /* wall a-b with a real arched opening, jambs going in by d; back = painted cell closing it, or nothing */
  arch(a, b, y0, y1, w, hs, rise, d, k, kr, back, tip = 0, lit = 1) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], Q = (s, y, o = 0) => [a[0] + t[0] * s + n[0] * o, y, a[1] + t[1] * s + n[1] * o], m = L / 2, N = 10, C = i => { const x = -1 + 2 * i / N; return [m + x * w / 2, y0 + hs + rise * ((1 - tip) * Math.sqrt(Math.max(0, 1 - x * x)) + tip * (1 - Math.abs(x)))]; };
    this.q(Q(0, y0), Q(m - w / 2, y0), Q(m - w / 2, y1), Q(0, y1), k); this.q(Q(m + w / 2, y0), Q(L, y0), Q(L, y1), Q(m + w / 2, y1), k);
    for (const e of [-1, 1]) this.q(Q(m + e * w / 2, y0), Q(m + e * w / 2, y0, -d), Q(m + e * w / 2, y0 + hs, -d), Q(m + e * w / 2, y0 + hs), kr);
    for (let i = 0; i < N; i++) { const p = C(i), q = C(i + 1); this.q(Q(...p), Q(...q), Q(q[0], y1), Q(p[0], y1), k); this.q(Q(...p), Q(...q), Q(q[0], q[1], -d), Q(p[0], p[1], -d), kr); }
    if (back) this.q(Q(m - w / 2, y0, -d), Q(m + w / 2, y0, -d), Q(m + w / 2, y0 + hs + rise, -d), Q(m - w / 2, y0 + hs + rise, -d), lit ? [1, 1, 1] : [.96, .96, .96], this.uv(back));
  }
  /* whole footprint: floors = [[height, cell, bay width], ...], ledges between them, parapet, flat roof */
  foot(p, floors, o) {
    let v = p.map(q => this.loc(...q)); const A = v.reduce((s, q, i) => { const w = v[(i + 1) % v.length]; return s + q[0] * w[1] - w[0] * q[1]; }, 0); if (A > 0) v.reverse(); let top = 0;
    v.forEach((a, i) => { const b = v[(i + 1) % v.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .4) return; let y = 0; for (const [h, c, w] of floors) { this.face(a, b, y, y + h, c, Math.max(1, Math.round(L / w)), null, o.lit); y += h; this.ledge(a, b, y - .22, y + .1, y > 0 && h === floors[floors.length - 1][0] ? .3 : .22, o.k); } top = y; const ph = o.par === undefined ? 1 : o.par; if (ph) { this.face(a, b, y, y + ph, null, 1, o.k); this.ledge(a, b, y + ph, y + ph + .16, .12, o.k); } });
    for (const [i, j, l] of T3.ShapeUtils.triangulateShape(v.map(q => new T3.Vector2(q[0], q[1])), [])) { const a = v[i], b = v[j], c = v[l], s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0; this.tri(this.P(a[0], top, a[1]), this.P(...(s ? [b[0], top, b[1]] : [c[0], top, c[1]])), this.P(...(s ? [c[0], top, c[1]] : [b[0], top, b[1]])), o.roof || o.k); }
    return v;
  }
  dome(u, v, y, r, k, n = 12, h = 1, kf = LMK.gold) { this.turn(u, v, [[1, 0], [1.05, .2], [1.02, .45], [.88, .76], [.62, 1.02], [.32, 1.18], [.1, 1.26]].map(q => [q[0] * r, y + q[1] * r * h]), n, k); const t = y + 1.26 * r * h; this.turn(u, v, [[r * .1, t], [r * .15, t + r * .08], [r * .04, t + r * .18], [r * .07, t + r * .28], [0, t + r * .62]], 5, kf); }
  /* open pavilion: posts, wide eave, dome */
  chh(u, v, y, r, h, k, kd, n = 6, seg = 10) { this.turn(u, v, [[r * 1.12, y], [r * 1.12, y + h * .07], [0, y + h * .07]], n, k, 1, .39); for (let i = 0; i < n; i++) { const a = .39 + i / n * 6.28319; this.turn(u + Math.cos(a) * r * .94, v + Math.sin(a) * r * .94, [[r * .13, y], [r * .13, y + h]], 4, k, 1, a); } this.turn(u, v, [[r * 1.02, y + h * .84], [r * 1.02, y + h], [r * 1.5, y + h * .97], [r * 1.5, y + h * 1.01], [r * 1.0, y + h * 1.12]], n, k, 1, .39); this.dome(u, v, y + h * 1.12, r * .96, kd, seg); }
  col(u, v, y0, y1, r, k, n = 10) { const h = y1 - y0; this.blk(u - r * 1.4, u + r * 1.4, y0, y0 + h * .05, v - r * 1.4, v + r * 1.4, k); this.turn(u, v, [[r, y0 + h * .05], [r * .84, y1 - h * .05]], n, k); this.blk(u - r * 1.3, u + r * 1.3, y1 - h * .05, y1, v - r * 1.3, v + r * 1.3, k); }
}
const LMK = Object.fromEntries(Object.entries({ red: '#b84a40', red2: '#9c382f', white: '#f3ede1', dome: '#f1ebdd', st: '#e2d1a5', st2: '#cdb987', st3: '#f0e3c0', gp: '#efe9da', gp2: '#fbf8ef', lu: '#efe2a6', lu2: '#fbf6dc', it: '#eadfae', it2: '#f8f1d2', lk: '#d9cba8', lk2: '#ece1c4', gold: '#b8963e', roof: '#aaa498', dark: '#2b2622', tile: '#a63b2c', metal: '#c3c5c2', soffit: '#a98d63', grey: '#8b8a85', char: '#3b3d40', turf: '#6f8a3a', turf2: '#7d9645', pitch: '#b59e6d', conc: '#c9c5ba', pave: '#8f8c85', maroon: '#8a2f34', blue: '#2f5f9c', saf: '#f28c28', grn: '#1c7a3a' }).map(([k, v]) => [k, col(v)]));

/* ---------- the landmarks ---------- */
function lmIT(p, ch) {
  const b = new LMB(1222.4, -4616.7, -.045, .999), { it: C, it2: C2, roof } = LMK; b.foot(p.filter((_, i) => i < 26 || i > 28), [[5.2, 'itLo', 4.6], [4.8, 'itUp', 4.6]], { k: C2, roof, par: .9 });
  /* the pillared front everybody photographs */
  const W = 10.4, B0 = -7.2, y = 10.6; b.blk(-W, W, 0, 11, B0 - 6, B0, C, null, 4, roof); b.face([-W + 1, B0 + .06], [W - 1, B0 + .06], 1, 5.6, 'itLo', 5); b.face([-W + 1, B0 + .06], [W - 1, B0 + .06], 5.6, 10.4, 'itUp', 5); for (let i = 0; i < 6; i++) b.blk(-W - .4 - i * .12, W + .4 + i * .12, 0, .96 - i * .16, B0, .2 + i * .38, i % 2 ? LMK.maroon : LMK.conc);
  for (const u of [-9.3, -7.7, -3, 3, 7.7, 9.3]) b.col(u, -1, .96, y, .62, C2, 12); for (const s of [-9.3, 9.3]) b.col(s, -4.4, .96, y, .6, C2, 10);
  b.blk(-W, W, y, y + 1.9, B0 - 6, -.2, C2); b.face([-W + .4, -.14], [W - .4, -.14], y + .15, y + 1.55, 'sIt', 1, null, 0); b.band(-W, W, B0 - 6, -.2, y + 1.7, y + 2.1, .6, C2);
  const g = y + 2.1, h = 4.4, F = .3, R = B0 - 6; b.tri(b.P(-W - .5, g, F - .7), b.P(W + .5, g, F - .7), b.P(0, g + h - .4, F - .7), C); for (const s of [-1, 1]) { b.q([s * (W + .8), g - .1, F], [0, g + h, F], [0, g + h + .45, F], [s * (W + .8), g + .35, F], C2); b.q([s * (W + .8), g - .1, F], [0, g + h, F], [0, g + h, F - .9], [s * (W + .8), g - .1, F - .9], C2); b.q([s * (W + .8), g + .35, F], [0, g + h + .45, F], [0, g + h + .45, R], [s * (W + .8), g + .35, R], LMK.grey); } b.tri(b.P(W + .5, g, R), b.P(-W - .5, g, R), b.P(0, g + h, R), C); b.turn(0, 0, [[.09, g + h], [.05, g + h + 2.6]], 5, LMK.grey);
  /* chapel: plain cream blocks, dark red door surround and bands */
  const c = ch.map(q => b.loc(...q)), us = c.map(q => q[0]), vs = c.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), m = (v0 + v1) / 2; b.foot(ch, [[7.4, null, 40]], { k: C, roof, par: .6 }); const x0 = b.loc(...ch[2])[0], x1 = b.loc(...ch[3])[0]; b.blk(x0 + .5, x1 - .5, 7.4, 10.4, v0 + 1, v1 - 1, C, null, 4, roof); b.band(x0 + .5, x1 - .5, v0 + 1, v1 - 1, 10.1, 10.5, .2, LMK.maroon);
  b.blk(u0 - .4, u0 + 2.4, 0, 9.4, m - 3.9, m + 3.9, C); for (const y of [2.2, 8.6]) b.band(u0 - .4, u0 + 2.4, m - 3.9, m + 3.9, y, y + .3, .06, LMK.maroon); b.blk(u0 - .75, u0 - .4, 0, 4.6, m - 2, m + 2, LMK.maroon); b.face([u0 - .8, m - 1.2], [u0 - .8, m + 1.2], 0, 3.6, 'hall', 1); for (const s of [v0, v1]) for (let i = 0; i < 4; i++) { const u = lerp(x0 + 1.6, x1 - 1.6, i / 3), o = s === v1 ? .05 : -.05; b.face(s === v1 ? [u - .5, s + o] : [u + .5, s + o], s === v1 ? [u + .5, s + o] : [u - .5, s + o], 2, 6.4, 'hall', 1); }
  return b;
}
function lmLok(p) {
  const b = new LMB(1226.7, -1585.3, 1, .014), { lk: C, lk2: C2, roof } = LMK; b.foot(p, [[5, 'lkArch', 5], [4.3, 'lkWin', 6], [4.3, 'lkWin', 6], [4.3, 'lkWin', 6], [4.3, 'lkWin', 6]], { k: C2, roof, par: 1.2 });
  const F = .5, W = 14.3; for (let i = -1; i <= 1; i++) b.arch([i * 7.4 - 3.7, F + 3], [i * 7.4 + 3.7, F + 3], 0, 15.4, 5.4, 9, 2.8, 3, C2, C, 'hall'); for (const s of [-1, 1]) { b.blk(s < 0 ? -12.6 : 11.1, s < 0 ? -11.1 : 12.6, 0, 15.4, F, F + 3, C2); } b.q([-12.6, 15.4, F + 3], [12.6, 15.4, F + 3], [12.6, 15.4, F], [-12.6, 15.4, F], C2); b.band(-12.6, 12.6, F, F + 3, 14.8, 15.5, .6, C2);
  for (const u of [-11.8, -3.7, 3.7, 11.8]) b.turn(u, F + 3.3, [[.6, 0], [.52, 13.8]], 10, C2);
  b.blk(-W, W, 22.2, 26, -16, F, roof, 'lkWin', 6); b.band(-W, W, -16, F, 25.7, 26.3, .6, C2); b.blk(-7.6, 7.6, 26, 28, -15, -1, C2); for (const s of [-1, 1]) for (const g of [-14, -2]) b.chh(s * 11, g, 26.3, 1.4, 2.2, C2, C2);
  b.turn(0, -8, [[7, 28], [7, 28.8], [6.5, 28.8], [6.5, 31.2], [7, 31.4], [7, 31.8]], 16, [C2, C2, C, C2, C2], 1); b.dome(0, -8, 31.8, 6.4, C2, 24, .95);
  return b;
}
function lmT3(p) {
  const b = new LMB(-5066, 7156.5, 0, -1), { metal: M, soffit: SF, roof } = LMK, R = p.filter(q => q[1] > 7200).map(q => q), box = [[-5219, 7158], [-5196.1, 7300.2], [-4912.3, 7300.2], [-4911.2, 7156]];
  b.foot(box, [[6.4, 't3', 7], [6.4, 't3', 7]], { k: M, roof: LMK.conc, par: 0, lit: .85 });
  /* roof: one folded sheet, low at the east end, rising to a sharp prow in the west */
  const back = [[-160, 14, -150], [138, 14, -150]], fr = [[-162, 14.6, 10], [-60, 15.6, 13], [40, 17.4, 17], [112, 20.5, 22], [166, 27.5, 31]], bk = u => [clamp(u, -160, 138), 14, -146], T = 1.5; const mids = fr.map(q => [q[0] * .97, 13 + (q[1] - 13) * .55 + 1.6, -26]);
  for (let i = 0; i < fr.length - 1; i++) { const a = fr[i], c = fr[i + 1], d = mids[i], e = mids[i + 1], up = q => [q[0], q[1] + T, q[2]]; b.q(up(a), up(c), up(e), up(d), M); b.q(up(d), up(e), up(bk(c[0])), up(bk(a[0])), M); b.q(a, c, e, d, SF); b.q(a, c, up(c), up(a), M); }
  for (const i of [0, fr.length - 1]) { const a = fr[i], d = mids[i], k = bk(a[0]), u = q => [q[0], q[1] + T, q[2]]; b.q(a, d, u(d), u(a), M); b.q(d, k, u(k), u(d), M); } { const e = fr[4], d = mids[4]; b.tri(b.P(...e), b.P(...d), b.P(146, 12.8, -20), SF); }
  for (let i = 0; i < 13; i++) { const u = -138 + i * 22, y = fr.reduce((s, q, j) => fr[j + 1] && u >= q[0] && u <= fr[j + 1][0] ? lerp(q[1], fr[j + 1][1], (u - q[0]) / (fr[j + 1][0] - q[0])) : s, 14.6); b.turn(u, 6.5, [[.8, 0], [.62, y - .3]], 10, LMK.conc); }
  for (let i = 0; i < 7; i++) { const u = -126 + i * 40; b.q([u - 8, 16.4, -40], [u + 8, 16.4, -40], [u + 8, 16.4, -136], [u - 8, 16.4, -136], LMK.white); b.blk(u - 7, u + 7, 14, 17.6, -134, -42, M, null, 4, LMK.white); }
  return b;
}
function lmPhoenix(p) {
  const b = new LMB(-3321.5, 3464, -.914, -.405), H = 19, { char: CH, metal: M, grey: G } = LMK, v = b.foot(p, [[5, 'phG', 6], [H - 5, 'phP', 14]], { k: M, roof: LMK.roof, par: 1 });
  const us = v.map(q => q[0]), F = Math.max(...v.map(q => q[1])) + .8, a = Math.min(...us), e = Math.max(...us), w = e - a;
  const S = a + w * .26; b.blk(a, S, 0, H + 4, F - 26, F + 1.5, M, null, 4); b.face([(a + S) / 2 - 4, F + 1.56], [(a + S) / 2 + 4, F + 1.56], H - 4.2, H + 3.4, 'bird', 1, null, 1); for (let i = 0; i < 3; i++) b.face([a + 2, F + 1.56], [S - 2, F + 1.56], 6 + i * 3, 8.4 + i * 3, null, 1, [LMK.red, LMK.blue, LMK.maroon][i]);
  b.blk(S, a + w * .5, 0, H - 1, F - 26, F, LMK.roof, 'phG', 7); b.blk(a + w * .5, e, 4.6, H + .6, F - 26, F + 1, CH, 'phP', 12); b.blk(a + w * .52, e - 2, .2, 4.4, F - 26, F, CH, 'phG', 6); b.blk(S - 1, a + w * .56, 4.8, 6.4, F, F + 4.5, CH); b.face([S, F + 4.56], [S + w * .27, F + 4.56], 4.9, 6.3, 'sPh', 1, null, 1); b.face([a + w * .58, F + 1.06], [a + w * .9, F + 1.06], 13, 17.6, 'sPh', 1, null, 1);
  return b;
}
function lmStadium() {
  const b = new LMB(KDS.x, KDS.z, -1, 0), { conc: C, turf: G, turf2: G2 } = LMK, N = 72;                          // front looks west, to the line
  const E = (i, o, y) => { const a = i / N * 6.28319, c = Math.cos(a), s = Math.sin(a); return [c * (KDS.b + o), y, s * (KDS.a + o)]; }, ring = (i, o0, y0, o1, y1, k, uv) => b.q(E(i + 1, o0, y0), E(i, o0, y0), E(i, o1, y1), E(i + 1, o1, y1), k, uv);
  /* mown field, worn square, boundary board */
  for (let i = 0; i < N; i++) { const s = [.33, .66, 1]; let p = 0; for (const [j, t] of s.entries()) { const q = (i, f) => { const e = E(i, 0, .08); return [e[0] * f, .08, e[2] * f]; }; b.q(q(i + 1, p), q(i, p), q(i, t), q(i + 1, t), (j + (i >> 2)) % 2 ? G : G2); p = t; } ring(i, 0, .08, 2.6, .08, LMK.pitch); ring(i, 2.6, 0, 2.6, 1.3, LMK.white); }
  b.q([-11, .1, 12], [11, .1, 12], [11, .1, -12], [-11, .1, -12], LMK.pitch); for (let i = -2; i <= 2; i++) b.q([-10, .13, i * 3.6 + 1.4], [10, .13, i * 3.6 + 1.4], [10, .13, i * 3.6 - 1.4], [-10, .13, i * 3.6 - 1.4], i % 2 ? LMK.pave : LMK.conc);
  /* terraces all round; the grandstand, on the south-east side, is higher, seated and roofed */
  const stand = i => { const e = E(i + .5, 0, 0), w = b.P(e[0], 0, e[2]), d = Math.atan2(w[2] - KDS.z, w[0] - KDS.x); return d > .05 && d < 1.75; };
  for (let i = 0; i < N; i++) {
    const S = stand(i), n = S ? 12 : 7, d = (KDS.d - 3.4) / n, h = S ? .78 : .66; let y = 1.3, o = 2.8; ring(i, 2.6, 1.3, 2.8, 1.3, LMK.white);
    for (let j = 0; j < n; j++) { ring(i, o, y, o, y + h, S && j > 1 ? [1, 1, 1] : C, S && j > 1 ? b.uv('seat', 0, 1, .1, .24) : null); y += h; ring(i, o, y, o + d, y, S ? LMK.grey : j % 2 ? C : LMK.white); o += d; }
    b.face([E(i + 1, o + .3, 0)[0], E(i + 1, o + .3, 0)[2]], [E(i, o + .3, 0)[0], E(i, o + .3, 0)[2]], 0, y + 1, 'stO', 1, null, .3); ring(i, o, y, o, y + 1, LMK.white); ring(i, o, y + 1, o + .3, y + 1, LMK.white);
    if (S) { const f = 17.2; ring(i, 4.6, f + 1.6, o + 1.6, f - .4, LMK.white); ring(i, 4.6, f + 1.2, 4.6, f + 1.6, LMK.blue); ring(i, 4.6, f + 1.2, o + 1.6, f - .8, LMK.metal); if (i % 2 === 0) { const a = E(i, o - .6, y), e = E(i, 9.6, 6); b.turn(a[0], a[2], [[.22, y], [.22, f - .5]], 5, LMK.metal); b.turn(e[0], e[2], [[.16, 6], [.16, f + .6]], 5, LMK.metal); } if (!stand(i - 1) || !stand(i + 1)) { const g = stand(i - 1) ? i + 1 : i; b.tri(b.P(...E(g, 2.8, 1.3)), b.P(...E(g, o, 1.3)), b.P(...E(g, o, y)), C); } }
  }
  /* white hostel and office blocks between the terraces and the line, and the name board */
  for (const [a, w] of [[-.62, 17], [.60, 16]]) { const c = Math.cos(a), s = Math.sin(a), n = [c / KDS.b, s / KDS.a], l = Math.hypot(...n), m = [n[0] / l, n[1] / l], o = [c * (KDS.b + 13), s * (KDS.a + 13)], q = new LMB(...[b.P(o[1], 0, o[0])].map(e => [e[0], e[2]])[0], b.r[0] * m[1] + b.f[0] * m[0], b.r[1] * m[1] + b.f[1] * m[0]); q.o = [b.o[0] + b.f[0] * o[0] + b.r[0] * o[1], b.o[1] + b.f[1] * o[0] + b.r[1] * o[1]]; q.blk(-w, w, 0, 13.2, -4.5, 5.2, LMK.white); for (let f = 0; f < 4; f++) { q.face([-w, 5.26], [w, 5.26], f * 3.3, f * 3.3 + 3.3, 'stW', Math.round(w / 2)); q.face([w, -4.56], [-w, -4.56], f * 3.3, f * 3.3 + 3.3, 'stW', Math.round(w / 2)); q.band(-w, w, -4.5, 5.2, f * 3.3 + 3.1, f * 3.3 + 3.35, .4, LMK.white); } if (a > 0) { q.face([-14, 5.7], [14, 5.7], 13.6, 17, 'sKd', 1, null, 1); q.face([14, 5.6], [-14, 5.6], 13.6, 17, null, 1, LMK.grey); } lmJoin(b, q); }
  /* light masts */
  for (const a of [.8, 2.35, 3.95, 5.5]) { const u = Math.cos(a) * (KDS.b + 20.5), v = Math.sin(a) * (KDS.a + 20.5); b.turn(u, v, [[.55, 0], [.26, 38]], 6, LMK.metal); const l = Math.hypot(u, v), n = [-u / l, -v / l], t = [n[1], -n[0]]; b.face([u + n[0] * .4 - t[0] * 3, v + n[1] * .4 - t[1] * 3], [u + n[0] * .4 + t[0] * 3, v + n[1] * .4 + t[1] * 3], 36, 40, null, 1, LMK.metal); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const e = -2.2 + i * 1.47, q = [u + n[0] * .5 + t[0] * e, v + n[1] * .5 + t[1] * e]; b.face([q[0] - t[0] * .5, q[1] - t[1] * .5], [q[0] + t[0] * .5, q[1] + t[1] * .5], 36.3 + j * 1.25, 37.3 + j * 1.25, null, 1, LMK.white); } }
  return b;
}
/* pour one builder into another */
function lmJoin(b, a) { const n = b.p.length / 3; for (const [q, m] of a.nm) b.nm.push([q + n, m]); for (const k of ['p', 'c', 'u']) for (const v of a[k]) b[k].push(v); for (const i of a.i) b.i.push(i + n); }

function buildLandmarks() {
  const day = lmAtlas(false), dark = lmAtlas(true); day.anisotropy = 8;
  /* floodlit walls after dark; a bay's lamps are on where its vertex colour is full white */
  const mat = flood => { const U = { value: 0 }, m = lam({ map: day, emissiveMap: dark, emissive: 0xffffff, emissiveIntensity: 0 }); m.customProgramCacheKey = () => 'landmark'; m.onBeforeCompile = s => { s.uniforms.uFlood = U; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLY;uniform float uFlood;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=smoothstep(.97,.995,vColor.r);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.55)*uFlood*(.45+.55*exp(-max(vLY-5.,0.)*.07));'); }; return { m, set() { m.emissiveIntensity = SKY.night * .95; U.value = flood * smooth(.35, 1, SKY.night); } }; };
  const lit = mat(.62), plain = mat(.1), F = n => { const b = D.blds.find(q => q[2] === n); return b && pts(b[0]); };
  const put = (name, b, w) => { const m = add(surface, b, w.m, { cast: 1, recv: 1 }); m.name = 'landmark ' + name; m.onBeforeRender = w.set; };
  buildCharbagh(); for (let i = 0; i < 949; i++) rnd(); /* Vidhan Sabha and the GPO are in vidhan.js now; their old draws stay, so that what follows does not move */ for (let i = 0; i < 396; i++) rnd(); /* Canning College is in univ.js now, the same way */
  put('Isabella Thoburn College', lmIT(F('Isabella Thoubern Building'), F('IT Chapel')), lit); put('Lok Bhawan', lmLok(F('Lok Bhawan')), lit); put('Terminal 3', lmT3(F('Terminal 3')), plain); put('Phoenix United', lmPhoenix(F('Phoenix United Mall')), plain); put('KD Singh Babu Stadium', lmStadium(), plain);
  if (typeof buildOldCity === 'function') buildOldCity(put, lit, plain);
  buildGanj(); buildResidency(put, lit); rdBuild(put, lit); FO.build();
  /* paved forecourts */
  const g = new B(), pave = a => poly(g, a, .05, LMK.pave); pave([1205, -4616, 1240, -4614, 1238, -4572, 1207, -4573]); add(surface, g, MAT.flat2, { recv: 1 });
}
