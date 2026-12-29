/* Neebu Park (Nimbu Park), the garden west of Bara Imambara and south-west of Rumi Gate, and the flyover that lands at its
   south end.  Load after gomtipark.js (it uses that file's shapes) and jm.js.
   From OpenStreetMap (tools/osm/oldcity.json, already baked into oldmap.js): the park's outline, the road along its west
   side, the footpath from the cobbled ground before Rumi Gate to the park's edge and 20 m into it (that is where the
   main gate stands), and the line of the Neebu Park - Haiderganj flyover with the streets under and beside it.
   From visitors' descriptions: a ticketed park (10 rupees), a fountain shaped like a lemon, swings, many benches, shade.
   Guessed: everything else. The wall and railing, the look of the gates, the west and south gates, every path but the
   first 20 m, where fountain, play corner, shelter and canteen stand, lamps, stalls, the flyover's height, width, ramps
   and piers.  Plugs in through ROADSIDE and FO.list; own random numbers (nbr). */
'use strict';
const NIM = { ready: false, log: {}, paths: [], gates: [], feat: [], seats: [], lampAt: [], box: [-1918, -4616, -1796, -4246] };
let nbS = 26871; const nbr = () => (nbS = nbS * 16807 % 2147483647) / 2147483647;
const NIMC = Object.fromEntries(Object.entries({ brick: '#9a4b38', brick2: '#84402f', cream: '#e6d9bb', cream2: '#cdbf9e', iron: '#22302a', hedge: '#3b6a2b', flower: '#c2344e', path: '#c9a98a', path2: '#bb9a7b', jog: '#a8553f', jog2: '#9b4c38', sand: '#d9c79a', wat: '#5f9198', lemon: '#e8d23a', lemon2: '#cdb92a', leaf: '#3f7d2c', dark: '#2a2422', steel: '#b9bec2', wood: '#7a5234', wood2: '#93683f', red: '#b5412f', blue: '#2f6fa8', yel: '#e0b52c', white: '#f0ece2', green: '#2b7a4b', orange: '#d9772b', blk: '#26272a', conc: '#bdb9af', conc2: '#a7a39a', conc3: '#8f8c84', glass: '#cfd9c2' }).map(([k, v]) => [k, col(v)]));
/* the mapped outline set 1.2 m in; the north tip is cut off at z -4600, where the cobbled ground before the clock-tower road begins */
NIM.out = [[-1831.3, -4257.3], [-1857.1, -4264.7], [-1860.7, -4325.9], [-1863.2, -4373.6], [-1873, -4379.3], [-1898.3, -4490.2], [-1909.2, -4586.5], [-1907.9, -4598.8], [-1882.3, -4598.8], [-1869.2, -4576.9], [-1842.5, -4541.5], [-1816.3, -4452.1], [-1808.3, -4393.2], [-1805.2, -4341.9], [-1809.4, -4316.3]];
/* the mapped footpath (ways 1214471377 and 212500804): from the cobbled ground to the park's edge and on inside */
NIM.foot = [[-1814.4, -4599.1], [-1821.9, -4579.7], [-1825.4, -4555.2], [-1828.6, -4547.1], [-1840, -4537.2], [-1851.5, -4532.5], [-1860.6, -4530.1]];
NIM.fountain = [-1855, -4456]; NIM.play = [-1821, -4352]; NIM.shelter = [-1849, -4352]; NIM.court = [-1893, -4588]; NIM.kiosk = [-1856, -4517];

const nbIn = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const nbSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
const nbInset = (p, d) => { const n = p.length; let A = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1, E = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] - (b[1] - a[1]) / l * sg * d, a[1] + (b[0] - a[0]) / l * sg * d, b[0] - a[0], b[1] - a[1]]; }); return p.map((_, i) => { const e = E[(i + n - 1) % n], f = E[i], den = e[2] * f[3] - e[3] * f[2]; if (Math.abs(den) < 1e-6) return [f[0], f[1]]; const t = ((f[0] - e[0]) * f[3] - (f[1] - e[1]) * f[2]) / den; return [e[0] + e[2] * t, e[1] + e[3] * t]; }); };
const nbAlong = (L, step, f) => { let d = step / 2; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; d < l; d += step) f(a[0] + t[0] * d, a[1] + t[1] * d, t); d -= l; } };
NIM.near = (x, z, m = 0) => x > NIM.box[0] - m && x < NIM.box[2] + m && z > NIM.box[1] - m && z < NIM.box[3] + m;
NIM.in = (x, z) => NIM.near(x, z) && nbIn(NIM.out, x, z);

/* the flyover: the map's own road, lifted the way flyover.js lifts the others. Height, width and ramps are estimates */
NIM.fid = D.roads.findIndex(r => Math.abs(r[2][0] + 2990.9) < .06 && Math.abs(r[2][1] + 2156.4) < .06 && r[2].length === 30);
if (NIM.fid >= 0 && typeof FO !== 'undefined') { const f = { hi: 'नींबू पार्क फ्लाईओवर', en: 'NEEBU PARK FLYOVER', way: [[NIM.fid]], top: 6, run: [14, 172, -176, -18], hw: 3.9, kind: 'box' }; FO.list.push(f); NIM.fo = f; if (FO.ready) { FO.ready = false; FO.init(); } }
/* the side lane east of the park-end ramp: the map draws it 6.5 m from the flyover's centre line, so cars in its inner half
   scraped the ramp wall. The map's line and the drawn road stay as they are (moving them would reshuffle the old city's street
   trees and lamps); after the streets are built only the line that traffic and walkers follow is moved 1 m east. Ends stay. */
