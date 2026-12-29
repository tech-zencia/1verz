/* Room for the metro pillars.  Load right after world.js, before anything reads the roads.
   The line and the roads both come from OpenStreetMap.  Where the viaduct runs down the middle of a road the map has one line for
   each carriageway, drawn a few metres off by eye, and the game gives each one its full width, so the two meet under the viaduct
   and the pillars end up standing in the tar.  Here every carriageway that runs along the raised line is nudged sideways, away
   from the line, until its edge is MEDIAN.gap metres clear of the pillars (never more than MEDIAN.cap metres).  The strip that
   opens between them is what the city and the stretch files already look for when they put up hedges and railings.
   Points that several roads share move together, so junctions stay joined.  Widths are not changed.
   MEDIAN.piers moves single pillars along the line, out of a crossing (the real line spans crossings in one go).
   The second half (a ROADSIDE plug-in, see roads.js) puts a kerbed island under every pillar that still stands on tar. */
'use strict';
/* force: [from s, to s, carriageway middle between these two offsets from the line, side to move it to, how far at most].
   Mawaiya: the map has both carriageways left of the line; on the satellite picture the viaduct stands between them. */
const MEDIAN = { force: [[7735, 8215, -6.5, 1.2, 1, 12]], gap: 1.7, cap: 3, log: { ways: 0, pts: 0, added: 0, max: 0 }, skip: new Set() /* road numbers to leave alone */, piers: new Map(), isles: [], ids: [] };
MEDIAN.off = typeof location !== 'undefined' && /[?&]nomedian/.test(location.search);      /* index.html?nomedian shows the roads as mapped, for comparing */
(() => { try {
  if (MEDIAN.off) return;
  const G = MEDIAN.gap, CAP = MEDIAN.cap, R = D.roads, LG = new Map(), ck = (x, z) => Math.floor(x / 80) * 9973 + Math.floor(z / 80);
  for (let s = 0; s <= LEN; s += 8) { if (elev(s) < 4.4) continue; const p = at(s), k = ck(p.x, p.z); if (!LG.has(k)) LG.set(k, []); LG.get(k).push([s, p.x, p.z]); }
  /* where a point is along the raised line: distance s, metres to the side u (same sign as at(s, u)), the line's direction */
  const loc = (x, z) => { let b = null, bd = 45 * 45; const i = Math.floor(x / 80), j = Math.floor(z / 80); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const q of LG.get((i + a) * 9973 + j + c) || []) { const d = (q[1] - x) ** 2 + (q[2] - z) ** 2; if (d < bd) { bd = d; b = q; } }
    if (!b) return null; let s = b[0], p = at(s); for (let n = 0; n < 2; n++) { s += (x - p.x) * p.tx + (z - p.z) * p.tz; p = at(s); } if (elev(s) < 4.4) return null; return { s, u: (x - p.x) * -p.tz + (z - p.z) * p.tx, tx: p.tx, tz: p.tz }; };
  MEDIAN.loc = loc;
  const key = (x, z) => x + ',' + z, move = new Map();
  R.forEach((r, id) => {
    const [w, o, a] = r; if (o > 1 || MEDIAN.skip.has(id) || a.length < 4) return;
    /* near enough to matter?  then put in points every 10 m or so, so that a long straight piece can follow the line */
    let near = false; for (let i = 0; i < a.length && !near; i += 2) { const l = loc(a[i], a[i + 1]); near = !!l && Math.abs(l.u) < w / 2 + G + 6; }
    if (!near) for (let i = 0; i < a.length - 2 && !near; i += 2) { const L = Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]); for (let d = 10; d < L && !near; d += 10) { const l = loc(a[i] + (a[i + 2] - a[i]) * d / L, a[i + 1] + (a[i + 3] - a[i + 1]) * d / L); near = !!l && Math.abs(l.u) < w / 2 + G; } }
    if (!near) return;
    const p = [], old = []; for (let i = 0; i < a.length; i += 2) { p.push([a[i], a[i + 1], 1]); if (i < a.length - 2) { const L = Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]), n = Math.ceil(L / 10); if (n > 1 && (loc(a[i], a[i + 1]) || loc(a[i + 2], a[i + 3]) || loc((a[i] + a[i + 2]) / 2, (a[i + 1] + a[i + 3]) / 2))) for (let q = 1; q < n; q++) p.push([a[i] + (a[i + 2] - a[i]) * q / n, a[i + 1] + (a[i + 3] - a[i + 1]) * q / n, 0]); } }
    const n = p.length, L = p.map(q => loc(q[0], q[1])), want = new Float64Array(n), side = new Int8Array(n), ok = new Uint8Array(n), cap = new Float64Array(n).fill(CAP);
    for (let i = 0; i < n; i++) { const l = L[i]; if (!l) continue; const A = p[Math.max(0, i - 1)], C = p[Math.min(n - 1, i + 1)], d = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1; if (Math.abs((C[0] - A[0]) / d * l.tx + (C[1] - A[1]) / d * l.tz) < .9 || Math.abs(l.u) >= w / 2 + G) continue; const F = MEDIAN.force.find(f => l.s > f[0] && l.s < f[1] && l.u > f[2] && l.u < f[3]); ok[i] = 1; side[i] = F ? F[4] : Math.abs(l.u) >= 1 ? Math.sign(l.u) : 0; cap[i] = F ? F[5] : CAP; }
    /* a carriageway whose middle lies right under the line keeps the side it is on before and after */
    for (let i = 0; i < n; i++) if (ok[i] && !side[i]) { let s = 0; for (let j = 1; j < n && !s; j++) { for (const k of [i - j, i + j]) if (k >= 0 && k < n && ok[k] && side[k]) { s = side[k]; break; } } side[i] = s; }
    let any = false; for (let i = 0; i < n; i++) if (ok[i] && side[i]) { const need = w / 2 + G - side[i] * L[i].u; if (need > 0) { want[i] = side[i] * Math.min(cap[i], need); any = true; } }
    if (!any) return;
    /* ease in and out over a few points; never less than what a point needs on its own side */
    let sm = Array.from(want); for (let t = 0; t < 3; t++) sm = sm.map((v, i) => (sm[Math.max(0, i - 1)] + v * 2 + sm[Math.min(n - 1, i + 1)]) / 4);
    for (let i = 0; i < n; i++) { let v = want[i] > 0 ? Math.max(want[i], sm[i]) : want[i] < 0 ? Math.min(want[i], sm[i]) : sm[i]; { const m = Math.max(...cap); v = Math.max(-m, Math.min(m, v)); } if (Math.abs(v) < .05) continue; const l = L[i] || loc(p[i][0], p[i][1]); if (!l) continue; p[i][3] = [-l.tz * v, l.tx * v]; if (p[i][2]) { const k = key(p[i][0], p[i][1]), m = move.get(k); if (!m || Math.hypot(...m) < Math.abs(v)) move.set(k, p[i][3]); } MEDIAN.log.max = Math.max(MEDIAN.log.max, Math.abs(v)); }
    r.med = p; MEDIAN.log.ways++; MEDIAN.ids.push(id);
  });
  /* apply: shared points take one and the same move in every road that has them */
  R.forEach(r => {
    const a = r[2]; if (r.med) { const o = []; for (const q of r.med) { const m = q[2] ? move.get(key(q[0], q[1])) : q[3]; if (!q[2]) MEDIAN.log.added++; if (m) MEDIAN.log.pts++; o.push(Math.round((q[0] + (m ? m[0] : 0)) * 100) / 100, Math.round((q[1] + (m ? m[1] : 0)) * 100) / 100); } r[2] = o; delete r.med; return; }
    if (r[1] > 2) return; for (let i = 0; i < a.length; i += 2) { const m = move.get(key(a[i], a[i + 1])); if (m) { a[i] = Math.round((a[i] + m[0]) * 100) / 100; a[i + 1] = Math.round((a[i + 1] + m[1]) * 100) / 100; MEDIAN.log.pts++; } }
  });
} catch (e) { console.error('median.js roads', e); } })();

