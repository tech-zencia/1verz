/* The Gomti riverfront: stone embankment, promenade and cycle track on both banks from Hanuman Setu to the weir below
   the riverfront park, ghats down to the water, lamps, benches and trees, three more raised river bridges and the barrage.
   Bank lines are the water outlines of the baked map (OpenStreetMap); everything built on them is laid out by rule:
   widths, heights, where ghats, lamps and benches stand are estimates.  Plugs in through ROADSIDE and FO.list, own random
   numbers (gmr).  GMT.y(x, z) is the walking height on the banks, GMT.o(x, z) the distance from the water's edge.
   Cross-section, o = metres from the water: wall at 0, walk to 5, cycle track 5.3 to 7.7, lawn slope from GMT.W to GMT.S. */
'use strict';
const GMT = { H: 1.1, W: 8, S: 16, low: .22, ds: 5, polys: [1, 2, 8], runs: [], cell: new Map(), ready: false, trees: [], log: {} };
let gmS = 4117; const gmr = () => (gmS = gmS * 16807 % 2147483647) / 2147483647;

/* three more bridges lifted the way flyover.js lifts Hanuman Setu: road numbers from the map, heights and ramps estimated.
   `open` = the stretch (metres along the first carriageway) that stands on piers; the rest is ramp on earth */
/* Nishatganj: the bank road (470) crosses Ashok Marg at 795 m with no junction in the map, so the ramp starts after it and
   the deck is still low at both banks: the promenade stops at this bridge.  Under the other two it runs through */
GMT.bridges = [
  { hi: 'निशातगंज पुल', en: 'NISHATGANJ BRIDGE · RIVER GOMTI', way: [[[2135, -2822, 2537, -3468], [2537, -3468, 2519, -3691], [2519, -3691, 2518, -3707]], [[2541, -3706, 2543, -3694], [2543, -3694, 2560, -3468], [2560, -3468, 2146, -2817]]], top: 3.7, run: [818, 880, 930, 1000], hw: 6.4, kind: 'river', open: [852, 960] },
  { hi: 'लोहिया पथ सेतु', en: 'LOHIA PATH BRIDGE · RIVER GOMTI', way: [[[3555, -2325, 3843, -2538], [3843, -2538, 4084, -2727], [4084, -2727, 4121, -2774]], [[4149, -2753, 4090, -2716], [4090, -2716, 3851, -2528], [3851, -2528, 3580, -2294]]], top: 3.7, run: [336, 406, 620, 684], hw: 5.9, kind: 'river', open: [406, 629] },
  { hi: 'अम्बेडकर सेतु', en: 'AMBEDKAR BRIDGE · RIVER GOMTI', way: [[[4189, -2268, 3580, -2289]]], top: 3.7, run: [14, 86, 246, 318], hw: 4.9, kind: 'river', open: [88, 244] },
];
/* roads are named by where they start and end: their numbers change when another file adds roads to the map */
const gmId = ([ax, az, bx, bz]) => { let b = -1, bd = 5; D.roads.forEach(([w, k, a], i) => { if (k > 1) return; const d = Math.hypot(a[0] - ax, a[1] - az) + Math.hypot(a[a.length - 2] - bx, a[a.length - 1] - bz); if (d < bd) { bd = d; b = i; } }); return b; };
for (const f of GMT.bridges) { f.way = f.way.map(w => w.map(gmId)); if (f.way.flat().includes(-1)) { console.error('gomti.js: no road for ' + f.en); GMT.log.lost = (GMT.log.lost || 0) + 1; continue; } const o = f.open; Object.defineProperty(f, 'closed', { get: () => s => s < o[0] || s > o[1], set() { } }); FO.list.push(f); }
if (FO.ready) { FO.ready = false; FO.init(); }

const gmIn = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const gmSm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const gmP = (s, o, y) => [s.x + s.nx * o, y, s.z + s.nz * o];

