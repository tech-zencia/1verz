/* Chowk bazaar: the lane from Gol Darwaza to Akbari Gate and the lanes off it.  Shops spill out of the houses that
   city.js puts up: cloth on rails, kurtas on dummies, flowers, brass, tarpaulins, boards and wires overhead.
   Follows photos of the place.  Uses its own random numbers, so nothing elsewhere in the city moves.  Load after oldcity.js. */
'use strict';
let ckS = 1857; const cr = () => (ckS = ckS * 16807 % 2147483647) / 2147483647, cpick = a => a[cr() * a.length | 0];
const CKC = {
  cloth: cols(['#d8317a', '#f0a51e', '#1f8a8c', '#b3202c', '#f3efe2', '#e7c6d4', '#6a3fa0', '#2f9a4f', '#f5d84a', '#2a63b0', '#ee6a2c', '#bfe0d4', '#fbfaf4']),
  pale: cols(['#fbfaf4', '#f6dfe6', '#dbeaf3', '#eef3d9', '#fbeec4', '#e5dcf1', '#d8efe4']),
  tarp: cols(['#1f5fb0', '#2a74c4', '#d9a21e', '#c9c3b2', '#b8332a', '#2f7f4f', '#1c4f94']),
  flower: cols(['#f28a12', '#f6b81c', '#e0246e', '#c21c3a', '#fbf6e6']), brass: cols(['#c99a3a', '#b5822c', '#d9b45a', '#a9adb0']),
  step: col('#9d9484'), wood: col('#6f4d30'), rail: col('#55595c'), leaf: col('#3f7a34'), basket: col('#a67b42'), skin: col('#d9b894'),
  g: col('#b9a482'), g2: col('#d8c8a4'), g3: col('#7c6a50'),
};
/* boards that carry the names of the two gates, and four banners for over the lane */
const CKSIGN = [['गोल दरवाज़ा', 'GOL DARWAZA · CHOWK', '#a3161c', '#ffe9b0'], ['अकबरी गेट', 'AKBARI GATE · CHOWK', '#136b45', '#ffffff'], ['फूल वाली गली', 'FLOWERS · ITR · PAAN', '#f0c22e', '#8e1220'], ['चिकन बाज़ार', 'HAND EMBROIDERED CHIKAN', '#8b2466', '#fff0f6'], ['चाँदी वर्क़ · ज़रदोज़ी', 'SILVER & ZARDOZI WORK', '#1d4fa0', '#ffe45c'], ['चौक में आपका स्वागत है', 'WELCOME TO CHOWK', '#f4f0e4', '#b3201f']];
const ckSheet = night => canvas(1024, 768, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; CKSIGN.forEach(([h, e, b, k], i) => { const x = i % 2 * 512, y = (i >> 1) * 256; g.fillStyle = b; g.fillRect(x, y, 512, 256); g.strokeStyle = k; g.lineWidth = 6; g.strokeRect(x + 12, y + 12, 488, 232); g.fillStyle = k; g.font = `800 92px ${HF}`; g.fillText(h, x + 256, y + 104, 460); g.font = `700 38px ${HF}`; g.fillText(e, x + 256, y + 196, 450); if (!night) for (let j = 0; j < 60; j++) { g.fillStyle = `rgba(70,54,36,${Math.random() * .16})`; g.fillRect(x + Math.random() * 512, y + Math.random() * 256, 4 + Math.random() * 40, 1 + Math.random() * 6); } }); });
const ckUV = i => [i % 2 / 2, 1 - ((i >> 1) + 1) / 3, i % 2 / 2 + .5, 1 - (i >> 1) / 3];

