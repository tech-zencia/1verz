/* The train, its passengers and the reflective materials. Shapes and colours follow photos of the real Lucknow Metro stock. */
'use strict';
const std = o => new T3.MeshStandardMaterial(Object.assign({ vertexColors: true, side: T3.DoubleSide }, o));
/* emissive that respects vertex colour, so lit interiors keep their colours at night */
const lit = (m, v) => { m.emissive = new T3.Color(v, v, v * .96); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;'); }; return m; };
const BRUSH = canvas(256, 256, (g, w, h) => { g.fillStyle = '#f4f5f6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '80,86,92' : '255,255,255'},${Math.random() * .1})`; g.fillRect(0, Math.random() * h, w, Math.random() * 1.6); } }, true);
const MT = {
  steel: std({ map: BRUSH, metalness: .72, roughness: .4 }), paint: std({ metalness: .15, roughness: .26 }), gloss: std({ metalness: .3, roughness: .1 }), dull: std({ metalness: .2, roughness: .75 }),
  glass: new T3.MeshStandardMaterial({ color: 0x0c1418, transparent: true, opacity: .5, roughness: .04, metalness: .35, side: T3.DoubleSide, depthWrite: false }),
  inn: lit(std({ roughness: .55, metalness: 0, envMapIntensity: .3, color: 0xc4c4c2 }), .3), innSteel: lit(std({ roughness: .28, metalness: .65, envMapIntensity: .7, color: 0xc8cbce }), .1), glow: MAT.glow,
};

/* ---------- reflections: a small picture of the surroundings, outside and underground ---------- */
const ENV = { out: {}, deep: null, gen: null };
function envFor(ren, key) {
  ENV.gen = ENV.gen || new T3.PMREMGenerator(ren); const box = (s, x, y, z, a, b, c, k) => { const m = new T3.Mesh(new T3.BoxGeometry(a, b, c), new T3.MeshBasicMaterial({ color: k, side: T3.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  if (!ENV.deep) { const s = new T3.Scene(); s.background = new T3.Color(0x24211d); box(s, 0, -3, 0, 60, .2, 60, 0x6b665f); box(s, 0, 7, 0, 60, .2, 60, 0x8c8a85); for (let i = -4; i <= 4; i++) box(s, i * 5, 6.4, 0, .5, .1, 44, new T3.Color(5, 4.8, 4.4)); for (const x of [-22, 22]) box(s, x, 2, 0, .2, 10, 60, 0x9a9894); ENV.deep = ENV.gen.fromScene(s, .02).texture; }
  if (!ENV.out[key]) { const s = new T3.Scene(), m = new T3.Mesh(new T3.SphereGeometry(100, 24, 16), skyMat.clone()); m.material.uniforms = skyMat.uniforms; s.add(m); const gk = new T3.Color('#8f8873').multiplyScalar(key === 'night' ? .12 : key === 'sunset' ? .55 : .9); box(s, 0, -4, 0, 190, .2, 190, gk); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, h = 4 + (i * 7 % 11); box(s, Math.cos(a) * 60, h / 2 - 4, Math.sin(a) * 60, 9, h, 9, new T3.Color(WALLS[i % 12][0], WALLS[i % 12][1], WALLS[i % 12][2]).multiplyScalar(key === 'night' ? .1 : .7)); } ENV.out[key] = ENV.gen.fromScene(s, .01).texture; }
  ENV.key = key;
}
const envUse = u => { const t = u > .5 ? ENV.deep : ENV.out[ENV.key]; if (t && scene.environment !== t) scene.environment = t; };

/* ---------- face of the train, painted ---------- */
const FY0 = .95, FY1 = 3.74, FW = 1024, FH = 512, 
/* a = -1..1 round the nose; ARC turns it into true distance along the skin so painted text is not stretched */
  ARC = (() => { const N = 4000, L = [0]; let px, pz; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2, x = 1.9 * Math.pow(Math.abs(Math.cos(t)), .6), z = 1.485 * Math.pow(Math.sin(t), .6); if (i) L.push(L[i - 1] + Math.hypot(x - px, z - pz)); px = x; pz = z; } return L.map(v => v / L[N]); })(),
  arcOf = a => Math.sign(a) * ARC[Math.round(Math.abs(a) * 4000)], arcInv = u => { const v = Math.abs(u); let i = 0, j = 4000; while (i < j) { const m = (i + j) >> 1; if (ARC[m] < v) i = m + 1; else j = m; } return Math.sign(u) * i / 4000; }, fx = a => (arcOf(clamp(a, -1, 1)) + 1) / 2 * FW, fy = y => (FY1 - y) / (FY1 - FY0) * FH;
function facePaint(mode, dest) {                      // mode: 'col' paint, 'front' / 'tail' = light that it gives off
  return canvas(FW, FH, g => {
    const P = (l, k) => { g.beginPath(); l.forEach((q, i) => q.length === 2 ? (i ? g.lineTo(fx(q[0]), fy(q[1])) : g.moveTo(fx(q[0]), fy(q[1]))) : g.bezierCurveTo(fx(q[0]), fy(q[1]), fx(q[2]), fy(q[3]), fx(q[4]), fy(q[5]))); g.closePath(); if (k) { g.fillStyle = k; g.fill(); } };
    const both = f => { f(1); f(-1); }, em = mode !== 'col'; g.fillStyle = em ? '#000' : '#c5141f'; g.fillRect(0, 0, FW, FH);
    if (!em) {
      const s = g.createLinearGradient(0, fy(1.7), 0, FH); s.addColorStop(0, 'rgba(110,0,10,0)'); s.addColorStop(1, 'rgba(80,0,8,.55)'); g.fillStyle = s; g.fillRect(0, 0, FW, FH);
      both(m => { P([[m * 1, 3.12], [m * .84, 3.08], [m * .8, 2.6], [m * .76, 1.95], [m * .7, 1.5], [m * 1, 1.3]], '#15171a'); P([[m * 1, 1.62], [m * .8, 1.6], [m * .7, 1.3], [m * .66, .95], [m * 1, .95]], '#b4b8bb'); P([[m * .97, 2.95], [m * .87, 2.92], [m * .86, 1.95], [m * .97, 1.95]], '#2c363d'); });
      const w = g.createLinearGradient(0, 0, 0, fy(1.4)); w.addColorStop(0, '#0b0c0e'); w.addColorStop(.35, '#15191d'); w.addColorStop(.7, '#232b31'); w.addColorStop(1, '#0e1012');
      P([[-.62, 3.74], [.62, 3.74], [.62, 3.4, .565, 3.2, .55, 2.9], [.53, 2.5, .53, 2.3, .5, 2.05], [.44, 1.62, .3, 1.44, .12, 1.42], [-.12, 1.42], [-.3, 1.44, -.44, 1.62, -.5, 2.05], [-.53, 2.3, -.53, 2.5, -.55, 2.9], [-.565, 3.2, -.62, 3.4, -.62, 3.74]], w); g.lineWidth = 5; g.strokeStyle = '#070808'; g.stroke();
      g.lineWidth = 2.5; g.strokeStyle = '#050606'; both(m => { g.beginPath(); g.moveTo(fx(m * .27), fy(3.1)); g.lineTo(fx(m * .25), fy(1.48)); g.stroke(); });
      P([[-.24, 3.0], [-.05, 3.0], [-.13, 1.6], [-.23, 1.6]], 'rgba(150,175,190,.13)'); P([[.3, 2.95], [.36, 2.95], [.31, 1.9], [.27, 1.9]], 'rgba(150,175,190,.1)');
      g.strokeStyle = '#08090a'; g.lineWidth = 4; g.beginPath(); g.moveTo(fx(.1), fy(1.5)); g.lineTo(fx(.2), fy(2.6)); g.stroke();
      g.strokeStyle = '#c5141f'; g.lineWidth = 4; g.beginPath(); g.arc(fx(0), fy(1.68), 11, Math.PI, 0); g.lineTo(fx(0) + 11, fy(1.56)); g.moveTo(fx(0) - 11, fy(1.68)); g.lineTo(fx(0) - 11, fy(1.56)); g.stroke();
      g.strokeStyle = 'rgba(30,0,4,.8)'; g.lineWidth = 3; both(m => { g.beginPath(); g.moveTo(fx(m * .2), fy(1.4)); g.lineTo(fx(m * .2), fy(.95)); g.stroke(); });
      both(m => P([[m * .3, 1.13], [m * .42, 1.36, m * .56, 1.5, m * .73, 1.74], [m * .75, 1.5, m * .71, 1.3, m * .62, 1.12], [m * .5, 1.04, m * .4, 1.06, m * .3, 1.13]], '#0c0d0f'));
    }
    const lamp = mode === 'col' ? '#e9edf0' : mode === 'front' ? '#fff6e2' : '#ff1c10';
    both(m => { P([[m * .37, 1.17], [m * .48, 1.36, m * .56, 1.44, m * .66, 1.56], [m * .67, 1.36, m * .62, 1.24, m * .56, 1.16], [m * .48, 1.1, m * .42, 1.12, m * .37, 1.17]], em && mode === 'front' ? '#8d877a' : em ? '#5a0503' : '#7d868c'); g.fillStyle = lamp; g.beginPath(); g.ellipse(fx(m * .55), fy(1.28), 21, 25, 0, 0, 7); g.fill(); });
    g.fillStyle = em ? '#1a0b00' : '#0a0705'; g.fillRect(fx(-.28), fy(3.46), fx(.28) - fx(-.28), fy(3.22) - fy(3.46)); if (em) { g.fillStyle = '#ffab2e'; g.font = '800 42px "Mukta","Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dest, FW / 2, fy(3.33), 320); }
  });
}
const FACE = (() => { const map = facePaint('col'), mk = (m, d) => new T3.MeshStandardMaterial({ map, emissiveMap: facePaint(m, d), emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .16, metalness: .12, side: T3.DoubleSide }); return { front: { 1: mk('front', 'MUNSHI PULIA'), '-1': mk('front', 'CCS AIRPORT') }, tail: { 1: mk('tail', 'MUNSHI PULIA'), '-1': mk('tail', 'CCS AIRPORT') } }; })();
function faceGeo(x1, dir) {                          // smooth shell: super-ellipse in plan, raked windscreen in profile
  const NA = 56, NV = 30, p = [], uv = [], ix = []; const D = y => y < 1.75 ? 1.95 - .1 * ((1.75 - y) / .8) ** 2 : lerp(1.95, .62, Math.pow((y - 1.75) / 1.99, 1.55)), Wd = y => y < 3.1 ? 1.485 : lerp(1.485, 1.08, Math.pow((y - 3.1) / .64, 1.8)), e = .6;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NA; i++) { const a = arcInv(-1 + 2 * i / NA), y = lerp(FY0, FY1, j / NV), t = a * Math.PI / 2, z = Math.sign(a) * Math.pow(Math.abs(Math.sin(t)), e) * Wd(y), x = x1 + D(y) * Math.pow(Math.abs(Math.cos(t)), e); p.push(dir * x, y, dir * z); uv.push(1 - i / NA, j / NV); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) { const q = j * (NA + 1) + i; ix.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); }
  const c = p.length / 3, r = NV * (NA + 1); p.push(dir * (x1 + .15), 3.82, 0); uv.push(.5, .999); for (let i = 0; i < NA; i++) ix.push(r + i, c, r + i + 1);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* ---------- people ---------- */
const SHIRT = ['#b8433c', '#2f5d8c', '#e2ddd0', '#3a7a5c', '#d89a2b', '#6d4a86', '#38404a', '#b86a8d', '#77a4c4', '#efe9dc', '#7d8a5a', '#23364f'].map(col), SKIN = ['#8d5b3e', '#a87350', '#6f4630', '#b98560'].map(col), HAIR = col('#1c1714'), PANT = ['#2c3440', '#4d463c', '#1f2226', '#6a5a48', '#39506e'].map(col), one = [1, 1, 1];
function ball(b, x, y, z, r, k, sy = 1, h0 = 0, h1 = 7) { const P = (i, j) => { const a = i / 10 * 6.28319, t = Math.PI * j / 7, s = Math.sin(t); return [Math.cos(a) * s, Math.cos(t), Math.sin(a) * s]; }; for (let j = h0; j < h1; j++) for (let i = 0; i < 10; i++) { const n = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; b.quad(...n.map(v => [x + v[0] * r, y + v[1] * r * sy, z + v[2] * r]), k, null, n); } }
function torso(b, o, k, arms, bend) {                 // o = [x, hipY, z]; faces +x
  const [x, y, z] = o, R = [[0, .135, .1], [.2, .13, .095], [.42, .185, .115], [.52, .15, .1], [.57, .06, .06]], P = (i, j) => { const a = i / 10 * 6.28319; return [x + Math.cos(a) * R[j][2], y + R[j][0], z + Math.sin(a) * R[j][1]]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { const N = q => { const a = q / 10 * 6.28319; return [Math.cos(a), .15, Math.sin(a)]; }; b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), k, null, [N(i), N(i + 1), N(i + 1), N(i)]); }
  for (const t of [-1, 1]) { const s = [x, y + .48, z + t * .2], el = bend ? [x + .06, y + .22, z + t * .24] : [x - .01, y + .2, z + t * .24], h = bend ? [x + .28, y + .16, z + t * .14] : [x + .05, y - .04, z + t * .24]; b.tube(s, el, .052, k, 6, .045); b.tube(el, h, .04, arms, 6, .033); }
}
function person(b, x, y, z, sit, face) {              // still figure for inside the train; face = +1 / -1 along z
  const t = new B(), r = a => a[Math.random() * a.length | 0], sk = r(SKIN), sh = r(SHIRT), pa = r(PANT), hip = sit ? .5 : .84;
  torso(t, [0, hip, 0], sh, sk, sit || Math.random() < .5); for (const q of [-1, 1]) if (sit) { t.tube([0, .5, q * .09], [.42, .5, q * .1], .08, pa, 7, .065); t.tube([.42, .5, q * .1], [.42, .06, q * .1], .062, pa, 7, .045); t.box(.47, 0, q * .1, .12, .07, .045, 1, 0, HAIR); } else { t.tube([0, .86, q * .08], [0, .06, q * .1], .082, pa, 7, .05); t.box(.04, 0, q * .1, .12, .07, .045, 1, 0, HAIR); }
  t.tube([0, hip + .55, 0], [0, hip + .64, 0], .045, sk); ball(t, .01, hip + .74, 0, .1, sk, 1.2); ball(t, -.015, hip + .765, 0, .112, HAIR, 1.16, 0, 4);
  for (const l of [t.p]) for (let i = 0; i < l.length; i += 3) { const a = l[i], c = l[i + 2]; l[i] = x + (face ? -c * face : a); l[i + 1] += y; l[i + 2] = z + (face ? a * face : c); } const off = b.p.length / 3; b.p.push(...t.p); b.c.push(...t.c); b.u.push(...t.u); b.i.push(...t.i.map(i => i + off)); for (const [n, v] of t.nm) b.nm.push([n + off, face ? v.map(q => [-q[2] * face, q[1], q[0] * face]) : v]);
}

/* ---------- the train ---------- */
const CAR = 21.4, PITCH = 22, TRAIN = PITCH * 4, DOORX = [-7.6, -2.55, 2.55, 7.6], DW = .7; let PROTO;
function carProto(c) {
  const H = CAR / 2, w = 1.45, nose = c === 0 ? 1 : c === 3 ? -1 : 0, x0 = nose < 0 ? -H + 1.9 : -H, x1 = nose > 0 ? H - 1.9 : H, out = [], mk = () => new B();
  const st = mk(), pt = mk(), bk = mk(), dl = mk(), gl = mk(), I = mk(), IS = mk(), lt = mk(), put = (b, x, y, z, hl, h, hw, k) => b.box(x, y, z, hl, h, hw, 1, 0, k), S1 = col('#d3d6d8'), S2 = col('#aab0b4'), RD = col('#c5141f'), BL = col('#101214'), RF = col('#a9adae'), wht = col('#f0eee9'), inn = col('#e4e2dc'), bench = col('#c6cbce'), maroon = col('#a3202b'), und = col('#34373a');
  const ledge = (b, a, z, t, y, h, d, k) => put(b, (a + z) / 2, y, t * (w + d), (z - a) / 2, h, .006, k);
  for (const t of [-1, 1]) {
    let x = x0; const segs = []; for (const d of DOORX) { segs.push([x, d - DW, 0]); segs.push([d - DW, d + DW, 1]); x = d + DW; } segs.push([x, x1, 0]);
    for (const [p, q, door] of segs) {
      const m = (p + q) / 2, hl = (q - p) / 2; if (hl < .01) continue; put(pt, m, 3.03, t * w, hl, .36, .055, RD); if (door) { put(st, m, .86, t * w, hl, .1, .06, S2); continue; }
      put(st, m, .86, t * w, hl, .92, .05, S1); for (const y of [1.12, 1.24, 1.36, 1.48]) ledge(st, p, q, t, y, .018, .052, S2); put(st, m, 2.82, t * w, hl, .22, .05, S1);
      if (hl > 1) { const a = p + .42, z = q - .42; for (const [e, f] of [[p, a], [z, q]]) put(st, (e + f) / 2, 1.78, t * w, (f - e) / 2, 1.04, .05, S1); put(bk, m, 1.76, t * w, hl - .4, .08, .058, BL); put(bk, m, 2.76, t * w, hl - .4, .08, .058, BL); for (const e of [a, m, z]) put(bk, e, 1.8, t * w, .045, 1, .058, BL); gl.quad([a, 1.8, t * (w + .02)], [z, 1.8, t * (w + .02)], [z, 2.8, t * (w + .02)], [a, 2.8, t * (w + .02)], one); } else put(st, m, 1.78, t * w, hl, 1.04, .05, S1);
      if (hl < 1 && hl > .2) ledge(bk, m - .16, m + .16, t, 2.2, .22, .052, BL);
      if (hl > 1) {                                      // bench, draught screens, grab loop
        const a = p + .28, z = q - .28, zz = t * 1.4, F = [[.2, 1.42], [.62, 1.4], [.66, 1.34], [.66, .98], [.44, .95]], G2 = []; for (const [hn, zn] of [[1.93, 1.39], [1.52, 1.33], [1.46, 1.22], [1.47, .98], [1.4, .94], [1.02, 1.1]]) G2.push([hn, t * zn]);
        for (let i = 0; i < G2.length - 1; i++) for (let j = 0; j < 6; j++) { const u = lerp(a, z, j / 6) + .012, v = lerp(a, z, (j + 1) / 6) - .012; IS.quad([u, G2[i][0], G2[i][1]], [v, G2[i][0], G2[i][1]], [v, G2[i + 1][0], G2[i + 1][1]], [u, G2[i + 1][0], G2[i + 1][1]], i > 3 ? S2 : bench); }
        for (const e of [a - .1, z + .1]) { put(I, e, 1.02, t * 1.2, .02, 1.15, .22, inn); IS.tube([e, 1.05, t * .93], [e, 2.0, t * .9], .017, S1); IS.tube([e, 2.0, t * .9], [e, 2.72, t * 1.02], .017, S1); }
      }
    }
    /* inside lining and coves */
    I.quad([x0, 2.84, t * 1.385], [x1, 2.84, t * 1.385], [x1, 3.12, t * 1.12], [x0, 3.12, t * 1.12], inn); lt.quad([x0 + .4, 3.115, t * 1.1], [x1 - .4, 3.115, t * 1.1], [x1 - .4, 3.17, t * .95], [x0 + .4, 3.17, t * .95], col('#fffdf6'));
    for (const d of DOORX) { put(I, d, 2.78, t * 1.33, .82, .26, .05, col('#cfcfca')); put(bk, d, 2.83, t * 1.275, .42, .15, .008, BL); lt.quad([d - .38, 2.87, t * 1.265], [d + .38, 2.87, t * 1.265], [d + .38, 2.885, t * 1.265], [d - .38, 2.885, t * 1.265], RD); for (let i = 0; i < 9; i++) { const X = d - .36 + i * .09; lt.quad([X - .012, 2.9, t * 1.264], [X + .012, 2.9, t * 1.264], [X + .012, 2.93, t * 1.264], [X - .012, 2.93, t * 1.264], i < 5 ? col('#ffb52e') : wht); } }
    IS.tube([x0 + .6, 2.78, t * .78], [x1 - .6, 2.78, t * .78], .019, S1, 7); for (let x = x0 + 1.2; x < x1 - 1; x += 2.4) IS.tube([x, 2.78, t * .78], [x, 3.18, t * .78], .016, S1, 5);
    for (let x = x0 + .9; x < x1 - .8; x += .62) { const z = t * .78; I.tube([x, 2.76, z], [x, 2.56, z], .012, maroon, 4); I.tube([x, 2.56, z], [x - .09, 2.4, z], .013, maroon, 4); I.tube([x, 2.56, z], [x + .09, 2.4, z], .013, maroon, 4); I.tube([x - .09, 2.4, z], [x + .09, 2.4, z], .015, maroon, 4); }
  }
  for (const d of DOORX) { IS.tube([d, 1.02, 0], [d, 1.7, 0], .02, S1, 7); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283, X = d + Math.cos(a) * .1, Z = Math.sin(a) * .1; IS.tube([d, 1.7, 0], [X, 1.85, Z], .015, S1, 5); IS.tube([X, 1.85, Z], [X, 2.35, Z], .015, S1, 5); IS.tube([X, 2.35, Z], [d, 2.5, 0], .015, S1, 5); } IS.tube([d, 2.5, 0], [d, 3.18, 0], .02, S1, 7); }
  const fl = col('#63676a'), fl2 = col('#878a8a'); for (const [a, z, k] of [[-1.4, -.55, fl2], [-.55, .55, fl], [.55, 1.4, fl2]]) I.quad([-H, 1.02, a], [H, 1.02, a], [H, 1.02, z], [-H, 1.02, z], k); I.quad([x0, 3.18, -.95], [x1, 3.18, -.95], [x1, 3.24, 0], [x0, 3.24, 0], wht); I.quad([x0, 3.24, 0], [x1, 3.24, 0], [x1, 3.18, .95], [x0, 3.18, .95], wht);
  /* roof with ribs, air conditioners, pantograph */
  const R = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; R.push([-Math.cos(a) * 1.5 * Math.pow(Math.max(.0001, Math.abs(Math.cos(a))), -.35), 3.36 + .46 * Math.pow(Math.sin(a), .8)]); } for (const q of R) q[0] = clamp(q[0], -1.5, 1.5); R[6][0] = 0;
  for (let i = 0; i < 12; i++) dl.quad([x0, R[i][1], R[i][0]], [x1, R[i][1], R[i][0]], [x1, R[i + 1][1], R[i + 1][0]], [x0, R[i + 1][1], R[i + 1][0]], RF, [0, i * .1, 5, i * .1, 5, i * .1 + .1, 0, i * .1 + .1]);
  for (const e of [-5.2, 4.6]) { put(st, e, 3.72, 0, 1.75, .28, .95, col('#c3c7c9')); for (const f of [-.85, .85]) { dl.tube([e + f, 3.98, 0], [e + f, 4.03, 0], .42, und, 14); for (let i = 0; i < 3; i++) put(dl, e + f, 4.03, -.25 + i * .25, .38, .012, .02, S2); } for (const t of [-1, 1]) for (let i = 0; i < 9; i++) put(dl, e - 1.4 + i * .35, 3.78, t * .955, .1, .16, .008, und); }
  for (const e of [-1.2, .6]) put(st, e, 3.78, .55, .5, .13, .25, S2);
  if (c === 1 || c === 2) { const k = und, B0 = -1; for (const z of [-.5, .5]) { for (const e of [-.6, .6]) dl.tube([B0 + e, 3.78, z], [B0 + e, 4.02, z], .06, col('#7c3b2c'), 8); dl.tube([B0 - .7, 4.05, z], [B0 + .7, 4.05, z], .03, k); dl.tube([B0 + .55, 4.08, z], [B0 - .75, 4.55, z * .8], .032, k); dl.tube([B0 - .75, 4.55, z * .8], [B0 + .35, 5.14, z * .7], .025, k); } dl.tube([B0 - .75, 4.55, -.42], [B0 - .75, 4.55, .42], .03, k); for (const e of [.25, .47]) { dl.tube([B0 + e, 5.2, -.6], [B0 + e, 5.2, .6], .022, k); for (const t of [-1, 1]) dl.tube([B0 + e, 5.2, t * .6], [B0 + e, 5.02, t * .85], .018, k); } }
  /* underframe and bogies */
  put(dl, 0, .7, 0, H - (nose ? 1.2 : .1), .2, 1.42, und); for (const [e, l, z] of [[-1.9, 1.3, .7], [1.4, 1.6, .7], [-1.2, 1.7, -.7], [2.4, 1, -.7]]) { put(dl, e, .26, z, l, .46, .62, col('#4b5054')); for (let i = 0; i < 4; i++) put(dl, e - l * .7 + i * l * .45, .32, z + Math.sign(z) * .625, l * .17, .32, .01, col('#2a2d2f')); }
  for (const e of [-7, 7]) { for (const t of [-1, 1]) { put(dl, e, .5, t * 1.0, 1.5, .17, .09, und); put(dl, e, .36, t * 1.0, .5, .17, .11, und); dl.tube([e, .6, t * .95], [e, .86, t * .95], .24, col('#17181a'), 12); for (const u of [-1.05, 1.05]) { dl.tube([e + u, .42, t * .67], [e + u, .42, t * .8], .43, col('#8d9194'), 20); dl.tube([e + u, .42, t * .62], [e + u, .42, t * .67], .46, col('#6b6f72'), 20); dl.tube([e + u, .42, t * .92], [e + u, .42, t * 1.12], .13, S2, 10); for (const v of [-.24, .24]) dl.tube([e + u + v, .5, t * 1.0], [e + u + v, .72, t * 1.0], .065, col('#2d5a7a'), 8); } } put(dl, e, .42, 0, .25, .3, .85, und); for (const u of [-1.05, 1.05]) dl.tube([e + u, .42, -.7], [e + u, .42, .7], .09, S2, 8); }
  /* gangway ends */
  for (const e of [-1, 1]) if (nose !== e) { for (const t of [-1, 1]) put(st, e * H, .86, t * 1.07, .05, 2.6, .38, S1); put(st, e * H, 3.22, 0, .05, .5, .72, S1); for (let i = 0; i < 4; i++) { const X = e * (H + .04 + i * .075), d = i % 2 ? .06 : 0; for (const t of [-1, 1]) put(dl, X, .92, t * (.72 + d), .038, 2.34, .035, col('#1b1d1f')); put(dl, X, 3.2 + d, 0, .038, .07, .76, col('#1b1d1f')); } put(I, e * (H + .15), .98, 0, .2, .04, .7, fl); for (const t of [-1, 1]) put(I, e * H, 1.02, t * 1.07, .06, 2.1, .36, inn); }
  const nz = mk(), nd = mk(); let face = null;
  if (nose) {
    const n = nose, X = v => n * (H - 1.9 + v); face = faceGeo(H - 1.9, n); put(I, X(-.35), 1.02, 0, .04, 2.2, 1.4, inn);
    for (const t of [-1, 1]) {                          // grey corner bumpers with grilles
      const g0 = [[.0, .34, 1.47], [1.25, .34, 1.45], [2.02, .4, 1.28], [2.02, .4, .74], [1.2, .34, .7]], up = [[0, 1.0, 1.485], [1.25, 1.02, 1.45], [1.9, .92, 1.24], [1.9, .92, .78], [1.2, 1.0, .72]], V = q => [X(q[0]), q[1], t * q[2]], gk = col('#5c6165');
      for (let i = 0; i < 4; i++) nd.quad(V(g0[i]), V(g0[i + 1]), V(up[i + 1]), V(up[i]), gk); nd.quad(V(up[0]), V(up[1]), V(up[4]), V(up[4]), gk); nd.quad(V(up[1]), V(up[2]), V(up[3]), V(up[4]), col('#767c80')); nz.quad([X(2.045), .47, t * 1.2], [X(2.045), .47, t * .8], [X(1.95), .84, t * .82], [X(1.95), .84, t * 1.18], BL); for (let i = 0; i < 5; i++) put(nd, X(2.045 - i * .022), .5 + i * .07, t * 1.0, .02, .018, .2, gk);
    }
    put(nz, X(1.0), .42, 0, .75, .56, .72, BL); nd.tube([X(1.6), .66, 0], [X(2.25), .66, 0], .1, col('#3a3d40'), 10); nd.tube([X(2.25), .66, 0], [X(2.36), .66, 0], .19, col('#6a6e72'), 12); for (const t of [-1, 1]) nd.tube([X(1.7), .85, t * .28], [X(2.2), .74, t * .16], .035, col('#1a1b1d'));
    for (const t of [-1, 1]) { nz.quad([X(-.02), .92, t * 1.5], [X(-.02), 3.34, t * 1.5], [X(.02), 3.34, t * 1.485], [X(.02), .92, t * 1.485], BL); }
  }
  /* doors: one leaf set per direction of travel */
  const leaf = f => { const d = mk(), k = mk(), g = mk(), i = mk(); for (const e of DOORX) { const m = e + f * DW / 2, h = DW / 2 - .008; put(d, m, .98, 0, h, .84, .03, S1); put(d, m, 2.86, 0, h, .18, .03, S1); for (const u of [-1, 1]) put(d, m + u * (h - .07), 1.8, 0, .07, 1.08, .03, S1); for (const [a, b, l, q] of [[m, 1.8, .275, .04], [m, 2.83, .275, .04]]) put(k, a, b, 0, l, q, .036, BL); for (const u of [-1, 1]) put(k, m + u * .255, 1.8, 0, .022, 1.06, .036, BL); put(k, e + f * .012, .98, 0, .012, 2.05, .034, BL); g.quad([m - .24, 1.83, 0], [m + .24, 1.83, 0], [m + .24, 2.84, 0], [m - .24, 2.84, 0], one); } return [[d.mesh(MT.steel).geometry, MT.steel], [k.mesh(MT.gloss).geometry, MT.gloss], [g.mesh(MT.glass).geometry, MT.glass]]; };
  const rid = mk(), std2 = mk(), seats = []; for (let i = 0, used = []; i < 60 && used.length < 24; i++) { const sit = rnd() < .62, t = rnd() < .5 ? -1 : 1, x = -9 + rnd() * 18, z = sit ? t * 1.17 : t * (.2 + rnd() * .65); if (x > x1 - .9 || x < x0 + .9 || used.some(q => Math.hypot(q[0] - x, q[1] - z) < .52) || (sit && DOORX.some(d => Math.abs(d - x) < 1.25))) continue; used.push([x, z]); if (sit) seats.push([x, z]); person(sit ? rid : std2, x, sit ? .98 : 1.02, z, sit, sit ? -t : rnd() < .5 ? t : -t); }
  for (const [b, m, o] of [[st, MT.steel, { cast: 1, recv: 1 }], [pt, MT.paint, { cast: 1 }], [bk, MT.gloss], [dl, MT.dull, { cast: 1 }], [I, MT.inn], [IS, MT.innSteel], [lt, MT.glow], [gl, MT.glass]]) out.push([b.mesh(m).geometry, m, o || {}]);
  return { parts: out, nose: nose ? [[nz.mesh(MT.gloss).geometry, MT.gloss], [nd.mesh(MT.dull).geometry, MT.dull]] : [], face, leaf: { 1: leaf(1), '-1': leaf(-1) }, riders: rid.mesh(MT.inn).geometry, stand: std2.mesh(MT.inn).geometry, seats };
}
function makeTrain() {
  PROTO = PROTO || [0, 1, 2, 3].map(carProto); const root = new T3.Group(), cars = [], M = (g, m, o = {}) => { const e = new T3.Mesh(g, m); e.castShadow = !!o.cast; e.receiveShadow = !!o.recv; e.matrixAutoUpdate = false; return e; };
  PROTO.forEach((P, c) => {
    const g = new T3.Group(), front = new T3.Group(), leaves = []; for (const [a, m, o] of P.parts) g.add(M(a, m, o)); let face = null; if (P.face) { face = M(P.face, FACE.front[1], { cast: 1 }); front.add(face); for (const [a, m] of P.nose) front.add(M(a, m)); } g.add(front);
    for (const t of [-1, 1]) for (const f of [-1, 1]) { const q = new T3.Group(); for (const [a, m] of P.leaf[f]) q.add(M(a, m)); q.userData = { t, f }; leaves.push(q); g.add(q); } const riders = new T3.Group(), stand = M(P.stand, MT.inn); riders.add(M(P.riders, MT.inn), stand); g.add(riders); root.add(g); cars.push({ g, leaves, front, face, riders, stand });
  });
  scene.add(root); const A = {}, C = {}; let last = 0;
  return {
    root, cars,
    pose(front, dir, n) {                               // front = position of the leading end; car 0 always leads
      if (dir !== last) { last = dir; cars[0].face.material = FACE.front[dir]; cars[3].face.material = FACE.tail[dir]; }
      for (let i = 0; i < 4; i++) { const m = front - dir * (PITCH * (i + .5)); at(m + dir * 7, n(m + dir * 7), 0, A); at(m - dir * 7, n(m - dir * 7), 0, C); const g = cars[i].g; g.position.set((A.x + C.x) / 2, (A.y + C.y) / 2, (A.z + C.z) / 2); const dx = A.x - C.x, dy = A.y - C.y, dz = A.z - C.z; g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), 'YXZ'); }
    },
    doors(v, side) { for (const c of cars) for (const q of c.leaves) { const o = q.userData.t === side ? v : 0; q.position.set(q.userData.f * o * (DW - .04), 0, q.userData.t * (1.452 + .085 * Math.min(1, o * 6))); } },
    lamps() { }
  };
}