GMT.init = () => {
  if (GMT.ready) return; GMT.ready = true;
  const W = D.water.map(a => { const p = pts(a), X = p.map(q => q[0]), Z = p.map(q => q[1]); return { p, b: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }; }), box = (o, x, z, m = 0) => x > o.b[0] - m && x < o.b[2] + m && z > o.b[1] - m && z < o.b[3] + m;
  const wet = (x, z) => W.some(o => box(o, x, z) && gmIn(o.p, x, z));
  const R0 = [700, -3900, 4400, -1000], segs = [], blds = [];
  D.roads.forEach(([w, k, a], id) => { if (k > 1) return; for (let i = 0; i < a.length - 2; i += 2) { const s = [a[i], a[i + 1], a[i + 2], a[i + 3], w / 2, id]; if (Math.max(s[0], s[2]) > R0[0] && Math.min(s[0], s[2]) < R0[2] && Math.max(s[1], s[3]) > R0[1] && Math.min(s[1], s[3]) < R0[3]) segs.push(s); } });
  for (const [a] of D.blds) { const p = pts(a), X = p.map(q => q[0]), Z = p.map(q => q[1]), o = { p, b: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }; if (o.b[2] > R0[0] && o.b[0] < R0[2] && o.b[3] > R0[1] && o.b[1] < R0[3]) blds.push(o); }
  const roadD = (x, z) => { let m = 99; for (const [ax, az, bx, bz, h] of segs) { if (Math.min(ax, bx) - h - m > x || Math.max(ax, bx) + h + m < x || Math.min(az, bz) - h - m > z || Math.max(az, bz) + h + m < z) continue; const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z) - h; if (d < m) m = d; } return m; };
  GMT.roadD = roadD;
  for (const pi of GMT.polys) {
    const p = W[pi].p, all = [];
    for (let j = 0; j < p.length; j++) {
      const a = p[j], b = p[(j + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let nx = tz, nz = -tx; if (gmIn(p, (a[0] + b[0]) / 2 + nx * 1.5, (a[1] + b[1]) / 2 + nz * 1.5)) { nx = -nx; nz = -nz; }
      const n = Math.max(1, Math.round(L / GMT.ds)); for (let k = 0; k < n; k++) all.push({ x: a[0] + tx * L * k / n, z: a[1] + tz * L * k / n, nx, nz });
    }
    const N = all.length;
    for (const s of all) {
      const q = gmP(s, 4, 0), q2 = gmP(s, 10, 0), dr = roadD(q[0], q[2]); s.dr = dr; s.under = false; s.ok = !(pi === 1 && s.x < 760) && !(pi === 8 && (s.z < -3290 || s.z > -1215)) && !wet(q[0], q[2]) && !wet(q2[0], q2[2]) && !wet(s.x + s.nx * 2, s.z + s.nz * 2) && !blds.some(o => box(o, q[0], q[2]) && gmIn(o.p, q[0], q[2]));
      if (s.ok && dr < 1) { const h = FO.on(q[0], q[2]); if (h !== null && h > 2.9) s.under = true; else s.ok = false; }
    }
    /* runs of banks that can be built, in order round the outline */
    let st = all.findIndex(s => !s.ok); if (st < 0) st = 0;
    for (let k = 0, run = null; k <= N; k++) { const s = all[(st + k) % N]; if (k < N && s.ok) { if (!run) run = []; run.push(s); } else if (run) { if (run.length >= 12) GMT.runs.push({ s: run, pi }); run = null; } }
  }
  let gh = 0, cut = 0;
  for (const r of GMT.runs) {
    const S = r.s, n = S.length, N0 = S.map(s => [s.nx, s.nz]);
    S.forEach((s, i) => { let x = 0, z = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) { x += N0[j][0]; z += N0[j][1]; } const l = Math.hypot(x, z) || 1; s.nx = x / l; s.nz = z / l; s.i = i; s.r = r; });
    S.forEach((s, i) => {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; s.tx = (b.x - a.x) / l; s.tz = (b.z - a.z) / l;
      const q = gmP(s, 4, 0), dr = Math.min(s.dr, roadD(q[0], q[2])), f = s.under ? 0 : gmSm((dr - 2) / 12) * gmSm(Math.min(i, n - 1 - i) * GMT.ds / 15);
      s.h = GMT.low + (GMT.H - GMT.low) * f; s.f = f; s.so = clamp(dr + 2.5, GMT.W, GMT.S); if (s.under) s.so = GMT.W; s.g = 0;
    });
    /* the outer edge may not jump from one sample to the next */
    for (let i = 1; i < n; i++) S[i].so = Math.min(S[i].so, S[i - 1].so + 2); for (let i = n - 2; i >= 0; i--) S[i].so = Math.min(S[i].so, S[i + 1].so + 2);
    /* ghats: six samples of full height, every 260 m or so */
    for (let i = 26; i < n - 12; i++) { let ok = true; for (let j = i - 2; j <= i + 7; j++) if (S[j].f < .99 || S[j].so < GMT.S - .5) ok = false; if (!ok) continue; for (let j = i; j <= i + 5; j++) S[j].g = 1; gh++; i += 52; }
    const X = S.map(s => s.x), Z = S.map(s => s.z); r.b = [Math.min(...X) - 22, Math.min(...Z) - 22, Math.max(...X) + 22, Math.max(...Z) + 22];
    for (const s of S) { const k = Math.floor(s.x / 24) * 9973 + Math.floor(s.z / 24); if (!GMT.cell.has(k)) GMT.cell.set(k, []); GMT.cell.get(k).push(s); }
    cut += n;
  }
  GMT.log.runs = GMT.runs.length; GMT.log.metres = cut * GMT.ds; GMT.log.ghats = gh;
};
/* where a point is on a bank: { s: nearest sample, t: 0..1 towards sample b, b, o: metres from the water } or null */
GMT.at = (x, z) => {
  GMT.init(); let near = false; for (const r of GMT.runs) { const b = r.b; if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) { near = true; break; } } if (!near) return null;
  const cx = Math.floor(x / 24), cz = Math.floor(z / 24); let best = null, bd = 9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of GMT.cell.get((cx + i) * 9973 + cz + j) || []) { const dx = x - s.x, dz = z - s.z, o = dx * s.nx + dz * s.nz; if (o < -1.2 || o > s.so + 2.5) continue; const al = dx * s.tx + dz * s.tz, d = Math.abs(al); if (d < bd) { bd = d; best = s; GMT._o = o; GMT._al = al; } }
  if (!best || bd > 4.2) return null; const S = best.r.s, al = GMT._al, b = S[best.i + (al > 0 ? 1 : -1)] || best;
  return { s: best, b, t: clamp(Math.abs(al) / GMT.ds, 0, 1), o: GMT._o };
};
GMT.o = (x, z) => { const e = GMT.at(x, z); return e ? e.o : null; };
GMT.y = (x, z) => {
  const e = GMT.at(x, z); if (!e) return null; const h = lerp(e.s.h, e.b.h, e.t), so = lerp(e.s.so, e.b.so, e.t), o = e.o; if (o > so) return null;
  if (o <= GMT.W) { if (e.s.g && e.b.g && o < 3.6) return Math.min(h, .16 + Math.ceil(Math.max(o, .01) / .4) * (h - .16) / 9); return h; }
  return so - GMT.W < .3 ? null : lerp(h, .06, (o - GMT.W) / (so - GMT.W));
};
GMT.hide = (x, z) => { const e = GMT.at(x, z); return !!e && e.o < Math.max(e.s.so, e.b.so) + 2; };
GMT.hit = (x, z) => { const e = GMT.at(x, z); return !!e && e.o < GMT.W + 1.5; };
GMT.paved = (x, z) => { const e = GMT.at(x, z); return !!e && e.o <= GMT.W; };

