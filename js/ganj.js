/* Hazratganj market: both sides of Mahatma Gandhi Road from the crossing north-west.  Ivory terraces with deep round
   arches, black shop boards, iron railings, gold-disc lamps, benches and a clock tower, after photos of the place.
   lkFront (lucknow.js) hands the street fronts over to gjFront; gaps in the map between them are filled with terraces.
   Uses its own random numbers, so nothing elsewhere in the city moves.  Load after chowk.js.  Every shop name is made up. */
'use strict';
let gjS = 1810; const gr = () => (gjS = gjS * 16807 % 2147483647) / 2147483647, gpick = a => a[gr() * a.length | 0];
const GJ = { sides: null, box: [], zeb: [], S: null, X: null, Q: null, F: null, last: [] };
const GJC = { wall: cols(['#f8f2e2', '#f3ebd6', '#fbf7ec', '#efe7d2']), trim: col('#fffdf6'), dim: col('#cfc6b2'), dark: col('#1b1c1e'), iron: col('#2b2622'), bronze: col('#6b5230'), gold: col('#d6a93c'), awn: cols(['#23479c', '#23479c', '#7d1f26', '#1f4a3a', '#e9e2d0']), stone: col('#c99f86'), red: col('#b8211d'), leaf: col('#4b7a3a'), clay: col('#8f4a30'), cloth: cols(['#d8317a', '#1f8a8c', '#f3efe2', '#e7c6d4', '#2a63b0', '#ee6a2c', '#f0c23a', '#222831', '#8fb8d8']), wood: col('#5d3f28') };
const GJB = [['The Ganj Emporium', 'चिकन · सिल्क'], ['Nafees & Sons', 'TAILORS SINCE 1932'], ['Kothi Jewellers', 'गहने'], ['Coffee Kothi', 'कॉफ़ी हाउस'], ['Awadh Book Depot', 'किताबें'], ['Shaan Opticals', 'चश्मे'], ['Gulmohar Sarees', 'साड़ी · लहंगा'], ['Royal Boot House', 'जूते'], ['Tehzeeb Studio', 'FASHION FOR ALL'], ['Moti Chaat', 'टोकरी चाट'], ['Gomti Watch Co.', 'घड़ियाँ'], ['Nawab Leather', 'BAGS & BELTS'], ['Begum Boutique', 'DESIGNER WEAR'], ['Sham-e-Ganj Bakery', 'केक · पेस्ट्री'], ['Dilkash Sports', 'खेल का सामान'], ['Lucknowi Threads', 'चिकनकारी']];
const gjSheet = night => canvas(2048, 1024, g => {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, R = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77); g.textAlign = 'center'; g.textBaseline = 'middle';
  GJB.forEach(([a, b], i) => { const x = i % 4 * 512, y = (i >> 2) * 96, [bg, fg, sub] = [['#141416', '#f6f1e2', '#cdbb86'], ['#141416', '#e4c469', '#f6f1e2'], ['#1a1718', '#ffffff', '#d9d3c4'], ['#141416', '#f6f1e2', '#cdbb86'], ['#3a1216', '#f0d79a', '#f6f1e2'], ['#10231d', '#efe3bd', '#cdbb86']][[0, 1, 2, 0, 5, 2, 1, 3, 2, 4, 0, 1, 2, 4, 0, 1][i]]; box(x, y, 512, 96, bg); g.strokeStyle = sub; g.lineWidth = 3; g.strokeRect(x + 7, y + 7, 498, 82); g.fillStyle = fg; g.font = '700 47px Georgia,serif'; g.fillText(a, x + 256, y + 38, 470); g.fillStyle = sub; g.font = `600 22px ${HF}`; g.fillText(b, x + 256, y + 74, 460); });
  const Y = 384;                                          /* cells 256 x 320 */
  const glass = (x, y, w, h, lit) => { const l = g.createLinearGradient(x, y, x, y + h); if (night) { l.addColorStop(0, lit ? '#ffdf9a' : '#000'); l.addColorStop(1, lit ? '#d99a48' : '#000'); } else { l.addColorStop(0, '#2c3a42'); l.addColorStop(1, '#11181c'); } g.fillStyle = l; g.fillRect(x, y, w, h); };
  [['#5a3a26', 1], ['#39463c', 0]].forEach(([c, lit], i) => { const x = i * 256; if (!night) box(x, Y, 256, 320, '#5e5344'); glass(x + 20, Y + 8, 216, 304, lit); if (!night) { for (const e of [20, 172]) { box(x + e, Y + 104, 64, 208, c); for (let j = 0; j < 15; j++) box(x + e + 7, Y + 112 + j * 13, 50, 4, 'rgba(0,0,0,.4)'); } box(x + 20, Y + 96, 216, 9, c); for (const a of [.6, 1.1, 1.57, 2.04, 2.54]) { g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 128, Y + 98); g.lineTo(x + 128 + Math.cos(a) * 130, Y + 98 - Math.sin(a) * 92); g.stroke(); } box(x + 125, Y + 104, 6, 208, c); } });
  { const x = 512, l = g.createLinearGradient(0, Y, 0, Y + 320); if (night) { l.addColorStop(0, '#5b3a18'); l.addColorStop(1, '#1d1107'); } else { l.addColorStop(0, '#2b241c'); l.addColorStop(.45, '#6d6150'); l.addColorStop(1, '#8b7d66'); } g.fillStyle = l; g.fillRect(x, Y, 256, 320); if (!night) box(x + 74, Y + 96, 108, 224, '#efe5cd'); if (!night) box(x + 84, Y + 106, 88, 214, '#4b3322'); glass(x + 92, Y + 116, 34, 130, 1); glass(x + 130, Y + 116, 34, 130, 1); if (night) { box(x + 122, Y + 40, 12, 20, '#fff2cc'); } else { box(x + 126, Y, 3, 40, '#111'); box(x + 116, Y + 40, 24, 20, '#e8dcb8'); } }
  { const x = 768; if (!night) box(x, Y, 256, 320, '#d8cfbb'); glass(x + 10, Y + 60, 236, 200, 1); if (!night) { for (let i = 1; i < 4; i++) box(x + 10 + i * 59 - 3, Y + 60, 6, 200, '#efe9da'); box(x + 10, Y + 150, 236, 5, '#efe9da'); box(x, Y + 48, 256, 12, '#fffdf6'); box(x, Y + 260, 256, 10, '#fffdf6'); } }
  { const x = 1024 + 128, y = Y + 128; g.fillStyle = night ? '#ffeec2' : '#f7f2e4'; g.beginPath(); g.arc(x, y, 118, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#2a2320'; g.stroke(); g.fillStyle = '#1b1715'; g.font = '700 30px Georgia,serif'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i / 6 * Math.PI; g.fillText(t, x + Math.sin(a) * 90, y - Math.cos(a) * 90); }); g.lineCap = 'round'; for (const [a, l, w] of [[5.35, 52, 11], [.98, 82, 7]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); } }
  if (!night) {
    { const x = 1280, C = '#3a332d'; box(x, Y, 256, 13, C); box(x, Y + 40, 256, 8, C); box(x, Y + 270, 256, 11, C); for (let i = 0; i < 8; i++) box(x + i * 32 + 13, Y + 40, 6, 280, C); g.strokeStyle = C; g.lineWidth = 7; for (let i = 0; i < 4; i++) { const cx = x + 32 + i * 64; g.beginPath(); g.arc(cx, Y + 150, 25, 0, 7); g.stroke(); g.beginPath(); g.moveTo(cx - 28, Y + 60); g.quadraticCurveTo(cx, Y + 130, cx + 28, Y + 60); g.moveTo(cx - 28, Y + 250); g.quadraticCurveTo(cx, Y + 170, cx + 28, Y + 250); g.stroke(); } for (let i = 0; i < 8; i++) { g.fillStyle = C; g.beginPath(); g.arc(x + i * 32 + 16, Y + 26, 9, 0, 7); g.fill(); } }
    { const x = 1536; box(x, Y, 256, 320, '#8d482d'); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const cx = x + 24 + i * 42, cy = Y + 22 + j * 40; g.fillStyle = '#4d2010'; for (let e = 0; e < 4; e++) { const a = e * 1.571 + .785; g.beginPath(); g.ellipse(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 8, 4.5, a, 0, 7); g.fill(); } } g.strokeStyle = '#c8754c'; g.lineWidth = 9; g.strokeRect(x + 5, Y + 5, 246, 310); }
    { const x = 1792; for (const y of [Y, Y + 262]) box(x, y, 256, 44, '#fffdf6'); for (let i = 0; i < 6; i++) { const cx = x + 21 + i * 42.7; g.fillStyle = '#f7f0de'; g.beginPath(); g.moveTo(cx - 8, Y + 44); g.quadraticCurveTo(cx - 5, Y + 110, cx - 14, Y + 180); g.quadraticCurveTo(cx - 14, Y + 240, cx - 8, Y + 262); g.lineTo(cx + 8, Y + 262); g.quadraticCurveTo(cx + 14, Y + 240, cx + 14, Y + 180); g.quadraticCurveTo(cx + 5, Y + 110, cx + 8, Y + 44); g.fill(); } box(x, Y + 300, 256, 20, '#fffdf6'); }
  }
  const Z = 704; box(0, Z, 1024, 200, '#141416'); g.strokeStyle = '#d6a93c'; g.lineWidth = 8; g.strokeRect(14, Z + 14, 996, 172); g.fillStyle = '#f0d58a'; g.font = `800 92px ${HF}`; g.fillText('हज़रतगंज', 290, Z + 104, 480); g.fillStyle = '#f7f1e0'; g.font = '700 84px Georgia,serif'; g.fillText('HAZRATGANJ', 740, Z + 104, 480);
  if (!night) { const x = 1024; for (let i = 0; i < 8; i++) { box(x + i * 64 + 8, Z, 8, 200, '#c9982a'); } box(x, Z + 24, 512, 12, '#d8a322'); box(x, Z + 150, 512, 12, '#d8a322'); for (let i = 0; i < 8; i++) { g.fillStyle = '#c22a20'; g.beginPath(); g.arc(x + i * 64 + 44, Z + 92, 17, 0, 7); g.fill(); g.strokeStyle = '#d8a322'; g.lineWidth = 7; g.stroke(); } }
  { box(1536, Z, 128, 320, '#141416'); g.save(); g.translate(1600, Z + 160); g.fillStyle = '#fff4d2'; g.font = '800 44px Georgia,serif'; [...'CINEMA'].forEach((c, i) => g.fillText(c, 0, -128 + i * 51)); g.restore(); }
});
const gjU = (x, y, w, h) => [(x + 1.5) / 2048, 1 - (y + h - 1.5) / 1024, (x + w - 1.5) / 2048, 1 - (y + 1.5) / 1024], gjCell = i => gjU(i * 256, 384, 256, i === 4 ? 256 : 320), gjBoard = i => gjU(i % 4 * 512, (i >> 2) * 96, 512, 96);

