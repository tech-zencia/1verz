/* Free roam street map: road graph from D.roads, routes by time, minimap and full map. Contract in tools/ROAM.md */
'use strict';
let gpsTarget = null;
const GPS = { g: null, marks: new Map(), route: null, open: false, ms: 0 };

/* ---------- road graph ---------- */
// Speeds in m/s by road width (bake.py: 7 tertiary, 9 secondary, 10 and 14 primary, 11 and 15 trunk)
const gpsSpeed = w => w >= 15 ? 16 : w >= 14 ? 14 : w >= 11 ? 17 : w >= 10 ? 14 : w >= 9 ? 12 : 9;
const GB = { x0: -10500, z0: -9500, w: 23000, h: 22900 };  // all roads lie inside
const GPS_CELL = 100, GPS_SNAP = 2.5, gpsKey = (i, j) => i * 100003 + j;

function gpsGraph() {
  if (GPS.g) return GPS.g;
  const t0 = performance.now(), R = [], cells = new Map(), seg = [];
  D.roads.forEach(([w, one, a, name], id) => {
    if (one > 1 || a.length < 4) return; const cum = [0], r = R.length;
    for (let i = 2; i < a.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]));
    R.push({ id, w, one, a, cum, len: cum[cum.length - 1], v: gpsSpeed(w), name: name || '', cuts: [], e0: 0 });
    for (let i = 0; i < a.length - 2; i += 2) { const L = cum[i / 2 + 1] - cum[i / 2]; if (L > 0) seg.push([a[i], a[i + 1], a[i + 2], a[i + 3], r, cum[i / 2], L, Math.min(a[i], a[i + 2]), Math.max(a[i], a[i + 2]), Math.min(a[i + 1], a[i + 3]), Math.max(a[i + 1], a[i + 3])]); }
  });
  // every grid cell a segment runs through, padded so that ends lying just outside are still found
  const C = GPS_CELL, pad = 3;
  for (const s of seg) {
    const [ax, az, bx, bz] = s, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    for (let i = Math.floor((x0 - pad) / C); i <= Math.floor((x1 + pad) / C); i++) {
      let lo = z0, hi = z1; if (x1 - x0 > .01) { const f = x => az + (bz - az) * clamp((x - ax) / (bx - ax), 0, 1), p = f(i * C - pad), q = f(i * C + C + pad); lo = Math.min(p, q); hi = Math.max(p, q); }
      for (let j = Math.floor((lo - pad) / C); j <= Math.floor((hi + pad) / C); j++) { const k = gpsKey(i, j), c = cells.get(k); if (c) c.push(s); else cells.set(k, [s]); }
    }
  }
  // nodes: points closer than GPS_SNAP are the same junction
  const nx = [], nz = [], hash = new Map(), S = GPS_SNAP;
  const node = (x, z) => {
    const i = Math.floor(x / S), j = Math.floor(z / S); let b = S, n = -1;
    for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) for (const m of hash.get(gpsKey(p, q)) || []) { const d = Math.hypot(nx[m] - x, nz[m] - z); if (d < b) { b = d; n = m; } }
    if (n < 0) { n = nx.length; nx.push(x); nz.push(z); const k = gpsKey(i, j), c = hash.get(k); if (c) c.push(n); else hash.set(k, [n]); } return n;
  };
  const cut = (r, s, x, z) => R[r].cuts.push([s, node(x, z)]);
  // 1. road ends, and other roads passing within GPS_SNAP of an end
  R.forEach((r, i) => {
    const a = r.a, n = a.length; cut(i, 0, a[0], a[1]); cut(i, r.len, a[n - 2], a[n - 1]);
    for (const q of [0, n - 2]) { const x = a[q], z = a[q + 1]; for (const s of cells.get(gpsKey(Math.floor(x / C), Math.floor(z / C))) || []) { if (s[4] === i) continue; const t = clamp(((x - s[0]) * (s[2] - s[0]) + (z - s[1]) * (s[3] - s[1])) / (s[6] * s[6]), 0, 1); if (Math.hypot(s[0] + (s[2] - s[0]) * t - x, s[1] + (s[3] - s[1]) * t - z) < S) cut(s[4], s[5] + t * s[6], x, z); } }
  });
  // 2. points two roads share
  const at0 = new Map(); R.forEach((r, i) => { for (let q = 0; q < r.a.length; q += 2) { const k = r.a[q] + ',' + r.a[q + 1], c = at0.get(k); if (c) c.push(i, q); else at0.set(k, [i, q]); } });
  for (const c of at0.values()) if (c.length > 2) for (let q = 0; q < c.length; q += 2) { const r = R[c[q]], p = c[q + 1]; cut(c[q], r.cum[p / 2], r.a[p], r.a[p + 1]); }
  // 3. crossings without a shared point. Flyovers count too: the game's ground is flat and slip roads are not in the data
  for (const [k, list] of cells) for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
    const s = list[p], u = list[q]; if (s[4] === u[4] || s[7] > u[8] || u[7] > s[8] || s[9] > u[10] || u[9] > s[10]) continue;
    const sx = s[2] - s[0], sz = s[3] - s[1], ux = u[2] - u[0], uz = u[3] - u[1], d = sx * uz - sz * ux; if (Math.abs(d) < 1e-6) continue;
    const t = ((u[0] - s[0]) * uz - (u[1] - s[1]) * ux) / d, w = ((u[0] - s[0]) * sz - (u[1] - s[1]) * sx) / d; if (t < 0 || t > 1 || w < 0 || w > 1) continue;
    const x = s[0] + sx * t, z = s[1] + sz * t; if (gpsKey(Math.floor(x / C), Math.floor(z / C)) !== k) continue;
    cut(s[4], s[5] + t * s[6], x, z); cut(u[4], u[5] + w * u[6], x, z);
  }
  // directed edges come in pairs: 2k runs along the road's points, 2k + 1 against them; `bad` is against a one-way street
  const E = { r: [], a: [], b: [], s0: [], s1: [], bad: [], hx: [], hz: [], tx: [], tz: [] }, out = nx.map(() => []);
  R.forEach((r, i) => {
    r.cuts.sort((p, q) => p[0] - q[0]); const c = [r.cuts[0]]; for (const q of r.cuts) { const l = c[c.length - 1]; if (q[1] !== l[1] || q[0] - l[0] > 8) c.push(q); }
    r.cuts = c; r.e0 = E.r.length;
    for (let k = 1; k < c.length; k++) for (const back of [0, 1]) {
      const p = c[k - 1 + back], q = c[k - back], n = E.r.length; E.r.push(i); E.a.push(p[1]); E.b.push(q[1]); E.s0.push(p[0]); E.s1.push(q[0]); E.bad.push(back && r.one ? 1 : 0); out[p[1]].push(n);
      const L = Math.abs(q[0] - p[0]), m = Math.min(L, 14), g = back ? -1 : 1, h0 = gpsAt(r, p[0]), h1 = gpsAt(r, p[0] + g * m), t0 = gpsAt(r, q[0] - g * m), t1 = gpsAt(r, q[0]);
      const h = Math.hypot(h1[0] - h0[0], h1[1] - h0[1]) || 1, t = Math.hypot(t1[0] - t0[0], t1[1] - t0[1]) || 1; E.hx.push((h1[0] - h0[0]) / h); E.hz.push((h1[1] - h0[1]) / h); E.tx.push((t1[0] - t0[0]) / t); E.tz.push((t1[1] - t0[1]) / t);
    }
  });
  const M = E.r.length, G = GPS.g = { R, E, M, out, nx, nz, cells, cost: new Float64Array(M), from: new Int32Array(M), seen: new Int32Array(M), done: new Int32Array(M), run: 0 };
  // the largest set of roads from which every other road in it can be reached and left again
  const N = nx.length, inn = nx.map(() => []); for (let e = 0; e < M; e++) if (!E.bad[e]) inn[E.b[e]].push(e);
  const order = [], mark = new Uint8Array(N);
  for (let i = 0; i < N; i++) { if (mark[i]) continue; mark[i] = 1; const st = [i], ix = [0]; while (st.length) { const v = st[st.length - 1], k = ix[ix.length - 1]++; if (k < out[v].length) { const e = out[v][k], w = E.b[e]; if (!E.bad[e] && !mark[w]) { mark[w] = 1; st.push(w); ix.push(0); } } else { order.push(v); st.pop(); ix.pop(); } } }
  const comp = new Int32Array(N).fill(-1); let nc = 0; for (let i = N - 1; i >= 0; i--) { if (comp[order[i]] >= 0) continue; const st = [order[i]]; comp[order[i]] = nc; while (st.length) for (const e of inn[st.pop()]) if (comp[E.a[e]] < 0) { comp[E.a[e]] = nc; st.push(E.a[e]); } nc++; }
  const km = new Float64Array(nc); let all = 0, best = 0; for (let e = 0; e < M; e += 2) { const L = E.s1[e] - E.s0[e]; all += L; if (comp[E.a[e]] === comp[E.b[e]]) km[comp[E.a[e]]] += L; } for (let i = 1; i < nc; i++) if (km[i] > km[best]) best = i;
  G.main = new Uint8Array(M); for (let e = 0; e < M; e++) G.main[e] = comp[E.a[e]] === best && comp[E.b[e]] === best ? 1 : 0;
  G.km = all / 1000; G.mainKm = km[best] / 1000; GPS.ms = performance.now() - t0; return G;
}
/* point at distance s along road r */
function gpsAt(r, s) { const c = r.cum; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; } const t = clamp((s - c[lo]) / (c[hi] - c[lo] || 1), 0, 1), a = r.a; return [a[lo * 2] + (a[hi * 2] - a[lo * 2]) * t, a[lo * 2 + 1] + (a[hi * 2 + 1] - a[lo * 2 + 1]) * t]; }
/* nearest point of each road around (x, z): all roads within `extra` metres of the closest one. ok(road, s) can refuse a place */
function gpsAround(x, z, extra, ok) {
  const G = gpsGraph(), C = GPS_CELL, ci = Math.floor(clamp(x, GB.x0, GB.x0 + GB.w) / C), cj = Math.floor(clamp(z, GB.z0, GB.z0 + GB.h) / C), best = new Map(); let b = Infinity;
  for (let q = 0; q < 240 && b + extra > (q - 1) * C; q++) for (let i = ci - q; i <= ci + q; i++) for (let j = cj - q; j <= cj + q; j += q && Math.abs(i - ci) < q ? 2 * q : 1) for (const s of G.cells.get(gpsKey(i, j)) || []) {
    const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (s[6] * s[6]), 0, 1), px = s[0] + dx * t, pz = s[1] + dz * t, d = Math.hypot(px - x, pz - z);
    if (d > b + extra) continue; const o = best.get(s[4]); if (o && o.d <= d || ok && !ok(s[4], s[5] + t * s[6])) continue;
    best.set(s[4], { r: s[4], s: s[5] + t * s[6], x: px, z: pz, tx: dx / s[6], tz: dz / s[6], d }); if (d < b) b = d;
  }
  return [...best.values()].filter(p => p.d <= b + extra).sort((p, q) => p.d - q.d);
}
function gpsNearest(x, z) { const p = gpsAround(x, z, 0)[0]; if (!p) return null; const r = GPS.g.R[p.r]; return { x: p.x, z: p.z, tx: p.tx, tz: p.tz, w: r.w, d: p.d, one: r.one === 1, name: gpsName(r) }; }
/* first edge (along the road's points) that holds distance s of road r, or -1 */
function gpsEdge(r, s) { const c = r.cuts; for (let k = 1; k < c.length; k++) if (s <= c[k][0] || k === c.length - 1) return r.e0 + (k - 1) * 2; return -1; }
/* real OpenStreetMap name, tidied; junction names and bare "Flyover" make poor directions */
function gpsName(r) { return !r.name || /^flyover$|chauraha|chowraha|chowk|circle/i.test(r.name) ? '' : r.name.replace(/(^|\s)[a-z]/g, c => c.toUpperCase()).replace(/\bRd\b/, 'Road').replace(/ Ext\. /, ' Extension '); }

