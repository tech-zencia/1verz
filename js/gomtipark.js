/* Parks along the Gomti and the memorial park in Gomti Nagar.  Load after gomtimap.js and gomti.js.
   From OpenStreetMap: the park outlines (gomtimap.js), the roads round the memorial, and, read off the map by eye, where its
   four-armed domed monument, the two halls, the twin domes and the stepped block stand and how large they are.
   Placed by rule or judgement: every height and colour, the look of all buildings, paths, trees, the gate, fountain,
   open-air theatre and shelters of the riverfront park, and the line of the elephant avenue (62 stone elephants).
   Own random numbers (gpr).  GPK.y gives the height on the monument's stepped platform. */
'use strict';
const GPK = { parks: [], log: {}, feat: [], ready: false,
  mem: { p: [[4250, -2240], [4440, -2250], [4570, -2240], [4845, -2160], [4846, -2012], [4852, -1951], [4870, -1855], [4925, -1612], [4174, -1612], [4247, -2230]],
    c: [4400, -2082], a0: [-.216, -.976], a1: [.976, -.216], R: 112, ph: 1.2, av: [.826, .564] } };
let gpS = 7717; const gpr = () => (gpS = gpS * 16807 % 2147483647) / 2147483647;
const GPC = Object.fromEntries(Object.entries({ lawn: '#6f9147', path: '#d2bd9c', path2: '#c4ab88', st: '#cfa58c', st2: '#b98a72', st3: '#9c6f5b', pink: '#d9b3a0', buff: '#e3d2b4', buff2: '#cdb992', gran: '#b7a79c', gran2: '#a39389', dark: '#3a2f2b', white: '#f0ece2', wat: '#5f9198', bronze: '#6b4a2a', gold: '#d6a53a', steel: '#b9bec2', wood: '#7a5234', red: '#b5412f', blue: '#2f6fa8', yel: '#e0b52c', grey: '#8f8c84', el: '#d8c7ae', el2: '#c2b095', tusk: '#f4efe2' }).map(([k, v]) => [k, col(v)]));

const gpBox = p => { const X = p.map(q => q[0]), Z = p.map(q => q[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
GPK.mem.b = gpBox(GPK.mem.p);
for (const k in GMAP) { const p = pts(GMAP[k].p); GPK.parks.push({ k, n: GMAP[k].n, p, b: gpBox(p) }); }
GPK.in = (x, z) => { for (const o of GPK.parks) if (x > o.b[0] && x < o.b[2] && z > o.b[1] && z < o.b[3] && gmIn(o.p, x, z)) return o; return null; };
GPK.inMem = (x, z) => { const b = GPK.mem.b; return x > b[0] && x < b[2] && z > b[1] && z < b[3] && gmIn(GPK.mem.p, x, z); };
/* the monument's platform: a square standing on its corner, four steps all round */
GPK.plat = (x, z) => { const m = GPK.mem, dx = x - m.c[0], dz = z - m.c[1], u = Math.abs(dx * m.a0[0] + dz * m.a0[1]), v = Math.abs(dx * m.a1[0] + dz * m.a1[1]); return (m.R - u - v) * .7071; };      // metres inside the edge
GPK.y = (x, z) => { const b = GPK.mem.b; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return null; const d = GPK.plat(x, z); return d <= 0 ? null : Math.min(GPK.mem.ph, Math.ceil(d / 1.1) * .3); };
GPK.hide = (x, z) => !!GPK.in(x, z) || GPK.inMem(x, z) || Math.abs(x - 4099) < 70 && Math.abs(z + 1708) < 75;
const gpSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
/* chords of an outline along z (ax 1) or x (ax 0): the widest piece inside, as [from, to] */
const gpChord = (p, v, ax) => { const c = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i]; if (a[ax] > v !== b[ax] > v) c.push(a[1 - ax] + (b[1 - ax] - a[1 - ax]) * (v - a[ax]) / (b[ax] - a[ax])); } c.sort((a, b) => a - b); let best = null; for (let i = 0; i + 1 < c.length; i += 2) if (!best || c[i + 1] - c[i] > best[1] - best[0]) best = [c[i], c[i + 1]]; return best; };

GPK.init = () => {
  if (GPK.ready) return; GPK.ready = true; GMT.init(); const s0 = gpS; GPK.paths = []; GPK.feat = [];
  const WP = D.water.map(a => pts(a)), dry = (x, z) => !WP.some(p => gmIn(p, x, z));
  for (const o of GPK.parks) {
    const b = o.b, sp = []; for (let z = b[1] + 30; z < b[3] - 20; z += 45) { const c = gpChord(o.p, z, 1); if (c && c[1] - c[0] > 24) sp.push([(c[0] + c[1]) / 2, z]); }
    /* smooth the spine, then keep the pieces that stay dry and off the banks */
    const sm = sp.map((q, i) => i && i < sp.length - 1 ? [(sp[i - 1][0] + q[0] * 2 + sp[i + 1][0]) / 4, q[1]] : q); o.spine = sm;
    const piece = L => { let run = []; for (const q of L) { if (dry(q[0], q[1]) && GMT.at(q[0], q[1]) === null) run.push(q); else { if (run.length > 1) GPK.paths.push(run); run = []; } } if (run.length > 1) GPK.paths.push(run); };
    piece(sm); const cz = (b[1] + b[3]) / 2, c = gpChord(o.p, cz, 1); if (c && c[1] - c[0] > 120) { const L = []; for (let x = c[0] + 8; x < c[1] - 4; x += 30) L.push([x, cz]); piece(L); }
  }
  /* riverfront park: gate on the bypass road, then fountain and open-air theatre towards the river */
  { const g = [4151.4, -1701.3], w = [-.992, -.125], n = [.125, -.992], P = (d, s = 0) => [g[0] + w[0] * d + n[0] * s, g[1] + w[1] * d + n[1] * s]; GPK.rf = { g, w, n, P };
    GPK.paths.push([P(-6), P(22), P(60), P(96)]); GPK.feat.push([...P(36), 16], [...P(74), 22], [...P(2), 9], [...P(40, 44), 6], [...P(40, -44), 6], [...P(82, 40), 6], [...P(30, -78), 12]); }
  /* memorial: monument, halls, domes, stepped block and the avenue all keep trees and paths away */
  { const m = GPK.mem; GPK.feat.push([...m.c, m.R], [4613, -2096, 56], [4655, -2184, 80], [4793, -1853, 30], [4754, -1798, 30], [4842, -1650, 62], [4470, -2200, 11], [4560, -2190, 11]); }
  gpS = s0;
};
GPK.clear = (x, z, pad = 0) => { for (const [fx, fz, r] of GPK.feat) if ((x - fx) ** 2 + (z - fz) ** 2 < (r + pad) ** 2) return false; return true; };
GPK.pathD = (x, z) => { let m = 99; for (const L of GPK.paths) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; if (Math.min(a[0], b[0]) - 20 > x || Math.max(a[0], b[0]) + 20 < x || Math.min(a[1], b[1]) - 20 > z || Math.max(a[1], b[1]) + 20 < z) continue; m = Math.min(m, gpSeg(x, z, a, b)); } return m; };

