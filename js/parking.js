'use strict';
/* Parking off the driving lanes.
   The files that dress the streets park their bikes, cars, autos and carts along the road, and about half of them ended up on the
   carriageway itself. When the street opens, every parked thing that stands on a driving lane is moved straight out to the roadside:
   the first place past the kerb that is clear of walls, flyover ramps, metro stairs and other parked things. Two-wheelers stand
   nose to the wall, everything else along the road. A thing with no free roadside within reach is taken away.
   PARK.log says how many were moved and how many removed. */
const PARK = {
  log: { on: 0, moved: 0, gone: 0, ms: 0 }, reach: 13,
  tidy() {
    if (typeof gpsNearest !== 'function' || typeof onRoad !== 'function') return; const t0 = performance.now(), L = PARK.log, all = [], grid = new Map(), gk = (x, z) => Math.floor(x / 3) * 7919 + Math.floor(z / 3);
    const put = o => { const k = gk(o.x, o.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); }, size = k => k === 'moto' || k === 'cow' ? .55 : k === 'cart' || k === 'erick' || k === 'auto' ? 1.1 : k === 'bus' ? 3.2 : 1.6;
    const crowded = (x, z, r, me) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(gk(x + i * 3, z + j * 3)) || []) if (o !== me && (o.x - x) ** 2 + (o.z - z) ** 2 < (r + size(o.kind)) ** 2) return true; return false; };
    const kept = c => typeof CLEAR !== 'undefined' && CLEAR.some(s => { const dx = c[0] - s.x, dz = c[1] - s.z; return Math.abs(dx * s.tx + dz * s.tz) < s.a + 1.4 && Math.abs(dz * s.tx - dx * s.tz) < s.b + 1.3; });
    const free = (x, z, r, me) => !onRoad(x, z, r * .6 + .15) && !pushOut(x, z, r * .7 + .1, 0).hit && (typeof FO === 'undefined' || FO.on(x, z) === null) && !(typeof LN4 !== 'undefined' && LN4.bed && LN4.bed(x, z)) && !kept([x, z]) && !crowded(x, z, r, me);
    for (const S of SPOTS.values()) for (const o of S) { all.push(o); put(o); }
    const drop = new Set();
    for (const o of all) {
      if (o.kind === 'cow' || !onRoad(o.x, o.z, -.3)) continue; /* cows keep the middle of the road, as they do */ L.on++; const g = gpsNearest(o.x, o.z); if (!g || g.d > 30) { drop.add(o); L.gone++; continue; }
      const nx = -g.tz, nz = g.tx, side = ((o.x - g.x) * nx + (o.z - g.z) * nz) >= 0 ? 1 : -1, r = size(o.kind), two = o.kind === 'moto'; let got = null;
      for (let d = .4; d <= PARK.reach && !got; d += .4) for (const e of [0, 1.4, -1.4]) { const x = o.x + nx * side * d + g.tx * e, z = o.z + nz * side * d + g.tz * e; if (free(x, z, r, o)) { got = [x, z]; break; } }
      if (!got) { drop.add(o); L.gone++; continue; }
      const k0 = gk(o.x, o.z), c = grid.get(k0); c.splice(c.indexOf(o), 1); o.x = got[0]; o.z = got[1]; if (two) { o.tx = nx * side; o.tz = nz * side; } else { const f = o.tx * g.tx + o.tz * g.tz < 0 ? -1 : 1; o.tx = g.tx * f; o.tz = g.tz * f; } o.moved = 1; put(o); L.moved++;
    }
    SPOTS.clear(); for (const o of all) { if (drop.has(o)) continue; const k = Math.floor(o.x / 150) + ',' + Math.floor(o.z / 150); if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push(o); }
    L.ms = Math.round(performance.now() - t0);
  },
};