/* ---------- shortest route by time ---------- */
/* seconds lost in the turn from edge p into edge e; right turns cross the oncoming traffic, as India drives on the left */
function gpsBend(E, p, e) { if ((p ^ 1) === e) return 25; const c = E.tx[p] * E.hx[e] + E.tz[p] * E.hz[e]; if (c > .8) return 0; if (c < -.87) return 15; return E.tx[p] * E.hz[e] - E.tz[p] * E.hx[e] > 0 ? 5 : 2.5; }
/* places to join or leave the network: roads near the point, plus the nearest road of the main network in case those lead nowhere */
function gpsDoors(x, z, foot) {
  const G = gpsGraph(), l = gpsAround(x, z, 40).slice(0, 10), usable = p => { const e = gpsEdge(G.R[p.r], p.s); return e >= 0 && G.main[e]; };
  if (!foot && !l.some(usable)) l.push(...gpsAround(x, z, 0, (r, s) => { const e = gpsEdge(G.R[r], s); return e >= 0 && G.main[e]; }));
  return l;
}
/* opt: foot (ignore one-way signs), hx, hz (heading of a moving vehicle) */
function gpsFind(ax, az, bx, bz, opt = {}) {
  const G = gpsGraph(), { R, E, out, cost, from, seen, done } = G, foot = opt.foot, A = gpsDoors(ax, az, foot), Z = gpsDoors(bx, bz, foot); if (!A.length || !Z.length) return null;
  const run = ++G.run, top = foot ? 1.8 : 17, va = r => foot ? 1.8 : r.v, goal = new Map(), start = new Map();
  for (const p of Z) { const e = gpsEdge(R[p.r], p.s); for (const k of [e, e + 1]) if (foot || !E.bad[k]) goal.set(k, { s: p.s, c: (p.d - Z[0].d) * 1.5, p }); }
  // heap of [estimate, edge]
  const H = [], push = (f, e) => { let i = H.length; H.push([f, e]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p; } H[i] = [f, e]; };
  const pop = () => { const r = H[0], l = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return r; };
  const est = e => Math.max(0, Math.hypot(G.nx[E.b[e]] - bx, G.nz[E.b[e]] - bz) - Z[Z.length - 1].d) / top;
  let best = Infinity, endAt = -1, endFrom = -1;
  for (const p of A) {
    const e = gpsEdge(R[p.r], p.s), r = R[p.r];
    for (const k of [e, e + 1]) {
      if (!foot && E.bad[k]) continue; let c = (p.d - A[0].d) * 1.5; if (opt.hx !== undefined) { const g = k & 1 ? -1 : 1; if ((p.tx * opt.hx + p.tz * opt.hz) * g < -.2) c += 20; }
      const f = goal.get(k); if (f && (k & 1 ? f.s <= p.s : f.s >= p.s)) { const t = c + Math.abs(f.s - p.s) / va(r) + f.c; if (t < best) { best = t; endAt = k; endFrom = -2; start.set('d' + k, p); } }
      c += Math.abs(E.s1[k] - p.s) / va(r); if (seen[k] !== run || c < cost[k]) { seen[k] = run; cost[k] = c; from[k] = -1; start.set(k, p); push(c + est(k), k); }
    }
  }
  while (H.length) {
    const [f, e] = pop(); if (f >= best) break; if (done[e] === run) continue; done[e] = run;
    for (const n of out[E.b[e]]) {
      if (!foot && E.bad[n]) continue; const r = R[E.r[n]], c = cost[e] + (foot ? 0 : gpsBend(E, e, n)), q = goal.get(n);
      if (q) { const t = c + Math.abs(q.s - E.s0[n]) / va(r) + q.c; if (t < best) { best = t; endAt = n; endFrom = e; } }
      const t = c + Math.abs(E.s1[n] - E.s0[n]) / va(r); if (done[n] !== run && (seen[n] !== run || t < cost[n])) { seen[n] = run; cost[n] = t; from[n] = e; push(t + est(n), n); }
    }
  }
  if (endAt < 0) return null;
  // edges back to front, then their points
  const list = [endAt]; if (endFrom >= 0) for (let e = endFrom; e >= 0; e = from[e]) list.push(e); list.reverse();
  const S0 = endFrom === -2 ? start.get('d' + endAt) : start.get(list[0]), pts = [[S0.x, S0.z]], joints = [], edges = []; let len = 0;
  const add = (x, z, min) => { const l = pts[pts.length - 1], d = Math.hypot(x - l[0], z - l[1]); if (d > min) { pts.push([x, z]); len += d; } };
  list.forEach((e, i) => {
    const r = R[E.r[e]], last = i === list.length - 1, a = i ? E.s0[e] : S0.s, b = last ? goal.get(e).s : E.s1[e], g = e & 1 ? -1 : 1, c = r.cum;
    for (let k = g > 0 ? 0 : c.length - 1; k >= 0 && k < c.length; k += g) if ((c[k] - a) * g > 1 && (b - c[k]) * g > 1) add(r.a[k * 2], r.a[k * 2 + 1], .3);
    if (last) { const p = goal.get(e).p; add(p.x, p.z, .05); } else add(G.nx[E.b[e]], G.nz[E.b[e]], .05);
    edges.push(e); if (!last) joints.push([len, e, list[i + 1], E.b[e]]);
  });
  if (pts.length < 2) pts.push([goal.get(endAt).p.x, goal.get(endAt).p.z]);
  return { pts, len, time: best, joints, edges };
}
function gpsRoute(ax, az, bx, bz) { const r = gpsFind(ax, az, bx, bz); return r && { pts: r.pts, len: r.len }; }