NIM.lane = D.roads.findIndex(r => r[2].length === 10 && Math.abs(r[2][0] + 1864) < .06 && Math.abs(r[2][1] + 3971.9) < .06);
function nbLane() { const a = NIM.lane >= 0 && D.roads[NIM.lane][2], r = a && ROADS.find(r => r.p.length === 5 && r.p[0][0] === a[0] && r.p[0][1] === a[1]); if (!r || r.nb) return; r.nb = 1; r.p[1][0] += .5; r.p[2][0] += 1; r.p[3][0] += 1; let L = 0; for (let i = 1; i < r.p.length; i++) r.cum[i] = L += Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]); r.L = L; for (const q of PATHS) if (q.p === r.p) { q.L = L; q.side = 1; }   /* walkers keep to the east side, away from the ramp wall */ NIM.log.lane = 1; }
if (window.LKOLD) LKOLD.places.push(['Neebu Park', -1856, -4450], ['Neebu Park', -1842, -4320]);

NIM.init = () => {
  if (NIM.ready) return; NIM.ready = true; const F = NIM.out, n = F.length;
  NIM.edge = F.map((a, i) => { const b = F[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let o = [t[1], -t[0]]; if (nbIn(F, (a[0] + b[0]) / 2 + o[0], (a[1] + b[1]) / 2 + o[1])) o = [-o[0], -o[1]]; return { a, b, l, t, o }; });
  /* gates: edge, metres along it, clear width. The main one is where the mapped footpath meets the outline */
  for (const [i, d, w, kind] of [[10, 5.2, 5, 'main'], [4, 62, 4.2, 'west'], [0, 13.5, 3.2, 'south']]) { const e = NIM.edge[i]; NIM.gates.push({ i, d, w, kind, x: e.a[0] + e.t[0] * d, z: e.a[1] + e.t[1] * d, t: e.t, o: e.o }); }
  const [g1, g2, g3] = NIM.gates, inn = (g, m) => [g.x - g.o[0] * m, g.z - g.o[1] * m], C = NIM.fountain;
  NIM.paths.push({ p: [inn(g1, -1), inn(g1, 3), NIM.foot[5], NIM.foot[6]], w: 3.4, k: 0 });
  NIM.paths.push({ p: [NIM.foot[6], [-1865, -4502], [-1861, -4478], C, [-1848, -4424], [-1841, -4396], [-1836, -4370], [-1834, -4335], [-1836, -4305], [-1841, -4278], inn(g3, 3), inn(g3, -1)], w: 3.2, k: 0 });
  NIM.paths.push({ p: [NIM.foot[6], [-1873, -4548], [-1884, -4568], NIM.court], w: 2.8, k: 0 });
  NIM.paths.push({ p: [inn(g2, -1), inn(g2, 4), [-1872, -4449], C], w: 3, k: 0 });
  NIM.paths.push({ p: [[-1836, -4353], [-1829, -4352.5]], w: 2.4, k: 0 }, { p: [[-1836, -4351], [-1845, -4352]], w: 2.4, k: 0 }, { p: [NIM.kiosk, [-1862.6, -4516.5]], w: 2.4, k: 0 });
  { const L = nbInset(F, 4.2); L.push(L[0]); NIM.loop = L; NIM.paths.push({ p: L, w: 2.1, k: 1 }); }
  /* round places kept free of trees: x, z, radius */
  NIM.feat.push([...C, 14], [...NIM.play, 9.5], [...NIM.shelter, 5.5], [...NIM.court, 6.5], [...NIM.kiosk, 4.5], [-1842, -4298, 9]);
  for (const g of NIM.gates) NIM.feat.push([g.x, g.z, g.w + 3]);
  /* lamps beside the main paths, benches on the other side */
  let k = 0; for (const P of NIM.paths.slice(1, 3)) nbAlong(P.p, 27, (x, z, t) => { const s = k++ & 1 ? 1 : -1, a = x - t[1] * s * 2.5, b = z + t[0] * s * 2.5; if (NIM.clear(a, b, 1) && NIM.pd(a, b) > .5) NIM.lampAt.push([a, b, t[1] * s, -t[0] * s]); const c = x + t[1] * s * 2.7, e = z - t[0] * s * 2.7; if (NIM.clear(c, e, 1.5) && NIM.pd(c, e) > .9) NIM.seats.push([c, e, s > 0 ? t : [-t[0], -t[1]]]); });
  nbAlong(NIM.loop, 46, (x, z, t) => { const a = x + t[1] * 1.9, b = z - t[0] * 1.9, o = nbIn(F, x + t[1] * 3, z - t[0] * 3) ? 1 : -1, c = x + t[1] * o * 1.9, e = z - t[0] * o * 1.9; if (NIM.in(c, e) && NIM.clear(c, e, 1.5) && NIM.pdMain(c, e) > 1.2) NIM.seats.push([c, e, o > 0 ? [-t[0], -t[1]] : t]); });
};
NIM.clear = (x, z, pad = 0) => { for (const [fx, fz, r] of NIM.feat) if ((x - fx) ** 2 + (z - fz) ** 2 < (r + pad) ** 2) return false; return true; };
NIM.pd = (x, z) => { let m = 99; for (const P of NIM.paths) for (let i = 0; i < P.p.length - 1; i++) m = Math.min(m, nbSeg(x, z, P.p[i], P.p[i + 1]) - P.w / 2); return m; };
NIM.pdMain = (x, z) => { let m = 99; for (const P of NIM.paths) if (!P.k) for (let i = 0; i < P.p.length - 1; i++) m = Math.min(m, nbSeg(x, z, P.p[i], P.p[i + 1]) - P.w / 2); return m; };
NIM.rim = (x, z) => { let m = 99; for (const e of NIM.edge) m = Math.min(m, nbSeg(x, z, e.a, e.b)); return m; };
/* the city's own trees go from paths, round places, the wall line, the way to the gate and the view of Rumi Gate from it; about a
   third of the rest go too, so that lawns show between the trees */
NIM.hit = (x, z) => {
  if (!NIM.near(x, z, 40)) return false; NIM.init();
  if (nbSeg(x, z, [-1846, -4534], [-1792, -4556]) < 6.5) return true; for (let i = 0; i < 4; i++) if (nbSeg(x, z, NIM.foot[i], NIM.foot[i + 1]) < 6) return true;
  if (!NIM.near(x, z, 3)) return false; if (NIM.rim(x, z) < 2.6) return true; if (!nbIn(NIM.out, x, z)) return false;
  if (!NIM.clear(x, z, 1) || NIM.pd(x, z) < 1.6) return true; const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h) < .45;
};
NIM.lamps = () => { NIM.init(); for (const [x, z, dx, dz] of NIM.lampAt) LAMPS.push([x, z, dx, dz, 3]); };

