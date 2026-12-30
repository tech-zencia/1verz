/* Lucknow Metro world: builds the real alignment, stations, city and train out of mapdata.js */
'use strict';
const D = window.LKO, T3 = THREE;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- alignment: s = metres from the airport end, n = metres to the right of a north-bound train ---------- */
const PN = D.line.length / 2, LEN = (PN - 1) * 10;
const ST = D.stations.map(([s, en, hi], i) => ({ s, en, hi, i }));
const ELEV = (() => {
  const k = [[0, -12], [215, -12], [760, 9.5], [10105, 9.5], [10660, -12.5], [12400, -12.5], [13000, -11], [13692, -11], [14170, 9], [14330, 9], [14640, 11.5], [LEN + 99, 11.5]];
  const raw = []; for (let i = 0, j = 0; i <= LEN / 5; i++) { while (k[j + 1][0] < i * 5) j++; raw.push(lerp(k[j][1], k[j + 1][1], (i * 5 - k[j][0]) / (k[j + 1][0] - k[j][0]))); }
  return raw.map((_, i) => { let t = 0, c = 0; for (let q = -7; q <= 7; q++) if (raw[i + q] !== undefined) { t += raw[i + q]; c++; } return t / c; });
})();
const elev = s => { const f = clamp(s / 5, 0, ELEV.length - 1.001), i = f | 0; return lerp(ELEV[i], ELEV[i + 1], f - i); };
const grade = s => (elev(s + 10) - elev(s - 10)) / 20;
/* half the distance between the tracks: close together on the viaduct, twin bores underground, spread around island platforms */
const UGS = ST.filter(q => elev(q.s) < 0);
const gap = s => { const b = 2.15 + .6 * smooth(13700, 14100, s), a = b + (3.6 - b) * smooth(-6.4, -9.8, elev(s)); let w = 0; for (const q of UGS) w = Math.max(w, smooth(178, 66, Math.abs(q.s - s))); return a + (6.55 - a) * w; };
const px = i => D.line[clamp(i, 0, PN - 1) * 2], pz = i => D.line[clamp(i, 0, PN - 1) * 2 + 1];
function at(s, n = 0, h = 0, out = {}) {            // Catmull-Rom position + unit tangent
  const f = clamp(s, 0, LEN - .01) / 10, i = f | 0, t = f - i, t2 = t * t, t3 = t2 * t;
  const c = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
  const e = (a, b, c, d) => .5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t2);
  let x = c(px(i - 1), px(i), px(i + 1), px(i + 2)), z = c(pz(i - 1), pz(i), pz(i + 1), pz(i + 2));
  let tx = e(px(i - 1), px(i), px(i + 1), px(i + 2)), tz = e(pz(i - 1), pz(i), pz(i + 1), pz(i + 2));
  const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  out.x = x - tz * n; out.z = z + tx * n; out.y = elev(s) + h; out.tx = tx; out.tz = tz; return out;
}
const LIMIT = (() => {                              // km/h, from the real curve radii
  const L = [];
  for (let i = 0; i < PN; i++) {
    const ax = px(i - 3), az = pz(i - 3), bx = px(i), bz = pz(i), cx = px(i + 3), cz = pz(i + 3);
    const cr = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
    const r = Math.hypot(bx - ax, bz - az) * Math.hypot(cx - bx, cz - bz) * Math.hypot(cx - ax, cz - az) / 2 / Math.max(cr, 1e-6);
    L.push(clamp(Math.floor(Math.sqrt(1.15 * r) * 3.6 / 5) * 5, 35, 80));
  }
  for (let i = 0; i < PN; i++) if (i < 8 || i > PN - 9) L[i] = 40;
  const M = L.map((_, i) => Math.min(...L.slice(Math.max(0, i - 4), i + 5)));
  for (let i = 0; i < PN;) { let j = i; while (j < PN && M[j] === M[i]) j++; if (j - i < 12) { const v = Math.min(M[i], M[i - 1] ?? 99, M[j] ?? 99); for (let q = i; q < j; q++) M[q] = v; } i = j; }
  return M;
})();
const limitAt = s => LIMIT[clamp(Math.round(s / 10), 0, PN - 1)];
const under = s => elev(s) < -5.6;
const stationAt = s => ST.find(q => Math.abs(q.s - s) < 75);