/* ---------- driver's cab, seen only from the driver's seat ---------- */
function makeCab() {
  const g = new T3.Group(), b = new B(), k = col('#3a4046'), d = col('#23272b'), p = new B(), put = (x, y, z, l, h, w, c) => b.box(x, y, z, l, h, w, 1, 0, c), Q = (x0, y0, z0, x1, y1, z1, c) => b.quad([x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], c);
  put(10.8, .95, 0, .3, 1.02, 1.42, d); Q(9.95, 1.76, -1.4, 10.24, 1.8, 1.4, k); Q(10.24, 1.8, -1.4, 10.4, 2.0, 1.4, d); Q(10.4, 2.0, -1.4, 10.85, 1.97, 1.4, k);
  p.quad([10.2, 1.79, -1.1], [10.2, 1.79, .5], [10.372, 2.005, .5], [10.372, 2.005, -1.1], [1, 1, 1], [0, 0, 1, 0, 1, 1, 0, 1]);
  for (const z of [-1.36, 1.36]) { b.tube([10.35, 1.9, z], [10.72, 2.6, z * .99], .055, d, 8); b.tube([10.72, 2.6, z * .99], [10.2, 3.42, z * .86], .055, d, 8); } b.tube([10.2, 3.42, -1.17], [10.2, 3.42, 1.17], .08, d, 8); put(9.9, 3.42, 0, .5, .06, 1.35, col('#54595e'));
  b.tube([10.62, 2.0, .35], [10.7, 2.75, .12], .012, d, 5); b.tube([10.7, 2.35, .16], [10.62, 2.98, .08], .018, d, 5); b.tube([10.1, 1.8, -.98], [10.06, 1.98, -.98], .018, col('#9aa0a5'), 7); ball(b, 10.05, 2.0, -.98, .038, col('#c41e2a')); b.tube([10.12, 1.79, .68], [10.12, 1.84, .68], .05, col('#e0241d'), 12);
  const m = canvas(1024, 160, (g, w, h) => { g.fillStyle = '#1b1f23'; g.fillRect(0, 0, w, h); const S = (x, W, c) => { g.fillStyle = '#050607'; g.fillRect(x, 10, W, 140); g.fillStyle = c; g.fillRect(x + 6, 16, W - 12, 128); };
    S(20, 260, '#0b2233'); g.strokeStyle = '#6fd0ff'; g.lineWidth = 5; g.beginPath(); g.arc(150, 118, 78, Math.PI, 0); g.stroke(); for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; g.beginPath(); g.moveTo(150 + Math.cos(a) * 78, 118 + Math.sin(a) * 78); g.lineTo(150 + Math.cos(a) * 64, 118 + Math.sin(a) * 64); g.stroke(); }
    S(300, 330, '#10261a'); g.fillStyle = '#58d68a'; for (let i = 0; i < 4; i++) { g.fillRect(326 + i * 72, 40, 62, 30); } g.fillStyle = '#d6f5e2'; g.font = '700 22px Mukta,sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 4; i++) g.fillText('CAR ' + (i + 1), 357 + i * 72, 98); g.fillText('DOORS   BRAKES   AIR   OK', 466, 130);
    S(650, 230, '#2b2410'); g.strokeStyle = '#f3c74b'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 40; i++) { const y = 82 - Math.sin(i / 4) * 24; i ? g.lineTo(666 + i * 5, y) : g.moveTo(666, y); } g.stroke(); for (let i = 0; i < 8; i++) { g.fillStyle = ['#e04a36', '#43c06d', '#f0b83a', '#4f9be0'][i % 4]; g.beginPath(); g.arc(912 + (i % 3) * 38, 34 + (i / 3 | 0) * 45, 13, 0, 7); g.fill(); } });
  g.add(b.mesh(new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide, emissive: 0x0d0f11 })), p.mesh(new T3.MeshBasicMaterial({ map: m, side: T3.DoubleSide }))); return g;
}