/* ---------- things ---------- */
/* a seller's hand cart under a cloth roof */
function nbCart(b, x, z, yaw, kind) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, y, v) => [x + c * u - s * v, y, z + s * u + c * v], K = NIMC, bx = (u, y, v, a, h, w, k, top) => { const p = P(u, 0, v); b.box(p[0], y, p[2], a, h, w, c, s, k, top); };
  bx(0, .78, 0, 1, .1, .56, K.wood, K.wood2); bx(0, .88, 0, 1, .07, .03, K.wood); for (const v of [-.56, .56]) bx(0, .88, v, 1, .09, .025, K.wood);
  for (const u of [-.62, .62]) for (const v of [-.62, .62]) { b.tube(P(u, .37, v - .025), P(u, .37, v + .025), .37, K.dark, 14); b.tube(P(u, .37, v - .03), P(u, .37, v + .03), .31, K.steel, 12); b.tube(P(u, .37, v - .04), P(u, .37, v + .04), .06, K.dark, 6); }
  for (const u of [-.94, .94]) for (const v of [-.5, .5]) b.tube(P(u, .88, v), P(u, 2.02, v), .022, K.steel, 5);
  const roof = { nimbu: K.yel, chaat: K.red, kulfi: K.blue, fruit: K.green }[kind]; bx(0, 2.02, 0, 1.12, .05, .68, roof, roof); for (const v of [-.68, .68]) bx(0, 1.86, v, 1.12, .16, .012, K.white);
  if (kind === 'nimbu') { for (let i = 0; i < 26; i++) { const r = Math.sqrt(nbr()) * .3, a = nbr() * 6.283, q = P(-.45 + Math.cos(a) * r, .98 + (.3 - r) * .5, Math.sin(a) * r * .9); gpBall(b, q, [1, 0], .055, .048, .048, i & 3 ? K.lemon : K.lemon2, 6, 4); } for (const [u, v] of [[.3, -.2], [.58, -.2], [.44, .2]]) { b.tube(P(u, .88, v), P(u, 1.2, v), .11, K.glass, 10); b.tube(P(u, 1.2, v), P(u, 1.24, v), .115, K.red, 10); } b.tube(P(.72, .88, .25), P(.72, 1.1, .25), .14, K.steel, 12); }
  else if (kind === 'chaat') { for (const [u, v, r] of [[-.55, -.15, .2], [-.1, -.2, .17], [.3, -.15, .17], [.65, -.1, .14]]) { b.tube(P(u, .88, v), P(u, 1.08, v), r, K.steel, 12); b.tube(P(u, 1.08, v), P(u, 1.1, v), r * .9, u < -.3 ? K.orange : K.yel, 12); } b.tube(P(-.2, .88, .25), P(-.2, .92, .25), .3, K.dark, 14); for (let i = 0; i < 5; i++) b.tube(P(.5, .88 + i * .012, .28), P(.5, .892 + i * .012, .28), .13, K.white, 10); }
  else if (kind === 'kulfi') { bx(0, .88, 0, .8, .5, .46, K.blue, K.white); bx(-.3, 1.38, 0, .28, .03, .3, K.red); bx(.35, 1.38, 0, .28, .03, .3, K.red); b.tube(P(.85, 1.5, 0), P(.85, 1.62, 0), .05, K.yel, 8); }
  else { for (const [u0, k] of [[-.5, K.orange], [.1, K.lemon], [.62, K.leaf]]) for (let i = 0; i < 14; i++) { const r = Math.sqrt(nbr()) * .24, a = nbr() * 6.283, q = P(u0 + Math.cos(a) * r, .97 + (.24 - r) * .6, Math.sin(a) * r * 1.3); gpBall(b, q, [1, 0], .07, .065, .065, k, 6, 4); } }
  solidBox(x, z, c, s, 1.05, .66, 2.1);
}
/* the fountain: a round basin, a stem, and the big lemon the park is named after, with a leaf */
function nbFountain(b, x, z) {
  const K = NIMC, r = 4.2; gpLathe(b, x, z, [[r + .7, 0], [r + .75, .28], [r + .66, .5], [r + .55, .66], [r + .55, .66], [r + .12, .66], [r + .12, .66], [r, .3]], K.cream, 32, 0, 6.2832, false, 0, true); gpLathe(b, x, z, [[r, .4], [0, .4]], K.wat, 32);
  gpLathe(b, x, z, [[1, .3], [.7, .55], [.42, .9], [.36, 1.3], [.44, 1.5], [.44, 1.5], [1.05, 1.62], [1.3, 1.8], [1.3, 1.8], [1.2, 1.84], [1.2, 1.84], [.4, 1.78]], K.cream2, 20, 0, 6.2832, false, 0, true);
  gpBall(b, [x, 2.72, z], [1, 0], 1.3, .98, .98, K.lemon, 20, 12); for (const s of [-1, 1]) gpBall(b, [x + s * 1.28, 2.72, z], [1, 0], .24, .2, .2, K.lemon2, 10, 6);
  gpBall(b, [x - 1.5, 3.02, z + .22], [.8, .6], .5, .05, .24, K.leaf, 10, 5); b.tube([x - 1.42, 2.76, z], [x - 1.5, 3, z + .1], .03, K.leaf, 5);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, px = x + Math.cos(a) * r * .72, pz = z + Math.sin(a) * r * .72; b.tube([px, .4, pz], [px - Math.cos(a) * .7, 1.9, pz - Math.sin(a) * .7], .04, K.white, 5, .012); }
  solidPoly(Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 6.2832) * (r + .75), z + Math.sin(i / 12 * 6.2832) * (r + .75)]), .9);
}
/* children's corner on sand: two swing frames, a slide, a see-saw, a roundabout */
function nbPlay(b, x, z) {
  const K = NIMC, sw = (cx, cz, t) => { const n = [-t[1], t[0]], Q = (u, v, y) => [cx + t[0] * u + n[0] * v, y, cz + t[1] * u + n[1] * v]; for (const u of [-1.7, 1.7]) for (const v of [-.8, .8]) b.tube(Q(u, v, 0), Q(u, 0, 2.3), .045, K.red, 6); b.tube(Q(-1.7, 0, 2.3), Q(1.7, 0, 2.3), .045, K.red, 6); for (const u of [-.75, .75]) { for (const h of [-.22, .22]) b.tube(Q(u + h, 0, 2.3), Q(u + h, .1, .52), .012, K.dark, 4); const q = Q(u, .1, 0); b.box(q[0], .48, q[2], .26, .04, .12, ...t, K.blue); } for (const u of [-1.7, 1.7]) { const q = Q(u, 0, 0); solidBox(q[0], q[2], t[0], t[1], .12, .8, 2.3); } };
  sw(x - 3, z - 3.6, [1, 0]); sw(x + 3.2, z + 3.6, [.94, .34]);
  { const cx = x + 3.4, cz = z - 2.6; b.box(cx, 0, cz, .45, 1.8, .45, 1, 0, K.yel, K.red); for (let i = 0; i < 6; i++) b.box(cx + .6 + i * .28, 0, cz, .14, 1.8 - (i + 1) * .28, .4, 1, 0, K.red); b.quad([cx - .45, 1.8, cz - .36], [cx - .45, 1.8, cz + .36], [cx - 3.6, .22, cz + .36], [cx - 3.6, .22, cz - .36], K.blue); b.quad([cx - 3.6, .22, cz - .36], [cx - 3.6, .22, cz + .36], [cx - .45, 1.8, cz + .36], [cx - .45, 1.8, cz - .36], K.blue); for (const s of [-.38, .38]) b.tube([cx - .45, 1.95, cz + s], [cx - 3.6, .37, cz + s], .03, K.yel, 5); solidBox(cx - .6, cz, 1, 0, 3, .5, 1.9); }
  { const cx = x - 3.4, cz = z + 2.4; b.box(cx, 0, cz, .1, .62, .16, 0, 1, K.red); b.box(cx, .62, cz, .09, .05, 1.8, 1, 0, K.yel); for (const s of [-1, 1]) { b.box(cx, .67, cz + s * 1.6, .14, .03, .2, 1, 0, K.blue); b.tube([cx - .12, .67, cz + s * 1.25], [cx + .12, .67, cz + s * 1.25], .015, K.dark, 4); } solidBox(cx, cz, 1, 0, .2, 1.8, .8); }
  { const cx = x - .2, cz = z + .4; b.tube([cx, 0, cz], [cx, .7, cz], .06, K.dark, 8); b.tube([cx, .3, cz], [cx, .36, cz], 1.25, K.green, 18); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .4, px = cx + Math.cos(a) * 1.15, pz = cz + Math.sin(a) * 1.15; b.tube([px, .36, pz], [px, .95, pz], .02, K.yel, 5); b.tube([px, .95, pz], [cx, .7, cz], .02, K.yel, 5); } solidPoly(Array.from({ length: 8 }, (_, i) => [cx + Math.cos(i / 8 * 6.2832) * 1.3, cz + Math.sin(i / 8 * 6.2832) * 1.3]), 1); }
}
function nbBuild() {
  NIM.init(); const S = new Grid(170), G = { get: () => null }, PV = new Grid(260), SG = new B(), WT = new B(), K = NIMC, F = NIM.out, s0 = nbS; nbS = 4421;
  const SS = new Proxy({}, { get: (_, f) => (...a) => { const b = S.get(typeof a[0] === 'number' ? a[0] : a[0][0], typeof a[0] === 'number' ? (f === 'box' ? a[2] : a[1]) : a[0][2]); return b[f](...a); } });
  const cl = (m, f, u) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = f; c.polygonOffsetUnits = u; return c; };
  const sign = (x, z, o, hw, y0, y1, uv) => { const R = [o[1], -o[0]], a = [x - R[0] * hw, z - R[1] * hw], c = [x + R[0] * hw, z + R[1] * hw]; SG.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [1, 1, 1], uv); }, UN = [0, .5, 1, .5, 1, 1, 0, 1], UT = [0, 0, .5, 0, .5, .5, 0, .5], UC = [.5, 0, 1, 0, 1, .5, .5, .5];
  /* ---- wall: brick plinth, cream piers, iron railing, a hedge behind it ---- */
  const run = (e, d0, d1) => { const l = d1 - d0; if (l < .8) return; const n = Math.max(1, Math.round(l / 3)), bay = l / n, t = e.t, o = e.o, at = d => [e.a[0] + t[0] * d, e.a[1] + t[1] * d];
    for (let k = 0; k <= n; k++) { const p = at(d0 + k * bay), b = S.get(p[0], p[1]); b.box(p[0], 0, p[1], .27, 1.86, .27, ...t, K.cream); b.box(p[0], 1.86, p[1], .33, .09, .33, ...t, K.brick); b.box(p[0], 1.95, p[1], .2, .13, .2, ...t, K.cream2); if (k === n) break;
      const m = at(d0 + (k + .5) * bay), hl = bay / 2; b.box(m[0], 0, m[1], hl, .56, .2, ...t, k & 1 ? K.brick : K.brick2); b.box(m[0], .56, m[1], hl, .08, .24, ...t, K.cream); for (const y of [.74, 1.6]) b.box(m[0], y, m[1], hl, .05, .03, ...t, K.iron);
      for (let j = 1; j < 8; j++) { const q = at(d0 + (k + j / 8) * bay); b.box(q[0], .64, q[1], .018, 1.14, .018, ...t, K.iron); }
      b.box(m[0] - o[0] * 1.05, 0, m[1] - o[1] * 1.05, hl, .95, .45, ...t, K.hedge); solidBox(m[0] - o[0] * .55, m[1] - o[1] * .55, t[0], t[1], hl + .1, .8, 1.95); } };
  NIM.edge.forEach((e, i) => { let d = 0; for (const g of NIM.gates.filter(g => g.i === i).sort((a, b) => a.d - b.d)) { run(e, d, g.d - g.w / 2 - 1.25); d = g.d + g.w / 2 + 1.25; } run(e, d, e.l); });
  /* ---- gates ---- */
  for (const g of NIM.gates) { const { x, z, t, o, w, kind } = g, H = kind === 'main' ? 4.4 : kind === 'west' ? 3.8 : 2.7, hp = kind === 'south' ? .42 : .62;
    for (const s of [-1, 1]) { const px = x + t[0] * s * (w / 2 + hp), pz = z + t[1] * s * (w / 2 + hp); gpPier(SS, px, 0, pz, t, hp, H, K.brick, K.cream); if (kind !== 'south') gpDome(SS, px, H, pz, hp * 1.05, K.cream, .9, 16); else S.get(px, pz).box(px, H, pz, .3, .2, .3, ...t, K.cream2); solidBox(px, pz, t[0], t[1], hp + .12, hp + .12, H + 1); }
    if (kind !== 'south') { const b = S.get(x, z), y = H - 1.15; b.box(x, y, z, w / 2 + .1, .95, .26, ...t, K.cream); b.box(x, y + .95, z, w / 2 + .3, .12, .34, ...t, K.brick); sign(x + o[0] * .275, z + o[1] * .275, o, w / 2 - .15, y + .1, y + .86, UN); sign(x - o[0] * .275, z - o[1] * .275, [-o[0], -o[1]], w / 2 - .15, y + .1, y + .86, UN); }
    for (const u of kind === 'main' ? [-1.4, 0, 1.4] : kind === 'west' ? [-1.05, 0, 1.05] : [0]) { const px = x + t[0] * u, pz = z + t[1] * u, b = S.get(px, pz); for (let i = 0; i < 4; i++) b.tube([px, i * .22, pz], [px, i * .22 + .22, pz], .085, i & 1 ? K.blk : K.yel, 8); b.tube([px, .88, pz], [px, .93, pz], .1, K.blk, 8); solidBox(px, pz, 1, 0, .1, .1, 1); }
    /* paved apron outside and in */
    foFace(PV.get(x, z), ...[[-w / 2 - 1.2, 6], [w / 2 + 1.2, 6], [w / 2 + 1.2, -4], [-w / 2 - 1.2, -4]].map(([u, v]) => [x + t[0] * u + o[0] * v, .088, z + t[1] * u + o[1] * v]), K.path2, [0, 1, 0]); }
  /* ticket window beside the main gate, outside; the canteen inside */
  { const g = NIM.gates[0], x = g.x + g.t[0] * 5.6 + g.o[0] * 1.9, z = g.z + g.t[1] * 5.6 + g.o[1] * 1.9, b = S.get(x, z), t = g.t, o = g.o, f = [-t[0], -t[1]]; b.box(x, 0, z, 1.25, .5, 1.25, ...t, K.brick); b.box(x, .5, z, 1.2, 2, 1.2, ...t, K.cream); b.box(x, 2.5, z, 1.55, .13, 1.55, ...t, K.brick, K.brick2); b.box(x + f[0] * 1.21, 1.05, z + f[1] * 1.21, .02, .62, .5, ...f, K.dark); b.box(x + f[0] * 1.3, .98, z + f[1] * 1.3, .14, .05, .6, ...f, K.cream2); for (let i = -2; i <= 2; i++) b.box(x + f[0] * 1.23 - f[1] * i * .2, 1.05, z + f[1] * 1.23 + f[0] * i * .2, .012, .62, .012, ...f, K.iron); sign(x + f[0] * 1.215, z + f[1] * 1.215, f, .95, 1.78, 2.34, UT); solidBox(x, z, t[0], t[1], 1.3, 1.3, 2.7); NIM.booth = [x, z]; }
  { const [x, z] = NIM.kiosk, b = S.get(x, z), t = [0, 1], f = [-1, 0]; b.box(x + 1.2, 0, z, 1.5, 2.6, 2.3, ...t, K.cream, K.brick2); b.box(x + 1.2, 0, z, 1.54, .45, 2.34, ...t, K.brick); b.box(x - .32, .95, z, .02, 1.1, 1.7, ...t, K.dark); b.box(x - .5, .88, z, .22, .07, 1.9, ...t, K.wood2); b.quad([x - .3, 2.45, z - 2.3], [x - .3, 2.45, z + 2.3], [x - 1.7, 2.05, z + 2.3], [x - 1.7, 2.05, z - 2.3], K.red); b.quad([x - 1.7, 2.05, z - 2.3], [x - 1.7, 2.05, z + 2.3], [x - .3, 2.45, z + 2.3], [x - .3, 2.45, z - 2.3], K.red); for (const s of [-2.2, 2.2]) b.tube([x - 1.65, 0, z + s], [x - 1.65, 2.05, z + s], .03, K.steel, 5); sign(x - .33, z, f, 1.5, 2.06, 2.5, UC); solidBox(x + 1.1, z, 0, 1, 2.3, 1.6, 3);
    for (const [u, v] of [[-3.6, -1.6], [-3.9, 1.4]]) { const tx = x + u, tz = z + v; b.tube([tx, 0, tz], [tx, .72, tz], .04, K.steel, 6); b.tube([tx, .72, tz], [tx, .76, tz], .45, K.white, 12); for (let i = 0; i < 3; i++) { const a = i * 2.1 + u, sx = tx + Math.cos(a) * .75, sz = tz + Math.sin(a) * .75; b.box(sx, 0, sz, .17, .44, .17, 1, 0, i & 1 ? K.red : K.blue); } solidBox(tx, tz, 1, 0, .45, .45, .8); } }
  /* ---- paving: the mapped footpath up to the gate, the park's walks, round places ---- */
  { const L = NIM.foot.slice(0, 5).filter(q => !LKO0 || !LKO0.open(q[0], q[1])); if (L.length > 1) gpStrip(PV, L, 3.4, .086, K.path, K.path2); }
  for (const P of NIM.paths) gpStrip(PV, P.p, P.w, P.k ? .084 : .087, P.k ? K.jog : K.path, P.k ? K.jog2 : K.path2);
  const disc = (c, r, k, k2 = k, y = .09) => gpLathe(PV.get(c[0], c[1]), c[0], c[1], [[r, y], [0, y]], (j, i) => i & 1 ? k : k2, 28);
  disc(NIM.fountain, 10, K.path, K.path2); disc(NIM.court, 4.6, K.path, K.path2); disc(NIM.play, 8, K.sand); disc(NIM.shelter, 4.4, K.path2);
  /* ---- fountain with flower beds and benches round it ---- */
  { const [x, z] = NIM.fountain; nbFountain(SS, x, z); for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 6.2832, px = x + Math.cos(a) * 11.3, pz = z + Math.sin(a) * 11.3; if (NIM.pdMain(px, pz) < 1.3) continue; const b = S.get(px, pz), t = [-Math.sin(a), Math.cos(a)]; b.box(px, 0, pz, 1.6, .22, .62, ...t, K.brick2); b.box(px, .22, pz, 1.5, .3, .5, ...t, i & 1 ? K.flower : K.hedge); solidBox(px, pz, t[0], t[1], 1.6, .62, .6); }
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832, px = x + Math.cos(a) * 8.4, pz = z + Math.sin(a) * 8.4; if (NIM.pdMain(px, pz) < 1.6) continue; gpBenchAt(SS, px, pz, [-Math.sin(a), Math.cos(a)]); } }
  nbPlay(SS, ...NIM.play); gpChhatri(SS, NIM.shelter[0], NIM.shelter[1], 2.7, K.brick); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39, px = NIM.shelter[0] + Math.cos(a) * 2.7, pz = NIM.shelter[1] + Math.sin(a) * 2.7; solidBox(px, pz, 1, 0, .2, .2, 4); }
  { const [x, z] = NIM.court; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 2.2, px = x + Math.cos(a) * 3.7, pz = z + Math.sin(a) * 3.7; if (NIM.pdMain(px, pz) < 1.5) continue; gpBenchAt(SS, px, pz, [-Math.sin(a), Math.cos(a)]); } }
  for (const [x, z, t] of NIM.seats) gpBenchAt(SS, x, z, t);
  /* litter bins by the main paths */
  nbAlong(NIM.paths[1].p, 61, (x, z, t) => { const px = x - t[1] * 2.2, pz = z + t[0] * 2.2; if (!NIM.clear(px, pz, .5) || NIM.pd(px, pz) < .4) return; const b = S.get(px, pz); b.tube([px, 0, pz], [px, .8, pz], .22, K.green, 10, .27); b.tube([px, .8, pz], [px, .84, pz], .29, K.dark, 10); solidBox(px, pz, 1, 0, .28, .28, .9); });
  /* ---- outside: sellers' carts by the way to the main gate, e-rickshaws and autos waiting at the west gate ---- */
  const free = (x, z, r) => !onRoad(x, z, r) && !(LKO0 && LKO0.open(x, z)) && !pushOut(x, z, r).hit && !NIM.in(x, z);
  { const L = NIM.foot.slice(1, 5).reverse(), kinds = ['nimbu', 'chaat', 'kulfi', 'fruit']; let i = 0; nbAlong(L, 5.6, (x, z, t) => { if (i > 3) return; const s = i === 2 ? -1 : 1, px = x + t[1] * s * 3.5, pz = z - t[0] * s * 3.5; if (!free(px, pz, 1.5)) return; nbCart(SS, px, pz, Math.atan2(t[1], t[0]) + (nbr() - .5) * .3, kinds[i++]); }); NIM.log.carts = i; }
  { const g = NIM.gates[1], park = (kind, d, v) => { const x = g.x + g.t[0] * d + g.o[0] * v, z = g.z + g.t[1] * d + g.o[1] * v; if (pushOut(x, z, 1).hit) return; const k = Math.floor(x / 150) + ',' + Math.floor(z / 150), a = Math.atan2(-g.t[1], -g.t[0]) + (nbr() - .5) * .16; if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push({ kind, x, z, tx: Math.cos(a), tz: Math.sin(a), c: nbr(), nb: 1 }); };
    park('erick', 7, 2.7); park('erick', 10.6, 2.7); park('auto', 14.2, 2.7); park('erick', 18, 2.7); for (let i = 0; i < 5; i++) park('moto', -6 - i * .95, 2.2);
    const c = [g.x - g.t[0] * 15 + g.o[0] * 2.4, g.z - g.t[1] * 15 + g.o[1] * 2.4]; if (free(c[0], c[1], 1.2)) nbCart(SS, c[0], c[1], Math.atan2(g.t[1], g.t[0]), 'nimbu'); }
  /* a horse cart waiting by the main gate, as on the cobbled ground */
  if (typeof ocTonga === 'function') { const x = -1836.1, z = -4570, a = .98; if (free(x, z, .9)) { const w = new B(); ocTonga(w, x, z, a); add(surface, w, MAT.solid, { cast: 1, recv: 1, far: .5 }); solidBox(x + Math.cos(a) * .6, z + Math.sin(a) * .6, Math.cos(a), Math.sin(a), 2.5, .75, 1.6); NIM.log.tonga = 1; } }
  S.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1, far: .7 })); PV.each(b => add(surface, b, cl(CM.sett, -3, -12), { recv: 1 }));
  const HFn = typeof HF !== 'undefined' ? HF : FONT, tx = canvas(1024, 512, g => { g.fillStyle = '#1f4a2f'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#e9d9b0'; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 236); g.fillStyle = '#f4e6c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 104px ${HFn}`; g.fillText('नींबू पार्क', 512, 96, 940); g.font = `700 54px ${FONT}`; g.fillText('NEEBU PARK', 512, 196, 900);
    g.fillStyle = '#f1ead6'; g.fillRect(0, 256, 512, 256); g.fillStyle = '#8a2a1e'; g.font = `800 92px ${HFn}`; g.fillText('टिकट घर', 256, 330, 480); g.font = `700 52px ${FONT}`; g.fillText('TICKET  ₹10', 256, 446, 480);
    g.fillStyle = '#8a2a1e'; g.fillRect(512, 256, 512, 256); g.fillStyle = '#ffe9b0'; g.font = `800 96px ${HFn}`; g.fillText('कैंटीन', 768, 336, 480); g.font = `700 50px ${HFn}`; g.fillText('चाय · नाश्ता · शिकंजी', 768, 448, 480); });
  add(surface, SG, new T3.MeshLambertMaterial({ map: tx, vertexColors: true, side: T3.DoubleSide }), { far: .6 }); nbS = s0;
  NIM.log.seats = NIM.seats.length; NIM.log.lamps = NIM.lampAt.length;
}
/* palms round the fountain, a row of small trees inside the west wall */
NIM.plant = (kinds, leafM, frondM) => {
  NIM.init(); const L = [], palm = kinds.findIndex(k => k.palm), [x, z] = NIM.fountain; for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 6.2832, px = x + Math.cos(a) * 13.2, pz = z + Math.sin(a) * 13.2; if (NIM.pd(px, pz) > 1.2 && NIM.in(px, pz)) L.push([px, pz, palm < 0 ? 2 : palm]); }
  const h = hbS; hbS = 2687; hbPlant(kinds, leafM, frondM, L, [x, z], 60); hbS = h; NIM.log.palms = L.length;
};
ROADSIDE.push({ name: 'Neebu Park', hit: NIM.hit, lamps: NIM.lamps, build: nbBuild, plant: NIM.plant });