/* ---------- turns ---------- */
/* junctions where the driver has a choice and the route changes direction; close ones (both carriageways, a roundabout) are one turn */
function gpsTurns(r) {
  const G = GPS.g, E = G.E, cum = r.cum, P = s => { s = clamp(s, 0, r.len); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = r.pts[i - 1], b = r.pts[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  const dir = (a, b) => { const p = P(a), q = P(b); return Math.atan2(q[1] - p[1], q[0] - p[0]); }, diff = (a, b) => { const d = b - a; return Math.atan2(Math.sin(d), Math.cos(d)); }, out = []; let g = null;
  for (const [s, e, n, node] of r.joints) {
    if (s < 3 || r.len - s < 3) continue; const uturn = (e ^ 1) === n; if (!uturn && !G.out[node].some(k => k !== n && k !== (e ^ 1) && !E.bad[k])) continue;
    const a = uturn ? Math.PI : diff(dir(Math.max(0, s - 18), s), dir(s, Math.min(r.len, s + 18))); if (Math.abs(a) < .55) continue;
    if (g && s - g.b < 45) { g.b = s; g.n = n; g.u = g.u || uturn; g.t += a; } else { g = { a: s, b: s, n, u: uturn, t: a }; out.push(g); }
  }
  return out.map(g => {
    let a = g.u ? Math.PI : diff(dir(Math.max(0, g.a - 18), g.a), dir(g.b, Math.min(r.len, g.b + 18))); const m = Math.abs(a); if (m > 2.4 && a * g.t < 0) a = g.t;  // near 180 degrees the single bends tell the side
    // a U-turn comes back beside the way in; an equally sharp turn into another street does not
    const p = P(g.a - 45), q = P(g.b + 45), back = g.u || m > 2.5 && g.a > 45 && Math.hypot(p[0] - q[0], p[1] - q[1]) < 24, side = a > 0 ? 'right' : 'left';
    return { s: g.a, a, name: gpsName(G.R[E.r[g.n]]), say: m < .5 ? '' : back ? 'Make a U-turn' : m > 2.4 ? `Turn sharp ${side}` : `${m < 1 ? 'Keep' : 'Turn'} ${side}` };
  }).filter(t => t.say);
}
const gpsDist = m => m >= 9950 ? `${Math.round(m / 1000)} km` : m >= 995 ? `${(m / 1000).toFixed(1)} km` : m >= 200 ? `${Math.round(m / 50) * 50} m` : `${Math.max(10, Math.round(m / 10) * 10)} m`;
function gpsTurn() {
  const r = GPS.route; if (!r || !gpsTarget || GPS.off > 40) return ''; const left = r.len - GPS.s; if (left < 15) return '';
  if (RM.veh && GPS.wrong > 1.2) return 'Turn round when you can';
  const t = r.turns.find(t => t.s > GPS.s - 4); if (!t || t.s - GPS.s > 1500) return `Straight on for ${gpsDist(t ? t.s - GPS.s : left)}`;
  const d = t.s - GPS.s, on = t.name ? ` onto ${t.name}` : ''; return d < 18 ? `${t.say} now${on}` : `${t.say} in ${gpsDist(d)}${on}`;
}

/* ---------- target and following the route ---------- */
Object.assign(GPS, { s: 0, i: 1, off: 0, wrong: 0, lost: 0, wait: 0, tick: 0, px: 1e9, pz: 1e9, own: false });
function gpsSet(x, z, label) { gpsTarget = { x, z, label: label || '' }; GPS.own = false; gpsPlan(); gpsDirty(); }
function gpsClear() { gpsTarget = GPS.route = null; GPS.own = false; gpsDirty(); }
function gpsPlan() {
  GPS.route = null; GPS.wait = 2; GPS.lost = GPS.wrong = 0; GPS.px = RM.x; GPS.pz = RM.z; if (!gpsTarget) return;
  const v = RM.veh, y = v ? v.yaw + (v.v < -1 ? Math.PI : 0) : 0, r = gpsFind(RM.x, RM.z, gpsTarget.x, gpsTarget.z, v ? { hx: Math.cos(y), hz: Math.sin(y) } : { foot: true }); if (!r) return;
  r.cum = [0]; for (let i = 1; i < r.pts.length; i++) r.cum.push(r.cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1])); r.len = r.cum[r.cum.length - 1]; r.turns = gpsTurns(r); const e = r.pts[r.pts.length - 1]; r.tail = Math.hypot(e[0] - gpsTarget.x, e[1] - gpsTarget.z);
  GPS.route = r; GPS.i = 1; GPS.s = 0; GPS.off = Math.hypot(r.pts[0][0] - RM.x, r.pts[0][1] - RM.z);
}
/* where the player is on the route: look a little back and 400 m ahead, so that a route crossing itself does not confuse it */
function gpsFollow() {
  const r = GPS.route, scan = (a, b) => { let d = Infinity; for (let i = Math.max(1, a); i < r.pts.length && (i <= a + 3 || r.cum[i - 1] < b); i++) { const p = r.pts[i - 1], q = r.pts[i], dx = q[0] - p[0], dz = q[1] - p[1], L = dx * dx + dz * dz || 1, t = clamp(((RM.x - p[0]) * dx + (RM.z - p[1]) * dz) / L, 0, 1), e = Math.hypot(p[0] + dx * t - RM.x, p[1] + dz * t - RM.z); if (e < d - .01) { d = e; GPS.i = i; GPS.s = r.cum[i - 1] + t * Math.sqrt(L); GPS.off = e; GPS.hx = dx / Math.sqrt(L); GPS.hz = dz / Math.sqrt(L); } } return d; };
  if (scan(GPS.i - 2, GPS.s + 400) > 40) scan(1, Infinity);
}
function gpsLeft() { if (!gpsTarget) return 0; const straight = Math.hypot(gpsTarget.x - RM.x, gpsTarget.z - RM.z), r = GPS.route; return !r || straight < 25 ? straight : Math.max(straight, r.len - GPS.s + r.tail + GPS.off); }
function gpsTick(dt) {
  GPS.wait -= dt; if ((GPS.tick -= dt) > 0) return; const el = .2 - GPS.tick; GPS.tick = .2; if (GPS.open) gpsDirty(); if (!gpsTarget) return;
  if (GPS.own && Math.hypot(gpsTarget.x - RM.x, gpsTarget.z - RM.z) < 25) { toast(gpsTarget.label ? `You have arrived: ${gpsTarget.label}` : 'You have arrived.'); gpsClear(); return; }
  const moved = Math.hypot(RM.x - GPS.px, RM.z - GPS.pz); if (!GPS.route) { if (GPS.wait <= 0 && moved > 50) gpsPlan(); return; }
  gpsFollow(); const v = RM.veh; GPS.lost = GPS.off > (v ? 22 : 35) ? GPS.lost + el : 0;
  GPS.wrong = v && v.v > 3 && GPS.off < 22 && Math.cos(v.yaw) * GPS.hx + Math.sin(v.yaw) * GPS.hz < -.5 ? GPS.wrong + el : 0;
  if (GPS.wait <= 0 && moved > 20 && (GPS.lost > 1 || GPS.wrong > 4)) gpsPlan();
}
function gpsMark(id, x, z, kind, label) { if (x === null || x === undefined) GPS.marks.delete(id); else GPS.marks.set(id, { x, z, kind, label: label || '' }); gpsDirty(); }