/* the two kerb lines: at(s, o) with o metres out from the middle of that carriageway towards the shops */
function gjSides() {
  if (GJ.sides) return GJ.sides; GJ.sides = []; const had = new Set(lkCell.keys());      // district() remembers its first answer for a cell: ask without leaving a trace, or houses change elsewhere
  D.roads.forEach((r, id) => {
    const a = r[2]; if (!(Math.hypot(a[0] - 1605.7, a[1] + 1856.2) < 1 && a.length > 20 || Math.hypot(a[0] - 617, a[1] + 2781.2) < 1 && a.length > 20)) return;
    const p = pts(a), cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const at3 = (s, o) => { let i = 0; while (i < p.length - 2 && cum[i + 1] < s) i++; const l = cum[i + 1] - cum[i], f = (s - cum[i]) / l, tx = (p[i + 1][0] - p[i][0]) / l, tz = (p[i + 1][1] - p[i][1]) / l; return [p[i][0] + tx * l * f + tz * o, p[i][1] + tz * l * f - tx * o, tx, tz]; };
    const S = []; for (let s = 18; s < cum[cum.length - 1] - 4; s += 2) { const q = at3(s, 5); if (district(q[0], q[1]) === 'ganj') S.push(s); } GJ.sides.push({ id, at: at3, s0: S[0], s1: S[S.length - 1], w: r[0] });
  });
  for (const k of [...lkCell.keys()]) if (!had.has(k)) lkCell.delete(k);
  GJ.pt = []; for (const e of GJ.sides) for (let s = e.s0; s <= e.s1; s += 4) GJ.pt.push(e.at(s, 0)); return GJ.sides;
}
const gjNear = (x, z, r) => { if (x < 900 || x > 1700 || z > -1750 || z < -2560) return null; gjSides(); let b = null, d = r * r; for (const p of GJ.pt) { const e = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (e < d) { d = e; b = p; } } return b; };
/* does this street front belong to the market? */
function gjOn(o) { if (o.d !== 'ganj' || o.plain) return false; const x = (o.A[0] + o.C[0]) / 2, z = (o.A[1] + o.C[1]) / 2, q = gjNear(x, z, 30); return !!q && Math.abs(-q[3] * o.n[0] + q[2] * o.n[1]) > .8 && (q[0] - x) * o.n[0] + (q[1] - z) * o.n[1] > 0; }
/* ground taken by the added terraces: no trees there */
const gjHit = (x, z, r) => GJ.box.some(([bx, bz, tx, tz, a, b]) => Math.abs((x - bx) * tx + (z - bz) * tz) < a + r && Math.abs((x - bx) * tz - (z - bz) * tx) < b + r);
function gjBoardNo() { let i, t = 0; do i = gr() * 16 | 0; while (GJ.last.includes(i) && t++ < 20); GJ.last.push(i); if (GJ.last.length > 7) GJ.last.shift(); return i; }