/* ---------- the flyover's piers ----------
   flyover.js sets a pier only where no mapped road is near. Here the map has the two one-way streets below running almost
   under the deck, so it finds hardly any place. After it has built, the gaps are filled: a pier on the deck's centre line every
   24 m, left out where a street crosses below. Traffic on wide one-way roads keeps clear of solids by itself (laneRoom in city.js). */
function nbPiers() {
  const f = NIM.fo; if (!f || !f.p) return; const E = FO.cut(f, 0, 4), R = new Grid(300), K = NIMC, own = FO.sol.filter(o => o.a === .85 && o.b === 1.05 && foNear(f.p[0], o.x, o.z).q < 1.5).map(o => foNear(f.p[0], o.x, o.z).d);
  const okAt = (e) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ax, az, bx, bz, h, id] of RI.get(rk(e.x + i * 40, e.z + j * 40)) || []) { if (id === NIM.fid) continue; const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, t = clamp(((e.x - ax) * dx + (e.z - az) * dz) / (l * l), 0, 1), q = Math.hypot(ax + dx * t - e.x, az + dz * t - e.z), r = D.roads[id], par = Math.abs(dx * e.t[0] + dz * e.t[1]) / l; if (r && r[1] === 1 && r[0] >= 7 && par > .9) continue; if (q < h + 1.8) return false; } return true; };
  let last = null, n = 0, skip = 0; for (let k = 2; k < E.length - 2; k++) { const e = E[k]; if (f.closed(e.d) || e.y < 3.6) { last = null; continue; } if (last === null) { last = e.d - 12; }
    const near = own.find(d => Math.abs(d - e.d) < 13); if (near !== undefined) { last = Math.max(last, near); continue; } if (e.d - last < 24) continue; if (!okAt(e)) { if (e.d - last > 60) { skip++; last = e.d - 24; } continue; }
    const b = R.get(e.x, e.z), t = e.t, y = e.y - .9; b.box(e.x, 0, e.z, .75, y - 1, .95, ...t, K.conc2); b.box(e.x, 0, e.z, .85, .8, 1.05, ...t, K.conc3); for (let j = 0; j < 4; j++) b.box(e.x, y - 1 + j * .27, e.z, .8, .28, 1.2 + j * .75, ...t, K.conc); for (let j = 0; j < 6; j++) b.box(e.x + t[0] * (j - 2.5) * .62, 0, e.z + t[1] * (j - 2.5) * .62, .31, .28, 1.35, ...t, j & 1 ? K.yel : K.blk);
    FO.sol.push({ x: e.x, z: e.z, tx: t[0], tz: t[1], a: .85, b: 1.05, lo: -1, h: y - .2 }); last = e.d; n++; }
  NIM.okAt = okAt;
  R.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1 })); NIM.log.piers = n; NIM.log.piersFO = own.length; NIM.log.noPier = skip;
}
/* ---------- the road under the flyover, and the boards at its two ends ----------
   Under the open part a kerbed island with a railing runs along the centre line between the two one-way streets, as under most
   city flyovers; it stops 8 m short of every street that crosses. At the foot of each ramp a board over the road names where it goes.
   Island, railing and boards are guesses: no photo of this flyover was seen. */