/* ---------- drawing, shared by both maps ---------- */
/* outlines as Path2D in metres, with their bounds, made once */
function gpsShapes() {
  if (GPS.sh) return GPS.sh;
  const mk = (a, close) => { const p = new Path2D(); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 2) { const x = a[i], z = a[i + 1]; if (i) p.lineTo(x, z); else p.moveTo(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (close) p.closePath(); return { p, x0, z0, x1, z1 }; };
  const rd = D.roads.map(([w, o, a]) => Object.assign(mk(a), { w, o })), chunks = []; for (let i = 0; i < D.line.length - 2; i += 200) chunks.push(mk(D.line.slice(i, i + 202)));
  const bl = new Map(); for (const b of D.blds) if (b[2]) { const a = b[0]; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; } bl.set(b[2], [x * 2 / a.length, z * 2 / a.length]); }
  const kept = D.marks.filter(m => m[2] !== 'Jai Jagat'), places = kept.map((m, i) => { const q = at(m[0], m[1] * 60), b = bl.get(m[2]), p = b && Math.hypot(b[0] - q.x, b[1] - q.z) < 900 ? b : [q.x, q.z]; return { x: p[0], z: p[1], label: MARKS[i][2].split(',')[0], kind: 'place' }; }); if (window.LKOLD) for (const [n, x, z] of LKOLD.places) places.push({ x, z, label: n, kind: 'place' });
  const names = new Map(); for (const r of gpsGraph().R) { const n = gpsName(r); if (!n || r.len < 60) continue; const p = gpsAt(r, r.len / 2), a = gpsAt(r, r.len / 2 - 25), b = gpsAt(r, r.len / 2 + 25); let t = Math.atan2(b[1] - a[1], b[0] - a[0]); if (t > Math.PI / 2) t -= Math.PI; else if (t <= -Math.PI / 2) t += Math.PI; if (!names.has(n)) names.set(n, []); names.get(n).push({ x: p[0], z: p[1], t, len: r.len, w: r.w }); }
  for (const l of names.values()) l.sort((a, b) => b.len - a.len);
  return GPS.sh = { green: D.green.map(q => mk(q[0], true)), water: D.water.map(a => mk(a, true)), rail: D.rail.map(a => mk(a)), drains: rd.filter(r => r.o === 2), river: rd.filter(r => r.o === 3), minor: rd.filter(r => r.o < 2 && r.w <= 9), major: rd.filter(r => r.o < 2 && r.w > 9), line: chunks, places, names: [...names].sort((a, b) => b[1].reduce((s, q) => s + q.len, 0) - a[1].reduce((s, q) => s + q.len, 0)), st: ST.map(st => { const p = at(st.s); return { x: p.x, z: p.z, label: st.en, kind: 'metro' }; }) };
}
/* ground, water, roads and metro line; the context is already in metres, k = pixels per metre, box = part in view */
function gpsGround(x, k, box, thin) {
  const S = gpsShapes(), see = q => q.x1 > box[0] && q.x0 < box[2] && q.z1 > box[1] && q.z0 < box[3], fill = (l, c) => { x.fillStyle = c; for (const q of l) if (see(q)) x.fill(q.p); }, line = (l, c, w) => { x.strokeStyle = c; for (const q of l) if (see(q)) { x.lineWidth = w(q); x.stroke(q.p); } };
  fill(S.green, '#c3d3a0'); fill(S.water, '#8dbccb'); x.lineCap = x.lineJoin = 'round'; line(S.river, '#8dbccb', () => 2 / k); line(S.drains, '#8dbccb', q => Math.max(q.w, 2 / k)); line(S.rail, '#8b8172', () => 1.2 / k);
  const a = q => Math.max(q.w, (thin ? 1.2 : 3) / k), b = q => Math.max(q.w * 1.15, (thin ? 2.4 : 4.5) / k), e = (thin ? 1.2 : 2) / k;
  if (thin && k < .09) line(S.minor, '#cdbd97', () => 1 / k); else { line(S.minor, '#b7a67c', q => a(q) + e); }
  line(S.major, '#a08c5c', q => b(q) + e); if (!(thin && k < .09)) line(S.minor, '#fffdf6', a); line(S.major, '#fffdf6', b); line(S.line, '#c41e2a', () => (thin ? 4 : 3) / k);
}
function gpsPath(x, k, wide) {
  const r = GPS.route; if (!r || !gpsTarget) return; const P = r.pts, e = P[P.length - 1], i = Math.min(GPS.i, P.length - 1), t = clamp((GPS.s - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1), 0, 1), s = [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)];
  x.beginPath(); x.moveTo(s[0], s[1]); for (let j = i; j < P.length; j++) x.lineTo(P[j][0], P[j][1]); x.strokeStyle = '#fff'; x.lineWidth = (wide + 3) / k; x.stroke(); x.strokeStyle = '#1d5fc4'; x.lineWidth = wide / k; x.stroke();
  x.setLineDash([2 / k, 6 / k]); x.lineWidth = 3 / k; for (const [a, b] of [[[RM.x, RM.z], s], [e, [gpsTarget.x, gpsTarget.z]]]) if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 14) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } x.setLineDash([]);
}
/* one icon, in screen pixels */
function gpsIcon(x, a, b, kind, r) {
  const P = (...q) => { x.beginPath(); for (let i = 0; i < q.length; i += 2) x.lineTo(a + q[i] * r, b + q[i + 1] * r); x.closePath(); x.fill(); };
  if (kind === 'target') { x.fillStyle = '#e0501a'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(a, b - r * 1.5, r, Math.PI * .8, Math.PI * 2.2); x.lineTo(a, b); x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b - r * 1.5, r * .38, 0, 7); x.fill(); return; }
  if (kind === 'place') { x.fillStyle = '#23262b'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.rect(a - r * .5, b - r * .5, r, r); x.stroke(); x.fill(); return; }
  x.fillStyle = { metro: '#c41e2a', job: '#f8c93e', drop: '#e0501a', home: '#2f8f55' }[kind] || '#23262b'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.stroke(); x.fillStyle = kind === 'job' ? '#23262b' : '#fff';
  if (kind === 'metro') P(-.55, .5, -.55, -.5, -.3, -.5, 0, 0, .3, -.5, .55, -.5, .55, .5, .28, .5, .28, -.02, 0, .42, -.28, -.02, -.28, .5);
  else if (kind === 'car') { P(-.62, .3, -.62, -.05, -.4, -.1, -.22, -.42, .22, -.42, .4, -.1, .62, -.05, .62, .3); for (const s of [-.34, .34]) { x.beginPath(); x.arc(a + s * r, b + .32 * r, .17 * r, 0, 7); x.fill(); } }
  else if (kind === 'job') { P(-.13, -.6, .13, -.6, .09, .15, -.09, .15); x.beginPath(); x.arc(a, b + .42 * r, .14 * r, 0, 7); x.fill(); }
  else if (kind === 'drop') P(-.35, .6, -.35, -.6, .55, -.25, -.17, .08, -.17, .6);
  else if (kind === 'home') P(0, -.6, .62, -.02, .42, -.02, .42, .5, -.42, .5, -.42, -.02, -.62, -.02);
  else { x.beginPath(); x.arc(a, b, r * .35, 0, 7); x.fill(); }
}
function gpsMe(x, a, b, r, yaw) { x.save(); x.translate(a, b); x.rotate(yaw); x.fillStyle = '#23262b'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(r * 1.15, 0); x.lineTo(-r * .85, -r * .85); x.lineTo(-r * .4, 0); x.lineTo(-r * .85, r * .85); x.closePath(); x.stroke(); x.fill(); x.restore(); }
/* stations unless a metro icon was already placed there, then the marks */
function gpsPins() { const m = [...GPS.marks.values()], near = p => m.some(q => q.kind === 'metro' && Math.hypot(q.x - p.x, q.z - p.z) < 80); return gpsShapes().st.filter(p => !near(p)).concat(m); }