/* ---- shapes ---- */
/* turn a profile [[radius, height]...] round a centre; inv = faces look inwards and up (steps of a theatre) */
function gpLathe(b, x, z, prof, k, n = 20, a0 = 0, a1 = 6.2832, inv, y = 0, smooth) {
  const sn = [], sg = inv ? -1 : 1; for (let j = 0; j < prof.length - 1; j++) { const dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l * sg, -dr / l * sg]); }
  const vn = prof.map((_, j) => { if (!smooth) return null; const p = sn[Math.max(0, j - 1)], q = sn[Math.min(sn.length - 1, j)], l = Math.hypot(p[0] + q[0], p[1] + q[1]) || 1; return [(p[0] + q[0]) / l, (p[1] + q[1]) / l]; });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const p = (q, a) => [x + Math.cos(a) * q[0], y + q[1], z + Math.sin(a) * q[0]], a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n, kk = typeof k === 'function' ? k(j, i) : k, N = (jj, t) => { const v = smooth ? vn[jj] : sn[j]; return [Math.cos(t) * v[0], v[1], Math.sin(t) * v[0]]; };
    if (inv) b.quad(p(prof[j], a), p(prof[j], c), p(prof[j + 1], c), p(prof[j + 1], a), kk, null, [N(j, a), N(j, c), N(j + 1, c), N(j + 1, a)]); else b.quad(p(prof[j], c), p(prof[j], a), p(prof[j + 1], a), p(prof[j + 1], c), kk, null, [N(j, c), N(j, a), N(j + 1, a), N(j + 1, c)]); }
}
/* a rounded lump: centre c, half sizes along the unit vector f, upwards, and sideways; smooth all over */
function gpBall(b, c, f, a, h, w, k, n = 12, m = 7) {
  const r = [-f[1], f[0]], V = (i, j) => { const t = i / n * 6.2832, p = -1.5708 + j / m * 3.1416, cp = Math.cos(p), u = cp * Math.cos(t), v = cp * Math.sin(t), e = Math.sin(p), nx = u / a, ny = e / h, nz = v / w, l = Math.hypot(nx, ny, nz) || 1; return [[c[0] + f[0] * u * a + r[0] * v * w, c[1] + e * h, c[2] + f[1] * u * a + r[1] * v * w], [(f[0] * nx + r[0] * nz) / l, ny / l, (f[1] * nx + r[1] * nz) / l]]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const A = V(i + 1, j), Bq = V(i, j), C = V(i, j + 1), E = V(i + 1, j + 1); b.quad(A[0], Bq[0], C[0], E[0], k, null, [A[1], Bq[1], C[1], E[1]]); }
}
/* a smooth skin swept along the points P: R gives a radius, or [up, side] half sizes, at each point; side is the sideways direction */
function gpSweep(b, P, R, k, n = 10, side = [0, 1, 0]) {
  const m = P.length, sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], crs = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const T = P.map((_, i) => nrm(sub(P[Math.min(m - 1, i + 1)], P[Math.max(0, i - 1)]))), G = P.map((p, i) => { const t = T[i], d = dot(side, t), n1 = nrm([side[0] - t[0] * d, side[1] - t[1] * d, side[2] - t[2] * d]), n2 = crs(t, n1), r = R[i], ru = r[0] || r, rs = r[1] || r; return Array.from({ length: n + 1 }, (_, j) => { const a = j / n * 6.2832, c = Math.cos(a) * rs, e = Math.sin(a) * ru; return [p[0] + n1[0] * c + n2[0] * e, p[1] + n1[1] * c + n2[1] * e, p[2] + n1[2] * c + n2[2] * e]; }); });
  const N = P.map((p, i) => G[i].map((g, j) => { const rad = sub(g, p); if (Math.hypot(...rad) < .04) return i < m / 2 ? [-T[i][0], -T[i][1], -T[i][2]] : T[i]; let v = crs(sub(G[i][(j + 1) % n], G[i][(j + n - 1) % n]), sub(G[Math.min(m - 1, i + 1)][j], G[Math.max(0, i - 1)][j])); if (Math.hypot(...v) < 1e-6) v = rad; v = nrm(v); return dot(v, rad) < 0 ? [-v[0], -v[1], -v[2]] : v; }));
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const A = G[i][j], Bq = G[i][j + 1], C = G[i + 1][j + 1], E = G[i + 1][j], f = crs(sub(C, A), sub(E, Bq)), mid = [(A[0] + C[0]) / 2 - (P[i][0] + P[i + 1][0]) / 2, (A[1] + C[1]) / 2 - (P[i][1] + P[i + 1][1]) / 2, (A[2] + C[2]) / 2 - (P[i][2] + P[i + 1][2]) / 2], kk = typeof k === 'function' ? k(i, j) : k;
    if (dot(f, mid) + dot(f, N[i][j]) * .01 >= 0) b.quad(A, Bq, C, E, kk, null, [N[i][j], N[i][j + 1], N[i + 1][j + 1], N[i + 1][j]]); else b.quad(E, C, Bq, A, kk, null, [N[i + 1][j], N[i + 1][j + 1], N[i][j + 1], N[i][j]]); }
}
/* a round stone column with a moulded base and a bell capital, r at the foot of the shaft */
function gpCol(b, x, y, z, r, h, k, n = 14, k2 = k) {
  const pr = [[1.75, 0], [1.75, .5], [1.75, .5], [1.55, .7], [1.55, .7], [1.6, .95], [1.3, 1.25], [1.3, 1.25], [1.05, 1.5], [1, 1.9], [1, 1.9], [.97, h / r * .45], [.86, h / r - 2.2], [.86, h / r - 2.2], [1.05, h / r - 2.1], [1.05, h / r - 1.8], [.9, h / r - 1.7], [.9, h / r - 1.7], [1.15, h / r - 1.2], [1.6, h / r - .55], [1.7, h / r - .5], [1.7, h / r - .5], [1.7, h / r], [1.7, h / r], [0, h / r]].map(q => [q[0] * r, q[1] * r]);
  gpLathe(b, x, z, pr, j => j < 9 || j > 12 ? k2 : k, n, 0, 6.2832, false, y, true);
}
/* a square pier with a plinth and a moulded cap; t along one face, hw half its width */
function gpPier(b, x, y, z, t, hw, h, k, k2 = GPC.buff) {
  const q = 1.4142 * hw, pr = [[1.22, 0], [1.22, .55], [1.12, .55], [1.12, .75], [1, .95], [1, h - .7], [1.08, h - .6], [1.08, h - .45], [1.25, h - .25], [1.25, h], [0, h]].map(v => [v[0] * q, v[1]]);
  gpLathe(b, x, z, pr, j => j < 4 ? GPC.st2 : j > 5 ? k2 : k, 4, Math.atan2(t[1], t[0]) + .7854, Math.atan2(t[1], t[0]) + .7854 + 6.2832, false, y);
}
const GPDOME = Array.from({ length: 11 }, (_, i) => [Math.cos(i / 10 * 1.5708), Math.sin(i / 10 * 1.5708)]);
function gpDome(b, x, y, z, r, k, sq = 1, n = 20, fin = GPC.gold) { n = Math.max(n, 16); gpLathe(b, x, z, GPDOME.map(q => [q[0] * r, q[1] * r * sq]), k, n, 0, 6.2832, false, y, true); gpLathe(b, x, z, [[r * 1.03, -.02 * r], [r * 1.06, .03 * r], [r * 1.0, .08 * r]], GPC.buff, n, 0, 6.2832, false, y, true); const t = y + r * sq; b.tube([x, t - .1, z], [x, t + r * .16, z], r * .05, fin, 8); b.tube([x, t + r * .16, z], [x, t + r * .2, z], r * .12, fin, 8, r * .02); b.tube([x, t + r * .2, z], [x, t + r * .42, z], r * .025, fin, 6, 0); }
function gpDrum(b, x, y, z, r, h, k, n = 20, k2) {
  n = Math.max(n, 28); const pl = Math.min(1.1, h * .16), co = Math.min(.9, h * .14), e = Math.min(.6, r * .035), pr = [[r + e, 0], [r + e, pl * .8], [r + e, pl * .8], [r, pl], [r, pl], [r, h - co], [r, h - co], [r + e * .5, h - co * .7], [r + e * .5, h - co * .7], [r + e * 1.6, h], [r + e * 1.6, h], [r + e * 1.6, h + .45], [r + e * 1.6, h + .45], [r - e, h + .5]];
  gpLathe(b, x, z, pr, j => j < 4 ? GPC.st2 : j > 5 ? GPC.buff : k, n, 0, 6.2832, false, y, true);
  /* pilasters round the wall, a round-headed dark window between each pair */
  if (k2) { const m = Math.max(8, Math.round(r * .7)); for (let i = 0; i < m; i++) { const a = i / m * 6.2832, c = Math.cos(a), s = Math.sin(a), R1 = r * Math.cos(3.1416 / n) + .12; b.box(x + c * R1, y + pl, z + s * R1, .55, h - co - pl, .16, -s, c, k2); b.box(x + c * R1, y + h - co - .5, z + s * R1, .7, .5, .22, -s, c, GPC.buff);
      const a2 = (i + .5) / m * 6.2832, c2 = Math.cos(a2), s2 = Math.sin(a2), R2 = r * Math.cos(3.1416 / n) - .05, wh = Math.min(2.2, h * .16), wy = y + pl + (h - co - pl) * .3, hh = (h - co - pl) * .36; b.box(x + c2 * R2, wy, z + s2 * R2, wh, hh, .14, -s2, c2, GPC.dark); gpBall(b, [x + c2 * R2, wy + hh, z + s2 * R2], [-s2, c2], wh, wh, .14, GPC.dark, 16, 6); } }
}
/* an eight-sided shelter with a dome */
function gpChhatri(b, x, z, r = 3, k = GPC.st) {
  gpLathe(b, x, z, [[r + .7, 0], [r + .7, .25], [r + .4, .25], [r + .4, .5], [0, .5]], GPC.st2, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; gpCol(b, px, .5, pz, .16, 3, GPC.buff, 10, k); }
  gpLathe(b, x, z, [[r + .9, 3.5], [r + .9, 3.62], [r + .3, 3.9], [r + .1, 3.9]], k, 8); gpLathe(b, x, z, [[0, 3.5], [r + .9, 3.5]], GPC.st3, 8); gpDome(b, x, 3.9, z, r, GPC.pink, .78, 20);
}
function gpFountain(b, x, z, r) {
  gpLathe(b, x, z, [[r + .75, 0], [r + .8, .3], [r + .72, .55], [r + .6, .72], [r + .6, .72], [r + .12, .72], [r + .12, .72], [r, .3]], GPC.buff2, 36, 0, 6.2832, false, 0, true); gpLathe(b, x, z, [[r, .42], [0, .42]], GPC.wat, 36);
  gpLathe(b, x, z, [[1.1, .3], [.75, .6], [.45, 1], [.42, 1.3], [.5, 1.45], [.5, 1.45], [1.5, 1.58], [2.3, 1.82], [2.55, 2.05], [2.55, 2.05], [2.4, 2.08], [2.4, 2.08], [2.3, 1.98]], GPC.buff, 24, 0, 6.2832, false, 0, true); gpLathe(b, x, z, [[2.3, 2.02], [0, 2.02]], GPC.wat, 24);
  gpLathe(b, x, z, [[.42, 2], [.3, 2.4], [.24, 2.85], [.3, 3], [.3, 3], [.8, 3.1], [1.2, 3.27], [1.3, 3.42], [1.3, 3.42], [1.18, 3.44], [1.18, 3.44], [1.1, 3.38]], GPC.buff, 18, 0, 6.2832, false, 0, true); gpLathe(b, x, z, [[1.1, 3.4], [0, 3.4]], GPC.wat, 18); gpBall(b, [x, 3.55, z], [1, 0], .2, .28, .2, GPC.buff2, 10, 6);
  b.tube([x, 3.4, z], [x, 5.6, z], .07, GPC.white, 5, .02); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, px = x + Math.cos(a) * r * .68, pz = z + Math.sin(a) * r * .68; b.tube([px, .42, pz], [px + Math.cos(a) * -.5, 2.4, pz + Math.sin(a) * -.5], .05, GPC.white, 5, .015); }
  solidPoly(Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 6.2832) * (r + .6), z + Math.sin(i / 12 * 6.2832) * (r + .6)]), .9);
}
/* a stone elephant on its pedestal, facing f, trunk raised and curled back as in the real gallery. One swept skin for body and head, swept legs,
   trunk, tusks and tail. With yb it is set down without a pedestal at that height (the column tops). */