/* ---------- animated platform crowd: d = metres back from the platform edge ---------- */
class Crowd {
  constructor(max = 70) {
    this.max = max; this.list = []; const mat = () => new T3.MeshLambertMaterial({ color: 0xffffff, side: T3.DoubleSide }), geo = f => { const b = new B(); f(b); const g = b.mesh(MAT.solid).geometry; g.deleteAttribute('color'); return g; }, mk = g => { const i = new T3.InstancedMesh(g, mat(), max); i.frustumCulled = false; i.count = 0; i.castShadow = true; scene.add(i); return i; };
    const leg = geo(b => { b.tube([0, .02, 0], [.01, -.4, 0], .085, one, 7, .065); b.tube([.01, -.4, 0], [0, -.8, 0], .065, one, 7, .048); b.box(.04, -.86, 0, .13, .08, .045, 1, 0, one); });
    this.legs = [mk(leg), mk(leg)]; this.body = mk(geo(b => torso(b, [0, .84, 0], one, one, false))); this.head = mk(geo(b => { b.tube([0, 1.38, 0], [0, 1.5, 0], .045, one); ball(b, .01, 1.58, 0, .1, one, 1.2); })); this.hair = mk(geo(b => ball(b, -.015, 1.605, 0, .112, one, 1.16, 0, 4))); this.bag = mk(geo(b => { b.box(-.19, 1.0, 0, .08, .4, .14, 1, 0, one); }));
    this.all = [...this.legs, this.body, this.head, this.hair, this.bag];
  }
  fill(st, dir, count) { this.st = st; this.side = -dir; this.list = []; for (let i = 0; i < Math.min(count, this.max - 25); i++) { const q = (Math.random() - .5) * 84; this.spawn(st.s + q, 1.15 + Math.random() * (!st.ug && q > 8.5 && q < 21 ? 1.2 : 1.9), 'wait'); }; }
  spawn(s, d, state, ts, td) { if (this.list.length >= this.max) return; const i = this.list.length, c = (a, ...ms) => { const v = a[Math.random() * a.length | 0]; for (const m of ms) { m.setColorAt(i, new T3.Color(v[0], v[1], v[2])); m.instanceColor.needsUpdate = true; } }; c(SHIRT, this.body); c(PANT, ...this.legs); c(SKIN, this.head); c([HAIR, HAIR, col('#4a4440')], this.hair); c([K.black, col('#7b2f2a'), col('#2f4a6b')], this.bag); this.list.push({ s, d, state, ts, td, v: 1.1 + Math.random() * .6, a: Math.random() * 6, face: Math.random() * 1 - .5, t: Math.random() * 2, scale: .92 + Math.random() * .15, bag: Math.random() < .35 }); }
  board(doorS, alight) { for (const p of this.list) if (p.state === 'wait') { let q = doorS[0]; for (const e of doorS) if (Math.abs(e - p.s) < Math.abs(q - p.s)) q = e; p.state = 'board'; p.ts = q + (Math.random() - .5) * .7; p.td = -.6; p.t = 2 + Math.random() * 6; } for (let i = 0; i < alight; i++) { const q = doorS[Math.random() * doorS.length | 0]; this.spawn(q + (Math.random() - .5) * .8, -.5, 'exit', this.st.exit + (Math.random() - .5) * 1.4, this.st.exitD); const p = this.list[this.list.length - 1]; if (p) p.t = Math.random() * 3; } }
  stop() { for (const p of this.list) if (p.state === 'board') p.state = p.d < .3 ? 'gone' : 'wait'; }
  update(dt, vis) {
    const on = vis && this.st; for (const m of this.all) { m.visible = !!on; m.count = this.list.length; } if (!on) return;
    const st = this.st, k = st.k, M = new T3.Matrix4(), L = new T3.Matrix4(), q = new T3.Quaternion(), U = new T3.Vector3(0, 1, 0), P = {}, z = new T3.Matrix4().makeScale(0, 0, 0), S = new T3.Vector3(), V = new T3.Vector3();
    this.list.forEach((p, i) => {
      let walk = p.path ? this.walk(p, dt) : 0; if (p.path && walk < 0) { for (const m of this.all) m.setMatrixAt(i, z); return; } if (p.state === 'board' || p.state === 'exit') { p.t -= dt; if (p.t < 0) { let vs = p.ts - p.s, vd = p.td - p.d; const brd = p.state === 'board', first = brd ? Math.abs(vs) > .5 : p.d < 1.4; if (brd && first) vd = .95 - p.d; if (!brd && first) { vs = 0; vd = 1.5 - p.d; } else if (!brd && Math.abs(p.ts - p.s) > 1.2) vd = clamp(p.d, 1.4, 2.6) - p.d; const l = Math.hypot(vs, vd); if (l < .15 || (brd && p.d < -.4)) p.state = 'gone'; else { p.s += vs / l * p.v * dt; p.d += vd / l * p.v * dt; walk = 1; p.ds = vs / l; p.dn = vd / l * k * this.side; } } }
      if (p.state === 'gone') { for (const m of this.all) m.setMatrixAt(i, z); return; }
      p.path ? at(p.s, p.n, p.h, P) : at(p.s, this.side * (st.edge + k * p.d), PH, P); if (PX.on && Math.hypot(P.x - eye.x, P.z - eye.z) < .75 && Math.abs(P.y - eye.y) < 2.5) { for (const m of this.all) m.setMatrixAt(i, z); return; } p.a += dt * (walk ? 7.5 : 1); const h = Math.atan2(-P.tz, P.tx), yaw = walk || p.path ? h - Math.atan2(p.dn, p.ds) : h + this.side * k * Math.PI / 2 + p.face; q.setFromAxisAngle(U, yaw); M.compose(V.set(P.x, P.y + (walk ? Math.abs(Math.cos(p.a)) * .03 : 0), P.z), q, S.set(1, p.scale, 1));
      for (const m of [this.body, this.head, this.hair]) m.setMatrixAt(i, M); this.bag.setMatrixAt(i, p.bag ? M : z); this.legs.forEach((m, j) => { const w = walk ? Math.sin(p.a + j * Math.PI) * .5 : 0; L.makeRotationZ(w).setPosition(0, .86, j ? .09 : -.09).premultiply(M); m.setMatrixAt(i, L); });
    });
    for (const m of this.all) m.instanceMatrix.needsUpdate = true;
  }
}
