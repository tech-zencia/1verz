/* Husainabad, the clock tower side: the 67 m brick tower, the stepped tank with its two pavilions, the red forecourt,
   the lawns under trees between them and the cream pavilion at the tank's corner, after photos and the satellite map.
   Everything is laid out in the tank's own frame: u towards the tower, v towards Husainabad Trust Road (metres).
   Uses its own random numbers, so nothing elsewhere in the city moves.  Load after oldcity.js. */
'use strict';
let hbS = 1881; const hr = () => (hbS = hbS * 16807 % 2147483647) / 2147483647;
const HB = { o: [-2261.5, -4917.5], r: [.8944, .4472], f: [-.4472, .8944], N: 20, top: .15, st: .232, trees: [], box: [], lawn: [], ring: [] };
HB.P = (u, v) => [HB.o[0] + HB.r[0] * u + HB.f[0] * v, HB.o[1] + HB.r[1] * u + HB.f[1] * v];
HB.L = (x, z) => { const a = x - HB.o[0], b = z - HB.o[1]; return [a * HB.r[0] + b * HB.r[1], a * HB.f[0] + b * HB.f[1]]; };
HB.tower = HB.L(-2184.8, -4877.8);
/* water's edge and rim of the steps, corner by corner; between them the steps run in a zigzag, as they really do */
{
  const q = [[27, 8, 43, 8], [27, 17, 37, 20], [27, 25, 42, 36], [20, 32, 32, 50], [12, 32, 16, 46], [4.5, 32, 11, 52], [4.5, 43, 7, 54]], w = 1.16, R = [];
  for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const s = q.map(([u, v, U, V]) => [u * a, v * b, U * a * (a < 0 ? w : 1), V * b]); R.push(...(a * b > 0 ? s : s.reverse())); }
  HB.edge = R; HB.at = t => R.map(e => [lerp(e[0], e[2], t), lerp(e[1], e[3], t)]);      // t = 0 at the water, 1 at the rim
  for (let j = 0; j <= HB.N; j++) HB.ring.push(HB.at(1 - j / HB.N * .92));
  HB.wall = HB.at(.03);
}
if (LKO0) LKO0.tank = HB.ring[0].map(q => HB.P(...q));
const hbIn = (p, u, v) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > v !== p[j][1] > v && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; };
const hbBlock = (u, v) => Math.abs(v) < 8 && (u > 27 && u < 43.2 || u < -27 && u > -50.1);
/* lawns with a low stone kerb: corners in u, v */
HB.lawn = [[[56.5, -40], [73, -40], [73, -6], [56.5, -6]], [[56.5, 6], [73, 6], [73, 62], [57, 62]], [[-68, -40], [-54, -34], [-54, 34], [-68, 40]], [[-58, 42], [-40, 46], [-40, 58], [-58, 58]], [[103, -34], [138, -34], [138, -6], [103, -6]], [[103, 6], [138, 6], [138, 52], [103, 60]]];
/* height of the ground here, or null where this file lays nothing out */
HB.y = (x, z) => {
  const [u, v] = HB.L(x, z); if (u < -72 || u > 142 || Math.abs(v) > 75) return null;
  if (hbBlock(u, v)) return .17;
  if (hbIn(HB.ring[0], u, v)) { let a = 0, b = HB.N; while (a < b) { const m = a + b + 1 >> 1; hbIn(HB.ring[m], u, v) ? a = m : b = m - 1; } return HB.top - HB.st * Math.min(a + 1, HB.N); }
  const d = Math.max(Math.abs(u - HB.tower[0]), Math.abs(v - HB.tower[1])); if (d < 9.2) return d < 7 ? .9 : d < 8.1 ? .6 : .32;
  if (HB.lawn.some(p => hbIn(p, u, v))) return .3;
  return u > -53 && u < 45 && Math.abs(v) < 56 || u > 74.5 && u < 100.5 && v > -13 && v < 72 ? .16 : null;
};
/* trees and parked things that would stand in the tank, on the forecourt or in the pavilions */
const hbHit = (x, z) => { const [u, v] = HB.L(x, z); if (u < -60 || u > 104 || v < -58 || v > 76) return false; return hbIn(HB.ring[0], u, v) || u > 73.5 && u < 101.5 && v > -14 || u > 18 && u < 40 && v > 54 && v < 69 || u > -53 && u < 45 && Math.abs(v) < 53; };
/* the red forecourt lies open to the road: no roadside wall across it */
HB.open = (x, z) => { const [u, v] = HB.L(x, z); return u > 72 && u < 103 && v > 55 && v < 110; };
/* run f without moving the city's random numbers; n = how many the old shape in its place used up */
function hbOwn(f, n) { const s = seed; seed = 67; const r = f(); seed = s; for (let i = 0; i < n; i++) rnd(); return r; }
const HBC = Object.fromEntries(Object.entries({ br: '#b96a40', br2: '#98502f', cr: '#ecdcb6', cu: '#a05a34', cu2: '#7d4226', dk: '#1d1511', st: '#c9b294', s1: '#b5705c', s2: '#c2836b', s3: '#a56350', s4: '#ad7a66', wall: '#a9705f', cap: '#c49383', cream: '#ead9ae', iron: '#17191a' }).map(([k, v]) => [k, col(v)]));