function gpElephant(b, x, z, f, s = 1, yb = null) {
  const r = [-f[1], f[0]], y0 = yb === null ? 2.06 * s : yb, P = (u, v, y) => [x + f[0] * u * s + r[0] * v * s, y0 + y * s, z + f[1] * u * s + r[1] * v * s], K = GPC, E = K.el, E2 = K.el2, S3 = [r[0], 0, r[1]], sc = a => a.map(q => Array.isArray(q) ? [q[0] * s, q[1] * s] : q * s), ball = (u, v, y, a, h, w, k, n, m) => gpBall(b, P(u, v, y), f, a * s, h * s, w * s, k, n, m), lo = yb !== null;
  if (!lo) { const bx = (y, l, h, w, k) => b.box(x, y, z, l, h, w, f[0], f[1], k); bx(0, 2.95, .28, 1.62, K.st2); bx(.28, 2.8, .14, 1.5, K.st3); bx(.42, 2.66, 1.3, 1.38, K.st); bx(1.72, 2.76, .12, 1.46, K.st2); bx(1.84, 2.9, .22, 1.58, K.buff2);
    for (const v of [-1, 1]) b.box(x + r[0] * v * 1.39, .66, z + r[1] * v * 1.39, 2.2, .82, .03, f[0], f[1], K.st2); solidBox(x, z, f[0], f[1], 2.95, 1.62, 5.6); }
  /* body and head: rump, belly, shoulders, neck, skull, face */
  gpSweep(b, [[-2.04, 2.2], [-1.98, 2.2], [-1.78, 2.2], [-1.35, 2.18], [-.65, 2.17], [.15, 2.17], [.8, 2.22], [1.3, 2.33], [1.66, 2.55], [1.95, 2.8], [2.25, 2.86], [2.5, 2.8], [2.68, 2.7], [2.74, 2.68]].map(q => P(q[0], 0, q[1])), sc([[.02, .02], [.52, .46], [.88, .78], [1.06, .94], [1.1, 1.01], [1.08, 1.02], [1.08, .98], [1.02, .9], [.9, .74], [.88, .72], [.8, .65], [.6, .5], [.3, .28], [.02, .02]]), E, lo ? 10 : 16, S3);
  for (const v of [-1, 1]) { ball(1.98, v * .27, 3.5, .42, .42, .36, E, lo ? 8 : 12, lo ? 5 : 7); ball(2.34, v * .6, 3.02, .07, .07, .05, K.dark, 6, 4); }
  ball(2.32, 0, 2.2, .34, .26, .3, E, 8, 5);
  /* legs, each one skin from the foot up into the body; three nails on each foot */
  for (const [u, v] of [[1.08, .55], [1.08, -.55], [-1.25, .55], [-1.25, -.55]]) { gpSweep(b, [P(u, v, 0), P(u, v, .16), P(u, v, .5), P(u * .98, v, 1), P(u * .96, v * .96, 1.55), P(u * .94, v * .92, 2.05)], sc([.44, .45, .38, .36, .43, .52]), E, lo ? 8 : 12, S3); if (!lo) for (let i = -1; i <= 1; i++) ball(u + .4 - Math.abs(i) * .05, v + i * .19, .1, .08, .1, .09, K.tusk, 6, 4); }
  /* trunk: out from the face, up, and curled back over the forehead */
  gpSweep(b, [[2.4, 2.56], [2.82, 2.4], [3.18, 2.56], [3.38, 2.98], [3.38, 3.5], [3.22, 3.92], [2.98, 4.14], [2.76, 4.1], [2.68, 3.94], [2.67, 3.9]].map(q => P(q[0], 0, q[1])), sc([.44, .39, .34, .29, .24, .2, .17, .14, .11, .02]), E, lo ? 8 : 12, S3);
  /* ears lying back along the shoulders */
  for (const v of [-1, 1]) { const d = [f[0] * .93 - r[0] * v * .37, f[1] * .93 - r[1] * v * .37]; gpBall(b, P(1.5, v * .83, 2.78), d, .56 * s, .8 * s, .1 * s, E2, lo ? 8 : 12, lo ? 4 : 6); gpBall(b, P(1.4, v * .9, 2.2), d, .4 * s, .48 * s, .085 * s, E2, lo ? 8 : 10, lo ? 4 : 5); }
  /* tusks and tail */
  for (const v of [-1, 1]) gpSweep(b, [P(2.36, v * .34, 2.32), P(2.76, v * .45, 2.04), P(3.1, v * .48, 2.1), P(3.36, v * .45, 2.34), P(3.44, v * .43, 2.48)], sc([.1, .09, .07, .04, .01]), K.tusk, 8, S3);
  gpSweep(b, [P(-1.96, 0, 2.7), P(-2.14, 0, 2.3), P(-2.16, 0, 1.7), P(-2.12, 0, 1.25)], sc([.1, .07, .05, .04]), E2, 6, S3); ball(-2.12, 0, 1.15, .08, .17, .08, E2, 6, 4);
}
/* a strip of paving along a line */
function gpStrip(g, L, w, y, k, k2 = k) {
  for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], e = .6 * w / l, A = [a[0] - (b[0] - a[0]) * (i ? e / 2 : 0), a[1] - (b[1] - a[1]) * (i ? e / 2 : 0)];
    foFace(g.get((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), [A[0] - n[0], y, A[1] - n[1]], [A[0] + n[0], y, A[1] + n[1]], [b[0] + n[0], y, b[1] + n[1]], [b[0] - n[0], y, b[1] - n[1]], i & 1 ? k : k2, [0, 1, 0]); }
}
function gpBenchAt(b, x, z, t, y = 0) { const n = [-t[1], t[0]], Q = (u, v, h) => [x + t[0] * u + n[0] * v, y + h, z + t[1] * u + n[1] * v], D = GPC.dark;
  for (const u of [-.86, .86]) { b.tube(Q(u, -.24, 0), Q(u, -.2, .44), .028, D, 6); b.tube(Q(u, .22, 0), Q(u, .25, .44), .028, D, 6); b.tube(Q(u, .25, .44), Q(u, .36, .98), .028, D, 6); b.tube(Q(u, -.2, .44), Q(u, .25, .44), .024, D, 6); gpSweep(b, [Q(u, -.2, .44), Q(u, -.26, .58), Q(u, -.18, .68), Q(u, .1, .69), Q(u, .31, .7)], [.024, .024, .024, .024, .024], D, 6, [t[0], 0, t[1]]); }
  for (const v of [-.17, -.04, .09, .21]) { const q = Q(0, v, .44); b.box(q[0], q[1], q[2], .92, .03, .055, ...t, GPC.wood); } for (const [v, h] of [[.285, .56], [.315, .71], [.345, .86]]) { const q = Q(0, v, h); b.box(q[0], q[1], q[2], .92, .11, .018, ...t, GPC.wood); }
  solidBox(x, z, t[0], t[1], .95, .3, y + .9); }