/* ---------- mesh builder: merges coloured quads ---------- */
const col = h => { const c = new T3.Color(h); return [c.r, c.g, c.b]; };
class B {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; this.nm = []; }
  quad(a, b, c, d, k, uv, nm) {
    const p = this.p, n = p.length / 3, r = k[0], g = k[1], l = k[2]; if (nm) this.nm.push([n, nm]);   /* written out flat: this runs for every wall in the city */
    p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); this.c.push(r, g, l, r, g, l, r, g, l, r, g, l);
    if (!uv) this.u.push(0, 0, 0, 0, 0, 0, 0, 0); else if (uv.length === 8) this.u.push(uv[0], uv[1], uv[2], uv[3], uv[4], uv[5], uv[6], uv[7]); else this.u.push(...uv);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  tri(a, b, c, k) { this.quad(a, b, c, c, k); }
  /* box from centre x,z / base y, half sizes along unit axis t and its right vector */
  box(x, y, z, hl, h, hw, tx, tz, k, top) {
    const rx = -tz, rz = tx, P = (a, b, c) => [x + tx * a * hl + rx * b * hw, y + (c ? h : 0), z + tz * a * hl + rz * b * hw];
    const A = P(-1, -1), Bb = P(1, -1), C = P(1, 1), E = P(-1, 1), a = P(-1, -1, 1), b = P(1, -1, 1), c = P(1, 1, 1), e = P(-1, 1, 1);
    const l = hl / 2, w = hw / 2, v = h / 4, L = [0, 0, l, 0, l, v, 0, v], W = [0, 0, w, 0, w, v, 0, v], F = [0, 0, l, 0, l, w, 0, w];
    this.quad(A, Bb, b, a, k, L); this.quad(Bb, C, c, b, k, W); this.quad(C, E, e, c, k, L); this.quad(E, A, a, e, k, W);
    this.quad(a, b, c, e, top || k, F); this.quad(E, C, Bb, A, k, F);
  }
  /* sweep a cross-section [[n,h],...] between s0 and s1 (n may depend on s) */
  sweep(s0, s1, sec, k, step = 5, abs) {
    let prev, ps = s0; for (let s = s0; ; s = Math.min(s + step, s1)) {
      const row = sec.map(q => { const v = typeof q === 'function' ? q(s) : q, w = at(s, v[0]); return [w.x, v[2] !== undefined ? v[2] : w.y + v[1], w.z]; });
      if (prev) for (let i = 0, v = 0; i < row.length - 1; i++) { const h = Math.hypot(row[i + 1][0] - row[i][0], row[i + 1][1] - row[i][1], row[i + 1][2] - row[i][2]) / 4, u0 = ps / 4, u1 = s / 4; this.quad(prev[i], row[i], row[i + 1], prev[i + 1], Array.isArray(k[0]) ? k[i] : k, [u0, v, u1, v, u1, v + h, u0, v + h]); v += h; }
      prev = row; ps = s; if (s >= s1) break;
    }
  }
  /* round bar from p to q, smooth shaded */
  tube(p, q, r, k, n = 6, r1 = r) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= L; const a = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], l = Math.hypot(...x); for (let i = 0; i < 3; i++) x[i] /= l; const y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]];
    const N = i => { const t = i / n * 6.28319, c = Math.cos(t), s = Math.sin(t); return [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s]; }, P = (o, v, r) => [o[0] + v[0] * r, o[1] + v[1] * r, o[2] + v[2] * r];
    for (let i = 0; i < n; i++) { const u = N(i), v = N(i + 1); this.quad(P(p, u, r), P(p, v, r), P(q, v, r1), P(q, u, r1), k, null, [u, v, v, u]); if (r > .05) { this.tri(p, P(p, u, r), P(p, v, r), k); this.tri(q, P(q, u, r1), P(q, v, r1), k); } }
  }
  mesh(mat) {
    if (!this.i.length) return null;
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); const N = g.attributes.normal; for (const [n, v] of this.nm) for (let q = 0; q < 4; q++) N.setXYZ(n + q, v[q][0], v[q][1], v[q][2]);
    const m = new T3.Mesh(g, mat); m.matrixAutoUpdate = false; return m;
  }
}

