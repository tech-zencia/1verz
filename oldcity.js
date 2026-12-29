/* The old city: Rumi Darwaza, the Bara Imambara with its gates and Asfi Mosque, Naubat Khana, Teele Wali Masjid,
   Husainabad clock tower with its tank and picture gallery, Satkhanda and the Chhota Imambara.  They stand on their
   mapped footprints; shapes follow photos.  Streets and houses round them come from oldmap.js.  Load after
   landmarks.js, whose builder, atlas and two materials these share. */
'use strict';
Object.assign(LMC, {
  ocNiche: [0, 5], ocArc: [1, 5], ocWin: [2, 5], ocPar: [3, 5], imArc: [4, 5], imWin: [5, 5], imPar: [6, 5], imNic: [7, 5],
  mqArc: [0, 6], mqPar: [1, 6], whArc: [2, 6], whUp: [3, 6], brk: [4, 6], brW: [5, 6], ckf: [6, 6], brO: [7, 6],
  sRumi: [1, 7, 2], sImam: [3, 7, 2], pgArc: [5, 7], pgLo: [6, 7], skW: [7, 7],
});
/* landmarks.js took some made-up houses out of the lists: find where the old city starts in them again */
/* open ground in front of the monuments, where a tree would hide them */
const ocOpen = (x, z) => [[-1800, -4580, 74], [-1705, -4562, 62], [-1637, -4528, 46], [-1560, -4500, 34], [-1690, -4350, 46], [-1700, -4400, 34], [-1667, -4440, 22], [-2160, -4800, 46], [-2180, -4860, 44], [-2262, -4912, 66], [-2410, -4890, 26]].some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < q[2] ** 2);
if (LKO0) {
  const g0 = LKO0.gen0, G = LKO0.gen, T = LKO0.trees; LKO0.gen0 = D.gen.length - G.length; LKO0.tree0 = D.trees.length - T.length; LKO0.gen1 = LKO0.gen0 + LKO0.bz0;
  for (const [k, L] of LKH) LKH.set(k, L.filter(i => i < g0)); for (let i = LKO0.gen0; i < LKO0.gen1; i += 7) { const k = Math.floor(D.gen[i] / 40) * 9973 + Math.floor(D.gen[i + 1] / 40); if (!LKH.has(k)) LKH.set(k, []); LKH.get(k).push(i); }
}