/* ---------- the clock tower ---------- */
function hbTower() {
  const b = new OCB(-2184.8, -4877.8, -.447, .894), C = HBC, W = [1, 1, 1];
  /* the four faces: side(i) turns (along the face, up, out of it) into the tower's frame */
  const side = i => (s, y, o) => i === 0 ? [s, y, o] : i === 1 ? [o, y, -s] : i === 2 ? [-s, y, -o] : [-o, y, s], S4 = f => { for (let i = 0; i < 4; i++) f(side(i), i); };
  const wall = (h0, h1, y0, y1, c, n = 1, m = 1) => S4(P => { for (let j = 0; j < m; j++) { const a = lerp(h0, h1, j / m), e = lerp(h0, h1, (j + 1) / m), ya = lerp(y0, y1, j / m), yb = lerp(y0, y1, (j + 1) / m); for (let i = 0; i < n; i++) { const p = -1 + 2 * i / n, q = -1 + 2 * (i + 1) / n; b.q(P(p * a, ya, a), P(q * a, ya, a), P(q * e, yb, e), P(p * e, yb, e), W, b.uv(c)); } } });
  const band = (h, y0, y1, o, k) => b.band(-h, h, -h, h, y0, y1, o, k), bx = (P, s, y, o, a, hh, d, k) => { const A = (x, yy, q) => P(s + x * a, y + yy * hh, o + q * d); for (const [p, q, r, t] of [[[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[-1, 0, 0], [-1, 0, 1], [-1, 1, 1], [-1, 1, 0]], [[-1, 1, 1], [1, 1, 1], [1, 1, 0], [-1, 1, 0]], [[-1, 0, 0], [1, 0, 0], [1, 0, 1], [-1, 0, 1]]]) b.q(A(...p), A(...q), A(...r), A(...t), k); };
  /* round-headed window laid on a face: dark glass, a frame round it, bars across */
  const win = (P, s, y0, hw, hs, rise, o, fr = .3, k = C.cr, bars = 1) => {
    const p = b.prof(hw, hs, rise, .1, 14), q = b.prof(hw + fr, hs, rise + fr, .1, 14); for (let i = 0; i < p.length - 1; i++) { b.q(P(s + p[i][0], y0 + p[i][1], o + .1), P(s + p[i + 1][0], y0 + p[i + 1][1], o + .1), P(s + q[i + 1][0], y0 + q[i + 1][1], o + .1), P(s + q[i][0], y0 + q[i][1], o + .1), k); b.q(P(s + q[i][0], y0 + q[i][1], o + .1), P(s + q[i + 1][0], y0 + q[i + 1][1], o + .1), P(s + q[i + 1][0], y0 + q[i + 1][1], o - .1), P(s + q[i][0], y0 + q[i][1], o - .1), k); b.q(P(s, y0, o + .04), P(s, y0, o + .04), P(s + p[i + 1][0], y0 + p[i + 1][1], o + .04), P(s + p[i][0], y0 + p[i][1], o + .04), C.dk); }
    if (bars) { bx(P, s, y0, o + .04, .06, hs + rise * .9, .05, k); for (const y of [hs * .5, hs]) bx(P, s, y0 + y, o + .04, hw, .09, .05, k); }
  };
  for (const [h, y] of [[9.2, .32], [8.1, .6], [7, .9]]) b.blk(-h, h, 0, y, -h, h, C.st);
  wall(4.85, 4.7, .9, 2, 'brk', 2); band(4.7, 1.9, 2.15, .12, C.br2); wall(4.55, 3.85, 2.1, 10.2, 'brk', 2, 2);
  /* balconies on stone brackets, one to a face, and a round one at every corner */
  band(3.85, 10, 10.4, .55, C.cr);
  S4(P => {
    for (let i = -2; i <= 2; i++) for (const [y, d, a] of [[9.3, 1.25, .17], [8.6, .85, .15], [7.9, .5, .13]]) bx(P, i * .82, y, 3.8, a, .72, d, C.cr);
    bx(P, 0, 10, 3.6, 2.15, .32, 1.7, C.cr); bx(P, 0, 11.35, 5.05, 2.15, .16, .25, C.cr); bx(P, 0, 10.3, 5.12, 2.05, 1.05, .1, C.s2); for (let i = -4; i <= 4; i++) bx(P, i * .5, 10.32, 5.1, .06, 1.05, .2, C.cr); for (const t of [-1, 1]) { bx(P, t * 2.08, 10.3, 3.6, .07, 1.05, 1.6, C.cr); }
  });
  for (const u of [-3.9, 3.9]) for (const v of [-3.9, 3.9]) { b.turn(u, v, [[.1, 7.4], [.45, 8.2], [.5, 8.6], [.8, 9.2], [.85, 9.6], [1.15, 10.1], [1.15, 10.4], [1.02, 10.4], [1.02, 11.35], [1.2, 11.35], [1.2, 11.55], [0, 11.6]], 8, [C.br, C.cr, C.br, C.cr, C.br, C.cr, C.cr, C.s2, C.cr, C.cr, C.br2], 1, .39); }
  /* the plain tapering shaft */
  wall(3.62, 3.24, 10.4, 31.5, 'brk', 1, 3); S4(P => { win(P, 0, 11.6, 1.05, 1.9, 1.05, 3.58, .75, C.br2); for (const s of [-2.2, -.75, .75, 2.2]) { const h = 3.27; bx(P, s, 30.1, h, .17, .34, .12, C.br2); } });
  band(3.2, 31.4, 32.2, .16, C.cr); wall(3.24, 3.22, 32.2, 35.6, 'brW'); band(3.2, 35.6, 36.3, .16, C.cr);
  wall(3.22, 3.2, 36.3, 42.6, 'ckf'); band(3.2, 42.6, 43.1, .3, C.cr);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.turn(u * 3.5, v * 3.5, [[.07, 42.6], [.07, 43.6], [.2, 43.7], [0, 44.1]], 6, C.iron); }
  /* belfry: an open arch to a face with a slim niche on each side */
  wall(3.2, 3.18, 43.1, 48.6, 'brk'); S4(P => { win(P, 0, 43.5, .95, 2.4, 1, 3.19, .28, C.br2, 0); bx(P, 0, 43.5, 3.24, .95, .8, .06, C.cr); for (const t of [-1, 1]) win(P, t * 2.3, 44, .27, 1.7, .45, 3.19, .12, C.cr, 0); for (const y of [45.5, 47.9]) for (const t of [-1, 1]) bx(P, t * 2.3 + (y > 46 ? 0 : 0), y + (y < 46 ? 1.2 : 0), 3.17, .85, .22, .07, C.cr); });
  band(3.18, 48.5, 49, .3, C.cr); wall(3.25, 3.25, 49, 52.8, 'brO'); band(3.25, 52.7, 53.2, .3, C.br2); band(3.25, 53.2, 53.6, .65, C.cr); b.q([-3.8, 53.6, 3.8], [3.8, 53.6, 3.8], [3.8, 53.6, -3.8], [-3.8, 53.6, -3.8], C.br2);
  for (const u of [-3.1, 3.1]) for (const v of [-3.1, 3.1]) { b.turn(u, v, [[.72, 53.6], [.72, 54.3], [.55, 54.4], [.55, 55], [.7, 55.1]], 8, [C.br, C.cr, C.br, C.cr], 1, .39); b.dome(u, v, 55.1, .62, C.cu, 10, 1.05, C.cu2); }
  /* the small upper storey, its copper dome and the weather vane */
  const up = 2.05; wall(up, up, 53.6, 58, 'brk'); S4(P => { win(P, 0, 54.1, .72, 1.5, .75, up, .24, C.cr, 0); bx(P, 0, 54.1, up + .04, .72, .7, .05, C.cr); }); band(up, 57.8, 58.3, .3, C.cr); for (const u of [-up, up]) for (const v of [-up, up]) b.turn(u, v, [[.24, 58.2], [.2, 59], [.3, 59.1], [0, 59.7]], 6, C.br2);
  b.turn(0, 0, [[2.1, 58.3], [1.7, 58.6], [1.6, 59.5], [1.9, 59.7], [1.75, 60]], 16, [C.br, C.br, C.cr, C.cr], 0); b.rib(0, 0, 59.9, 1.85, C.cu, C.cu2, 1, 14, C.cu2);
  b.turn(0, 0, [[.09, 62.3], [.07, 63.6], [.42, 63.75], [.42, 64.05], [.06, 64.4], [.05, 67]], 8, C.cu2); b.q([-1.1, 66.1, 0], [.9, 66.1, 0], [1.3, 66.6, 0], [-1.1, 66.5, 0], OCK.gold); b.q([.9, 65.8, 0], [1.6, 66.3, 0], [.9, 66.9, 0], [.9, 66.3, 0], OCK.gold);
  /* iron posts and a slack chain round the steps, open in the middle of each side */
  S4(P => { for (const t of [-1, 1]) { const L = [12.6, 9.6, 6.6, 3.6].map(s => s * t); L.forEach((s, i) => { const p = P(s, 0, 12.6); b.turn(p[0], p[2], [[.13, 0], [.13, .2], [.08, .25], [.08, .95], [.13, 1], [.13, 1.1], [0, 1.25]], 6, C.iron); if (i) { const g = j => { const e = j / 6; return P(lerp(L[i - 1], s, e), .92 - .5 * 4 * e * (1 - e), 12.6); }; for (let j = 0; j < 6; j++) { const p = g(j), q = g(j + 1); b.q(p, q, [q[0], q[1] + .09, q[2]], [p[0], p[1] + .09, p[2]], C.iron); } } }); const p = P(t * 8.1, 0, 12.6), q = P(t * 12.6, 0, 12.6); b.sol(Math.min(p[0], P(t * 3.6, 0, 12.6)[0]) - .08, Math.max(q[0], P(t * 3.6, 0, 12.6)[0]) + .08, Math.min(q[2], P(t * 3.6, 0, 12.6)[2]) - .08, Math.max(q[2], P(t * 3.6, 0, 12.6)[2]) + .08, 1); } });
  b.sol(-4.7, 4.7, -4.7, 4.7, 60); return b;
}