/* ---------- textures ---------- */
function canvas(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = T3.RepeatWrapping; return t;
}
/* Lucknow skyline, as on the orange murals of the real stations */
function skyline(g, w, h, base, ink) {
  g.fillStyle = ink; const u = h / 100;
  const dome = (x, y, r) => { g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.25, y - r * .8, x - r * .45, y - r * 1.05, x, y - r * 1.65); g.bezierCurveTo(x + r * .45, y - r * 1.05, x + r * 1.25, y - r * .8, x + r, y); g.fill(); g.fillRect(x - .5 * u, y - r * 2.1, u, r * .6); };
  const arch = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, y - b * .6); g.quadraticCurveTo(x - a, y - b * .85, x, y - b); g.quadraticCurveTo(x + a, y - b * .85, x + a, y - b * .6); g.lineTo(x + a, y); g.fill(); g.fillStyle = ink; };
  const minar = (x, H) => { g.fillRect(x - 2 * u, base - H, 4 * u, H); for (const f of [.35, .65, .95]) g.fillRect(x - 3.2 * u, base - H * f, 6.4 * u, 1.6 * u); dome(x, base - H, 3 * u); };
  const imambara = x => { g.fillRect(x - 45 * u, base - 24 * u, 90 * u, 24 * u); for (let i = -4; i <= 4; i++) { arch(x + i * 10 * u, base, 3.2 * u, 16 * u, g.bg); if (i % 2 === 0) dome(x + i * 10 * u, base - 24 * u, 3 * u); } g.fillRect(x - 17 * u, base - 32 * u, 34 * u, 10 * u); dome(x, base - 32 * u, 9 * u); minar(x - 48 * u, 46 * u); minar(x + 48 * u, 46 * u); };
  const rumi = x => { g.beginPath(); g.moveTo(x - 25 * u, base); g.lineTo(x - 25 * u, base - 26 * u); g.quadraticCurveTo(x - 24 * u, base - 48 * u, x, base - 56 * u); g.quadraticCurveTo(x + 24 * u, base - 48 * u, x + 25 * u, base - 26 * u); g.lineTo(x + 25 * u, base); g.fill(); arch(x, base, 16 * u, 43 * u, g.bg); arch(x, base, 0, 0, g.bg); for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; g.beginPath(); g.arc(x - Math.cos(a) * 24 * u, base - 29 * u - Math.sin(a) * 27 * u, 1.7 * u, 0, 7); g.fill(); } dome(x, base - 55 * u, 4 * u); minar(x - 31 * u, 34 * u); minar(x + 31 * u, 34 * u); };
  const clock = x => { g.fillRect(x - 5 * u, base - 62 * u, 10 * u, 62 * u); g.fillRect(x - 7 * u, base - 64 * u, 14 * u, 3 * u); g.fillStyle = g.bg; g.beginPath(); g.arc(x, base - 53 * u, 3.4 * u, 0, 7); g.fill(); g.fillStyle = ink; dome(x, base - 64 * u, 5 * u); };
  const charbagh = x => { g.fillRect(x - 42 * u, base - 18 * u, 84 * u, 18 * u); for (let i = -4; i <= 4; i++) { arch(x + i * 9 * u, base, 3 * u, 12 * u, g.bg); } for (const i of [-38, -20, 0, 20, 38]) { g.fillRect(x + (i - 4) * u, base - 25 * u, 8 * u, 9 * u); dome(x + i * u, base - 25 * u, 5 * u); } };
  const kinds = [imambara, rumi, clock, charbagh], ws = [122, 88, 34, 104]; let x = 20 * u, i = 0;
  while (x < w + 60 * u) { const k = i++ % 4; kinds[k](x + ws[k] * u / 2); x += ws[k] * u; }
  g.fillRect(0, base - 2 * u, w, h);
}
const MURAL = canvas(1024, 160, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#d93c17'); s.addColorStop(1, '#f0761f'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f7b52c'; g.beginPath(); g.arc(150, 70, 38, 0, 7); g.fill(); g.bg = '#e55a1c'; skyline(g, w, h, h - 8, '#f6c63d');
}, true);
const noise = (g, w, h, n, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? a : b},${Math.random() * .08})`; const r = Math.random() * 2 + .5; g.fillRect(Math.random() * w, Math.random() * h, r * (1 + Math.random()), r); } };
const CONC = canvas(256, 256, (g, w, h) => { g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, w, h); noise(g, w, h, 2600, '90,84,74', '255,255,255'); for (let i = 0; i < 9; i++) { const x = Math.random() * w, l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(70,64,54,.16)'); l.addColorStop(1, 'rgba(70,64,54,0)'); g.fillStyle = l; g.fillRect(x, 0, 3 + Math.random() * 12, h); } }, true);
const SEGM = canvas(384, 512, (g, w, h) => { g.fillStyle = '#eceae5'; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, '80,76,68', '255,255,255'); g.fillStyle = 'rgba(40,38,34,.75)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 96, 0, 2.5, h); for (let j = 0; j < 4; j++) { const y = (j * 128 + (i % 2) * 64) % h; g.fillRect(i * 96, y, 96, 2.5); for (const q of [24, 72]) { g.fillStyle = 'rgba(60,56,50,.55)'; g.fillRect(i * 96 + q - 5, y + 14, 10, 7); g.fillRect(i * 96 + q - 5, (y + 107) % h, 10, 7); g.fillStyle = 'rgba(40,38,34,.75)'; } } } }, true); SEGM.repeat.set(4 / 6, 4 / 8);
const roundel = (g, x, y, r) => { g.fillStyle = '#c41e2a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .68, 0, 7); g.fill(); };

/* ---------- materials ---------- */
const lam = o => new T3.MeshLambertMaterial(Object.assign({ vertexColors: true, side: T3.DoubleSide }, o));
const MAT = {
  solid: lam({}), train: new T3.MeshPhongMaterial({ vertexColors: true, side: T3.DoubleSide, shininess: 60, specular: 0x555555 }),
  glass: new T3.MeshPhongMaterial({ color: 0x223038, transparent: true, opacity: .42, shininess: 120, specular: 0xaaaaaa, side: T3.DoubleSide, depthWrite: false }),
  glow: new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide }),
  lamp: new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide }),
  facade: null,
  mural: lam({ map: MURAL }), conc: lam({ map: CONC }), bore: lam({ map: SEGM }), ground: lam({}), flat1: lam({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), flat2: lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), flat3: lam({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }),
};
const K = { conc: col('#b9b6ae'), conc2: col('#a3a097'), dark: col('#5d5c59'), bed: col('#8e8b84'), rail: col('#8a6f5c'), steel: col('#c9ccd0'), grey: col('#d3d5d6'), white: col('#f2f1ec'), red: col('#c41e2a'), org: col('#e55a1c'), yel: col('#f6c63d'), road: col('#55565a'), mark: col('#e8e6dc'), black: col('#1d1f22'), wire: col('#3b3b3b') };

/* ---------- world ---------- */
const scene = new T3.Scene(), world = new T3.Group(), surface = new T3.Group(), deep = new T3.Group();
scene.add(world); world.add(surface, deep);
const cells = [];                                   // {m, x, z, r} for distance culling
function add(group, b, mat, opt = {}) {
  const m = b.mesh(mat); if (!m) return; const c = m.geometry.boundingSphere;
  m.castShadow = !!opt.cast; m.receiveShadow = !!opt.recv; group.add(m); if (!opt.always) cells.push({ m, x: c.center.x, z: c.center.z, r: c.radius, far: opt.far || 1 }); return m;
}
const RAMPS = []; { let a = null; for (let s = 0; s <= LEN; s += 5) { const y = elev(s), open = y > -5.6 && y < .4; if (open && a === null) a = s; if (!open && a !== null) { RAMPS.push([a, s]); a = null; } } }
const inRamp = (x, z, pad = 8) => RAMPS.some(([a, b]) => { for (let s = a - 5; s <= b + 5; s += 5) { const p = at(s); if ((p.x - x) ** 2 + (p.z - z) ** 2 < pad * pad) return true; } return false; });

/* make every triangle of a flat builder face up */
function upward(b) { for (let i = 0; i < b.i.length; i += 3) { const [p, q, r] = [b.i[i] * 3, b.i[i + 1] * 3, b.i[i + 2] * 3], P = b.p; if ((P[q + 2] - P[p + 2]) * (P[r] - P[p]) - (P[q] - P[p]) * (P[r + 2] - P[p + 2]) < 0) { const t = b.i[i + 1]; b.i[i + 1] = b.i[i + 2]; b.i[i + 2] = t; } } }
const pts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
function poly(b, a, y, k) {
  const v = pts(a).map(p => new T3.Vector2(p[0], p[1])); if (T3.ShapeUtils.isClockWise(v)) v.reverse();
  for (const [i, j, l] of T3.ShapeUtils.triangulateShape(v, [])) b.tri([v[i].x, y, v[i].y], [v[l].x, y, v[l].y], [v[j].x, y, v[j].y], k);
}
class Grid { constructor(sz) { this.sz = sz; this.m = new Map(); } get(x, z) { const k = Math.floor(x / this.sz) + ',' + Math.floor(z / this.sz); let b = this.m.get(k); if (!b) this.m.set(k, b = new B()); return b; } each(f) { for (const b of this.m.values()) f(b); } }
function ribbon(grid, p, w, y, k, dash) {
  for (let i = 0, acc = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .1) continue; const tx = (bx - ax) / L, tz = (bz - az) / L, n = Math.max(1, Math.ceil(L / (dash || 40)));
    for (let q = 0; q < n; q++) {
      if (dash && (acc++ & 1)) continue; const e = dash ? 0 : w * .12, a = q / n * L - e, c = (q + 1) / n * L + e, h = w / 2, mx = ax + tx * (a + c) / 2, mz = az + tz * (a + c) / 2; if (inRampFast(mx, mz)) continue;
      grid.get(mx, mz).quad([ax + tx * a + tz * h, y, az + tz * a - tx * h], [ax + tx * a - tz * h, y, az + tz * a + tx * h], [ax + tx * c - tz * h, y, az + tz * c + tx * h], [ax + tx * c + tz * h, y, az + tz * c - tx * h], k);
    }
  }
}
const rampBox = RAMPS.map(([a, b]) => { const p = at((a + b) / 2); return [p.x, p.z, (b - a) / 2 + 30]; });
const inRampFast = (x, z) => rampBox.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r) && inRamp(x, z, 13);
const nearLine = new Map(); for (let i = 0; i < PN; i += 4) { const k = Math.floor(px(i) / 400) + ',' + Math.floor(pz(i) / 400); nearLine.set(k, 1); }
const close = (x, z, r = 3) => { const a = Math.floor(x / 400), b = Math.floor(z / 400); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (nearLine.has((a + i) + ',' + (b + j))) return true; return false; };
const ROADS = [];
const shift = (p, o) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * o, q[1] + (b[0] - a[0]) / l * o]; });

const WALLS = ['#e9dcc3', '#dcc4a4', '#e6e1d6', '#d6b795', '#cfd6d2', '#e3cfa8', '#d9a98a', '#c9d3de', '#efe6cf', '#b9c7b0', '#d8d2c9', '#e0b27e'].map(col);
function dome(b, x, y, z, r, k) {
  const N = 12, prof = [[1, 0], [1.08, .35], [.95, .8], [.55, 1.2], [.12, 1.5], [.05, 2], [0, 2.1]];
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const p = (q, a) => [x + Math.cos(a) * q[0] * r, y + q[1] * r, z + Math.sin(a) * q[0] * r], a = i / N * 6.2832, c = (i + 1) / N * 6.2832; b.quad(p(prof[j], c), p(prof[j], a), p(prof[j + 1], a), p(prof[j + 1], c), k); }
}
/* ---------- track, viaduct, tunnel ---------- */
const BR = 2.95, BH = 2.15;                          // bore radius and centre height above the rail
/* flat wall across [n0,n1]x[h0,h1] on side t with a round hole for the bore */
function portalWall(b, s, t, n0, n1, h0, h1, k) {
  const g = gap(s), P = (n, h) => { const p = at(s, t * n, h); return [p.x, p.y, p.z]; }, N = 28, C = i => { const a = i / N * 6.28319; return [clamp(g + Math.cos(a) * BR, n0, n1), clamp(BH + Math.sin(a) * BR, h0, h1)]; }, E = i => { const a = i / N * 6.28319, c = Math.cos(a), q = Math.sin(a), f = Math.min(c > 0 ? (n1 - g) / c : c < 0 ? (n0 - g) / c : 1e9, q > 0 ? (h1 - BH) / q : q < 0 ? (h0 - BH) / q : 1e9); return [g + c * f, BH + q * f]; };
  for (let i = 0; i < N; i++) b.quad(P(...C(i)), P(...C(i + 1)), P(...E(i + 1)), P(...E(i)), k);
  for (const [n, h] of [[n0, h0], [n1, h0], [n1, h1], [n0, h1]]) { let bi = 0, bd = 1e9; for (let i = 0; i < N; i++) { const e = E(i), q = E(i + 1); if (Math.abs(e[0] - q[0]) > .01 && Math.abs(e[1] - q[1]) > .01) { const d = Math.hypot((e[0] + q[0]) / 2 - n, (e[1] + q[1]) / 2 - h); if (d < bd) { bd = d; bi = i; } } } if (bd < 2) b.tri(P(...E(bi)), P(...E(bi + 1)), P(n, h), k); }
}
/* one pillar stands ten metres short of its place, clear of the Polytechnic flyover */
const pierS = s => typeof MEDIAN !== 'undefined' && MEDIAN.piers.has(s) ? MEDIAN.piers.get(s) : s === 21756 ? 21746 : s;   /* median.js slides pillars out of crossings */
function buildTrack() {
  for (let c = 0; c < LEN; c += 300) {
    const e = Math.min(LEN, c + 300), mid = (c + e) / 2, G = under(mid) ? deep : surface, b = new B(), l = new B(), w = new B(), bo = new B();
    for (const t of [-1, 1]) for (const o of [-.72, .72]) b.sweep(c, e, [s => [t * gap(s) + o - .04, -.16], s => [t * gap(s) + o - .04, 0], s => [t * gap(s) + o + .04, 0], s => [t * gap(s) + o + .04, -.16]], [K.rail, K.steel, K.rail]);
    for (const t of [-1, 1]) b.sweep(c, e, [s => [t * gap(s) - 1.2, -.36], s => [t * gap(s) - 1.2, -.17], s => [t * gap(s) + 1.2, -.17], s => [t * gap(s) + 1.2, -.36]], K.bed);
    for (let s = c; s < e; s += 1.5) for (const t of [-1, 1]) { const p = at(s, t * gap(s)); b.box(p.x, p.y - .17, p.z, .11, .05, 1.05, p.tx, p.tz, K.dark); }
    /* split chunk by structure type */
    const kind = s => { const y = elev(s); return y > 4.4 ? 'via' : y > .4 ? 'wall' : y > -5.6 ? 'cut' : 'tun'; };
    for (let a = c; a < e;) {
      const k = kind(a + 2.5); let z = a; while (z < e && kind(z + 2.5) === k) z += 5; z = Math.min(z, e); const st = s => gap(s) + 2.45;
      if (k === 'via' || k === 'wall') {
        const par = [K.conc, K.conc2, K.conc];
        for (const t of [-1, 1]) b.sweep(a, z, [s => [t * st(s), -.36], s => [t * st(s), .75], s => [t * (st(s) + .22), .75], s => [t * (st(s) + .22), -.62]], par);
        b.sweep(a, z, [s => [-st(s), -.36], s => [st(s), -.36]], K.bed);
        if (k === 'via') b.sweep(a, z, [s => [-st(s) - .22, -.62], s => [-2.1, -1.0], s => [-1.6, -2.5], s => [1.6, -2.5], s => [2.1, -1.0], s => [st(s) + .22, -.62]], [K.conc2, K.conc, K.conc2, K.conc, K.conc2]);
        else for (const t of [-1, 1]) b.sweep(a, z, [s => [t * (st(s) + .22), -.5], s => [t * (st(s) + .22), 0, 0]], K.conc);
      }
      if (k === 'cut') {
        b.sweep(a, z, [s => [-st(s) - .3, 0, 1.1], s => [-st(s) - .3, -.36], s => [st(s) + .3, -.36], s => [st(s) + .3, 0, 1.1]], [K.conc, K.bed, K.conc]);
        for (const t of [-1, 1]) b.sweep(a, z, [s => [t * (st(s) + .3), 0, 1.1], s => [t * (st(s) + .75), 0, 1.1], s => [t * (st(s) + .75), 0, 0]], K.conc2);
      }
      if (k === 'tun') {
        const box = q => UGS.some(n => Math.abs(q - n.s) < 60), tb = [K.conc2, K.conc2, K.conc, K.conc2, K.conc2, K.bed];
        const cuts = [a, z]; for (let q = a; q < z; q += 5) cuts.push(q); for (const n of UGS) for (const e of [n.s - 60, n.s + 60]) if (e > a && e < z) cuts.push(e); cuts.sort((x, y) => x - y);
        for (let i = 0; i < cuts.length - 1; i++) {
          const q = cuts[i], q2 = cuts[i + 1], m = (q + q2) / 2; if (q2 - q < .01 || box(m)) continue;
          if (gap(m) < 3.2) b.sweep(q, q2, [s => [-st(s) - .3, -.36], s => [-st(s) - .3, 4.9], s => [-st(s) + .3, 5.3], s => [st(s) - .3, 5.3], s => [st(s) + .3, 4.9], s => [st(s) + .3, -.36], s => [-st(s) - .3, -.36]], tb);
          else for (const t of [-1, 1]) {
            const C = []; for (let i = 0; i <= 16; i++) { const A = -1.017 + i / 16 * 5.176; C.push(s => [t * gap(s) + Math.cos(A) * BR, BH + Math.sin(A) * BR]); }
            bo.sweep(q, q2, C, K.conc, 5); b.sweep(q, q2, [s => [t * gap(s) - 1.6, -.36], s => [t * gap(s) + 1.6, -.36]], K.bed);
            b.sweep(q, q2, [s => [t * (gap(s) + 1.62), -.36], s => [t * (gap(s) + 1.62), .95], s => [t * (gap(s) + 2.7), .95]], K.conc2);
            for (const h of [1.7, 1.9, 2.1, 2.3]) b.sweep(q, q2, [s => [t * (gap(s) - BR + .1), h - .04], s => [t * (gap(s) - BR + .17), h], s => [t * (gap(s) - BR + .1), h + .04]], K.black);
            const p = at(m, t * (gap(m) + BR - .22), 1.95); b.box(p.x, p.y, p.z, (q2 - q) / 2, .04, .02, p.tx, p.tz, K.steel); const e = at(q, t * (gap(q) - BR + .12), 1.55); b.box(e.x, e.y, e.z, .03, .95, .05, e.tx, e.tz, K.steel);
          }
          if (gap(m) >= 3.2 && (gap(m - 5) < 3.2 || gap(m + 5) < 3.2)) { const e = gap(m - 5) < 3.2 ? q : q2; for (const t of [-1, 1]) portalWall(b, e, t, 0, gap(e) + 3.1, -.4, 5.6, K.conc2); }
        }
        for (let s = Math.ceil(a / 12) * 12; s < z; s += 12) if (!box(s)) for (const t of [-1, 1]) { const wd = gap(s) < 3.2, p = at(s, t * (wd ? st(s) + .2 : gap(s) + BR * .84), wd ? 3 : BH + BR * .5); l.box(p.x, p.y, p.z, .62, .13, .07, p.tx, p.tz, col('#fff1cf')); }
      }
      a = z;
    }
    /* piers: skip where they would land on a cross street is not modelled; the real line uses ~28 m spans */
    for (let s = Math.ceil(c / 28) * 28; s < e; s += 28) if (elev(s) > 4.4 && !ST.some(n => Math.abs(n.s - s) < 49)) { const p = at(pierS(s)); const q = p.y - 3.7; b.tube([p.x, 0, p.z], [p.x, q + .1, p.z], 1, K.conc, 14); const V = (l, y, w) => [p.x + p.tx * l - p.tz * w, q + y, p.z + p.tz * l + p.tx * w], c = [[1.05, 0], [3.3, .95], [3.3, 1.2], [-3.3, 1.2], [-3.3, .95], [-1.05, 0]]; for (let i = 0; i < 6; i++) { const [w, y] = c[i], [e, f] = c[(i + 1) % 6]; b.quad(V(1.05, y, w), V(-1.05, y, w), V(-1.05, f, e), V(1.05, f, e), K.conc2, [0, 0, .5, 0, .5, .5, 0, .5]); } for (const l of [1.05, -1.05]) for (const s of [1, -1]) { const F = [V(l, 0, 0), V(l, 0, s * 1.05), V(l, .95, s * 3.3), V(l, 1.2, s * 3.3)], T = V(l, 1.2, 0); if (l * s < 0) { b.quad(F[0], F[1], F[2], T, K.conc2, [0, 0, .5, 0, 1, .3, 0, .3]); b.tri(F[2], F[3], T, K.conc2); } else { b.quad(T, F[2], F[1], F[0], K.conc2, [0, .3, 1, .3, .5, 0, 0, 0]); b.tri(T, F[3], F[2], K.conc2); } } }
    /* 25 kV overhead line */
    const wh = s => under(s) ? 4.75 : 5.25;
    for (const t of [-1, 1]) { w.sweep(c, e, [s => [t * gap(s) - .02, wh(s)], s => [t * gap(s) + .02, wh(s) + .04]], K.wire, 10); if (!under(mid)) w.sweep(c, e, [s => [t * gap(s) - .02, wh(s) + .55 + .6 * Math.abs(((s % 50) / 50) * 2 - 1)], s => [t * gap(s) + .02, wh(s) + .6 + .6 * Math.abs(((s % 50) / 50) * 2 - 1)]], K.wire, 10); }
    for (let s = Math.ceil(c / 50) * 50; s < e; s += 50) if (elev(s) > -3.5) { const q = stationAt(s); if (q && Math.abs(q.s - s) < 62) continue; const p = at(s); b.box(p.x, p.y - .3, p.z, .1, 7.3, .1, p.tx, p.tz, K.steel); b.box(p.x, p.y + 6.35, p.z, .05, .08, gap(s) + .3, p.tx, p.tz, K.steel); b.box(p.x, p.y + 5.35, p.z, .04, .05, gap(s) + .1, p.tx, p.tz, K.steel); }
    add(G, b, MAT.conc, { cast: !under(mid), recv: 1 }); add(G, bo, MAT.bore); add(G, l, MAT.lamp); add(G, w, MAT.solid, { far: .5 });
  }
  /* portals */
  for (const [a, z] of RAMPS) for (const s of [a, z]) if (elev(s) < -4) { const b = new B(), p = at(s), w = gap(s) + 3.2; b.box(p.x, p.y + 4.9, p.z, .5, 1.6 - (p.y + 4.9), w, p.tx, p.tz, K.conc); for (const t of [-1, 1]) { const q = at(s, t * (gap(s) + 2.75)); b.box(q.x, q.y - .3, q.z, .5, 5.4, .45, p.tx, p.tz, K.conc); } add(surface, b, MAT.solid); }
}

/* is a point inside (or right beside) a building?  used to keep the outside cameras in the open */
const SOLID = new Map(); { const put = (x, z, r, h) => { const k = Math.floor(x / 60) + ',' + Math.floor(z / 60); if (!SOLID.has(k)) SOLID.set(k, []); SOLID.get(k).push([x, z, r, h]); }; for (let i = 0; i < D.gen.length; i += 7) put(D.gen[i], D.gen[i + 1], Math.hypot(D.gen[i + 2], D.gen[i + 3]) / 2 + 1.5, D.gen[i + 4] * 3.3 + 3); for (const [a, h] of D.blds) { const p = pts(a), x = p.reduce((q, w) => q + w[0], 0) / p.length, z = p.reduce((q, w) => q + w[1], 0) / p.length; put(x, z, Math.min(50, Math.max(...p.map(q => Math.hypot(q[0] - x, q[1] - z)))) + 1, h + 3); } }
function blocked(x, y, z) { const a = Math.floor(x / 60), b = Math.floor(z / 60); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of SOLID.get((a + i) + ',' + (b + j)) || []) if (y < q[3] && (q[0] - x) ** 2 + (q[1] - z) ** 2 < q[2] * q[2]) return true; return false; }

/* ---------- sky, light, time of day ---------- */
const SKIES = {
  morning: { name: 'Morning', top: '#5f9fd0', hor: '#f3dcb6', sun: '#ffe2b0', si: 2.1, hemi: 1.5, fog: 1500, el: 22, az: 100, night: 0 },
  noon: { name: 'Afternoon', top: '#3f86c6', hor: '#cfe0e6', sun: '#fff6e2', si: 2.4, hemi: 1.8, fog: 1900, el: 58, az: 200, night: 0 },
  sunset: { name: 'Sunset', top: '#54568c', hor: '#f49a55', sun: '#ff9c55', si: 1.9, hemi: 1.05, fog: 1500, el: 9, az: 268, night: .45 },
  night: { name: 'Night', top: '#0a1024', hor: '#33304a', sun: '#8fa6dd', si: .35, hemi: .42, fog: 1200, el: 50, az: 140, night: 1 },
  fog: { name: 'Winter fog', top: '#c4c9ca', hor: '#cdd1d0', sun: '#fff4e0', si: .5, hemi: 1.75, fog: 170, el: 25, az: 120, night: .3 },
};
const sun = new T3.DirectionalLight(0xffffff, 2), hemi = new T3.HemisphereLight(0xffffff, 0x8a7f6a, 1.5), beam = new T3.SpotLight(0xfff2d8, 0, 190, .42, .6, .9);
scene.add(sun, sun.target, hemi, beam, beam.target); sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 700 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4;
const skyMat = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T3.Color() }, hor: { value: new T3.Color() }, sd: { value: new T3.Vector3() }, sc: { value: new T3.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 top,hor,sd,sc;void main(){vec3 v=normalize(d);float h=clamp(v.y,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(v,sd),0.);c+=sc*(pow(s,900.)*1.4+pow(s,24.)*.22);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
const sky = new T3.Mesh(new T3.SphereGeometry(3000, 24, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky); scene.fog = new T3.Fog(0xffffff, 100, 1500);
let SKY = SKIES.morning; const sunDir = new T3.Vector3();
function setSky(k) {
  SKY = SKIES[k]; const e = SKY.el * Math.PI / 180, a = SKY.az * Math.PI / 180; sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  skyMat.uniforms.top.value.set(SKY.top); skyMat.uniforms.hor.value.set(SKY.hor); skyMat.uniforms.sd.value.copy(sunDir); skyMat.uniforms.sc.value.set(SKY.sun).multiplyScalar(k === 'fog' ? .15 : 1); sun.color.set(SKY.sun); if (MAT.facade) MAT.facade.emissiveIntensity = SKY.night * .9; cityNight(SKY.night); MAT.win.emissiveIntensity = SKY.night * .9; stationNight(SKY.night);
}
/* blend daylight against tunnel darkness; u = 0 surface … 1 deep */
const cFog = new T3.Color(), cDeep = new T3.Color('#17150f');
function lightFor(u, lit, focus) {
  cFog.set(SKY.hor).lerp(cDeep, u); scene.fog.color.copy(cFog); scene.fog.near = lerp(SKY.fog * .12, 25, u); scene.fog.far = lerp(SKY.fog * farK(), 330, u); sun.intensity = SKY.si * (1 - u); hemi.intensity = lerp(SKY.hemi, lerp(.5, 1.7, lit), u);
  hemi.color.set(u > .5 ? 0xfffaf0 : SKY.night > .9 ? 0xa9b4e0 : 0xffffff); beam.intensity = Math.max(u * 60 * (1 - .9 * lit), SKY.night * 70); sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 320); sky.visible = u < .98; surface.visible = u < .98; 
}
const farK = () => $('sGfx').value === '0' ? .55 : 1;                 // Light graphics draw a shorter distance
let cullX = 1e9, cullZ = 0; function cull(x, z, force) { if (!force && Math.hypot(x - cullX, z - cullZ) < 20) return; cullX = x; cullZ = z; const R = Math.min(SKY.fog * 1.02, 1700) * farK(); for (const c of cells) c.m.visible = Math.hypot(c.x - x, c.z - z) - c.r < Math.max(R * c.far, 260); }
