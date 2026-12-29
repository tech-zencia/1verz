/* Famous places north of Hazratganj, between the market and the Gomti: Sikandar Bagh, the botanical garden (NBRI),
   Shah Najaf Imambara, Sahara Ganj mall, and Shaheed Smarak on the river bank opposite the Residency.
   Load after gomtipark.js (it uses that file's shapes).  One ROADSIDE plug-in, own random numbers (ngr).
   From OpenStreetMap (read in December 2026): the outlines of Sikandar Bagh, the botanical garden, the imambara's compound,
   its hall, dome and two gardens, the mall's outline and entrances, every drive and car-park aisle, the memorial's point.
   From free satellite pictures: where the old gateway and the two corner bastions of Sikandar Bagh stand, the memorial's
   esplanade, forecourt, two lawns and platform.  From photos (Wikimedia Commons): the look of the gateway and of the imambara.
   Guessed: all heights, colours and details, the garden's pond, glasshouse fittings and tree places, the mall's front,
   the memorial tower's exact shape, walls and railings everywhere. */
'use strict';
const NOG = { ready: false, log: {}, drives: [], hard: [], feat: [], gone: [], gb: [] };
let ngS = 90210; const ngr = () => (ngS = ngS * 16807 % 2147483647) / 2147483647;
const NGK = Object.fromEntries(Object.entries({ och: '#d3a964', och2: '#bf9452', cream: '#efe3c4', cream2: '#d9cba6', red: '#9a3f2c', red2: '#84372a', brick: '#a8573c', dark: '#2b2623', white: '#f3f0e6', white2: '#dedacb', stone: '#bdb4a2', stone2: '#a89f8d', gold: '#d6a53a', iron: '#27332d', green: '#2f6b46', hedge: '#3b6a2b', flower: '#c2344e', path: '#cbb596', path2: '#bda583', tar: '#5c5c5e', tar2: '#555557', mall: '#d8c8a8', mall2: '#c2b08c', glass: '#5d8494', glass2: '#4c7282', glassd: '#33505c', glassb: '#6f9fb0', roof: '#8d8b86', steel: '#b9bec2', wat: '#5f9198', leaf: '#3f7d2c', pink: '#e7a3b4', marble: '#f6f4ee', marble2: '#e4e1d8', granite: '#8f8a84', granite2: '#7f7a75', wood: '#7a5234', orange: '#e8842c', flagg: '#2e8b3d', blue: '#2f5fa8', yel: '#e0b52c', blk: '#26272a', poly: '#e3e8e2', poly2: '#d3dad4', leaf2: '#4f8f3a', tile: '#b2553a', tile2: '#a04a33', slate: '#6a6d70', slate2: '#5d6063', inst: '#e2d8bd', inst2: '#cfc3a3', solar: '#27324d', soil: '#7d6548', crop: '#5f8f3c', crop2: '#6d9a45', yel2: '#e6c23a' }).map(([k, v]) => [k, col(v)]));
const ngP = s => s.trim().split(/\s+/).map(q => q.split(',').map(Number));
const ngIn = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const ngSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
const ngLine = (x, z, L) => { let m = 1e9; for (let i = 0; i < L.length - 1; i++) m = Math.min(m, ngSeg(x, z, L[i], L[i + 1])); return m; };
const ngBox = p => { const X = p.map(q => q[0]), Z = p.map(q => q[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
const ngInset = (p, d) => { const n = p.length; let A = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1, E = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] - (b[1] - a[1]) / l * sg * d, a[1] + (b[0] - a[0]) / l * sg * d, b[0] - a[0], b[1] - a[1]]; }); return p.map((_, i) => { const e = E[(i + n - 1) % n], f = E[i], den = e[2] * f[3] - e[3] * f[2]; if (Math.abs(den) < 1e-6) return [f[0], f[1]]; const t = ((f[0] - e[0]) * f[3] - (f[1] - e[1]) * f[2]) / den; return [e[0] + e[2] * t, e[1] + e[3] * t]; }); };
const ngAlong = (L, step, f, d0 = step / 2) => { let d = d0; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; d < l; d += step) f(a[0] + t[0] * d, a[1] + t[1] * d, t); d -= l; } };
const ngRing = (x, z, r, n = 12) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]);

/* ---------- mapped shapes ---------- */
/* Sikandar Bagh: what is left of the walled garden, east of Ashok Marg at the crossing (way 1466743843) */
NOG.sb = { out: ngP('2258,-2966.3 2231.2,-2923.2 2207.1,-2887.9 2172.7,-2834.8 2165.6,-2823.7 2163.3,-2815.5 2168.2,-2808.7 2177.2,-2802 2186,-2811.3 2191.6,-2814.5 2222.5,-2807.5 2225,-2805.5 2224.4,-2803.1 2224.7,-2797.6 2229.3,-2793.4 2237.3,-2791.8 2242.1,-2793.2 2246.6,-2798 2247.7,-2806.6 2245.6,-2821.1 2247.8,-2832.2 2277.9,-2898.7 2279.7,-2898.3 2282.6,-2896 2287.3,-2897.4 2291.1,-2900.2 2293.3,-2903 2294,-2908.2 2293.5,-2912.6 2290.8,-2916.2 2287,-2919.5 2283,-2920.1 2278.5,-2919.7 2276.8,-2918.1 2273.5,-2917.4 2272.4,-2912.7 2259.4,-2918.2 2255.1,-2910.4 2242.4,-2917.3 2249.6,-2934.6 2257.2,-2952.8 2259.3,-2961.7'),
  g: [2181, -2826], f: [-.84, -.543], t: [.543, -.84], bast: [[2236, -2800, 8.2], [2284, -2908.5, 8.2]], isle: [2136.5, -2813.4] };
/* the botanical garden (way 212818837), its drives and two mapped buildings */
NOG.nb = { out: ngP('1644.3,-2962.3 1664,-3023.8 1792.1,-3142.2 1832.9,-3165.3 1787.1,-3278.3 2115,-3350.2 2231.4,-3375.8 2229.5,-3357.3 2423.6,-3381.5 2347.8,-3212 2250.8,-2990.5 2211.5,-2929.6 2161.5,-2854.2 2135.8,-2829.5 2111.2,-2830.6 1840.6,-2908.6'),
  ways: ['1937.8,-2872.9 1942.6,-2891.3 1956.9,-2903.1 1977.8,-2912.9 1985.4,-2932.7 1990.3,-2945.5', '1977.8,-2912.9 2010.3,-2895.4 2033.1,-2889.3 2047.2,-2891.4 2065.3,-2902.6 2071.9,-2913 2087,-2980.9 2088.9,-3023.6 2082.7,-3041.3 2072.5,-3052.8 2070.1,-3055.3 2053.4,-3073 2053,-3080.1 2085.1,-3219.8', '1791.2,-2991 1814.8,-3039.1 1838.9,-3056 1867.9,-3070.6 1876.2,-3078.3 1876.4,-3085.2 1871.4,-3092.7 1874.1,-3100.3 1884.7,-3120.1 1903.3,-3202.6 1912.7,-3216.8 1938.4,-3236.8 1952.2,-3244.3 1970.1,-3246.4 2001.4,-3246 2024.9,-3242.6 2079.7,-3232.7 2084.2,-3225.4 2085.1,-3219.8', '1985.4,-2932.7 1791.2,-2991', '2070.1,-3055.3 2080.6,-3062.6 2097,-3060.5 2146.3,-3039.7 2201.4,-3016.4 2247,-2997 2249.6,-3002.4 2263.9,-3038.7 2276.2,-3073.2', '2201.4,-3016.4 2209.6,-3054.8 2263.9,-3038.7', '2214.1,-3300.1 2195.3,-3232.4 2170.7,-3144.3 2146.3,-3039.7', '2195.3,-3232.4 2241.7,-3215.1', '2228.8,-3351.9 2214.1,-3300.1 2336.5,-3278.5 2363,-3351', '2247,-2997 2256.1,-2993.1'].map(ngP),
  glass: ngP('2187.4,-3011.4 2176.7,-2984.8 2202.6,-2974.5 2213.3,-3001.1'), herb: ngP('1822.4,-3118.4 1826.4,-3093.1 1844.1,-3095.9 1840.1,-3121.3'), lawn: ngP('2018,-3008 2048,-3008 2050,-2906 2012,-2906 2009,-2935 2014,-2965'), terr: ngP('2021,-3029 2047,-3029 2047,-3010 2021,-3010'), court: ngP('1999,-2978 2015,-2977 2012.5,-2962 2008,-2946 1999,-2946'),
  beds: ngP('1918.3,-2996.6 1976.4,-2975.1 1969.8,-2957.3 1911.7,-2978.8'), instA: ngP('2169,-3101 2199,-3094 2191,-3069.5 2163.5,-3077'), instN: ngP('2172,-3116 2195,-3110 2192,-3101.5 2170.5,-3107'), instB: ngP('2209,-3078 2265,-3063.6 2261.7,-3050 2204.4,-3064.4'),
  ilawn: ngP('2213,-3047 2249,-3037.5 2250,-3021 2215,-3018'), f1: ngP('2064,-3105 2112,-3105 2116,-3212 2090,-3212'), f2: ngP('2232,-3196 2292,-3196 2288,-3132 2232,-3132'),
  ponds: [[[1738, -3012], 20, 16, 1], [[1819, -3018], 8.5, 11], [[1838.5, -3018], 8.5, 11, 1], [[1889, -3029], 15, 8], [[1809, -2998], 9, 5.5]], huts: [[2011, -3024, 5.2], [1962, -3013, 4.2], [2104, -2924, 3.6]],
  walks: ['2010.5,-2979 2012.5,-3000 2015.5,-3011 2021.5,-3015', '2021,-3020 2016.5,-3023', '2006,-3024 1985,-3020 1966,-3014', '1958,-3014 1925,-3024 1906,-3028', '1872,-3031 1852,-3040 1834,-3039', '1947.6,-2985.2 1941.4,-2968.3 1937.5,-2948.5', '1947.6,-2985.2 1955,-3003 1960,-3009'].map(ngP),
  gate: [1940.1, -2881.6], gt: [.968, .252] };
/* the park round the imambara (way 212819201) and the imambara's own ground (way 212818843) */
NOG.nj = { park: ngP('1644.3,-2962.3 1664,-3023.8 1792.1,-3142.2 1832.9,-3165.3 1787.1,-3278.3 1780.9,-3293.5 1541,-3253.8 1532.2,-3250.6 1538.8,-3235.3 1682,-3237.8 1684.5,-3068.5 1542.1,-3065.5 1499.4,-3069.3 1485.5,-3008.7'),
  rect: ngP('1542.1,-3065.5 1684.5,-3068.5 1682,-3237.8 1538.8,-3235.3'), c: [1608.2, -3153.3], gw: [1609.6, -3067], lawn: [ngP('1580.2,-3126.4 1604.3,-3126.4 1604.4,-3088.7 1580.3,-3088.7'), ngP('1615.3,-3126.7 1639.5,-3126.8 1639.6,-3089.1 1615.4,-3089')],
  road: ngP('1583.1,-2972.2 1607,-3052.9'), court: ngP('1574,-3062 1644,-3062.6 1644,-3044 1574,-3044') };