/* ---- riverfront park ---- */
function gpFront(S, G, sign) {
  const { g, w, n, P } = GPK.rf, K = GPC;
  /* gate: two pylons with small domes, a beam with the name, low walls with railing to both sides */
  for (const s of [-1, 1]) { const q = P(0, s * 6.2); gpPier(S, q[0], 0, q[1], w, 1.1, 6.5, K.st); gpDome(S, q[0], 6.5, q[1], 1.15, K.pink, .9, 16); solidBox(q[0], q[1], w[0], w[1], 1.1, 1.1, 8);
    for (let d = 9; d < 60; d += 4) { const p = P(0, s * d), e = P(0, s * (d + 2)); S.box(e[0], 0, e[1], .16, .55, 2, ...w, K.st2); gpPier(S, p[0], 0, p[1], w, .22, 1.6, K.st); gpBall(S, [p[0], 1.72, p[1]], [1, 0], .2, .2, .2, K.buff, 8, 5); S.box(e[0], 1.35, e[1], .03, .05, 2, ...w, K.dark); for (let i = -3; i <= 3; i++) { const v = P(0, s * (d + 2 + i * .5)); S.box(v[0], .55, v[1], .025, .8, .025, ...w, K.dark); } solidBox(e[0], e[1], w[0], w[1], .16, 2, 1.5); } }
  { const q = P(0, 0); S.box(q[0], 5, q[1], .45, 1.5, 5.2, ...w, K.buff); const a = P(-.47, 4.9), b = P(-.47, -4.9), c = P(.47, -4.9), d = P(.47, 4.9), uv = [0, 0, 1, 0, 1, 1, 0, 1]; sign.quad([b[0], 5.12, b[1]], [a[0], 5.12, a[1]], [a[0], 6.38, a[1]], [b[0], 6.38, b[1]], [1, 1, 1], uv); sign.quad([d[0], 5.12, d[1]], [c[0], 5.12, c[1]], [c[0], 6.38, c[1]], [d[0], 6.38, d[1]], [1, 1, 1], uv); }
  /* apron between road and gate, the main walk, a round court with the fountain */
  gpStrip(G.pv, [P(-5, -34), P(-5, 34)], 9, .085, K.path, K.path2); gpStrip(G.pv, [P(-6), P(22), P(60), P(96)], 7, .09, K.path, K.path2);
  { const c = P(36); gpLathe(G.pv.get(c[0], c[1]), c[0], c[1], [[16, .1], [0, .1]], (j, i) => i & 1 ? K.path : K.path2, 32); gpFountain(S, c[0], c[1], 6.5); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39, t = [-Math.sin(a), Math.cos(a)]; if (Math.abs(Math.cos(a) * w[0] + Math.sin(a) * w[1]) > .8) continue; gpBenchAt(S, c[0] + Math.cos(a) * 13.5, c[1] + Math.sin(a) * 13.5, t); } }
  /* open-air theatre: seven tiers in a half round, open to the river, a low stage in front */
  { const c = P(84), a0 = Math.atan2(-w[1], -w[0]), prof = []; for (let i = 0; i < 7; i++) { prof.push([9 + i * 1.5, i * .42], [9 + i * 1.5, i * .42 + .42]); } prof.push([19.5, 2.94], [19.5, 0]);
    gpLathe(S, c[0], c[1], prof.slice(0, -1), (j, i) => j & 1 ? K.buff : K.buff2, 22, a0 - 1.5, a0 + 1.5, true); gpLathe(S, c[0], c[1], prof.slice(-2), K.st2, 22, a0 - 1.5, a0 + 1.5); gpLathe(G.pv.get(c[0], c[1]), c[0], c[1], [[9, .1], [0, .1]], K.path2, 22);
    const st = P(90); S.box(st[0], 0, st[1], 2.6, .5, 6, ...w, K.st2, K.buff); GPK.th = { c, a0 }; }
  for (const [d, s] of [[40, 44], [40, -44], [82, 40]]) { const c = P(d, s); gpChhatri(S, c[0], c[1], 3.1); }
  /* children's corner: two swings, a slide, a see-saw on sand */
  { const c = P(30, -78), b = S; gpLathe(G.pv.get(c[0], c[1]), c[0], c[1], [[11, .09], [0, .09]], col('#d9c79a'), 20);
    for (const o of [-4, 1]) { const q = [c[0] + n[0] * o, c[1] + n[1] * o]; for (const e of [-1.6, 1.6]) for (const f of [-.7, .7]) b.tube([q[0] + n[0] * e + w[0] * f, 0, q[1] + n[1] * e + w[1] * f], [q[0] + n[0] * e, 2.4, q[1] + n[1] * e], .05, K.red, 6); b.tube([q[0] - n[0] * 1.6, 2.4, q[1] - n[1] * 1.6], [q[0] + n[0] * 1.6, 2.4, q[1] + n[1] * 1.6], .05, K.red, 6); for (const e of [-.7, .7]) { for (const h of [-.2, .2]) b.tube([q[0] + n[0] * (e + h), 2.4, q[1] + n[1] * (e + h)], [q[0] + n[0] * (e + h), .55, q[1] + n[1] * (e + h)], .012, K.dark, 4); b.box(q[0] + n[0] * e, .5, q[1] + n[1] * e, .12, .04, .24, ...w, K.blue); } }
    const q = [c[0] + w[0] * 5 + n[0] * 3, c[1] + w[1] * 5 + n[1] * 3]; b.box(q[0], 0, q[1], .5, 1.9, .5, ...n, K.yel); b.quad([q[0] + n[0] * .5 - w[0] * .4, 1.9, q[1] + n[1] * .5 - w[1] * .4], [q[0] + n[0] * .5 + w[0] * .4, 1.9, q[1] + n[1] * .5 + w[1] * .4], [q[0] + n[0] * 4 + w[0] * .4, .2, q[1] + n[1] * 4 + w[1] * .4], [q[0] + n[0] * 4 - w[0] * .4, .2, q[1] + n[1] * 4 - w[1] * .4], K.blue); for (let i = 0; i < 6; i++) b.box(q[0] - n[0] * (.7 + i * .3), i * .3, q[1] - n[1] * (.7 + i * .3), .14, .3 * (6 - i) - (5 - i) * .3 + .02, .4, ...n, K.red);
    const e = [c[0] - w[0] * 5, c[1] - w[1] * 5]; b.box(e[0], 0, e[1], .12, .6, .12, ...n, K.red); b.box(e[0], .6, e[1], 1.9, .06, .13, ...n, K.yel); }
}
/* ---- memorial park ---- */
function gpMemorial(S, G) {
  const m = GPK.mem, K = GPC, [cx, cz] = m.c, A = [m.a0, m.a1, [-m.a0[0], -m.a0[1]], [-m.a1[0], -m.a1[1]]];
  /* stone floor of the whole ground, in two shades */
  { const b = new B(); poly(b, m.p.flat(), .075, K.gran); upward(b); G.floor = b; }
  /* platform: four steps, then the paved top */
  { const b = S, top = G.pv.get(cx, cz); for (let i = 0; i < 4; i++) { const r = m.R - i * 1.556, y = (i + 1) * .3, c = A.map(a => [cx + a[0] * r, cz + a[1] * r]), c2 = A.map(a => [cx + a[0] * (r - 1.556), cz + a[1] * (r - 1.556)]);
      for (let j = 0; j < 4; j++) { const p = c[j], q = c[(j + 1) % 4], p2 = c2[j], q2 = c2[(j + 1) % 4], out = [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz]; foFace(b, [p[0], y - .3, p[1]], [q[0], y - .3, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], K.st2, out); if (i < 3) foFace(b, [p[0], y, p[1]], [q[0], y, q[1]], [q2[0], y, q2[1]], [p2[0], y, p2[1]], i & 1 ? K.pink : K.st, [0, 1, 0]); } }
    const r = m.R - 3 * 1.556, c = A.map(a => [cx + a[0] * r, m.ph, cz + a[1] * r]); foFace(top, c[0], c[1], c[2], c[3], K.gran2, [0, 1, 0]); }
  /* the monument: four arms from a middle drum, each ending in a round hall; a big dome in the middle, one on each hall */
  { const b = S, y = m.ph; A.forEach((a, i) => {
      const q = [cx + a[0] * 40, cz + a[1] * 40], e = [cx + a[0] * 74, cz + a[1] * 74]; b.box(q[0], y, q[1], 22, 13, 13, ...a, i & 1 ? K.st : K.pink, K.st2); b.box(q[0], y, q[1], 22, 1.1, 13.3, ...a, K.st2); b.box(q[0], y + 12.2, q[1], 22, .3, 13.25, ...a, K.buff); b.box(q[0], y + 13, q[1], 22.6, .8, 13.7, ...a, K.buff); b.box(q[0], y + 13.8, q[1], 22, .5, 13.2, ...a, K.st2);
      { const rr = [-a[1], a[0]]; for (const sd of [-1, 1]) for (let u = -18; u <= 18.1; u += 6) { const px = q[0] + a[0] * u + rr[0] * sd * 13.12, pz = q[1] + a[1] * u + rr[1] * sd * 13.12; b.box(px, y + 1.1, pz, .6, 11.1, .2, ...a, K.buff); if (u < 18) { const wx = px + a[0] * 3, wz = pz + a[1] * 3; b.box(wx, y + 3.4, wz, 1.5, 4.2, .1, ...a, K.dark); gpBall(b, [wx, y + 7.6, wz], a, 1.5, 1.5, .1, K.dark, 16, 6); } } } solidBox(q[0], q[1], a[0], a[1], 22, 13, 30);
      gpDrum(b, e[0], y, e[1], 23, 15, K.pink, 24, K.st); gpDrum(b, e[0], y + 15.5, e[1], 16, 3.5, K.buff, 24); gpDome(b, e[0], y + 19.5, e[1], 15.5, K.pink, .82, 24); solidPoly(Array.from({ length: 12 }, (_, j) => [e[0] + Math.cos(j / 12 * 6.2832) * 23, e[1] + Math.sin(j / 12 * 6.2832) * 23]), 40);
      /* dark doorway with a buff surround on the outer face, pillars with small domes beside the arm */
      const d = [cx + a[0] * 97.2, cz + a[1] * 97.2]; b.box(d[0], y, d[1], .3, 7.4, 4.2, ...a, K.buff); gpBall(b, [d[0], y + 7.4, d[1]], [-a[1], a[0]], 4.2, 4.2, .3, K.buff, 24, 6); b.box(d[0] + a[0] * .2, y, d[1] + a[1] * .2, .2, 7.4, 3.1, ...a, K.dark); gpBall(b, [d[0] + a[0] * .2, y + 7.4, d[1] + a[1] * .2], [-a[1], a[0]], 3.1, 3.1, .2, K.dark, 24, 6);
      const r = [-a[1], a[0]]; for (const s of [-1, 1]) for (const dd of [18, 52]) { const p = [cx + a[0] * dd + r[0] * s * 16.5, cz + a[1] * dd + r[1] * s * 16.5]; gpCol(b, p[0], y, p[1], 1.15, 16, K.buff, 16, K.st); gpDome(b, p[0], y + 16, p[1], 1.6, K.pink, 1, 16); } });
    gpDrum(b, cx, y, cz, 22, 20, K.pink, 28, K.st); gpDrum(b, cx, y + 20.5, cz, 19, 5, K.buff, 28); gpDome(b, cx, y + 26, cz, 18.5, K.pink, .9, 28); solidBox(cx, cz, 1, 0, 16, 16, 60); }
  /* round hall with a shallow dome and a porch, the long hall by the road with a row of pillars */
  { const b = S, x = 4613, z = -2096; gpDrum(b, x, 0, z, 44, 11, K.st, 36, K.pink); gpDrum(b, x, 11.5, z, 30, 3, K.buff, 36); gpDome(b, x, 14.5, z, 29, K.pink, .5, 36); solidPoly(Array.from({ length: 16 }, (_, j) => [x + Math.cos(j / 16 * 6.2832) * 44, z + Math.sin(j / 16 * 6.2832) * 44]), 30);
    const f = [-.55, .835]; b.box(x + f[0] * 50, 0, z + f[1] * 50, 9, 8, 10, ...f, K.buff, K.st2); solidBox(x + f[0] * 50, z + f[1] * 50, f[0], f[1], 9, 10, 9); b.box(x + f[0] * 59.2, 0, z + f[1] * 59.2, .2, 6, 3.4, ...f, K.dark);
    const hx = 4655, hz = -2184, t = [.945, .327], r = [-t[1], t[0]]; b.box(hx, 0, hz, 70, 11, 19, ...t, K.pink, K.st2); b.box(hx, 11, hz, 71, 1, 20, ...t, K.buff); solidBox(hx, hz, t[0], t[1], 70, 19, 14); for (let u = -66; u <= 66; u += 6) { const p = [hx + t[0] * u + r[0] * 21.5, hz + t[1] * u + r[1] * 21.5]; gpCol(b, p[0], 0, p[1], .62, 10.5, K.buff, 12, K.st); }
    b.box(hx + r[0] * 21.5, 10.5, hz + r[1] * 21.5, 68, .9, 1.4, ...t, K.buff); for (const u of [-40, 0, 40]) gpDome(b, hx + t[0] * u, 12, hz + t[1] * u, 7, K.pink, .8, 16); }
  /* twin domes joined by a gallery */
  { const b = S, P = [[4793, -1853.5], [4754.5, -1798.5]], d = [P[1][0] - P[0][0], P[1][1] - P[0][1]], l = Math.hypot(...d), t = [d[0] / l, d[1] / l]; for (const [x, z] of P) { gpDrum(b, x, 0, z, 20, 9, K.pink, 24, K.st); gpDrum(b, x, 9.5, z, 16, 2.5, K.buff, 24); gpDome(b, x, 12, z, 15.5, K.pink, .95, 24); solidPoly(Array.from({ length: 12 }, (_, j) => [x + Math.cos(j / 12 * 6.2832) * 20, z + Math.sin(j / 12 * 6.2832) * 20]), 30); }
    b.box((P[0][0] + P[1][0]) / 2, 0, (P[0][1] + P[1][1]) / 2, l / 2 - 18, 6.5, 5, ...t, K.st, K.buff); solidBox((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2, t[0], t[1], l / 2 - 18, 5, 8); }
  /* stepped block at the south end */
  { const b = S, x = 4842, z = -1650; for (let i = 0; i < 6; i++) b.box(x, i * 3, z, 44 - i * 7, 3, 26 - i * 4, 1, 0, i & 1 ? K.st : K.pink, K.buff); solidBox(x, z, 1, 0, 44, 26, 20); gpChhatri(b, x, z, 2.6); }
  /* the avenue: darker granite, 31 elephants each side facing in, four tall columns at its ends */
  { const v = m.av, r = [-v[1], v[0]], P = (d, s) => [cx + v[0] * d + r[0] * s, cz + v[1] * d + r[1] * s]; gpStrip(G.pv, [P(84, 0), P(150, 0), P(215, 0), P(280, 0), P(352, 0)], 30, .1, K.gran2, K.gran);
    for (let i = 0; i < 31; i++) for (const s of [-1, 1]) { const p = P(98 + i * 8.1, s * 20); gpElephant(S, p[0], p[1], [-r[0] * s, -r[1] * s]); }
    for (const d of [90, 352]) for (const s of [-1, 1]) { const p = P(d, s * 27); gpPier(S, p[0], 0, p[1], v, 1.7, 2.2, K.st, K.st2); gpCol(S, p[0], 2.2, p[1], .95, 13.4, K.buff, 18, K.st); S.box(p[0], 15.6, p[1], 2.1, .35, 2.1, ...v, K.buff); for (const [a, c] of [[v[0], v[1]], [-v[0], -v[1]], [r[0], r[1]], [-r[0], -r[1]]]) gpElephant(S, p[0] + a * .95, p[1] + c * .95, [a, c], .4, 15.95); solidBox(p[0], p[1], v[0], v[1], 1.6, 1.6, 18); }
    GPK.avP = P; }
  /* two fountains before the long hall, boundary wall with openings */
  for (const [x, z] of [[4470, -2200], [4560, -2190]]) gpFountain(S, x, z, 8);
  { const p = m.p, gates = [[4230, -2085], [4520, -2248], [4858, -1905], [4520, -1612]]; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.round(l / 6);
      for (let k = 0; k < n; k++) { const x = a[0] + t[0] * l * (k + .5) / n, z = a[1] + t[1] * l * (k + .5) / n; if (gates.some(g => Math.hypot(g[0] - x, g[1] - z) < 13)) continue; const sb = S; sb.box(x, 0, z, l / n / 2, 1.5, .25, ...t, k & 1 ? K.st : K.pink); sb.box(x, 1.5, z, l / n / 2, .16, .32, ...t, K.buff); if (k % 4 === 0) { gpPier(sb, x, 0, z, t, .45, 2.4, K.st); gpDome(sb, x, 2.4, z, .5, K.pink, 1, 16); } solidBox(x, z, t[0], t[1], l / n / 2, .25, 2); } }
    for (const g of gates) for (const s of [-1, 1]) { let bi = 0, bd = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const d = gpSeg(g[0], g[1], p[j], p[i]); if (d < bd) { bd = d; bi = i; } } const a = p[(bi + p.length - 1) % p.length], b = p[bi], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], x = g[0] + t[0] * s * 11, z = g[1] + t[1] * s * 11; gpPier(S, x, 0, z, t, 1.4, 7.4, K.pink); gpDome(S, x, 7.4, z, 1.5, K.pink, 1, 16); solidBox(x, z, t[0], t[1], 1.4, 1.4, 9); } }
}
function gpBuild() {
  GPK.init(); const G = { pv: new Grid(300), gr: new Grid(400) }, S = new Grid(260), sign = new B(), s0 = gpS, K = GPC;
  const cl = (m, f, u) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = f; c.polygonOffsetUnits = u; return c; };
  for (const o of GPK.parks) { const b = new B(); poly(b, o.p.flat(), .05, K.lawn); upward(b); add(surface, b, CM.grass, { recv: 1 }); }
  { const b = new B(), P = GPK.rf.P; poly(b, [P(1, -64), P(1, 64), P(104, 64), P(104, -64)].flat(), .045, K.lawn); upward(b); add(surface, b, CM.grass, { recv: 1 }); }      // the map's outline stops short of the road here
  for (const L of GPK.paths) { if (L === GPK.paths[GPK.paths.length - 1]) continue; gpStrip(G.pv, L, 3.6, .085, K.path, K.path2); let d = 20; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; d < l; d += 58) { const x = a[0] + t[0] * d - t[1] * 2.6, z = a[1] + t[1] * d + t[0] * 2.6; if (GPK.clear(x, z, 3) && !onRoad(x, z, 3)) gpBenchAt(S.get(x, z), x, z, t); } d -= l; } }
  /* the shape functions write to one builder; this hands each piece to the grid cell it stands in */
  const SS = new Proxy({}, { get: (_, f) => (...a) => { const b = S.get(typeof a[0] === 'number' ? a[0] : a[0][0], typeof a[0] === 'number' ? (f === 'box' ? a[2] : a[1]) : a[0][2]); return b[f](...a); } });
  gpFront(SS, G, sign); gpMemorial(SS, G); gpS = s0;
  add(surface, G.floor, cl(CM.sett, -1.5, -6), { recv: 1 }); G.pv.each(b => add(surface, b, cl(CM.sett, -3, -12), { recv: 1 })); S.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1 }));
  const t = canvas(1024, 128, g => { g.fillStyle = '#7a2e22'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#e9d9b0'; g.lineWidth = 5; g.strokeRect(8, 8, 1008, 112); g.fillStyle = '#f4e6c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 58px ${typeof HF !== 'undefined' ? HF : FONT}`; g.fillText('गोमती रिवरफ्रंट पार्क', 300, 64, 520); g.font = `700 40px ${FONT}`; g.fillText('GOMTI RIVERFRONT PARK', 760, 66, 440); });
  add(surface, sign, new T3.MeshLambertMaterial({ map: t, vertexColors: true }), { far: .6 });
}
GPK.lamps = () => { GPK.init(); for (const L of GPK.paths) { let d = 8; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; d < l; d += 48) { const x = a[0] + t[0] * d + t[1] * 2.6, z = a[1] + t[1] * d - t[0] * 2.6; if (GPK.clear(x, z, 2)) LAMPS.push([x, z, -t[1], t[0], 0]); } d -= l; } }
  const P = GPK.avP || ((d, s) => { const m = GPK.mem, v = m.av, r = [-v[1], v[0]]; return [m.c[0] + v[0] * d + r[0] * s, m.c[1] + v[1] * d + r[1] * s]; }); for (let d = 110; d < 350; d += 40) for (const s of [-1, 1]) { const p = P(d, s * 16.5); LAMPS.push([p[0], p[1], -GPK.mem.av[1] * -s, GPK.mem.av[0] * -s, 0]); } };