/* ---------- single pillars out of the crossings ----------
   A pillar that would stand in the carriageway of a street crossing the line is slid along the line, up to 19 m, to the first
   place clear of it; the span over the crossing gets that much longer, as on the real viaduct.  pierS() in world.js reads this. */
(() => { try {
  if (MEDIAN.off) return;
  const R = D.roads, G = new Map(), ck = (x, z) => Math.floor(x / 60) * 9973 + Math.floor(z / 60);
  R.forEach(([w, o, a], id) => { if (o > 1) return; for (let i = 0; i < a.length - 2; i += 2) { const L = Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]); if (L < .05) continue; const n = Math.ceil(L / 25), seen = new Set(); for (let q = 0; q <= n; q++) { const k = ck(a[i] + (a[i + 2] - a[i]) * q / n, a[i + 1] + (a[i + 3] - a[i + 1]) * q / n); if (seen.has(k)) continue; seen.add(k); if (!G.has(k)) G.set(k, []); G.get(k).push([a[i], a[i + 1], a[i + 2], a[i + 3], L, w]); } } });
  /* is the point on a street that crosses the line here (pad metres clear of its edge)? */
  const cross = MEDIAN.cross = (s, pad = 1.4, n = 0) => { const p = at(s, n), i = Math.floor(p.x / 60), j = Math.floor(p.z / 60); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [ax, az, bx, bz, L, w] of G.get((i + a) * 9973 + j + c) || []) { const dx = (bx - ax) / L, dz = (bz - az) / L; if (Math.abs(dx * p.tx + dz * p.tz) > .8) continue; const t = Math.max(0, Math.min(L, (p.x - ax) * dx + (p.z - az) * dz)); if (Math.hypot(ax + dx * t - p.x, az + dz * t - p.z) < w / 2 + pad) return true; } return false; };
  for (let s = 0; s < LEN; s += 28) { if (elev(s) <= 4.4 || ST.some(n => Math.abs(n.s - s) < 49) || s === 21756 || !cross(s)) continue; for (let d = 2; d <= 19; d += 1) { const c = [s - d, s + d].find(q => elev(q) > 4.4 && !cross(q)); if (c !== undefined) { MEDIAN.piers.set(s, c); break; } } }
} catch (e) { console.error('median.js piers', e); } })();