/* walls of the market's houses that do not face the street: the yellow of the shared sheet turned to ivory */
const gjTint = (x, z, k) => gjNear(x, z, 62) ? [1.02, 1.1, 1.42] : k;

/* one street front: arcade with shops, a tall arched storey, cornice and parapet; plain storeys above if the house is higher */
function gjFront(o) {
  if (!GJ.S) { GJ.S = new Grid(110); GJ.X = new Grid(110); GJ.Q = new Grid(110); GJ.F = new Grid(200); GJ.R = new Grid(200); GJ.N = new Grid(80); }
  const { A, C, n: [nx, nz], h, id = -1 } = o, L = Math.hypot(C[0] - A[0], C[1] - A[1]), ux = (C[0] - A[0]) / L, uz = (C[1] - A[1]) / L, K = GJC, one = [1, 1, 1], m0 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
  const P = (t, q, y) => [A[0] + ux * t + nx * q, y, A[1] + uz * t + nz * q], E = t => GJ.S.get(A[0] + ux * t, A[1] + uz * t), N = t => GJ.N.get(A[0] + ux * t, A[1] + uz * t), Q = t => GJ.Q.get(A[0] + ux * t, A[1] + uz * t), XX = t => GJ.X.get(A[0] + ux * t, A[1] + uz * t);
  const face = (b, a, c, q, y0, y1, [u0, v0, u1, v1], k = one) => b.quad(P(a, q, y0), P(c, q, y0), P(c, q, y1), P(a, q, y1), k, [u0, v0, u1, v0, u1, v1, u0, v1]), bx = (b, t, q, y, a, hh, w, k) => { const p = P(t, q, 0); b.box(p[0], y, p[2], a, hh, w, ux, uz, k); };
  const free = (a, c, q) => { for (let i = 0; i <= 4; i++) { const p = P(lerp(a, c, i / 4), q, 0); if (onRoad(p[0], p[2], 1.9) || lkHouse(p[0], p[2], .1, id) || inRampFast(p[0], p[2]) || !lkClear(p[0], p[2])) return false; } return true; };
  const ns = Math.max(1, Math.round(L / 21)), sl = L / ns, G = 3.9, U = 8.05;
  for (let g = 0; g < ns; g++) {
    const a0 = g * sl, a1 = a0 + sl, mid = (a0 + a1) / 2, style = sl < 7 ? 1 : [0, 1, 0, 2, 0, 1][(GJ.n = (GJ.n | 0) + 1) % 6], k = gpick(K.wall), nb = Math.max(1, Math.round(sl / 3.9)), w = sl / nb, deep = sl > 7 && style !== 2 && free(a0, a1, 3), dp = deep ? 2.05 : .42, f0 = .42;
    /* false front above a low house */
    if (h < U + .1) bx(GJ.R.get(...m0), mid, .02, h - .1, sl / 2, U + .1 - h, .36, k);
    for (let i = 0; i < nb; i++) {
      const a = a0 + i * w, c = a + w, m = a + w / 2, si = gjBoardNo(), e = E(m), q = Q(m), nn = N(m), shut = gr() < .07;
      face(XX(m), a, c, .02, 0, 2.95, LKC.front(shut ? 16 : [2, 14, 7, 12, 13, 5, 2, 9, 3, 14, 7, 14, 2, 12, 5, 2][si]), deep ? [.84, .82, .78] : one); face(XX(m), a, c, .02, 2.95, G, LKW0, [.3, .27, .23]);
      /* low arch over each shop, board above */
      const r = w / 2 - .27, sp = 2.35; let p = [m - r, sp]; for (let j = 1; j <= 8; j++) { const t = Math.PI * (1 - j / 8), z = [m + Math.cos(t) * r, sp + Math.sin(t) * .6]; e.quad(P(p[0], dp, p[1]), P(z[0], dp, z[1]), P(z[0], dp, G), P(p[0], dp, G), k); e.quad(P(p[0], dp, p[1]), P(z[0], dp, z[1]), P(z[0], dp - .35, z[1]), P(p[0], dp - .35, p[1]), K.dim); p = z; }
      bx(e, m, dp + .05, 3, w * .43, .66, .06, K.dark); face(q, m - w * .43, m + w * .43, dp + .12, 3, 3.66, gjBoard(si));
      if (!deep && gr() < .2) { const kk = gpick(K.awn); for (let j = 0; j < 4; j++) { const x0 = m - r + j * r / 2, x1 = x0 + r / 2; e.quad(P(x0, .5, 2.92), P(x1, .5, 2.92), P(x1, 1.45, 2.4), P(x0, 1.45, 2.4), kk); e.quad(P(x0, 1.45, 2.18), P(x1, 1.45, 2.18), P(x1, 1.45, 2.4), P(x0, 1.45, 2.4), j % 2 ? K.trim : kk); } }
      /* the storey above */
      if (style === 0) {
        const R1 = Math.min(w / 2 - .42, 1.6), s1 = G + 1.95, top = U; face(q, m - R1, m + R1, .03, G, s1 + R1, gjCell(gr() < .75 ? 2 : 0)); let v = [m - R1, s1]; for (const [x0, x1] of [[a, m - R1], [m + R1, c]]) e.quad(P(x0, f0, G), P(x1, f0, G), P(x1, f0, top), P(x0, f0, top), k);
        e.quad(P(m - R1, 0, G), P(m - R1, f0, G), P(m - R1, f0, s1), P(m - R1, 0, s1), K.dim); e.quad(P(m + R1, f0, G), P(m + R1, 0, G), P(m + R1, 0, s1), P(m + R1, f0, s1), K.dim); let v2 = [m - R1 - .2, s1];
        for (let j = 1; j <= 10; j++) { const t = Math.PI * (1 - j / 10), z = [m + Math.cos(t) * R1, s1 + Math.sin(t) * R1], z2 = [m + Math.cos(t) * (R1 + .2), s1 + Math.sin(t) * (R1 + .2)]; e.quad(P(v[0], f0, v[1]), P(z[0], f0, z[1]), P(z[0], f0, top), P(v[0], f0, top), k); e.quad(P(v[0], f0, v[1]), P(z[0], f0, z[1]), P(z[0], .02, z[1]), P(v[0], .02, v[1]), K.dim); nn.quad(P(v[0], f0 + .07, v[1]), P(z[0], f0 + .07, z[1]), P(z2[0], f0 + .07, z2[1]), P(v2[0], f0 + .07, v2[1]), K.trim); v = z; v2 = z2; }
        bx(nn, m, f0 + .06, s1 + R1 - .06, .13, .4, .1, K.trim); if (!deep) face(q, m - R1, m + R1, f0 - .06, G, G + .95, gjCell(7)); for (const s of [-1, 1]) bx(nn, m + s * (R1 + .12), f0 + .04, s1 - .14, .22, .14, .1, K.trim);
      } else if (style === 1) {
        e.quad(P(a, f0, G), P(c, f0, G), P(c, f0, U), P(a, f0, U), k); const hw = Math.min(.85, w / 2 - .45); face(q, m - hw, m + hw, f0 + .02, G + .3, G + 3.05, gjCell(gr() < .6 ? 0 : 1)); for (const s of [-1, 1]) bx(nn, m + s * (hw + .1), f0 + .05, G + .3, .1, 2.8, .07, K.trim); bx(nn, m, f0 + .12, G + 3.05, hw + .36, .16, .2, K.trim); bx(nn, m, f0 + .08, G + 3.21, hw + .1, .14, .12, K.trim);
        if (!deep) { bx(nn, m, f0 + .3, G + .1, hw + .3, .12, .32, K.trim); face(q, m - hw - .25, m + hw + .25, f0 + .58, G + .22, G + 1.05, gjCell(5)); for (const s of [-1, 1]) bx(nn, m + s * (hw + .26), f0 + .3, G + .98, .03, .06, .3, K.iron); }
      } else { e.quad(P(a, f0, G), P(c, f0, G), P(c, f0, U), P(a, f0, U), k); face(q, a, c, f0 + .02, G + .45, G + 3.3, gjCell(3)); bx(nn, m, f0 + .22, G + 2.85, w / 2, .1, .24, K.trim); }
      if (deep) face(q, a, c, dp - .06, G + .16, G + 1.02, gjCell(7));
      /* clothes on a rail, out on the footpath */
      if (!deep && gr() < .1 && free(m - 1, m + 1, 2.2)) { const y = 1.5; for (const s of [-.9, .9]) bx(nn, m + s, 1.6, 0, .02, y, .02, K.iron); bx(nn, m, 1.6, y - .03, .92, .03, .02, K.iron); for (let j = 0; j < 12; j++) { const t = m - .82 + j * .15, kk = gpick(K.cloth), d = .6 + gr() * .25; bx(nn, t, 1.6, y - .06 - d, .035, d, .22, kk); } }
    }
    for (let i = 0; i <= nb; i++) {                       /* pillars below, paired pilasters above */
      const t = clamp(a0 + i * w, a0 + .24, a1 - .24), b = N(t); bx(E(t), t, dp - .14, 0, .23, G, .18, K.trim); bx(b, t, dp - .13, 0, .29, .34, .24, K.dim); bx(b, t, dp - .13, 2.3, .29, .13, .24, K.trim); if (deep) { const p = P(t, dp - .14, 0); OCS.push([p[0], p[2], ux, uz, .23, .18, G]); }
      if (style !== 2) for (const s of [-.13, .13]) { bx(b, t + s, f0 + .05, G + .25, .085, U - G - .55, .09, K.trim); bx(b, t + s, f0 + .06, U - .34, .125, .16, .13, K.trim); }
    }
    const rr = GJ.R.get(...m0), e = E(mid); if (deep) { bx(rr, mid, dp / 2, G - .12, sl / 2, .26, dp / 2 + .1, K.trim); bx(e, mid, dp - .06, G + 1, sl / 2, .09, .11, K.trim); for (const t of [a0 + .1, a1 - .1]) bx(e, t, dp / 2 + .2, G + .1, .09, .95, dp / 2 - .2, K.trim); XX(mid).quad(P(a0, .1, .09), P(a1, .1, .09), P(a1, dp, .09), P(a0, dp, .09), [.6, .5, .43], [LKW0[0], LKW0[1], LKW0[2], LKW0[1], LKW0[2], LKW0[3], LKW0[0], LKW0[3]]); } else bx(e, mid, f0 + .12, G - .12, sl / 2, .24, .2, K.trim);
    bx(rr, mid, f0 + .14, U, sl / 2 + .02, .16, .3, K.trim); bx(rr, mid, f0 + .24, U + .16, sl / 2 + .02, .14, .42, K.trim); for (let t = a0 + .4; t < a1 - .2; t += .8) bx(N(t), t, f0 + .14, U - .16, .1, .16, .13, K.trim);
    if (h > 9.9) {                                        /* a mapped building with more floors: plain storeys, set in the same colours */
      const fl = Math.max(1, Math.round((h - U - .3) / 3.3)), fh = (h - U - .3) / fl; e.quad(P(a0, .1, U + .3), P(a1, .1, U + .3), P(a1, .1, h), P(a0, .1, h), k); for (let f = 0; f < fl; f++) { const y = U + .3 + f * fh; for (let i = 0; i < nb; i++) { const m = a0 + (i + .5) * w; face(Q(m), m - .7, m + .7, .13, y + .6, y + Math.min(2.7, fh - .4), gjCell(1)); bx(N(m), m, .2, y + Math.min(2.7, fh - .4), .95, .12, .16, K.trim); } if (f) bx(e, mid, .12, y - .08, sl / 2, .16, .12, K.trim); }
      bx(rr, mid, .12, h - .05, sl / 2, .28, .34, K.trim);
    }
    const ph = Math.max(h > 9.9 ? h + .23 : 0, U + .3), pq = h > 9.9 ? .1 : f0 - .04; for (let i = 0; i < nb; i++) face(Q(a0 + i * w), a0 + i * w, a0 + i * w + w, pq, ph, ph + .85, gjCell(7)); bx(rr, mid, pq, ph + .82, sl / 2, .1, .13, K.trim); for (let i = 0; i <= nb; i += 2) { const t = clamp(a0 + i * w, a0 + .2, a1 - .2); bx(rr, t, pq, ph, .19, 1.12, .19, K.trim); const p = P(t, pq, 0); N(t).tube([p[0], ph + 1.12, p[2]], [p[0], ph + 1.5, p[2]], .1, K.trim, 7, .2); }
    if (style === 0 && sl > 11) {                         /* curved gable in the middle */
      const g = Math.min(3.2, sl * .2); let v = [mid - g, 0]; for (let j = 1; j <= 10; j++) { const t = Math.PI * (1 - j / 10), z = [mid + Math.cos(t) * g, Math.sin(t) * 1.7]; for (const s of [1, -1]) { const [p, r] = s > 0 ? [v, z] : [z, v]; rr.quad(P(p[0], pq + s * .16, ph), P(r[0], pq + s * .16, ph), P(r[0], pq + s * .16, ph + .3 + r[1]), P(p[0], pq + s * .16, ph + .3 + p[1]), k); } rr.quad(P(v[0], pq + .3, ph + .3 + v[1]), P(z[0], pq + .3, ph + .3 + z[1]), P(z[0], pq - .2, ph + .42 + z[1]), P(v[0], pq - .2, ph + .42 + v[1]), K.trim); e.quad(P(v[0], pq + .3, ph + .1 + v[1]), P(z[0], pq + .3, ph + .1 + z[1]), P(z[0], pq + .3, ph + .34 + z[1]), P(v[0], pq + .3, ph + .34 + v[1]), K.trim); v = z; }
    }
    if (style === 2 && sl > 9 && !GJ.cine) { const t = a0 + .9; bx(e, t, .75, G + .4, .1, 7, .62, K.dark); for (const s of [1, -1]) { const u = gjU(1536, 704, 128, 320), a = P(t + s * .12, s > 0 ? 1.35 : .15, 0), c = P(t + s * .12, s > 0 ? .15 : 1.35, 0); Q(t).quad([a[0], G + .5, a[2]], [c[0], G + .5, c[2]], [c[0], G + 7.3, c[2]], [a[0], G + 7.3, a[2]], one, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); } GJ.cine = 1; }
  }
}