/* a gate over the lane: v runs along it, front at +v.  Weathered plaster, one tall arch */
function ckGate(x, z, fx, fz, tall) {
  const b = new OCB(x, z, fx, fz), K = CKC, D = tall ? 3 : 4, W = 6.6, H = tall ? 8.6 : 9.2, w = tall ? 5.6 : 6.2, hs = tall ? 4.4 : 4, rise = tall ? 2.7 : 2.9, tip = tall ? .45 : .06;
  for (const f of [1, -1]) {
    const F = f * D, A = (a, c) => f > 0 ? [[a, F], [c, F]] : [[c, F], [a, F]], [p, q] = A(-W, W); b.arch(p, q, 0, H, w, hs, rise, D, K.g, K.g3, null, tip, 1);
    { const a = b.prof(w / 2 + .62, hs, rise + .62, tip, 30), c = b.prof(w / 2, hs, rise, tip, 30); b.strip(a, F + f * .1, c, F + f * .1, K.g2); if (tall) b.fringe(0, F - f * .25, w / 2, hs, rise, tip, 0, K.g2, 9, f); }
    for (const u of [-1, 1]) { for (const [e, r] of [[w / 2 + .95, .3], [W - .45, .34]]) { b.turn(u * e, F + f * .1, [[r * 1.4, 0], [r * 1.4, .8], [r, 1], [r * .9, H - 1.7], [r * 1.5, H - 1.4], [r * 1.5, H - 1.1]], 9, [K.g2, K.g3, K.g, K.g2, K.g2]); } }
    for (const [y, h, o] of [[H - 1.15, .35, .42], [H - .1, .3, .6]]) b.ledge(p, q, y, y + h, o, K.g2);
    for (let i = 0; i < 11; i++) { const u = -W + .6 + i * (W * 2 - 1.2) / 10; b.blk(u - .2, u + .2, H - .72, H - .3, F - .05, F + f * .16 + (f < 0 ? .1 : 0), K.g3); }
  }
  for (const u of [-W, W]) b.face(u > 0 ? [u, D] : [u, -D], u > 0 ? [u, -D] : [u, D], 0, H, null, 1, K.g);
  b.q([-W, H + .2, D], [W, H + .2, D], [W, H + .2, -D], [-W, H + .2, -D], K.g3);
  if (tall) {                                            // Akbari Gate: a room with three windows above the arch, turrets at the corners
    b.blk(-4.6, 4.6, H + .2, H + 4, -2.3, 2.3, K.g, 'imWin', 3.1, K.g3); b.para(-4.6, 4.6, -2.3, 2.3, H + 4, 1.1, 'imPar', K.g2, 2.4); for (const u of [-4.6, 4.6]) for (const v of [-2.3, 2.3]) { b.turn(u, v, [[.5, H], [.45, H + 5], [.7, H + 5.2], [.7, H + 5.5]], 8, K.g2, 1, .39); b.chh(u, v, H + 5.5, .45, 1, K.g2, K.g, 6, 9); }
  } else { b.blk(-2.7, 2.7, H + .2, H + 1.9, -1, D - .3, K.g, null, 3, K.g3); b.ledge([-2.7, D - .3], [2.7, D - .3], H + 1.8, H + 2.05, .3, K.g2); for (const u of [-1, 1]) b.blk(u * 5.4 - 1, u * 5.4 + 1, H + .2, H + 1.1, D - .8, D - .3, K.g2); }
  for (const t of [-1, 1]) b.sol(t * w / 2, t * W, -D, D, H); return b;
}