/* the mall (way 416086510), the drives round it and the car park's aisles */
NOG.sg = { p: ngP('1537.3,-2783.3 1540.2,-2791.7 1537.7,-2792.6 1540.6,-2801 1543.1,-2809.7 1544.2,-2813 1545.6,-2816.9 1547.5,-2821.2 1550.7,-2828.5 1552.5,-2827.9 1560,-2849.9 1590.5,-2839.5 1586.8,-2828.7 1660.7,-2803.7 1665,-2816.2 1698.5,-2804.9 1679.5,-2749.3 1641.9,-2762 1637.6,-2749.3'),
  ways: ['1632.5,-2950.1 1620.5,-2911.8 1607.4,-2869.1 1598.8,-2841.1 1598,-2838.5 1595.6,-2830.2 1657.5,-2809.5 1660,-2818.5 1667.5,-2823 1686.6,-2817.6 1705.2,-2813.4', '1705.2,-2813.4 1713.3,-2809 1717.4,-2803.8 1696.7,-2741.9 1693.3,-2740 1655.7,-2753.4 1648.2,-2739.1 1530.6,-2781 1514,-2787.4', '1598.8,-2841.1 1557.4,-2853.2 1550.7,-2855.4 1540.6,-2859.4', '1607.4,-2869.1 1588.4,-2874.3 1563.5,-2880.9', '1620.5,-2911.8 1603.1,-2916.8 1579.3,-2924.6', '1588.4,-2874.3 1603.1,-2916.8 1615.3,-2951.1', '1591.3,-2957.4 1579.3,-2924.6 1563.5,-2880.9'].map(ngP),
  lot: ngP('1550,-2857.5 1601.5,-2840 1636.5,-2951 1588,-2961.5 1557,-2883'), green: ngP('1572,-2855.6 1589.6,-2850 1595.3,-2866.9 1577.9,-2872.3'), e: [1544.4, -2813.5], f: [-.946, -.322], t: [.322, -.946], H: 23 };
/* Shaheed Smarak: s runs along the esplanade towards the south-east, o towards the river */
NOG.sm = { w: [-214, -3723], a: [.671, .741], n: [.741, -.671], road: ngP('-104.2,-3538.7 -77.3,-3532.5 -65.2,-3551 -61.4,-3564 -88.3,-3615 -122,-3638 -157,-3660') };
NOG.sm.P = (s, o = 0) => [NOG.sm.w[0] + NOG.sm.a[0] * s + NOG.sm.n[0] * o, NOG.sm.w[1] + NOG.sm.a[1] * s + NOG.sm.n[1] * o];
NOG.sm.L = (x, z) => { const m = NOG.sm, dx = x - m.w[0], dz = z - m.w[1]; return [dx * m.a[0] + dz * m.a[1], dx * m.n[0] + dz * m.n[1]]; };
NOG.sm.T = NOG.sm.P(52, 20); NOG.sm.out = [[-9, -9], [97, -9], [97, 39], [-9, 39]].map(q => NOG.sm.P(...q));
NOG.near = (x, z) => x > 1420 && x < 2460 && z > -3400 && z < -2720 || x > -260 && x < -30 && z > -3770 && z < -3510;