/* ---------- minimap ---------- */
let gpsLast = 0, gpsK = 0; function gpsMini() {
  const now = performance.now(); if (now - gpsLast < 30) return; const c = $('mini'); if (!c.clientWidth || GPS.open) return; const dt = Math.min(.2, (now - gpsLast) / 1000); gpsLast = now;
  const [x, w, h] = fit(c), small = w < 140, v = RM.veh, want = w / (v ? clamp(330 + Math.abs(v.v || 0) * 16, 330, 720) : 280) * (small ? 1.15 : 1); gpsK = gpsK ? lerp(gpsK, want, 1 - Math.exp(-dt * 1.5)) : want;
  const k = gpsK, cx = w / 2, cy = h * (gpsTarget ? .53 : .6), a = -RM.yaw - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(w, h) * .62 / k, X = (p, q) => cx + ((p - RM.x) * ca - (q - RM.z) * sa) * k, Y = (p, q) => cy + ((p - RM.x) * sa + (q - RM.z) * ca) * k;
  x.fillStyle = '#efe7d3'; x.fillRect(0, 0, w, h); x.save(); x.translate(cx, cy); x.rotate(a); x.scale(k, k); x.translate(-RM.x, -RM.z); gpsGround(x, k, [RM.x - R, RM.z - R, RM.x + R, RM.z + R], false); gpsPath(x, k, small ? 4 : 5); x.restore();
  const ir = small ? 7 : 9; for (const p of gpsPins()) { const px = X(p.x, p.z), py = Y(p.x, p.z); if (px > -ir && px < w + ir && py > -ir && py < h + ir) gpsIcon(x, px, py, p.kind, ir); }
  const foot = small ? 17 : 22;
  if (!small) { const m = 12, lo = h - (gpsTarget ? foot : 0) - m, t = Math.min(sa ? (sa > 0 ? w - m - cx : cx - m) / Math.abs(sa) : 1e9, ca ? (ca < 0 ? lo - cy : cy - m) / Math.abs(ca) : 1e9), nx = cx + sa * t, ny = cy - ca * t; x.fillStyle = '#23262b'; x.beginPath(); x.arc(nx, ny, 8, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `800 11px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', nx, ny + .5); }
  if (gpsTarget) {
    const px = X(gpsTarget.x, gpsTarget.z), py = Y(gpsTarget.x, gpsTarget.z), m = small ? 11 : 14, lo = h - foot - m;
    if (px > 4 && px < w - 4 && py > ir * 2 && py < h - foot) gpsIcon(x, px, py, 'target', small ? 6 : 8);
    else { const dx = px - cx, dy = py - cy, t = Math.min(dx ? (dx > 0 ? w - m - cx : cx - m) / Math.abs(dx) : 1e9, dy ? (dy > 0 ? lo - cy : cy - m) / Math.abs(dy) : 1e9), r = small ? 9 : 11; x.save(); x.translate(cx + dx * t, cy + dy * t); x.rotate(Math.atan2(dy, dx)); x.fillStyle = '#e0501a'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(r, 0); x.lineTo(-r * .7, -r * .85); x.lineTo(-r * .7, r * .85); x.closePath(); x.stroke(); x.fill(); x.restore(); }
  }
  gpsMe(x, cx, cy, small ? 8 : 10, v ? v.yaw - RM.yaw - Math.PI / 2 : -Math.PI / 2);
  if (gpsTarget) { x.fillStyle = '#23262b'; x.fillRect(0, h - foot, w, foot); x.fillStyle = '#fff'; x.font = `600 ${small ? 13 : 15}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${gpsDist(gpsLeft())} to go`, cx, h - foot / 2 + 1); }
}

/* ---------- full street map ---------- */
const GM = { x: 0, z: 0, k: .2, ptr: new Map(), hits: [], raf: 0, key: false, back: null };
function gpsDirty() { if (GPS.open && !GM.raf) GM.raf = requestAnimationFrame(() => { GM.raf = 0; if (GPS.open) gpsDraw(); }); }
function gpsDom() {
  if (GM.el) return; const css = document.createElement('style'); css.textContent = `
#gmap{position:fixed;inset:0;z-index:20;display:grid;grid-template-rows:auto minmax(0,1fr);background:#efe7d3;color:var(--pap)}
#gmap header{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--ink);border-bottom:6px solid var(--red)}
#gmap h2{margin:0;font-size:22px;line-height:1.15;font-weight:800}#gmap p{margin:0;font-size:15px;font-weight:400;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#gmap header div{flex:1}#gmap button{background:#3a3f47;padding:0 14px;white-space:nowrap}#gmap button:hover{background:#4a4f57}#gmap button:disabled{opacity:.45;cursor:default}#gmap header .shut{background:var(--yel);color:var(--ink)}
#gmap main{position:relative;overflow:hidden}#gmap canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}#gmap canvas{outline:none}#gmap.key canvas:focus{outline:3px solid var(--org);outline-offset:-3px}
#gmap .zoom{position:absolute;right:12px;bottom:30px;display:grid;gap:6px}#gmap .zoom button{width:48px;height:48px;padding:0;font-size:26px;line-height:1;background:var(--ink)}
#gmap small{position:absolute;right:0;bottom:0;padding:1px 8px;background:#efe7d3d9;color:var(--ink);pointer-events:none}
@media(max-width:800px){#gmap header{flex-wrap:wrap;gap:6px;padding:6px 8px}#gmap header div{flex:1 0 100%}#gmap h2{font-size:18px}#gmap header button{flex:1;padding:0 6px;font-size:15px}}
@media(max-height:480px){#gmap header{flex-wrap:nowrap;padding:4px 8px}#gmap header div{flex:1}#gmap h2{font-size:17px}#gmap header button{flex:none;padding:0 12px}}`; document.head.append(css);
  const el = GM.el = document.createElement('div'); el.id = 'gmap'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Street map');
  el.innerHTML = `<header><div><h2>Map of Lucknow</h2><p aria-live="polite"></p></div><button data-a="me">My position</button><button data-a="clear">Clear target</button><button data-a="shut" class="shut">Close map</button></header><main><canvas tabindex="0" aria-label="Street map. Arrow keys move, plus and minus zoom, Enter sets the target in the middle, Delete clears it."></canvas><div class="zoom"><button data-a="in" aria-label="Zoom in">+</button><button data-a="out" aria-label="Zoom out">−</button></div><small>© OpenStreetMap contributors</small></main>`;
  document.body.append(el); const c = GM.c = el.querySelector('canvas'); GM.p = el.querySelector('p');
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ({ me() { GM.x = RM.x; GM.z = RM.z; GM.k = Math.max(GM.k, .25); }, clear: gpsClear, shut: () => gpsBig(false), in: () => gpsZoom(1.6), out: () => gpsZoom(1 / 1.6) })[b.dataset.a](); gpsDirty(); });
  const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, P = GM.ptr;
  c.addEventListener('pointerdown', e => { if (e.button) return; c.setPointerCapture(e.pointerId); el.classList.remove('key'); if (!P.size) GM.drag = 0; P.set(e.pointerId, pos(e)); if (P.size > 1) GM.drag = 99; GM.key = false; });
  c.addEventListener('pointermove', e => {
    const o = P.get(e.pointerId); if (!o) return; const n = pos(e), other = [...P].find(q => q[0] !== e.pointerId);
    if (other) { const q = other[1], d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]); gpsPan((n[0] - o[0]) / 2, (n[1] - o[1]) / 2); if (d0 > 10 && d1 > 10) gpsZoom(d1 / d0, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); P.set(e.pointerId, n); }
    else { GM.drag += Math.hypot(n[0] - o[0], n[1] - o[1]); if (GM.drag > (e.pointerType === 'mouse' ? 4 : 9)) { gpsPan(n[0] - o[0], n[1] - o[1]); P.set(e.pointerId, n); } }
    gpsDirty();
  });
  c.addEventListener('pointerup', e => { const tap = P.size === 1 && P.has(e.pointerId) && GM.drag <= (e.pointerType === 'mouse' ? 4 : 9); P.delete(e.pointerId); if (tap) gpsPick(...pos(e)); });
  c.addEventListener('pointercancel', e => P.delete(e.pointerId));
  c.addEventListener('wheel', e => { e.preventDefault(); gpsZoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0022), ...pos(e)); gpsDirty(); }, { passive: false });
  addEventListener('resize', gpsDirty);
}
function gpsPan(dx, dy) { GM.x = clamp(GM.x - dx / GM.k, GB.x0, GB.x0 + GB.w); GM.z = clamp(GM.z - dy / GM.k, GB.z0, GB.z0 + GB.h); }
/* zoom about a screen point, the middle by default */
function gpsZoom(f, a, b) { const w = GM.c.clientWidth, h = GM.c.clientHeight, dx = (a ?? w / 2) - w / 2, dy = (b ?? h / 2) - h / 2, k = clamp(GM.k * f, Math.min(w / GB.w, h / GB.h) * .95, 2.5); GM.x += dx / GM.k - dx / k; GM.z += dy / GM.k - dy / k; GM.k = k; gpsPan(0, 0); }
/* set the target at a screen point; a station, icon or landmark under the finger wins, then the name of the road */
function gpsPick(a, b) {
  let best = 24, hit = null; for (const q of GM.hits) { const d = Math.hypot(q[0] - a, q[1] - b); if (d < best) { best = d; hit = q[2]; } }
  const x = GM.x + (a - GM.c.clientWidth / 2) / GM.k, z = GM.z + (b - GM.c.clientHeight / 2) / GM.k;
  if (hit) gpsSet(hit.x, hit.z, hit.label); else { const n = gpsNearest(x, z); gpsSet(x, z, n && n.d < 40 ? n.name : ''); } GPS.own = true; gpsDirty();
}
function gpsBig(open) {
  if (open === undefined) return GPS.open; open = !!open; if (open === GPS.open) return; gpsDom(); GPS.open = open; GM.el.hidden = !open; GM.ptr.clear();
  if (!open) { if (GM.back && GM.back.isConnected) GM.back.focus({ preventScroll: true }); GM.back = null; return; }
  if (document.pointerLockElement) document.exitPointerLock(); GM.back = document.activeElement === document.body ? null : document.activeElement; GM.key = false;
  const w = GM.c.clientWidth, h = GM.c.clientHeight; GM.x = RM.x; GM.z = RM.z; GM.k = w / (w < 600 ? 1800 : 3600);
  if (gpsTarget) { const dx = Math.abs(gpsTarget.x - RM.x), dz = Math.abs(gpsTarget.z - RM.z); GM.x = (gpsTarget.x + RM.x) / 2; GM.z = (gpsTarget.z + RM.z) / 2; GM.k = clamp(Math.min((w - 120) / (dx + 50), (h - 140) / (dz + 50)), Math.min(w / GB.w, h / GB.h), .7); }
  GM.c.focus({ preventScroll: true }); gpsDraw();
}
function gpsDraw() {
  const [x, w, h] = fit(GM.c), k = GM.k, X = v => (v - GM.x) * k + w / 2, Y = v => (v - GM.z) * k + h / 2, hw = w / 2 / k, hh = h / 2 / k, S = gpsShapes(), taken = [[0, h - 40, 110, h], [X(RM.x) - 14, Y(RM.z) - 14, X(RM.x) + 14, Y(RM.z) + 14]];
  x.fillStyle = '#efe7d3'; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h / 2); x.scale(k, k); x.translate(-GM.x, -GM.z); gpsGround(x, k, [GM.x - hw, GM.z - hh, GM.x + hw, GM.z + hh], true); gpsPath(x, k, 6); x.restore();
  const free = (a, b, c, d) => !taken.some(t => a < t[2] && c > t[0] && b < t[3] && d > t[1]), seen = (a, b, m) => a > -m && a < w + m && b > -m && b < h + m; x.textBaseline = 'middle'; x.lineJoin = 'round';
  // icons first, so that no label covers one
  GM.hits = []; const pins = gpsPins().concat(k > .05 ? S.places : []).filter(p => seen(X(p.x), Y(p.z), 20)); for (const p of pins) { const a = X(p.x), b = Y(p.z), r = p.kind === 'place' ? 9 : k < .06 ? 6 : 10; GM.hits.push([a, b, p]); taken.push([a - r, b - r, a + r, b + r]); }
  const text = (s, a, b, r, size, bold) => { x.font = `${bold ? 800 : 600} ${size}px ${FONT}`; const tw = x.measureText(s).width, hh = size * .6; for (const [l, t] of [[a + r + 4, b], [a - r - 4 - tw, b], [a - tw / 2, b + r + hh + 2], [a - tw / 2, b - r - hh - 2]]) if (l > 2 && l + tw < w - 2 && t > hh && t < h - hh && free(l, t - hh, l + tw, t + hh)) { taken.push([l, t - hh, l + tw, t + hh]); x.textAlign = 'left'; x.lineWidth = 4; x.strokeStyle = '#fff8ea'; x.strokeText(s, l, t); x.fillStyle = '#23262b'; x.fillText(s, l, t); return; } };
  if (gpsTarget) { const a = X(gpsTarget.x), b = Y(gpsTarget.z); taken.push([a - 12, b - 32, a + 12, b]); if (gpsTarget.label) text(gpsTarget.label, a, b - 16, 12, 16, true); }
  for (const p of pins) if (p.label && !(gpsTarget && gpsTarget.label === p.label)) if (p.kind !== 'place' || k > .07) text(p.label, X(p.x), Y(p.z), p.kind === 'place' ? 6 : k < .06 ? 6 : 10, p.kind === 'place' ? 13 : 14, false);
  // street names along the road
  if (k > .07) { let n = 0; const cap = w < 600 ? 14 : 34; for (const [name, spots] of S.names) { if (n >= cap) break; x.font = `600 13px ${FONT}`; let tw = 0, put = 0; for (const q of spots) { const a = X(q.x), b = Y(q.z); if (!seen(a, b, 0)) continue; tw = tw || x.measureText(name).width; if (q.len * k < tw * .6) break; const ex = Math.abs(Math.cos(q.t)) * tw / 2 + 8, ey = Math.abs(Math.sin(q.t)) * tw / 2 + 8; if (a - ex < 0 || a + ex > w || b - ey < 0 || b + ey > h || !free(a - ex, b - ey, a + ex, b + ey)) continue; taken.push([a - ex, b - ey, a + ex, b + ey]); x.save(); x.translate(a, b); x.rotate(q.t); x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#fffdf6'; x.strokeText(name, 0, 0); x.fillStyle = '#5b4d2c'; x.fillText(name, 0, 0); x.restore(); n++; if (++put > 1) break; } } }
  for (const p of pins) gpsIcon(x, X(p.x), Y(p.z), p.kind, p.kind === 'place' ? 9 : k < .06 ? 6 : 10);
  if (gpsTarget) gpsIcon(x, X(gpsTarget.x), Y(gpsTarget.z), 'target', 11);
  gpsMe(x, X(RM.x), Y(RM.z), 12, RM.veh ? RM.veh.yaw : RM.yaw);
  if (GM.key) { x.strokeStyle = '#23262b'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2 - 14, h / 2); x.lineTo(w / 2 + 14, h / 2); x.moveTo(w / 2, h / 2 - 14); x.lineTo(w / 2, h / 2 + 14); x.stroke(); }
  { const m = [100, 200, 500, 1000, 2000, 5000].find(m => m * k > 60) || 5000, y = h - 14; x.fillStyle = '#efe7d3d9'; x.fillRect(0, h - 40, m * k + 24, 40); x.strokeStyle = '#23262b'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, y - 5); x.lineTo(12, y); x.lineTo(12 + m * k, y); x.lineTo(12 + m * k, y - 5); x.stroke(); x.fillStyle = '#23262b'; x.font = `600 13px ${FONT}`; x.textAlign = 'left'; x.fillText(gpsDist(m).replace('.0', ''), 14, y - 11); }
  const say = gpsTarget ? `${gpsTarget.label || 'Marked place'}, ${gpsDist(gpsLeft())} to go` : coarse ? 'Tap the map to set a target.' : 'Click the map to set a target.'; if (GM.p.textContent !== say) GM.p.textContent = say; GM.el.querySelector('[data-a=clear]').disabled = !gpsTarget;
}
/* the open map takes every key, before the game sees it */
addEventListener('keydown', e => {
  if (!GPS.open) return; e.stopImmediatePropagation(); const k = e.key.toLowerCase(), step = 90; GM.el.classList.add('key');
  if (k === 'escape' || k === 'm') { e.preventDefault(); if (!e.repeat) gpsBig(false); return; }
  if (k === 'tab') { const f = [...GM.el.querySelectorAll('button:not(:disabled),canvas')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1) + (i < 0 && e.shiftKey ? 1 : 0)) % f.length].focus(); return; }
  if ((k === 'enter' || k === ' ') && document.activeElement !== GM.c) return;
  const f = { arrowleft: () => gpsPan(step, 0), arrowright: () => gpsPan(-step, 0), arrowup: () => gpsPan(0, step), arrowdown: () => gpsPan(0, -step), '+': () => gpsZoom(1.3), '=': () => gpsZoom(1.3), '-': () => gpsZoom(1 / 1.3), enter: () => gpsPick(GM.c.clientWidth / 2, GM.c.clientHeight / 2), delete: gpsClear, backspace: gpsClear }[k]; if (f) { e.preventDefault(); GM.key = true; f(); gpsDirty(); }
}, true);
// on the streets a click on the small map opens the full one, instead of the metro game's enlarged square
$('mini').addEventListener('click', e => { if (RM.on && !RM.metro) { e.stopImmediatePropagation(); gpsBig(true); } }, true);

ROAM.on('start', () => { gpsGraph(); gpsK = 0; });
ROAM.on('stop', () => { gpsBig(false); gpsClear(); });
ROAM.on('tick', gpsTick);
ROAM.on('enter', () => { if (gpsTarget) gpsPlan(); });
ROAM.on('leave', () => { if (gpsTarget) gpsPlan(); });