const GMK = Object.fromEntries(Object.entries({ st: '#cdb690', st2: '#b9a17c', st3: '#a08a69', wetst: '#6f6753', cope: '#dccaa6', walk: '#d9c1a2', walk2: '#c9ad8c', cyc: '#a8553f', line: '#efe9da', strip: '#8f8a7d', steel: '#b9bec2', steel2: '#7f858a', wood: '#7a5234', iron: '#2c3438', step: '#c7b089', step2: '#b59d77', gate: '#2f6f8f', gate2: '#245a75', conc: '#bdb9af', conc2: '#a7a39a', conc3: '#8f8c84', yel: '#e0b52c', blk: '#26272a', lawn: '#6f9147', red: '#a3503c', red2: '#8a3f30', dome: '#c9836b' }).map(([k, v]) => [k, col(v)]));

/* one bank: wall, coping, railing, walk, cycle track, kerbs, lawn slope, ghat steps */
function gmBank(r, G) {
  const S = r.s, K = GMK, up = [0, 1, 0];
  for (let i = 0; i < S.length - 1; i++) {
    const a = S[i], b = S[i + 1], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, st = G.st.get(mx, mz), pv = G.pv.get(mx, mz), gr = G.gr.get(mx, mz), ghat = a.g && b.g, out = [-(a.nx + b.nx) / 2, 0, -(a.nz + b.nz) / 2];
    const top = (g, o0, o1, dy, k) => foFace(g, gmP(a, o0, a.h + dy), gmP(b, o0, b.h + dy), gmP(b, o1, b.h + dy), gmP(a, o1, a.h + dy), k, up);
    const face = (g, o, y0, y1, k, dir, ob = o) => foFace(g, gmP(a, o, y0 < 0 ? y0 : a.h + y0), gmP(b, ob, y0 < 0 ? y0 : b.h + y0), gmP(b, ob, b.h + y1), gmP(a, o, a.h + y1), k, dir.map(v => v));
    const inn = [-out[0], 0, -out[2]], w0 = ghat ? 3.6 : .5;
    if (ghat) {
      for (let k = 0; k < 9; k++) { const o0 = k * .4, o1 = o0 + .4, ya = j => .16 + j * (a.h - .16) / 9, yb = j => .16 + j * (b.h - .16) / 9, c = k & 1 ? K.step : K.step2; foFace(st, gmP(a, o0, ya(k + 1)), gmP(b, o0, yb(k + 1)), gmP(b, o1, yb(k + 1)), gmP(a, o1, ya(k + 1)), c, up); foFace(st, gmP(a, o0, k ? ya(k) : -.3), gmP(b, o0, k ? yb(k) : -.3), gmP(b, o0, yb(k + 1)), gmP(a, o0, ya(k + 1)), K.st3, out); }
    } else {
      /* battered stone wall in three courses, darker at the waterline */
      foFace(st, gmP(a, -.55, -.3), gmP(b, -.55, -.3), gmP(b, -.3, .32), gmP(a, -.3, .32), K.wetst, out); foFace(st, gmP(a, -.3, .32), gmP(b, -.3, .32), gmP(b, -.12, a.h * .62 + .1), gmP(a, -.12, a.h * .62 + .1), i & 1 ? K.st2 : K.st3, out);
      foFace(st, gmP(a, -.12, a.h * .62 + .1), gmP(b, -.12, a.h * .62 + .1), gmP(b, -.05, b.h), gmP(a, -.05, a.h), i & 1 ? K.st : K.st2, out);
      top(st, -.12, .5, .14, K.cope); face(st, -.12, 0, .14, K.cope, out); face(st, .5, 0, .14, K.cope, inn);
      /* railing: stone posts every 2.5 m, two steel bars */
      const l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, hm = (a.h + b.h) / 2;
      for (const u of [0, .5]) { const x = lerp(a.x, b.x, u) + lerp(a.nx, b.nx, u) * .19, z = lerp(a.z, b.z, u) + lerp(a.nz, b.nz, u) * .19, y = lerp(a.h, b.h, u) + .14; st.box(x, y, z, .09, .98, .09, tx, tz, K.st2); st.box(x, y + .98, z, .12, .07, .12, tx, tz, K.cope); }
      for (const y of [.5, .82, 1.02]) st.box(mx + out[0] * -.19, hm + y, mz + out[2] * -.19, l / 2, y > 1 ? .06 : .035, y > 1 ? .04 : .022, tx, tz, y > 1 ? K.steel : K.steel2);
    }
    /* cheek walls where a ghat begins or ends */
    if (a.g !== b.g) { const s = a.g ? a : b, d = a.g ? 1 : -1, dir = [s.tx * -d, 0, s.tz * -d]; foFace(st, gmP(s, 0, -.3), gmP(s, 3.6, -.3), gmP(s, 3.6, s.h), gmP(s, 0, s.h), K.st2, dir); const q = gmP(s, .25, s.h); st.box(q[0], q[1], q[2], .32, 1.2, .32, s.tx, s.tz, K.st); st.box(q[0], q[1] + 1.2, q[2], .4, .12, .4, s.tx, s.tz, K.cope); st.box(q[0], q[1] + 1.32, q[2], .2, .28, .2, s.tx, s.tz, K.st2); }
    top(pv, w0, 5, 0, i & 1 ? K.walk : K.walk2); top(st, 5, 5.3, .03, K.strip); top(pv, 5.3, 7.7, 0, K.cyc); top(st, 5.36, 5.44, .012, K.line); top(st, 7.56, 7.64, .012, K.line); if (i % 3 === 0) top(st, 6.44, 6.56, .012, K.line); top(st, 7.7, GMT.W, .05, K.cope);
    /* lawn slope down to the city; where there is no room, a plain back wall */
    const sa = a.so, sb = b.so; if (sa - GMT.W > .3 || sb - GMT.W > .3) foFace(gr, gmP(a, GMT.W, a.h + .05), gmP(b, GMT.W, b.h + .05), gmP(b, sb, sb - GMT.W > .3 ? .06 : b.h), gmP(a, sa, sa - GMT.W > .3 ? .06 : a.h), K.lawn, up); else face(st, GMT.W, -.01, .05, K.st3, inn);
  }
  /* end faces of a run */
  for (const [s, d] of [[S[0], -1], [S[S.length - 1], 1]]) foFace(G.st.get(s.x, s.z), gmP(s, -.1, 0), gmP(s, GMT.W, 0), gmP(s, GMT.W, s.h + .05), gmP(s, -.1, s.h + .05), GMK.st3, [s.tx * d, 0, s.tz * d]);
}
/* benches facing the water, with their solids */
function gmBench(b, s) {
  const K = GMK, q = gmP(s, 4.5, s.h), t = [s.tx, s.tz], n = [s.nx, s.nz]; for (const u of [-.75, .75]) { b.box(q[0] + t[0] * u, q[1], q[2] + t[1] * u, .06, .42, .24, ...t, K.st3); }
  b.box(q[0], q[1] + .42, q[2], .95, .06, .26, ...t, K.wood); b.box(q[0] + n[0] * .25, q[1] + .48, q[2] + n[1] * .25, .95, .42, .035, ...t, K.wood); solidBox(q[0], q[2], t[0], t[1], .95, .3, s.h + .9);
}
/* the barrage: the road already lies on the water (map), so it gets gate piers, lifting frames and low walls */
function gmBarrage(G) {
  const id = gmId([4022, -2854, 3828, -2796]), r = D.roads[id]; if (!r) return; const p = pts(r[2]), K = GMK, hw = r[0] / 2 + .2; let L = 0; const cum = p.map((q, j) => j ? L += Math.hypot(q[0] - p[j - 1][0], q[1] - p[j - 1][1]) : 0);
  const P = d => { let j = 1; while (j < p.length - 1 && cum[j] < d) j++; const l = cum[j] - cum[j - 1] || 1, t = (d - cum[j - 1]) / l; return { x: lerp(p[j - 1][0], p[j][0], t), z: lerp(p[j - 1][1], p[j][1], t), tx: (p[j][0] - p[j - 1][0]) / l, tz: (p[j][1] - p[j - 1][1]) / l }; };
  const n = Math.round((L - 24) / 15), piers = []; for (let k = 0; k <= n; k++) piers.push(P(12 + (L - 24) * k / n));
  piers.forEach((e, k) => {
    const b = G.st.get(e.x, e.z), rx = -e.tz, rz = e.tx;
    for (const s of [-1, 1]) { const o = s * (hw + 3.2), x = e.x + rx * o, z = e.z + rz * o; b.box(x, -.3, z, .7, 2.1, 3, e.tx, e.tz, K.conc2); b.box(x, 1.8, z, .5, 4.4, 1.1, e.tx, e.tz, K.conc); b.box(x + rx * s * 2.9, -.3, z + rz * s * 2.9, .5, 1.3, .5, e.tx, e.tz, K.conc3); solidBox(x, z, e.tx, e.tz, .7, 3, 6.2); }
    b.box(e.x, 6.2, e.z, .55, .7, hw + 4.3, e.tx, e.tz, K.conc); b.box(e.x, 6.9, e.z, .7, .12, hw + 4.5, e.tx, e.tz, K.conc3);
    if (k < piers.length - 1) { const g = piers[k + 1], mx = (e.x + g.x) / 2, mz = (e.z + g.z) / 2, l = Math.hypot(g.x - e.x, g.z - e.z) / 2, tx = (g.x - e.x) / (2 * l), tz = (g.z - e.z) / (2 * l), ox = -tz, oz = tx;
      for (const s of [-1, 1]) { const o = s * (hw + 3.2); b.box(mx + ox * o, 6.2, mz + oz * o, l, .5, .35, tx, tz, K.conc2); b.box(mx + ox * o, 6.7, mz + oz * o, l, .9, .04, tx, tz, K.steel2); }
      /* steel gate on the upstream side, hoist drum above it */
      const o = hw + 3.2; b.box(mx + ox * o, .1, mz + oz * o, l - .7, 1.9 + (k % 3) * .5, .12, tx, tz, k & 1 ? K.gate : K.gate2); b.box(mx + ox * o, 5.3, mz + oz * o, 1.2, .8, .6, tx, tz, K.yel);
      for (const s of [-1, 1]) { const w = s * hw; b.box(mx + ox * w, .16, mz + oz * w, l + .2, .85, .16, tx, tz, k & 1 ? K.conc : K.conc2); solidBox(mx + ox * w, mz + oz * w, tx, tz, l + .2, .16, 1.1); } }
  });
  GMT.log.barrage = piers.length;
}
function gmBuild() {
  GMT.init(); const G = { st: new Grid(300), pv: new Grid(300), gr: new Grid(300) }, bn = new Grid(300), s0 = gmS;
  for (const r of GMT.runs) {
    gmBank(r, G);
    r.s.forEach((s, i) => { if (s.g || s.f < .9 || i < 4 || i > r.s.length - 5) return; if (i % 6 === 3 && !r.s[i - 1].g && !r.s[i + 1].g) gmBench(bn.get(s.x, s.z), s); });
  }
  gmBarrage(G); gmS = s0;
  const cl = (m, f, u) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = f; c.polygonOffsetUnits = u; return c; };
  G.st.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1 })); G.pv.each(b => add(surface, b, cl(CM.sett, -2, -8), { recv: 1 })); G.gr.each(b => add(surface, b, CM.grass, { recv: 1 })); bn.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1, far: .5 }));
}
GMT.lamps = () => { GMT.init(); for (const r of GMT.runs) r.s.forEach((s, i) => { if (i % 6 || s.g || s.under || i < 2 || i > r.s.length - 3) return; const q = gmP(s, 5.15, 0); LAMPS.push([q[0], q[2], -s.nx, -s.nz, 0, s.h]); }); };
/* trees: a row of ashoka behind the cycle track, shade trees lower on the lawn; in cells of 300 m so they can be culled */
GMT.plant = (kinds, leafM, frondM) => {
  GMT.init(); const cells = new Map(), put = (x, z, id) => { const k = Math.floor(x / 300) + ',' + Math.floor(z / 300); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, id]); }, s0 = gmS; gmS = 977;
  for (const r of GMT.runs) r.s.forEach((s, i) => { if (s.under || s.f < .5) return; if (i % 2 === 0 && s.so > 12) { const q = gmP(s, 10.2, 0); put(q[0], q[2], 2); } if (i % 3 === 1 && s.so > 14) { const q = gmP(s, 12.2 + gmr() * 2, 0); put(q[0] + (gmr() - .5) * 3, q[2] + (gmr() - .5) * 3, gmr() < .6 ? 0 : 1); } });
  gmS = s0; const h = hbS; hbS = 2917; for (const [k, L] of cells) { const [i, j] = k.split(',').map(Number); hbPlant(kinds, leafM, frondM, L, [i * 300 + 150, j * 300 + 150], 230); } hbS = h; GMT.log.trees = [...cells.values()].reduce((n, L) => n + L.length, 0);
};
ROADSIDE.push({ name: 'Gomti riverfront', hide: GMT.hide, hit: GMT.hit, y: GMT.y, paved: GMT.paved, lamps: GMT.lamps, build: gmBuild, plant: GMT.plant });
/* a place to start: on the promenade where the bank road comes nearest */
addEventListener('load', () => { try { if (typeof START === 'undefined' || START.some(q => q[0] === 'gomti')) return; GMT.init(); let b = null; for (const r of GMT.runs) if (r.pi === 2) for (const s of r.s) if (s.f > .99 && !s.g && s.i > 8 && s.i < r.s.length - 9 && (!b || s.dr < b.dr)) b = s; if (!b) return; const t = b.r.s[b.i + 8]; START.push(['gomti', 'Gomti riverfront', +(b.x + b.nx * 3).toFixed(1), +(b.z + b.nz * 3).toFixed(1), +(t.x + t.nx * 3).toFixed(1), +(t.z + t.nz * 3).toFixed(1)]); const s = document.getElementById('sStart'); if (s && s.options.length && ![...s.options].some(o => o.value === 'gomti')) ([...s.querySelectorAll('optgroup')].find(g => g.label === 'City') || s).append(new Option('Gomti riverfront', 'gomti')); } catch (e) { console.error(e); } });