/* ---------- the tank ---------- */
function hbTank() {
  const b = new OCB(...HB.o, ...HB.f), w = new B(), C = HBC, R = HB.ring, N = HB.N, Y = j => HB.top - HB.st * j, M = HB.edge.length, tone = [C.s1, C.s2, C.s3, C.s1, C.s4, C.s1], Q = (p, y) => [p[0], y, p[1]], mid = (a, c, t) => [lerp(a[0], c[0], t), lerp(a[1], c[1], t)];
  /* stone panels between posts, as round the water and along the pavilion roofs */
  const fence = (a, c, y, h, k = C.wall, cap = C.cap) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 2)), t = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], o = [-t[1], t[0]], G = (s, d) => [a[0] + t[0] * s + o[0] * d, a[1] + t[1] * s + o[1] * d];
    const slab = (s0, s1, d, y0, y1, k) => { for (const e of [d, -d]) b.q(Q(G(s0, e), y0), Q(G(s1, e), y0), Q(G(s1, e), y1), Q(G(s0, e), y1), k); b.q(Q(G(s0, d), y1), Q(G(s1, d), y1), Q(G(s1, -d), y1), Q(G(s0, -d), y1), k); for (const s of [s0, s1]) b.q(Q(G(s, d), y0), Q(G(s, -d), y0), Q(G(s, -d), y1), Q(G(s, d), y1), k); };
    for (let i = 0; i < n; i++) { const s = i * L / n, e = (i + 1) * L / n, m = .86 + hr() * .24; slab(s, e, .05, y + .08, y + h * .84, k.map(v => v * m)); slab(s, e, .08, y + h * .84, y + h * .93, cap); } for (let i = 0; i <= n; i++) slab(i * L / n - .1, i * L / n + .1, .11, y, y + h, cap);
    const m = b.P(...[(a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2]), d = [b.r[0] * t[0] + b.f[0] * t[1], b.r[1] * t[0] + b.f[1] * t[1]]; OCS.push([m[0], m[2], d[0], d[1], L / 2 + .1, .1, 1.2]);      /* solid tops are measured from the street, not from the water */
  };
  for (let i = 0; i < M; i++) {
    const i1 = (i + 1) % M, e = HB.edge[i], g = HB.edge[i1], pav = Math.abs(e[1]) === 8 && Math.abs(g[1]) === 8 && e[0] === g[0];
    fence(HB.wall[i], HB.wall[i1], Y(N), 1.05); if (pav) { const p = HB.at(.08), q = HB.at(0); b.q(Q(p[i], Y(N)), Q(p[i1], Y(N)), Q(q[i1], Y(N)), Q(q[i], Y(N)), C.s4); b.q(Q(q[i], Y(N)), Q(q[i1], Y(N)), Q(q[i1], Y(N) - 1), Q(q[i], Y(N) - 1), C.s3); continue; }
    for (let j = 0; j < N; j++) {
      const a = R[j][i], c = R[j][i1], a1 = R[j + 1][i], c1 = R[j + 1][i1], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.4));
      for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, m = .86 + hr() * .24, k = tone[hr() * 6 | 0].map(v => v * m), p = mid(a, c, t0), q = mid(a, c, t1); b.q(Q(p, Y(j + 1)), Q(q, Y(j + 1)), Q(q, Y(j)), Q(p, Y(j)), k.map(v => v * .6)); b.q(Q(p, Y(j + 1)), Q(q, Y(j + 1)), Q(mid(a1, c1, t1), Y(j + 1)), Q(mid(a1, c1, t0), Y(j + 1)), k); }
    }
    /* flat ledge outside the fence, then the wall that goes down into the water */
    const a = R[N][i], c = R[N][i1], p = HB.at(0); b.q(Q(a, Y(N)), Q(c, Y(N)), Q(p[i1], Y(N)), Q(p[i], Y(N)), C.s4); b.q(Q(p[i], Y(N)), Q(p[i1], Y(N)), Q(p[i1], Y(N) - 1), Q(p[i], Y(N) - 1), C.s3);
  }
  /* iron posts along the rim: people walk through, cars do not */
  for (let i = 0; i < M; i++) { const a = R[0][i], c = R[0][(i + 1) % M]; const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.45)); for (let s = 0; s < n; s++) { const p = mid(a, c, s / n), q = [p[0] * 1.006, p[1] * 1.006]; b.turn(...q, [[.1, .1], [.075, .2], [.075, .72], [.11, .76], [0, .92]], 6, C.iron); const x = HB.P(...q); OCS.push([x[0], x[1], 1, 0, .07, .07, 1]); } }
  poly(w, HB.at(0).flatMap(q => HB.P(...q)), Y(N) - .45, col('#4a6e35')); upward(w); add(surface, w, CM.water, { recv: 1 });
  /* the two pavilions that stand out over the steps: arches below, an open terrace on top */
  for (const [u0, u1, n] of [[27, 43, 5], [-27, -50, 5]]) {
    const s = Math.sign(u0), y0 = Y(N) - .9, F = (v0, v1, a, e, c, n, k) => { const p = s > 0 ? [u0, v1] : [u0, v0], q = s > 0 ? [u0, v0] : [u0, v1]; b.face(p, q, a, e, c, n, k); };
    F(-8, 8, y0, Y(N) + .2, null, 1, C.s3); F(-8, 8, Y(N) + .2, -.55, 'imArc', n); F(-8, 8, -.55, .15, null, 1, C.cream); b.ledge(...(s > 0 ? [[u0, 8], [u0, -8]] : [[u0, -8], [u0, 8]]), -.75, -.5, .22, C.cr);
    for (const t of [-8, 8]) for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const a = lerp(u0, u1, i / 6), e = lerp(u0, u1, (i + 1) / 6), h = (.15 - y0) / 8, m = .85 + hr() * .25; b.q([a, y0 + j * h, t], [e, y0 + j * h, t], [e, y0 + j * h + h, t], [a, y0 + j * h + h, t], C.s4.map(v => v * m)); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = lerp(u0, u1, i / 8), e = lerp(u0, u1, (i + 1) / 8), m = .88 + hr() * .2; b.q([a, .16, -8 + j * 2], [e, .16, -8 + j * 2], [e, .16, -6 + j * 2], [a, .16, -6 + j * 2], (i + j & 1 ? C.s1 : C.s2).map(v => v * m)); }
    fence([u0 + s * .2, -7.8], [u0 + s * .2, 7.8], .16, 1); for (const t of [-7.8, 7.8]) fence([u0 + s * .2, t], [u1, t], .16, 1);
    if (s > 0) { b.blk(19, u0, y0, -3.35, -6, 6, C.cream); b.band(19, u0, -6, 6, -3.55, -3.3, .18, C.cr); for (let i = 0; i < 6; i++) b.face([19 - .02, -5.8 + i * 2 + 1.6], [19 - .02, -5.8 + i * 2], y0 + .7, -3.65, null, 1, C.s2); fence([19.2, -5.8], [19.2, 5.8], -3.35, .8, C.cream, C.cr); for (const t of [-5.8, 5.8]) fence([19.2, t], [u0, t], -3.35, .8, C.cream, C.cr); }
  }
  /* fountain pipes in the middle of the water */
  b.blk(-1, 1, Y(N) - .7, Y(N) - .25, -8, 8, C.st); for (let i = 0; i < 7; i++) b.turn(0, -7 + i * 2.33, [[.1, Y(N) - .3], [.06, Y(N) + .5]], 6, C.iron);
  return b;
}