/* the nearest point on a road the map already has: that is where a drive is joined on */
function ngSnap(q, n0) { let b = null, bd = 32; for (let id = 0; id < n0; id++) { const r = D.roads[id]; if (r[1] > 1) continue; const a = r[2]; for (let i = 0; i < a.length - 2; i += 2) { if (Math.min(a[i], a[i + 2]) - 32 > q[0] || Math.max(a[i], a[i + 2]) + 32 < q[0] || Math.min(a[i + 1], a[i + 3]) - 32 > q[1] || Math.max(a[i + 1], a[i + 3]) + 32 < q[1]) continue; const dx = a[i + 2] - a[i], dz = a[i + 3] - a[i + 1], t = clamp(((q[0] - a[i]) * dx + (q[1] - a[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = a[i] + dx * t, z = a[i + 1] + dz * t, d = Math.hypot(x - q[0], z - q[1]); if (d < bd) { bd = d; b = [x, z]; } } } return b || q; }
NOG.init = () => {
  if (NOG.ready) return; NOG.ready = true; const n0 = D.roads.length, D0 = NOG.drives, m = NOG.sm, add = (w, p, e0, e1, k = 0) => { p = p.map(q => q.slice()); if (e0) p[0] = ngSnap(p[0], n0); if (e1) p[p.length - 1] = ngSnap(p[p.length - 1], n0); D0.push({ w, p, k }); };
  NOG.nb.ways.forEach((p, i) => add(4.6, p, i === 0, i === 9)); add(6, NOG.nj.road, 1, 0); NOG.sg.ways.forEach((p, i) => add(i < 3 ? 6 : 5.4, p, i === 0, i === 1 || i === 2)); add(6, m.road, 1, 0);
  NOG.sb.in = ngInset(NOG.sb.out, 3); NOG.nb.in = ngInset(NOG.nb.out, 4); { const n = NOG.nb; n.open = [n.lawn, n.terr, n.court, n.beds, n.instA, n.instN, n.instB, n.ilawn, n.f1, n.f2].map(q => [...q, q[0]]); NOG.hard.push(n.court, n.terr); for (const [c, rx, rz] of n.ponds) NOG.feat.push([c[0], c[1], Math.max(rx, rz) + 3.5]); for (const [x, z, r] of n.huts) NOG.feat.push([x, z, r + 3]); NOG.feat.push([1809.5, -3098.5, 18], [1792, -3102, 17], [1834, -3072, 11], [1851, -3075.5, 11], [1816, -3060, 11], [1827, -3038, 8], [1990, -2963.5, 12], [1987, -2937, 9.5]); }
  /* hard ground: wheels count as on a road here */
  NOG.sg.fore = [[-2, 0], [70.5, 0], [70.5, 15.5], [-2, 15.5]].map(([u, v]) => [NOG.sg.p[0][0] + NOG.sg.t[0] * u + NOG.sg.f[0] * (v - 1), NOG.sg.p[0][1] + NOG.sg.t[1] * u + NOG.sg.f[1] * (v - 1)]);
  m.esp = [[0, -4.6], [90, -4.6], [90, 4.6], [0, 4.6]].map(q => m.P(...q)); m.fore = [[40, 4.6], [64, 4.6], [64, 13], [40, 13]].map(q => m.P(...q)); m.lawn = [[[14, 6], [39, 6], [39, 28], [14, 28]], [[65, 6], [86, 6], [86, 25], [65, 25]]].map(L => L.map(q => m.P(...q)));
  NOG.hard.push(NOG.sg.lot, NOG.sg.fore, NOG.nj.court, m.esp, m.fore); NOG.hb = NOG.hard.map(ngBox); NOG.gone = [ngInset(NOG.sg.p, -6), ngInset(NOG.sg.fore, -3), ngInset(NOG.sg.lot, -3), ngInset(NOG.nj.rect, -4), ngInset(NOG.nj.court, -3), NOG.sb.out]; NOG.gb = NOG.gone.map(ngBox);
  /* round places kept free of trees */
  NOG.feat.push([2195, -2993, 24], [1833, -3107, 17], [...NOG.nb.gate, 9], [...NOG.sb.g, 13], [...m.T, 12], [...NOG.sb.bast[0]], [...NOG.sb.bast[1]]);
  NOG.sbPath = [[NOG.sb.g[0] + NOG.sb.f[0] * 13, NOG.sb.g[1] + NOG.sb.f[1] * 13], [NOG.sb.g[0] - NOG.sb.f[0] * 6, NOG.sb.g[1] - NOG.sb.f[1] * 6], [2201, -2836], [2222, -2862], [2243, -2890], [2262, -2906]];
};
NOG.dd = (x, z) => { let d = 1e9; for (const r of NOG.drives) d = Math.min(d, ngLine(x, z, r.p) - r.w / 2); return d; };
NOG.clear = (x, z, pad = 0) => { for (const [fx, fz, r] of NOG.feat) if ((x - fx) ** 2 + (z - fz) ** 2 < (r + pad) ** 2) return false; return true; };
NOG.paved = (x, z) => { if (!NOG.ready || !NOG.near(x, z)) return false; for (let i = 0; i < NOG.hard.length; i++) { const b = NOG.hb[i]; if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && ngIn(NOG.hard[i], x, z)) return true; } return false; };
/* the memorial's ground and its drive: made-up houses and the city's own trees go from there */
NOG.hide = (x, z) => { if (!NOG.near(x, z)) return false; NOG.init(); if (x < 0) return ngIn(NOG.sm.out, x, z) || ngLine(x, z, NOG.sm.road) < 11; for (let i = 0; i < NOG.gone.length; i++) { const e = NOG.gb[i]; if (x > e[0] && x < e[2] && z > e[1] && z < e[3] && ngIn(NOG.gone[i], x, z)) return true; } return NOG.dd(x, z) < 4; };
/* steps of the memorial's platform */
NOG.y = (x, z) => { if (!(x > -190 && x < -140 && z > -3720 && z < -3675)) return null; const m = NOG.sm, [s, o] = m.L(x, z), d = 7.5 - Math.max(Math.abs(s - 52), Math.abs(o - 20)); return d <= 0 ? null : Math.min(.75, Math.ceil(d / .5) * .25); };
NOG.lamps = () => { NOG.init(); const m = NOG.sm, L = (x, z, dx, dz, k) => LAMPS.push([x, z, dx, dz, k]);
  for (let s = 8; s < 90; s += 20) { const p = m.P(s, -5.6); L(p[0], p[1], m.n[0], m.n[1], 2); } for (const s of [40, 64]) { const p = m.P(s, 14.2); L(p[0], p[1], -m.n[0], -m.n[1], 2); }
  for (const v of [-3112, -3090, -3076]) for (const s of [-1, 1]) L(1609.7 + s * 4.3, v, -s, 0, 2);
  for (let i = 0; i < 5; i++) { const g = NOG.sg, u = 6 + i * 14.5, x = g.p[0][0] + g.t[0] * u + g.f[0] * 13.2, z = g.p[0][1] + g.t[1] * u + g.f[1] * 13.2; if (Math.abs(u - 35) > 9) L(x, z, -g.f[0], -g.f[1], 0); }
  ngAlong(NOG.drives[0].p.concat(NOG.drives[1].p.slice(1)), 34, (x, z, t) => L(x - t[1] * 3.4, z + t[0] * 3.4, t[1], -t[0], 0)); ngAlong(NOG.sbPath, 26, (x, z, t) => L(x + t[1] * 2.4, z - t[0] * 2.4, -t[1], t[0], 2), 20); };

/* ---------- shapes ---------- */
/* a dark arched recess on a wall: p is a point on the wall's face, t runs along the face */
function ngArch(b, p, y, t, hw, h, k, pt = 1.12) { b.box(p[0], y, p[1], hw, h, .09, t[0], t[1], k); gpBall(b, [p[0], y + h, p[1]], t, hw, hw * pt, .09, k, 14, 6); }
/* wall kinds, drawn one bay at a time: b builder, x z middle, t along, hl half length, i bay number */
const NGW = {
  rail: (k1, k2, k3) => ({ bay: 4, w: .28, h: 1.9, f(b, x, z, t, hl) { b.box(x, 0, z, hl, .5, .2, t[0], t[1], k1); b.box(x, .5, z, hl, .07, .24, t[0], t[1], k2); const px = x - t[0] * hl, pz = z - t[1] * hl; b.box(px, 0, pz, .24, 1.9, .24, t[0], t[1], k2); b.box(px, 1.9, pz, .3, .1, .3, t[0], t[1], k1); for (const y of [.78, 1.68]) b.box(x, y, z, hl, .05, .03, t[0], t[1], k3); for (let j = 1; j < 6; j++) { const u = (j / 6 * 2 - 1) * hl; b.box(x + t[0] * u, .57, z + t[1] * u, .018, 1.2, .018, t[0], t[1], k3); } } }),
  low: (k1, k2) => ({ bay: 3.2, w: .3, h: 1.9, f(b, x, z, t, hl) { b.box(x, 0, z, hl, 1.25, .22, t[0], t[1], k1); b.box(x, 1.25, z, hl, .1, .27, t[0], t[1], k2); for (const u of [-.5, .5]) { const qx = x + t[0] * u * hl, qz = z + t[1] * u * hl; b.box(qx, 1.35, qz, hl * .36, .3, .2, t[0], t[1], k1); b.box(qx, 1.65, qz, hl * .2, .2, .2, t[0], t[1], k1); } } }),
  high: (h, k1, k2) => ({ bay: 3.6, w: .36, h: h + .8, f(b, x, z, t, hl, i) { b.box(x, 0, z, hl, h, .3, t[0], t[1], i & 1 ? k1 : k2); b.box(x, h, z, hl, .14, .36, t[0], t[1], k2); for (const u of [-.5, .5]) b.box(x + t[0] * u * hl, h + .14, z + t[1] * u * hl, hl * .3, .5, .3, t[0], t[1], k1); b.box(x, .0, z, hl, .5, .34, t[0], t[1], k2); } }) };
/* a wall along the points L, left out where a road or drive runs and within r of a gap [x, z, r] */
function ngWall(S, L, st, gaps = [], pad = 2.2) { let n = 0; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .6) continue; const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = Math.max(1, Math.round(l / st.bay)), d = l / m;
    for (let k = 0; k < m; k++) { const x = a[0] + t[0] * (k + .5) * d, z = a[1] + t[1] * (k + .5) * d; if (onRoad(x, z, pad) || gaps.some(g => (g[0] - x) ** 2 + (g[1] - z) ** 2 < g[2] * g[2])) continue; st.f(S.get(x, z), x, z, t, d / 2, n++); solidBox(x, z, t[0], t[1], d / 2 + .05, st.w, st.h); } } return n; }
/* a gateway of the Nawabs' time: a tall middle part with a pointed arch you can walk through, a lower wing on each side.
   G middle of the passage, t along the front, f out of the front. o: colours k k2 trim, sizes, top 'bangla' or 'merlon' */
function ngGate(b, G, t, f, o) {
  const K = NGK, P = (u, v) => [G[0] + t[0] * u + f[0] * v, G[1] + t[1] * u + f[1] * v], Q = (u, y, v) => { const p = P(u, v); return [p[0], y, p[1]]; }, bx = (u, v, y, hl, h, hw, k, top) => { const p = P(u, v); b.box(p[0], y, p[1], hl, h, hw, t[0], t[1], k, top); }, sol = (u, hl, hw, h) => { const p = P(u, 0); solidBox(p[0], p[1], t[0], t[1], hl, hw, h); };
  const { k, k2, trim, a, pw, H, d, sp, ap, ww, wh, wd } = o, cw = a + pw, wc = cw + ww, AX = i => -a * .5 + a * 1.5 * Math.cos(i / 7 * 1.231), AY = i => sp + (ap - sp) * Math.sin(i / 7 * 1.231) / .9428;
  for (const s of [-1, 1]) { bx(s * (a + pw / 2), 0, 0, pw / 2, H, d, k); bx(s * (a + pw / 2), 0, 0, pw / 2 + .06, .6, d + .06, k2); sol(s * (a + pw / 2), pw / 2, d, H + 3);
    for (const v of [-d - .01, d + .01]) { for (let i = 0; i < 7; i++) b.tri(Q(s * a, ap, v), Q(s * AX(i + 1), AY(i + 1), v), Q(s * AX(i), AY(i), v), k); bx(s * (a + .16), v + Math.sign(v) * .05, 0, .13, ap + .8, .05, trim); }
    for (let i = 0; i < 7; i++) b.quad(Q(s * AX(i), AY(i), -d), Q(s * AX(i + 1), AY(i + 1), -d), Q(s * AX(i + 1), AY(i + 1), d), Q(s * AX(i), AY(i), d), k2);
    /* wing: plinth, body, two rows of arched recesses on both faces, cornice */
    bx(s * wc, 0, 0, ww, wh, wd, k); bx(s * wc, 0, 0, ww + .06, .6, wd + .06, k2); bx(s * wc, 0, wh, ww + .2, .3, wd + .2, trim); bx(s * wc, 0, wh + .3, ww, .5, wd, k); sol(s * wc, ww, wd, wh + 2);
    for (const v of [-wd - .04, wd + .04]) for (const e of [-.45, .45]) { ngArch(b, P(s * wc + e * ww, v), 1, t, ww * .26, wh * .27, K.dark); ngArch(b, P(s * wc + e * ww, v), wh * .58, t, ww * .24, wh * .2, K.dark); } }
  bx(0, 0, ap, a, H - ap, d, k); for (const v of [-d - .06, d + .06]) bx(0, v, ap + .8, a + .3, .2, .05, trim);
  bx(0, 0, H, cw + .3, .35, d + .3, trim); bx(0, 0, H + .35, cw, .9, d - .1, k);
  if (o.top === 'bangla') { const c = Q(0, H + 1.25, 0); gpBall(b, c, t, cw * .96, 1.9, d * .98, k2, 18, 8); gpBall(b, [c[0], c[1] + 1.75, c[2]], t, .34, .5, .34, K.gold, 8, 5);
    for (const s of [-1, 1]) { const p = P(s * wc, 0), y = wh + .8; for (const e of [-1, 1]) for (const g of [-1, 1]) { const q = P(s * wc + e * .95, g * .95); b.tube([q[0], y, q[1]], [q[0], y + 1.9, q[1]], .13, trim, 6); } bx(s * wc, 0, y + 1.9, 1.3, .16, 1.3, trim); gpDome(b, p[0], y + 2.06, p[1], 1.2, trim, .95, 16, K.gold);
      for (const g of [-1, 1]) { const q = P(s * (cw - .5), g * (d - .5)); b.tube([q[0], H + 1.25, q[1]], [q[0], H + 2.5, q[1]], .34, k, 8); gpDome(b, q[0], H + 2.5, q[1], .48, trim, 1, 16, K.gold); } } }
  else { for (let i = -3; i <= 3; i++) for (const g of [-1, 1]) bx(i * cw / 3.4, g * (d - .25), H + 1.25, cw / 9, .6, .14, k);
    for (const s of [-1, 1]) { for (let i = -2; i <= 2; i++) for (const g of [-1, 1]) bx(s * wc + i * ww / 2.6, g * (wd - .2), wh + .8, ww / 7, .5, .13, k);
      for (const [u, h0] of [[s * (wc + ww - .1), wh], [s * (cw - .2), H + .6]]) for (const g of [-1, 1]) { const q = P(u, g * (wd - .1)); b.tube([q[0], h0 - 1, q[1]], [q[0], h0 + 2, q[1]], .42, k2, 8); gpDome(b, q[0], h0 + 2, q[1], .56, k, 1.1, 16, K.gold); } } }
}

function ngBuild() {
  NOG.init(); const S = new Grid(190), PV = new Grid(280), TR = new Grid(320), GR = new B(), GR2 = new B(), FL = new B(), SG = new B(), K = NGK, s0 = ngS; ngS = 5501;
  const SS = new Proxy({}, { get: (_, f) => (...a) => { const b = S.get(typeof a[0] === 'number' ? a[0] : a[0][0], typeof a[0] === 'number' ? (f === 'box' ? a[2] : a[1]) : a[0][2]); return b[f](...a); } });
  const cl = (m, f, u) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = f; c.polygonOffsetUnits = u; return c; };
  const sign = (x, z, o, hw, y0, y1, row) => { const R = [o[1], -o[0]], a = [x - R[0] * hw, z - R[1] * hw], c = [x + R[0] * hw, z + R[1] * hw], v0 = 1 - (row + 1) / 16, v1 = 1 - row / 16; SG.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [1, 1, 1], [0, v0, 1, v0, 1, v1, 0, v1]); };
  /* a board on two posts, read from the side o points to */
  const board = (x, z, o, hw, y, h, row) => { const R = [o[1], -o[0]], b = S.get(x, z); for (const s of [-1, 1]) b.tube([x + R[0] * s * hw, 0, z + R[1] * s * hw], [x + R[0] * s * hw, y + h, z + R[1] * s * hw], .06, K.steel, 6); b.box(x, y, z, .04, h, hw, o[0], o[1], K.blue); sign(x + o[0] * .05, z + o[1] * .05, o, hw - .06, y + .05, y + h - .05, row); sign(x - o[0] * .05, z - o[1] * .05, [-o[0], -o[1]], hw - .06, y + .05, y + h - .05, row); solidBox(x, z, R[0], R[1], hw, .12, y + h); };
  const disc = (c, r, k, k2 = k, y = .09, n = 28) => gpLathe(PV.get(c[0], c[1]), c[0], c[1], [[r, y], [0, y]], (j, i) => i & 1 ? k : k2, n);
  const flat = (b, p, y, k) => poly(b, p.flat(), y, k);
  /* the drives first: they join the street map, and walls leave a gap wherever one passes */
  for (const r of NOG.drives) { r.id = D.roads.length; D.roads.push([r.w, 0, r.p.flat(), '']); indexRoad(r.p, r.w, r.id); gpStrip(TR, r.p, r.w, .14, K.tar, K.tar2); gpStrip(PV, r.p, r.w + 1.6, .1, K.stone2, K.stone2); }

  /* ================= Sikandar Bagh ================= */
  { const sb = NOG.sb, { g, f, t } = sb, I = sb.in, gap = [g[0] + f[0] * 11.5, g[1] + f[1] * 11.5, 3.4];
    flat(GR, sb.out, .05, col('#6f9147'));
    ngWall(S, [...I.slice(36), ...I.slice(0, 11)], NGW.low(K.red, K.red2), [gap, ...sb.bast.map(q => [q[0], q[1], q[2] + .5])]);
    ngWall(S, sb.out.slice(19, 22), NGW.high(4.1, K.och, K.och2), sb.bast.map(q => [q[0], q[1], q[2] + .5]));
    for (const [x, z, r] of sb.bast) { gpLathe(SS, x, z, [[r + .4, 0], [r + .4, .8], [r, 1], [r, 5], [r + .35, 5.2], [r + .35, 5.9], [r - .5, 5.9], [r - .5, 5.2], [0, 5.2]], (j, i) => j === 3 ? i & 1 ? K.och : K.och2 : j < 2 ? K.red : K.och2, 8, .39, 6.673); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39 + .3927, c = Math.cos(a), s = Math.sin(a); ngArch(SS, [x + c * (r * .93), z + s * (r * .93)], 1.4, [-s, c], .9, 1.7, K.dark); } solidPoly(ngRing(x, z, r + .3, 8).map(q => q), 6.5); }
    ngGate(SS, g, t, f, { k: K.och, k2: K.och2, trim: K.cream, a: 1.9, pw: 2.3, H: 10.4, d: 2.6, sp: 4.7, ap: 6.4, ww: 2.7, wh: 7.2, wd: 2.2, top: 'bangla' });
    gpStrip(PV, NOG.sbPath, 3.2, .088, K.path, K.path2); disc(g, 9.5, K.path, K.path2, .086);
    /* gate piers in the low wall, the blue board of the monument, benches along the walk */
    for (const s of [-1, 1]) { const x = gap[0] + t[0] * s * 3, z = gap[1] + t[1] * s * 3; gpPier(SS, x, 0, z, t, .42, 2.5, K.red, K.cream); gpBall(SS, [x, 2.7, z], [1, 0], .3, .3, .3, K.cream, 8, 5); solidBox(x, z, t[0], t[1], .5, .5, 3); }
    board(g[0] + f[0] * 8 + t[0] * 6.5, g[1] + f[1] * 8 + t[1] * 6.5, f, 1.9, 1.1, .5, 0);
    ngAlong(NOG.sbPath.slice(2), 24, (x, z, d) => gpBenchAt(SS, x - d[1] * 2.5, z + d[0] * 2.5, d), 8);
    /* the middle of the crossing in front: a painted round mark only, because the game's traffic drives straight across it */
    { const [x, z] = sb.isle; gpLathe(TR.get(x, z), x, z, [[2.6, .16], [2.2, .16]], (j, i) => i & 1 ? K.yel : K.blk, 20); gpLathe(TR.get(x, z), x, z, [[2.2, .16], [0, .16]], K.white2, 20); }
  }

  /* ================= the botanical garden ================= */
  { const nb = NOG.nb, { gate, gt } = nb, gf = [-gt[1], gt[0]];
    NOG.log.nbWall = ngWall(S, [...nb.in, nb.in[0]], NGW.rail(K.cream2, K.cream, K.green), [[gate[0], gate[1], 5.2]]);
    /* main gate on Rana Pratap Marg: two piers, a beam with the name on both faces, a guard's cabin */
    for (const s of [-1, 1]) { const x = gate[0] + gt[0] * s * 4.4, z = gate[1] + gt[1] * s * 4.4; gpPier(SS, x, 0, z, gt, .7, 6.6, K.cream, K.cream2); gpBall(SS, [x, 6.95, z], [1, 0], .45, .45, .45, K.green, 10, 6); solidBox(x, z, gt[0], gt[1], .8, .8, 8); }
    S.get(...gate).box(gate[0], 4.7, gate[1], 3.8, 1.7, .22, gt[0], gt[1], K.green); for (const s of [-1, 1]) { const o = [gf[0] * s, gf[1] * s]; sign(gate[0] + o[0] * .24, gate[1] + o[1] * .24, o, 3.7, 5.52, 6.32, 1); sign(gate[0] + o[0] * .24, gate[1] + o[1] * .24, o, 3.7, 4.78, 5.5, 2); }
    { const x = gate[0] + gt[0] * 7.6 - gf[0] * 3, z = gate[1] + gt[1] * 7.6 - gf[1] * 3, b = S.get(x, z); b.box(x, 0, z, 1.3, 2.5, 1.3, gt[0], gt[1], K.cream, K.cream2); b.box(x, 2.5, z, 1.6, .14, 1.6, gt[0], gt[1], K.tile); b.box(x - gt[0] * 1.31, 1.1, z - gt[1] * 1.31, .02, .8, .6, gt[0], gt[1], K.dark); solidBox(x, z, gt[0], gt[1], 1.35, 1.35, 2.8); }
    board(gate[0] - gt[0] * 8.5 + gf[0] * 2.5, gate[1] - gt[1] * 8.5 + gf[1] * 2.5, gf, 2.4, 1.5, .62, 7);
    /* glasshouse: white frame, glass walls, two glass ridges */
    { const P4 = nb.glass, c = [0, 1].map(i => (P4[0][i] + P4[1][i] + P4[2][i] + P4[3][i]) / 4), l = Math.hypot(P4[1][0] - P4[0][0], P4[1][1] - P4[0][1]) / 2, w = Math.hypot(P4[2][0] - P4[1][0], P4[2][1] - P4[1][1]) / 2, t = [(P4[1][0] - P4[0][0]) / l / 2, (P4[1][1] - P4[0][1]) / l / 2], r = [-t[1], t[0]], b = S.get(c[0], c[1]), Q = (u, y, v) => [c[0] + t[0] * u + r[0] * v, y, c[1] + t[1] * u + r[1] * v];
      b.box(c[0], 0, c[1], l, .9, w, t[0], t[1], K.white2); b.box(c[0], .9, c[1], l - .1, 4.3, w - .1, t[0], t[1], K.glassb); b.box(c[0], 5.2, c[1], l + .15, .22, w + .15, t[0], t[1], K.white);
      for (let u = -l; u <= l + .01; u += l / 6) for (const v of [-w, w]) { const q = Q(u, 0, v); b.box(q[0], .9, q[2], .09, 4.3, .09, t[0], t[1], K.white); } for (let v = -w; v <= w + .01; v += w / 6) for (const u of [-l, l]) { const q = Q(u, 0, v); b.box(q[0], .9, q[2], .09, 4.3, .09, t[0], t[1], K.white); }
      for (const v0 of [-w, 0]) { b.quad(Q(-l, 5.4, v0), Q(l, 5.4, v0), Q(l, 8.6, v0 + w / 2), Q(-l, 8.6, v0 + w / 2), K.glass); b.quad(Q(-l, 8.6, v0 + w / 2), Q(l, 8.6, v0 + w / 2), Q(l, 5.4, v0 + w), Q(-l, 5.4, v0 + w), K.glassb); for (const u of [-l, l]) b.tri(Q(u, 5.4, v0), Q(u, 5.4, v0 + w), Q(u, 8.6, v0 + w / 2), K.glass2); const q = Q(0, 8.6, v0 + w / 2); b.box(q[0], 8.55, q[2], l, .12, .1, t[0], t[1], K.white); }
      { const q = Q(-l - .05, 0, 0); b.box(q[0], .0, q[2], .06, 3.1, 1.3, t[0], t[1], K.dark); } solidBox(c[0], c[1], t[0], t[1], l, w, 9); }
    /* ---- inside the garden, as the satellite picture shows it ---- */
    const DT = new B(), fan = (b, P, y, k) => { const c = [0, 1].map(i => P.reduce((s, q) => s + q[i], 0) / P.length); P.forEach((a, i) => { const d = P[(i + 1) % P.length]; b.tri([c[0], y, c[1]], [a[0], y, a[1]], [d[0], y, d[1]], k); }); };
    const ell = (c, rx, rz, n = 28) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 6.2832) * rx, c[1] + Math.sin(i / n * 6.2832) * rz]);
    /* a plant house with a round roof of glass or plastic sheet: c middle, t along, hl hw half sizes */
    const house = (c, t, hl, hw, h, rise, k1, k2) => { const b = S.get(c[0], c[1]), r = [-t[1], t[0]], Q = (u, y, v) => [c[0] + t[0] * u + r[0] * v, y, c[1] + t[1] * u + r[1] * v], n = 6, m = Math.max(2, Math.round(hl / 2.2));
      b.box(c[0], 0, c[1], hl, .6, hw, t[0], t[1], K.white2); b.box(c[0], .6, c[1], hl - .08, h - .6, hw - .08, t[0], t[1], k1);
      for (let i = 0; i <= m; i++) { const u = -hl + i / m * 2 * hl; for (const v of [-hw, hw]) { const q = Q(u, 0, v); b.box(q[0], .6, q[2], .06, h - .6, .06, t[0], t[1], K.white); }
        for (let j = 0; j < n; j++) { const a0 = j / n * Math.PI, a1 = (j + 1) / n * Math.PI, v0 = -Math.cos(a0) * hw, y0 = h + Math.sin(a0) * rise, v1 = -Math.cos(a1) * hw, y1 = h + Math.sin(a1) * rise; if (i < m) { const u1 = -hl + (i + 1) / m * 2 * hl; b.quad(Q(u, y0, v0), Q(u1, y0, v0), Q(u1, y1, v1), Q(u, y1, v1), (i + j) & 1 ? k1 : k2); } if (i === 0 || i === m) b.tri(Q(u, y0, v0), Q(u, y1, v1), Q(u, h, 0), k2); } }
      const d = Q(-hl - .04, 0, 0); b.box(d[0], 0, d[2], .05, 2.2, .9, t[0], t[1], K.dark); solidBox(c[0], c[1], t[0], t[1], hl, hw, h + rise); };
    /* the four plant houses in the north-west: the first stands on its mapped outline */
    { const P4 = nb.herb, c = [0, 1].map(i => (P4[0][i] + P4[1][i] + P4[2][i] + P4[3][i]) / 4), l = Math.hypot(P4[1][0] - P4[0][0], P4[1][1] - P4[0][1]) / 2, w = Math.hypot(P4[2][0] - P4[1][0], P4[2][1] - P4[1][1]) / 2; house(c, [(P4[1][0] - P4[0][0]) / l / 2, (P4[1][1] - P4[0][1]) / l / 2], l, w, 3.2, 2.6, K.poly, K.poly2); }
    house([1809.5, -3098.5], [.344, .939], 13.5, 10, 3.2, 2.8, K.poly, K.poly2); house([1794.5, -3091], [.344, .939], 14.5, 3, 2.6, 1.4, K.poly, K.poly2); house([1789, -3113.6], [.9, -.43], 9, 3.4, 2.6, 1.5, K.poly, K.poly2);
    board(1848.5, -3104, [1, 0], 2, 1.3, .55, 10);
    /* the long tiled house south of them with its eight-sided glass house, and the round fountain before it */
    { const c = [1842.5, -3073.6], t = [.98, -.196], r = [.196, .98], b = S.get(c[0], c[1]), Q = (u, y, v) => [c[0] + t[0] * u + r[0] * v, y, c[1] + t[1] * u + r[1] * v];
      b.box(c[0], 0, c[1], 16, 4.4, 6, t[0], t[1], K.cream); b.box(c[0], 0, c[1], 16.05, .6, 6.05, t[0], t[1], K.red2);
      b.quad(Q(-16.6, 4.4, -6.6), Q(16.6, 4.4, -6.6), Q(16.6, 6.6, 0), Q(-16.6, 6.6, 0), K.slate); b.quad(Q(-16.6, 4.4, 6.6), Q(16.6, 4.4, 6.6), Q(16.6, 6.6, 0), Q(-16.6, 6.6, 0), K.slate2); for (const u of [-16, 16]) b.tri(Q(u, 4.4, -6), Q(u, 4.4, 6), Q(u, 6.6, 0), K.cream);
      for (let u = -13.5; u < 14; u += 3) for (const v of [-6.03, 6.03]) { const q = Q(u, 0, v); b.box(q[0], 1.1, q[2], .8, 1.9, .03, t[0], t[1], K.glassd); }
      for (let u = -15; u <= 15; u += 5) { const q = Q(u, 0, 8.7); b.tube([q[0], 0, q[2]], [q[0], 3.4, q[2]], .13, K.white, 6); solidBox(q[0], q[2], 1, 0, .15, .15, 3.4); } b.quad(Q(-16, 4.2, 6), Q(16, 4.2, 6), Q(16, 3.4, 9.1), Q(-16, 3.4, 9.1), K.tile);
      solidBox(c[0], c[1], t[0], t[1], 16, 6, 7);
      const x = 1816, z = -3060; gpLathe(SS, x, z, [[8, 0], [8, .8]], K.white2, 8, .39, 6.673); gpLathe(SS, x, z, [[7.9, .8], [7.9, 5], [8.2, 5.1], [8.2, 5.4], [3, 8.4], [3, 9.4], [0, 11]], (j, i) => j === 0 || j === 3 ? i & 1 ? K.glassb : K.glass : j === 5 ? K.glassb : K.white, 8, .39, 6.673);
      for (let i = 0; i < 8; i++) { const a = i * .7854 + .39, px = x + Math.cos(a) * 7.95, pz = z + Math.sin(a) * 7.95; S.get(x, z).tube([px, 0, pz], [px, 5.2, pz], .12, K.white, 6); S.get(x, z).tube([px, 5.4, pz], [x + Math.cos(a) * 3, 8.4, z + Math.sin(a) * 3], .08, K.white, 5); } solidPoly(ngRing(x, z, 8, 8), 11);
      disc([1827, -3038], 7, K.path, K.path2); gpFountain(SS, 1827, -3038, 2); solidPoly(ngRing(1827, -3038, 2.9, 10), 1); board(1822, -3050, [.573, .817], 2, 1.3, .55, 11); }
    /* the lined ponds of water lilies and lotus, each with a walk round it */
    const pond = (c, rx, rz, lot) => { const b = S.get(c[0], c[1]), O = ell(c, rx, rz), I = ell(c, rx - .5, rz - .5), P3 = (q, y) => [q[0], y, q[1]];
      O.forEach((o, i) => { const o1 = O[(i + 1) % O.length], a = I[i], a1 = I[(i + 1) % I.length]; b.quad(P3(o, 0), P3(o1, 0), P3(o1, .42), P3(o, .42), K.stone); b.quad(P3(o, .42), P3(o1, .42), P3(a1, .42), P3(a, .42), K.stone2); b.quad(P3(a, .42), P3(a1, .42), P3(a1, .2), P3(a, .2), K.stone); });
      fan(b, I, .26, K.wat); const n = Math.round(rx * rz * .16); for (let i = 0; i < n; i++) { const a = ngr() * 6.2832, r = Math.sqrt(ngr()) * .88, px = c[0] + Math.cos(a) * r * (rx - 1), pz = c[1] + Math.sin(a) * r * (rz - 1); gpLathe(b, px, pz, [[.4 + ngr() * .3, .29], [0, .3]], i & 1 ? K.leaf : K.leaf2, 7); if (i % 3 === 0) gpBall(b, [px + .15, .46, pz], [1, 0], .17, .2, .17, lot && i % 2 ? K.white : K.pink, 6, 4); }
      solidPoly(ell(c, rx, rz, 14), .7); const W = ell(c, rx + 1.7, rz + 1.7, 20); gpStrip(PV, [...W, W[0]], 2.2, .088, K.path, K.path2); };
    for (const [c, rx, rz, lot] of nb.ponds) pond(c, rx, rz, lot); board(1829, -3033.4, [0, -1], 2, 1.3, .55, 8);
    /* round huts with red tiled roofs */
    const hut = (x, z, r) => { const b = S.get(x, z); gpLathe(b, x, z, [[r + .3, 0], [r + .3, .3], [0, .3]], K.stone, 12); for (let i = 0; i < 8; i++) { const a = i * .7854, px = x + Math.cos(a) * (r - .3), pz = z + Math.sin(a) * (r - .3); b.tube([px, .3, pz], [px, 2.9, pz], .11, K.wood, 6); solidBox(px, pz, 1, 0, .14, .14, 3); } gpLathe(b, x, z, [[r + .9, 2.7], [r * .45, 2.7 + r * .42], [.25, 2.7 + r * .75], [0, 2.7 + r * .8]], (j, i) => i & 1 ? K.tile : K.tile2, 12); };
    for (const [x, z, r] of nb.huts) hut(x, z, r);
    /* the long middle lawn, kept open, with a flower border; the white terrace with two round basins at its north end */
    flat(GR2, nb.lawn, .1, col('#86ab52')); { const L = ngInset(nb.lawn, 1.3); let i = 0; ngAlong([...L, L[0]], 6.5, (x, z, t) => { S.get(x, z).box(x, 0, z, 2.6, .34, .5, t[0], t[1], i++ % 3 ? K.flower : K.hedge); }); }
    for (const [x, z, t] of [[2030, -2910, [1, 0]], [2047, -2940, [0, 1]], [2047, -2975, [0, 1]], [2013, -2990, [.09, -1]]]) gpBenchAt(SS, x, z, t);
    flat(FL, nb.terr, .09, K.marble); for (const [x, z] of [[2030, -3014.5], [2041, -3017.6]]) { gpFountain(SS, x, z, 1.9); solidPoly(ngRing(x, z, 2.8, 10), 1); } ngWall(S, [[2021, -3029.4], [2047, -3029.4]], NGW.low(K.marble, K.marble2), [], .2); gpBenchAt(SS, 2025, -3026, [1, 0]); gpBenchAt(SS, 2043, -3026, [1, 0]);
    /* the garden house by the lawn, its paved court with a round bed, and the car court where the entrance drive ends */
    { const c = [1990, -2963.5], t = [.26, .966], r = [-.966, .26], b = S.get(c[0], c[1]), Q = (u, y, v) => [c[0] + t[0] * u + r[0] * v, y, c[1] + t[1] * u + r[1] * v];
      b.box(c[0], 0, c[1], 8.5, 3.8, 6, t[0], t[1], K.cream); b.box(c[0], 0, c[1], 8.55, .5, 6.05, t[0], t[1], K.red2);
      b.quad(Q(-9.2, 3.8, -6.7), Q(9.2, 3.8, -6.7), Q(9.2, 6, 0), Q(-9.2, 6, 0), K.slate); b.quad(Q(-9.2, 3.8, 6.7), Q(9.2, 3.8, 6.7), Q(9.2, 6, 0), Q(-9.2, 6, 0), K.slate2); for (const u of [-8.5, 8.5]) b.tri(Q(u, 3.8, -6), Q(u, 3.8, 6), Q(u, 6, 0), K.cream);
      for (let u = -6; u <= 6; u += 3) for (const v of [-6.03, 6.03]) { const q = Q(u, 0, v); b.box(q[0], u === 0 && v > 0 ? 0 : 1, q[2], .75, u === 0 && v > 0 ? 2.3 : 1.7, .03, t[0], t[1], u === 0 && v > 0 ? K.dark : K.glassd); }
      solidBox(c[0], c[1], t[0], t[1], 8.5, 6, 6.5); flat(FL, nb.court, .085, K.path); disc([1987, -2937], 8.5, K.path, K.path2, .086);
      const x = 2007.5, z = -2970; gpLathe(SS, x, z, [[2.2, 0], [2.2, .4], [1.9, .4]], K.brick, 16); gpLathe(SS, x, z, [[1.9, .36], [0, .36]], K.hedge, 12); gpLathe(SS, x, z, [[1, .36], [1, .62], [0, .62]], K.flower, 10); solidPoly(ngRing(x, z, 2.2, 10), .8);
      for (const [px, pz] of [[1992.3, -2934.6], [1993.8, -2939.2]]) { const k = Math.floor(px / 150) + ',' + Math.floor(pz / 150); if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push({ kind: px < 1993 ? 'car' : 'hatch', x: px, z: pz, tx: .934, tz: .357, c: ngr(), ng: 1 }); } }
    /* the formal beds west of the house: two blocks of twelve beds with a sand path between */
    { const A = [1918.6, -2996], e = [.937, .347], w = [-.347, .937], P = (u, v) => [A[0] + e[0] * u + w[0] * v, A[1] + e[1] * u + w[1] * v], cols = [K.flower, K.yel2, K.white, K.pink, K.orange, K.flower];
      flat(FL, [P(-.5, -.5), P(61.5, -.5), P(61.5, 18.5), P(-.5, 18.5)], .08, K.path);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const u0 = (i < 4 ? .5 : 34) + (i % 4) * 7, v0 = .6 + j * 6; poly(DT, [P(u0, v0), P(u0 + 6, v0), P(u0 + 6, v0 + 5), P(u0, v0 + 5)].flat(), .1, K.soil); for (const dv of [1.2, 3.8]) { const q = P(u0 + 3, v0 + dv), b = S.get(q[0], q[1]); b.box(q[0], .1, q[1], 2.7, .5, .8, e[0], e[1], K.hedge); b.box(q[0], .6, q[1], 2.6, .12, .62, e[0], e[1], cols[(i + j * 2 + (dv > 2 ? 1 : 0)) % 6]); } }
      board(1944, -2951.6, [0, 1], 2, 1.3, .55, 9); }
    /* the institute's own buildings in the east, with a lawn and a round bed before them */
    const block = (P, H, fl) => { const b = S.get(P[0][0], P[0][1]), n = P.length; for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; let o = [d[1], -d[0]]; if (ngIn(P, (a[0] + c[0]) / 2 + o[0], (a[1] + c[1]) / 2 + o[1])) o = [-o[0], -o[1]];
        const W = (y0, y1, g, k, off) => b.quad([a[0] + d[0] * g + o[0] * off, y0, a[1] + d[1] * g + o[1] * off], [c[0] - d[0] * g + o[0] * off, y0, c[1] - d[1] * g + o[1] * off], [c[0] - d[0] * g + o[0] * off, y1, c[1] - d[1] * g + o[1] * off], [a[0] + d[0] * g + o[0] * off, y1, a[1] + d[1] * g + o[1] * off], k);
        W(0, H, 0, K.inst, 0); for (let f = 0; f < fl; f++) W(1.2 + f * 3.8, 3 + f * 3.8, 1.2, K.glassd, .05); const m = Math.max(1, Math.round(l / 4.5)); for (let u = 0; u <= m; u++) b.box(a[0] + d[0] * u * l / m + o[0] * .1, 0, a[1] + d[1] * u * l / m + o[1] * .1, .25, H, .14, d[0], d[1], K.inst2); b.box((a[0] + c[0]) / 2 + o[0] * .1, H, (a[1] + c[1]) / 2 + o[1] * .1, l / 2 + .15, .8, .25, d[0], d[1], K.white2); }
      fan(b, P, H + .02, K.roof); fan(b, ngInset(P, 2), H + .35, K.solar); solidPoly(P, H + 1); };
    block(nb.instA, 11.8, 3); block(nb.instN, 8, 2); block(nb.instB, 11.8, 3);
    { const b = S.get(2233, -3055); b.box(2232.4, 3.3, -3054.8, 5, .3, 2.4, .97, .244, K.white, K.roof); for (const s of [-1, 1]) { const x = 2231.9 + .97 * s * 4.5, z = -3052.8 + .244 * s * 4.5; b.tube([x, 0, z], [x, 3.3, z], .16, K.white, 8); solidBox(x, z, 1, 0, .18, .18, 3.3); } b.box(2233, 0, -3057.1, 2, 2.6, .06, .97, .244, K.dark); }
    flat(GR2, nb.ilawn, .1, col('#86ab52')); { const x = 2232, z = -3032; gpLathe(SS, x, z, [[3.4, 0], [3.4, .4], [3.1, .4]], K.brick, 18); gpLathe(SS, x, z, [[3.1, .36], [0, .36]], K.hedge, 14); gpLathe(SS, x, z, [[1.9, .36], [1.9, .62], [0, .62]], K.flower, 12); solidPoly(ngRing(x, z, 3.4, 10), .8); }
    /* trial plots: bare soil with rows of plants */
    for (const [F, n] of [[nb.f1, 18], [nb.f2, 22]]) { poly(DT, F.flat(), .09, K.soil); for (let i = 0; i < n; i++) { const f = (i + .5) / n, p = [F[0][0] + (F[1][0] - F[0][0]) * f, F[0][1] + (F[1][1] - F[0][1]) * f], q = [F[3][0] + (F[2][0] - F[3][0]) * f, F[3][1] + (F[2][1] - F[3][1]) * f], l = Math.hypot(q[0] - p[0], q[1] - p[1]), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; S.get(mx, mz).box(mx, .09, mz, l / 2 - 1, .42, .38, (q[0] - p[0]) / l, (q[1] - p[1]) / l, i & 1 ? K.crop : K.crop2); } }
    upward(DT); add(surface, DT, cl(CM.dirt, -3.2, -13), { recv: 1 });
    /* walks between these places */
    for (const L of nb.walks) gpStrip(PV, L, 2.4, .087, K.path, K.path2);
    /* flower beds beside the entrance drive, name plates on stakes here and there */
    ngAlong(NOG.drives[0].p.slice(1), 9, (x, z, t) => { for (const s of [-1, 1]) { const px = x - t[1] * s * 4.6, pz = z + t[0] * s * 4.6; if ([-3.4, 0, 3.4].some(e => NOG.dd(px + t[0] * e, pz + t[1] * e) < 1.3) || !NOG.clear(px, pz, 1)) continue; const b = S.get(px, pz); b.box(px, 0, pz, 3.2, .2, .7, t[0], t[1], K.brick); b.box(px, .2, pz, 3.1, .28, .58, t[0], t[1], s > 0 ? K.flower : K.hedge); solidBox(px, pz, t[0], t[1], 3.2, .7, .55); } }, 12);
  }

  /* ================= Shah Najaf Imambara ================= */
  { const nj = NOG.nj, [cx, cz] = nj.c, W = K.white, W2 = K.white2, gw = nj.gw, bx = (x, z, y, hl, h, hw, k, top) => S.get(x, z).box(x, y, z, hl, h, hw, 1, 0, k, top), b = SS;
    flat(FL, nj.rect, .07, K.stone); for (const L of nj.lawn) { flat(GR2, L, .1, col('#6f9147')); const R = [...L, L[0]]; for (let i = 0; i < 4; i++) { const a = R[i], c = R[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; S.get(mx, mz).box(mx, 0, mz, l / 2, .6, .4, t[0], t[1], K.hedge); solidBox(mx, mz, t[0], t[1], l / 2, .4, .7); } }
    gpStrip(PV, [[1609.7, -3127.5], [1609.7, -3106.2], [1609.6, -3069]], 6.4, .11, K.path, K.path2); gpStrip(PV, [[1598.6, -3106.2], [1624.5, -3106.1]], 3, .112, K.path2, K.path2);
    flat(FL, nj.court, .075, K.tar);
    NOG.log.njWall = ngWall(S, [...nj.rect, nj.rect[0]], NGW.high(3, W, W2), [[gw[0], gw[1], 11.6]], .5);
    ngGate(SS, gw, [1, 0], [0, 1], { k: W, k2: W2, trim: K.cream, a: 2.1, pw: 2.4, H: 10.2, d: 2.4, sp: 4.9, ap: 6.8, ww: 3.2, wh: 7.4, wd: 2.1, top: 'merlon' });
    sign(gw[0], gw[1] + 2.52, [0, 1], 3.6, 8.1, 9.0, 3);
    /* the hall: plinth, a white arcade all round, corner turrets, the raised middle, the drum and the great dome */
    bx(cx, cz, 0, 26.3, .9, 26.3, K.stone); bx(cx, cz, .9, 25.4, 6.6, 25.4, W, K.roof);
    for (const [fx, fz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const tx = -fz, tz = fx;
      for (let i = -4; i <= 4; i++) { const x = cx + fx * 25.45 + tx * i * 5.4, z = cz + fz * 25.45 + tz * i * 5.4; if (!(i === 0 && fz === 1)) ngArch(b, [x, z], 1.2, [tx, tz], 1.75, 3.5, K.dark, 1.2); if (i < 4) S.get(x, z).box(x + tx * 2.7, .9, z + tz * 2.7, .3, 6.6, .12, tx, tz, W2); }
      const ex = cx + fx * 25.5, ez = cz + fz * 25.5; S.get(ex, ez).box(ex, 7.5, ez, 26.1, .35, .5, tx, tz, W2); for (let i = -17; i <= 17; i++) S.get(ex, ez).box(ex + tx * i * 1.5, 7.85, ez + tz * i * 1.5, .42, .7, .14, tx, tz, W);
      const ux = cx + fx * 14.55, uz = cz + fz * 14.55; for (let i = -2; i <= 2; i++) ngArch(b, [ux + tx * i * 5, uz + tz * i * 5], 8.5, [tx, tz], .95, 1.9, K.dark); S.get(ux, uz).box(ux, 12.1, uz, 15, .3, .45, tx, tz, W2); for (let i = -9; i <= 9; i++) S.get(ux, uz).box(ux + tx * i * 1.55, 12.4, uz + tz * i * 1.55, .42, .6, .13, tx, tz, W); }
    bx(cx, cz, 7.5, 14.5, 4.6, 14.5, W, K.roof);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = cx + sx * 25.6, z = cz + sz * 25.6; gpLathe(b, x, z, [[1.5, 0], [1.5, 8.6], [1.75, 8.8], [1.75, 9.2], [1.3, 9.3]], W2, 8); gpDome(b, x, 9.3, z, 1.55, W, .95, 16, K.gold); const u = cx + sx * 14.3, v = cz + sz * 14.3; gpLathe(b, u, v, [[1, 12.1], [1, 13.6], [1.2, 13.7]], W2, 8); gpDome(b, u, 13.7, v, 1.1, W, 1, 16, K.gold); }
    gpLathe(b, cx, cz, [[11.7, 12.1], [11.7, 13.1], [11.2, 13.3], [11.2, 15.2], [11.7, 15.5], [11.7, 15.9], [10.9, 16]], (j, i) => j === 3 ? i & 1 ? W : W2 : W2, 32, 0, 6.2832, false, 0, true);
    gpDome(b, cx, 16, cz, 10.9, W, .74, 36, K.gold); gpLathe(b, cx, cz, [[2.3, 23.55], [2.7, 24.2], [1.4, 24.8], [.5, 24.9]], W2, 16, 0, 6.2832, false, 0, true);
    /* the entrance front towards the gate: a taller porch with the big arch and two slim turrets */
    bx(cx, cz + 26.6, 0, 5.4, 9.4, 1.5, W); ngArch(b, [cx, cz + 28.13], .3, [1, 0], 2.7, 5.4, K.dark, 1.2); bx(cx, cz + 26.6, 9.4, 5.7, .3, 1.8, W2); for (let i = -3; i <= 3; i++) bx(cx + i * 1.6, cz + 27.9, 9.7, .45, .7, .14, W);
    for (const s of [-1, 1]) { gpLathe(b, cx + s * 5.9, cz + 27.6, [[.75, 0], [.7, 11], [.95, 11.2], [.95, 11.6], [.6, 11.7]], W2, 8); gpDome(b, cx + s * 5.9, 11.7, cz + 27.6, .8, W, 1.1, 16, K.gold); } bx(cx, cz + 29.4, 0, 6.5, .3, 1.3, K.stone);
    solidBox(cx, cz, 1, 0, 26.3, 26.3, 30); solidBox(cx, cz + 27, 1, 0, 6.6, 1.9, 12);
    /* parked vehicles on the tar before the gate */
    for (let i = 0; i < 9; i++) { const x = 1578 + i * 3.1 + (i > 3 ? 26 : 0), z = -3058.5, kind = i % 3 === 1 ? 'hatch' : i % 4 === 2 ? 'auto' : 'car', k = Math.floor(x / 150) + ',' + Math.floor(z / 150); if (ngr() < .25) continue; if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push({ kind, x, z, tx: 0, tz: ngr() < .5 ? 1 : -1, c: ngr(), ng: 1 }); }
  }

  /* ================= Sahara Ganj ================= */
  { const sg = NOG.sg, M = sg.p, H = sg.H, mb = new B(), n = M.length, E = sg.e, f = sg.f, t = sg.t, Q = (u, y, v) => [E[0] + t[0] * u + f[0] * v, y, E[1] + t[1] * u + f[1] * v];
    for (let i = 0; i < n; i++) { const a = M[i], c = M[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; let o = [d[1], -d[0]]; if (ngIn(M, (a[0] + c[0]) / 2 + o[0], (a[1] + c[1]) / 2 + o[1])) o = [-o[0], -o[1]]; const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, W = (y0, y1, e, k, off) => { const p = [a[0] + d[0] * e + o[0] * off, a[1] + d[1] * e + o[1] * off], q = [c[0] - d[0] * e + o[0] * off, c[1] - d[1] * e + o[1] * off]; mb.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], k); };
      W(0, H, 0, K.mall, 0); if (l > 5) { W(.5, 4.3, .9, K.glassd, .06); for (let fl = 0; fl < 4; fl++) W(6.5 + fl * 4.3, 8.6 + fl * 4.3, .9, fl & 1 ? K.glass2 : K.glass, .06); for (let u = 0; u <= l + .1; u += l / Math.max(1, Math.round(l / 7.5))) mb.box(a[0] + d[0] * u + o[0] * .1, 0, a[1] + d[1] * u + o[1] * .1, .32, H, .16, d[0], d[1], K.mall2); }
      mb.box(mx + o[0] * .2, 4.9, mz + o[1] * .2, l / 2, .4, .3, d[0], d[1], K.mall2); mb.box(mx + o[0] * .15, H, mz + o[1] * .15, l / 2 + .2, 1.1, .35, d[0], d[1], K.mall2); }
    flat(mb, M, H + .02, K.roof);
    /* the front on Shahnajaf Road: a tall glass bay with an arched head, two towers, the name, a canopy on posts */
    { const c = Q(0, 0, 1.3); mb.box(c[0], 0, c[2], 11, H + 2.5, 1.5, t[0], t[1], K.glassb); gpBall(mb, [c[0], H + 2.5, c[2]], t, 11, 3.4, 1.5, K.glassb, 20, 6);
      for (let u = -11; u <= 11.01; u += 2.2) { const q = Q(u, 0, 2.84); mb.box(q[0], 0, q[2], .08, H + 2.5, .06, t[0], t[1], K.white); } for (let y = 4.9; y < H + 2; y += 4.3) { const q = Q(0, 0, 2.84); mb.box(q[0], y, q[2], 11, .16, .07, t[0], t[1], K.white); }
      for (const s of [-1, 1]) { const q = Q(s * 13.2, 0, 1.2); mb.box(q[0], 0, q[2], 2.2, H + 1.6, 2.4, t[0], t[1], K.mall2, K.roof); mb.box(q[0], H + 1.6, q[2], 2.4, .4, 2.6, t[0], t[1], K.mall); }
      const s0 = Q(0, 0, 3.05); mb.box(s0[0], 14.6, s0[2], 9.6, 3, .14, t[0], t[1], K.white); sign(E[0] + f[0] * 3.22, E[1] + f[1] * 3.22, f, 9.4, 14.8, 17.4, 4);
      const cp = Q(0, 0, 6.6); mb.box(cp[0], 4.5, cp[2], 9, .35, 4.2, t[0], t[1], K.white, K.roof); mb.box(cp[0], 4.85, cp[2], 9.1, .5, .1, t[0], t[1], K.red); for (const u of [-8, -2.8, 2.8, 8]) { const q = Q(u, 0, 10.2); mb.tube([q[0], 0, q[2]], [q[0], 4.5, q[2]], .17, K.steel, 8); solidBox(q[0], q[2], 1, 0, .2, .2, 4.6); }
      const dr = Q(0, 0, 2.9); mb.box(dr[0], .1, dr[2], 3.4, 3.4, .08, t[0], t[1], K.glassd); }
    /* the long glass vault over the middle walk, seen from far off */
    { const A = [1562, -2803], Bq = [1672, -2777], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), d = [(Bq[0] - A[0]) / L, (Bq[1] - A[1]) / L], p = [-d[1], d[0]], R = 8, V = (u, a) => [A[0] + d[0] * u + p[0] * Math.cos(a) * R, H + Math.sin(a) * R, A[1] + d[1] * u + p[1] * Math.cos(a) * R], m = Math.round(L / 5.5);
      for (let i = 0; i < m; i++) for (let j = 0; j < 8; j++) { const u0 = i / m * L, u1 = (i + 1) / m * L - .25, a0 = j / 8 * 3.1416, a1 = (j + 1) / 8 * 3.1416; mb.quad(V(u0, a0), V(u1, a0), V(u1, a1), V(u0, a1), (i + j) & 1 ? K.glassb : K.glass); mb.quad(V(u1, a0), V(u1 + .25, a0), V(u1 + .25, a1), V(u1, a1), K.white); }
      for (const u of [0, L]) for (let j = 0; j < 8; j++) mb.tri(V(u, j / 8 * 3.1416), V(u, (j + 1) / 8 * 3.1416), [A[0] + d[0] * u, H, A[1] + d[1] * u], K.glass2); }
    /* the door to the car park on the north side */
    { const a = M[10], c = M[11], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, l = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], o = [d[1], -d[0]], s = ngIn(M, mx + o[0], mz + o[1]) ? -1 : 1; mb.box(mx + o[0] * s * 2.2, 4.2, mz + o[1] * s * 2.2, 6, .3, 2.2, d[0], d[1], K.white, K.roof); mb.box(mx + o[0] * s * .12, .1, mz + o[1] * s * .12, 3, 3.3, .08, d[0], d[1], K.glassd); sign(mx + o[0] * s * 4.42, mz + o[1] * s * 4.42, [o[0] * s, o[1] * s], 3.2, 4.5, 5.3, 5); mb.box(mx + o[0] * s * 4.3, 4.45, mz + o[1] * s * 4.3, 3.3, .9, .08, d[0], d[1], K.white); }
    add(surface, mb, MAT.solid, { cast: 1, recv: 1, far: 1.4 }); solidPoly(M, H + 3); { const c = Q(0, 0, 1.3); solidBox(c[0], c[2], t[0], t[1], 15.5, 3.6, H); }
    /* forecourt: stone paving, bollards along the road, rows of motorbikes */
    flat(FL, sg.fore, .08, K.granite); { const p0 = M[0], G0 = (u, v) => [p0[0] + t[0] * u + f[0] * v, p0[1] + t[1] * u + f[1] * v];
      for (let u = -1; u <= 70; u += 2.6) { const q = G0(u, 14.2), b = S.get(q[0], q[1]); b.tube([q[0], 0, q[1]], [q[0], .85, q[1]], .11, K.steel, 8); b.tube([q[0], .85, q[1]], [q[0], .9, q[1]], .13, K.yel, 8); solidBox(q[0], q[1], 1, 0, .13, .13, 1); }
      for (const [u0, u1] of [[2, 21], [49, 68]]) for (let u = u0; u < u1; u += .95) { if (ngr() < .2) continue; const q = G0(u, 11.4), k = Math.floor(q[0] / 150) + ',' + Math.floor(q[1] / 150); if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push({ kind: 'moto', x: q[0], z: q[1], tx: -f[0], tz: -f[1], c: ngr(), ng: 1 }); }
      for (const u of [14, 56]) { const q = G0(u, 7), b = S.get(q[0], q[1]); b.box(q[0], 0, q[1], 4, .5, 1.1, t[0], t[1], K.granite2); b.box(q[0], .5, q[1], 3.8, .35, .9, t[0], t[1], K.hedge); solidBox(q[0], q[1], t[0], t[1], 4, 1.1, .9); }
      for (let i = 0; i < 3; i++) { const q = G0(29.5 + i * 2.2, 12.6), b = S.get(q[0], q[1]); b.tube([q[0], 0, q[1]], [q[0], 9, q[1]], .06, K.steel, 6); b.quad([q[0], 8.9, q[1]], [q[0] + t[0] * 1.5, 8.9, q[1] + t[1] * 1.5], [q[0] + t[0] * 1.5, 7.9, q[1] + t[1] * 1.5], [q[0], 7.9, q[1]], [K.orange, K.white, K.blue][i]); solidBox(q[0], q[1], 1, 0, .08, .08, 9); } }
    /* car park: tar, a small green with a hedge, cars beside the two long aisles, the board at the way in */
    flat(FL, sg.lot, .078, K.tar); flat(GR2, sg.green, .1, col('#6f9147')); { const R = [...sg.green, sg.green[0]]; for (let i = 0; i < 4; i++) { const a = R[i], c = R[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; S.get(mx, mz).box(mx, 0, mz, l / 2, .55, .35, d[0], d[1], K.hedge); solidBox(mx, mz, d[0], d[1], l / 2, .35, .65); } }
    let cars = 0; for (const r of NOG.drives.slice(-3, -1)) ngAlong(r.p, 2.9, (x, z, d) => { for (const s of [-1, 1]) { const px = x - d[1] * s * 5.3, pz = z + d[0] * s * 5.3; if (ngr() < .28 || !ngIn(sg.lot, px, pz) || NOG.dd(px, pz) < 1.9 || ngIn(sg.green, px, pz) || ngLine(px, pz, [...sg.green, sg.green[0]]) < 3) continue; const k = Math.floor(px / 150) + ',' + Math.floor(pz / 150); if (!SPOTS.has(k)) SPOTS.set(k, []); SPOTS.get(k).push({ kind: ngr() < .45 ? 'hatch' : 'car', x: px, z: pz, tx: -d[1] * s, tz: d[0] * s, c: ngr(), ng: 1 }); cars++; } }, 4); NOG.log.cars = cars;
    ngWall(S, [sg.lot[3], sg.lot[4], sg.lot[0]], NGW.rail(K.stone2, K.stone, K.iron), [], 2.6); board(1640.5, -2944.5, [.3, -.954], 1.5, 2.4, .5, 5);
  }

  /* ================= Shaheed Smarak ================= */
  { const m = NOG.sm, { a, n, P, T } = m, b = SS, WP = D.water.map(q => pts(q)).filter(p => { const e = ngBox(p); return e[0] < -30 && e[2] > -260 && e[1] < -3510 && e[3] > -3770; }), wet = (x, z) => WP.some(p => ngIn(p, x, z)), M = K.marble, M2 = K.marble2;
    flat(FL, m.esp, .08, K.path); flat(FL, m.fore, .082, K.granite); for (const L of m.lawn) flat(GR, L, .06, col('#6f9147'));
    /* the platform: three steps all round */
    for (let i = 0; i < 3; i++) S.get(T[0], T[1]).box(T[0], i * .25, T[1], 7.5 - i * .5, .25, 7.5 - i * .5, a[0], a[1], i & 1 ? M2 : M, i === 2 ? M : M2);
    /* the tower: lotus base, a slender white shaft with four fins and three bands, a bell and a bud on top */
    { const [x, z] = T; gpLathe(b, x, z, [[2.7, .75], [2.7, 1.5], [2.3, 1.7], [2.3, 2.5], [1.9, 2.9], [1.5, 3]], (j, i) => j === 3 ? i & 1 ? M : M2 : M2, 8, .39, 6.673);
      for (let i = 0; i < 8; i++) { const c = Math.cos(i * .7854), s = Math.sin(i * .7854); gpBall(b, [x + c * 2.55, 2.1, z + s * 2.55], [-s, c], .8, 1.15, .22, i & 1 ? K.pink : M, 8, 5); }
      gpLathe(b, x, z, [[1.5, 3], [1.28, 10], [1.08, 17], [.86, 24]], M, 12, 0, 6.2832, false, 0, true);
      for (let i = 0; i < 4; i++) { const an = i * 1.5708 + .7854, c = Math.cos(an), s = Math.sin(an), q = (r, y) => [x + c * r, y, z + s * r]; b.quad(q(1.4, 3), q(2.9, 3), q(1.15, 23), q(.85, 23), M2); b.quad(q(.85, 23), q(1.15, 23), q(2.9, 3), q(1.4, 3), M2); }
      for (const [y, r] of [[10, 1.28], [17, 1.08], [22.6, .9]]) gpLathe(b, x, z, [[r + .05, y - .25], [r + .35, y - .1], [r + .35, y + .1], [r + .05, y + .25]], K.gold, 12, 0, 6.2832, false, 0, true);
      gpLathe(b, x, z, [[.86, 24], [1.55, 24.7], [1.65, 25.1], [1.25, 25.4], [.6, 25.6]], M2, 12, 0, 6.2832, false, 0, true); gpBall(b, [x, 26.7, z], [1, 0], .85, 1.3, .85, M, 12, 8); S.get(x, z).tube([x, 27.8, z], [x, 29.4, z], .09, K.gold, 6, .02);
      solidPoly(ngRing(x, z, 2.8, 8), 30);
      /* two stone tablets facing the forecourt */
      for (const s of [-1, 1]) { const p = P(52 + s * 4.2, 14.6); S.get(p[0], p[1]).box(p[0], .75, p[1], 1.1, 1.3, .16, a[0], a[1], K.granite2, M2); S.get(p[0], p[1]).box(p[0] - n[0] * .17, 1, p[1] - n[1] * .17, .9, .85, .02, a[0], a[1], M2); solidBox(p[0], p[1], a[0], a[1], 1.1, .2, 2.2); } }
    /* flag mast on the forecourt, benches, a board at the way in, gate piers at the end of the drive */
    { const p = P(44, 9), g = S.get(p[0], p[1]); g.tube([p[0], 0, p[1]], [p[0], 14, p[1]], .09, K.steel, 8, .05); [K.orange, K.white, K.flagg].forEach((k, i) => g.quad([p[0], 13.8 - i * .5, p[1]], [p[0] + a[0] * 2.2, 13.8 - i * .5, p[1] + a[1] * 2.2], [p[0] + a[0] * 2.2, 13.3 - i * .5, p[1] + a[1] * 2.2], [p[0], 13.3 - i * .5, p[1]], k)); g.box(p[0], 0, p[1], .6, .5, .6, a[0], a[1], M2); solidBox(p[0], p[1], 1, 0, .6, .6, 3); }
    for (const [s, o, d] of [[20, 5.3, a], [33, 5.3, a], [70, 5.3, a], [81, 5.3, a], [42, 26, a], [62, 26, a]]) { const p = P(s, o); gpBenchAt(b, p[0], p[1], o > 20 ? [-a[0], -a[1]] : d); }
    for (const s of [-1, 1]) { const p = P(91.5, s * 5.6); gpPier(b, p[0], 0, p[1], n, .6, 3.6, M2, M); gpDome(b, p[0], 3.6, p[1], .62, M, 1, 16, K.gold); solidBox(p[0], p[1], a[0], a[1], .7, .7, 5); }
    { const p = P(84, -6.6); board(p[0], p[1], [a[0] * .9 + n[0] * .43, a[1] * .9 + n[1] * .43], 2.2, 1.3, .56, 6); }
    /* white railing on the town side of the esplanade and above the river; the river side stops where the map has water */
    ngWall(S, [P(0, -5.1), P(90, -5.1)], NGW.rail(M2, M, K.steel), [], 2.6);
    { const L = []; for (let s = 4; s <= 92; s += 4) { let o = 34; while (o > 27 && [0, 2.5, 5].some(e => wet(...P(s, o + e)))) o -= 1; L.push(o > 27 ? P(s, o) : null); } let run = []; for (const q of [...L, null]) { if (q) run.push(q); else { if (run.length > 1) { ngWall(S, run, NGW.rail(M2, M, K.steel), [], 2.6); gpStrip(PV, run.map(q => [q[0] - n[0] * 2, q[1] - n[1] * 2]), 3, .088, K.path, K.path2); } run = []; } } NOG.log.bank = L.filter(Boolean).length; }
    gpStrip(PV, [P(52, 4.6), P(52, 12.6)], 5, .09, M2, M); gpStrip(PV, [P(64.6, 13), P(64.6, 31)], 2.4, .088, K.path, K.path2); gpStrip(PV, [P(39.4, 13), P(39.4, 31)], 2.4, .088, K.path, K.path2);
  }

  for (const g of [GR, GR2, FL]) upward(g); add(surface, GR, CM.grass, { recv: 1 }); add(surface, GR2, cl(CM.grass, -3.2, -13), { recv: 1 }); add(surface, FL, cl(CM.sett, -1.5, -6), { recv: 1 });
  PV.each(b => add(surface, b, cl(CM.sett, -3, -12), { recv: 1 })); TR.each(b => add(surface, b, cl(CM.road, -3.6, -15), { recv: 1 })); S.each(b => add(surface, b, MAT.solid, { cast: 1, recv: 1, far: .75 }));
  const HFn = typeof HF !== 'undefined' ? HF : FONT, tx = canvas(1024, 2048, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; const row = (i, bg, ink, hi, en, f1 = 78, f2 = 60) => { const y = i * 128; g.fillStyle = bg; g.fillRect(0, y, 1024, 128); g.fillStyle = ink; if (hi && en) { g.font = `800 ${f1}px ${HFn}`; g.fillText(hi, 256, y + 66, 480); g.font = `700 ${f2}px ${FONT}`; g.fillText(en, 768, y + 68, 490); } else { g.font = `800 ${f1}px ${hi ? HFn : FONT}`; g.fillText(hi || en, 512, y + 68, 990); } };
    row(0, '#1d4f91', '#fff', 'सिकंदर बाग़', 'SIKANDAR BAGH'); row(1, '#235c3b', '#f6eed2', 'राष्ट्रीय वनस्पति अनुसंधान संस्थान', '', 76); row(2, '#235c3b', '#f6eed2', '', 'NATIONAL BOTANICAL RESEARCH INSTITUTE', 50); row(3, '#f3f0e6', '#1f4a2f', 'शाह नजफ़ इमामबाड़ा', 'SHAH NAJAF IMAMBARA', 70, 44);
    row(4, '#ffffff', '#c4161c', '', 'SAHARA GANJ', 112); row(5, '#1d4f91', '#fff', 'पार्किंग', 'PARKING', 84, 70); row(6, '#1d4f91', '#fff', 'शहीद स्मारक', 'SHAHEED SMARAK', 80, 56); row(7, '#235c3b', '#f6eed2', 'वनस्पति उद्यान', 'BOTANIC GARDEN', 78, 58); row(8, '#235c3b', '#f6eed2', 'कमल ताल', 'LOTUS POND'); row(9, '#235c3b', '#f6eed2', 'गुलाब वाटिका', 'ROSE GARDEN', 78, 56); row(10, '#235c3b', '#f6eed2', 'पौध घर', 'PLANT HOUSES', 78, 54); row(11, '#235c3b', '#f6eed2', 'काँच घर', 'CONSERVATORY', 78, 54); });
  add(surface, SG, new T3.MeshLambertMaterial({ map: tx, vertexColors: true, side: T3.DoubleSide }), { far: .7 }); ngS = s0;
}
/* trees: the garden is thick with them; rows of palms by the imambara's walk and before the mall; a few on the other lawns */
NOG.plant = (kinds, leafM, frondM) => {
  NOG.init(); const s0 = ngS; ngS = 7717; const C = new Map(), palm = Math.max(0, kinds.findIndex(k => k.palm)), put = (x, z, id) => { const k = Math.floor(x / 300) + ',' + Math.floor(z / 300); if (!C.has(k)) C.set(k, []); C.get(k).push([x, z, id]); };
  const scat = (p, n, ok, id) => { const b = ngBox(p); for (let i = 0; i < n; i++) { const x = b[0] + ngr() * (b[2] - b[0]), z = b[1] + ngr() * (b[3] - b[1]), r = ngr(); if (ngIn(p, x, z) && ok(x, z)) put(x, z, id(r)); } }, mix = r => r < .42 ? 0 : r < .72 ? 1 : r < .86 ? 2 : r < .95 ? 3 : palm;
  const nb = NOG.nb, R1 = [...nb.out, nb.out[0]], nj = NOG.nj, R2 = [...nj.park, nj.park[0]], sb = NOG.sb, R3 = [...sb.out, sb.out[0]], m = NOG.sm;
  scat(nb.out, 2800, (x, z) => ngLine(x, z, R1) > 7 && NOG.dd(x, z) > 3.6 && NOG.clear(x, z, 3) && !onRoad(x, z, 5) && !nb.open.some(q => ngIn(q, x, z) || ngLine(x, z, q) < 3) && !nb.walks.some(q => ngLine(x, z, q) < 2.6), mix);
  for (const L of [[[2010.5, -2908], [2007.5, -2935], [2012.5, -2965], [2016.5, -3006]], [[2052.5, -2908], [2050.5, -3006]]]) ngAlong(L, 9, (x, z) => { if (NOG.dd(x, z) > 3 && !ngIn(nb.court, x, z)) put(x, z, palm); }, 3);
  scat(nj.park, 420, (x, z) => ngLine(x, z, R2) > 5 && !ngIn(nj.rect, x, z) && !onRoad(x, z, 5) && ngLine(x, z, nj.road) > 8 && !ngIn(nj.court, x, z), mix);
  scat(sb.out, 90, (x, z) => ngLine(x, z, R3) > 5 && ngLine(x, z, NOG.sbPath) > 4 && NOG.clear(x, z, 2) && !onRoad(x, z, 5), r => r < .5 ? 0 : r < .8 ? 1 : 3);
  ngAlong(NOG.drives[0].p.concat(NOG.drives[1].p.slice(1, 6)), 11, (x, z, t) => { for (const s of [-1, 1]) { const px = x - t[1] * s * 7.6, pz = z + t[0] * s * 7.6; if (NOG.dd(px, pz) > 3 && NOG.clear(px, pz, 1) && ngIn(nb.out, px, pz)) put(px, pz, palm); } }, 26);
  for (let v = -3122; v < -3072; v += 8.2) for (const s of [-1, 1]) put(1609.7 + s * 5.2, v, palm); for (let i = 0; i < 9; i++) { put(1548 + i * 15, -3226, i & 1 ? 0 : 1); if (i < 4) { put(1553, -3200 + i * 28, 2); put(1672, -3200 + i * 28, 2); } }
  { const g = NOG.sg; for (const u of [4, 14, 24, 46, 56, 66]) put(g.p[0][0] + g.t[0] * u + g.f[0] * 8.6, g.p[0][1] + g.t[1] * u + g.f[1] * 8.6, palm); const c = [0, 1].map(i => g.green.reduce((s, q) => s + q[i], 0) / 4); put(c[0], c[1], 0); put(c[0] + 6, c[1] - 3, 3); put(c[0] - 6, c[1] + 3, 1); }
  for (const L of m.lawn) { const c = [0, 1].map(i => L.reduce((s, q) => s + q[i], 0) / 4); for (const q of L) put(q[0] + (c[0] - q[0]) * .22, q[1] + (c[1] - q[1]) * .22, 2); } for (const s of [-1, 1]) { const p = m.P(52 + s * 9.2, 20); put(p[0], p[1], palm); }
  for (let s = 6; s < 90; s += 12) { const p = m.P(s, -8.5); put(p[0], p[1], s % 24 ? 0 : 1); }
  ngS = s0; const h = hbS; hbS = 4409; let n = 0; for (const [k, L] of C) { const [i, j] = k.split(',').map(Number); hbPlant(kinds, leafM, frondM, L, [i * 300 + 150, j * 300 + 150], 230); n += L.length; } hbS = h; NOG.log.trees = n;
};
ROADSIDE.push({ name: 'north of Hazratganj', hide: NOG.hide, hit: NOG.hide, y: NOG.y, paved: NOG.paved, lamps: NOG.lamps, build: ngBuild, plant: NOG.plant });
if (window.LKOLD) LKOLD.places.push(['Sikandar Bagh', 2195, -2835], ['Botanical Garden', 2000, -2950], ['Botanical Garden', 2120, -3130], ['Shah Najaf Imambara', 1609, -3110], ['Sahara Ganj', 1580, -2815], ['Shaheed Smarak', -170, -3690]);

