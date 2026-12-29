// Where does every viaduct pillar stand?  Load after the game (city built), then call pillartest().
// Returns { text, rows, counts, tot }.  Each pillar is one of:
//   divider  clear of the tar, a carriageway on each side
//   island   on tar, on a kerbed island of its own (median.js)
//   lane     on tar with nothing round it            <- should be 0
//   crossing on the tar of a street that crosses     <- should be 0
//   roadside clear of the tar, beside one carriageway (footpath, verge, corner)
//   offroad  no road along the line within 4 m (river, railway, depot curve, beside a flyover)
// rows[i].geo is the plain geometry from the mapped centre lines and widths: median, centre, lane, crossing, footpath, offroad.
// Roads are the mapped centre lines and widths (D.roads); flyover decks are left out because the pillar is on the ground below.
window.pillartest = (o = {}) => {
  const LANE = o.lane || 3.0, PR = 1.05, hyp = Math.hypot;
  const R = D.roads.map(([w, k, a], id) => ({ w, k, id, p: pts(a) })).filter(r => r.k < 2 && !(typeof FO !== 'undefined' && FO.ids && FO.ids.has(r.id)));
  const G = new Map(), key = (x, z) => Math.floor(x / 60) + ',' + Math.floor(z / 60);
  for (const r of R) for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1], L = hyp(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const n = Math.ceil(L / 25), seen = new Set(); for (let q = 0; q <= n; q++) { const k = key(a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n); if (seen.has(k)) continue; seen.add(k); if (!G.has(k)) G.set(k, []); G.get(k).push([r, a, b, L]); } }
  const P = [];
  for (let s = 0; s < LEN; s += 28) if (elev(s) > 4.4 && !ST.some(n => Math.abs(n.s - s) < 49)) P.push({ s: pierS(s), kind: 'span' });
  for (const st of ST) if (elev(st.s) > 4.4) for (let q = st.s - 40; q <= st.s + 40; q += 16) P.push({ s: q, kind: 'station' });
  P.sort((a, b) => a.s - b.s);
  const rows = [];
  for (const e of P) {
    const p = at(e.s), nx = -p.tz, nz = p.tx, best = new Map(), ci = Math.floor(p.x / 60), cj = Math.floor(p.z / 60);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [r, a, b, L] of G.get((ci + i) + ',' + (cj + j)) || []) {
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, t = Math.max(0, Math.min(L, (p.x - a[0]) * dx + (p.z - a[1]) * dz)), cx = a[0] + dx * t, cz = a[1] + dz * t, d = hyp(cx - p.x, cz - p.z);
      const c = best.get(r.id); if (!c || d < c.d) best.set(r.id, { r, d, u: (cx - p.x) * nx + (cz - p.z) * nz, par: Math.abs(dx * p.tx + dz * p.tz), m: d - r.w / 2 });
    }
    const A = [...best.values()], par = A.filter(q => q.par > .8), cross = A.filter(q => q.par <= .8 && q.m < PR * .5), ins = par.filter(q => q.m < PR * .6).sort((x, y) => x.m - y.m);
    let c, why = '', tight = 0;
    if (ins.length) { const q = ins[0], room = q.r.w / 2 - q.d - PR, other = par.filter(x => x.r.id !== q.r.id && x.d < 30 && x.u * q.u < 0 && x.d > q.d).sort((x, y) => x.d - y.d)[0];
      /* two carriageways drawn so wide that they meet under the line: still the middle, unless the pillar is a lane's width inside one of them */
      if (other && q.m > -LANE) { c = 'median'; tight = 1; why = `tight: ${q.m.toFixed(1)} into road ${q.r.id}, other road ${other.r.id} at ${other.u.toFixed(1)}`; }
      else { c = q.r.k === 0 && room >= LANE ? 'centre' : 'lane'; why = `road ${q.r.id} ${q.r.k ? 'one-way' : 'two-way'} w ${q.r.w} off ${q.u.toFixed(1)}` + (other ? ` other ${other.r.id} at ${other.u.toFixed(1)}` : ''); } }
    else if (cross.length) { c = 'crossing'; why = `road ${cross[0].r.id} w ${cross[0].r.w}`; }
    else { const L0 = par.filter(q => q.u < 0 && q.d < 30).sort((x, y) => x.d - y.d)[0], R0 = par.filter(q => q.u > 0 && q.d < 30).sort((x, y) => x.d - y.d)[0], n = par.sort((x, y) => x.m - y.m)[0];
      if (L0 && R0) { c = 'median'; why = `gap ${L0.m.toFixed(1)} / ${R0.m.toFixed(1)}`; } else if (n && n.m < 4) { c = 'footpath'; why = `road ${n.r.id} w ${n.r.w} off ${n.u.toFixed(1)} edge ${n.m.toFixed(1)}`; } else { c = 'offroad'; why = n ? `nearest road ${n.r.id} off ${n.u.toFixed(1)}` : 'no road near'; } }
    if (c !== 'crossing' && cross.length && ins.length) why += ' +crossing ' + cross[0].r.id;
    let i = 0; while (i < ST.length - 1 && ST[i + 1].s <= e.s) i++; if (e.s < ST[0].s) i = -1;
    /* what the player sees: on = tar under the pillar, isle = median.js gave it a kerbed island */
    const M = typeof MEDIAN !== 'undefined' && MEDIAN.tar ? MEDIAN : null, on = M ? M.spots.some(([d, n]) => M.tar(e.s + d, n)) : onRoad(p.x, p.z, 1.2), isle = !!M && M.isles.includes(e.s), geo = c;
    c = on ? (isle ? 'island' : cross.length && !ins.length ? 'crossing' : 'lane') : c === 'median' ? 'divider' : c === 'offroad' ? 'offroad' : 'roadside';
    rows.push({ geo, on, isle, s: e.s, kind: e.kind, x: +p.x.toFixed(1), z: +p.z.toFixed(1), c, why, tight, seg: i, onRoad: onRoad(p.x, p.z, 0) });
  }
  const K = ['divider', 'island', 'lane', 'crossing', 'roadside', 'offroad'], counts = {}, tot = Object.fromEntries(K.map(k => [k, 0])), name = i => i < 0 ? 'before ' + ST[0].en : ST[i].en + ' > ' + (ST[i + 1] ? ST[i + 1].en : 'end');
  for (const r of rows) { const n = name(r.seg); counts[n] = counts[n] || Object.fromEntries(K.map(k => [k, 0])); counts[n][r.c]++; tot[r.c]++; }
  const pad = (v, n) => String(v).padEnd(n), text = [pad('stretch', 46) + K.map(k => pad(k, 9)).join('')].concat(Object.entries(counts).map(([n, c]) => pad(n, 46) + K.map(k => pad(c[k] || '.', 9)).join('')), [pad('ALL ' + rows.length + ' pillars', 46) + K.map(k => pad(tot[k], 9)).join('')]).join('\n');
  return { text, rows, counts, tot };
};