/* ---------- the cream pavilion at the road corner of the tank ---------- */
function hbPavilion() {
  const b = new OCB(...HB.P(29, 61.5), ...HB.f), C = HBC; b.blk(-9, 9, 0, .5, -4.6, 4.6, C.st); b.blk(-8.6, 8.6, .5, 4.6, -4, 4, C.cream, 'imArc', 2.9, OCK.roof); b.band(-8.6, 8.6, -4, 4, 4.4, 4.75, .5, C.cr); b.para(-8.6, 8.6, -4, 4, 4.75, 1, 'imPar', C.cr, 2.4, 15, .6);
  for (const u of [-8.6, 8.6]) { b.ring(u, 0, 4, .5, 4.6, 8, 'imArc', null, .39); b.turn(u, 0, [[4.4, 4.45], [4.4, 4.75], [4, 4.75], [4, 5.7], [4.15, 5.7], [4.15, 5.9], [0, 5.95]], 8, [C.cr, C.cr, C.cream, C.cr, C.cr, OCK.roof], 1, .39); }
  b.sol(-12.6, 12.6, -4, 4, 6); return b;
}

/* ---------- paving, lawns, trees and lamps ---------- */
function hbGround() {
  const pv = new B(), rd = new B(), gr = new B(), kb = new B(), W = (p, u, v) => HB.P(u, v), clone = (m, f, u) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = f; c.polygonOffsetUnits = u; return c; }, flat = p => p.flatMap(q => HB.P(...q));
  polyH(pv, flat([[45.5, -56], [45.5, 52], [40, 56], [-39, 56], [-39, 45], [-53, 41], [-53, -56]]), LKO0.tank, .155, col('#a47a68'));
  /* the red forecourt from the road up to the tower: bands of pale stone across the brick */
  const [tu, tv] = HB.tower; poly(rd, flat([[74.5, tv - 14], [100.5, tv - 14], [100.5, 72], [74.5, 72]]), .155, col('#9b5a49')); upward(pv); upward(rd);
  const ln = (u0, u1, v0, v1) => { const y = .175, P = (u, v) => { const q = HB.P(u, v); return [q[0], y, q[1]]; }; rd.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), col('#b99d87')); }; for (const u of [74.5, 87.1 - 4.4, 87.1 + 3.6, 99.9]) ln(u, u + .6, u > 76 && u < 98 ? tv + 14 : tv - 14, 72); for (let v = tv + 14; v < 72; v += 7) ln(74.5, 100.5, v, v + .5);
  upward(rd); const m = clone(CM.sett, -4.4, -22); add(surface, pv, m, { recv: 1 }); add(surface, rd, clone(CM.sett, -4.8, -26), { recv: 1 });
  HB.lawn.forEach((p, n) => {
    poly(gr, flat(p), .3, col('#6e8a45')); const X = Math.min(...p.map(q => q[0])), X1 = Math.max(...p.map(q => q[0])), Z = Math.min(...p.map(q => q[1])), Z1 = Math.max(...p.map(q => q[1]));
    p.forEach((a, i) => { const c = p[(i + 1) % p.length], A = HB.P(...a), D = HB.P(...c), L = Math.hypot(D[0] - A[0], D[1] - A[1]); kb.box((A[0] + D[0]) / 2, 0, (A[1] + D[1]) / 2, L / 2 + .15, .38, .15, (D[0] - A[0]) / L, (D[1] - A[1]) / L, HBC.s4); });
    /* shade trees well inside, a clipped hedge along the edges; the view from the tank to the tower stays open */
    for (let u = X + 4; u < X1 - 3; u += 7.5) for (let v = Z + 4; v < Z1 - 3; v += 7.5) { const a = u + (hr() - .5) * 3, c = v + (hr() - .5) * 3; if (hr() < (n > 3 ? .55 : .24) || !hbIn(p, a, c) || Math.abs(c) < 13 && n < 2) continue; const k = hr(); HB.trees.push([...HB.P(a, c), k < .5 ? 0 : k < .8 ? 1 : k < .9 ? 3 : 4]); }
    for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), o = [(X + X1) / 2, (Z + Z1) / 2]; for (let s = 1; s < L; s += 1.7) { if (hr() < .2) continue; const q = [lerp(a[0], c[0], s / L), lerp(a[1], c[1], s / L)], d = Math.hypot(o[0] - q[0], o[1] - q[1]); HB.trees.push([...HB.P(q[0] + (o[0] - q[0]) / d * .9, q[1] + (o[1] - q[1]) / d * .9), 5]); } }
  });
  for (const q of [[58, -8.5], [61, -10.5], [58.5, -13], [63.5, -8], [58, 8.5], [62, 9], [59.5, 12.5], [101.9, 9], [101.9, 24], [101.9, 39]]) HB.trees.push([...HB.P(...q), 4]);
  upward(gr); add(surface, gr, clone(CM.grass, -4.4, -22), { recv: 1 }); add(surface, kb, MAT.solid, { recv: 1, cast: 1, far: .6 });
}
/* lamps are planted with the city's own, before the houses (city.js) */
function hbLamps() { if (!LKO0) return; for (const [u, v, a, b] of [[74, 12, 1, 0], [74, 30, 1, 0], [74, 48, 1, 0], [74, 66, 1, 0], [101, 18, -1, 0], [101, 33, -1, 0], [101, 48, -1, 0], [101, 66, -1, 0], [44.6, -30, -1, 0], [44.6, 30, -1, 0], [-52.4, -22, 1, 0], [-52.4, 22, 1, 0], [-22, 55.6, 0, -1], [6, 55.6, 0, -1], [-26, -55.4, 0, 1], [26, -55.4, 0, 1]]) { const p = HB.P(u, v); LAMPS.push([p[0], p[1], HB.r[0] * a + HB.f[0] * b, HB.r[1] * a + HB.f[1] * b, 2]); } }
/* the garden's trees, from the same shapes as the city's (called at the end of buildTrees) */
function hbPlant(kinds, leafM, frondM, trees = HB.trees, mid = HB.P(35, 5), r = 130) {
  const m = new T3.Matrix4(), q = new T3.Quaternion(), c = new T3.Color(), U = new T3.Vector3(0, 1, 0); kinds.forEach((k, id) => {
    const a = trees.filter(t => t[2] === id), n = a.length; if (!n) return; const I = [new T3.InstancedMesh(k.c, k.palm ? frondM : leafM, n)], H = k.hs; if (k.t) I.push(new T3.InstancedMesh(k.t, MAT.solid, n));
    a.forEach(([x, z], i) => { const tall = (trees === CB.trees || trees.tall) && id === 4 ? 1.75 : 1, s = (id === 5 ? .7 : k.h[0] * .92 + hr() * k.h[1] * .7) * tall, w = s * (.86 + hr() * .3) / tall ** 1.25; q.setFromAxisAngle(U, hr() * 6.283); m.compose(new T3.Vector3(x, .2, z), q, new T3.Vector3(w, s, w)); for (const e of I) e.setMatrixAt(i, m); c.setHSL(H[0] + hr() * H[1], H[2] + hr() * H[3], H[4] + hr() * H[5]).multiplyScalar(.72); I[0].setColorAt(i, c); });
    I.forEach((e, j) => { e.castShadow = true; e.computeBoundingSphere(); surface.add(e); cells.push({ m: e, x: mid[0], z: mid[1], r, far: id === 5 ? .3 : j ? .45 : .8 }); });
  });
}
function buildHusain(put, lit) { put('Husainabad pavilion', hbOwn(hbPavilion, 0), lit); hbGround(); for (const [k, L] of SPOTS) SPOTS.set(k, L.filter(s => !hbHit(s.x, s.z) && HB.y(s.x, s.z) === null)); }