function buildChowk(put, lit) {
  if (!LKO0 || !LKO0.bazaar) return; const K = CKC, E = new Grid(90), X = new Grid(140), T = new Grid(140), G = new Grid(160), L = new Grid(140), S = new Grid(200), Z = new B(), gates = [];
  const blds = D.blds.map(q => pts(q[0])).filter(p => p.some(q => q[0] < -2040 && q[0] > -2440 && q[1] > -4010 && q[1] < -3280)), inb = (x, z) => blds.some(p => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; });
  const sheet = lam({ map: ckSheet(false), emissiveMap: ckSheet(true), emissive: 0xffffff, emissiveIntensity: SKY.night * .5 });
  /* both sides of an upright sheet, so its words read right from either way; a, c ends, n unit normal */
  const two = (b, a, c, y0, y1, [u0, v0, u1, v1], nx, nz) => { for (const f of [1, -1]) { const [p, q] = f > 0 ? [a, c] : [c, a], P = (e, y) => [e[0] + nx * f * .03, y, e[1] + nz * f * .03]; b.quad(P(p, y0), P(q, y0), P(q, y1), P(p, y1), LKK.one, [u0, v0, u1, v0, u1, v1, u0, v1]); } };
  LKO0.bazaar.forEach((flat, li) => {
    const p = pts(flat), cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const Len = cum[cum.length - 1], main = li === 0;
    const at3 = (s, o) => { let i = 0; while (i < p.length - 2 && cum[i + 1] < s) i++; const l = cum[i + 1] - cum[i], f = (s - cum[i]) / l, tx = (p[i + 1][0] - p[i][0]) / l, tz = (p[i + 1][1] - p[i][1]) / l; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f - tz * o, p[i][1] + (p[i + 1][1] - p[i][1]) * f + tx * o, tx, tz]; };
    ribbon(G, p, 9, .185, col(main ? '#6d665b' : '#6a6358'));
    for (let s = 6; s < Len; s += 11) { const a = at3(s - 6.5, 0), c = at3(Math.min(Len, s + 6.5), 0), h = 4.6, q = (g, o) => [g[0] - g[3] * o, .21, g[1] + g[2] * o]; Z.quad(q(a, -h), q(c, -h), q(c, h), q(a, h), [1, 1, 1], [0, 0, 1, 0, 1, 1, 0, 1]); }      // light from the shops after dark
    /* before the first gate: paved ground, fruit carts and two-wheelers */
    if (main) { const g = at3(17, 0), Q = (u, v) => [g[0] - g[2] * v - g[3] * u, g[1] - g[3] * v + g[2] * u], b = G.get(g[0], g[1]), A = [Q(-7, 0), Q(7, 0), Q(8.5, 13), Q(-6, 13)]; b.quad(...A.map(q => [q[0], .15, q[1]]), col('#6d665b')); const put1 = (kind, u, v, a) => { const q = Q(u, v), k = Math.floor(q[0] / 150) + ',' + Math.floor(q[1] / 150), y = Math.atan2(g[3], g[2]) + a; if (onRoad(q[0], q[1], .6) || lkHouse(q[0], q[1], .8) || inb(q[0], q[1])) return; if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push({ kind, x: q[0], z: q[1], tx: Math.cos(y), tz: Math.sin(y), c: cr() }); }; for (let i = 0; i < 9; i++) put1('moto', 7.5, .5 + i * .85, 1.4); for (let i = 0; i < 6; i++) put1('moto', 10.5, 1 + i * .85, 1.5); for (const [u, v] of [[-5, 4], [-5.4, 8], [5, 11.5]]) put1('cart', u, v, .1); }
    /* walkers fill the lane; nothing drives through it by itself */
    const near = q => q.p.some(a => Math.hypot(a[0] - p[1][0], a[1] - p[1][1]) < 1.5); for (const A of [ROADS, PATHS]) for (let i = A.length - 1; i >= 0; i--) if (near(A[i]) && A[i].w < 6) { if (A === PATHS) A.id0 = A[i].id; A.splice(i, 1); }
    for (let i = 0; i < (main ? 9 : 2); i++) PATHS.push({ p, cum, L: Len, w: 5, id: PATHS.id0, baz: 1 });
    /* gates stand where the map services show them */
    if (main) for (const [s, tall] of [[21, 0], [Len - 12, 1]]) { const g = at3(s, 0), f = tall ? 1 : -1; gates.push(s); put(tall ? 'Akbari Gate' : 'Gol Darwaza', ckGate(g[0], g[1], g[2] * f, g[3] * f, tall), lit); const o = tall ? 3.45 : 4.5, y = tall ? 7.35 : 7.15, c = [g[0] + g[2] * f * o, g[1] + g[3] * f * o], r = [-g[3] * f, g[2] * f]; two(S.get(...c), [c[0] - r[0] * 2.5, c[1] - r[1] * 2.5], [c[0] + r[0] * 2.5, c[1] + r[1] * 2.5], y, y + 1.5, ckUV(tall ? 1 : 0), g[2] * f, g[3] * f); }
    const clearOf = s => gates.every(g => Math.abs(g - s) > 5.6) || !main, W = 3.3, n = Math.floor(Len / W), fronts = [[], []];
    for (let i = 0; i < n; i++) for (const t of [-1, 1]) {
      const s = (i + .5) * W; let f = 0; for (let o = 2.7; o < 6.6 && !f; o += .25) { const q = at3(s, t * o); if (lkHouse(q[0], q[1]) || inb(q[0], q[1])) f = o - .12; } fronts[t > 0 ? 1 : 0][i] = f; const m = at3(s, t * 3.4); if (!f || f < 3.1 || !clearOf(s)) continue;
      const P = (u, o, y) => { const q = at3(s + u, t * (f - o)); return [q[0], y, q[1]]; }, e = E.get(m[0], m[1]), x = X.get(m[0], m[1]), tp = T.get(m[0], m[1]), tx = m[2], tz = m[3], bx = (u, o, y, a, h, w, k) => { const q = P(u, o, 0); e.box(q[0], y, q[2], a, h, w, tx, tz, k); };
      /* out = how far the shop spills into the lane */
      const kind = main && s < 150 ? cpick(['flower', 'flower', 'cloth', 'kurta', 'brass', 'itr', 'none']) : cpick(['cloth', 'cloth', 'kurta', 'kurta', 'stack', 'dummy', 'brass', 'itr', 'none', 'none']), out = .62;
      if (kind !== 'none') { bx(0, out / 2, 0, W / 2 - .12, .42, out / 2, K.step); const q = P(0, out / 2, 0); OCS.push([q[0], q[2], tx, tz, W / 2 - .12, out / 2, .5]); }
      const rail = o => { const a = P(-W / 2 + .1, o, 2.34), c = P(W / 2 - .1, o, 2.34); e.tube(a, c, .02, K.rail, 4); };
      if (kind === 'cloth') { rail(.7); for (let j = 0; j < 7; j++) { const u = -1.45 + j * .43, w = .36 + cr() * .08, d = .85 + cr() * .75, k = cpick(K.cloth), o = .7 + cr() * .08; e.quad(P(u, o + .06, 2.34 - d), P(u + w, o - .04, 2.34 - d), P(u + w, o, 2.36), P(u, o, 2.36), k); const y = 2.34 - d; e.quad(P(u, o + .065, y + .06), P(u + w, o - .03, y + .06), P(u + w, o - .025, y + .16), P(u, o + .065, y + .16), k.map(v => v * .55 + .3)); } }
      if (kind === 'kurta' || kind === 'dummy') { rail(.66); for (let j = 0; j < 4; j++) { const u = -1.2 + j * .8, k = cpick(cr() < .6 ? K.pale : K.cloth), o = .68, y = 2.3; e.quad(P(u - .24, o, y - 1.15), P(u + .24, o, y - 1.15), P(u + .16, o, y - .05), P(u - .16, o, y - .05), k); for (const g of [-1, 1]) e.quad(P(u + g * .16, o, y - .3), P(u + g * .36, o, y - .55), P(u + g * .3, o, y - .62 + .14), P(u + g * .14, o, y - .05), k); e.quad(P(u - .05, o + .012, y - .62), P(u + .05, o + .012, y - .62), P(u + .05, o + .012, y - .1), P(u - .05, o + .012, y - .1), k.map(v => v * .72)); } }
      if (kind === 'dummy') for (const u of [-1, .9]) { const q = P(u, .82, 0), k = cpick(K.cloth), A = (y, r, y2, r2, c) => e.tube([q[0], y, q[2]], [q[0], y2, q[2]], r, c, 8, r2); A(.19, .03, .75, .03, K.rail); A(.62, .27, 1.15, .15, k); A(1.15, .15, 1.5, .2, k); A(1.5, .2, 1.58, .06, k); ball(e, q[0], 1.74, q[2], .1, K.skin, 1.2); OCS.push([q[0], q[2], 1, 0, .16, .16, 1.8]); }
      if (kind === 'stack' || kind === 'cloth' && cr() < .5) for (let j = 0; j < 5; j++) for (let h = 0, y = .42, nn = 3 + (cr() * 4 | 0); h < nn; h++, y += .085) bx(-1.3 + j * .62, .3 + cr() * .04, y, .25, .078, .2, cpick(cr() < .5 ? K.pale : K.cloth));
      if (kind === 'flower') { for (let j = 0; j < 4; j++) { const q = P(-1.2 + j * .8, .36, 0), k = cpick(K.flower); e.tube([q[0], .42, q[2]], [q[0], .6, q[2]], .24, K.basket, 9, .32); for (let h = 0; h < 6; h++) { const a = h * 1.05; ball(e, q[0] + Math.cos(a) * .17, .63, q[2] + Math.sin(a) * .17, .11, k, .8, 0, 4); } ball(e, q[0], .7, q[2], .15, k, .8, 0, 4); } rail(.6); for (let j = 0; j < 11; j++) { const u = -1.45 + j * .29, k = cpick(K.flower), d = .5 + cr() * .6; for (const g of [0, .07]) e.quad(P(u + g, .6, 2.32 - d), P(u + g + .05, .6, 2.32 - d), P(u + g + .05, .6, 2.34), P(u + g, .6, 2.34), k); } }
      if (kind === 'brass') for (let j = 0; j < 8; j++) { const q = P(-1.35 + (j % 5) * .66 + (j > 4 ? .3 : 0), j > 4 ? .18 : .42, 0), k = cpick(K.brass), r = .1 + cr() * .1; e.tube([q[0], .42, q[2]], [q[0], .42 + r, q[2]], r * .6, k, 8, r); e.tube([q[0], .42 + r, q[2]], [q[0], .42 + r * 2, q[2]], r, k, 8, r * .45); e.tube([q[0], .42 + r * 2, q[2]], [q[0], .42 + r * 2.5, q[2]], r * .45, k, 8, r * .7); }
      if (kind === 'itr') { bx(0, .3, .42, 1.35, .5, .22, K.wood); for (let j = 0; j < 14; j++) { const q = P(-1.25 + j * .19, .3 + (j % 2) * .1, 0), k = cpick(K.cloth); e.tube([q[0], .92, q[2]], [q[0], 1.08, q[2]], .045, k, 5, .03); e.tube([q[0], 1.08, q[2]], [q[0], 1.13, q[2]], .02, K.brass[0], 4); } }
      /* tarpaulins tied out from the wall, a tube light under them */
      if (cr() < .5) { const k = cpick(K.tarp), d = 1.25 + cr() * .6, y = 3.35, lo = 2.72 + cr() * .16, u = W / 2 + .1; for (let j = 0; j < 4; j++) { const a = -u + j * u / 2, c = a + u / 2, g = j % 2 ? -.07 : 0, h = j % 2 ? 0 : -.07; tp.quad(P(a, 0, y), P(c, 0, y), P(c, d, lo + h), P(a, d, lo + g), k.map(v => v * (j % 2 ? 1 : .9))); tp.quad(P(a, d, lo + g - .2), P(c, d, lo + h - .2), P(c, d, lo + h), P(a, d, lo + g), k.map(v => v * .8)); } for (const g of [-u, u]) e.tube(P(g, d, lo - .03), P(g * .96, .05, lo + .1), .015, K.rail, 4); }
      { const q = P(0, .45, 2.48); L.get(m[0], m[1]).box(q[0], q[1], q[2], .55, .05, .03, tx, tz, LKK.one); }
      /* upright boards standing out over the lane, two storeys of them */
      for (const [y, pr, h] of [[3.5, .62, 1.75], [5.45, .34, 1.6]]) if (cr() < pr) { const u = (cr() - .5) * 2.6, a = P(u, .12, 0), c = P(u, .95 + cr() * .35, 0), g = LKC.up(cr() * 10 | 0), [p0, p1] = t > 0 ? [c, a] : [a, c]; two(x, [p0[0], p0[2]], [p1[0], p1[2]], y, y + h, g, -tx, -tz); e.tube([a[0], y + h, a[2]], [c[0], y + h, c[2]], .02, K.rail, 4); }
      /* two-wheelers left along the shops */
      if (kind === 'none' || cr() < .08) { const k = 1 + (cr() * 2 | 0); for (let j = 0; j < k; j++) { const q = P(-.2 + j * .75 - .3, 1.05, 0), a = Math.atan2(tz, tx) + (t > 0 ? -1 : 1) * 1.05, key = Math.floor(q[0] / 150) + ',' + Math.floor(q[2] / 150); if (!SPOTS.has(key)) SPOTS.set(key, []); SPOTS.get(key).push({ kind: 'moto', x: q[0], z: q[2], tx: Math.cos(a), tz: Math.sin(a), c: cr() }); } }
    }
    /* overhead: wires in bundles, cloth and banners from side to side, strings of marigold near the flower sellers */
    for (let s = 3; s < Len - 16; s += 13) for (let j = 0; j < 6; j++) { const o = (j < 3 ? -1 : 1) * (2.2 + j % 3 * .5), y = 4.9 + j % 3 * .42 + cr() * .3, a = at3(s, o), c = at3(Math.min(Len, s + 13), o + (cr() - .5) * .5); if (!clearOf(s) || !clearOf(s + 13) || !clearOf(s + 6)) continue; lkWire(E.get(a[0], a[1]), [a[0], y, a[1]], [c[0], y + cr() * .3, c[1]], .35 + cr() * .5, 5, .03); }
    for (let i = 1; i < n - 1; i++) {
      const s = (i + .5) * W, fa = fronts[0][i], fb = fronts[1][i]; if (!fa || !fb || !clearOf(s)) continue; const a = at3(s, -fa), c = at3(s, fb), e = E.get(a[0], a[1]), y = 4.3 + cr() * 1.6; if (cr() < .55) lkWire(e, [a[0], y, a[1]], [...(q => [q[0], y + cr() - .4, q[1]])(at3(s + cr() * 5 - 2.5, fb))], .3 + cr() * .5, 5, .03);
      if (main && s < 150 && i % 3 === 0) for (let j = 0; j < 12; j++) { const f = q => { const k = q / 12, g = at3(s, lerp(-fa, fb, k)); return [g[0], 4.1 - 2.4 * k * (1 - k), g[1]]; }, A = f(j), C = f(j + 1), k = K.flower[j % 2]; e.quad(A, C, [C[0], C[1] + .1, C[2]], [A[0], A[1] + .1, A[2]], k); }
      if (i % 9 === 4) {                                 // a cloth banner with writing, or a tarpaulin slung right across
        if (i % 2) { const u = 2.35, A = at3(s, -u), C = at3(s, u), g = 2 + (cr() * 4 | 0); two(S.get(a[0], a[1]), [C[0], C[1]], [A[0], A[1]], 4.55, 5.75, ckUV(g), a[2], a[3]); for (const [o, q] of [[-fa, -u], [fb, u]]) { const w = at3(s, o), v = at3(s, q); lkWire(e, [w[0], 5.9, w[1]], [v[0], 5.72, v[1]], .05, 2, .03); } }
        else { const k = cpick(K.tarp), tp = T.get(a[0], a[1]), y = 4.15 + cr() * .3, hw = 1.7; for (let j = 0; j < 6; j++) { const f = (q, d) => { const v = q / 6, g = at3(s + d, lerp(-fa, fb, v)); return [g[0], y - 2 * v * (1 - v) + (d > 0 ? .25 : 0), g[1]]; }; tp.quad(f(j, -hw), f(j + 1, -hw), f(j + 1, hw), f(j, hw), k.map(v => v * (j % 2 ? 1 : .92))); } }
      }
    }
  });
  upward(Z); { const m = add(surface, Z, MAT.pool, { far: .8 }); if (m) POOLS.push(m); }
  G.each(b => { upward(b); add(surface, b, CM.gali, { recv: 1 }); }); E.each(b => add(surface, b, MAT.solid, { recv: 1, cast: 1, far: .16 })); T.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1, far: .3 })); X.each(b => add(surface, b, MAT.shop, { far: .3 })); S.each(b => add(surface, b, sheet, { far: .35 })); L.each(b => add(surface, b, MAT.bulb, { far: .2 }));
}