/* ---------- painted bays: weathered lime plaster, lakhauri brick, Lucknow's cusped arches ---------- */
function ocCells({ S, g, r, night, cell, box, arch, fill, line, pane, shade, sign }) {
  const DAY = ['#43352a', '#1d1610'], WARM = '#ffb45e';
  const grime = (n, o = .16) => { if (night) return; for (let i = 0; i < n; i++) { const x = r() * S, w = 4 + r() * 22, h = 40 + r() * 190, l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, `rgba(48,38,30,${o * (.4 + r())})`); l.addColorStop(1, 'rgba(48,38,30,0)'); g.fillStyle = l; g.fillRect(x, 0, w, h); } };
  /* scalloped edge under an arch: small round lobes along the curve */
  const cusps = (x, y, w, h, rise, c) => { if (night) return; g.fillStyle = c; const m = x + w / 2, s = y + w * rise; for (let i = 0; i <= 10; i++) { const a = i / 10, e = -1 + 2 * a, q = .55 * Math.sqrt(Math.max(0, 1 - e * e)) + .45 * (1 - Math.abs(e)); g.beginPath(); g.arc(m + e * w / 2, s - q * w * rise, w * .062, 0, 7); g.fill(); } };
  const niche = (x, y, w, h, c0, c1, c2) => { arch(x - 6, y - 7, w + 12, h + 7, .55, .5); fill(c0); arch(x, y, w, h, .55, .5); fill(c1); if (!night) { const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, 'rgba(40,24,12,.5)'); l.addColorStop(.5, 'rgba(40,24,12,.08)'); l.addColorStop(1, 'rgba(40,24,12,.2)'); g.fillStyle = l; g.fill(); } cusps(x, y, w, h, .55, c0); line(c2, 2); };
  const hole = (x, y, w, h, c, o) => { arch(x - 7, y - 8, w + 14, h + 8, .52, .5); fill(c); arch(x, y, w, h, .52, .5); pane(y, h, WARM, DAY); cusps(x, y, w, h, .52, c); if (o) { box(x, y + h - 26, w, 5, c); for (let i = 0; i < w / 9; i++) box(x + 2 + i * 9, y + h - 22, 4, 22, c); } };
  const leaf = (y, n, c, d) => { for (let i = 0; i < n; i++) { const w = S / n; if (night) continue; g.fillStyle = c; g.beginPath(); g.moveTo(i * w, y + 18); g.quadraticCurveTo(i * w + w * .1, y + 4, i * w + w / 2, y); g.quadraticCurveTo(i * w + w * .9, y + 4, i * w + w, y + 18); g.fill(); g.fillStyle = d; g.beginPath(); g.arc(i * w + w / 2, y + 12, 2.6, 0, 7); g.fill(); } };
  const O = '#cba36f', O2 = '#e6c898', O3 = '#8f6a45', C = '#d6c597', C2 = '#eee2bd', C3 = '#8d7d58';
  const base = (c, c2, c3) => { box(0, 0, S, 12, c2); shade(0, 12, S, 14, .4); leaf(20, 12, c2, c3); box(0, 244, S, 12, c2); shade(0, 40, S, 10, .15); };
  /* Rumi Darwaza: ochre stucco */
  cell('ocNiche', O, () => { base(O, O2, O3); for (const x of [0, 236]) { box(x, 44, 20, 200, O2); box(x + (x ? 0 : 18), 44, 2, 200, O3); } niche(56, 66, 144, 72, O2, '#b98a58', O3); niche(74, 160, 108, 84, O2, '#a97a4c', O3); grime(9); });
  cell('ocArc', O, () => { base(O, O2, O3); for (const x of [0, 236]) box(x, 44, 20, 200, O2); hole(62, 62, 132, 182, O2, 1); grime(10); });
  cell('ocWin', O, () => { box(0, 0, S, 16, O2); shade(0, 16, S, 14); for (let i = 0; i < 2; i++) { hole(24 + i * 124, 52, 84, 158, O2, 1); box(i * 124 + 2, 34, 9, 180, O2); } box(0, 220, S, 14, O2); shade(0, 234, S, 14); grime(8); });
  cell('ocPar', O, () => { leaf(0, 8, O2, O3); box(0, 18, S, 22, O2); shade(0, 40, S, 16); for (let i = 0; i < 4; i++) hole(13 + i * 64, 66, 38, 140, O2); box(0, 214, S, 42, O2); for (let i = 0; i < 16; i++) box(3 + i * 16, 226, 8, 16, O3); grime(8, .24); });
  /* Bara Imambara and its gates: cream lime plaster gone grey at the edges */
  cell('imArc', C, () => { base(C, C2, C3); for (const x of [0, 232]) { box(x, 40, 24, 204, C2); box(x + 10, 40, 4, 204, C3); } hole(52, 58, 152, 186, C2); hole(98, 150, 60, 94, C2); grime(14); });
  cell('imWin', C, () => { box(0, 0, S, 18, C2); shade(0, 18, S, 16); for (let i = 0; i < 3; i++) hole(20 + i * 80, 62, 54, 132, C2, 1); box(0, 206, S, 16, C2); for (let i = 0; i < 13; i++) box(4 + i * 20, 226, 10, 18, C3); grime(12); });
  cell('imPar', C, () => { leaf(0, 6, C2, C3); box(0, 18, S, 14, C2); for (let i = 0; i < 5; i++) hole(10 + i * 50, 52, 32, 148, C2); box(0, 206, S, 50, C2); leaf(216, 14, C, C3); grime(16, .3); });
  cell('imNic', C, () => { base(C, C2, C3); hole(84, 58, 88, 66, C2, 1); box(66, 124, 124, 10, C2); for (const x of [40, 158]) niche(x, 164, 58, 80, C2, '#b8a676', C3); grime(8); });
  /* Asfi Mosque: whitewash over cream, green doors, dark with rain at the top */
  const M = '#e3dcc6', M2 = '#f6f0de', M3 = '#a39a80';
  cell('mqArc', M, () => { base(M, M2, M3); for (const x of [0, 238]) box(x, 40, 18, 204, M2); arch(40, 62, 176, 182, .5, .5); fill(M2); arch(56, 80, 144, 164, .5, .5); fill('#1f5d49'); if (night) { arch(56, 80, 144, 164, .5, .5); pane(80, 164, WARM, DAY); } cusps(56, 80, 144, 164, .5, M2); for (let i = 1; i < 6; i++) box(56 + i * 24, 128, 3, 116, '#17483a'); box(56, 150, 144, 5, '#d9d2bb'); box(56, 200, 144, 3, '#17483a'); grime(12); });
  cell('mqPar', M, () => { leaf(0, 8, M2, M3); box(0, 18, S, 16, M2); for (let i = 0; i < 6; i++) hole(7 + i * 42, 56, 28, 110, M2); box(0, 178, S, 14, M2); leaf(196, 10, M2, M3); box(0, 222, S, 34, M); grime(26, .42); });
  /* plain white: Teele Wali Masjid, Chhota Imambara */
  const H = '#f1efe8', H2 = '#ffffff', H3 = '#b9b8b2';
  cell('whArc', H, () => { base(H, H2, H3); for (const x of [0, 238]) box(x, 40, 18, 204, H2); hole(58, 66, 140, 178, H2); if (!night) { g.fillStyle = '#4a4740'; for (let i = 0; i < 15; i++) g.fillRect(26 + i * 14, 46 + (i % 3) * 2, 9, 5); } });
  cell('whUp', H, () => { box(0, 0, S, 20, H2); shade(0, 20, S, 16); for (let i = 0; i < 3; i++) hole(20 + i * 80, 58, 54, 140, H2, 1); box(0, 212, S, 14, H2); leaf(226, 12, H2, H3); });
  /* Husainabad clock tower: plain orange brick, a lattice band, the scalloped dial, a gallery of pointed arches */
  const B0 = '#bd7043', B2 = '#ecdcb6', bricks = () => { if (night) return; for (let j = 0; j < 32; j++) for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${r() < .5 ? '70,24,10' : '226,140,90'},${r() * .2})`; g.fillRect(i * 20 - (j % 2) * 10, j * 8, 19, 7); } g.fillStyle = 'rgba(60,24,14,.3)'; for (let j = 0; j < 32; j++) { g.fillRect(0, j * 8, S, 1.2); for (let i = 0; i < 13; i++) g.fillRect(i * 20 + (j % 2) * 10, j * 8, 1.2, 8); } };
  cell('brk', B0, () => bricks());
  cell('brW', B0, () => { bricks(); if (night) return; box(0, 0, S, 26, '#7d3a22'); for (let i = 0; i < 13; i++) box(4 + i * 20, 5, 10, 16, '#c0693f'); g.strokeStyle = '#d98a5c'; g.lineWidth = 7; g.save(); g.beginPath(); g.rect(0, 34, S, 160); g.clip(); g.fillStyle = '#5d2816'; g.fillRect(0, 34, S, 160); for (let i = -6; i < 13; i++) { g.beginPath(); g.moveTo(i * 32, 34); g.lineTo(i * 32 + 160, 194); g.moveTo(i * 32 + 160, 34); g.lineTo(i * 32, 194); g.stroke(); } g.restore(); for (let i = 0; i < 8; i++) { box(5 + i * 32, 204, 22, 52, '#6b2f1b'); box(11 + i * 32, 210, 10, 46, '#c0693f'); } });
  cell('ckf', B0, () => { bricks(); const d = (a, c) => { g.fillStyle = c; g.beginPath(); g.arc(128, 128, a, 0, 7); g.fill(); }; const F = night ? '#ffeec4' : '#f8f3e6'; if (!night) d(94, '#7d3a22'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28319; g.fillStyle = F; g.beginPath(); g.arc(128 + Math.cos(a) * 68, 128 + Math.sin(a) * 68, 21, 0, 7); g.fill(); } d(70, F); g.fillStyle = '#1d1b18'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 21px Georgia, serif'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.fillText(t, 0, -70, 30); g.restore(); }); g.strokeStyle = '#1d1b18'; g.lineWidth = 2.5; g.beginPath(); g.arc(128, 128, 52, 0, 7); g.stroke(); g.save(); g.translate(128, 128); g.save(); g.rotate(5.24); g.fillRect(-4.5, -40, 9, 50); g.restore(); g.rotate(1.05); g.fillRect(-3, -66, 6, 80); g.restore(); d(9, '#1d1b18'); });
  cell('brO', B0, () => { bricks(); box(0, 0, S, 14, B2); box(0, 236, S, 20, '#7d3a22'); for (let i = 0; i < 5; i++) { arch(8 + i * 49, 40, 44, 190, .75, .8); fill('#d98a5c'); arch(15 + i * 49, 54, 30, 176, .75, .8); pane(54, 176, WARM, ['#33201a', '#170f0c']); if (!night) box(15 + i * 49, 190, 30, 40, '#7d3a22'); } });
  sign('sRumi', '#143f7a', '#fff', 'रूमी दरवाज़ा · RUMI DARWAZA', 74, 512); sign('sImam', '#143f7a', '#fff', 'बड़ा इमामबाड़ा · BARA IMAMBARA', 70, 512);
  /* picture gallery */
  const P0 = '#933627', P2 = '#d9705a';
  cell('pgArc', P0, () => { box(0, 0, S, 22, P2); shade(0, 22, S, 14); arch(28, 48, 200, 200, .5, .1); fill(P2); arch(40, 62, 176, 186, .5, .1); pane(62, 186, WARM, ['#4a231b', '#1f100c']); for (const x of [0, 236]) box(x, 60, 20, 190, '#f0e2cf'); box(40, 196, 176, 7, '#f0e2cf'); for (let i = 0; i < 14; i++) box(44 + i * 12.4, 203, 5, 44, '#f0e2cf'); });
  cell('pgLo', P0, () => { box(0, 0, S, 14, P2); shade(0, 14, S, 12); arch(80, 64, 96, 192, .5, .3); fill(P2); arch(92, 80, 72, 176, .5, .3); pane(80, 176, WARM, ['#2a3a34', '#141c19']); box(125, 80, 5, 176, P2); for (const x of [18, 214]) niche(x, 110, 26, 90, P2, '#8b2c21', '#6e2219'); grime(6); });
  cell('skW', '#b08a66', () => { box(0, 0, S, 14, '#d9c3a0'); shade(0, 14, S, 18, .5); for (let i = 0; i < 3; i++) hole(26 + i * 76, 62 + (i === 1 ? -10 : 0), 50, 150 + (i === 1 ? 10 : 0), '#d9c3a0'); grime(22, .4); });
}

/* ---------- shapes ---------- */
const OCK = Object.fromEntries(Object.entries({ o: '#cba36f', o2: '#e6c898', o3: '#a67c50', o4: '#d9b683', c: '#d6c597', c2: '#eee2bd', c3: '#a99870', m: '#e3dcc6', m2: '#f6f0de', dome: '#8f8573', dome2: '#b7ac95', mor: '#c8976f', mor2: '#e0bd97', w: '#f1efe8', w2: '#ffffff', gold: '#d9a93a', gold2: '#c08f28', br: '#94462f', st: '#e3cfa2', cu: '#4b5d52', red: '#933627', red2: '#d9705a', san: '#b5705c', san2: '#c98872', sk: '#b08a66', sk2: '#d9c3a0', roof: '#a3977f', dk: '#7a5b3c', turf: '#7a9150', turf2: '#5f7a3c', iron: '#1c2a24' }).map(([k, v]) => [k, col(v)]));
const OCS = [];                                       // solid boxes [x, z, tx, tz, half length, half width, top] and outlines
class OCB extends LMB {
  sol(u0, u1, v0, v1, h) { const p = this.P((u0 + u1) / 2, 0, (v0 + v1) / 2); OCS.push([p[0], p[2], this.r[0], this.r[1], Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, h]); }
  /* outline of a pointed arch from the left foot over the top to the right foot; lobes > 0 scallops it inwards */
  prof(hw, hs, rise, tip, n = 24, lobes = 0, deep = 0, y0 = 0) { const o = [[-hw, y0]]; for (let i = 0; i <= n; i++) { const x = -Math.cos(i / n * Math.PI), e = lobes ? deep * (.35 + .65 * Math.abs(Math.sin(i / n * Math.PI * lobes))) : 0, q = (1 - tip) * Math.sqrt(Math.max(0, 1 - x * x)) + tip * (1 - Math.abs(x)); o.push([x * (hw - e), hs + (rise - e) * q]); } if (lobes) o[0][0] = o[1][0]; o.push([lobes ? -o[1][0] : hw, y0]); return o; }
  /* wall with an arched opening, as in landmarks.js but with a rounder curve */
  arch(a, b, y0, y1, w, hs, rise, d, k, kr, back, tip = 0, lit = 1) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], Q = (s, y, o = 0) => [a[0] + t[0] * s + n[0] * o, y, a[1] + t[1] * s + n[1] * o], m = L / 2, C = this.prof(w / 2, y0 + hs, rise, tip, 24, 0, 0, y0).map(q => [m + q[0], q[1]]).slice(1, -1), lo = m - w / 2, hi = m + w / 2;
    this.q(Q(0, y0), Q(lo, y0), Q(lo, y1), Q(0, y1), k); this.q(Q(hi, y0), Q(L, y0), Q(L, y1), Q(hi, y1), k); for (const e of [lo, hi]) this.q(Q(e, y0), Q(e, y0, -d), Q(e, y0 + hs, -d), Q(e, y0 + hs), kr);
    for (let i = 0; i < C.length - 1; i++) { const p = C[i], q = C[i + 1]; this.q(Q(...p), Q(...q), Q(q[0], y1), Q(p[0], y1), k); this.q(Q(...p), Q(...q), Q(q[0], q[1], -d), Q(p[0], p[1], -d), kr); }
    if (back) this.q(Q(lo, y0, -d), Q(hi, y0, -d), Q(hi, y0 + hs + rise, -d), Q(lo, y0 + hs + rise, -d), lit ? [1, 1, 1] : [.96, .96, .96], this.uv(back));
  }
  board(a, b, y0, y1, c) { this.q([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [1, 1, 1], this.uv(c, 0, 1, .27, .67)); }
  strip(p, v, q, w, k, du = 0) { for (let i = 0; i < p.length - 1; i++) this.q([p[i][0] + du, p[i][1], v], [p[i + 1][0] + du, p[i + 1][1], v], [q[i + 1][0] + du, q[i + 1][1], w], [q[i][0] + du, q[i][1], w], k); }
  /* scalloped fringe hanging in an arch cut by arch(): du = its middle */
  fringe(du, v, hw, hs, rise, tip, y0, k, lobes = 9, s = 1) { const a = this.prof(hw, y0 + hs, rise, tip, 72, 0, 0, y0), b = this.prof(hw, y0 + hs, rise, tip, 72, lobes, hw * .16, y0); a.pop(); a.shift(); b.pop(); b.shift(); this.strip(a, v, b, v, k, du); this.strip(b, v, b, v - .35 * s, k, du); }
  /* many-sided wall with one painted bay on each side */
  ring(u, v, r, y0, y1, n, c, k, rot = 0, m = 1) { for (let i = 0; i < n; i++) { const a = rot - i / n * 6.28319, b = rot - (i + 1) / n * 6.28319; this.face([u + Math.cos(b) * r, v + Math.sin(b) * r], [u + Math.cos(a) * r, v + Math.sin(a) * r], y0, y1, c, m, c ? null : k); } }
  lid(u, v, r, y, n, k, rot = 0) { this.turn(u, v, [[r, y], [0, y]], n, k, 1, rot); }
  /* ribbed onion dome on a drum of lotus petals, brass finial */
  rib(u, v, y, r, k1, k2, h = 1, n = 16, kf = OCK.gold) {
    const pr = [[.98, 0], [1.09, .2], [1.1, .45], [.98, .76], [.72, 1.04], [.4, 1.25], [.14, 1.38]], M = n * 2; for (let i = 0; i < M; i++) { const a = i / M * 6.28319, b = (i + 1) / M * 6.28319, ra = i % 2 ? 1.035 : .97, rb = i % 2 ? .97 : 1.035; for (let j = 0; j < pr.length - 1; j++) { const [r0, y0] = pr[j], [r1, y1] = pr[j + 1], P = (a, f, q, t) => [u + Math.cos(a) * q * f * r, y + t * r * h, v + Math.sin(a) * q * f * r], N = a => this.N(Math.cos(a) * .85, .5 * (j - 1) / 3, Math.sin(a) * .85); this.q(P(b, rb, r0, y0), P(a, ra, r0, y0), P(a, ra, r1, y1), P(b, rb, r1, y1), i % 2 ? k1 : k2, null, [N(b), N(a), N(a), N(b)]); } }
    const t = y + 1.38 * r * h; this.turn(u, v, [[r * .2, t - r * .06], [r * .24, t + r * .02], [r * .06, t + r * .1], [r * .1, t + r * .2], [r * .03, t + r * .32], [r * .06, t + r * .42], [0, t + r * .75]], 6, kf);
  }
  bud(u, v, y, h, k) { this.turn(u, v, [[h * .08, y], [h * .07, y + h * .55], [h * .2, y + h * .72], [0, y + h]], 5, k); }
  /* parapet of small arches round a flat roof, finials on top; sides = which of front, right, back, left */
  para(u0, u1, v0, v1, y, h, c, k, bay = 3.2, sides = 15, buds = 1) { const P = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; for (let i = 0; i < 4; i++) if (sides >> i & 1) { const a = P[i], b = P[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / bay)); this.face(a, b, y, y + h, c, n); this.ledge(a, b, y - .15, y + .12, .28, k); this.ledge(a, b, y + h, y + h + .15, .16, k); if (buds) for (let j = 0; j <= n; j += 2) this.bud(lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), y + h, .95 * buds, k); } }
  /* slim corner tower with a kiosk */
  tur(u, v, r, h, k, k2, kd) { this.turn(u, v, [[r * 1.25, 0], [r * 1.25, .8], [r, 1], [r * .94, h * .55], [r * 1.12, h * .56], [r * 1.12, h * .58], [r * .86, h * .6], [r * .8, h], [r * 1.35, h + .25], [r * 1.35, h + .5]], 8, [k, k2, k, k2, k2, k2, k, k2, k2], 1, .39); this.chh(u, v, h + .5, r * .98, r * 2, k2, kd, 6, 10); }
}
/* gateway: three deep cusped arches, the middle one open right through; W half width, c / s widths of the arches */
function ocGate(b, { v0, v1, W, H, c, s, hs = 5.4, rise = 3.4, k = OCK.c, k2 = OCK.c2, k3 = OCK.c3, nic = 'imNic', win = 'imWin', par = 'imPar', kd = OCK.dome2, tier = 0, tw = 1.25 }) {
  const m = c / 2 + (W - tw - c / 2 - s) / 3, e = W - tw, Y = hs + rise + 1.7, mid = (v0 + v1) / 2, D = (v1 - v0) / 2;
  for (const f of [1, -1]) {
    const F = f > 0 ? v1 : v0, A = (a, z) => f > 0 ? [[a, F], [z, F]] : [[z, F], [a, F]], g = (a, z, w, d, back) => { const [p, q] = A(a, z); b.arch(p, q, 0, Y, w, hs, rise, d, k, k3, back, .4, 1); };
    g(-m, m, c, D, null); g(-e, -m, s, Math.min(2.4, D * .7), nic); g(m, e, s, Math.min(2.4, D * .7), nic);
    for (const [u, w] of [[0, c], [(m + e) / 2, s], [-(m + e) / 2, s]]) { const o = F + f * .06; const p = b.prof(w / 2 + .5, hs, rise + .55, .4, 30), q = b.prof(w / 2, hs, rise, .4, 30); b.strip(p, o, q, o, k2, u); b.fringe(u, F - f * .3, w / 2, hs, rise, .4, 0, k2, 9, f); }
    for (const u of [-e, -m, m, e]) { b.blk(u - .32, u + .32, 0, Y, F - .1, F + (f > 0 ? .3 : .1) + (f < 0 ? -.4 : 0) + (f < 0 ? .1 : 0), k2); }
    const [p, q] = A(-e, e); b.face(p, q, Y, H, win, Math.round(e * 2 / 5)); b.ledge(p, q, Y - .2, Y + .15, .35, k2);
  }
  for (const f of [1, -1]) { const [p, q] = f > 0 ? [[W - tw, v1], [W - tw, v0]] : [[tw - W, v0], [tw - W, v1]]; b.face(p, q, 0, Y, nic, Math.max(1, Math.round(D / 3))); b.face(p, q, Y, H, win, Math.max(1, Math.round(D / 2.5))); }
  b.q([-e, H, v1], [e, H, v1], [e, H, v0], [-e, H, v0], OCK.roof); b.para(-e, e, v0, v1, H, 1.7, par, k2, 2.8);
  if (tier) { const u = e * .62, z0 = lerp(v0, v1, .2), z1 = lerp(v0, v1, .8); b.blk(-u, u, H, H + tier, z0, z1, k, win, 3, OCK.roof); b.para(-u, u, z0, z1, H + tier, 1.2, par, k2, 2.4); }
  for (const u of [-e, e]) for (const v of [v0 + .3, v1 - .3]) b.tur(u, v, tw, H + 1.4, k, k2, kd);
  for (const t of [-1, 1]) b.sol(t * c / 2, t * W, v0, v1, H + 1.5);
}
/* long arcaded range from a to b (own frame), front on the left hand side walking a to b */
function ocRow(b, a, e, dep, h, o = {}) {
  const L = Math.hypot(e[0] - a[0], e[1] - a[1]), t = [(e[0] - a[0]) / L, (e[1] - a[1]) / L], n = [t[1] * dep, -t[0] * dep], c = [a[0] + n[0], a[1] + n[1]], d = [e[0] + n[0], e[1] + n[1]], N = Math.max(1, Math.round(L / (o.bay || 4.6))), W = o.wall || 'imArc', k2 = o.k2 || OCK.c2, ph = o.ph === undefined ? 1.2 : o.ph;
  for (const [p, q, m] of [[a, e, N], [e, d, 1], [d, c, N], [c, a, 1]]) { b.face(p, q, 0, h, W, m); b.ledge(p, q, h - .15, h + .12, .3, k2); if (ph) { b.face(p, q, h, h + ph, o.par || 'imPar', Math.max(1, Math.round(m * 1.4))); b.ledge(p, q, h + ph, h + ph + .12, .12, k2); } }
  b.q([a[0], h, a[1]], [e[0], h, e[1]], [d[0], h, d[1]], [c[0], h, c[1]], OCK.roof); if (ph) for (let i = 0; i <= N; i += 2) b.bud(lerp(a[0], e[0], i / N), lerp(a[1], e[1], i / N), h + ph, .9, k2);
  const p = b.P((a[0] + d[0]) / 2, 0, (a[1] + d[1]) / 2), f = [b.r[0] * t[0] + b.f[0] * t[1], b.r[1] * t[0] + b.f[1] * t[1]]; OCS.push([p[0], p[2], f[0], f[1], L / 2, dep / 2, h + ph]);
}

/* Rumi Darwaza. Front = the great half dome looking west over Husainabad; the road runs through the middle */
function ocRumi() {
  const b = new OCB(-1764.7, -4565.6, -.925, -.379), K = OCK, F = 8.5, V0 = F - 1.1, W = 12.5;
  const P0 = b.prof(12.4, 8.6, 9.6, .5, 48), P1 = b.prof(10.9, 8.4, 8, .48, 48), P2 = b.prof(10, 8.2, 7.1, .5, 48), P3 = b.prof(8.7, 8, 6, .65, 48), P4 = b.prof(8.7, 8, 6, .65, 48, 13, .95);
  b.strip(P0, F, P1, F, K.o); b.strip(P1, F, P1, F - .5, K.o3); b.strip(P1, F - .5, P2, F - .5, K.o2); b.strip(P2, F - .5, P2, V0, K.o3); b.strip(P2, V0, P3, V0, K.o4); b.strip(P3, V0 + .1, P4, V0 + .1, K.o2); b.strip(P4, V0 + .1, P4, V0 - .3, K.o3);
  { const q = b.prof(11.9, 8.5, 9, .49, 48), w = b.prof(11.5, 8.45, 8.6, .48, 48); b.strip(q, F + .12, w, F + .12, K.o2); b.strip(q, F, q, F + .12, K.o3); }
  b.strip(P0, F, P0, F - 3.4, K.o4); b.strip(P0, F - 3.4, b.prof(8.9, 8.4, 5.3, .6, 48), F - 3.4, K.o);
  /* the row of flower buds along the crest, and lotus petals on the band under it */
  { let run = .3; for (let i = 1; i < P0.length - 2; i++) { const a = P0[i], e = P0[i + 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]); run += l; if (run < .72) continue; run = 0; const n = [-(e[1] - a[1]) / l, (e[0] - a[0]) / l], Q = (o, d) => b.P(a[0] + n[0] * o, a[1] + n[1] * o + d, F - 1.2); if (a[1] < 9) continue; b.tube(Q(-.1, 0), Q(.75, .05), .09, K.o3, 5); b.tube(Q(.7, .05), Q(1, .1), .13, K.o2, 6, .3); b.tube(Q(1, .1), Q(1.4, .25), .3, K.o2, 6, .04); }
    for (const s of [-1, 1]) for (let y = 1.2; y < 8.4; y += 1.05) b.blk(s * 11.65 - .32, s * 11.65 + .32, y, y + .7, F, F + .22, K.o2); }
  /* inside the half dome: two rows of niches, then ribs closing at the top */
  const R = 8.7, dz = .92, cut = Math.acos(3.6 / R), at = (a, r) => [Math.cos(a) * r, V0 - Math.sin(a) * r * dz], vb = at(cut, R)[1];
  for (const [a, e] of [[Math.PI, Math.PI - cut], [cut, 0]]) for (let i = 0; i < 4; i++) { const p = at(lerp(a, e, i / 4), R), q = at(lerp(a, e, (i + 1) / 4), R); b.face(p, q, 0, 8, i === (a > 2 ? 3 : 0) ? 'ocArc' : 'ocNiche', 1); }
  b.arch([-3.6, vb], [3.6, vb], 0, 8, 6.9, 4.4, 2.5, vb + F, K.o, K.o3, null, .5); b.fringe(0, vb + .08, 3.45, 4.4, 2.5, .5, 0, K.o2, 7);
  for (let i = 0; i < 8; i++) { const p = at(lerp(Math.PI - cut, cut, i / 8), R), q = at(lerp(Math.PI - cut, cut, (i + 1) / 8), R); b.q([p[0], 8, vb], [q[0], 8, vb], [q[0], 8, q[1]], [p[0], 8, p[1]], K.o4); }
  { const C = b.prof(R, 8, 6, .65, 20).slice(1, 12), N = 28; for (let j = 0; j < C.length - 1; j++) for (let i = 0; i < N; i++) { const a = Math.PI - i / N * Math.PI, e = Math.PI - (i + 1) / N * Math.PI, [r0, y0] = [-C[j][0], C[j][1]], [r1, y1] = [-C[j + 1][0], C[j + 1][1]], p = at(a, r0), q = at(e, r0), s = at(e, r1), t = at(a, r1), n = x => b.N(-Math.cos(x) * .8, -.35 - j * .05, Math.sin(x) * .8); b.q([p[0], y0, p[1]], [q[0], y0, q[1]], [s[0], y1, s[1]], [t[0], y1, t[1]], j === 0 || j === 5 ? K.o2 : i % 2 ? K.o4 : K.o3, null, [n(a), n(e), n(e), n(a)]); } }
  /* back: three arches, a gallery, then terraces stepping up to the crest */
  const Y = 10.4; b.arch([4.7, -F], [-4.7, -F], 0, Y, 6.9, 4.4, 2.5, .6, K.o, K.o3, null, .5); for (const [p, q] of [[[W, -F], [4.7, -F]], [[-4.7, -F], [-W, -F]]]) b.arch(p, q, 0, Y, 5.5, 4.4, 2.3, 2, K.o, K.o3, 'ocNiche', .5);
  for (const [u, w] of [[0, 6.9], [8.6, 5.5], [-8.6, 5.5]]) { const p = b.prof(w / 2 + .75, 4.4, 3.3, .5, 24), q = b.prof(w / 2 + .15, 4.4, 2.65, .5, 24); b.strip(p, -F - .1, q, -F - .1, K.o2, u); }
  for (const t of [-1, 1]) { b.face(t > 0 ? [W, F] : [-W, -F], t > 0 ? [W, -F] : [-W, F], 0, Y, 'ocNiche', 4); b.face(t > 0 ? [W, F - 3.4] : [-W, -F], t > 0 ? [W, -F] : [-W, F - 3.4], Y, 12.6, 'ocWin', 4); }
  b.face([W, -F], [-W, -F], Y, 12.6, 'ocWin', 6); for (const [p, q] of [[[W, F - 3.5], [W, -F]], [[W, -F], [-W, -F]], [[-W, -F], [-W, F - 3.5]]]) b.ledge(p, q, Y - .2, Y + .15, .35, K.o2); b.q([-W, 12.6, 3.4], [W, 12.6, 3.4], [W, 12.6, -F], [-W, 12.6, -F], K.roof); b.q([-W, 12.6, 3.4], [W, 12.6, 3.4], [W, Y, .2], [-W, Y, .2], K.o); for (const t of [-1, 1]) b.q([t * W, Y, F - 3.4], [t * 9.2, Y, F - 3.4], [t * 9.2, Y, .2], [t * W, Y, .2], K.roof); b.para(-W, W, -F, 3.4, 12.6, 1.3, 'ocPar', K.o2, 3.1, 14);
  [[1, 12.6, 15], [.66, 15, 16.9], [.36, 16.9, 18.2]].forEach(([s, y0, y1]) => { const p = [[-10.5, 2.5], [-10.5, -3], [-5.5, -7.4], [5.5, -7.4], [10.5, -3], [10.5, 2.5]].map(q => [q[0] * s, (q[1] - 2.5) * s + 2.5]); for (let i = 0; i < 5; i++) { b.face(p[i + 1], p[i], y0, y1, 'ocPar', Math.max(1, Math.round(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 3.2))); b.ledge(p[i + 1], p[i], y1, y1 + .16, .2, K.o2); b.bud(...p[i], y1, 1.1, K.o2); } b.bud(...p[5], y1, 1.1, K.o2); b.q([p[0][0], y1, p[0][1]], [p[5][0], y1, p[5][1]], [p[4][0], y1, p[4][1]], [p[1][0], y1, p[1][1]], K.roof); b.q([p[1][0], y1, p[1][1]], [p[4][0], y1, p[4][1]], [p[3][0], y1, p[3][1]], [p[2][0], y1, p[2][1]], K.roof); });
  b.turn(0, F - 1.7, [[2.1, 16.9], [1.9, 18.6], [2.2, 18.8]], 8, K.o2, 1, .39); b.chh(0, F - 1.7, 18.6, 1.55, 2.5, K.o2, K.o3, 8, 12);
  for (const u of [-W - .3, W + .3]) for (const v of [-F + .3, F - .4]) b.tur(u, v, .95, 15.6, K.o, K.o2, K.o3);
  /* wings and the round towers at their ends */
  for (const s of [-1, 1]) {
    const a = s * W, e = s * 26, [u0, u1] = s > 0 ? [a, e] : [e, a]; for (const [p, q] of [[[u0, 1.5], [u1, 1.5]], [[u1, -6.5], [u0, -6.5]]]) { b.face(p, q, 0, 4.4, 'ocNiche', 4); b.face(p, q, 4.4, 8.4, 'ocArc', 4); b.ledge(p, q, 4.3, 4.6, .25, K.o2); } b.q([u0, 8.4, 1.5], [u1, 8.4, 1.5], [u1, 8.4, -6.5], [u0, 8.4, -6.5], K.roof); b.para(u0, u1, -6.5, 1.5, 8.4, 1.3, 'ocPar', K.o2, 2.6, 5);
    const c = s * 29; b.ring(c, -2.5, 4.7, 0, 4.4, 10, 'ocNiche'); b.ring(c, -2.5, 4.6, 4.4, 8.4, 10, 'ocArc'); b.ring(c, -2.5, 4.5, 8.4, 11.2, 10, 'ocWin'); b.turn(c, -2.5, [[4.7, 4.3], [5, 4.45], [4.7, 4.6]], 10, K.o2, 1); b.turn(c, -2.5, [[4.6, 8.3], [5, 8.5], [4.6, 8.7]], 10, K.o2, 1); b.turn(c, -2.5, [[4.5, 11.1], [5.5, 11.5], [5.5, 12], [4.7, 12.1], [4.6, 11.4], [0, 11.4]], 20, [K.o2, K.o2, K.o, K.o3, K.roof]); for (let i = 0; i < 10; i++) b.bud(c + Math.cos(i * .628) * 5.2, -2.5 + Math.sin(i * .628) * 5.2, 12, .9, K.o2);
    b.sol(s * 3.5, s * (W + 1), vb, -F, 13); b.sol(s * 7.2, s * (W + 1.2), -2, F + .4, 16); b.sol(s * 5.6, s * 7.4, vb, 3.2, 8); b.sol(a, e, -6.5, 1.5, 9.5); b.sol(s * 25, s * 33, -6.4, 1.4, 12); b.sol(s * 26, s * 32, -7, 2, 12);
  }
  for (const [u, v, f] of [[-15.5, F + 5, 1]]) { for (const e of [-1.7, 1.7]) b.turn(u + e, v, [[.07, 0], [.07, 2.9]], 5, K.iron); b.board([u - 2.2, v + .06], [u + 2.2, v + .06], 1.9, 2.8, 'sRumi'); b.blk(u - 2.25, u + 2.25, 1.85, 2.85, v - .04, v + .04, K.iron); }
  return b;
}

/* Naubat Khana across the road from the Bara Imambara; the Imambara itself, its gates and the Asfi mosque are in bara.js */
function ocNaubat() {
  const N = [.309, -.951], n = new OCB(-1627.4, -4548.4, -N[0], -N[1]); ocGate(n, { v0: -11, v1: 0, W: 14, H: 13.6, c: 6.4, s: 5.4, tier: 2.6 }); const e = n.loc(-1526, -4519.5); ocRow(n, [13.5, -2], [e[0], e[1] - 1], 9, 7.4); const w = n.loc(-1645, -4556); if (w[0] < -15) ocRow(n, [w[0], w[1]], [-13.5, -2], 9, 7.4); return n;
}
/* Teele Wali Masjid, white on its mound above the river road */
function ocTeele() {
  const b = new OCB(-1547, -4612, .97, -.24), K = OCK, T = 6; b.turn(0, -4, [[33, 0], [27, 2.2], [23.5, 4.2]], 22, [K.turf2, K.turf]); b.ring(0, -4, 23, 3, T + 1, 22, null, K.w); b.lid(0, -4, 23, T, 22, K.m2); b.turn(0, -4, [[23.1, T + .95], [23.3, T + 1.15], [22.7, T + 1.15]], 22, K.w2, 1);
  b.blk(-14, 14, T, T + 7, -14, -3, K.w, 'whArc', 5.4, K.w2); b.band(-14, 14, -14, -3, T + 6.8, T + 7.2, .35, K.w2); b.para(-14, 14, -14, -3, T + 7, 1.3, 'whUp', K.w2, 3); b.arch([-4.2, -2], [4.2, -2], T, T + 10, 5, 4, 2.8, 1.6, K.w, K.w2, 'whArc', .4); b.fringe(0, -1.9, 2.5, 4, 2.8, .4, T, K.w2, 9); b.blk(-4.2, 4.2, T + 9.9, T + 10, -7, -2, K.w2); for (const t of [-4.2, 4.2]) { b.face(t > 0 ? [t, -2] : [t, -7], t > 0 ? [t, -7] : [t, -2], T, T + 10, null, 1, K.w); b.tur(t, -2, .5, T + 11, K.w, K.w2, K.w); } b.para(-4.2, 4.2, -7, -2, T + 10, 1.1, 'whUp', K.w2, 2.4);
  for (const [u, r] of [[0, 4.2], [-9, 3.3], [9, 3.3]]) { b.turn(u, -9, [[r, T + 7], [r, T + 9.2], [r * 1.1, T + 9.4], [r, T + 9.7]], 18, K.w); b.rib(u, -9, T + 9.6, r, K.w, K.w2, 1, 14); }
  for (const u of [-16.5, 16.5]) { b.turn(u, -3, [[2, T], [1.9, T + 9], [2.5, T + 9.5], [2.5, T + 10.2], [1.55, T + 10.3], [1.4, T + 19], [2, T + 19.5], [2, T + 20.1], [1.25, T + 20.2], [1.15, T + 27], [1.7, T + 27.4], [1.7, T + 27.9]], 10, [K.w, K.w2, K.w2, K.w2, K.w], 1); b.chh(u, -3, T + 27.9, 1.1, 2.3, K.w2, K.w, 8, 12); }
  { const c = b.P(0, 0, -4); OCS.push({ p: Array.from({ length: 22 }, (_, i) => [c[0] + Math.cos(i / 22 * 6.2832) * 31, c[2] + Math.sin(i / 22 * 6.2832) * 31]), h: 6 }); } return b;
}
/* picture gallery: two storeys of red arcades looking over the tank */
function ocGallery() {
  const b = new OCB(-2236.5, -4972.7, -.43, .903), K = OCK; for (const [u, v0, v1, w] of [[22, -36, -8, 5], [12.5, -8, 0, 4.2]]) { b.blk(-u, u, 0, 5, v0, v1, K.red, 'pgLo', w); b.blk(-u, u, 5, 10.4, v0, v1, K.red, 'pgArc', w - .6, K.roof); b.band(-u, u, v0, v1, 4.8, 5.2, .3, K.red2); b.band(-u, u, v0, v1, 10.2, 10.7, .5, K.red2); b.band(-u, u, v0, v1, 10.7, 11.7, .1, K.red); b.sol(-u, u, v0, v1, 11); for (const e of [-u, u]) { b.turn(e, v1, [[.6, 0], [.55, 12], [.8, 12.2], [0, 13.4]], 8, [K.red, K.red2, K.red2], 1); } }
  for (const u of [-9, 0, 9]) { b.blk(u - 3.4, u + 3.4, 10.5, 11.6, -26, -16, K.red, null, 4, K.w); b.tri(b.P(u - 3.4, 11.6, -16), b.P(u + 3.4, 11.6, -16), b.P(u, 13.4, -16), K.w); for (const t of [-1, 1]) b.q([u + t * 3.4, 11.6, -16], [u + t * 3.4, 11.6, -26], [u, 13.4, -26], [u, 13.4, -16], K.w); } return b;
}
/* Satkhanda, the watch tower that stopped at four floors of seven */
function ocSat() {
  const b = new OCB(-2378, -4932, .42, -.907), K = OCK; let y = 0; for (const [r, h, m] of [[12, 9, 1], [9.7, 7.6, 1], [7.5, 6.6, 1], [5.6, 5.2, 1]]) { b.ring(0, 0, r, y, y + h, 8, 'skW', null, .39, m); y += h; b.turn(0, 0, [[r, y - .5], [r + .75, y - .1], [r + .75, y + .15], [r * .7, y + .15]], 8, [K.sk, K.sk2, K.roof], 1, .39); for (let i = 0; i < 8; i++) { const a = .39 + i * .7854; b.turn(Math.cos(a) * r, Math.sin(a) * r, [[.5, y - h], [.45, y - .3]], 6, K.sk2); } }
  b.ring(0, 0, 5.4, y, y + 1.4, 8, 'ocPar', null, .39); b.sol(-11, 11, -4.8, 4.8, 9); b.sol(-4.8, 4.8, -11, 11, 9); b.sol(-8.6, 8.6, -8.6, 8.6, 9); return b;
}
/* ---------- into the world ---------- */
/* the rim of the open paved ground: a low footpath, hanging lamps, a red brick wall with posters, parked bikes */
function ocEdges(N, W, P) {
  const near = (x, z) => onRoad(x, z, 1.5) || [[-1751, -4599, -1778, -4532, 21], [-1728, -4547, -1478, -4468, 8], [-1645, -4556, -1526, -4519, 12]].some(([a, b, c, d, r]) => { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); return Math.hypot(a + (c - a) * t - x, b + (d - b) * t - z) < r; });
  const brick = col('#9c4a38'), cap = col('#d8c7a4'), ad = cols(['#f2ede0', '#1f5fa8', '#d6452f', '#f0c22e', '#2f8a57']); let n = 0;
  for (const [x, z, a, c] of [[-1789, -4539, -.92, -.38], [-1777, -4602, -.92, -.38], [-1744, -4603, .92, .38], [-1700, -4553, .38, -.92], [-1664, -4541, .3, -.95], [-1600, -4522, .3, -.95], [-1545, -4504, .3, -.95]]) LAMPS.push([x, z, a, c, 2]);
  for (const p of LKO0.yard) { let ar = 0; p.forEach((a, i) => { const e = p[(i + 1) % p.length]; ar += a[0] * e[1] - e[0] * a[1]; }); const s = ar > 0 ? 1 : -1; p.forEach((a, i) => {
    const e = p[(i + 1) % p.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]), k = Math.max(1, Math.round(L / 6)), d = L / k, tx = (e[0] - a[0]) / L, tz = (e[1] - a[1]) / L, at2 = (u, o) => [a[0] + tx * u + tz * s * o, a[1] + tz * u - tx * s * o];     // o > 0 lies outside
    for (let j = 0; j < k; j++, n++) { const u = j * d, m = at2(u + d / 2, 1), t = at2(u + d / 2, -1); if (LKO0.open(...m) || near(...m) || near(...at2(u, 1)) || near(...at2(u + d, 1))) continue; const Q = [at2(u, 0), at2(u + d, 0), at2(u + d, 2.4), at2(u, 2.4)], y = .34, H = Q.map(q => [q[0], y, q[1]]);
      N.get(...m).quad([Q[0][0], .1, Q[0][1]], [Q[1][0], .1, Q[1][1]], H[1], H[0], [1, 1, 1], lkKerb(2, n * 3, n * 3 + 3)); W.get(...m).quad(...H, [.94, .86, .78], lkPave(2, n * 2.5, n * 2.5 + 2.5), Q.map(() => [0, 1, 0]));
      const z = -tz * s, x = tx * s; if (n % 4 === 0) { const v = at2(u, .5); LAMPS.push([v[0], v[1], z, x, 2]); }
      const b = P.get(...m), c = at2(u + d / 2, 2.6); if (n % 9 < 7 && !HB.open(...c)) { b.box(c[0], 0, c[1], d / 2, 1.05, .12, tx, tz, brick); b.box(c[0], 1.05, c[1], d / 2, .1, .17, tx, tz, cap); if (n % 3 === 0) { const f = at2(u + d / 2, 2.44), g = ad[n / 3 % 5 | 0]; b.box(f[0], .3, f[1], 1.1, .66, .03, tx, tz, cap); b.box(f[0], .36, f[1], 1.02, .54, .05, tx, tz, g); b.box(f[0], .52, f[1], .7, .1, .07, tx, tz, n % 2 ? ad[0] : brick); } }
      if (n % 7 === 2) for (let q = 0; q < 4; q++) { const v = at2(u + .6 + q * .95, -1.1); spot('moto', v[0], v[1], z, x); } else if (n % 7 === 5) { const v = at2(u + d / 2, -1.3); spot(n % 2 ? 'cart' : 'erick', v[0], v[1], tx, tz); } }
  }); }
}
/* tonga: a brown horse between the shafts of a two-wheeled cart, waiting for a fare */
function ocTonga(w, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, y, v) => [x + c * u - s * v, y, z + s * u + c * v], T = (a, b, r, k, n = 7, r2 = r) => w.tube(P(...a), P(...b), r, k, n, r2), X = (u, y, v, a, h, b, k) => { const p = P(u, 0, v); w.box(p[0], y, p[2], a, h, b, c, s, k); };
  const h = col('#7a4526'), dk = col('#2b1c14'), wd = col('#7b4a24'), red = col('#b0322b'), br = col('#d9a93a'), cr = col('#efe3c8');
  const AN = typeof ANIMALS !== 'undefined' && ANIMALS.on; if (AN) { ANIMALS.tonga(x, z, yaw); return; } /* animals.js draws horse, harness, cart and driver */
  if (!AN) { T([.8, 1.18, 0], [1.5, 1.2, 0], .34, h, 10, .3); T([1.5, 1.2, 0], [2.25, 1.24, 0], .3, h, 10, .33); T([.62, 1.16, 0], [.8, 1.18, 0], .2, h, 10, .34); T([2.2, 1.35, 0], [2.72, 1.98, 0], .23, h, 8, .13); T([2.66, 2.04, 0], [3.16, 1.72, 0], .15, h, 8, .08); T([2.1, 1.62, 0], [2.6, 2.14, 0], .06, dk, 5, .05); T([.62, 1.3, 0], [.4, .62, 0], .07, dk, 6, .03); }
  for (const t of [-1, 1]) { if (!AN) for (const [u, k] of [[.85, -.12], [2.15, .06]]) { T([u, 1.05, t * .17], [u + k * .5, .56, t * .17], .11, h, 7, .06); T([u + k * .5, .56, t * .17], [u + k * .2, .1, t * .17], .055, h, 6, .045); T([u + k * .2, 0, t * .17], [u + k * .2, .12, t * .17], .075, dk, 6, .055); } if (!AN) T([2.62, 2.1, t * .07], [2.6, 2.3, t * .1], .045, h, 5, .01); T([-.5, .98, t * .52], [2.3, 1.12, t * .42], .035, wd, 5); }
  if (!AN) { T([2.2, .95, 0], [2.12, 1.6, 0], .345, red, 10, .27); T([1.4, .86, 0], [1.44, .87, 0], .33, br, 10); }
  X(-1.2, .92, 0, .8, .1, .62, wd); X(-1.2, 1.02, 0, .12, .42, .6, red); X(-.75, 1.02, 0, .3, .26, .56, red); X(-1.66, 1.02, 0, .3, .26, .56, red); for (const t of [-1, 1]) { X(-1.2, 1.02, t * .62, .8, .22, .03, br); for (const u of [-1.95, -.5]) T([u, 1, t * .58], [u, 2.25, t * .58], .025, wd, 5); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 3.1416, b = (i + 1) / 6 * 3.1416, q = (a, u) => P(u, 2.22 + Math.sin(a) * .3, Math.cos(a) * .66); w.quad(q(a, -2.05), q(b, -2.05), q(b, -.4), q(a, -.4), i & 1 ? cr : red); }
  for (const t of [-1, 1]) { const v = t * .76, R = .62, e = i => i / 14 * 6.2832; for (let i = 0; i < 14; i++) { const a = e(i), b = e(i + 1), q = (a, r) => [-1.2 + Math.cos(a) * r, .64 + Math.sin(a) * r, v]; T(q(a, R), q(b, R), .035, wd, 5); if (i % 2 === 0) T(q(a, .06), q(a, R), .02, br, 4); } T([-1.2, .64, v - .06], [-1.2, .64, v + .06], .09, br, 7); }
  { const p = P(-.62, 0, 0); torso(w, [p[0], 1.28, p[2]], col('#e9e4d6'), SKIN[0], true); w.tube([p[0], 1.98, p[2]], [p[0], 2.2, p[2]], .12, SKIN[0], 7, .1); w.tube([p[0], 2.14, p[2]], [p[0], 2.24, p[2]], .14, cr, 7, .11); }
}
function buildOldCity(put, lit, plain) {
  if (!LKO0) return; for (const [k, L] of SPOTS) SPOTS.set(k, L.filter(s => ![[-1766, -4567, 32], [-2428, -4901, 26], [-1635, -4532, 16], [-2511, -4920, 18]].some(q => (s.x - q[0]) ** 2 + (s.z - q[1]) ** 2 < q[2] ** 2)));      // nothing parked in a gateway
  const w = new B(); STREET.splice(0, STREET.length, ...STREET.filter(q => !q[2] || !ocOpen(q[0], q[1])));
  put('Rumi Darwaza', ocRumi(), lit); put('Naubat Khana', ocNaubat(), lit); for (let i = 0; i < 1489; i++) rnd(); /* the old Bara Imambara's and Asfi mosque's draws; the new ones are in bara.js */ put('Teele Wali Masjid', ocTeele(), lit); put('Husainabad clock tower', hbOwn(hbTower, 76), lit); put('Ghanta Ghar tank', hbOwn(hbTank, 0), plain || lit); put('Picture gallery', ocGallery(), lit); put('Satkhanda', ocSat(), lit); for (let i = 0; i < 586; i++) rnd(); /* the old Chhota Imambara's draws; the new one is in chhota.js */ upward(w); add(surface, w, CM.water);
  /* paving of setts round the gate, before the Imambara and beside the tank; courts and lawns inside */
  const s = new B(), pv = new B(), gr = new B(), st = LKO0.stone, P = (b, p, y, k) => poly(b, p.flat(), y, k); CM.sett2 = CM.sett.clone(); CM.sett2.onBeforeCompile = CM.sett.onBeforeCompile; CM.sett2.customProgramCacheKey = CM.sett.customProgramCacheKey; CM.sett2.polygonOffsetFactor = -3.6; CM.sett2.polygonOffsetUnits = -14;
  for (const p of LKO0.yard) P(s, p, .17, st); polyH(s, [[-2120, -4748], [-2300, -4836], [-2348, -4860], [-2352, -4960], [-2300, -5000], [-2200, -5018], [-2140, -4960], [-2130, -4860]].flat(), LKO0.tank, .15, st);
  /* the Imambara's courts: lawns under trees, a stone ring round the first, a straight pink path to the hall */
  const pa = new B(), pink = col('#a3897a'), grey = col('#93897a'); P(gr, [[-1480, -4470], [-1637, -4520], [-1728, -4546], [-1752, -4550], [-1768, -4530], [-1804, -4523], [-1802, -4432], [-1789, -4326], [-1776, -4240], [-1682, -4216], [-1656, -4264], [-1600, -4295], [-1489, -4362], [-1461, -4453]], .05, col('#64793f'));
  for (let i = 0; i < 18; i++) for (const t of [-1, 1]) SHRUBS.push(CI.P(t * 7.6, 40 + i * 4.15));      // along the Chhota Imambara's tank (chhota.js)
  { let n = 0; for (const [v0, v1] of [[26, 68], [78, 122]]) for (const t of [-1, 1]) { for (let v = v0; v <= v1; v += 2.6) n += 2; for (let u = 9; u < 35; u += 2.6) n += 2; }
    for (let i = 0; i < n; i++) { const t = i % 2 ? 1 : -1, k = (i >> 1) / (n >> 1); SHRUBS.push(BI.P(t * (k < .72 ? 48.8 : 47 - (k - .72) * 100), k < .72 ? 156 + k / .72 * 78 : 235.6)); } for (let i = 0; i < 60; i++) SHRUBS.push([-1649 + Math.cos(i / 60 * 6.2832) * 24.5, -4477 + Math.sin(i / 60 * 6.2832) * 24.5]); }      // borders of the Imambara's first court (bara.js)
  /* royal palms by the monuments; horse carts waiting before the gate */
  { for (const t of [-1, 1]) for (let i = 0; i < 8; i++) PALMS.push(BI.P(t * (44 - (i % 2) * 4), 160 + i * 10.4)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3; PALMS.push([-1649 + Math.cos(a) * 36, -4477 + Math.sin(a) * 36]); } for (const u of [-24, -18, -12, 12, 18, 24]) { const p = new OCB(-2236.5, -4972.7, -.43, .903).P(u, 0, 5); PALMS.push([p[0], p[2]]); } for (const p of [[-1822, -4541], [-1812, -4533], [-1840, -4562], [-1801, -4640], [-1786, -4643], [-1734, -4640], [-1722, -4634]]) PALMS.push(p); }
  { const t = new B(); for (const [x, z, a] of [[-1812, -4551, -.9], [-1818, -4557, -.95], [-1824, -4563, -.85], [-1716, -4551, .35], [-1728, -4621, 2.7], [-1660, -4538, .3], [-1890, -4619, .45], [-2140, -4748, .5]]) { ocTonga(t, x, z, a); OCS.push([x + Math.cos(a) * .6, z + Math.sin(a) * .6, Math.cos(a), Math.sin(a), 2.5, .75, 1.6]); } add(surface, t, MAT.solid, { cast: 1, recv: 1, far: .5 }); }
  upward(pa); add(surface, pa, CM.dirt, { recv: 1 }); upward(s); upward(pv); upward(gr); { const m = CM.dirt.clone(); m.onBeforeCompile = CM.dirt.onBeforeCompile; m.customProgramCacheKey = CM.dirt.customProgramCacheKey; m.polygonOffset = false; add(surface, pv, m, { recv: 1 }); } add(surface, s, CM.sett2, { recv: 1 }); add(surface, gr, CM.grass, { recv: 1 }); if (typeof buildChowk === 'function') buildChowk(put, lit); buildHusain(put, lit);
}
function oldSolids() { for (const o of OCS) o.p ? solidPoly(o.p, o.h) : solidBox(...o); }
