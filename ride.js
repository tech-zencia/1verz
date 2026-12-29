/* The player getting into vehicles, sitting at the controls and getting out again. Cars use the Mixamo door movements
   (anim-ride.js); everything else is stepped into by moving the hips and placing hands and feet. hero.js does the bending. */
'use strict';
if (typeof SANJAY !== 'undefined') RIDE = (SND => {
  const R = HERO.rig, U = new T3.Vector3(0, 1, 0), vec = (x, y, z) => new T3.Vector3(x, y, z), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, off = { x: 0, z: 0 }, parts = v => v.g.userData.parts, BAR = { auto: 1, bike: 1, street: 1, scooter: 1, cruiser: 1, erick: 1 };
  /* hips up or down from the drawn driver's, forward lean, and how the head makes up for it */
  const FIT = { hatch: [-.06, -.1], car: [-.08, -.12], auto: [.04, .16], erick: [.03, .14], bike: [.02, .42], street: [.02, .46], scooter: [.02, .26], cruiser: [.02, .46], bus: [.03, .05], lowbus: [.03, .05], coach: [.03, .05], zaz: [-.04, -.08], coupe: [-.04, -.2] };
  let S = null, footUp = 0; const me = { on: false, out: null, soft: 0 };
  const isCar = k => k === 'hatch' || k === 'car' || k === 'zaz' || k === 'coupe';
  me.at = k => isCar(k) ? V.spec(k).man[0].hip[0] - .5 : V.spec(k).man[0].hip[0];
  me.later = () => !!S && (S.ph === 'in' || S.ph === 'quick') && (S.quit = true);                        // asked to get out while still climbing in: sit first, then get out
  me.busy = () => !!S && S.ph !== 'seat';
  /* the rider's helmet: a modern full-face one. Forward is +z and up is +y, in the head bone's space; sizes are in metres.
     Every curved piece is a slice of one ball pushed through shape(), so the visor and stripes follow the shell exactly. */
  const mkHelmet = () => {
    const g = new T3.Group(), R0 = .139, HP = Math.PI / 2, st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); },
      shape = (geo, grow) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R0, y = p.getY(i) / R0, z = p.getZ(i) / R0, low = st(-.15, -.75, y), chin = st(-.3, -.62, y);
        p.setXYZ(i, x * .9 * (1 - .2 * low) * R0 * grow, (y > 0 ? y * 1.06 : y * 1.02) * R0 * grow, (z > 0 ? z * 1.12 + z * chin * .24 : z * 1.3 * (1 - .2 * low)) * R0 * grow); } geo.computeVertexNormals(); return geo; },
      eye = (w, t0, t1, n) => { const geo = new T3.SphereGeometry(R0, n, 10, HP - w, w * 2, t0, t1 - t0), p = geo.attributes.position, tc = (t0 + t1) / 2 + .04; for (let i = 0; i < p.count; i++) { const th = Math.acos(p.getY(i) / R0), ph = Math.atan2(p.getZ(i), -p.getX(i)), u = Math.abs(ph - HP) / w, t = tc + (th - tc) * (1 - .62 * u * u * u) + .1 * u * u; p.setXYZ(i, -R0 * Math.cos(ph) * Math.sin(t), R0 * Math.cos(t), R0 * Math.sin(ph) * Math.sin(t)); } return geo; },   /* an eye-opening shape: a slice that narrows and sweeps back and down to a point at each side */
      mat = (color, roughness, metalness) => new T3.MeshStandardMaterial({ color, roughness, metalness, side: T3.DoubleSide }),
      paint = mat(0x23262b, .36, .3), dark = mat(0x08090b, .7, .1), glass = mat(0x1c3c66, .07, .75), red = mat(0xd9281e, .3, .2), white = mat(0xe9ecef, .3, .1),
      band = (t0, t1, m, grow) => new T3.Mesh(shape(new T3.SphereGeometry(R0, 44, 3, -2.25, 3.2, t0, t1 - t0).rotateZ(-HP), grow), m),   /* a stripe from the brow over the top to the back, at one distance from the middle */
      box = (w, h, d, m, x, y, z, tilt) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = tilt || 0; return o; },
      shell = new T3.Mesh(shape(new T3.SphereGeometry(R0, 48, 30, 0, 6.2832, 0, 2.42), 1), paint),
      visor = new T3.Mesh(shape(eye(1.5, 1.2, 1.9, 36), 1.016), glass),
      rim = new T3.Mesh(shape(eye(1.58, 1.14, 1.97, 36), 1.007), dark),   /* the dark seal around the eye opening, showing as a thin line round the visor */
      roll = new T3.Mesh(new T3.TorusGeometry(.079, .013, 8, 30).rotateX(HP).scale(.8, 1, 1.36), dark);
    roll.position.set(0, -.108, .012); shell.castShadow = true;
    g.add(shell, rim, visor, roll, band(1.24, 1.42, red, 1.004), band(1.16, 1.2, white, 1.004), band(Math.PI - 1.2, Math.PI - 1.16, white, 1.004));
    for (const s of [-1, 1]) { const piv = new T3.Mesh(new T3.CylinderGeometry(.021, .021, .012, 18).rotateZ(HP), dark); piv.position.set(s * .119, -.03, -.03); g.add(piv, box(.02, .006, .03, dark, s * .032, .125, .09, .62)); }   /* visor hinges and the two brow vents */
    g.add(box(.085, .006, .05, paint, 0, .1, -.15, -.72), box(.046, .011, .01, dark, 0, -.072, .158, -.25));   /* the tail spoiler and the chin vent */
    return g; };
  const hold = (b, el) => { if (el.parent !== b) b.add(el); }, hat = v => { const on = isBike(v) && !(typeof CHARS !== 'undefined' && CHARS.mine !== 'me' && (CHARS.get(CHARS.mine) || {}).bare);   /* bare: a character whose head no helmet fits */ if (on && !R.helmet) { const g = mkHelmet(); g.position.set(0, .074, .03); R.helmet = g; R.bones()[R.IX('Head')].add(g); } if (R.helmet) R.helmet.visible = on; HERO.g.traverse(o => { if (o.isSkinnedMesh && o.userData.hair) o.visible = !on; }); };

  /* hands on the wheel or bars, feet on the pedals or pegs */
  function grips(v) {
    const P = parts(v), s = P.s, m = s.man[0], st = v.steer || 0; if (BAR[v.kind]) { const p = P.turn[0][0].position, q = new T3.Quaternion().setFromAxisAngle(P.axis, -st); return m.hands.map(h => vec(...h).sub(p).applyQuaternion(q).add(p).toArray()); }
    const c = (m.hands[0][2] + m.hands[1][2]) / 2, a = clamp(st * 1.6, -.75, .75); return m.hands.map(h => { const d = h[2] - c; return [h[0], h[1] - Math.sin(a) * d, c + Math.cos(a) * d]; });
  }
  function seated(v, dt) {
    const s = parts(v).s, m = s.man[0], F = FIT[v.kind], b = R.bones(), stop = s.man[1] && Math.abs(v.v) < .6; footUp = s.man[1] ? lerp(footUp, stop ? 1 : 0, 1 - Math.exp(-dt * 9)) : 0; const p = R.clip('drive', 0); R.v2r([m.hip[0], m.hip[1] + F[0], m.hip[2]], p);
    const X = vec(1, 0, 0), q = new T3.Quaternion(), sp = R.IX('Spine'), nk = R.IX('Neck'), sway = Math.sin(RM.t * 1.7) * .008; R.fk(); R.turn(sp, q.setFromAxisAngle(X, F[1] + sway).multiply(R.Wq[sp]).clone()); R.fk(); R.turn(nk, q.setFromAxisAngle(X, -F[1] * .8).premultiply(new T3.Quaternion().setFromAxisAngle(U, -clamp((v.steer || 0) * .9, -.5, .5))).multiply(R.Wq[nk]).clone());
    limbs(v, m, 1, 1);
  }
  const ankle = (v, i) => { const s = parts(v).s, a = s.man[0].feet[i], c = s.man[1] ? s.man[1].feet[i] : a; return R.v2r([lerp(a[0], c[0], footUp) - .06, lerp(a[1], c[1], footUp) + .1, lerp(a[2], c[2], footUp)]); };
  function limbs(v, m, wh, wf) {
    const G = grips(v), el = m.elbow || [-.2, -1, .5]; for (const i of [0, 1]) { const s = i ? -1 : 1; if (wf) R.leg(!i, ankle(v, i), R.v2r([1, m.knee ? .6 : 1, s * .25]), wf); if (wh) R.arm(!i, R.v2r(G[i]), R.v2r([el[0], el[1], s * (Math.abs(el[2]) || .35)]), wh); }
  }

  /* cars: the recorded movement, brought down to this car's seat height while the feet stay where they were */
  function carIn(v, f) { const m = parts(v).s.man[0], near = 1 - sm(52, 88, f); R.clip('enter', (f - 8) / 30); place(v, m, sm(62, 92, f), (R.v2r([0, 0, -.3]).x) * near, -.2 * near, S.gy * (1 - sm(70, 92, f))); R.arm(true, R.v2r(grips(v)[0]), R.v2r([-.3, -1, .1]), sm(50, 68, f)); const w = sm(90, 114, f); if (w) { const a = R.save(); seated(v, .016); const e = R.save(); R.load(a); R.load(e, w); } }
  function carOut(v, f) { const m = parts(v).s.man[0], k = sm(40, 92, f), sx = m.hip[0], far = -S.oz + m.hip[2] + 1.444 * R.HK; R.clip('exit', (f - 10) / 30); place(v, m, 1 - sm(56, 84, f), far * k, (S.ox - sx) * k, S.gy * sm(56, 84, f)); const w = 1 - sm(10, 34, f); if (w) { const a = R.save(); seated(v, .016); const e = R.save(); R.load(a); R.load(e, w); } }
  function place(v, m, down, side, fwd, gy) {
    const b = R.bones(), p = b[0].position, s = R.v2r([m.hip[0], 0, m.hip[2]]), drop = down * (.878 * R.HK - m.hip[1] - FIT[v.kind][0]); p.x += s.x + side; p.z += s.z + fwd; p.y += gy; R.fk(); const F = ['Right', 'Left'].map(n => { const i = R.IX(n + 'Foot'); return [R.Wp[i].clone(), R.Wq[i].clone()]; }); p.y -= drop;
    if (drop > .002) F.forEach(([q, w], i) => { if (q.y > .2) q.y -= .06 * down; R.leg(!i, q, vec(i ? .3 : -.3, .7, 1), 1, w); });
  }

  /* everything else: u = 0 standing beside it, u = 1 seated */
  function climb(v, u, out) {
    const P = parts(v), m = P.s.man[0], g = S.side, b = R.bones(), bike = isBike(v.kind), bus = isBus(v.kind); footUp = P.s.man[1] ? 1 : 0; seated(v, 0); const E = R.save();
    const p = R.clip('idle', RM.t % 3); p.x += -S.oz; p.z += S.ox; p.y += S.gy; b[0].quaternion.premultiply(new T3.Quaternion().setFromAxisAngle(U, out ? 0 : g * 1.35)); R.fk(); const F = [R.Wp[R.IX('RightFoot')].clone(), R.Wp[R.IX('LeftFoot')].clone()], A = p.clone(), e = sm(.12, .95, u);
    R.load(E, e); p.copy(A); const ey = bus ? sm(.1, .7, u) : sm(.45, 1, u), ez = sm(bus ? .3 : .2, .95, u); p.x = lerp(A.x, E.p.x, ez); p.z = lerp(A.z, E.p.z, ez); p.y = lerp(A.y, E.p.y, ey) + Math.sin(Math.PI * clamp(u, 0, 1)) * (bike ? .1 : .03);
    const lead = g > 0 ? 1 : 0; for (const i of [lead, 1 - lead]) { const L = i === lead, w = L ? sm(.08, .56, u) : sm(.5, .95, u), t = F[i].clone().lerp(ankle(v, i), w), h = Math.sin(Math.PI * w); t.y += h * (bike && L ? .62 : .22); if (bike && L) t.z -= h * .62; R.leg(!i, t, vec(i ? .35 : -.35, .6, 1), 1); }
    const G = grips(v), el = m.elbow || [-.2, -1, .5]; for (const i of [0, 1]) R.arm(!i, R.v2r(G[i]), R.v2r([el[0], el[1], (i ? -1 : 1) * .4]), (i === lead ? sm(.5, .92, u) : sm(.22, .7, u)));
  }

  const local = (v, x, z) => { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = x - v.x, dz = z - v.z; return [dx * c + dz * s, dz * c - dx * s]; }, world = (v, x, z) => { const c = Math.cos(v.yaw), s = Math.sin(v.yaw); return [v.x + x * c - z * s, v.z + x * s + z * c]; };
  const free = (v, x, z) => { const [a, b] = world(v, x, z); return !pushOut(a, b, .22, foot(a, b, v.y)).hit && !others(v).some(o => pushCar(a, b, .2, o)); };
  const tilt = (v, w) => { if (isBike(v.kind)) HERO.g.rotation.x = parts(v).lean.rotation.x * w; };                // a motorbike leans, someone standing beside it does not
  function attach(v) { hold(isBike(v.kind) ? v.g : parts(v).body, HERO.g); HERO.g.position.set(0, 0, 0); HERO.g.rotation.set(0, 0, 0); me.on = true; }
  function detach() { hold(surface, HERO.g); HERO.g.rotation.x = 0; me.on = false; hat(null); }
  function sit(v) { attach(v); hat(v.kind); S = { v, ph: 'seat', t: 0 }; footUp = parts(v).s.man[1] ? 1 : 0; }

  me.enter = v => {
    if (S && S.ph === 'out') finish(); const s = V.spec(v.kind), m = s.man[0], hw = s.wid / 2 + .45, hl = s.len / 2 + .4, [lx, lz] = local(v, HERO.g.position.x, HERO.g.position.z); off.x = HERO.g.position.x - v.x; off.z = HERO.g.position.z - v.z; me.soft = 2.2;
    if (RM.first || HERO.g.parent !== surface || Math.hypot(off.x, off.z) > 11) { sit(v); off.x = off.z = 0; me.soft = 0; return false; }
    const car = isCar(v.kind); let side = 0, ox, oz; for (const g of car || isBus(v.kind) ? [1] : lz < 0 ? [-1, 1] : [1, -1]) { ox = car ? m.hip[0] - .06 : m.hip[0] - .05; oz = car ? m.hip[2] + 1.862 * R.HK - .3 : g * (s.wid / 2 + (isBus(v.kind) ? .5 : .34)); if (free(v, ox, oz)) { side = g; break; } }
    let path = null; if (side) for (const e of Math.abs(lx - hl) < Math.abs(lx + hl) ? [1, -1] : [-1, 1]) { const w = []; if (lz * side < s.wid / 2) { if (Math.abs(lx) < s.len / 2) w.push([e * hl, lz < 0 ? Math.min(lz, -hw) : Math.max(lz, hw)]); if (lz * side < hw * .6) w.push([e * hl, side * hw]); } w.push([ox, oz]); if (w.every(q => free(v, ...q))) { path = w; break; } }
    HERO.g.visible = true; if (path) { let L = 0, a = [lx, lz]; for (const q of path) { L += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } S = { v, ph: 'walk', t: 0, path, side, ox, oz, x: lx, z: lz, sp: L > 2.2 ? 4.4 : 2.1, face: RM.face }; } else { toSeat(v); S.ph = 'quick'; } me.on = true; return true;
  };
  function toSeat(v) { const [x, z] = local(v, HERO.g.position.x, HERO.g.position.z); R.rebase(-x, -(HERO.g.position.y - v.y), -z, 0); const q = new T3.Quaternion().setFromAxisAngle(U, v.yaw + HERO.g.rotation.y), b = R.bones()[0]; b.position.sub(vec(-z, 0, x)).applyQuaternion(q).add(vec(-z, 0, x)); b.quaternion.premultiply(q); const from = R.save(); attach(v); S = { ...S, v, t: 0, from }; }
  me.leave = (v, nice) => {
    const seat = S && S.ph === 'seat' && S.v === v; off.x = v.x - RM.x; off.z = v.z - RM.z; me.soft = 1.5; parts(v).want = 0; if (!seat || !nice || RM.first) { if (S && S.ph === 'walk') { RM.x = HERO.g.position.x; RM.z = HERO.g.position.z; RM.y = HERO.g.position.y; RM.face = S.face; } else if (me.on) { const [x, z] = local(v, RM.x, RM.z); R.rebase(x, RM.y - v.y, z, 0); } detach(); S = null; off.x = off.z = me.soft = 0; HERO.g.position.set(RM.x, RM.y, RM.z); return false; }
    const [ox, oz] = local(v, RM.x, RM.z); RM.yaw = RM.face = v.yaw; S = { v, ph: 'out', t: 0, ox, oz, side: 1, gy: RM.y - v.y }; me.out = S; return true;
  };
  function finish() { const v = S.v, [x, z] = local(v, RM.x, RM.z); R.rebase(x, RM.y - v.y, z, 0); detach(); S = null; me.out = null; HERO.g.position.set(RM.x, RM.y, RM.z); HERO.g.rotation.y = -RM.face; }
  const thud = v => { SND.note(95, 0, .07, .22, 'square'); SND.note(58, .01, .1, .3, 'triangle'); };

  me.frame = dt => {
    me.soft = Math.max(0, me.soft - dt); for (const v of RM.cars) { const P = parts(v); if (P && P.door && (P.want || P.open)) { const a = P.open || 0, w = P.want || 0; P.open = a < w ? Math.min(w, a + dt * 3.4) : Math.max(w, a - dt * 4); if (a > 0 && P.open === 0) thud(v); P.door.rotation.y = P.open * (P.s.swing || 1); } }
    if (me.on && S && S.ph !== 'out' && S.v !== RM.veh) { detach(); S = null; } if (!S) { if (RM.veh) sit(RM.veh); else { if (HERO.g.parent !== surface) detach(); return false; } } const v = S.v, P = parts(v); S.t += dt; if (S.ph === 'seat' && S.quit) { S.quit = false; seated(v, dt); leaveVehicle(); return true; }
    if (S.ph === 'walk') {
      let d = S.sp * dt; while (d > 0 && S.path.length) { const [x, z] = S.path[0], l = Math.hypot(x - S.x, z - S.z); if (l <= d) { S.x = x; S.z = z; d -= l; S.path.shift(); } else { S.x += (x - S.x) / l * d; S.z += (z - S.z) / l * d; const a = Math.atan2(z - S.z, x - S.x) + v.yaw; let k = ((a - S.face + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; S.face += k * (1 - Math.exp(-dt * 13)); d = 0; } }
      const [x, z] = world(v, S.x, S.z); HERO.g.position.set(x, groundY(x, z, v.y), z); HERO.g.rotation.y = -S.face; HERO.pose(S.sp, 0, dt); off.x += (x - v.x - off.x) * (1 - Math.exp(-dt * 7)); off.z += (z - v.z - off.z) * (1 - Math.exp(-dt * 7)); if (!S.path.length) { S.gy = groundY(x, z, v.y) - v.y; toSeat(v); S.ph = 'in'; if (isBike(v.kind)) setTimeout(() => S && S.v === v && hat('bike'), 500); } return true;
    }
    if (S.ph === 'quick') { const u = sm(0, .7, S.t); seated(v, dt); tilt(v, u); const e = R.save(); R.load(S.from); R.load(e, u); if (u >= 1) S.ph = 'seat', hat(v.kind); return true; }
    if (S.ph === 'in') {
      const car = isCar(v.kind); let end; if (car) { const f = 8 + S.t * 30 * 1.85; if (f > 26) P.want = f < 98 ? 1.15 : 0; carIn(v, Math.min(f, 114)); end = f >= 114; } else { if (P.door) P.want = S.t < 1.35 ? 1.3 : 0; const u = Math.max(0, S.t - (P.door ? .35 : 0)) / (P.door ? 1.25 : isBike(v.kind) ? 1.05 : .95); climb(v, Math.min(1, u), false); tilt(v, sm(.3, 1, u)); end = u >= 1; }
      const k = 1 - sm(0, .28, S.t); if (k > 0) R.load(S.from, k); if (end) { S.ph = 'seat'; hat(v.kind); } return true;
    }
    if (S.ph === 'out') {
      let end; if (isCar(v.kind)) { const f = 10 + S.t * 30 * 1.75; P.want = f < 98 ? 1.15 : 0; carOut(v, Math.min(f, 104)); end = f >= 104; } else { if (P.door) P.want = S.t < 1.45 ? 1.3 : 0; const u = Math.max(0, S.t - (P.door ? .3 : 0)) / (P.door ? 1.25 : .95); if (u > .4) hat(null); climb(v, 1 - Math.min(1, u), true); tilt(v, sm(.3, 1, 1 - u)); end = u >= 1; }
      if (end) finish(); return true;
    }
    seated(v, dt); tilt(v, 1); return true;
  };
  me.cam = dt => { if (!(S && S.ph === 'walk')) { const k = Math.exp(-dt * 3.2); off.x *= k; off.z *= k; } return off; };
  me.debug = () => S; return me;
})(S);
