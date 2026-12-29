/* Vehicles the player can drive in free roam: models, handling and sound. The contract is in tools/ROAM.md.
   Everything stays inside this function; only the names returned at the bottom are global. */
'use strict';
const { VEHICLES, driveVehicle, poseVehicle, setDriver, vehicleSound, vehicleHorn, vehicleBeam, vehicleKit } = (() => {
  const { sin, cos, PI, abs, min, max, hypot, sqrt, sign, exp, atan } = Math, V3 = T3.Vector3;

  /* ---------- surfaces: colour (null = the vehicle's own paint), roughness, metalness, lamp channel ---------- */
  const M = (c, r, m, x) => Object.assign({ c: c && col(c), r, m, lamp: 0 }, x);
  const PAINT = M(null, .24, .22), PLA = M('#202225', .6, 0), BLK = M('#111214', .75, 0), RUB = M('#1b1b1c', .9, 0), CHR = M('#c3c8cc', .2, .85), ALU = M('#b4b9be', .32, .7), STL = M('#6e7378', .45, .6), DARK = M('#26282b', .8, 0), SEAT = M('#4a4540', .85, 0),
    REX = M('#57221f', .5, 0), WHT = M('#efeee8', .35, .05), YEL = M('#f1bd1c', .32, .08), CANV = M('#e9b71e', .8, 0), GRY = M('#8d9195', .55, .1),
    GLASS = { o: 'glass', c: [1, 1, 1], r: 0, m: 0, lamp: 0 }, HEAD = M('#b4bdc2', .08, .45, { lamp: 1 }), TAIL = M('#8a0f0c', .18, .05, { lamp: 2 }), REV = M('#dcdcd8', .2, 0, { lamp: 3 }), AMB = M('#d9791a', .2, 0, { lamp: 5 });

  /* painted things: number plates, destination boards. One small picture, with a white patch for everything else */
  const AT = {}, AW = 2048, AH = 256;
  const ATLAS = canvas(AW, AH * 10, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, AW, AH); g.textAlign = 'center'; g.textBaseline = 'middle';
    const put = (id, x, y, w, h, bg, ink, t, px, edge) => { AT[id] = [(x + 1) / AW, 1 - (y + h - 1) / AH, (x + w - 1) / AW, 1 - (y + 1) / AH]; g.fillStyle = bg; g.fillRect(x, y, w, h); if (edge) { g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10); } g.fillStyle = ink; g.font = `800 ${px}px Mukta,"Nirmala UI",Arial,sans-serif`; t.split('|').forEach((s, i, a) => g.fillText(s, x + w / 2, y + h / 2 + (i - (a.length - 1) / 2) * px * .98 + px * .06, w - 18)); };
    put('hatch', 0, 0, 256, 60, '#f4f4ee', '#15171a', 'UP32 QK 4718', 40, 1); put('car', 256, 0, 256, 60, '#f4f4ee', '#15171a', 'UP32 QR 2096', 40, 1);
    put('auto', 512, 0, 150, 100, '#f3c21a', '#15171a', 'UP32|QT 7351', 42, 1); put('bike', 662, 0, 150, 100, '#f4f4ee', '#15171a', 'UP32|QB 5803', 42, 1); put('erick', 812, 0, 150, 100, '#1d7d43', '#f7d64a', 'UP32|QE 1467', 42, 1);
    put('bus', 0, 60, 256, 60, '#f3c21a', '#15171a', 'UP32 QN 6240', 40, 1);
    put('dest', 0, 124, 512, 64, '#17130e', '#ffab2e', '12  चारबाग़ – गोमती नगर', 42); put('city', 512, 124, 420, 64, '#efeee8', '#1d3f63', 'नगर बस सेवा', 48); put('cng', 512, 192, 150, 60, '#1f7a45', '#fff', 'CNG', 50); put('leh', 0, 192, 420, 60, '#efeee8', '#a32a22', 'मुस्कुराइए, आप लखनऊ में हैं', 34);
  });

  /* the sheet is ten times as tall as the part that u, v count over: below 0 comes the auto-rickshaw's picture, below -3 the downloaded cars', below -7 the buses' */
  ATLAS.repeat.set(1, .1); ATLAS.offset.set(0, .9); JAWA.draw(ATLAS, ATLAS.image.getContext('2d')); TUKTUK.draw(ATLAS, ATLAS.image.getContext('2d')); for (const Q of [ZAZ, COUPE, TOWNBUS, ERGA, COACH]) Q.draw(ATLAS, ATLAS.image.getContext('2d'));   /* the downloaded cars' pictures fill the lower half, rows 1024 to 2048 */

  /* ---------- mesh builder: quads with soft shading across shallow edges ---------- */
  class VB {
    constructor() { this.L = {}; this.T = null; this.g = 0; }
    put(m, vs, uv) {                                  // one triangle
      let l = this.L[m.o || 'body']; if (!l) l = this.L[m.o || 'body'] = { p: [], n: [], m: [], g: [], u: [] };
      const [a, b, c] = this.T ? vs.map(v => { const q = new V3(...v).applyMatrix4(this.T); return [q.x, q.y, q.z]; }) : vs;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (hypot(nx, ny, nz) < 1e-7) return; l.p.push(a, b, c); l.n.push([nx, ny, nz]); l.m.push(m); l.g.push(this.g); l.u.push(uv || null);
    }
    quad(a, b, c, d, m, uv) { this.put(m, [a, b, c], uv && [uv[0], uv[1], uv[2]]); this.put(m, [a, c, d], uv && [uv[0], uv[2], uv[3]]); }
    grid(rows, f) { this.g++; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) { const m = f.call ? f(i, j) : f; if (m) this.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], m); } }
    /* box with rounded edges: centre, full sizes, radius */
    box(x, y, z, lx, ly, lz, m, r = .02, s = 1) {
      r = min(r, lx / 2, ly / 2, lz / 2); const rows = [], H = PI / 2;
      for (let a = 0; a < 2; a++) for (let i = 0; i <= s; i++) { const t = -H + a * H + i / s * H, sy = a ? 1 : -1, row = []; for (let q = 0; q < 4; q++) for (let k = 0; k <= s; k++) { const u = (q + k / s) * H, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; row.push([x + sx * (lx / 2 - r) + cos(t) * cos(u) * r, y + sy * (ly / 2 - r) + sin(t) * r, z + sz * (lz / 2 - r) + cos(t) * sin(u) * r]); } row.push(row[0]); rows.push(row); }
      this.grid(rows, m); for (const row of [rows[0], rows[rows.length - 1]]) { const o = [x, row[0][1], z]; for (let i = 0; i < row.length - 1; i++) this.put(m, [o, row[i], row[i + 1]]); }
    }
    ball(x, y, z, rx, ry, rz, m, n = 10) { const rows = []; for (let i = 0; i <= n / 2; i++) { const a = i / (n / 2) * PI, row = []; for (let j = 0; j <= n; j++) { const t = j / n * 2 * PI; row.push([x + rx * sin(a) * cos(t), y + ry * cos(a), z + rz * sin(a) * sin(t)]); } rows.push(row); } this.grid(rows, m); }
    /* round bar through a list of points */
    pipe(P, r, m, n = 7, r1 = r) {
      const rows = P.map((p, i) => { const a = new V3(...P[max(0, i - 1)]), d = new V3(...P[min(P.length - 1, i + 1)]).sub(a).normalize(), x = new V3(0, 0, 1).cross(d); if (x.length() < .2) x.set(0, 1, 0).cross(d); x.normalize(); const y = d.clone().cross(x), q = lerp(r, r1, i / (P.length - 1)), row = []; for (let j = 0; j <= n; j++) { const t = j / n * 2 * PI; row.push([0, 1, 2].map(k => p[k] + (x.getComponent(k) * cos(t) + y.getComponent(k) * sin(t)) * q)); } return row; });
      this.grid(rows, m); if (r > .012) for (const [row, o] of [[rows[0], P[0]], [rows[rows.length - 1], P[P.length - 1]]]) { this.g++; for (let j = 0; j < n; j++) this.put(m, [o, row[j], row[j + 1]]); }
    }
    /* turned shape around the z axis: profile [[radius, z], ...] */
    turn(pr, n, m, x = 0, y = 0, z = 0) { this.grid(pr.map(([r, h]) => Array.from({ length: n + 1 }, (_, j) => { const t = j / n * 2 * PI; return [x + cos(t) * r, y + sin(t) * r, z + h]; })), m); }
    sign(id, x, y, z, w, h, rx, rz, m = {}, up = [0, 1, 0]) { const [a, b, c, d] = AT[id], P = (i, j) => [x + rx * i * w / 2 + up[0] * j * h / 2, y + up[1] * j * h / 2, z + rz * i * w / 2 + up[2] * j * h / 2]; this.g++; this.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), { c: [1, 1, 1], r: .5, m: 0, lamp: m.lamp || 0 }, [[a, b], [c, b], [c, d], [a, d]]); }
    both(f) { f(1); f(-1); }
    turned(x, y, z, ax, ay, az, f) { const o = this.T; this.T = new T3.Matrix4().makeRotationFromEuler(new T3.Euler(ax, ay, az)).setPosition(x, y, z); if (o) this.T.premultiply(o); f(); this.T = o; }
    geo(layer = 'body') {
      const l = this.L[layer]; if (!l) return null; const F = l.n.length, at = new Map(), key = (i, g) => { const p = l.p[i]; return g + '|' + Math.round(p[0] * 2e3) + ',' + Math.round(p[1] * 2e3) + ',' + Math.round(p[2] * 2e3); }, K = [];
      for (let i = 0; i < F * 3; i++) { const k = K[i] = key(i, l.g[i / 3 | 0]); let a = at.get(k); if (!a) at.set(k, a = []); a.push(i / 3 | 0); }
      const u = l.n.map(n => { const q = hypot(...n); return [n[0] / q, n[1] / q, n[2] / q]; }), P = [], N = [], C = [], R = [], U = [], I = [], paint = [], seen = new Map();
      for (let i = 0; i < F * 3; i++) {
        const f = i / 3 | 0, a = u[f], m = l.m[f]; let x = 0, y = 0, z = 0; for (const q of at.get(K[i])) { const b = u[q]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > .66) { x += l.n[q][0]; y += l.n[q][1]; z += l.n[q][2]; } } const h = hypot(x, y, z) || 1; x /= h; y /= h; z /= h;
        const t = l.u[f] ? l.u[f][i % 3] : [.995, .02], id = K[i] + '|' + Math.round(x * 50) + ',' + Math.round(y * 50) + ',' + Math.round(z * 50) + '|' + (m.id || (m.id = ++VB.id)) + (l.u[f] ? t : ''); let v = seen.get(id);
        if (v === undefined) { seen.set(id, v = P.length / 3); P.push(...l.p[i]); N.push(x, y, z); C.push(...(m.c || [1, 1, 1])); paint.push(m.c ? 0 : 1); R.push(m.r, m.m, m.lamp); U.push(...t); } I.push(v);
      }
      const g = new T3.BufferGeometry(), A = (n, d, s) => g.setAttribute(n, new T3.Float32BufferAttribute(d, s)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); if (layer === 'body') { A('rm', R, 3); A('uv', U, 2); } g.setIndex(I); g.computeBoundingSphere(); g.userData.paint = paint; return g;
    }
  }
  VB.id = 0;

  /* ---------- shared materials. Lamps are part of the body: `lamps` = headlight, tail and brake, reverse, sign board ---------- */
  const skin = () => {
    const m = std({ map: ATLAS, roughness: 1, metalness: 1 }), U = m.userData.lamps = { value: new T3.Vector4() }, N = m.userData.dusk = { value: 0 }, SG = m.userData.sig = { value: new T3.Vector2() }; m.customProgramCacheKey = () => 'roam-vehicle';
    m.onBeforeCompile = s => {
      s.uniforms.lamps = U; s.uniforms.dusk = N; s.uniforms.sig = SG; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rm; varying vec3 vRM; varying float vSide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm; vSide = position.z;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM; varying float vSide; uniform vec2 sig; uniform vec4 lamps; uniform float dusk;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float k = vRM.z; totalEmissiveRadiance += diffuseColor.rgb * (k < .5 ? 0. : k < 1.5 ? lamps.x : k < 2.5 ? lamps.y : k < 3.5 ? lamps.z : k < 4.5 ? lamps.w : 5. * (vSide > 0. ? sig.y : sig.x)) + diffuseColor.rgb * dusk; }');
    }; return FX.paint(m);
  };
  const BODY = skin(), PANE = new T3.MeshStandardMaterial({ color: 0x10181c, transparent: true, opacity: .58, roughness: .05, metalness: .3, side: T3.DoubleSide, depthWrite: false });
  const flat = o => new T3.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -14 }, o));
  const LIGHTM = flat({ color: 0xffdfa8, opacity: .5, blending: T3.AdditiveBlending, map: canvas(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = (y + .5) / h * 2 - 1, s = .16 + u * .62, e = exp(-Math.pow(v / s, 4) * 1.4) * (1 - smooth(.8, 1, abs(v))), a = smooth(0, .1, u) * Math.pow(1 - u, 1.5) * e * 255, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = a; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }) });
  const SHADM = flat({ color: 0x000000, opacity: .5, map: canvas(64, 64, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = abs(x / 31.5 - 1), v = abs(y / 31.5 - 1); d.data[(y * w + x) * 4 + 3] = 255 * (1 - smooth(.55, 1, u)) * (1 - smooth(.5, 1, v)); } g.putImageData(d, 0, 0); }) });
  const FLOOR = new T3.PlaneGeometry(1, 1).rotateX(-PI / 2);

  /* ---------- people ---------- */
  const joint = (a, c, l1, l2, d) => { const A = new V3(...a), C = new V3(...c), v = C.clone().sub(A), L = min(v.length(), (l1 + l2) * .995); v.normalize(); const k = (L * L + l1 * l1 - l2 * l2) / (2 * L), D = new V3(...d); D.addScaledVector(v, -D.dot(v)).normalize(); return A.addScaledVector(v, k).addScaledVector(D, sqrt(max(0, l1 * l1 - k * k))).toArray(); };
  const FACE = M('#8d5a3c', .65, 0), HAIRM = M('#15110f', .7, 0);
  /* hip, lean back (-) or forward (+), hands and feet as [x, y, z] for right then left */
  function person(b, o) {
    const [x, y, z] = o.hip, S = M(o.shirt, .85, 0), T = M(o.legs || '#2b3340', .85, 0), n = x + o.lean, sy = y + .47, W = .185;
    const row = (cx, cy, rx, rz) => Array.from({ length: 13 }, (_, i) => { const t = i / 12 * 2 * PI; return [cx + cos(t) * rx, cy, z + sin(t) * rz]; });
    b.grid([row(x, y - .08, .02, .02), row(x, y - .06, .13, .17), row(x, y + .05, .135, .175), row(lerp(x, n, .4), y + .2, .12, .165), row(lerp(x, n, .8), y + .37, .125, .195), row(n, sy - .01, .11, .205), row(n, sy + .045, .075, .13), row(n + .005, sy + .07, .05, .055)], i => i < 2 ? T : S);
    b.pipe([[n, sy + .04, z], [n + .02, sy + .15, z]], .05, FACE, 8); const hx = n + .035, hy = sy + .235;
    if (o.helmet) { const H = M(o.helmet, .2, .1); b.ball(hx, hy + .015, z, .148, .14, .132, H, 16); b.ball(hx + .04, hy + .03, z, .118, .062, .12, M('#0d1114', .08, .3), 14); b.ball(hx + .03, hy - .058, z, .113, .072, .108, H, 14); }
    else { b.ball(hx, hy, z, .093, .118, .078, FACE, 12); b.ball(hx - .018, hy + .028, z, .097, .105, .086, HAIRM, 12); b.box(hx + .094, hy - .01, z, .025, .035, .022, FACE, .01); }
    b.both(s => {
      const i = s > 0 ? 0 : 1, sh = [n, sy, z + s * W], h = o.hands[i], e = joint(sh, h, .29, .27, o.elbow || [-.2, -1, s * .5]); b.ball(...sh, .062, .062, .06, S, 8); b.pipe([sh, e], .052, S, 7, .044); b.ball(...e, .043, .043, .043, o.long ? S : FACE, 6); b.pipe([e, h], .04, o.long ? S : FACE, 7, .03); b.ball(...h, .042, .036, .04, FACE, 6);
      const hp = [x + .02, y, z + s * .095], f = o.feet[i], a = [f[0] - .05, f[1] + .07, f[2]], k = joint(hp, a, .44, .43, o.knee || [1, 1, s * .25]); b.pipe([hp, k], .082, T, 8, .062); b.ball(...k, .062, .062, .062, T, 8); b.pipe([k, a], .06, T, 8, .045); b.box(f[0], f[1] + .035, f[2], .25, .08, .09, M('#1c1a19', .6, 0), .03);
    });
  }

  /* ---------- wheels: built around their own centre ---------- */
  function wheel(b, z, s, r, w, style) {
    const h = w / 2, n = style === 'small' ? 20 : 22, at = (p, m) => b.turn(p.map(q => [q[0], q[1] * s]), n, m, 0, 0, z), rim = style === 'bike' ? .76 : style === 'small' ? .56 : .64;
    at([[r * rim, -h * .86], [r * .86, -h], [r * .97, -h * .8], [r, -h * .4], [r, h * .4], [r * .97, h * .8], [r * .86, h], [r * rim, h * .86]], RUB);
    if (style === 'bike') { at([[r * .77, h * .7], [r * .7, h * .5], [r * .7, -h * .5], [r * .77, -h * .7]], DARK); for (let i = 0; i < 5; i++) b.turned(0, 0, z, 0, 0, i * 1.2566, () => { b.box(r * .37, 0, 0, r * .7, .032, w * .32, DARK, .01); }); at([[.0, -h * 1.1], [.042, -h * 1.1], [.042, h * 1.1], [0, h * 1.1]], ALU); at([[.055, h * 1.02], [.12, h * 1.02], [.12, h * 1.12], [.055, h * 1.12]], STL); return; }
    at([[r * .645, h * .88], [r * .6, h * .92], [r * .57, h * .5], [0, h * .34]], style === 'alloy' ? DARK : i => i < 2 ? ALU : style === 'bus' ? GRY : M('#b9bcbe', .4, .4)); at([[r * .65, -h * .8], [0, -h * .6]], BLK);
    if (style === 'alloy') { for (let i = 0; i < 5; i++) b.turned(0, 0, z, 0, 0, i * 1.2566, () => { for (const a of [-.13, .13]) b.turned(0, 0, s * h * .66, 0, 0, a, () => b.box(r * .34, 0, 0, r * .54, r * .1, w * .13, ALU, .008)); }); at([[r * .15, h * .5], [r * .15, h * .84], [r * .1, h * .92], [0, h * .92]], ALU); }
    else { const k = style === 'bus' ? 10 : 5; at([[r * .2, h * .3], [r * .19, h * (style === 'bus' ? 1.05 : .7)], [r * .12, h * (style === 'bus' ? 1.12 : .8)], [0, h * (style === 'bus' ? 1.12 : .8)]], style === 'bus' ? STL : GRY); for (let i = 0; i < k; i++) { const a = i / k * 6.2832; b.box(cos(a) * r * .33, sin(a) * r * .33, z + s * h * .48, r * .06, r * .06, h * .2, STL, .004); } }
  }

  /* ---------- hatchback and saloon ---------- */
  const lineAt = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const a = T[i - 1], b = T[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
  function carBody(b, o) {
    const { hl, w, r, xf, xr, top, cab } = o, R = r + .065, SILL = .21;
    const ring = (x, zs = 1, e = 0) => {              // one slice through the body, right sill over the top to the left sill
      const f = x > 0, t = clamp((abs(x) - hl + .6) / .6, 0, 1), W = w * (1 - .15 * t ** 3), yt = lineAt(top, x), base = SILL + .05 * t; let y0 = base; for (const q of [xf, xr]) if (abs(x - q) < R) y0 = max(y0, r + sqrt(R * R - (x - q) ** 2));
      const Y = [y0, base + .12, base + (yt - base) * .4, base + (yt - base) * .62, yt - .12, yt - .045, yt - .006, yt + .016, yt + .024], Z = [W - .035, W - .004, W, W + .008, W - .014, W - .038, W - .1, W * .55, 0], X = f ? [-.06, 0, .03, .015, -.03, -.08, -.15, -.17, -.18] : [-.05, 0, .035, .02, 0, -.02, -.05, -.06, -.06], d = f ? 1 : -1, k = t ** 3, P = [];
      for (let j = 0; j < 9; j++) P.push([x + d * (X[j] * k + e), max(Y[j], y0 + j * .004), Z[j] * zs]); return [...P, ...P.slice(0, 8).reverse().map(p => [p[0], p[1], -p[2]])];
    };
    const xs = [-hl, -hl + .06, -hl + .16, -hl + .3, -hl + .45, cab.xr0 + .1, -.35, -.02, .3, cab.xf0 - .12, cab.xf0 + .02, hl - .62, hl - .45, hl - .3, hl - .17, hl - .07, hl, o.doors[0], o.doors[1]]; for (const q of [xf, xr]) for (let i = 0; i <= 10; i++) xs.push(q - cos(i / 10 * PI) * (R - .0005)); xs.sort((a, c) => a - c);
    const st = xs.filter((x, i) => !i || x - xs[i - 1] > .012).map(x => ({ x })), caps = [[.9, .012], [.64, .028], [.34, .04], [0, .045]]; const all = [...caps.map(c => ({ x: -hl, c })).reverse(), ...st, ...caps.map(c => ({ x: hl, c }))];
    const rows = all.map(q => ring(q.x, q.c ? q.c[0] : 1, q.c ? q.c[1] : 0)), n = all.length;
    const D = b.door = new VB(); D.at = [o.doors[0], w]; const isDoor = (i, jj) => jj > 0 && jj < 6 && (all[i].x + all[i + 1].x) / 2 < o.doors[0] && (all[i].x + all[i + 1].x) / 2 > o.doors[1], shell = (i, jj) => {
      const j = jj > 7 ? 15 - jj : jj, e = min(i, n - 2 - i), front = i > n / 2, x = (all[i].x + all[i + 1].x) / 2;
      if (e > 3 && j > 5 && x < cab.xf0 - .06 && x > o.doors[1] - .1) return null; if (e > 3 && j > 5 && x < cab.xf0 && x > cab.xr0 + .08) return BLK;                                   // cabin floor, seen through the glass
      if (front) { if (e >= 2 && e < 6 && (j === 3 || j === 4)) return HEAD; if (e < 2 && (j === 3 || j === 4)) return BLK; if (e < 3 && j === 1) return BLK; if (e === 3 && j === 1) return PLA; }
      else { if (e >= 2 && e < (o.saloon ? 6 : 5) && (j === 3 || j === 4)) return TAIL; if (e < 4 && j === 0) return PLA; }
      return j === 0 && e > 3 ? PLA : PAINT;
    }; b.grid(rows, (i, j) => isDoor(i, j) ? null : shell(i, j)); D.grid(rows, (i, j) => isDoor(i, j) ? shell(i, j) : null);
    /* glasshouse: slices from the waistline up, then the roof closing in */
    const c = cab, hs = [[0], [.05], [.5], [.9], [1], [1, .955, .028], [1, .82, .05], [1, .45, .064], [1, 0, .068]], plan = ([t, k = 1, up = 0]) => {
      const f = lerp(c.xf0, c.xf1, t) - .03 * sin(t * PI) * -1, q = lerp(c.xr0, c.xr1, t) - .02 * sin(t * PI), W = lerp(c.w0, c.w1, t) + .018 * sin(t * PI), y = lerp(c.y0, c.y1, t) + up, a = f - .2, e = q + (c.quarter || .2), side = c.pillars.map(u => lerp(a, e, u)), P = [[f, 0], [f - .012, W * .35], [f - .045, W * .7], [f - .1, W * .89], [a, W], ...side.map(x => [x, W * 1.012]), [e, W], [q + .08, W * .9], [q + .025, W * .7], [q + .004, W * .35], [q, 0]], m = (f + q) / 2;
      return [...P, ...P.slice(0, -1).reverse().map(p => [p[0], -p[1]])].map(p => [m + (p[0] - m) * k, y, p[1] * k]);
    }, rg = hs.map(plan), N = rg[0].length - 1, S = 4 + c.pillars.length;
    const isPane = (i, jj) => i < 4 && (jj === 4 || jj === 5), top2 = (i, jj) => { const j = jj >= N / 2 ? N - 1 - jj : jj; if (i > 3) return PAINT; if (i === 0) return BLK; if (j < 3) return GLASS; if (j === 3) return PAINT; if (j <= S) return c.posts.includes(j - 4) ? BLK : GLASS; if (j === S + 1) return PAINT; return GLASS; }; b.grid(rg, (i, j) => isPane(i, j) ? null : top2(i, j)); D.grid(rg, (i, j) => isPane(i, j) ? top2(i, j) : null);
    const dm = (o.doors[0] + o.doors[1]) / 2, dl = o.doors[0] - o.doors[1]; D.box(dm, .6, w - .075, dl - .08, .56, .03, DARK, .01); D.box(dm - .05, .72, w - .1, .4, .05, .05, BLK, .02);
    b.box(.3, .27, 0, 1.4, .05, 1.5, DARK, .01); b.box(cab.xf0 - .03, .6, 0, .03, .74, 1.4, BLK, .01); b.box(o.doors[1] - .12, .6, 0, .03, .72, 1.5, BLK, .01); b.box(.3, .62, -(w - .08), 1.3, .62, .02, DARK, .01); b.box(.25, .44, 0, .9, .3, .14, DARK, .03); for (const z of [-.36, .36]) b.box(o.seatX + .16, .48, z, .5, .14, .46, SEAT, .05, 2);
    /* wheel arches, door gaps, handles */
    b.both(s => {
      for (const q of [xf, xr]) { const a = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * PI; a.push([q - cos(t) * R, r + sin(t) * R, s * (w - .012 - (abs(q - cos(t) * R) > hl - .5 ? .012 : 0))]); } b.pipe(a, .017, o.saloon ? PAINT : PLA, 5); }
      for (const x of o.doors) { const p = ring(x).slice(0, 7); for (let j = 0; j < 6; j++) { b.g++; b.quad([x - .005, p[j][1], s * (p[j][2] + .003)], [x + .005, p[j][1], s * (p[j][2] + .003)], [x + .005, p[j + 1][1], s * (p[j + 1][2] + .003)], [x - .005, p[j + 1][1], s * (p[j + 1][2] + .003)], BLK); } }
      for (const x of o.handles) (s > 0 && x > o.doors[1] ? D : b).box(x, lineAt(top, x) - .15, s * (w + .004), .17, .03, .035, o.saloon ? CHR : PAINT, .012);
      b.box(c.xf0 - .3, c.y0 + .085, s * (w + .1), .1, .14, .19, PAINT, .045, 2); b.box(c.xf0 - .352, c.y0 + .085, s * (w + .105), .01, .1, .15, CHR, .004); b.pipe([[c.xf0 - .28, c.y0 + .02, s * (w - .07)], [c.xf0 - .28, c.y0 + .05, s * (w + .05)]], .018, PLA, 5);
      b.box(hl + .012, .36, s * w * .62, .04, .06, .1, HEAD, .02); b.box(-hl - .035, .4, s * w * .7, .02, .035, .13, TAIL, .008); b.box(hl - .02, .47, s * w * .79, .05, .035, .08, AMB, .01);
      if (o.saloon) b.box(-.1, .27, s * (w - .01), 1.7, .03, .03, CHR, .01);
    });
    /* bumpers, grille, plates */
    for (const [a, c] of [[-hl + .25, o.doors[1] - .13], [cab.xf0, hl - .25]]) b.box((a + c) / 2, .48, 0, c - a, .56, 2 * (w - .28), BLK, .02); const gy = o.gy; for (let i = 0; i < 3; i++) b.box(hl + .03 - i * .012, gy - .045 + i * .045, 0, .02, .013, w * 1.12, i === 1 || o.saloon ? CHR : PLA, .005);
    b.sign(o.id, hl + .098, .43, 0, .5, .115, 0, -1); b.box(hl + .08, .43, 0, .025, .135, .53, BLK, .005); const py = o.plateY; b.box(-hl - .074, py, 0, .025, .135, .53, BLK, .005); b.sign(o.id, -hl - .09, py, 0, .5, .115, 0, 1);
    b.both(s => b.box(-hl - .055, py + .095, s * .1, .03, .02, .07, REV, .006)); b.pipe([[-hl + .2, .25, .42], [-hl - .03, .25, .42]], .03, STL, 8);
    /* inside */
    const d = c.xf0 - .42; b.box(c.xf0 - .2, c.y0 - .02, 0, .42, .1, 2 * c.w0 - .16, DARK, .04); b.turned(d + .02, c.y0 + .02, .36, 0, PI / 2, 0, () => b.turned(0, 0, 0, -.42, 0, 0, () => { b.turn([[.17, -.012], [.185, 0], [.17, .012], [.155, 0], [.17, -.012]], 18, BLK); b.box(0, 0, 0, .32, .035, .02, BLK, .008); }));
    const seat = (x, z, l) => { b.turned(x, .92, z, 0, 0, .22, () => { b.box(0, 0, 0, .12, .5, l, SEAT, .05, 2); }); b.both(s => { if (l > .8 || s > 0) b.box(x - .1, 1.23, z + (l > .8 ? s * .3 : 0), .08, .15, .24, SEAT, .035, 2); }); };
    seat(o.seatX, .36, .46); seat(o.seatX, -.36, .46); seat(o.backX, 0, 1.12); b.box(c.xf1 + .02, c.y1 - .1, 0, .02, .06, .2, BLK, .01); b.box(c.xr1 - .06, c.y1 - .02, 0, .04, .025, .3, TAIL, .008);
    b.both(s => b.turned(c.xf0 + .035, c.y0 + .025, s * .24 + .1, 0, -.2, 0, () => b.box(0, 0, 0, .025, .015, .5, BLK, .005)));
  }
  const carSeat = o => ({ hip: [o.seatX + .12, .56, .36], lean: -.13, shirt: o.saloon ? '#e6e3da' : '#3d6e94', long: 1, hands: [[o.cab.xf0 - .43, o.cab.y0 + .06, .5], [o.cab.xf0 - .43, o.cab.y0 + .06, .22]], feet: [[o.cab.xf0 - .27, .3, .43], [o.cab.xf0 - .31, .3, .28]] });
  const HATCH = { id: 'hatch', hl: 1.86, w: .82, r: .31, xf: 1.2, xr: -1.17, gy: .69, plateY: .66, seatX: -.2, backX: -.98, doors: [.62, -.32, -1.02], handles: [-.2, -.9], top: [[-1.9, .95], [-1.6, .99], [-1.0, .975], [.86, .955], [1.35, .91], [1.62, .87], [1.9, .8]], cab: { y0: .955, y1: 1.44, xf0: 1.0, xf1: .2, xr0: -1.76, xr1: -1.44, w0: .765, w1: .65, pillars: [.2, .44, .5, .86], posts: [2, 4], quarter: .24 } };
  const SALOON = { id: 'car', saloon: 1, hl: 2.2, w: .87, r: .33, xf: 1.38, xr: -1.3, gy: .69, plateY: .7, seatX: -.12, backX: -.95, doors: [.7, -.28, -1.02], handles: [-.15, -.9], top: [[-2.25, .93], [-2.0, .98], [-1.5, .975], [-1.2, .95], [.95, .935], [1.5, .895], [1.9, .845], [2.25, .77]], cab: { y0: .94, y1: 1.4, xf0: 1.14, xf1: .24, xr0: -1.6, xr1: -.86, w0: .8, w1: .66, pillars: [.18, .45, .51, .84], posts: [2, 4], quarter: .3 } };

  /* ---------- CNG auto-rickshaw ---------- */
  /* tuktuk.js has the body; plates, lamps that light up and the handlebar are added here */
  function autoBody(b) {
    b.box(-1.262, .5, 0, .012, .16, .24, BLK, .004); b.sign('auto', -1.27, .5, 0, .22, .145, 0, 1);
    b.both(s => { b.box(-1.25, .63, s * .37, .02, .1, .065, TAIL, .008); b.box(-1.25, .735, s * .37, .02, .07, .065, AMB, .008); b.box(1.085, .76, s * .37, .02, .07, .07, HEAD, .008); b.box(.99, .755, s * .5, .07, .05, .02, AMB, .008); });
    b.ball(1.13, .905, 0, .03, .055, .055, HEAD, 14);
  }
  const autoFork = b => { b.both(s => b.pipe([[-.03, .16, s * .085], [0, 0, s * .085]], .02, STL, 6)); b.pipe([[-.2, .6, 0], [-.42, .78, 0]], .022, BLK, 6); b.pipe([[-.47, .79, .26], [-.43, .8, .1], [-.42, .78, 0], [-.43, .8, -.1], [-.47, .79, -.26]], .016, BLK, 6); b.both(s => b.pipe([[-.47, .79, s * .19], [-.485, .79, s * .3]], .022, RUB, 7)); };

  /* ---------- motorbike ---------- */
  /* the frame, engine, seat, fork and wheels are the Jawa in jawa.js; here is what the road asks for: lamps, plates, mirrors, a dial */
  function bikeBody(b) {
    b.box(-.842, .752, 0, .045, .05, .12, TAIL, .018, 2); b.box(-.852, .655, 0, .01, .14, .2, BLK, .004); b.sign('bike', -.859, .655, 0, .19, .125, 0, 1); b.pipe([[-.74, .722, 0], [-.8, .735, 0], [-.845, .72, 0]], .012, BLK, 6);
    b.both(s => { b.pipe([[-.8, .735, 0], [-.79, .74, s * .125]], .007, BLK, 5); b.ball(-.79, .74, s * .14, .026, .022, .026, AMB, 10); });
  }
  const bikeFork = b => {                              // origin at the front wheel's centre
    b.both(s => { b.pipe([[-.16, .47, s * .1], [-.15, .475, s * .165]], .007, BLK, 5); b.ball(-.15, .475, s * .18, .026, .022, .026, AMB, 10); b.pipe([[-.355, .735, s * .205], [-.345, .79, s * .225], [-.325, .86, s * .3], [-.32, .905, s * .335]], .006, CHR, 6); b.turned(-.32, .93, s * .345, 0, PI / 2 + s * .3, 0, () => { b.turn([[0, .028], [.04, .022], [.066, 0], [.07, -.006], [.064, -.008]], 18, CHR); b.turn([[.066, -.0075], [0, -.0075]], 18, M('#8d979d', .06, 1)); }); });
    b.turned(-.235, .79, 0, 0, -PI / 2 - .0, 0, () => b.turned(0, 0, 0, -.75, 0, 0, () => { b.turn([[0, -.045], [.045, -.045], [.06, .004], [.054, .006]], 20, CHR); b.turn([[.056, .003], [0, .003]], 20, BLK); })); b.box(-.1, .4, 0, .008, .062, .18, BLK, .003); b.sign('bike', -.094, .4, 0, .17, .055, 0, -1); b.pipe([[-.17, .43, 0], [-.11, .41, 0]], .01, BLK, 5);
  };
  const rider = stop => ({ hip: [-.33, .9, 0], lean: .2, shirt: '#355c7d', long: 1, legs: '#39414f', helmet: '#c9302c', hands: [[.24, 1.045, .285], [.24, 1.045, -.285]], feet: [[-.11, .31, .2], stop ? [-.06, .0, -.34] : [-.11, .31, -.2]], elbow: [-.3, -.6, 0], knee: [1, .6, 0] });

  /* the second motorbike: street.js has everything but plates and mirrors */
  function streetBody(b) { b.sign('bike', -.694, .762, 0, .19, .125, 0, 1); }
  const streetFork = b => { b.box(-.076, .425, 0, .008, .062, .18, BLK, .003); b.sign('bike', -.07, .425, 0, .17, .055, 0, -1); b.pipe([[-.16, .5, 0], [-.085, .44, 0]], .01, BLK, 5); b.both(s => { b.pipe([[-.43, .815, s * .235], [-.425, .87, s * .27], [-.422, .945, s * .325]], .006, BLK, 6); b.turned(-.42, .95, s * .35, 0, PI / 2 + s * .3, 0, () => { b.turn([[0, .028], [.04, .022], [.066, 0], [.07, -.006], [.064, -.008]], 18, BLK); b.turn([[.066, -.0075], [0, -.0075]], 18, M('#8d979d', .06, 1)); }); }); };
  const rider2 = stop => ({ ...rider(stop), hip: [-.29, .865, 0], lean: .24, hands: [[.285, 1.115, .3], [.285, 1.115, -.3]], feet: [[-.27, .36, .23], stop ? [-.14, 0, -.36] : [-.27, .36, -.23]] });

  /* the scooter: vespa.js has everything but plates and dial */
  function vespaBody(b) { b.box(-.882, .49, 0, .03, .13, .195, BLK, .004); b.sign('bike', -.899, .49, 0, .185, .12, 0, 1); b.sign('bike', .545, .82, 0, .16, .05, 0, -1); }
  const vespaFork = b => b.box(-.235, .85, 0, .075, .012, .085, BLK, .005);
  const rider3 = stop => ({ ...rider(stop), hip: [-.19, .815, 0], lean: .14, hands: [[.355, .995, .29], [.355, .995, -.29]], feet: [[.2, .285, .13], stop ? [.06, 0, -.34] : [.2, .285, -.13]] });

  /* the cruiser: cruiser.js has everything but the plate and the dial */
  function cruiserBody(b) { b.box(-1.146, .5, 0, .012, .13, .195, BLK, .004); b.sign('bike', -1.163, .5, 0, .185, .12, 0, 1); }
  const cruiserFork = b => b.box(-.47, .655, 0, .045, .012, .05, BLK, .005);
  const rider4 = stop => ({ ...rider(stop), hip: [-.42, .69, 0], lean: .03, hands: [[.12, 1.13, .37], [.12, 1.13, -.37]], feet: [[.25, .27, .21], stop ? [.02, 0, -.38] : [.25, .27, -.21]] });

  /* ---------- e-rickshaw ---------- */
  function erickBody(b) {
    b.box(-.1, .36, 0, 2.05, .08, 1.0, STL, .015); b.box(-.1, .405, 0, 2.0, .02, .96, DARK, .005);
    const nose = (x, w, y0, y1) => { const P = [[w - .02, y0], [w, y0 + .06], [w, lerp(y0, y1, .5)], [w - .015, y1 - .05], [w - .06, y1], [0, y1 + .02]]; return [...P, ...P.slice(0, -1).reverse().map(p => [-p[0], p[1]])].map(p => [x, p[1], p[0]]); };
    b.grid([nose(1.27, .02, .62, .8), nose(1.265, .24, .5, .97), nose(1.22, .36, .46, 1.04), nose(1.12, .45, .42, 1.08), nose(.98, .485, .38, 1.1), nose(.9, .49, .36, 1.1), nose(.895, .1, .5, .9)], (i, j) => i === 5 ? DARK : j === 1 || j === 8 ? WHT : PAINT);
    b.both(s => {
      b.pipe([[.98, 1.08, s * .48], [.86, 1.8, s * .49]], .017, CHR, 7); for (const x of [.08, -1.1]) b.pipe([[x, .4, s * .5], [x, 1.8, s * .5]], .017, CHR, 7); b.pipe([[.08, 1.12, s * .5], [-1.1, 1.12, s * .5]], .012, CHR, 6); b.pipe([[-.1, .74, s * .505], [-.95, .74, s * .505]], .012, CHR, 6);
      const arch = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * PI; arch.push([.56, .5, .42].map(z => [-.82 - cos(t) * .3, .24 + sin(t) * .3, s * z])); } b.grid(arch, PAINT);
      b.g++; b.box(-.82, .62, s * .5, .62, .24, .03, PAINT, .012); b.box(-.82, .73, s * .518, .6, .03, .012, WHT, .004); b.box(.28, .47, s * .5, .9, .1, .025, PAINT, .01); b.box(-1.155, .62, s * .43, .03, .1, .08, TAIL, .012); b.box(-1.155, .52, s * .43, .03, .06, .08, AMB, .01); b.box(1.2, .72, s * .33, .06, .06, .07, AMB, .02);
      b.pipe([[.95, 1.12, s * .47], [1.0, 1.2, s * .62]], .009, BLK, 5); b.box(1.0, 1.27, s * .64, .025, .15, .1, BLK, .012); b.box(.985, 1.27, s * .64, .005, .12, .08, CHR, .001); b.pipe([[-1.1, 1.89, s * .4], [.6, 1.89, s * .4]], .011, CHR, 5);
    });
    /* roof with a painted edge and a luggage rail */
    const rf = (x, y, w) => [[x, y - .1, w], [x, y - .03, w], [x, y, w - .05], [x, y + .025, 0], [x, y, -w + .05], [x, y - .03, -w], [x, y - .1, -w]]; b.grid([rf(1.06, 1.79, .46), rf(.98, 1.84, .53), rf(-1.15, 1.84, .54), rf(-1.24, 1.8, .5)], (i, j) => j === 0 || j === 5 ? WHT : PAINT); b.grid([[[1.06, 1.69, .46], [1.06, 1.69, -.46]], [[1.06, 1.8, .46], [1.06, 1.8, -.46]]], WHT); b.sign('leh', 1.068, 1.745, 0, .84, .1, 0, -1); b.sign('leh', -1.25, 1.75, 0, .9, .1, 0, 1); b.grid([[[-1.243, 1.69, .5], [-1.243, 1.69, -.5]], [[-1.243, 1.8, .5], [-1.243, 1.8, -.5]]], WHT); for (const x of [-1.1, -.55, .05, .6]) b.pipe([[x, 1.89, .4], [x, 1.89, -.4]], .009, CHR, 5); for (const x of [-1.1, .6]) b.both(s => b.pipe([[x, 1.82, s * .4], [x, 1.89, s * .4]], .009, CHR, 5));
    b.grid([[[.99, 1.1, .46], [.99, 1.1, -.46]], [[.885, 1.7, .47], [.885, 1.7, -.47]]], GLASS); b.pipe([[.99, 1.1, .47], [.99, 1.1, -.47]], .016, BLK, 6); b.pipe([[1.0, 1.12, .1], [.95, 1.42, .2]], .006, BLK, 4);
    /* seats: driver, and two benches facing each other */
    b.box(.28, .56, 0, .36, .3, .84, PAINT, .02); b.box(.3, .75, 0, .36, .09, .88, REX, .04, 2); b.box(.06, .98, 0, .07, .36, .9, REX, .03, 2); b.box(-.08, .73, 0, .26, .08, .9, REX, .04, 2); b.box(-.08, .56, 0, .22, .28, .86, DARK, .02); b.box(-.85, .58, 0, .42, .3, .82, DARK, .02); b.box(-.84, .76, 0, .46, .09, .92, REX, .04, 2); b.box(-1.09, 1.02, 0, .08, .44, .94, REX, .035, 2);
    b.box(-1.135, .66, 0, .03, .52, 1.0, PAINT, .012); b.box(-1.155, .82, 0, .012, .035, .9, WHT, .004); b.box(-1.155, .62, 0, .012, .15, .23, BLK, .004); b.sign('erick', -1.164, .62, 0, .21, .14, 0, 1); b.box(-1.16, .38, 0, .05, .07, 1.0, BLK, .02); b.box(-1.155, .74, 0, .015, .035, .1, REV, .006); b.sign('erick', 1.273, .58, 0, .18, .12, 0, -1);
    b.ball(1.25, .86, 0, .06, .1, .1, CHR, 14); b.ball(1.28, .86, 0, .042, .084, .084, HEAD, 14); b.box(.86, 1.02, 0, .08, .13, .5, DARK, .02); b.pipe([[-.65, .3, .4], [-.65, .3, -.4]], .03, BLK, 7);
  }
  const erickFork = b => { b.both(s => b.pipe([[0, 0, s * .07], [-.06, .28, s * .07], [-.1, .42, s * .03]], .02, STL, 6)); b.pipe([[-.1, .4, 0], [-.27, .8, 0]], .024, BLK, 6); b.pipe([[-.42, .85, .27], [-.36, .87, .12], [-.29, .82, 0], [-.36, .87, -.12], [-.42, .85, -.27]], .014, CHR, 6); b.both(s => b.pipe([[-.415, .85, s * .2], [-.44, .85, s * .31]], .021, RUB, 7)); const a = []; for (let i = 0; i <= 8; i++) { const t = .1 + i / 8 * 2.6; a.push([.06, .03, -.03, -.06].map((z, k) => [cos(t) * (.275 + (k % 3 ? .015 : 0)), sin(t) * (.275 + (k % 3 ? .015 : 0)), z])); } b.grid(a, PAINT); };

  /* ---------- city bus ---------- */
  function busBody(b) {
    const hl = 5, w = 1.24, r = .48, R = .6, AX = [3.0, -2.75], win = [], PW = 1.17; for (let i = 0; i < 7; i++) win.push([3.42 - i * PW - .02, 3.42 - (i + 1) * PW + .06]); const doors = [[4.42, 3.5], [.32, -.92]];
    const xs = [4.72, ...win.flat(), ...doors.flat(), -4.78]; for (const q of AX) for (let i = 0; i <= 10; i++) xs.push(q + cos(i / 10 * PI) * R); xs.sort((a, c) => c - a); const X = xs.filter((x, i) => !i || xs[i - 1] - x > .02);
    const lv = [[.3], [.42], [.95], [1.16], [1.3], [2.26], [2.36], [2.62], [2.74, .985], [2.8, .93], [2.83, .6], [2.84, 0]];
    const plan = ([y, k = 1]) => { const f = hl - max(0, y - 1.16) * .07 - (y < .5 ? .05 : 0), q = -hl + max(0, y - 1.3) * .03, W = w - max(0, y - 1.3) * .035 - (y < .4 ? .03 : 0), P = [[f, 0], [f - .015, W * .4], [f - .06, W * .75], [f - .14, W * .93], ...X.map(x => [x, W]), [q + .07, W * .95], [q + .015, W * .8], [q, W * .4], [q, 0]]; return [...P, ...P.slice(0, -1).reverse().map(p => [p[0], -p[1]])].map(([x, z]) => { let h = y; if (abs(z) > W * .97) for (const a of AX) if (abs(x - a) < R && y < 1.16) h = max(h, r + sqrt(max(0, R * R - (x - a) ** 2)) + y * .002); return [y > 2.7 ? x * k ** .3 * (k ? 1 : 0) : x, h, z * k]; }); };
    const rows = lv.map(plan), N = rows[0].length - 1, nx = X.length, WHITE = WHT;
    const D = b.door = new VB(); D.at = [4.42, w]; const isDoor = (i, jj) => jj >= 4 && jj < 3 + nx && i > 0 && i < 6 && (X[jj - 4] + X[jj - 3]) / 2 < 4.42 && (X[jj - 4] + X[jj - 3]) / 2 > 3.5, shell = (i, jj) => {
      const left = jj >= N / 2, j = left ? N - 1 - jj : jj, y = (lv[i][0] + lv[i + 1][0]) / 2, side = j >= 4 && j < 3 + nx, x = side ? (X[j - 4] + X[j - 3]) / 2 : 0, base = i < 1 ? PLA : i === 3 ? WHITE : PAINT; if (y > 2.7) return WHITE;
      if (side && left) for (const d of doors) if (x < d[0] && x > d[1]) return i > 0 && i < 6 ? i === 3 ? BLK : GLASS : i ? base : BLK;
      if (i === 4 || i === 5 && !side) { if (j < 3) return GLASS; if (j === 3) return i === 5 ? PAINT : GLASS; if (side) return win.some(q => x < q[0] && x > q[1]) || x > 3.45 && x < 4.4 ? GLASS : BLK; if (j >= 3 + nx + 1) return i === 5 ? PAINT : GLASS; return PAINT; }
      if (i === 6 && j < 3) return BLK; if (i === 3 && j < 3) return GLASS; return base;
    }; b.grid(rows, (i, j) => isDoor(i, j) ? null : shell(i, j)); D.grid(rows, (i, j) => isDoor(i, j) ? shell(i, j) : null); D.box(3.96, .86, w - .05, .82, .8, .03, DARK, .01); D.box(3.62, 1.12, w + .02, .15, .03, .03, CHR, .01); b.box(3.96, .56, 1.02, .8, .05, .3, STL, .01);
    /* floor, seats, poles, all seen through the windows */
    b.box(-.1, .72, 0, 9.5, .5, 1.5, BLK, .02); b.box(-.1, .96, 0, 9.6, .04, 2.36, DARK, .01); for (let i = 0; i < 8; i++) { const x = 2.4 - i * .84; b.both(s => { if (s < 0 && x < .45 && x > -1.1) return; b.box(x, 1.42, s * .78, .42, .08, .8, M('#2f5f8f', .7, 0), .03); b.box(x - .22, 1.72, s * .78, .07, .62, .8, M('#2f5f8f', .7, 0), .03); b.pipe([[x - .2, 1.96, s * .4], [x - .2, 2.5, s * .4]], .016, YEL, 5); }); } b.both(s => b.pipe([[3, 2.45, s * .42], [-4.4, 2.45, s * .42]], .016, YEL, 5));
    b.box(-.6, 2.64, 0, 7.6, .03, .22, M('#fff4dc', .4, 0, { lamp: 4 }), .008);
    b.box(3.85, 1.32, .62, .5, .1, .5, BLK, .03); b.box(3.62, 1.68, .62, .08, .65, .48, BLK, .03); b.box(4.62, 1.2, 0, .3, .26, 2.1, DARK, .06); b.turned(4.32, 1.47, .62, 0, PI / 2, 0, () => b.turned(0, 0, 0, -1.05, 0, 0, () => { b.turn([[.24, -.014], [.255, 0], [.24, .014], [.225, 0], [.24, -.014]], 20, BLK); b.box(0, 0, 0, .46, .04, .02, BLK, .008); }));
    /* front and back */
    b.box(4.985, .44, 0, .14, .24, 2.3, PLA, .05, 2); b.both(s => {
      b.box(4.93, .8, s * .9, .1, .24, .4, BLK, .05, 2); b.turn([[0, .05], [.08, .035], [.095, 0]], 14, HEAD); b.ball(4.965, .8, s * .98, .035, .085, .085, HEAD, 12); b.ball(4.98, .8, s * .8, .035, .08, .08, HEAD, 12); b.box(4.92, .98, s * .95, .06, .05, .22, AMB, .02);
      b.pipe([[4.8, 2.3, s * 1.1], [5.12, 2.36, s * 1.26], [5.16, 2.1, s * 1.36]], .02, BLK, 6); b.box(5.15, 1.95, s * 1.37, .06, .42, .22, BLK, .03, 2); b.box(5.118, 1.95, s * 1.37, .006, .37, .18, CHR, .002); b.turned(4.965, 1.24, s * .5, .0, 0, .07, () => b.pipe([[0, 0, -.4], [0, .5, .1]], .012, BLK, 4));
      b.box(-5.0, .98, s * 1.02, .04, .34, .16, TAIL, .02); b.box(-5.0, .74, s * 1.02, .04, .1, .16, AMB, .02); b.box(-5.0, .63, s * 1.02, .04, .08, .16, REV, .02); b.box(-4.985, 2.48, s * .95, .03, .05, .14, TAIL, .01);
      for (const q of AX) b.pipe(Array.from({ length: 13 }, (_, i) => [q - cos(i / 12 * PI) * R, r + sin(i / 12 * PI) * R, s * w]), .025, PLA, 5);
      b.box(0, .945, s * (w + .004), 9.3, .035, .012, YEL, .004); for (const x of [1.6, -.6, -3.8]) b.box(x, .56, s * (w + .004), .06, .05, .012, AMB, .004);
    });
    b.sign('dest', 4.915, 2.49, 0, 1.75, .22, 0, -1, { lamp: 4 }); b.box(4.88, 2.49, 0, .05, .26, 1.85, BLK, .01); b.sign('dest', -4.985, 2.49, 0, 1.4, .18, 0, 1, { lamp: 4 }); b.box(-4.96, 2.49, 0, .04, .22, 1.5, BLK, .01); b.sign('city', 1.35, 1.06, w + .012, 1.25, .17, 1, 0); b.sign('city', 1.35, 1.06, -w - .012, 1.25, .17, -1, 0); b.sign('bus', 5.062, .47, 0, .52, .12, 0, -1);
    b.box(-5.03, .42, 0, .12, .22, 2.3, PLA, .05, 2); b.box(-5.005, .95, 0, .03, .5, 1.4, BLK, .015); for (let i = 0; i < 7; i++) b.box(-5.022, .76 + i * .065, 0, .02, .02, 1.3, GRY, .005); b.sign('bus', -5.096, .46, 0, .52, .12, 0, 1); b.pipe([[-4.8, .3, .85], [-5.08, .28, .85]], .045, STL, 8);
    b.box(-.8, 2.92, 0, 2.5, .2, 1.5, WHT, .07, 2); b.box(2.6, 2.87, 0, .7, .1, .7, GRY, .04, 2); b.both(s => { b.pipe([[doors[0][1] + .46, 1.0, -w - .008], [doors[0][1] + .46, 2.3, -w + .02]], .02, BLK, 5); b.pipe([[-.3, 1.0, -w - .008], [-.3, 2.3, -w + .02]], .02, BLK, 5); });
  }

  /* ---------- the six vehicles. Speeds in m/s, wheelbase etc. in metres ----------
     acc launch acceleration, bend how early it fades, brk braking, rev reverse speed, lock steering angle, lat sideways pull the driver dares,
     grip tyre limit, slip grip with the handbrake on, ease steering response, roll and dive body movement per m/s2 */
  const KM = 1 / 3.6, CAR_COL = ['#c8ccd0', '#8c1f22', '#22375a', '#f1f1ec', '#3a3d41', '#5e7b8d', '#b9843f'];
  const SPEC = {
    hatch: { name: 'Hatchback', hi: 'हैचबैक', len: 3.86, wid: 1.68, h: 1.52, top: 107 * KM, seat: [-.08, .56, .36], cam: [5.6, 2.2], cols: ['#ecebe5', '#b3262a', ...CAR_COL], body: b => carBody(b, HATCH), man: [carSeat(HATCH)], front: [1.2, .7], rear: [-1.17, .7], r: .31, tw: .19, style: 'alloy', acc: 4.9, bend: 1.5, brk: 9, rev: 9, lock: .62, lat: 7.6, grip: 10, slip: 2.9, ease: 8, roll: .0085, dive: .0055, coast: .75 },
    car: { name: 'Saloon', hi: 'सेडान', len: 4.52, wid: 1.8, h: 1.48, top: 114 * KM, seat: [0, .56, .36], cam: [6.2, 2.2], cols: ['#22375a', ...CAR_COL], body: b => carBody(b, SALOON), man: [carSeat(SALOON)], front: [1.38, .745], rear: [-1.3, .745], r: .33, tw: .2, style: 'alloy', acc: 5.3, bend: 1.7, brk: 9.4, rev: 9, lock: .58, lat: 7.9, grip: 10.5, slip: 2.6, ease: 7, roll: .0075, dive: .005, coast: .65 },
    auto: { name: 'Auto-rickshaw', hi: 'ऑटो', len: 2.64, wid: 1.3, h: 1.75, top: 55 * KM, seat: [.21, .77, 0], eye: -.08, cam: [4.8, 2.2], cols: ['#1f7a45'], fixed: 1, body: autoBody, fork: autoFork, man: [{ hip: [.21, .79, 0], lean: .02, shirt: '#a98f55', long: 1, legs: '#8d7a4c', hands: [[.65, 1.03, .28], [.65, 1.03, -.28]], feet: [[.64, .28, .16], [.64, .28, -.16]], elbow: [-.3, -1, 0] }], front: [1.135, 0], rear: [-.71, .54], r: .235, tw: .12, style: 'small', rake: .3, acc: 2.9, bend: 1.8, brk: 6.4, rev: 4, lock: .78, lat: 5.2, grip: 6.4, slip: 2.2, ease: 9, roll: .02, dive: .009, coast: .7 },
    bike: { name: 'Jawa motorbike', hi: 'जावा मोटरसाइकिल', len: 1.98, wid: .82, h: 1.28, top: 95 * KM, seat: [-.33, .87, 0], cam: [4.2, 1.9], cols: ['#e76a32', '#b32a26', '#2c4f8a', '#1c1e22'], body: bikeBody, fork: bikeFork, man: [rider(false), rider(true)], front: [.68, 0], rear: [-.682, 0], r: .31, tw: .1, style: 'bike', rake: .536, lean: 1, acc: 6.4, bend: 1.6, brk: 8.6, rev: 2.2, lock: .55, lat: 8.6, grip: 10.5, slip: 3.4, ease: 8.5, roll: 0, dive: .006, coast: .7 },
    street: { name: 'Street bike', hi: 'स्ट्रीट बाइक', len: 2.07, wid: .82, h: 1.25, top: 125 * KM, seat: [-.29, .84, 0], cam: [4.3, 1.9], cols: ['#b8141a', '#1b4da6', '#e4e4df', '#17181b'], body: streetBody, fork: streetFork, man: [rider2(false), rider2(true)], front: [.732, 0], rear: [-.732, 0], r: .304, tw: .16, style: 'bike', rake: .425, lean: 1, acc: 7.6, bend: 1.6, brk: 9.4, rev: 2.2, lock: .5, lat: 9, grip: 11, slip: 3.5, ease: 8.8, roll: 0, dive: .006, coast: .7 },
    scooter: { name: 'Vespa scooter', hi: 'वेस्पा स्कूटर', len: 1.83, wid: .84, h: 1.25, top: 85 * KM, seat: [-.27, .8, 0], cam: [4.2, 1.9], cols: ['#5f9fd6', '#efe6cf', '#c23a30', '#2f8f7a'], body: vespaBody, fork: vespaFork, man: [rider3(false), rider3(true)], front: [.6705, 0], rear: [-.5924, 0], r: .2213, tw: .11, style: 'bike', rake: .3, lean: 1, acc: 4.4, bend: 1.7, brk: 7.4, rev: 2, lock: .62, lat: 7.6, grip: 9.4, slip: 3.2, ease: 9, roll: 0, dive: .006, coast: .8 },
    cruiser: { name: 'Cruiser', hi: 'क्रूज़र बाइक', len: 2.3, wid: .96, h: 1.33, top: 130 * KM, seat: [-.42, .67, 0], cam: [4.5, 1.9], cols: ['#8c1414', '#17181b', '#1f3f7a', '#c8c9cc'], body: cruiserBody, fork: cruiserFork, man: [rider4(false), rider4(true)], front: [.8335, 0], rear: [-.82, 0], r: .319, tw: .14, style: 'bike', rake: .59, lean: 1, acc: 6, bend: 1.6, brk: 8.2, rev: 2, lock: .46, lat: 8, grip: 10, slip: 3.4, ease: 9, roll: 0, dive: .006, coast: .75 },
    erick: { name: 'E-rickshaw', hi: 'ई-रिक्शा', len: 2.6, wid: 1.14, h: 1.92, top: 28 * KM, seat: [.28, .84, 0], cam: [4.9, 2.2], cols: ['#2f79b5', '#c03a30', '#3f9a62', '#e0b133'], body: erickBody, fork: erickFork, man: [{ hip: [.28, .84, 0], lean: .03, shirt: '#d9d4c6', long: 1, legs: '#4b4f57', hands: [[.67, 1.09, .29], [.67, 1.09, -.29]], feet: [[.72, .42, .14], [.72, .42, -.14]], elbow: [-.3, -1, 0] }], front: [1.08, 0], rear: [-.82, .47], r: .24, tw: .075, style: 'small', rake: .3, acc: 1.9, bend: 2.4, brk: 4.6, rev: 2.5, lock: .8, lat: 3.6, grip: 5, slip: 2.2, ease: 8, roll: .02, dive: .01, coast: .6 },
    bus: { name: 'City bus', hi: 'सिटी बस', len: 10.2, wid: 2.5, h: 3.02, top: 65 * KM, seat: [3.85, 1.42, .62], cam: [12.5, 4.6], cols: ['#d8433a', '#2f86a0', '#4e9a58'], body: busBody, man: [{ hip: [3.87, 1.44, .62], lean: -.04, shirt: '#7d8a5a', long: 1, legs: '#5a5648', hands: [[4.25, 1.5, .84], [4.25, 1.5, .4]], feet: [[4.4, 1.0, .72], [4.38, 1.0, .5]] }], front: [3.0, 1.05], rear: [-2.75, 1.05], r: .48, tw: .28, style: 'bus', acc: 1.75, bend: 2, brk: 6, rev: 4, lock: .72, lat: 3.4, grip: 6.5, slip: 3, ease: 4.2, roll: .014, dive: .007, coast: .4 },
  };

  /* ---------- downloaded cars (zaz.js, coupe.js): the model brings body, glass, door and one wheel; plates and the driver are ours.
     Seats, hands and feet are judged by eye. swing -1: the door is hinged at the back ---------- */
  const plates = (xf, yf, xr, yr, w) => b => { b.sign('hatch', xf, yf, 0, w, w * .235, 0, -1); b.sign('hatch', xr, yr, 0, w, w * .235, 0, 1); };
  const sits = (x, y, z, o) => Object.assign({ hip: [x, y, z], lean: -.12, shirt: '#a98f55', long: 1, legs: '#39414f', hands: [[x + .42, y + .3, z + .15], [x + .42, y + .3, z - .15]], feet: [[x + .7, y - .26, z + .1], [x + .7, y - .26, z - .08]], elbow: [-.2, -1, .4] }, o);
  Object.assign(SPEC, {
    zaz: { name: 'Vintage car', hi: 'पुरानी कार', len: 3.29, wid: 1.47, h: 1.5, top: 84 * KM, seat: [-.03, .5, .3], cam: [5.2, 2.2], cols: ['#b5652a', '#e8e2cf', '#7fa8c9', '#3f7a5a', '#8c1f22', '#d9d9d4'], pack: ZAZ, inside: 1, hinge: [-.32, .72], swing: -1, body: plates(1.522, .32, -1.78, .32, .34), man: [sits(-.03, .5, .3, { hands: [[.45, .8, .44], [.45, .8, .16]], feet: [[.72, .26, .38], [.72, .26, .22]] })], front: [1.01, .628], rear: [-1.01, .628], r: .254, tw: .143, style: 'alloy', acc: 3.3, bend: 1.6, brk: 7.6, rev: 6, lock: .62, lat: 6.6, grip: 8.4, slip: 2.6, ease: 8, roll: .012, dive: .008, coast: .8 },
    coupe: { name: 'Sports coupé', hi: 'स्पोर्ट्स कार', len: 4.31, wid: 1.84, h: 1.33, top: 186 * KM, seat: [-.3, .36, .37], cam: [6, 2.1], cols: ['#e9e9e4', '#b3262a', '#1f3f7a', '#e0a21a', '#2b2d31', '#5f7f8d'], pack: COUPE, body: plates(2.165, .3, -2.0, .71, .46), man: [sits(-.3, .36, .37)], front: [1.26, .76], rear: [-1.26, .76], r: .317, tw: .25, style: 'alloy', acc: 7.4, bend: 1.9, brk: 10.8, rev: 9, lock: .56, lat: 9.4, grip: 12.4, slip: 2.4, ease: 8, roll: .0055, dive: .004, coast: .6 },
  });
  /* ---------- the buses (townbus.js, erga.js, coach.js) take the place of the old drawn bus: three models, one kind of vehicle (isBus). Windows are dark and nothing is inside.
     dual: the back axle has a second wheel this far inboard. Seats, signs and plates are placed by eye ---------- */
  const busMan = (x, y, z) => ({ hip: [x, y, z], lean: -.04, shirt: '#7d8a5a', long: 1, legs: '#5a5648', hands: [[x + .38, y + .06, z + .22], [x + .38, y + .06, z - .22]], feet: [[x + .53, y - .44, z + .1], [x + .51, y - .44, z - .12]] });
  const busSigns = ({ f, r, p = [.52, .12], dest, back, city }) => b => { b.sign('bus', f[0], f[1], 0, p[0], p[1], 0, -1); b.sign('bus', r[0], r[1], 0, p[0], p[1], 0, 1); if (dest) b.sign('dest', dest[0], dest[1], 0, dest[2], dest[3], 0, -1, { lamp: 4 }); if (back) b.sign('dest', back[0], back[1], 0, back[2], back[3], 0, 1, { lamp: 4 }); if (city) for (const t of [1, -1]) b.sign('city', city[0], city[1], t * city[2], city[3], city[4], t, 0); };
  Object.assign(SPEC, {
    bus: { name: 'City bus', hi: 'सिटी बस', len: 12.08, wid: 2.5, h: 2.99, top: 65 * KM, seat: [4.85, 1.4, .72], cam: [14, 4.8], cols: ['#d8433a', '#2f86a0', '#4e9a58'], pack: TOWNBUS, drawn: 1, dual: .34, body: busSigns({ f: [6.05, .62], r: [-5.99, 1.28], dest: [5.84, 2.76, 1, .16], city: [-3.17, 1.364, 1.26, 1.9, .29] }), man: [busMan(4.85, 1.4, .72)], front: [3.227, 1.04], rear: [-2.371, 1.08], r: .536, tw: .3, style: 'bus', acc: 1.75, bend: 2, brk: 6, rev: 4, lock: .72, lat: 3.4, grip: 6.5, slip: 3, ease: 4.2, roll: .014, dive: .007, coast: .4 },
    lowbus: { name: 'Low-floor bus', hi: 'लो-फ़्लोर बस', len: 10.43, wid: 2.48, h: 2.83, top: 70 * KM, seat: [3.95, 1.3, .7], cam: [12.5, 4.6], cols: ['#8fc23a'], fixed: 1, pack: ERGA, dual: .256, body: busSigns({ f: [5.225, .435], r: [-5.225, .76], p: [.58, .16], dest: [5.23, 2.5, 1.25, .19], back: [-5.225, 2.55, 1.05, .19] }), man: [busMan(3.95, 1.3, .7)], front: [2.911, 1.069], rear: [-2.431, 1.066], r: .456, tw: .287, style: 'bus', acc: 1.75, bend: 2, brk: 6, rev: 4, lock: .72, lat: 3.4, grip: 6.5, slip: 3, ease: 4.2, roll: .014, dive: .007, coast: .4 },
    coach: { name: 'Coach', hi: 'कोच बस', len: 14.85, wid: 2.55, h: 3.84, top: 100 * KM, seat: [6.2, 1.3, .75], cam: [17, 5.4], cols: ['#f0efe8', '#d8433a', '#2f86a0', '#c9ccd0'], pack: COACH, dual: .37, body: busSigns({ f: [7.44, .5], r: [-7.44, .6] }), man: [busMan(6.2, 1.3, .75)], front: [4.586, 1.079], rear: [-2.416, 1.07], r: .521, tw: .38, style: 'bus', acc: 1.9, bend: 2, brk: 6.2, rev: 4, lock: .7, lat: 3.4, grip: 6.5, slip: 3, ease: 4, roll: .012, dive: .006, coast: .4 },
  });
  const packCar = (kind, l) => { const k = kind + l; if (DONE[k]) return DONE[k]; const s = SPEC[kind], Q = s.pack, W = (z, d) => geoOf(q => wheel(q, z, d, s.r, s.tw, s.style)).geo() /* drawn: our own round wheel, where the model's does not slim well */, w = s.drawn ? W(0, 1) : Q.geo(l, 'wheel'), wl = s.drawn ? W(0, -1) : w.clone().rotateY(PI), z = s.rear[1], d = Q.geo(l, 'door'); return DONE[k] = { tint: {}, body: JAWA.add(Q.geo(l, 'body'), geoOf(s.body).geo()), glass: Q.geo(l, 'glass'), door: d, pane: d && Q.geo(l, 'dglass'), hinge: s.hinge, man: s.man.map(o => geoOf(b => person(b, o)).geo()), front: [w, wl], rear: s.dual ? JAWA.add(JAWA.add(w.clone().translate(0, 0, z), wl.clone().translate(0, 0, -z)), JAWA.add(w.clone().translate(0, 0, z - s.dual), wl.clone().translate(0, 0, s.dual - z))) : JAWA.add(w.clone().translate(0, 0, z), wl.clone().translate(0, 0, -z)) }; };

  /* ---------- building: shapes are made once per kind, colours once per colour ---------- */
  const DONE = {}, geoOf = f => { const b = new VB(); f(b); return b; };
  function shapes(kind, level) {
    if (isBike(kind)) return twoWheel(kind, level || 0);
    if (kind === 'auto') return tuk(level || 0);
    if (SPEC[kind].pack) return packCar(kind, level || 0);
    if (DONE[kind]) return DONE[kind]; const s = SPEC[kind], b = geoOf(s.body), [fx, fz] = s.front, [rx, rz] = s.rear, W = l => geoOf(q => l.forEach(([z, d]) => wheel(q, z, d, s.r, s.tw, s.style))).geo();
    return DONE[kind] = { tint: {}, door: b.door && b.door.geo(), pane: b.door && b.door.geo('glass'), hinge: b.door && b.door.at, body: b.geo(), glass: b.geo('glass'), fork: s.fork && geoOf(s.fork).geo(), man: s.man.map(o => geoOf(b => person(b, o)).geo()), front: fz ? [W([[0, 1]]), W([[0, -1]])] : [W([[0, 1]])], rear: rz ? W(kind === 'bus' ? [[rz, 1], [-rz, -1], [rz - .3, 1], [.3 - rz, -1]] : [[rz, 1], [-rz, -1]]) : W([[0, 1]]) };
  }
  /* the auto-rickshaw: its own body, our round wheels */
  const tuk = l => { const k = 'auto' + l; if (DONE[k]) return DONE[k]; const s = SPEC.auto, W = L => geoOf(q => L.forEach(([z, d]) => wheel(q, z, d, s.r, s.tw, s.style))).geo(), z = s.rear[1]; return DONE[k] = { tint: {}, body: JAWA.add(TUKTUK.geo(l, 'body'), geoOf(s.body).geo()), glass: TUKTUK.geo(0, 'glass'), fork: JAWA.add(TUKTUK.geo(l, 'fork'), geoOf(s.fork).geo()), man: s.man.map(o => geoOf(b => person(b, o)).geo()), front: [W([[0, 1]])], rear: W([[z, 1], [-z, -1]]) }; };
  /* the motorbike at one of three levels of detail; `bare` is the fork without mirrors and dial */
  const twoWheel = (kind, l) => { const k = kind + l; if (DONE[k]) return DONE[k]; const s = SPEC[kind], Q = { bike: JAWA, street: NAKED, scooter: VESPA, cruiser: CRUISER }[kind], x = geoOf(s.body).geo(), y = geoOf(s.fork).geo(), f = Q.geo(l, 'fork'); return DONE[k] = { tint: {}, body: JAWA.add(Q.geo(l, 'body'), x), fork: JAWA.add(kind === 'scooter' || kind === 'cruiser' ? JAWA.add(f, Q.geo(l, 'mir')) : f, y), bare: f, man: s.man.map(o => geoOf(b => person(b, o)).geo()), front: [Q.geo(l, 'front')], rear: Q.geo(l, 'rear') }; };
  const tinted = (D2, part, c) => { const id = part + c; if (D2.tint[id]) return D2.tint[id]; const g = D2[part], n = new T3.BufferGeometry(), a = g.attributes.color.array.slice(), k = col(c); g.userData.paint.forEach((p, i) => { if (p) for (let q = 0; q < 3; q++) a[i * 3 + q] = k[q]; }); for (const q in g.attributes) n.setAttribute(q, g.attributes[q]); n.setAttribute('color', new T3.BufferAttribute(a, 3)); n.setIndex(g.index); n.boundingSphere = g.boundingSphere; return D2.tint[id] = n; };
  function build(kind, colour) {
    const s = SPEC[kind], q = shapes(kind), c = s.fixed || colour == null ? s.cols[0] : '#' + new T3.Color(colour).getHexString(), g = new T3.Group(), lean = new T3.Group(), body = new T3.Group(), P = { s, lean, body, turn: [], spin: 0 }, mesh = (geo, to, cast = 1, mat = BODY) => { const m = new T3.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = !!cast; to.add(m); return m; };
    g.name = kind; g.add(lean); lean.add(body); P.shell = mesh(tinted(q, 'body', c), body); if (q.glass) P.glass = mesh(q.glass, body, 0, PANE);
    if (q.door) { const p = P.door = new T3.Group(), i = new T3.Group(), [hx, hz] = q.hinge; p.position.set(hx, 0, hz); i.position.set(-hx, 0, -hz); body.add(p); p.add(i); P.leaf = mesh(tinted(q, 'door', c), i); mesh(q.pane, i, 0, PANE); }
    const [fx, fz] = s.front; q.front.forEach((geo, i) => { const p = new T3.Group(); p.position.set(fx, s.r, i ? -fz : fz); lean.add(p); if (q.fork) mesh(tinted(q, 'fork', c), p); P.turn.push([p, mesh(geo, p)]); });
    P.axis = new V3(-sin(s.rake || 0), cos(s.rake || 0), 0); P.back = mesh(q.rear, lean); P.back.position.set(s.rear[0], s.r, 0);
    P.man = q.man.map(m => { const e = mesh(m, body); e.visible = false; return e; });
    P.shade = new T3.Mesh(FLOOR, SHADM); P.shade.scale.set(s.len * 1.14, 1, s.wid * 1.4); P.shade.position.y = .02; g.add(P.shade); P.shade.visible = false;
    P.pool = new T3.Mesh(FLOOR, LIGHTM); const L = isBus(kind) ? 22 : kind === 'erick' ? 9 : 17; P.pool.scale.set(L, 1, isBike(kind) ? 5 : 8); P.pool.position.set(s.len / 2 + L / 2 - .3, .03, 0); P.pool.visible = false; g.add(P.pool);
    /* the full motorbike is only worth drawing close up */
    if (isBike(kind)) { let now = 0; P.bare = () => tinted(shapes(kind, 0), 'bare', c); P.detail = l => { if (l === now) return; now = l; const d = shapes(kind, l), [t, w] = P.turn[0]; P.shell.geometry = tinted(d, 'body', c); t.children[0].geometry = tinted(d, 'fork', c); w.geometry = d.front[0]; P.back.geometry = d.rear; }; }
    g.userData.parts = P; if (s.lean) lean.rotation.x = -.16; return g;
  }
  const VEHICLES = {}; for (const k in SPEC) VEHICLES[k] = Object.assign(SPEC[k], { kind: k, build: c => build(k, c) });

  /* ---------- handling ----------
     v runs along the heading, veh.slide across it (both at the back axle). Short fixed-size substeps keep every frame rate the same. */
  function driveVehicle(veh, input, dt, surface) {
    const s = SPEC[veh.kind], gas = clamp(+input.gas || 0, -1, 1), wish = clamp(+input.steer || 0, -1, 1), hand = !!input.hand, dirt = surface === 'dirt'; dt = clamp(+dt || 0, 0, .25); if (!dt) return;
    const L = s.front[0] - s.rear[0], off = -s.rear[0], T = s.top * 1.012 * (dirt ? .55 : 1), grip = (dirt ? .62 : 1) * (hand ? s.slip : s.grip), lat = s.lat * (dirt ? .62 : 1) * (hand ? 1.7 : 1), brk = s.brk * (dirt ? .62 : 1), n = Math.ceil(dt / .0084), h = dt / n;
    let v = +veh.v || 0, w = +veh.slide || 0, st = +veh.steer || 0, yaw = +veh.yaw || 0, x = veh.x, z = veh.z; if (veh.last !== undefined && abs(v - veh.last) > .5) w *= .3; const car = s.style !== 'bike'; let gr = veh.gr === undefined ? grip : veh.gr;   /* drift: cars only; gr is the grip the back tyres have right now */   // the core stopped us: a collision
    for (let i = 0; i < n; i++) {
      const back = v < 0, sp = abs(v); let a = 0, stop = false;
      if (hand) { const pw = car && gas * v > 0; a = -sign(v) * brk * (pw ? .2 : .5); stop = true; if (gas * v > 0) a += gas * s.acc * (car ? .6 : .35); }
      else if (gas > 0 && v > -.05) a = max(-3.5, gas * s.acc * (1 - (max(0, v) / T) ** s.bend)) * (dirt ? .8 : 1);
      else if (gas < 0 && v < .05) a = max(-3.5, -gas * s.acc * .7 * (1 - sp / s.rev)) * -1;
      else if (gas) { a = -sign(v) * brk * abs(gas); stop = true; }
      if (!gas || hand) { a -= sign(v) * (s.coast + sp * .035 + (dirt ? 1.6 : 0)); stop = true; }
      const was = v; v += a * h; if (stop && v * was <= 0) v = 0;
      /* steering: full lock when slow, then only as much as the tyres can hold */
      const lim = min(s.lock, atan(L * lat / max(v * v, .01))), to = wish * lim; st += (to - st) * (1 - exp(-h * s.ease * (wish * st < 0 || !wish ? 1.5 : 1)));
      let turn = v * Math.tan(st) / L; const drift = abs(Math.atan2(w, max(abs(v), .5))); const dl = car ? .95 : .55; if (hand && car) turn *= 1.5; if (drift > dl) turn *= clamp(1 - (drift - dl) / .5, .1, 1);
      { const gt = car && !hand && gas > .5 && abs(w) > 1.2 ? grip * .5 : grip; gr = gt <= gr || !car ? gt : gr + (gt - gr) * (1 - exp(-h * 2.4)); }   /* grip comes back slowly after the handbrake, slower still with the throttle down */
      const dy = turn * h, c = cos(dy), q = sin(dy), speed = hypot(v, w); let v1 = v * c + w * q, w1 = w * c - v * q; const cut = gr * h; if (abs(w1) <= cut) { w1 = 0; v1 = (v1 < 0 ? -1 : 1) * speed; } else w1 -= sign(w1) * cut;
      const m = yaw + dy / 2, C = cos(m), Q = sin(m), side = (w + w1) / 2 + turn * off, vm = (was + v1) / 2; x += (vm * C - side * Q) * h; z += (vm * Q + side * C) * h; yaw += dy; v = v1; w = w1;
    }
    if (v !== v || w !== w || st !== st || x !== x || z !== z) return; Object.assign(veh, { v, last: v, slide: w, steer: st, yaw, x, z, gr }); veh.hand = hand; veh.dirt = dirt; veh.gas = gas; veh.braking = hand || gas < 0 && v > .15 || gas > 0 && v < -.15;
  }

  /* ---------- what you see: place, wheels, steering, leaning, lamps ---------- */
  function poseVehicle(veh, dt) {
    const g = veh.g, P = g && g.userData.parts; if (!P) return; const s = P.s, v = +veh.v || 0, yaw = +veh.yaw || 0, st = +veh.steer || 0; g.position.set(veh.x, veh.y || 0, veh.z); g.rotation.y = -yaw; g.rotation.z = veh.pitch || 0;
    if (dt > 0) {
      if (P.v === undefined) { P.v = v; P.yaw = yaw; P.roll = s.lean ? P.lean.rotation.x : 0; P.rollV = P.dip = P.dipV = 0; }
      const ax = clamp((v - P.v) / dt, -12, 12); let d = yaw - P.yaw; d -= 2 * PI * Math.round(d / (2 * PI)); const ay = clamp(d / dt * v, -12, 12); P.v = v; P.yaw = yaw;
      const lean = s.lean ? (veh.driver ? abs(v) < .6 ? -.07 : clamp(atan(ay / 9.81) * .95, -.8, .8) : -.16) : -ay * s.roll, dip = ax * s.dive, n = Math.ceil(min(dt, .1) / .009), h = min(dt, .1) / n, om = s.lean ? 9 : 10, z = s.lean ? .95 : .55;
      for (let i = 0; i < n; i++) { P.rollV += ((lean - P.roll) * om * om - 2 * z * om * P.rollV) * h; P.roll += P.rollV * h; P.dipV += ((dip - P.dip) * 100 - 11 * P.dipV) * h; P.dip += P.dipV * h; }
      P.dist = ((P.dist || 0) + v * dt) % 6283.2; P.spin -= v * dt / s.r; if (!veh.hand) P.rear = (P.rear || 0) - v * dt / s.r;
    }
    const D3 = P.dist || 0, sp = min(abs(v), 14), k = (veh.dirt ? .0011 : .00016) * sp; (s.lean ? P.lean : P.body).rotation.x = (P.roll || (s.lean && !veh.driver ? -.16 : 0)) + k * sin(D3 * 1.7) * .8; P.body.rotation.z = (P.dip || 0) + k * sin(D3 * 1.1 + 1) * .5; P.body.position.y = k * sin(D3 * 2.3) * 1.3;
    for (const [p, w] of P.turn) { p.quaternion.setFromAxisAngle(P.axis, -st); w.rotation.z = P.spin % (2 * PI); } P.back.rotation.z = (P.rear || 0) % (2 * PI);
    const own = veh.driver && !(typeof SANJAY !== 'undefined' && RM.veh === veh) && !(typeof RM !== 'undefined' && RM.first && RM.veh === veh), foot = P.man.length > 1 && abs(v) < .6 ? 1 : 0; P.man.forEach((m, i) => m.visible = !!own && i === foot);   // hidden when looking out of the driver's eyes
    if (s.inside && P.glass) { const out = !(typeof RM !== 'undefined' && RM.first && RM.veh === veh); P.glass.visible = out; if (P.leaf) P.leaf.parent.children[1].visible = out; }   /* from the driver's seat the tinted panes would only darken the view */
    const on = !!veh.driver, dark = on && SKY.night > .2; P.shade.visible = !sun.castShadow; P.pool.visible = dark; if (P.lamps) P.own.userData.dusk.value = dark ? .07 * SKY.night : 0; if (P.lamps) P.lamps.value.set(dark ? 3.2 : 0, (dark ? .4 : 0) + (on && veh.braking ? 4.5 : 0), on && v < -.1 ? 2 : 0, dark ? 1.3 : on ? .5 : 0);
  }
  /* a driven vehicle gets its own copy of the body material, because its lamps are its own; parked ones share */
  function setDriver(veh, on) {
    const P = veh.g && veh.g.userData.parts; veh.driver = !!on; if (!P) return; P.man.forEach((m, i) => m.visible = !!on && typeof SANJAY === 'undefined' && i === (P.man.length > 1 && abs(veh.v || 0) < .6 ? 1 : 0));
    if (on && !P.lamps) { P.own = P.own || skin(); P.lamps = P.own.userData.lamps; P.shell.material = P.own; if (P.leaf) P.leaf.material = P.own; if (P.turn[0][0].children.length > 1) P.turn[0][0].children[0].material = P.own; }
    if (!on) { veh.braking = veh.hand = false; if (P.lamps) { P.lamps.value.set(0, 0, 0, 0); P.own.userData.dusk.value = 0; } P.pool.visible = false; }
  }
  /* optional: aim the game's one spotlight along the road ahead of this vehicle */
  function vehicleBeam(veh) { const s = SPEC[veh.kind], c = cos(veh.yaw), q = sin(veh.yaw), y = (veh.y || 0) + (isBus(veh.kind) ? 1.2 : .9), a = s.len / 2 + .2; beam.position.set(veh.x + c * a, y, veh.z + q * a); beam.target.position.set(veh.x + c * (a + 24), y - 1.6, veh.z + q * (a + 24)); }

  /* ---------- sound: a short loop of engine strokes, played faster as the engine speeds up ----------
     lo, hi strokes per second at idle and flat out · ring the two notes each stroke rings at · dec how long · grit noise share · gears top speed of each as a share of the vehicle's */
  const ENG = {
    hatch: { lo: 27, hi: 150, ring: [105, 240], dec: 85, grit: .1, cut: [330, 1500], vol: .34, gears: [.2, .37, .57, .8, 1.05] },
    car: { lo: 25, hi: 132, ring: [82, 190], dec: 70, grit: .07, cut: [260, 1250], vol: .34, gears: [.22, .4, .62, .84, 1.05] },
    auto: { lo: 14, hi: 58, ring: [150, 420], dec: 62, grit: .32, cut: [800, 2300], vol: .36, gears: [.3, .55, .8, 1.05] },
    bike: { lo: 15, hi: 92, ring: [120, 330], dec: 55, grit: .2, cut: [600, 2600], vol: .36, gears: [.22, .4, .6, .82, 1.05] },
    scooter: { lo: 19, hi: 96, ring: [170, 460], dec: 78, grit: .16, cut: [620, 2300], vol: .3, gears: [.45, 1.05] },
    cruiser: { lo: 16, hi: 112, ring: [110, 300], dec: 70, grit: .22, cut: [500, 2200], vol: .4, gears: [.22, .38, .56, .78, 1.05] },
    street: { lo: 24, hi: 168, ring: [150, 420], dec: 80, grit: .13, cut: [650, 3400], vol: .34, gears: [.2, .34, .5, .67, .85, 1.05] },
    bus: { lo: 21, hi: 78, ring: [62, 148], dec: 45, grit: .36, cut: [420, 1300], vol: .46, gears: [.16, .3, .5, .75, 1.05] },
    lowbus: { lo: 22, hi: 82, ring: [66, 156], dec: 45, grit: .3, cut: [420, 1400], vol: .44, gears: [.16, .3, .5, .75, 1.05] },
    coach: { lo: 19, hi: 74, ring: [56, 138], dec: 48, grit: .26, cut: [380, 1200], vol: .46, gears: [.12, .22, .36, .52, .7, .88, 1.05] },
    erick: { hum: 1, lo: 40, hi: 330, vol: .085 },
    zaz: { lo: 19, hi: 96, ring: [118, 300], dec: 70, grit: .22, cut: [420, 1500], vol: .34, gears: [.25, .48, .75, 1.05] },
    coupe: { lo: 27, hi: 176, ring: [92, 228], dec: 78, grit: .1, cut: [330, 2000], vol: .36, gears: [.16, .28, .42, .58, .78, 1.05] },
  };
  const E = {}, BUFS = {};
  function strokes(c, k) {                             // sixteen strokes, none quite like the next
    if (BUFS[k] && BUFS[k].sampleRate === c.sampleRate) return BUFS[k]; const e = ENG[k], per = Math.round(c.sampleRate / e.lo), n = per * 16, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let r = 11; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (let q = 0; q < 16; q++) { const at0 = q * per + Math.round((rn() - .5) * per * .05), g = .82 + rn() * .36; let lp = 0; for (let i = 0; i < per * 2.5; i++) { const t = i / c.sampleRate, x = exp(-t * e.dec); lp += (rn() * 2 - 1 - lp) * .35; const y = g * min(1, i / 24) * x * (sin(2 * PI * e.ring[0] * t) + .55 * sin(2 * PI * e.ring[1] * t + .7) + lp * e.grit * 4); d[(at0 + i + n) % n] += y; } }
    let top = 0; for (const x of d) top = max(top, abs(x)); for (let i = 0; i < n; i++) d[i] /= top; return BUFS[k] = b;
  }
  const hiss = c => { if (BUFS.hiss && BUFS.hiss.sampleRate === c.sampleRate) return BUFS.hiss; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return BUFS.hiss = b; };
  function hush() { if (!E.kind) return; const t = E.c.currentTime; for (const g of E.gains) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .04); } for (const s of E.src) s.stop(t + .4); E.kind = null; }
  function wake(k) {
    const c = S.c, e = ENG[k], G = (to, v = 0) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, to, q = .7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, play = (buf, to) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(); return s; };
    Object.assign(E, { c, kind: k, src: [], gains: [], rev: 0, gear: 0 }); const eg = G(S.m), wg = G(S.m), sg = G(S.m); E.eg = eg; E.wg = wg; E.sg = sg; E.gains = [eg, wg, sg];
    if (e.hum) { E.f = F('lowpass', 900, eg); E.osc = [[1, 'triangle', .8], [2.02, 'sine', .45], [5.03, 'sine', .22]].map(([m, type, v]) => { const o = c.createOscillator(); o.type = type; o.frequency.value = e.lo * m; o.connect(G(E.f, v)); o.start(); E.src.push(o); return [o, m]; }); }
    else { E.f = F('lowpass', e.cut[0], eg); E.loop = play(strokes(c, k), E.f); E.src.push(E.loop); }
    E.wf = F('lowpass', 300, wg); E.src.push(play(hiss(c), E.wf)); const sk = F('bandpass', 1150, sg, 5); E.src.push(play(hiss(c), sk));
  }
  function vehicleSound(veh, input, dt) {
    if (!veh || !S.c || !S.m || !ENG[veh.kind]) { hush(); return; } if (E.kind !== veh.kind || E.c !== S.c) { hush(); wake(veh.kind); }
    const e = ENG[E.kind], s = SPEC[E.kind], t = S.c.currentTime, sp = abs(veh.v || 0) / s.top, load = input && !input.hand ? max(0, (input.gas || 0) * (veh.v < -.1 ? -1 : 1), veh.v < .1 ? -(input.gas || 0) : 0) : 0, set = (p, v, k = .06) => p.setTargetAtTime(v, t, k); dt = clamp(dt || .016, .001, .1);
    if (e.hum) { const f = lerp(e.lo, e.hi, min(1.1, sp)); for (const [o, m] of E.osc) set(o.frequency, f * m); set(E.eg.gain, e.vol * min(1, sp * 5 + load * .4) * (.55 + .45 * load)); set(E.f.frequency, 500 + 1500 * sp); }
    else {
      const G = e.gears; if (veh.v < 0) E.gear = 0; else { while (E.gear < G.length - 1 && sp > G[E.gear]) E.gear++; while (E.gear > 0 && sp < G[E.gear - 1] * .82) E.gear--; }
      const want = clamp(max(sp / G[E.gear] * .94, load * (E.gear ? .3 : .34)), 0, 1.05); E.rev += (want - E.rev) * (1 - exp(-dt * (want > E.rev ? 7 : 9))); E.load = lerp(E.load || 0, load, 1 - exp(-dt * 9));
      set(E.loop.playbackRate, lerp(1, e.hi / e.lo, E.rev), .03); set(E.f.frequency, lerp(e.cut[0], e.cut[1], clamp(E.rev * .55 + E.load * .5, 0, 1))); set(E.eg.gain, e.vol * (.5 + .22 * E.rev + .4 * E.load));
    }
    set(E.wg.gain, min(.3, sp * s.top / 30 * .22 * (veh.dirt ? 2 : 1))); set(E.wf.frequency, (veh.dirt ? 260 : 380) + sp * s.top * 22); const sk = clamp((abs(veh.slide || 0) - .8) / 5, 0, 1); set(E.sg.gain, veh.dirt ? 0 : sk * .5, .04);
  }
  const HORN = { hatch: [[415, 523], .42, 'square', 1900], car: [[349, 440], .5, 'sawtooth', 1700], auto: [[560, 590], .24, 'square', 1500], bike: [[466], .3, 'square', 2100], street: [[494, 587], .3, 'square', 2300], scooter: [[523], .24, 'square', 1900], cruiser: [[392, 494], .34, 'square', 1800], erick: [[880, 1108], .16, 'triangle', 3200, 2], bus: [[233, 294, 349], .8, 'sawtooth', 1300], lowbus: [[247, 311, 370], .7, 'sawtooth', 1400], coach: [[196, 247, 294], .9, 'sawtooth', 1200], zaz: [[392, 494], .4, 'square', 1500], coupe: [[415, 523], .42, 'sawtooth', 2000] };
  let hornT = 0, hornC = null;
  function vehicleHorn(veh) {
    if (!veh || !S.c || !S.m) return; const c = S.c, t = c.currentTime, [F, d, type, cut, rep = 1] = HORN[veh.kind] || HORN.hatch; if (hornC === c && t < hornT) return; hornC = c; hornT = t + d * rep + .06 * (rep - 1) + .03;
    for (let i = 0; i < rep; i++) { const a = t + i * (d + .06), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.3 / F.length, a + .012); g.gain.setValueAtTime(.3 / F.length, a + d - .05); g.gain.linearRampToValueAtTime(0, a + d); f.connect(g).connect(S.m); for (const q of F) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(q * .96, a); o.frequency.linearRampToValueAtTime(q, a + .04); o.connect(f); o.start(a); o.stop(a + d + .02); } }
  }
  return { VEHICLES, driveVehicle, poseVehicle, setDriver, vehicleSound, vehicleHorn, vehicleBeam, vehicleKit: { shapes, geoOf, person, SPEC, ATLAS } };
})();
