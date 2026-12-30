/* Collisions and damage in the city.
   - Loose things by the kerb (cones, drums, barriers, crates, chairs, pots, boxes, boards) that fly when a vehicle hits them.
   - People on the footpath step out of the way of a fast vehicle and fall over when hit, then get up again.
   - A hit leaves a dent in the body; a worn vehicle steams, smokes, loses speed and finally stops. X calls a mechanic.
   - Sounds for all of it, made here, no files.
   - Traffic that is hit: a two-wheeler falls over with its rider and is picked up again, anything else stops and sounds its horn.
   Events for others: ROAM 'knock'(kind, x, z, speed), 'scare'(person), 'hit'(person, speed), 'spill'(traffic bike, speed),
   'bump'(traffic vehicle, speed), 'wreck'(veh), 'fixed'(veh).
   Load after particles.js and hud.js. The buildings, poles and trees stay as solid as roam.js made them. */
'use strict';
const CRASH = (() => {
  const R = Math.random, TAU = Math.PI * 2, hyp = Math.hypot;

  /* ---------- sounds ---------- */
  const SND = (() => {
    let nb = null, scr = null; const ok = () => S.on && S.c && S.c.state === 'running';
    const noise = () => { if (!nb) { nb = S.c.createBuffer(1, S.c.sampleRate, S.c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } return nb; };
    const hiss = (type, f, q, g, len, at = 0) => { const c = S.c, t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), a = c.createGain(); s.buffer = noise(); s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(fl).connect(a).connect(S.m); s.start(t, R() * .8); s.stop(t + len + .02); };
    const tone = (type, f0, f1, g, len, at = 0) => { const c = S.c, t = c.currentTime + at, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a).connect(S.m); o.start(t); o.stop(t + len + .02); };
    const K = {
      crunch(g) { hiss('lowpass', 260, .5, g * 1.5, .22); hiss('bandpass', 1100, .7, g * .8, .3); tone('sine', 95, 38, g * 1.2, .26); for (const f of [173, 241, 388]) tone('square', f * (.94 + R() * .12), f * .7, g * .13, .12 + R() * .1); if (g > .5) hiss('highpass', 3200, .5, g * .35, .5, .05); },
      thud(g) { hiss('lowpass', 190, .6, g * 1.4, .16); tone('sine', 88, 42, g, .2); },
      soft(g) { hiss('lowpass', 420, .5, g, .13); },
      plastic(g) { hiss('bandpass', 520, 3, g * 1.3, .07); tone('triangle', 270 + R() * 60, 170, g * .6, .09); hiss('bandpass', 520, 3, g * .5, .06, .16 + R() * .1); },
      wood(g) { for (const at of [0, .07 + R() * .06]) { hiss('bandpass', 1300, 2, g * 1.2, .05, at); tone('triangle', 320 + R() * 80, 250, g * .5, .06, at); } },
      metal(g) { hiss('bandpass', 2400, 1.5, g * .7, .09); for (const f of [523, 811, 1291, 1723, 2437]) tone('sine', f * (.97 + R() * .06), f, g * .2, .35 + R() * .5); },
      pot(g) { hiss('highpass', 2800, .7, g, .22); for (let i = 0; i < 7; i++) tone('sine', 1800 + R() * 4200, 1500, g * .12, .08 + R() * .2, R() * .12); tone('triangle', 240, 150, g * .5, .08); },
      glass(g) { hiss('highpass', 4200, .7, g * .8, .35); for (let i = 0; i < 10; i++) tone('sine', 2600 + R() * 5200, 2400, g * .1, .1 + R() * .3, R() * .25); },
      tool(g) { for (let i = 0; i < 7; i++) { hiss('bandpass', 3000, 6, g * .5, .03, i * .11); tone('square', 900, 700, g * .06, .03, i * .11); } },
    };
    return {
      play(k, g = .5, d = 0) { if (!ok()) return; g *= 1 / (1 + d / 9); if (g > .01) try { K[k](Math.min(1, g)); } catch { } },
      /* metal dragging along a wall: one looping hiss whose level follows the speed */
      scrape(g) { if (!ok()) { return; } if (!scr) { if (g <= 0) return; const c = S.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = noise(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 1.4; a.gain.value = 0; s.connect(f).connect(a).connect(S.m); s.start(); scr = a; } scr.gain.setTargetAtTime(g, S.c.currentTime, .05); },
    };
  })();

  /* ---------- the loose things: one instanced mesh for each kind ---------- */
  const col = h => new T3.Color(h);
  function shape(parts) {                                // parts: [geometry, colour, x, y, z, rotX, rotZ]
    const P = [], N = [], C = [], I = []; let n = 0; const m = new T3.Matrix4(), e = new T3.Euler(), q = new T3.Quaternion(), v = new T3.Vector3(), one = new T3.Vector3(1, 1, 1), nm = new T3.Matrix3();
    for (const [g, c, x = 0, y = 0, z = 0, rx = 0, rz = 0, ry = 0] of parts) { m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one); nm.getNormalMatrix(m); const p = g.attributes.position, nn = g.attributes.normal, k = col(c); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(k.r, k.g, k.b); } for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + n); n += p.count; g.dispose(); }
    const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); G.setIndex(I); return G;
  }
  const cyl = (a, b, h, s = 12) => new T3.CylinderGeometry(a, b, h, s), box = (a, b, c) => new T3.BoxGeometry(a, b, c);
  /* r: size on the ground, h: height, lr: height of the middle when it lies on its side, m: weight, s: sound. The shapes stand on y = 0. */
  const KIND = {
    cone: { r: .2, h: .62, lr: .16, m: .3, s: 'plastic', n: 44, g: () => shape([[box(.38, .04, .38), '#1c1c1e', 0, .02], [cyl(.035, .15, .58, 14), '#f2631c', 0, .33], [cyl(.079, .108, .15, 14), '#f4f1ea', 0, .37]]) },
    drum: { r: .3, h: .9, lr: .3, m: .9, s: 'plastic', n: 22, g: () => shape([[cyl(.29, .29, .9, 16), '#2a62b8', 0, .45], [cyl(.305, .305, .05, 16), '#1d4a94', 0, .3], [cyl(.305, .305, .05, 16), '#1d4a94', 0, .62], [cyl(.25, .25, .02, 16), '#16335f', 0, .905]]) },
    barrier: { r: .62, h: 1.05, lr: .12, m: 1.6, s: 'metal', n: 14, g: () => shape([[box(.05, 1.05, .05), '#e8c21a', 0, .525, -.7], [box(.05, 1.05, .05), '#e8c21a', 0, .525, .7], [box(.03, .34, 1.4), '#e8c21a', 0, .82], [box(.034, .1, 1.4), '#c8281e', 0, .82], [box(.04, .05, 1.4), '#e8c21a', 0, .4], [box(.5, .04, .05), '#3a3a3c', 0, .02, -.7], [box(.5, .04, .05), '#3a3a3c', 0, .02, .7]]) },
    crate: { r: .32, h: .34, lr: .24, m: .6, s: 'wood', n: 26, g: () => shape([[box(.56, .05, .4), '#b08a54', 0, .025], [box(.56, .1, .03), '#c29a60', 0, .12, -.19], [box(.56, .1, .03), '#c29a60', 0, .12, .19], [box(.56, .1, .03), '#b88f58', 0, .27, -.19], [box(.56, .1, .03), '#b88f58', 0, .27, .19], [box(.03, .32, .4), '#a67f4c', -.27, .17], [box(.03, .32, .4), '#a67f4c', .27, .17], [box(.48, .12, .32), '#e8922a', 0, .13]]) },
    chair: { r: .27, h: .8, lr: .22, m: .25, s: 'plastic', n: 26, g: () => shape([[box(.42, .04, .42), '#b3221c', 0, .43], [box(.04, .4, .42), '#b3221c', -.2, .63, 0, 0, .12], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [cyl(.022, .018, .43, 6), '#9c1c17', a * .18, .215, b * .18])]) },
    pot: { r: .22, h: .44, lr: .2, m: .5, s: 'pot', n: 26, g: () => shape([[new T3.SphereGeometry(.21, 14, 10), '#b4623a', 0, .2], [cyl(.1, .13, .1, 14), '#a65632', 0, .4], [cyl(.115, .1, .03, 14), '#96492a', 0, .45]]) },
    carton: { r: .28, h: .4, lr: .22, m: .2, s: 'soft', n: 30, g: () => shape([[box(.5, .4, .42), '#b99668', 0, .2], [box(.51, .05, .06), '#d9c7a4', 0, .38], [box(.06, .41, .43), '#a98558', 0, .2]]) },
    board: { r: .3, h: .9, lr: .06, m: .4, s: 'wood', n: 16, g: () => shape([[box(.04, .92, .56), '#f1ede2', .12, .44, 0, 0, .26], [box(.04, .92, .56), '#f1ede2', -.12, .44, 0, 0, -.26], [box(.012, .3, .44), '#c8281e', .165, .62, 0, 0, .26], [box(.012, .3, .44), '#1f6f8c', -.165, .62, 0, 0, -.26]]) },
  };
  const mat = new T3.MeshLambertMaterial({ vertexColors: true }), CELL = 48, REACH = 118; let props = [], cells = new Map(), cellAt = '', group = null;
  function meshes() { if (group) return; group = new T3.Group(); for (const k in KIND) { const K = KIND[k], m = K.mesh = new T3.InstancedMesh(K.g(), mat, K.n); m.castShadow = true; m.frustumCulled = false; m.count = 0; group.add(m); } surface.add(group); }
  const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* what stands together: [kind, along the road, towards the middle of the road] */
  const SETS = [
    [.2, r => [['barrier', 0, .3], ...[1.5, 3, 4.5, 6].map(a => ['cone', a, .35 + a * .06])]],
    [.14, r => [['cone', 0, .3], ['cone', 1.6, .3], ['cone', 3.2, .3]]],
    [.16, r => [['drum', 0, .1], ['drum', .7, .15], ...(r() < .5 ? [['carton', 1.5, .1]] : [])]],
    [.16, r => [['crate', 0, .15], ['crate', .7, .1], ['carton', -.7, .1], ...(r() < .5 ? [['crate', 1.4, .2]] : [])]],
    [.14, r => [['chair', 0, .1], ['chair', .8, .2], ['board', 2, .1]]],
    [.12, r => [['pot', 0, .1], ['pot', .5, .15], ['pot', 1, .1], ['pot', .25, .5]]],
    [.08, r => [['board', 0, .1], ['carton', 1.2, .1]]],
  ];
  const freeAt = (x, z, r) => !pushOut(x, z, r + .12, 0).hit && FO.on(x, z) === null && !(typeof LN4 !== 'undefined' && LN4.bed(x, z)) && !DOORS.some(d => (d.x - x) ** 2 + (d.z - z) ** 2 < 49) && !(SPOTS.get(Math.floor(x / 150) + ',' + Math.floor(z / 150)) || []).some(s => (s.x - x) ** 2 + (s.z - z) ** 2 < 9);
  function fill(ci, cj) {
    const r = rnd(ci * 73856093 ^ cj * 19349663), out = [];
    for (let t = 0; t < 3; t++) {
      const px = (ci + r()) * CELL, pz = (cj + r()) * CELL, pick = r(), go = r(), n = go < .62 && gpsNearest(px, pz); if (!n || n.d > 26 || !n.tx && !n.tz) continue;
      const side = (px - n.x) * -n.tz + (pz - n.z) * n.tx >= 0 ? 1 : -1, nx = -n.tz * side, nz = n.tx * side; let e = 0; for (let d = 1; d < 16; d += .4) if (!onRoad(n.x + nx * d, n.z + nz * d, 0)) { e = d; break; } if (e < 2.4) continue;
      let u = pick, S0 = SETS[0]; for (const s of SETS) { S0 = s; if ((u -= s[0]) <= 0) break; }
      for (const [k, a, b] of S0[1](r)) { const K = KIND[k], d = e + K.r * .2 - b * .3, x = n.x + nx * d + n.tx * a, z = n.z + nz * d + n.tz * a; if (!onRoad(x, z, K.r + .2) || !freeAt(x, z, K.r)) continue;   /* on the kerb line, clear of the lane traffic bikes use */ out.push({ k, K, x, z, y: groundY(x, z, 0), x0: x, z0: z, yaw: Math.atan2(-n.tz, n.tx) + (k === 'barrier' || k === 'board' ? Math.PI / 2 : r() * TAU) + (r() - .5) * .3, st: 0, i: -1, q: new T3.Quaternion(), vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, cy: 0, t: 0, gone: false }); }
    } return out;
  }
  const M4 = new T3.Matrix4(), Q = new T3.Quaternion(), Q2 = new T3.Quaternion(), V3 = new T3.Vector3(), V4 = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0), ONE = new T3.Vector3(1, 1, 1), ZERO = new T3.Matrix4().makeScale(0, 0, 0);
  function place(p) { const m = p.K.mesh; if (p.gone) return m.setMatrixAt(p.i, ZERO); if (p.st === 0) M4.compose(V3.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), ONE); else { V4.set(0, -p.K.h / 2, 0).applyQuaternion(p.q); M4.compose(V3.set(p.x + V4.x, p.cy + V4.y, p.z + V4.z), p.q, ONE); } m.setMatrixAt(p.i, M4); m.instanceMatrix.needsUpdate = true; }
  function gather2() {
    const ci = Math.floor(RM.x / CELL), cj = Math.floor(RM.z / CELL), key = ci + ',' + cj; if (key === cellAt) return; cellAt = key; const keep = new Map(), n = Math.ceil(REACH / CELL);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const k = (ci + i) + ',' + (cj + j); keep.set(k, cells.get(k) || fill(ci + i, cj + j)); } cells = keep; props = [];
    for (const k in KIND) KIND[k].mesh.count = 0; for (const L of cells.values()) for (const p of L) { const m = p.K.mesh; if (m.count >= p.K.n) { p.i = -1; continue; } p.i = m.count++; props.push(p); place(p); } for (const k in KIND) KIND[k].mesh.instanceMatrix.needsUpdate = true;
  }
  /* send one flying: (vx, vz) is the speed of what hit it, (nx, nz) points from that to the thing */
  function knock(p, vx, vz, nx, nz, d) {
    const sp = hyp(vx, vz), K = p.K; if (p.st === 0) { p.q.setFromAxisAngle(UP, p.yaw); p.cy = p.y + K.h / 2; } p.st = 1; p.t = 0;
    const k = (.85 + R() * .4) / (1 + K.m * .12); p.vx = vx * k + nx * (1.5 + R() * 2); p.vz = vz * k + nz * (1.5 + R() * 2); p.vy = Math.min(6.5, 1.2 + sp * (.2 + R() * .12)) / (1 + K.m * .2); const w = Math.min(14, 2 + sp * .9); p.wx = (R() - .5) * w - nz * w * .5; p.wz = (R() - .5) * w + nx * w * .5; p.wy = (R() - .5) * w * .6;
    SND.play(K.s, Math.min(1, .25 + sp * .06), d); if (p.k === 'pot' && sp > 3) smash(p, vx, vz); ROAM.fire('knock', p.k, p.x, p.z, sp);
  }
  function smash(p, vx, vz) { p.gone = true; p.st = 2; place(p); if (typeof PART !== 'undefined') for (let i = 0; i < 16; i++) PART.puff({ x: p.x, y: p.y + .2, z: p.z, vx: vx * .5 + (R() - .5) * 4, vy: 1 + R() * 3, vz: vz * .5 + (R() - .5) * 4, s: .03 + R() * .04, g: 0, l: .9, a: 1, c: [.62, .3, .17], k: 1, w: 9.8, d: .4, f: p.y }); }
  function fly(p, dt) {
    p.t += dt; p.vy -= 9.8 * dt; p.x += p.vx * dt; p.cy += p.vy * dt; p.z += p.vz * dt; const wl = hyp(p.wx, p.wy, p.wz); if (wl > .01) { Q.setFromAxisAngle(V3.set(p.wx / wl, p.wy / wl, p.wz / wl), wl * dt); p.q.premultiply(Q).normalize(); }
    const K = p.K, uy = Math.abs(V3.set(0, 1, 0).applyQuaternion(p.q).y), rest = uy * K.h / 2 + (1 - uy) * K.lr, w = pushOut(p.x, p.z, K.r * .7, 0);
    if (w.hit) { const d = p.vx * w.hit.nx + p.vz * w.hit.nz; if (d < 0) { p.vx -= 1.4 * d * w.hit.nx; p.vz -= 1.4 * d * w.hit.nz; if (d < -3) SND.play(K.s, .2, hyp(p.x - RM.x, p.z - RM.z)); } p.x = w.x; p.z = w.z; }
    if (p.cy - p.y < rest) {
      p.cy = p.y + rest; if (p.vy < -2.2) SND.play(K.s, Math.min(.5, -p.vy * .06), hyp(p.x - RM.x, p.z - RM.z)); p.vy = p.vy < -1 ? -p.vy * .32 : 0; const f = Math.exp(-dt * 7); p.vx *= f; p.vz *= f; p.wx *= f; p.wy *= f; p.wz *= f;
      if (hyp(p.vx, p.vz) < .35 && p.vy === 0 || p.t > 9) {             // lie down flat or stand up straight, whichever is nearer
        V3.set(0, 1, 0).applyQuaternion(p.q); if (Math.abs(V3.y) > .8) V4.set(0, Math.sign(V3.y), 0); else { V4.set(V3.x, 0, V3.z); if (V4.lengthSq() < 1e-4) V4.set(1, 0, 0); V4.normalize(); } p.q.premultiply(Q.setFromUnitVectors(V3, V4)).normalize(); p.cy = p.y + (V4.y ? K.h / 2 : K.lr); p.st = 2; p.vx = p.vz = 0;
      }
    } place(p);
  }

  /* ---------- people: step aside, or fall and get up ---------- */
  const TMP = { x: 0, z: 0, tx: 0, tz: 0 }; let addOld = null;
  function hookCrowd() {
    if (addOld || typeof CROWD === 'undefined') return; addOld = CROWD.add; const P = new T3.Matrix4(), Rm = new T3.Matrix4(), ax = new T3.Vector3();
    CROWD.add = function (p, M, dt) { const f = p.fall; if (f) { const a = (f.t < .35 ? f.t / .35 : f.t > f.up ? Math.max(0, 1 - (f.t - f.up) / .7) : 1), e = a * a * (3 - 2 * a) * 1.5; if (e > 0) { const x = M.elements[12], y = M.elements[13], z = M.elements[14]; ax.set(-f.dz, 0, f.dx); Rm.makeRotationAxis(ax, -e); P.makeTranslation(x, y + e * .09, z).multiply(Rm).multiply(Rm.makeTranslation(-x, -y, -z)); M.premultiply(P); } } return addOld.call(this, p, M, dt); };
  }
  /* move someone on their path by (dx, dz) in the world: along it, and across it within the footpath */
  function shift(p, dx, dz) { alongRoad(p.r, p.q, 0, TMP); const o = p.o || 1e-3, ox = (p.x - TMP.x) / o, oz = (p.z - TMP.z) / o, l = hyp(ox, oz) || 1; if (p.o0 === undefined) p.o0 = p.o; p.o = clamp(p.o + (dx * ox + dz * oz) / l, p.o0 - 1.8, p.o0 + 1.8); p.q = clamp(p.q + (dx * p.tx + dz * p.tz), 0, p.r.L); }
  function people(dt, v) {
    if (typeof traffic === 'undefined' || !traffic || !traffic.c) return; const S0 = v && V.spec(v.kind), c = v && Math.cos(v.yaw), s = v && Math.sin(v.yaw), sp = v ? Math.abs(v.v) : 0, dir = v && v.v < 0 ? -1 : 1;
    for (const p of traffic.c.list) {
      if (!p.r) continue; const dx = p.x - RM.x, dz = p.z - RM.z; if (p.fall) { const f = p.fall; f.t += dt; if (f.t < .35) shift(p, f.dx * f.d * dt / .35, f.dz * f.d * dt / .35); if (f.t > f.up + .7) { p.rest = f.rest; p.fall = null; p.safe = 3; } continue; }
      if (p.safe > 0) p.safe -= dt; if (p.run > 0) { p.run -= dt; shift(p, p.rx * dt, p.rz * dt); } else if (p.o0 !== undefined && p.o !== p.o0) { p.o += clamp(p.o0 - p.o, -dt * .5, dt * .5); }
      if (!v || dx * dx + dz * dz > 900 || Math.abs((p.r.y || 0) - (v.y || 0)) > 2) continue;
      const al = (dx * c + dz * s) * dir, la = dz * c - dx * s, hl = S0.len / 2, hw = S0.wid / 2;
      if (Math.abs(al) < hl + .32 && Math.abs(la) < hw + .32) {                         // touching
        if (sp > 2.6 && !(p.safe > 0)) { p.fall = { t: 0, dx: c * dir, dz: s * dir, d: Math.min(3.5, .6 + sp * .22), up: 2.3 + R() * 1.4, rest: p.rest }; p.rest = true; p.run = 0; v.v *= .93; RM.shake = Math.max(RM.shake || 0, .15); SND.play('thud', Math.min(.8, .3 + sp * .04)); ROAM.fire('hit', p, sp); }
        else { const k = (la >= 0 ? 1 : -1) * (hw + .34 - Math.abs(la)); shift(p, -s * k, c * k); }
      } else if (sp > 3 && al > 0 && al < hl + 2.5 + sp * 1.1 && Math.abs(la) < hw + 1.1 && !(p.run > 0)) {   // in the way: step aside
        const k = (la >= 0 ? 1 : -1) * 3.2; p.run = .55; p.rx = -s * k; p.rz = c * k; if (!(p.cool > RM.t)) { p.cool = RM.t + 4; ROAM.fire('scare', p); }
      }
    }
  }

  /* ---------- traffic that is hit: two-wheelers go over with their rider, the rest stop and sound the horn ---------- */
  let hooked = false;
  function hookTraffic() {
    if (hooked || typeof FLEET === 'undefined' || !FLEET || typeof TRAF === 'undefined') return; hooked = true; const add = FLEET.add, move = TRAF.move;
    TRAF.move = function (c, dt) { if (c.stun > 0) { c.stun -= dt; c.v = c.a = 0; c.want = 0; c.brake = true; c.stay = 0; if (c.fall) { c.fall.t += dt; if (c.stun <= 0) c.fall = null; } return; } return move.call(this, c, dt); };
    FLEET.add = function (kind, x, y, z, yaw, colour, o) { const f = o && o.fall; if (!f) return add.call(this, kind, x, y, z, yaw, colour, o); const a = Math.min(1, f.t / .38, Math.max(0, o.stun) / .9), e = a * a * (3 - 2 * a), on = o.on, lean = o.lean; o.on = true; o.lean = f.side * e * 1.36; add.call(this, kind, x, y + e * .1, z, yaw, colour, o); o.on = on; o.lean = lean; };
  }
  const HIT = { own: null, k: '', x: 0, z: 0, tx: 0, tz: 0, v: 0, y: 0 };
  function struck(v, dt) {
    if (typeof traffic === 'undefined' || !traffic || !hooked) return; const S0 = V.spec(v.kind), c0 = Math.cos(v.yaw), s0 = Math.sin(v.yaw), Rr = S0.wid / 2 + .14, n = Math.max(2, Math.round(S0.len / S0.wid)), pv = v.pv === undefined ? v.v : v.pv;
    for (const K2 of traffic.kinds) for (const c of K2.a) {
      if (!c.r || c.stun > 0 || c.safe > RM.t || Math.abs(c.x - v.x) > 9 || Math.abs(c.z - v.z) > 9 || Math.abs((c.y || 0) - v.y) > 2) continue; HIT.k = K2.k; HIT.x = c.x; HIT.z = c.z; HIT.tx = c.tx * c.dir; HIT.tz = c.tz * c.dir; let m = null;
      for (let i = 0; i < n && !m; i++) { const l = lerp(-S0.len / 2 + S0.wid / 2, S0.len / 2 - S0.wid / 2, i / (n - 1)); m = pushCar(v.x + c0 * l, v.z + s0 * l, Rr, HIT); } if (!m) continue;
      const rel = hyp(c0 * pv - HIT.tx * c.v, s0 * pv - HIT.tz * c.v); if (rel < 1.2) continue; const d = 0;
      if (K2.k === 'bike' && rel > 3.2) { const side = (v.x - c.x) * -HIT.tz + (v.z - c.z) * HIT.tx > 0 ? -1 : 1; c.fall = { t: 0, side }; c.stun = 4.2 + R() * 2.2; c.safe = RM.t + c.stun + 3; SND.play('metal', Math.min(.8, .3 + rel * .05), d); SND.play('thud', .4, d); RM.shake = Math.max(RM.shake || 0, .2); ROAM.fire('spill', c, rel); }
      else { c.stun = rel > 3.2 ? 1.6 + R() * 1.6 : .8; c.safe = RM.t + c.stun + 2; if (K2.k !== 'erick' && K2.k !== 'tonga' && typeof vehicleHorn === 'function') vehicleHorn({ kind: K2.k }); ROAM.fire('bump', c, rel); }
    }
  }

  /* ---------- the body: dents, and putting them right ---------- */
  function shell(v) { const P = v.g.userData.parts, out = []; const s = P && P.shell; for (const o of Array.isArray(s) ? s : s ? [s] : []) o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry.attributes.position.count > 200) out.push(m); }); return out; }
  function dent(v, k, back, side) {
    const S0 = V.spec(v.kind), c = Math.cos(v.yaw), s = Math.sin(v.yaw), f = back ? -1 : 1, lat = side * S0.wid * (.18 + R() * .2), wx = v.x + c * f * S0.len * .47 - s * lat, wz = v.z + s * f * S0.len * .47 + c * lat, wy = v.y + S0.h * (.25 + R() * .2), rad = clamp(.34 + k * .035, .38, .85), deep = clamp(.05 + k * .02, .07, .3), inv = new T3.Matrix4(), P = new T3.Vector3(), D = new T3.Vector3();
    v.g.updateMatrixWorld(true); for (const m of shell(v)) {
      inv.copy(m.matrixWorld).invert(); const sc = 1 / (new T3.Vector3().setFromMatrixColumn(m.matrixWorld, 0).length() || 1); P.set(wx, wy, wz).applyMatrix4(inv); D.set(-c * f, -.12, -s * f).transformDirection(inv); const r = rad * sc, r2 = r * r;
      let g = m.geometry; if (!g.userData.dent) { g = m.geometry = g.clone(); g.userData.dent = { p: g.attributes.position.array.slice(), n: g.attributes.normal ? g.attributes.normal.array.slice() : null, old: m.userData.dentOld || (m.userData.dentOld = m.geometry) }; }
      const a = g.attributes.position.array, n = g.attributes.normal && g.attributes.normal.array, p0 = g.userData.dent.p, lim = .36 * sc; let any = false;
      for (let i = 0; i < a.length; i += 3) { const dx = a[i] - P.x, dy = a[i + 1] - P.y, dz = a[i + 2] - P.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue; const w = (1 - Math.sqrt(d2) / r) ** 2, h = Math.sin(a[i] * 37.1 / sc + a[i + 1] * 51.7 / sc + a[i + 2] * 43.3 / sc), m2 = deep * sc * w * (.75 + .35 * h); a[i] += D.x * m2; a[i + 1] += D.y * m2; a[i + 2] += D.z * m2;
        const ex = a[i] - p0[i], ey = a[i + 1] - p0[i + 1], ez = a[i + 2] - p0[i + 2], el = hyp(ex, ey, ez); if (el > lim) { a[i] = p0[i] + ex / el * lim; a[i + 1] = p0[i + 1] + ey / el * lim; a[i + 2] = p0[i + 2] + ez / el * lim; }
        if (n) { const j = w * .55; n[i] += h * j; n[i + 1] += Math.cos(a[i] * 61 / sc) * j; n[i + 2] += Math.sin(a[i + 2] * 57 / sc) * j; const l = hyp(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } any = true; }
      if (any) { g.attributes.position.needsUpdate = true; if (n) g.attributes.normal.needsUpdate = true; }
    } v.dents = (v.dents || 0) + 1;
  }
  function mend(v) { for (const m of shell(v)) { const d = m.geometry.userData.dent; if (!d) continue; m.geometry.attributes.position.array.set(d.p); m.geometry.attributes.position.needsUpdate = true; if (d.n) { m.geometry.attributes.normal.array.set(d.n); m.geometry.attributes.normal.needsUpdate = true; } } v.dents = 0; v.hp = 100; v.dead = false; v.told = 0; }

  /* ---------- wear: steam, smoke, less speed; the mechanic ---------- */
  const STEAM = [.82, .82, .84], DARK = [.16, .16, .17], FLAME = [8, 3.4, .8]; let fix = null, scrT = 0;
  const price = v => Math.max(50, Math.round((100 - v.hp) * 2.5 / 10) * 10);
  function wear(v, dt, mine) {
    if (v.hp >= 60 || typeof PART === 'undefined' || FX.level < 1) return; const S0 = V.spec(v.kind), two = isBike(v.kind), c = Math.cos(v.yaw), s = Math.sin(v.yaw), l = two ? S0.len * .08 : isBus(v.kind) || v.kind === 'auto' || v.kind === 'erick' ? S0.len * .3 : S0.len * .36, bad = v.hp < 35, rate = (bad ? 16 : 7) * (v.hp < 15 ? 1.6 : 1);
    if (R() < dt * rate) PART.puff({ x: v.x + c * l + (R() - .5) * .3, y: v.y + S0.h * (two ? .45 : .6), z: v.z + s * l + (R() - .5) * .3, vx: c * v.v * .3 + (R() - .5) * .5, vy: .7 + R() * .8, vz: s * v.v * .3 + (R() - .5) * .5, s: bad ? .2 : .13, g: bad ? 1.1 : .8, l: 1.2 + R() * (bad ? 1.6 : .8), a: bad ? .42 : .2, c: bad ? DARK : STEAM, d: 1.4 });
    if (v.hp < 15 && R() < dt * 9) PART.puff({ x: v.x + c * l + (R() - .5) * .25, y: v.y + S0.h * (two ? .4 : .55), z: v.z + s * l + (R() - .5) * .25, vx: (R() - .5) * .6, vy: .8 + R() * 1.2, vz: (R() - .5) * .6, s: .05 + R() * .05, g: .3, l: .25 + R() * .25, a: .9, c: FLAME, k: 2, w: -2, d: .5, f: v.y });
  }
  function limit(v, dt) {
    const top = V.spec(v.kind).top, cap = v.hp <= 0 ? 0 : v.hp < 15 ? .45 + .12 * Math.sin(RM.t * 9) : v.hp < 35 ? .72 : 1; if (cap < 1 && Math.abs(v.v) > top * cap) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v) - top * cap, dt * (v.hp <= 0 ? 7 : 5));
    if (v.hp <= 0 && !v.dead) { v.dead = true; toast(coarse ? 'This one is finished. Find another vehicle.' : 'The engine has died. Press X for a mechanic, or find another vehicle.'); ROAM.fire('wreck', v); }
    else if (v.hp < 50 && !v.told) { v.told = 1; toast(coarse ? 'The engine is smoking. Drive gently.' : `The engine is smoking. Stop and press X for a mechanic (₹${price(v)}).`); }
  }
  function mechanic() {
    const v = RM.veh; if (!v || fix) return !!fix; if (v.hp >= 100 && !v.dents) { toast('Nothing to repair.'); return true; } if (Math.abs(v.v) > 1) { toast('Stop first, then call the mechanic.'); return true; }
    const c = price(v); if (RM.money < c) { toast(`The mechanic wants ₹${c}. You have ₹${Math.max(0, Math.floor(RM.money))}.`); return true; } RM.money -= c; fix = { v, t: 2.4 }; toast(`Mechanic at work... ₹${c}`); SND.play('tool', .5); return true;
  }

  /* ---------- every frame ---------- */
  let slow = 0, oth = [];
  function tick(dt) {
    if (RM.metro) return; gather2(); const v = RM.veh, c = v ? Math.cos(v.yaw) : 0, s = v ? Math.sin(v.yaw) : 0;
    /* the player's vehicle, or feet, against the loose things */
    if (v) {
      const S0 = V.spec(v.kind), Rr = S0.wid / 2, n = Math.max(2, Math.round(S0.len / S0.wid)), vx = c * v.v, vz = s * v.v, sp = Math.abs(v.v);
      for (const p of props) { if (p.gone || Math.abs(p.x - v.x) > S0.len || Math.abs(p.z - v.z) > S0.len || Math.abs(p.y - v.y) > 1.5 || p.st === 1 && p.t < .25) continue;
        for (let i = 0; i < n; i++) { const l = lerp(-S0.len / 2 + Rr, S0.len / 2 - Rr, i / (n - 1)), dx = p.x - (v.x + c * l), dz = p.z - (v.z + s * l), d = hyp(dx, dz) || .01, pen = Rr + p.K.r - d; if (pen <= 0) continue; const nx = dx / d, nz = dz / d, into = vx * nx + vz * nz;
          if (into > 1.2) { knock(p, vx, vz, nx, nz, 0); v.v *= 1 - Math.min(.2, p.K.m * .035 * (typeof heft === 'function' ? heft(v.kind) : 1)); if (p.K.m > 1 && sp > 6) { v.hp = Math.max(0, v.hp - Math.min(4, sp * .2) * Math.min(1, typeof heft === 'function' ? heft(v.kind) : 1)); RM.shake = Math.max(RM.shake || 0, .15); } }
          else { p.x += nx * pen; p.z += nz * pen; if (p.st === 0) { p.x0 = p.x; p.z0 = p.z; } place(p); } break; } }
      /* a side dragging along a wall */
      scrT -= dt; let rub = 0; if (sp > 3) for (const sd of [-1, 1]) for (const l of [S0.len * .3, -S0.len * .3]) { const x = v.x + c * l - s * sd * (Rr - .25), z = v.z + s * l + c * sd * (Rr - .25); if (pushOut(x, z, .33, foot(x, z, v.y)).hit) { rub = 1; if (typeof PART !== 'undefined' && FX.level >= 1 && R() < dt * 30) PART.sparks(x - s * sd * .3, v.y + .35 + R() * .4, z + c * sd * .3, 2, vx * .4, vz * .4); } }
      if (rub) { scrT = .12; v.hp = Math.max(0, v.hp - dt * sp * .12); } SND.scrape(scrT > 0 ? Math.min(.22, .05 + sp * .012) : 0); limit(v, dt); struck(v, dt);
      if (fix && fix.v === v) { v.v = 0; if ((fix.t -= dt) <= 0) { mend(v); fix = null; toast('Good as new.'); SND.play('metal', .25); ROAM.fire('fixed', v); } else if (R() < dt * 2.5) SND.play('tool', .35); }
    } else {
      SND.scrape(0); fix = null; if (RM.speed > .5) for (const p of props) { if (p.gone || p.st === 1) continue; const dx = p.x - RM.x, dz = p.z - RM.z, d = hyp(dx, dz) || .01, pen = .3 + p.K.r - d; if (pen <= 0 || Math.abs(p.y - RM.y) > 1) continue; if (p.K.m < .5 && RM.speed > 4) knock(p, dx / d * RM.speed * .8, dz / d * RM.speed * .8, dx / d, dz / d, 0); else { p.x += dx / d * pen; p.z += dz / d * pen; place(p); } }
    }
    /* traffic against them, a few times a second */
    if ((slow -= dt) < 0) { slow = .12; oth = others(v).filter(o => o.c && Math.abs(o.v) > 1.5); }
    for (const o of oth) for (const p of props) { if (p.gone || p.st === 1 || Math.abs(p.x - o.c.x) > 7 || Math.abs(p.z - o.c.z) > 7) continue; o.x = o.c.x; o.z = o.c.z; const m = pushCar(p.x, p.z, p.K.r, o); if (m) knock(p, o.tx * o.v, o.tz * o.v, m.nx, m.nz, hyp(p.x - RM.x, p.z - RM.z)); }
    for (const p of props) if (p.st === 1) fly(p, dt);
    people(dt, v && !fix ? v : null); for (const w of RM.cars) if (w.hp < 60 && (w.x - RM.x) ** 2 + (w.z - RM.z) ** 2 < 6400) wear(w, dt, w === v);
  }

  ROAM.on('start', () => { meshes(); hookCrowd(); hookTraffic(); group.visible = true; cellAt = ''; cells = new Map(); props = []; fix = null; });
  ROAM.on('stop', () => { if (group) group.visible = false; SND.scrape(0); for (const p of typeof traffic !== 'undefined' && traffic && traffic.c ? traffic.c.list : []) { if (p.fall) { p.rest = p.fall.rest; p.fall = null; } p.run = 0; } if (typeof traffic !== 'undefined' && traffic) for (const K2 of traffic.kinds) for (const c of K2.a) { c.stun = 0; c.fall = null; } });
  ROAM.on('tick', tick);
  ROAM.on('crash', (v, k) => {
    SND.play('crunch', Math.min(1, .25 + k * .07)); const back = (v.pv === undefined ? v.v : v.pv) < 0, c = Math.cos(v.yaw), s = Math.sin(v.yaw), S0 = V.spec(v.kind), f = back ? -1 : 1; let side = 0;
    for (const sd of [-1, 1]) { const x = v.x + c * f * S0.len * .45 - s * sd * S0.wid * .3, z = v.z + s * f * S0.len * .45 + c * sd * S0.wid * .3; if (pushOut(x, z, S0.wid * .3, foot(x, z, v.y)).hit) side += sd; } if (!side) side = R() < .5 ? -.6 : .6;
    if (k > 3.2) try { dent(v, k, back, side); } catch (e) { console.error(e); }
    if (k > 7.5 && !isBike(v.kind)) { SND.play('glass', Math.min(.8, k * .06)); if (typeof PART !== 'undefined' && FX.level >= 1) for (let i = 0; i < 14; i++) PART.puff({ x: v.x + c * f * S0.len * .3 + (R() - .5), y: v.y + S0.h * .7, z: v.z + s * f * S0.len * .3 + (R() - .5), vx: c * f * 3 + (R() - .5) * 4, vy: R() * 2.5, vz: s * f * 3 + (R() - .5) * 4, s: .012 + R() * .012, g: 0, l: .8, a: .9, c: [.8, .9, .95], k: 1, w: 9.8, d: .4, f: v.y }); }
  });
  ROAM.on('hud', () => { const v = RM.veh; if (v) v.pv = v.v; });
  ROAM.on('key', k => k === 'x' && roaming() && RM.veh ? mechanic() : false);
  return { SND, KIND, knock, dent, mend, mechanic, price, get props() { return props; } };
})();
