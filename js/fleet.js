/* Everyone else's vehicles: the same detailed models the player drives (vehicles.js), drawn many at a time.
   Near ones are complete, with glass, turning wheels and people inside; further away the same shapes are simplified twice.
   FLEET.begin(); FLEET.add(kind, x, y, z, yaw, colour, { roll, brake, on, seed }); FLEET.end() once a frame. */
'use strict';
const FLEET = typeof vehicleKit === 'undefined' ? null : (() => {
  const { shapes, geoOf, person, SPEC, ATLAS } = vehicleKit, KEYS = ['hatch', 'car', 'auto', 'bike', 'street', 'scooter', 'cruiser', 'erick', 'bus', 'lowbus', 'coach', 'zaz', 'coupe'], MAX = { hatch: 70, car: 70, auto: 60, bike: 130, street: 60, scooter: 50, cruiser: 40, erick: 60, bus: 20, lowbus: 20, coach: 20, zaz: 30, coupe: 24 }, kits = {}, NIGHT = { value: 0 }, BLINK = { value: 0 };
  /* what a point belongs to: 0 fixed, 1 painted, 2 driver, 3 driver's shirt, 4 wheel, 5 number plate, 6 passenger, 7 passenger's shirt, 8 helmet */
  const SHIRT = { hatch: '#a98f55', car: '#a98f55' };

  /* the painted sheet again, with six more sets of number plates below it */
  const L2 = 'ABCDEFGHJKLMNPQRSTUVWXYZ', rn = (() => { let r = 77; return n => (r = r * 16807 % 2147483647) % n; })(), num = () => `Q${L2[rn(24)]}`, dig = () => String(1000 + rn(8999));
  const SHEET = canvas(2048, 2560, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 2048, 1024); g.drawImage(ATLAS.image, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    const put = (x, y, w, h, bg, ink, t, px) => { g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.fillStyle = ink; g.font = `800 ${px}px Mukta,"Nirmala UI",Arial,sans-serif`; t.split('|').forEach((s, i, a) => g.fillText(s, x + w / 2, y + h / 2 + (i - (a.length - 1) / 2) * px * .98 + px * .06, w - 18)); };
    for (let i = 0; i < 6; i++) { const y = 256 + i * 124, p = s => `UP32${s}${num()}${s === '|' ? ' ' : ' '}${dig()}`; put(0, y, 256, 60, '#f4f4ee', '#15171a', p(' '), 40); put(256, y, 256, 60, i === 2 ? '#f3c21a' : '#f4f4ee', '#15171a', p(' '), 40); put(512, y, 150, 100, '#f3c21a', '#15171a', p('|'), 42); put(662, y, 150, 100, '#f4f4ee', '#15171a', p('|'), 42); put(812, y, 150, 100, '#1d7d43', '#f7d64a', p('|'), 42); put(0, y + 60, 256, 60, '#f3c21a', '#15171a', p(' '), 40); }
  });

  JAWA.draw(SHEET, SHEET.image.getContext('2d')); TUKTUK.draw(SHEET, SHEET.image.getContext('2d')); for (const k of KEYS) if (SPEC[k].pack) SPEC[k].pack.draw(SHEET, SHEET.image.getContext('2d'));   /* downloaded cars: rows 1024 to 2048 */

  /* ---------- the material ---------- */
  const TAG = 'attribute vec3 tag; attribute vec4 life;', HIDE = 'if ((tag.z > 1.5 && tag.z < 3.5 || tag.z > 7.5) && life.z < .5 || tag.z > 5.5 && tag.z < 7.5 && (life.z < .5 || fract(life.w * 7.3 + tag.x) < .38)) transformed = vec3(0., .4, 0.);';
  const MATV = std({ map: SHEET, roughness: 1, metalness: 1 }); MATV.customProgramCacheKey = () => 'fleet';
  MATV.onBeforeCompile = s => {
    s.uniforms.night = NIGHT; s.uniforms.blink = BLINK;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 rm; varying vec3 vRM; varying vec2 vLit; varying float vSig; ${TAG}
      vec3 cloth(float k) { float q = floor(fract(k) * 8.); return q < 1. ? vec3(.42,.4,.35) : q < 2. ? vec3(.03,.07,.17) : q < 3. ? vec3(.17,.025,.02) : q < 4. ? vec3(.04,.1,.06) : q < 5. ? vec3(.3,.19,.07) : q < 6. ? vec3(.025,.025,.03) : q < 7. ? vec3(.1,.2,.3) : vec3(.25,.07,.09); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat wc = 1., ws = 0.; if (tag.z > 3.5 && tag.z < 4.5) { wc = cos(life.x); ws = sin(life.x); objectNormal.xy = mat2(wc, ws, -ws, wc) * objectNormal.xy; }')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRM = rm; vLit = vec2(life.z, mod(life.y, 2.)); vSig = step(1.5, position.z > 0. ? life.y - 2. : mod(life.y, 4.)); if (tag.z > 3.5 && tag.z < 4.5) transformed.xy = tag.xy + mat2(wc, ws, -ws, wc) * (transformed.xy - tag.xy); ${HIDE}`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nif (tag.z > 4.5 && tag.z < 5.5) { float k = floor(fract(life.w * 13.7) * 7.); if (k > .5) vMapUv.y -= (256. + (k - 1.) * 124.) / 2560.; }')
      .replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif (tag.z > .5 && tag.z < 1.5) vColor *= instanceColor;\n#endif\nif (tag.z > 2.5 && tag.z < 3.5) vColor = cloth(life.w * 5.1); if (tag.z > 6.5 && tag.z < 7.5) vColor = cloth(life.w * 11.3 + tag.x); if (tag.z > 7.5) vColor = cloth(life.w * 3.7 + .4);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM; varying vec2 vLit; varying float vSig; uniform float night, blink;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float k = vRM.z, on = step(.5, vLit.x), d = on * step(.2, night); totalEmissiveRadiance += diffuseColor.rgb * (k < .5 ? .05 * d : k < 1.5 ? 3.4 * d : k < 2.5 ? .8 * d + 4.5 * vLit.y * on : k < 3.5 ? 0. : k < 4.5 ? on * mix(.5, 1.3, d) : 5. * on * vSig * blink); }');
  };
  FX.paint(MATV);
  const DEPTH = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking }); DEPTH.customProgramCacheKey = () => 'fleet-shadow'; DEPTH.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${TAG}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${HIDE}`); };
  const PANE = new T3.MeshStandardMaterial({ color: 0x10181c, transparent: true, opacity: .58, roughness: .05, metalness: .3, side: T3.DoubleSide, depthWrite: false });

  /* ---------- one mesh out of all the parts of a kind ---------- */
  const PAX = { erick: [[-.62, .84, .25], [-.62, .84, -.25]], auto: [[-.6, .71, .3], [-.6, .71, -.28]], hatch: [[-.08, .56, -.36]], car: [[0, .56, -.36], [-.8, .58, .34]] };
  function join(list) {                                // [{ g, x, y, z, tag(i, colour) }]
    const P = [], N = [], C = [], R = [], U = [], T = [], I = []; for (const { g, x = 0, y = 0, z = 0, tag, flat } of list) {
      const o = P.length / 3, A = g.attributes, n = A.position.count; for (let i = 0; i < n; i++) {
        P.push(A.position.getX(i) + x, A.position.getY(i) + y, A.position.getZ(i) + z); N.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); const c = flat ? [.006, .01, .012] : [A.color.getX(i), A.color.getY(i), A.color.getZ(i)], u = flat ? [.995, .02] : [A.uv.getX(i), A.uv.getY(i)]; C.push(...c); R.push(...(flat ? [.08, .3, 0] : [A.rm.getX(i), A.rm.getY(i), A.rm.getZ(i)])); U.push(u[0], 1 - (1 - u[1]) / 10);
        const plate = !flat && u[1] > 1 - 121 / 256 && (u[0] < .46995 && u[1] > 1 - 60 / 256 || u[0] < .125 || u[0] > .25 && u[0] < .47 && u[1] > 1 - 101 / 256); T.push(...(plate ? [0, 0, 5] : tag ? tag(i, c, g) : [0, 0, g.userData.paint && g.userData.paint[i] ? 1 : 0])); }
      for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); }
    return { P, N, C, R, U, T, I };
  }
  const geom = d => { const g = new T3.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T3.Float32BufferAttribute(a, s)); A('position', d.P, 3); A('normal', d.N, 3); A('color', d.C, 3); A('rm', d.R, 3); A('uv', d.U, 2); A('tag', d.T, 3); g.setIndex(d.I); return g; };
  /* fewer triangles: points in the same small cube become one. Colour edges and sharp corners stay apart, and no gaps open */
  function thin(d, s) {
    const n = d.P.length / 3, cell = new Map(), rep = new Map(), at = new Int32Array(n), o = { P: [], N: [], C: [], R: [], U: [], T: [], I: [] }, key = i => Math.round(d.P[i * 3] / s) + ',' + Math.round(d.P[i * 3 + 1] / s) + ',' + Math.round(d.P[i * 3 + 2] / s); for (let i = 0; i < n; i++) { const k = key(i); let c = cell.get(k); if (!c) cell.set(k, c = [0, 0, 0, 0]); c[0] += d.P[i * 3]; c[1] += d.P[i * 3 + 1]; c[2] += d.P[i * 3 + 2]; c[3]++; }
    for (let i = 0; i < n; i++) { const k = key(i), j = i * 3, q = [0, 1, 2].map(e => Math.round(d.N[j + e] * 1.2)).join(), plate = d.T[j + 2] === 5 || d.U[i * 2] < .99, id = k + '|' + q + '|' + d.C[j].toFixed(2) + d.C[j + 1].toFixed(2) + d.C[j + 2].toFixed(2) + d.T[j + 2] + d.R[j + 2] + (plate ? 'p' + i : ''); let v = rep.get(id); if (v === undefined) { v = o.P.length / 3; rep.set(id, v); const c = cell.get(k); if (plate) o.P.push(d.P[j], d.P[j + 1], d.P[j + 2]); else o.P.push(c[0] / c[3], c[1] / c[3], c[2] / c[3]); for (const a of ['N', 'C', 'R', 'T']) o[a].push(d[a][j], d[a][j + 1], d[a][j + 2]); o.U.push(d.U[i * 2], d.U[i * 2 + 1]); } at[i] = v; }
    const seen = new Set(); for (let i = 0; i < d.I.length; i += 3) { const [a, b, c] = [d.I[i], d.I[i + 1], d.I[i + 2]], A = key(a), B = key(b), C2 = key(c); if (d.U[a * 2] >= .99 && (A === B || B === C2 || A === C2)) continue; const t = [at[a], at[b], at[c]], h = t.slice().sort((x, y) => x - y).join(); if (seen.has(h)) continue; seen.add(h); o.I.push(...t); }
    for (let i = 0; i < o.T.length; i += 3) if (o.T[i + 2] === 4) o.T[i + 2] = 0; return o;
  }
  function make(kind) {
    const s = SPEC[kind], own = kind === 'auto' || !!s.pack /* these bring their own three levels of detail */, dark = l => { const d = shapes(kind, l); return [d.glass, d.pane].filter(Boolean).map(g => ({ g, flat: 1, tag: () => [0, 0, 0] })); }, q = shapes(kind, own ? 0 : 1), [fx, fz] = s.front, wheel = (x, y) => () => [x, y, 4], glass = [q.glass, q.pane].filter(Boolean), m0 = s.man[0], near = (c, h) => { const k = col(h); return Math.abs(c[0] - k[0]) + Math.abs(c[1] - k[1]) + Math.abs(c[2] - k[2]) < .004; };
    const parts = q => { const L = [{ g: q.body }]; if (q.door) L.push({ g: q.door }); if (q.fork) L.push({ g: q.fork, x: fx, y: s.r }); q.front.forEach((g, i) => L.push({ g, x: fx, y: s.r, z: i ? -fz : fz, tag: wheel(fx, s.r) })); L.push({ g: q.rear, x: s.rear[0], y: s.r, tag: wheel(s.rear[0], s.r) });
    L.push({ g: q.man[0], tag: (i, c) => [0, 0, near(c, m0.shirt) ? 3 : m0.helmet && near(c, m0.helmet) ? 8 : 2] }); return L; }, L = parts(q);
    (PAX[kind] || []).forEach(([x, y, z], n) => { const o = { hip: [x, y, z], lean: -.03, shirt: '#ff00ff', long: n, legs: n ? '#3d3a36' : '#2b3340', hands: [[x + .34, y + .1, z + .1], [x + .34, y + .1, z - .1]], feet: [[x + .52, y - .46, z + .09], [x + .52, y - .46, z - .09]], knee: [1, 1, 0] }; L.push({ g: geoOf(b => person(b, o)).geo(), tag: (i, c) => [n * .43, 0, near(c, '#ff00ff') ? 7 : 6] }); });
    const full = join(L), solid = join([...L, ...glass.map(g => ({ g, flat: 1, tag: () => [0, 0, 0] }))]), k = kind === 'bus' ? 2 : isBike(kind) ? .75 : 1, low = isBike(kind) ? join(parts(shapes(kind, 2))) : own && join([...parts(shapes(kind, 2)), ...dark(2)]), mid = own && join([...parts(shapes(kind, 1)), ...dark(1)]), G = [geom(full), geom(mid ? thin(mid, .055) : low ? thin(low, .03) : thin(solid, .055 * k)), geom(low ? thin(low, .1) : thin(solid, .15 * k))], n = MAX[kind], K = { n, c: [0, 0, 0], m: [], tris: G.map(g => g.index.count / 3) };
    G.forEach((g, i) => { const m = new T3.InstancedMesh(g, MATV, n); g.setAttribute('life', new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m.setColorAt(0, new T3.Color()); m.frustumCulled = false; m.castShadow = i < 2; m.receiveShadow = i === 0; m.customDepthMaterial = DEPTH; for (const a of [m.instanceMatrix, m.instanceColor, g.attributes.life]) a.setUsage(T3.DynamicDrawUsage); m.count = 0; surface.add(m); K.m.push(m); });
    if (glass.length) { const P = [], N = [], I = []; for (const g of glass) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setIndex(I); K.glass = new T3.InstancedMesh(g, PANE, n); K.glass.instanceMatrix = K.m[0].instanceMatrix; K.glass.frustumCulled = false; K.glass.count = 0; surface.add(K.glass); }
    return kits[kind] = K;
  }
  const M = new T3.Matrix4(), q1 = new T3.Quaternion(), q2 = new T3.Quaternion(), V = new T3.Vector3(), ONE = new T3.Vector3(1, 1, 1), UP = new T3.Vector3(0, 1, 0), FWD = new T3.Vector3(1, 0, 0), SIDE = new T3.Vector3(0, 0, 1), dir = new T3.Vector3(), cols = {}; let near = 0;
  const api = {
    kits, NIGHT, BLINK, MATV, has: k => k in SPEC, near: 26, mid: 80,
    colour: (k, seed) => { const p = VC[k] || VC[k === 'bike' ? 'moto' : 'car']; return SPEC[k].fixed ? SPEC[k].cols[0] : p[Math.floor((seed * 977.7) % 1 * p.length)]; },
    begin() { for (const k of KEYS) (kits[k] || make(k)).c.fill(0); cam.getWorldDirection(dir); near = 0; },
    /* other people's motorbikes: three in ten are the street bike, two in ten the scooter, one in ten the cruiser */
    model: (k, o) => { if (!o) return k; if (k === 'bus') { const c = (o.seed * 613.3) % 1; return c < .36 ? 'lowbus' : c < .6 ? 'coach' : k; }   /* three bus models share the buses' places */ if (k === 'hatch' || k === 'car') { const c = (o.seed * 517.7) % 1; return k === 'hatch' ? c < .16 ? 'zaz' : k : c < .12 ? 'coupe' : k; }   /* a few of the cars are the downloaded ones; they keep the colour they had */ if (k !== 'bike') return k; const q = (o.seed * 431.3) % 1; return q < .3 ? 'street' : q < .5 ? 'scooter' : q < .6 ? 'cruiser' : k; },
    add(kind, x, y, z, yaw, colour, o) {
      { const k2 = api.model(kind, o); if (k2 !== kind) { if (kind === 'bike') colour = o.col2 || (o.col2 = api.colour(k2, o.seed)); kind = k2; } }
      const sp = o.sp, tip = (o.pitch || 0) + (sp ? sp.p : 0); if (sp) y += sp.y;
      const K = kits[kind], dx = x - cam.position.x, dz = z - cam.position.z, d = Math.hypot(dx, dz), f = farK(); if (d > 620 * f || (d > 26 && dx * dir.x + dz * dir.z < -.1 * d - 8 && !(FLEET.back && d < 110 && dx * dir.x + dz * dir.z < -.75 * d))) return;
      const l = d < api.near * (f < 1 ? .5 : 1) ? 0 : d < api.mid * f ? 1 : 2, i = K.c[l]; if (i >= K.n) return; K.c[l]++; const m = K.m[l], a = m.geometry.attributes.life.array;
      q1.setFromAxisAngle(UP, -yaw); if (tip) q1.multiply(q2.setFromAxisAngle(SIDE, tip)); if (sp && sp.r) q1.multiply(q2.setFromAxisAngle(FWD, sp.r)); if (isBike(kind)) q1.multiply(q2.setFromAxisAngle(FWD, o.on ? o.lean || 0 : -.16)); M.compose(V.set(x, y, z), q1, ONE).toArray(m.instanceMatrix.array, i * 16); (cols[colour] || (cols[colour] = new T3.Color(colour))).toArray(m.instanceColor.array, i * 3); a[i * 4] = o.roll || 0; a[i * 4 + 1] = (o.brake ? 1 : 0) + (o.sig < 0 ? 2 : o.sig > 0 ? 4 : 0); a[i * 4 + 2] = o.on ? 1 : 0; a[i * 4 + 3] = o.seed;
    },
    end() { for (const k of KEYS) { const K = kits[k]; K.m.forEach((m, l) => { m.count = K.c[l]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.life.needsUpdate = true; }); if (K.glass) { K.glass.count = K.c[0]; K.glass.visible = K.c[0] > 0; } } },
  }; return api;
})();