/* what the map leaves empty, and everything on the footpath */
function buildGanj() {
  const K = GJC, one = [1, 1, 1], sides = gjSides(); if (!sides.length) return; if (!GJ.S) return;
  const blds = D.blds.map(q => pts(q[0])).filter(p => p.some(q => gjNear(q[0], q[1], 90))), inP = (L, x, z) => L.some(p => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; });
  const greens = D.green.map(q => pts(q[0])).filter(p => p.some(q => q[0] > 700 && q[0] < 1900 && q[1] < -1600 && q[1] > -2700)), hit = (x, z) => lkHouse(x, z, .3) || inP(blds, x, z), bad = (x, z) => onRoad(x, z, 2) || !lkClear(x, z, 11) || inP(greens, x, z) || inRampFast(x, z), W = new Grid(160), QQ = GJ.Q, S = GJ.N;
  let tower = 0;
  for (const e of sides) {
    const kb = e.w / 2, front = s => { for (let o = kb + 2; o < kb + 15; o += .3) { const q = e.at(s, o); if (hit(q[0], q[1])) return o; } return 0; }, F = []; for (let s = e.s0; s <= e.s1; s += 2) F.push([s, front(s)]);
    /* terraces in the gaps */
    let run = []; const flush = () => {
      const r = run; run = []; if (r.length < 5) return; const s0 = r[0] + .4, s1 = r[r.length - 1] - .4, n = Math.max(1, Math.round((s1 - s0) / 27)), l = (s1 - s0) / n;
      for (let i = 0; i < n; i++) {
        const a = s0 + i * l + (i ? .02 : 0), c = s0 + (i + 1) * l, of = kb + 5.6; let dep = 11; for (let j = 0; j <= 8; j++) for (let d = 0; d <= dep; d += .5) { const q = e.at(lerp(a, c, j / 8), of + d); if (hit(q[0], q[1]) || onRoad(q[0], q[1], 1)) dep = Math.min(dep, d - .6); } if (dep < 3) continue;
        let A = e.at(a, of), C = e.at(c, of); const L = Math.hypot(C[0] - A[0], C[1] - A[1]), M = e.at((a + c) / 2, 0), mx = (A[0] + C[0]) / 2, mz = (A[1] + C[1]) / 2; let nx = -(C[1] - A[1]) / L, nz = (C[0] - A[0]) / L; if ((M[0] - mx) * nx + (M[1] - mz) * nz < 0) { nx = -nx; nz = -nz; } if ((C[1] - A[1]) * nx - (C[0] - A[0]) * nz > 0) [A, C] = [C, A];
        const h = 8, tx = (C[0] - A[0]) / L, tz = (C[1] - A[1]) / L, B = q => [q[0] - nx * dep, q[1] - nz * dep]; const out = typeof LN7 !== 'undefined' && LN7.gan(mx, mz) ? LN7.veil([GJ.S, GJ.X, GJ.Q, GJ.F, GJ.R, GJ.N]) : null; gjFront({ A: [A[0], A[1]], C: [C[0], C[1]], n: [nx, nz], h, id: -1 });
        const fb = GJ.F.get(mx, mz), kw = [1.02, 1.1, 1.42]; lkWall(fb, [C[0], C[1]], B(C), 0, h, 0, kw, 1); lkWall(fb, B(C), B(A), 0, h, 0, kw, 2); lkWall(fb, B(A), [A[0], A[1]], 0, h, 0, kw, 3); const cx = mx - nx * dep / 2, cz = mz - nz * dep / 2; GJ.R.get(mx, mz).box(cx, h - .05, cz, L / 2, .12, dep / 2, tx, tz, col('#b9b1a2')); GJ.box.push([cx, cz, tx, tz, L / 2, dep / 2]); OCS.push([cx, cz, tx, tz, L / 2, dep / 2, h + 1]); if (out) out();   // line7.js has the real front here
        if (!tower && L > 18 && dep > 6 && a > e.s0 + 200) { tower = 1; GJ.tower = [mx, mz]; gjTower(mx - nx * 2.4, mz - nz * 2.4, tx, tz, nx, nz); }
      }
      for (const f of F) if (f[0] >= s0 && f[0] <= s1) f[1] = kb + 5.6;
    };
    for (const [s, o] of F) { let ok = !o || o > kb + 9.4; for (const d of [2, 5.6, 9]) { const q = e.at(s, kb + d); if (ok && bad(q[0], q[1])) ok = false; } if (ok) run.push(s); else flush(); } flush();
    /* paving out to the shops */
    for (let i = 0; i < F.length - 1; i++) { const s = F[i][0], o1 = Math.min(F[i][1] || kb + 6.2, F[i + 1][1] || kb + 6.2, kb + 13); if (o1 < kb + 6.2) continue; const q = [[s, kb + 6.1], [s + 2, kb + 6.1], [s + 2, o1 + .4], [s, o1 + .4]].map(a => e.at(...a)); if (q.some(p => onRoad(p[0], p[1], .3) || inRampFast(p[0], p[1]))) continue; const h = Math.max(1, Math.round((o1 - kb - 5.7) / 1.45)); for (let j = 0; j < h; j++) { const a = (u, v) => { const p = e.at(s + u * 2, lerp(kb + 6.1, o1 + .4, v)); return [p[0], .068, p[1]]; }; W.get(q[0][0], q[0][1]).quad(a(0, j / h), a(1, j / h), a(1, (j + 1) / h), a(0, (j + 1) / h), one, lkPave(2, s / 2.4, (s + 2) / 2.4), LKUPN); } }
    /* iron railing along the kerb, in lengths with gaps to cross; yellow and red railing on the divider */
    for (const [o, len, gap, cell, hh, y] of [[kb + .2, 9, 4.5, gjCell(5), .95, .34], [-kb - .2, 27, 7, gjU(1024, 704, 512, 180), .8, .34]]) for (let s = e.s0 + 4; s < e.s1 - len; s += len + gap) for (let j = 0; j < len / 2.25; j++) {
      const a = e.at(s + j * 2.25, o), c = e.at(s + j * 2.25 + 2.25, o), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, ou = e.at(s + j * 2.25 + 1.1, o + Math.sign(o) * .9); if ([a, c, ou].some(q => onRoad(q[0], q[1], .1, e.id) || !lkClear(q[0], q[1], 7) || inRampFast(q[0], q[1])) || GJ.zeb.some(q => [a, c].some(v => (v[0] - q[0]) ** 2 + (v[1] - q[1]) ** 2 < 36)) || [-1, 0, 1].some(i => [-1, 0, 1].some(j => (SPOTS.get(Math.floor(mx / 150) + i + ',' + (Math.floor(mz / 150) + j)) || []).some(q => q.kind !== 'moto' && (q.x - mx) ** 2 + (q.z - mz) ** 2 < 6)))) continue;      // open at zebra crossings, and not through a parked cart
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), tx = (c[0] - a[0]) / L, tz = (c[1] - a[1]) / L; for (const [p, q] of [[a, c], [c, a]]) QQ.get(mx, mz).quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + hh, q[1]], [p[0], y + hh, p[1]], one, [cell[0], cell[1], cell[2], cell[1], cell[2], cell[3], cell[0], cell[3]]);
      if (o > 0) { S.get(mx, mz).box(a[0], .3, a[1], .045, 1.1, .045, tx, tz, K.iron); S.get(mx, mz).tube([a[0], 1.4, a[1]], [a[0], 1.52, a[1]], .07, K.gold, 6, .02); } OCS.push([mx, mz, tx, tz, L / 2, .06, 1.25]);
    }
    /* benches, planters, carved clay panels and one letter box */
    let nth = 0; for (let s = e.s0 + 12; s < e.s1 - 8; s += 11.5) {
      const f = F[Math.round((s - e.s0) / 2)], room = (f && f[1] || kb + 12) - kb; if (room < 4.3) continue; const c = e.at(s, kb + 2.05), [x, z, tx, tz] = c; if (onRoad(x, z, 1.4, e.id) || onRoad(x, z, -1) || !lkClear(x, z, 10) || hit(x, z) || SPOTS.get(Math.floor(x / 150) + ',' + Math.floor(z / 150))?.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 5)) continue; const b = S.get(x, z), nx = tz, nz = -tx, k = nth++ % 4, at2 = (u, v) => [x + tx * u + nx * v, z + tz * u + nz * v];
      if (k === 0 || k === 2) { for (let j = 0; j < 4; j++) { const p = at2(0, -.2 + j * .13); b.box(p[0], .5, p[1], .85, .04, .05, tx, tz, K.wood); } for (let j = 0; j < 3; j++) { const p = at2(0, -.3 - j * .03); b.box(p[0], .66 + j * .14, p[1], .85, .09, .02, tx, tz, K.wood); } for (const u of [-.78, .78]) { const p = at2(u, -.02), q = at2(u, -.3); b.box(p[0], .06, p[1], .04, .46, .26, tx, tz, K.iron); b.box(q[0], .5, q[1], .04, .56, .03, tx, tz, K.iron); } OCS.push([x, z, tx, tz, .85, .3, 1]); }
      else if (k === 1) { for (const u of [-1, 1]) { const p = at2(u * .9, 0); b.tube([p[0], .06, p[1]], [p[0], .62, p[1]], .28, K.stone, 9, .42); ball(b, p[0], .85, p[1], .45, K.leaf, .9); OCS.push([p[0], p[1], 1, 0, .36, .36, 1.1]); } }
      else if (nth === 4 && e === sides[0]) { b.tube([x, .06, z], [x, .35, z], .33, K.dark, 12); b.tube([x, .35, z], [x, 1.5, z], .29, K.red, 12); b.tube([x, 1.5, z], [x, 1.62, z], .35, K.red, 12, .33); b.tube([x, 1.62, z], [x, 1.76, z], .33, K.red, 12, .02); OCS.push([x, z, 1, 0, .3, .3, 1.8]); }
      else { b.box(x, .06, z, .75, 1.95, .16, tx, tz, K.clay); for (const s of [1, -1]) { const u = gjCell(6), p = at2(-.68 * s, .17 * s), q = at2(.68 * s, .17 * s), [l, r] = [p, q]; for (const [g, h] of [[l, r], [r, l]]) QQ.get(x, z).quad([g[0], .2, g[1]], [h[0], .2, h[1]], [h[0], 1.92, h[1]], [g[0], 1.92, g[1]], one, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); } b.box(x, 2, z, .82, .1, .22, tx, tz, K.stone); OCS.push([x, z, tx, tz, .75, .18, 2.1]); }
    }
  }
  const mat = lam({ map: gjSheet(false), emissiveMap: gjSheet(true), emissive: 0xffffff, emissiveIntensity: SKY.night * .75, alphaTest: .45 }); mat.map.anisotropy = 8; GJ.mat = mat;
  GJ.S.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1, far: .5 })); GJ.R.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1 })); GJ.N.each(b => add(surface, b, MAT.solid, { recv: 1, far: .17 })); GJ.F.each(b => add(surface, b, MAT.facade, { cast: 1, recv: 1 })); GJ.X.each(b => add(surface, b, MAT.shop, { recv: 1, far: .5 })); GJ.Q.each(b => add(surface, b, mat, { recv: 1, far: .5 })); W.each(b => { upward(b); add(surface, b, MAT.pave, { recv: 1, far: .5 }); });
}
/* square clock tower standing up out of a terrace */
function gjTower(x, z, tx, tz, nx, nz) {
  const K = GJC, b = GJ.R.get(x, z), Q = GJ.Q.get(x, z), bx = (y, a, h, k) => b.box(x, y, z, a, h, a, tx, tz, k), H = 17.5; bx(7.5, 2.3, 2.4, K.wall[0]); bx(9.9, 2.6, .3, K.trim); bx(10.2, 2.05, H - 10.2, K.wall[0]); for (const u of [-1, 1]) for (const v of [-1, 1]) b.box(x + tx * u * 1.95 + nx * v * 1.95, 10.2, z + tz * u * 1.95 + nz * v * 1.95, .28, H - 10.2, .28, tx, tz, K.trim); bx(13.6, 2.35, .2, K.trim); bx(H, 2.6, .28, K.trim); bx(H + .28, 2.85, .2, K.trim); bx(H + .48, 2.2, .9, K.wall[0]); bx(H + 1.38, 2.35, .16, K.trim);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = [x + tx * u * 2.1 + nx * v * 2.1, z + tz * u * 2.1 + nz * v * 2.1]; b.box(p[0], H + .48, p[1], .24, 1.4, .24, tx, tz, K.trim); b.tube([p[0], H + 1.88, p[1]], [p[0], H + 2.5, p[1]], .2, K.trim, 8, .02); }
  for (const [ax, az] of [[nx, nz], [-nx, -nz], [tx, tz], [-tx, -tz]]) { const rx = az, rz = -ax, f = (cell, d, hw, y0, y1) => { const u = cell, c = [x + ax * d, z + az * d], a = [c[0] - rx * hw, c[1] - rz * hw], e = [c[0] + rx * hw, c[1] + rz * hw]; for (const [p, q] of [[a, e]]) Q.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [1, 1, 1], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); }; f(gjCell(4), 2.09, 1.4, 14.2, 17); f(gjCell(0), 2.09, .7, 10.6, 13.2); }
  /* the name of the place, over the terrace */
  const u = gjU(0, 704, 1024, 200), P = (t, y) => [x + nx * 3.1 + tx * t, y, z + nz * 3.1 + tz * t]; Q.quad(P(-3.6, 9.3), P(3.6, 9.3), P(3.6, 10.7), P(-3.6, 10.7), [1, 1, 1], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); b.box(x + nx * 3, 9.22, z + nz * 3, 3.7, 1.56, .07, tx, tz, K.dark);
}
/* lamp post: bronze, two scroll arms at different heights, a gold disc and a hanging bell on each */
function gjLamp() {
  const p = new B(), h = new B(), K = GJC; p.box(0, 0, 0, .32, .5, .32, 1, 0, K.stone); p.tube([0, .5, 0], [0, 1.3, 0], .19, K.bronze, 9, .12); p.tube([0, 1.3, 0], [0, 1.45, 0], .17, K.gold, 9); p.tube([0, 1.45, 0], [0, 7.1, 0], .085, K.bronze, 8, .055); p.tube([0, 7.1, 0], [0, 7.35, 0], .1, K.gold, 8, .02); p.tube([0, 4.1, 0], [0, 4.2, 0], .12, K.gold, 8);
  for (const [t, y] of [[1, 6.3], [-1, 5.2]]) { let q = [0, y + .5, 0]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 2.6, v = [t * (.62 - Math.cos(a) * .62), y + .5 + Math.sin(a) * .32, 0]; p.tube(q, v, .032, K.bronze, 5); q = v; } p.tube([0, y - .1, 0], [t * .55, y + .3, 0], .025, K.bronze, 5); p.tube([t * .55, y + .32, -.03], [t * .55, y + .32, .03], .23, K.gold, 12); p.tube([t * .55, y + .32, .03], [t * .55, y + .32, .04], .23, K.gold, 12, 0); p.tube([t * .55, y + .32, -.04], [t * .55, y + .32, -.03], 0, K.gold, 12, .23); const e = q[1] - .1; p.tube([q[0], e, 0], [q[0], q[1], 0], .03, K.bronze, 5); p.tube([q[0], e - .16, 0], [q[0], e, 0], .15, K.bronze, 9, .05); p.tube([q[0], e - .36, 0], [q[0], e - .16, 0], .34, K.bronze, 11, .15); h.tube([q[0], e - .58, 0], [q[0], e - .34, 0], .06, [1, 1, 1], 8, .2); }
  return [p, h];
}