/* ---------- a kerbed island under every pillar that still stands on tar ----------
   Where the carriageways could not be moved far enough, or the line really runs along one side of the road, a pillar gets a low
   island of its own, black and yellow kerb, pointed at both ends, so that it reads as a divider and nothing drives into it. */
MEDIAN.pillars = () => { const P = []; for (let s = 0; s < LEN; s += 28) if (elev(s) > 4.4 && !ST.some(n => Math.abs(n.s - s) < 49)) P.push({ s: pierS(s), hl: 5 }); for (const st of ST) if (elev(st.s) > 4.4) for (let q = st.s - 40; q <= st.s + 40; q += 16) P.push({ s: q, hl: 4.5 }); return P; };
MEDIAN.spots = [[0, 0], [0, 1.2], [0, -1.2], [2, .8], [2, -.8], [-2, .8], [-2, -.8]];
MEDIAN.build = () => {
  if (MEDIAN.off) return;
  const K = new Grid(500), T = new Grid(500), HW = 1.32, H = .3, top = col('#8f8a80'), tar = MEDIAN.tar = (s, n) => { const p = at(s, n); return onRoad(p.x, p.z, 0) && !(typeof FO !== 'undefined' && FO.y && FO.y(p.x, p.z, 99) !== null); };
  for (const e of MEDIAN.pillars()) {
    const s = e.s; if (!MEDIAN.spots.some(([d, n]) => tar(s + d, n))) continue;
    { const q = at(s); if (OCS.some(o => !o.p && Math.abs(o[5] - 1.28) < .01 && Math.hypot(o[0] - q.x, o[1] - q.z) < 3.2)) { MEDIAN.isles.push(s); continue; } }      /* road2.js has already planted a median here */
    /* as long as the tar under it lasts, but never into a street that crosses */
    let a = 0, z = 0; for (; a < e.hl; a += .5) if (MEDIAN.cross(s - a - .5, .3) && a > 1.6 || ![0, 1, -1].some(n => tar(s - a - .5, n))) break; for (; z < e.hl; z += .5) if (MEDIAN.cross(s + z + .5, .3) && z > 1.6 || ![0, 1, -1].some(n => tar(s + z + .5, n))) break; a = Math.max(a, 1.8); z = Math.max(z, 1.8); if (MEDIAN.cross(s, .3)) a = z = 1.25;      /* in a crossing it cannot be moved out of: a round foot only, traffic passes on both sides */
    const c = at(s), kb = K.get(c.x, c.z), tb = T.get(c.x, c.z), O = [], N = 5, nz = Math.min(HW * 1.6, z), na = Math.min(HW * 1.6, a); for (let i = 0; i <= N; i++) { const g = -Math.PI / 2 + i / N * Math.PI; O.push([z - nz + Math.cos(g) * nz, Math.sin(g) * HW]); } for (let i = 0; i <= N; i++) { const g = Math.PI / 2 + i / N * Math.PI; O.push([-a + na + Math.cos(g) * na, Math.sin(g) * HW]); }
    const W = O.map(([l, n]) => { const p = at(s + l, n); return [p.x, p.z]; }); let u = 0;
    for (let i = 0; i < W.length; i++) { const A = W[i], C = W[(i + 1) % W.length], L = Math.hypot(C[0] - A[0], C[1] - A[1]), kr = lkKerb(0, u / 2, (u + L) / 2); u += L; kb.quad([C[0], .1, C[1]], [A[0], .1, A[1]], [A[0], .1 + H, A[1]], [C[0], .1 + H, C[1]], LKK.one, kr); const A2 = [c.x + (A[0] - c.x) * .86, c.z + (A[1] - c.z) * .86], C2 = [c.x + (C[0] - c.x) * .86, c.z + (C[1] - c.z) * .86]; kb.quad([A[0], .1 + H, A[1]], [A2[0], .1 + H, A2[1]], [C2[0], .1 + H, C2[1]], [C[0], .1 + H, C[1]], LKK.one, kr); tb.tri([c.x, .1 + H, c.z], [C2[0], .1 + H, C2[1]], [A2[0], .1 + H, A2[1]], top); }
    const m = at(s + (z - a) / 2); OCS.push([m.x, m.z, m.tx, m.tz, Math.max(.9, (a + z) / 2 - .4), a < 1.5 ? 1 : HW - .12, .5]); MEDIAN.isles.push(s);
  }
  K.each(b => { upward(b); add(surface, b, MAT.kerb, { recv: 1, far: .5 }); }); T.each(b => { upward(b); add(surface, b, MAT.solid, { recv: 1, far: .5 }); });
};
if (typeof ROADSIDE !== 'undefined') ROADSIDE.push({ name: 'metro pillar islands', build: MEDIAN.build }); else addEventListener('DOMContentLoaded', () => { if (typeof ROADSIDE !== 'undefined') ROADSIDE.push({ name: 'metro pillar islands', build: MEDIAN.build }); });
