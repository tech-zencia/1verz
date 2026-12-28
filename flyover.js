/* Flyovers and the raised river bridge.  Lines from OpenStreetMap; heights, ramps, piers and parapets are estimates.
   Each entry lifts roads that the map already has: `way` = one list of D.roads numbers for each carriageway, joined end to end;
   heights run along the first carriageway: up from a to b, down from c to d (metres; minus = from the far end).
   FO.on(x, z)     deck height there, or null          FO.y(x, z, y)  the height to stand on for someone at height y
   FO.up(x, z)     true where the deck is well above the street: only solids with a `lo` count for people up there
   Traffic, walkers, lamps, camera and vehicles ask these; everything below keeps street height.  Load after roads.js. */
'use strict';
const FO = { list: [
  { hi: 'निशातगंज सेतु', en: 'NISHATGANJ FLYOVER', way: [[1410, 535, 1412]], top: 5.2, run: [115, 245, 470, 610], hw: 6.3, kind: 'arch' },
  { hi: 'पॉलिटेक्निक फ्लाईओवर', en: 'POLYTECHNIC FLYOVER', way: [[23], [17, 24]], top: 5.2, run: [54, 186, 570, 712], hw: 5.4, kind: 'box' },
  { hi: 'मुंशीपुलिया फ्लाईओवर', en: 'MUNSHIPULIA FLYOVER', way: [[645], [22]], top: 5.2, run: [20, 165, -212, -72], hw: 5.4, kind: 'box' },
  { hi: 'हनुमान सेतु', en: 'HANUMAN SETU · RIVER GOMTI', way: [[37], [34]], top: 3.7, run: [14, 84, 122, 206], hw: 5.9, kind: 'river' },
], ready: false };
const foNear = (p, x, z) => { let b = null; for (let i = 0, c = 0; i < p.length - 1; i++) { const [ax, az] = p[i], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, l = Math.hypot(dx, dz) || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1), X = ax + dx * t, Z = az + dz * t, q = Math.hypot(x - X, z - Z); if (!b || q < b.q) b = { q, d: c + l * t, v: (z - Z) * dx / l - (x - X) * dz / l, x: X, z: Z, end: i === 0 && t === 0 || i === p.length - 2 && t === 1 }; c += l; } return b; };
FO.init = () => {
  if (FO.ready) return; FO.ready = true; FO.ids = new Map();
  for (const f of FO.list) {
    f.p = f.way.map(ids => { const o = []; for (const id of ids) { FO.ids.set(id, f); for (const q of pts(D.roads[id][2])) if (!o.length || Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > .5) o.push(q); } return o; });
    f.w = D.roads[f.way[0][0]][0]; f.L = f.p[0].reduce((s, q, i, a) => i ? s + Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) : 0, 0); f.r = f.run.map(v => v < 0 ? f.L + v : v);
    const [a, b, c, d] = f.r, T = s => s <= a || s >= d ? 0 : s < b ? (s - a) / (b - a) : s > c ? (d - s) / (d - c) : 1; f.h = s => { let t = 0; for (let i = -6; i <= 6; i++) t += T(s + i * 2.5); return .16 + f.top * t / 13; };
    const X = f.p.flat().map(q => q[0]), Z = f.p.flat().map(q => q[1]); f.box = [Math.min(...X) - 9, Math.min(...Z) - 9, Math.max(...X) + 9, Math.max(...Z) + 9]; f.closed = f.kind === 'river' ? s => s < 30 || s > 142 : s => f.h(s) < 3.6;
    /* outer side of each carriageway: +1 right of its direction, -1 left */
    f.side = f.p.map((p, i) => { if (f.p.length < 2) return 0; const m = p[p.length >> 1], o = foNear(f.p[1 - i], m[0], m[1]), me = foNear(p, o.x, o.z); return me.v > 0 ? -1 : 1; });
  }
};
FO.find = (x, z) => { FO.init(); for (const f of FO.list) { const b = f.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; const q = f.p.map(p => foNear(p, x, z)), m = Math.min(...q.map(e => e.q)); if (m <= f.hw + .35 || q.length > 1 && q[0].q + q[1].q < f.w + 1.6) return f; } return null; };
FO.deck = (f, x, z) => f.h(foNear(f.p[0], x, z).d);
FO.on = (x, z) => { const f = FO.find(x, z); if (!f) return null; const h = FO.deck(f, x, z); return h > .18 ? h : null; };
FO.y = (x, z, y = 0) => { const h = FO.on(x, z); return h !== null && y > h - 1.3 ? h : null; };
FO.up = (x, z) => { const h = FO.on(x, z); return h !== null && h > .9; };
FO.wet = (x, z) => { const f = FO.find(x, z); return !!f && f.kind === 'river'; };
FO.pitch = (x, z, y, tx, tz) => { const a = FO.y(x + tx, z + tz, y), b = FO.y(x - tx, z - tz, y); return a === null || b === null ? 0 : Math.atan((a - b) / 2); };
/* the street map's own drawing of the river bridge is left out: it would lie on the water under the deck */
FO.cur = -1; FO.skip = g => { FO.init(); const f = g.get; g.get = (x, z) => { if (FO.cur >= 0) { const o = FO.ids.get(FO.cur); if (o && o.kind === 'river' && FO.deck(o, x, z) > .3) return new B(); } return f.call(g, x, z); }; };
/* after the streets are laid: lamps go up on the parapets, vehicles parked where a ramp stands now go */
FO.lamps = () => {
  FO.init(); for (const l of LAMPS) { const f = FO.find(l[0], l[1]) || FO.find(l[0] + l[2] * 1.2, l[1] + l[3] * 1.2); if (!f) continue; const h = FO.deck(f, l[0], l[1]); if (h < .3) continue; const q = f.p.map(p => foNear(p, l[0], l[1])).sort((a, b) => a.q - b.q)[0], k = (f.hw + .15) / (q.q || 1); l[0] = q.x + (l[0] - q.x) * k; l[1] = q.z + (l[1] - q.z) * k; l[5] = h; }
  for (const [k, L] of SPOTS) SPOTS.set(k, L.filter(e => { const f = FO.find(e.x, e.z); if (!f) return true; const h = FO.deck(f, e.x, e.z); return h < .25 || h > 4.6 && f.kind === 'box'; }));
  for (const r of ROADS) for (const [id, f] of FO.ids) { const p = D.roads[id][2]; if (r.p[0][0] === p[0] && r.p[0][1] === p[1] && r.p.length * 2 === p.length) { r.fo = f; r.foi = f.way.findIndex(w => w.includes(id)); } }
  for (const r of PATHS) { const f = FO.ids.get(r.id); if (!f) continue; const i = f.way.findIndex(w => w.includes(r.id)); r.side = f.side[i]; if (f.kind === 'river') r.fo = f; }
};
/* how far to the side a vehicle may go: clear of the parapet, and of the divider where the two decks touch */
FO.lane = (r, d, s) => {
  const f = r.fo, out = f.hw - 1.5, inn = -f.side[r.foi]; if (!inn || s * inn <= 0) return clamp(s, -out, out);
  if (!r.inn) { const o = f.p[1 - r.foi], q = {}; r.inn = []; for (let k = 0; k <= r.L + 4; k += 4) { alongRoad(r, Math.min(k, r.L), 0, q); r.inn.push(Math.max(.6, Math.min(out, foNear(o, q.x, q.z).q / 2 - 1.6))); } }
  const k = clamp(d / 4, 0, r.inn.length - 1.001), i = k | 0; return inn * Math.min(Math.abs(s), lerp(r.inn[i], r.inn[i + 1], k - i));
};
/* a carriageway cut into pieces: place, direction, height, and how far the deck reaches on each side */
FO.cut = (f, i, step) => {
  const p = f.p[i], o = f.p[1 - i], out = []; let L = 0; const cum = p.map((q, j) => j ? L += Math.hypot(q[0] - p[j - 1][0], q[1] - p[j - 1][1]) : 0), n = Math.round(L / step), P = d => { let j = 1; while (j < p.length - 1 && cum[j] < d) j++; const t = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1); return [lerp(p[j - 1][0], p[j][0], t), lerp(p[j - 1][1], p[j][1], t)]; };
  for (let k = 0; k <= n; k++) { const d = k / n * L, q = P(d), a = P(Math.max(0, d - 3)), b = P(Math.min(L, d + 3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = { x: q[0], z: q[1], t, d: i ? foNear(f.p[0], ...q).d : d, l: -f.hw, r: f.hw, join: 0 }; e.y = f.h(e.d); if (o) { const m = foNear(o, ...q); if (m.q < f.w + 1.6) { e.join = -f.side[i]; if (e.join > 0) e.r = m.q / 2; else e.l = -m.q / 2; } } out.push(e); }
  return out;
};
FO.at2 = (e, o, y) => [e.x - e.t[1] * o, y, e.z + e.t[0] * o];
const foFace = (b, p, q, r, s, k, out) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2]; if (n >= 0) b.quad(p, q, r, s, k); else b.quad(s, r, q, p, k); };
/* a long block that follows the deck: across from oa to ob, from ya to yb above it */
const foBar = (b, e, g, oa, ob, ya, yb, k, top = k) => { const R = [-e.t[1], 0, e.t[0]], N = R.map(v => -v), P = FO.at2, [ea, eb, ga, gb] = [oa[0], ob[0], oa[1], ob[1]]; foFace(b, P(e, ea, e.y + yb), P(g, ga, g.y + yb), P(g, gb, g.y + yb), P(e, eb, e.y + yb), top, [0, 1, 0]); foFace(b, P(e, eb, e.y + ya), P(g, gb, g.y + ya), P(g, gb, g.y + yb), P(e, eb, e.y + yb), k, R); foFace(b, P(e, ea, e.y + ya), P(g, ga, g.y + ya), P(g, ga, g.y + yb), P(e, ea, e.y + yb), k, N); };
FO.sol = [];
FO.build = () => {
  FO.init(); const R = new Grid(300), M = new Grid(300), Y = new Grid(300), S = new B(), C = { c: col('#bdb9af'), c2: col('#a7a39a'), c3: col('#8f8c84'), top: col('#d6d2c7'), yel: col('#e0b52c'), blk: col('#26272a'), pave: col('#b9a896'), green: col('#2b7a4b'), saf: col('#d9772b'), white: col('#f1eee5') }, P = FO.at2;
  const mapped = (x, z, pad) => { for (const [ax, az, bx, bz, h, id] of RI.get(rk(x, z)) || []) { if (FO.ids.has(id)) continue; const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < h + pad) return true; } return D.rail.some(a => foNear(pts(a), x, z).q < pad + 2.4); };
  const box = (x, z, t, a, b, lo, h) => FO.sol.push({ x, z, tx: t[0], tz: t[1], a, b, lo, h });
  FO.list.forEach((f, n) => f.p.forEach((_, i) => {
    const step = f.kind === 'arch' ? 2 : 4, E = FO.cut(f, i, step), river = f.kind === 'river', span = river ? 28 : 24;
    /* piers first: the arches spring from them */
    const piers = []; { let s = null; for (let k = 1; k < E.length; k++) { const e = E[k]; if (f.closed(e.d) || e.y < .3) { s = null; continue; } s = s === null ? 0 : s + step; if (s && s >= span - 1) { for (const j of [0, 1, -1, 2, -2, 3, -3, 4]) { const g = E[k + j]; if (!g || f.closed(g.d)) continue; const wide = f.kind === 'arch' ? [-5.4, -2.7, 0, 2.7, 5.4] : river ? [-3, 0, 3] : [0]; if (wide.every(o => { const q = P(g, o, 0); return !mapped(q[0], q[2], 2); })) { piers.push(k + j); s = -j * step; break; } } } } }
    for (const k of piers) { const e = E[k], t = e.t, c = (e.l + e.r) / 2, q = P(e, river || f.kind === 'arch' ? c : 0, 0), b = R.get(q[0], q[2]), y = e.y - .9; if (f.kind === 'arch') { b.box(q[0], 0, q[2], .8, y - 1.3, 6.3, ...t, C.c2); b.box(q[0], y - 2, q[2], 1, .3, 6.5, ...t, C.top); box(q[0], q[2], t, .8, 6.3, -1, y); } else if (river) { b.box(q[0], -1, q[2], .75, y + 1, 4.6, ...t, C.c2); b.box(q[0], -1, q[2], 1.15, 1.5, 5, ...t, C.c3); b.box(q[0], y - .5, q[2], 1, .5, 5, ...t, C.top); box(q[0], q[2], t, 1.15, 5, -1, y); } else { b.box(q[0], 0, q[2], .75, y - 1, .95, ...t, C.c2); b.box(q[0], 0, q[2], .85, .8, 1.05, ...t, C.c3); for (let j = 0; j < 4; j++) b.box(q[0], y - 1 + j * .27, q[2], .8, .28, 1.2 + j * .75, ...t, C.c); box(q[0], q[2], t, .85, 1.05, -1, y - .2); } }
    const arch = k => { let a = null, b = null; for (const q of piers) { if (q <= k) a = q; if (q > k && b === null) b = q; } if (a === null) { a = k; while (a > 0 && !f.closed(E[a].d)) a--; } if (b === null) { b = k; while (b < E.length - 1 && !f.closed(E[b].d)) b++; } const u = b > a ? (k - a) / (b - a) * 2 - 1 : 0; return .75 + 1.9 * (1 - Math.sqrt(Math.max(0, 1 - u * u))); };
    for (let k = 0; k < E.length - 1; k++) {
      const e = E[k], g = E[k + 1]; if (Math.max(e.y, g.y) < .185) continue; const mx = (e.x + g.x) / 2, mz = (e.z + g.z) / 2, r = R.get(mx, mz), shut = f.closed((e.d + g.d) / 2), low3 = shut || Math.min(e.y, g.y) < 2.9, Lh = Math.hypot(g.x - e.x, g.z - e.z) / 2, my = (e.y + g.y) / 2;
      foFace(M.get(mx, mz), P(e, e.l, e.y + .015), P(e, e.r, e.y + .015), P(g, g.r, g.y + .015), P(g, g.l, g.y + .015), K.road, [0, 1, 0]);
      /* painted lines */
      const line = (a0, a1, b0, b1, w) => foFace(Y.get(mx, mz), P(e, a0 - w, e.y + .035), P(e, a0 + w, e.y + .035), P(g, b0 + w, g.y + .035), P(g, b0 - w, g.y + .035), K.mark, [0, 1, 0]), c = (e.l + e.r) / 2, c1 = (g.l + g.r) / 2, md = Math.floor(k * step / 4) % 3, road = river ? 4.3 : f.hw - .35;
      if (md === 0) line(river ? 0 : c, 0, river ? 0 : c1, 0, .07); for (const s of [-1, 1]) if (e.join !== s || !g.join) line(s * road, 0, s * road, 0, .06);
      for (const s of [-1, 1]) {
        const o = [s < 0 ? e.l : e.r, s < 0 ? g.l : g.r]; const joined = e.join === s && g.join === s, low = my < 1.1, stripe = low ? k & 1 ? C.yel : C.blk : C.c, wx = P(e, o[0], 0), vx = P(g, o[1], 0), X = (wx[0] + vx[0]) / 2, Z = (wx[2] + vx[2]) / 2, tt = [(vx[0] - wx[0]) / (Math.hypot(vx[0] - wx[0], vx[2] - wx[2]) || 1), (vx[2] - wx[2]) / (Math.hypot(vx[0] - wx[0], vx[2] - wx[2]) || 1)], hl = Math.hypot(vx[0] - wx[0], vx[2] - wx[2]) / 2 + .1;
        if (joined) { if (i === 0) { foBar(r, e, g, o.map(v => v - .16), o.map(v => v + .16), 0, .75, low ? stripe : C.c, low ? stripe : C.top); box(X, Z, tt, hl, .16, low3 ? -1 : my - 1.1, my + .8); } }
        else {
          const a = o.map(v => s < 0 ? v - .3 : v), b = o.map(v => s < 0 ? v : v + .3); foBar(r, e, g, a, b, 0, river ? .55 : .85, stripe, low ? stripe : C.top); box(X + -tt[1] * s * .15, Z + tt[0] * s * .15, tt, hl, .15, low3 ? -1 : my - 1.1, my + 1);
          if (river) { const in4 = o.map(v => v - s * 1.4); foBar(r, e, g, s < 0 ? o : in4, s < 0 ? in4 : o, 0, .17, C.pave); const mid = o.map(v => v + s * .15); for (const y of [.75, 1]) foBar(r, e, g, mid.map(v => v - .04), mid.map(v => v + .04), y, y + .06, C.green); if (!(k % 3)) { const q = P(e, mid[0], e.y); r.box(q[0], q[1], q[2], .2, 1.25, .2, ...e.t, C.saf); r.box(q[0], q[1] + 1.25, q[2], .26, .12, .26, ...e.t, C.white); } }
          /* outside face: earth wall on the ramps, slab edge or arch where it is open below */
          const oo = o.map(v => v + s * .3), out = [-e.t[1] * s, 0, e.t[0] * s]; if (shut) { const kk = (k * step >> 3) & 1 ? C.c : C.c2; foFace(r, P(e, oo[0], 0), P(g, oo[1], 0), P(g, oo[1], g.y), P(e, oo[0], e.y), kk, out); if (my > 1.3) foFace(r, P(e, oo[0] + s * .02, e.y - .5), P(g, oo[1] + s * .02, g.y - .5), P(g, oo[1] + s * .02, g.y - .25), P(e, oo[0] + s * .02, e.y - .25), C.top, out); }
          else { const u0 = f.kind === 'arch' ? arch(k) : .5, u1 = f.kind === 'arch' ? arch(k + 1) : .5; foFace(r, P(e, oo[0], e.y - u0), P(g, oo[1], g.y - u1), P(g, oo[1], g.y), P(e, oo[0], e.y), C.c, out); if (f.kind === 'arch') foFace(r, P(e, oo[0] + s * .03, e.y - u0), P(g, oo[1] + s * .03, g.y - u1), P(g, oo[1] + s * .03, g.y - u1 + .22), P(e, oo[0] + s * .03, e.y - u0 + .22), C.top, out); }
        }
      }
      if (!shut) { const el = e.join < 0 ? e.l : e.l - .3, er = e.join > 0 ? e.r : e.r + .3, gl = g.join < 0 ? g.l : g.l - .3, gr = g.join > 0 ? g.r : g.r + .3, dn = [0, -1, 0]; if (f.kind === 'arch') { const u0 = arch(k), u1 = arch(k + 1); foFace(r, P(e, el, e.y - u0), P(e, er, e.y - u0), P(g, gr, g.y - u1), P(g, gl, g.y - u1), C.c3, dn); } else { const q = 1.5; foFace(r, P(e, el, e.y - .5), P(e, el + q, e.y - .95), P(g, gl + q, g.y - .95), P(g, gl, g.y - .5), C.c3, dn); foFace(r, P(e, er, e.y - .5), P(e, er - q, e.y - .95), P(g, gr - q, g.y - .95), P(g, gr, g.y - .5), C.c3, dn); foFace(r, P(e, el + q, e.y - .95), P(e, er - q, e.y - .95), P(g, gr - q, g.y - .95), P(g, gl + q, g.y - .95), C.c2, dn); } }
      if (low3 && my > .96) {      // nobody fits under the low end
        const c = (e.l + e.r) / 2, q = P(e, c, 0), v = P(g, (g.l + g.r) / 2, 0); box((q[0] + v[0]) / 2, (q[2] + v[2]) / 2, e.t, Lh + .1, (e.r - e.l) / 2 + .2, -1, my - .7); }
      /* the end wall where the ramp stops and the open part starts */
      if (k && f.closed(E[k - 1].d) !== f.closed(e.d)) { const s = f.closed(e.d) ? -1 : 1, el = e.l - .3, er = e.r + .3; foFace(r, P(e, el, 0), P(e, er, 0), P(e, er, e.y - .3), P(e, el, e.y - .3), C.c2, [e.t[0] * s, 0, e.t[1] * s]); }
    }
    /* name boards at both ends of the ramp, on the outer parapet */
    { const lift = E.map((e, k) => [e, k]).filter(([e]) => e.y > 1.25), ends = lift.length ? [[lift[0][0], -1], [lift[lift.length - 1][0], 1]] : [], sd = f.side[i] || 1; for (const [e, w] of ends) { const o = sd < 0 ? e.l + .1 : e.r - .1, a = P(e, o + sd * .2, e.y + 1.9), b = P(e, o + sd * 3.8, e.y + 1.9), v0 = 1 - (n + 1) / 4, v1 = 1 - n / 4, up = p => [p[0], p[1] + .9, p[2]], F = [e.t[0] * w, 0, e.t[1] * w], right = [F[2], -F[0]], flip = (b[0] - a[0]) * right[0] + (b[2] - a[2]) * right[1] < 0, [l, rr] = flip ? [b, a] : [a, b]; S.quad(l, rr, up(rr), up(l), [1, 1, 1], [0, v0, 1, v0, 1, v1, 0, v1]); const r = R.get(e.x, e.z); for (const g of [o + sd * .25, o + sd * 3.6]) { const q = P(e, g, 0); r.box(q[0] - F[0] * .08, g === o + sd * .25 ? e.y : 0, q[2] - F[2] * .08, .06, g === o + sd * .25 ? 2.8 : e.y + 2.8, .06, 1, 0, C.c3); } } }
  }));
  R.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1 })); M.each(b => add(surface, b, CM.road, { recv: 1 })); Y.each(b => add(surface, b, CM.mark, { recv: 1, far: .7 }));
  const t = canvas(1024, 1024, g => FO.list.forEach((f, i) => { const y = i * 256; g.fillStyle = '#0d5a34'; g.fillRect(0, y, 1024, 256); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(14, y + 14, 996, 228); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 96px ${HF}`; g.fillText(f.hi, 512, y + 92, 950); g.font = `700 58px ${HF}`; g.fillText(f.en, 512, y + 184, 950); }));
  add(surface, S, new T3.MeshLambertMaterial({ map: t, vertexColors: true, side: T3.DoubleSide }), { far: .6 });
};
FO.solids = () => { for (const o of FO.sol) { const ex = Math.abs(o.tx) * o.a + Math.abs(o.tz) * o.b, ez = Math.abs(o.tz) * o.a + Math.abs(o.tx) * o.b; solid(o, o.x - ex, o.z - ez, o.x + ex, o.z + ez); } };
/* no tree may grow into a deck */
FO.tree = (x, z) => { FO.init(); for (const f of FO.list) { const b = f.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; for (const p of f.p) { const q = foNear(p, x, z); if (q.q < f.hw + 5.5 && f.h(foNear(f.p[0], x, z).d) > .8) return true; } } return false; };
ROADSIDE.push({ name: 'flyovers', hit: FO.tree });