/* trees: scattered over the lawns clear of paths, banks, roads and buildings; rows along the avenue and the memorial's wall */
GPK.plant = (kinds, leafM, frondM) => {
  GPK.init(); const cells = new Map(), put = (x, z, id) => { const k = Math.floor(x / 300) + ',' + Math.floor(z / 300); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, id]); }, s0 = gpS; gpS = 3301; const palm = kinds.findIndex(k => k.palm), WP = D.water.map(a => pts(a)), wet = (x, z) => WP.some(p => gmIn(p, x, z));
  for (const o of GPK.parks) { const b = o.b, n = Math.min(520, (b[2] - b[0]) * (b[3] - b[1]) / 900 | 0); for (let i = 0; i < n; i++) { const x = b[0] + gpr() * (b[2] - b[0]), z = b[1] + gpr() * (b[3] - b[1]), id = gpr() < .5 ? 0 : gpr() < .7 ? 1 : gpr() < .5 || palm < 0 ? 2 : palm; if (!gmIn(o.p, x, z) || GPK.pathD(x, z) < 4.5 || !GPK.clear(x, z, 4) || GPK.inMem(x, z) || onRoad(x, z, 6) || FO.find(x, z) || GMT.at(x, z) || wet(x, z)) continue; put(x, z, id); } }
  { const m = GPK.mem, v = m.av, r = [-v[1], v[0]]; for (let d = 100; d < 350; d += 12) for (const s of [-1, 1]) put(m.c[0] + v[0] * d + r[0] * s * 31, m.c[1] + v[1] * d + r[1] * s * 31, palm < 0 ? 2 : palm);
    const p = m.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 8; d < l; d += 14) { const x = a[0] + (b[0] - a[0]) * d / l, z = a[1] + (b[1] - a[1]) * d / l, cx = x + (4560 - x) * .03, cz = z + (-1900 - z) * .03; if (GPK.clear(cx, cz, 6) && GPK.inMem(cx, cz)) put(cx, cz, 2); } } }
  gpS = s0; const h = hbS; hbS = 5519; for (const [k, L] of cells) { const [i, j] = k.split(',').map(Number); hbPlant(kinds, leafM, frondM, L, [i * 300 + 150, j * 300 + 150], 230); } hbS = h; GPK.log.trees = [...cells.values()].reduce((n, L) => n + L.length, 0);
};
ROADSIDE.push({ name: 'Gomti parks and memorial', hide: GPK.hide, y: GPK.y, paved: (x, z) => GPK.inMem(x, z), lamps: GPK.lamps, build: gpBuild, plant: GPK.plant });
addEventListener('load', () => { try { if (typeof START === 'undefined' || START.some(q => q[0] === 'gpark')) return; const s = document.getElementById('sStart'), g = s && ([...s.querySelectorAll('optgroup')].find(g => g.label === 'City') || s);
  for (const q of [['gpark', 'Gomti Riverfront Park', 4147, -1702, 4100, -1708], ['ambedkar', 'Ambedkar Memorial Park, elephant avenue', 4476, -2028, 4560, -1971]]) { START.push(q); if (s && s.options.length) g.append(new Option(q[1], q[0])); } } catch (e) { console.error(e); } });