function nbRoute() {
  const f = NIM.fo; if (!f || !f.p || !NIM.okAt) return; const E = FO.cut(f, 0, 4), R = new Grid(300), S = new B(), K = NIMC, iron = col('#2f6b46'), P = FO.at2, ok = E.map(e => !f.closed(e.d) && e.y >= 3.6 && NIM.okAt(e)); let n = 0;
  for (let k = 3; k < E.length - 4; k++) { if (![-2, -1, 0, 1, 2, 3].every(j => ok[k + j])) continue; const e = E[k], g = E[k + 1], mx = (e.x + g.x) / 2, mz = (e.z + g.z) / 2, l = Math.hypot(g.x - e.x, g.z - e.z) || 1, t = [(g.x - e.x) / l, (g.z - e.z) / l], b = R.get(mx, mz);
    b.box(mx, 0, mz, l / 2, .26, .55, ...t, k & 1 ? K.yel : K.blk); b.box(mx, .26, mz, l / 2, .03, .5, ...t, K.conc); for (const y of [.62, 1.02]) b.box(mx, y, mz, l / 2, .05, .03, ...t, iron); b.box(e.x, .26, e.z, .04, .82, .04, ...t, iron);
    FO.sol.push({ x: mx, z: mz, tx: t[0], tz: t[1], a: l / 2, b: .5, lo: -1, h: 1.05 }); n++; }
  const sign = (d, w, row) => { let e = E[0]; for (const q of E) if (Math.abs(q.d - d) < Math.abs(e.d - d)) e = q; const b = R.get(e.x, e.z), top = e.y + 6.3, N = [e.t[0] * w, e.t[1] * w]; for (const o of [-f.hw - .15, f.hw + .15]) { const q = P(e, o, 0); b.box(q[0], e.y + .85, q[2], .09, top - e.y - .85, .09, ...e.t, K.conc3); } b.box(e.x, top - .2, e.z, .08, .2, f.hw + .3, ...e.t, K.conc3); b.box(e.x, e.y + 4.55, e.z, .05, 1.6, 3, ...e.t, K.conc3);
    const a = P(e, -2.9, e.y + 4.6), c = P(e, 2.9, e.y + 4.6), sh = p => [p[0] + N[0] * .12, p[1], p[2] + N[1] * .12], up = p => [p[0], p[1] + 1.5, p[2]], right = [N[1], -N[0]], flip = (c[0] - a[0]) * right[0] + (c[2] - a[2]) * right[1] < 0, [l, r] = (flip ? [c, a] : [a, c]).map(sh), v0 = 1 - (row + 1) / 2, v1 = 1 - row / 2; S.quad(l, r, up(r), up(l), [1, 1, 1], [0, v0, 1, v0, 1, v1, 0, v1]); };
  sign(40, -1, 0); sign(f.L - 44, 1, 1);
  R.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1 }));
  const tx = canvas(1024, 512, g => [['चौक · नींबू पार्क', 'CHOWK · NEEBU PARK'], ['हैदरगंज', 'HAIDERGANJ']].forEach((q, i) => { const y = i * 256; g.fillStyle = '#0d5a34'; g.fillRect(0, y, 1024, 256); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(14, y + 14, 996, 228); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 92px ${HF}`; g.fillText(q[0], 512, y + 92, 940); g.font = `700 56px ${HF}`; g.fillText(q[1], 512, y + 184, 940); }));
  add(surface, S, new T3.MeshLambertMaterial({ map: tx, vertexColors: true, side: T3.DoubleSide }), { far: .6 }); NIM.log.island = n;
  /* walkers on the streets beside the island keep to the outer kerb: the inner one is the island */
  { const o = {}; let w = 0; for (const q of PATHS) { if (q.side || q.id === NIM.fid || !q.L || !q.cum) continue; let a = 0, m = 0, s = 0; for (let d = 0; d <= q.L; d += 12) { alongRoad(q, d, 0, o); const c = foNear(f.p[0], o.x, o.z); m++; if (c.q < 9 && !c.end) { a++; alongRoad(q, d, 3, o); s += foNear(f.p[0], o.x, o.z).q > c.q ? 1 : -1; } } if (a > m * .6 && s) { q.side = s > 0 ? 1 : -1; w++; } } NIM.log.kerbSide = w; }
}
if (NIM.fo) { const fb = FO.build; FO.build = () => { fb(); try { nbPiers(); nbRoute(); nbLane(); } catch (e) { console.error('neebu.js flyover', e); } }; }

/* start place and the name on the screen */
addEventListener('load', () => { try { if (typeof OLDHI !== 'undefined') OLDHI['Neebu Park'] = 'नींबू पार्क'; if (typeof START === 'undefined' || START.some(q => q[0] === 'neebu')) return; const q = ['neebu', 'Neebu Park', -1830.5, -4545.5, -1841.1, -4536.7]; START.push(q); const s = document.getElementById('sStart'); if (s && s.options.length && ![...s.options].some(o => o.value === 'neebu')) ([...s.querySelectorAll('optgroup')].find(g => g.label === 'Old city') || s).append(new Option(q[1], q[0])); } catch (e) { console.error(e); } });
