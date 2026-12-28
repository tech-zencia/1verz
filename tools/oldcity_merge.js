/* put it into the map before anything else reads it: the metro side keeps its order, so nothing there moves */
{
  const D = window.LKO, O = window.LKOLD, cob = new Set(O.cob), gone = new Set(O.drop), keep = [];
  O.setts = new Set(); D.roads.forEach((r, i) => { if (gone.has(i)) return; if (cob.has(i)) O.setts.add(keep.length); keep.push(r); });
  O.road0 = keep.length; O.gen0 = D.gen.length; O.tree0 = D.trees.length; O.bld0 = D.blds.length; D.roads = keep.concat(O.roads);
  D.green.push(...O.green); D.water.push(...O.water); D.blds.push(...O.blds); D.gen = D.gen.concat(O.gen); D.trees = D.trees.concat(O.trees);
  /* d: metres from the streets that get full detail here; her: metres from the paved heritage street */
  const segs = L => { const S = []; for (const a of L) for (let i = 2; i < a.length; i += 2) S.push([a[i - 2], a[i - 1], a[i], a[i + 1]]); return (x, z) => { let b = 1e12; for (const [ax, az, bx, bz] of S) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); }; };
  const near = segs(O.spine), out = (x, z) => x > 1500 || x < -3500 || z < -5900 || z > -2100;
  O.d = (x, z) => out(x, z) ? 1e4 : near(x, z); O.her = segs([O.heritage]); O.stone = [.2, .172, .15];
  /* open ground paved from edge to edge: no kerbs, bollards or footpaths inside it */
  O.yard = O.plaza.map(a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return p; });
  O.open = (x, z) => { if (x > -1400 || x < -2400 || z > -4400 || z < -4900) return false; return O.yard.some(p => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; }); };
  /* Chowk bazaar: baz = on the paved lanes; zone = round the southern half, where the map had no detailed houses before */
  const bz = segs(O.bazaar), bm = segs(O.bazaar.slice(0, 1)), box = (x, z, p) => x > -2430 - p && x < -2060 + p && z > -4000 - p && z < -3300 + p;
  O.baz = (x, z, r = 4.4) => box(x, z, r) && bz(x, z) < r; O.zone = (x, z) => box(x, z, 130) && bm(x, z) < 130 && near(x, z) >= 215;
  O.tank = []; for (let i = 0; i < O.talab.length; i += 2) O.tank.push([O.talab[i], O.talab[i + 1]]);
  O.places = [['Rumi Gate', -1765, -4566], ['Bara Imambara', -1715, -4300], ['Asfi Mosque', -1760, -4386], ['Teele Wali Masjid', -1547, -4615], ['Husainabad Clock Tower', -2185, -4878], ['Satkhanda', -2378, -4932], ['Chhota Imambara', -2545, -4850], ['Chowk', -2074, -3963]];
}