/* start places and the names on the screen */
addEventListener('load', () => { try { if (typeof OLDHI !== 'undefined') Object.assign(OLDHI, { 'Sikandar Bagh': 'सिकंदर बाग़', 'Botanical Garden': 'वनस्पति उद्यान', 'Shah Najaf Imambara': 'शाह नजफ़ इमामबाड़ा', 'Sahara Ganj': 'सहारा गंज', 'Shaheed Smarak': 'शहीद स्मारक' });
  if (typeof START === 'undefined' || START.some(q => q[0] === 'sikandar')) return; const s = document.getElementById('sStart'), g = s && ([...s.querySelectorAll('optgroup')].find(g => g.label === 'City') || s), sb = NOG.sb, m = NOG.sm, a = m.P(66, 0);
  for (const q of [['sikandar', 'Sikandar Bagh', sb.g[0] + sb.f[0] * 9, sb.g[1] + sb.f[1] * 9, ...sb.g], ['nbri', 'Botanical Garden (NBRI)', 1933.5, -2879.5, 1941.5, -2887], ['najaf', 'Shah Najaf Imambara', 1609.6, -3052, 1609.6, -3067], ['sahara', 'Sahara Ganj mall', 1530.5, -2810, 1544.4, -2813.5], ['smarak', 'Shaheed Smarak', a[0], a[1], ...m.T]]) { START.push(q); if (s && s.options.length) g.append(new Option(q[1], q[0])); } } catch (e) { console.error(e); } });
