/* The player on foot: Sanjay (sanjay.js, by Mrxxx, CC BY 4.0) moved by the Mixamo data in anim.js.
   Without sanjay.js a simple stand-in in his colours is drawn instead. */
'use strict';
{
  const SJ = typeof ME_MODEL !== 'undefined' ? ME_MODEL : typeof SANJAY === 'undefined' ? null : SANJAY, HK = SJ ? SJ.bones[0][3] / (ANIM.bones[0][3] * .01) : 1, N = ANIM.bones.map(b => b[0]), IX = n => N.indexOf(n), C = {};
  for (const k in ANIM.clips) { const c = ANIM.clips[k], s = atob(c.q), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); C[k] = { ...c, q: new Int16Array(a.buffer), len: c.n / c.fps, loop: /idle|walk|run/.test(k) }; if (c.speed) C[k].speed = c.speed * HK; }
  let bones = [], state = 'idle', t = 0, fade = 0, airT = 0, land = 0; const nb = N.length, cur = new Float32Array(nb * 4), snap = new Float32Array(nb * 4), H = [0, 0, 0], HS = [0, 0, 0], q0 = new T3.Quaternion(), q1 = new T3.Quaternion();
  const sample = (c, time) => { let f = time * c.fps; const L = c.n - 1; f = c.loop ? ((f % L) + L) % L : clamp(f, 0, L - .001); const i = f | 0, u = f - i; for (let b = 0; b < nb; b++) { const o = (i * nb + b) * 4, p = o + nb * 4; q0.set(c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]).normalize(); q1.set(c.q[p], c.q[p + 1], c.q[p + 2], c.q[p + 3]).normalize(); q0.slerp(q1, u).toArray(cur, b * 4); } for (let j = 0; j < 3; j++) H[j] = lerp(c.h[i * 3 + j], c.h[i * 3 + 3 + j], u) * .01 * HK; };
  const go = s => { if (s === state) return; for (let b = 0; b < nb; b++) bones[b].quaternion.toArray(snap, b * 4); HS[0] = bones[0].position.x; HS[1] = bones[0].position.y; HS[2] = bones[0].position.z; const both = /walk|run/.test(s) && /walk|run/.test(state); t = both ? t / C[state].len * C[s].len : s === 'jump' ? C.jump.air[0] / 30 - .06 : 0; state = s; fade = s === 'jump' ? .1 : .2; go.f = fade; };
  const unpack = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
  const sanjay = r => {
    const inv = []; for (let i = 0; i < nb; i++) inv.push(new T3.Matrix4().fromArray(SJ.inv, i * 16)); r.updateMatrixWorld(true); const sk = new T3.Skeleton(bones, inv), maps = [];
    const tex = (d, i, col = true) => { if (typeof d === 'number') return maps[d]; const t = new T3.Texture(), im = new Image(); t.flipY = false; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; if (col) { t.colorSpace = T3.SRGBColorSpace; maps[i] = t; } im.onload = () => { t.needsUpdate = true; }; im.src = d; t.image = im; return t; };
    SJ.parts.forEach((p, i) => {
      const mine = typeof ME !== 'undefined' ? ME : null; if (mine && mine.hide.test(p.name)) return; const pmap = mine && mine.maps[i] || p.map;   /* me.js: the player's own face and clothes */
      const g = new T3.BufferGeometry(), q = unpack(p.p, Uint16Array), v = new Float32Array(q.length); for (let k = 0; k < q.length; k++) v[k] = q[k] * 2 / 65535 + [-1, -.1, -1][k % 3];
      g.setAttribute('position', new T3.BufferAttribute(v, 3)); g.setAttribute('normal', new T3.BufferAttribute(unpack(p.nr, Int8Array), 3, true)); g.setAttribute('uv', new T3.BufferAttribute(unpack(p.uv, Uint16Array), 2, true)); g.setAttribute('skinIndex', new T3.BufferAttribute(unpack(p.j, Uint8Array), 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(unpack(p.w, Uint8Array), 4, true)); g.setIndex(new T3.BufferAttribute(unpack(p.f, Uint16Array), 1));
      const hair = /hair/.test(p.name), o = { side: T3.DoubleSide, roughness: /look/.test(p.name) ? .62 : /body/.test(p.name) ? .7 : .85, metalness: 0, envMapIntensity: .55 }; if (pmap !== undefined) o.map = tex(pmap, i); else { o.color = 0x08090b; o.roughness = .15; } if (p.nm) o.normalMap = tex(p.nm, i, false); if (hair) o.alphaTest = .4;
      const m = new T3.SkinnedMesh(g, new T3.MeshStandardMaterial(o)); m.frustumCulled = false; m.castShadow = !/glasses/.test(p.name); m.userData.hair = hair; r.add(m); m.updateMatrixWorld(true); m.bind(sk, new T3.Matrix4());
    });
  };
  HERO.build = g => {
    const jk = col('#4a2c20'), tee = col('#e9e6df'), pa = col('#1f2126'), sk = SKIN[0], sh = col('#f0efeb'), off = n => { const b = ANIM.bones[IX(n)]; return [b[2] * .01, b[3] * .01, b[4] * .01]; };
    const part = (n, f, s) => { const b = new B(); f(b); const m = b.mesh(MAT.solid); m.matrixAutoUpdate = true; if (s) m.scale.set(...s); m.castShadow = true; bones[IX(n)].add(m); }, limb = (n, c, r, r1, k, joint = r) => part(n, b => { b.tube([0, 0, 0], off(c), r, k, 10, r1); ball(b, 0, 0, 0, joint, k); });
    part('Hips', b => { ball(b, 0, 0, 0, .135, pa, .95); }, [1.15, 1, .85]); part('Spine', b => ball(b, 0, .03, 0, .135, jk, 1.05), [1.12, 1, .85]); part('Spine1', b => ball(b, 0, .05, 0, .15, jk, 1.05), [1.15, 1, .84]);
    part('Spine2', b => { ball(b, 0, .05, 0, .165, jk, .95); }, [1.2, 1, .8]); part('Spine2', b => ball(b, 0, .05, .062, .115, tee, 1.15), [.62, 1, 1]); part('Spine1', b => ball(b, 0, .05, .052, .105, tee, 1.15), [.6, 1, 1]); part('Spine', b => ball(b, 0, .03, .045, .098, tee, 1.1), [.6, 1, 1]); part('Neck', b => { b.tube([0, -.02, 0], [0, .11, .02], .056, sk, 10, .05); b.tube([0, -.03, 0], [0, .03, .005], .082, jk, 10, .07); });
    part('Head', b => { ball(b, 0, .1, .025, .098, sk, 1.24); ball(b, 0, .125, .01, .108, HAIR, 1.12, 0, 4); ball(b, 0, .052, .03, .0905, col('#3a2418'), .84, 4, 7); ball(b, 0, .1, .125, .016, sk, 1.4); for (const s of [-1, 1]) { b.box(s * .039, .112, .116, .029, .03, .008, 1, 0, col('#101114')); ball(b, s * .098, .095, .02, .02, sk, 1.4); } b.box(0, .13, .118, .06, .006, .006, 1, 0, col('#101114')); });
    for (const s of ['Left', 'Right']) { limb(s + 'Shoulder', s + 'Arm', .07, .078, jk); limb(s + 'Arm', s + 'ForeArm', .062, .05, jk, .078); limb(s + 'ForeArm', s + 'Hand', .05, .038, jk); part(s + 'Hand', b => { const e = off(s + 'HandMiddle1'); b.tube([0, 0, 0], e, .034, sk, 8, .04); ball(b, e[0] * 1.35, e[1] * 1.35, e[2] * 1.35, .04, sk, 1.1); }); limb(s + 'UpLeg', s + 'Leg', .088, .062, pa, .095); limb(s + 'Leg', s + 'Foot', .06, .045, pa); part(s + 'Foot', b => { ball(b, 0, 0, 0, .05, sh); b.tube([0, .0, 0], off(s + 'ToeBase'), .05, sh, 10, .045); }); part(s + 'ToeBase', b => { b.tube([0, 0, 0], off(s + 'Toe_End'), .046, sh, 10, .036); ball(b, ...off(s + 'Toe_End'), .037, sh); }); }
  };
  HERO.p = null; HERO.make = () => {
    const g = new T3.Group(), r = new T3.Group(); r.rotation.y = Math.PI / 2; g.add(r); bones = ANIM.bones.map(([n, p, x, y, z]) => { const b = new T3.Bone(); b.position.set(x * .01, y * .01, z * .01); return b; }); if (SJ) SJ.bones.forEach((b, i) => bones[i].position.set(b[2], b[3], b[4])); ANIM.bones.forEach(([, p], i) => (p < 0 ? r : bones[p]).add(bones[i])); SJ ? sanjay(r) : HERO.build(g); state = 'idle'; t = fade = 0; HERO.bones = bones; return g;
  };
  HERO.pose = (speed, air, dt) => {
    const want = air ? 'jump' : speed > (state === 'run' ? 2.7 : 3.1) ? 'run' : speed > .12 ? 'walk' : 'idle'; if (air && !HERO.wasAir) airT = 0; HERO.wasAir = air; go(want); const c = C[state];
    if (state === 'jump') { airT += dt; const u = clamp(airT / .7, 0, 1); t = lerp(c.air[0] - 3, c.air[1] + 3, u) / c.fps; } else t += dt * (c.speed ? clamp(speed / c.speed, .45, 1.5) : 1); if (c.loop) t %= c.len;
    sample(c, t); fade = Math.max(0, fade - dt); const w = fade ? 1 - fade / go.f : 1, e = w * w * (3 - 2 * w); for (let b = 0; b < nb; b++) { q1.fromArray(cur, b * 4); if (w < 1) q1.copy(q0.fromArray(snap, b * 4).slerp(q1, e)); bones[b].quaternion.copy(q1); } bones[0].position.set(lerp(HS[0], H[0], w < 1 ? e : 1), lerp(HS[1], H[1], w < 1 ? e : 1), lerp(HS[2], H[2], w < 1 ? e : 1)); HERO.state = state;
  };

  /* ---------- posing for vehicles (ride.js). Points are in the vehicle's own frame: x forward, y up, z right; the figure's inner frame is (-z, y, x) ---------- */
  const PA = ANIM.bones.map(b => b[1]), Wq = N.map(() => new T3.Quaternion()), Wp = N.map(() => new T3.Vector3()), V = () => new T3.Vector3(), QI = () => new T3.Quaternion(), BQ = [], tq = QI(), tr = QI();
  if (SJ) for (let i = 0; i < nb; i++) BQ.push(QI().setFromRotationMatrix(new T3.Matrix4().fromArray(SJ.inv, i * 16).invert()));
  const R = HERO.rig = {
    C, IX, Wp, Wq, BQ, HK, bones: () => bones, v2r: (p, o = V()) => o.set(-p[2], p[1], p[0]),
    fk() { for (let b = 0; b < nb; b++) { const p = PA[b], o = bones[b]; if (p < 0) { Wq[b].copy(o.quaternion); Wp[b].copy(o.position); } else { Wq[b].multiplyQuaternions(Wq[p], o.quaternion); Wp[b].copy(o.position).applyQuaternion(Wq[p]).add(Wp[p]); } } },
    clip(k, time) { sample(C[k], time); for (let b = 0; b < nb; b++) bones[b].quaternion.fromArray(cur, b * 4); bones[0].position.fromArray(H); return bones[0].position; },
    turn(b, q) { bones[b].quaternion.copy(tq.copy(PA[b] < 0 ? tq.identity() : Wq[PA[b]]).invert()).multiply(q); },
    /* bend a limb so that its end reaches a point; pole = the way the elbow or knee points, end = how the hand or foot is turned, w = how much */
    limb(a, b, c, to, pole, end, w = 1) {
      if (w <= 0) return; R.fk(); const A = Wp[a], T = Wp[c].clone().lerp(to, w), eq = end ? Wq[c].clone().slerp(end, w) : Wq[c].clone(), l1 = A.distanceTo(Wp[b]), l2 = Wp[b].distanceTo(Wp[c]), v = T.clone().sub(A), L = clamp(v.length(), .05, (l1 + l2) * .998); v.normalize(); const k = (L * L + l1 * l1 - l2 * l2) / (2 * L), d = pole.clone(), was = Wp[b].clone().sub(A); d.addScaledVector(v, -d.dot(v)).normalize(); if (w < 1) { was.addScaledVector(v, -was.dot(v)).normalize(); d.lerp(was, 1 - w).addScaledVector(v, -d.dot(v)).normalize(); }
      const E = A.clone().addScaledVector(v, k).addScaledVector(d, Math.sqrt(Math.max(0, l1 * l1 - k * k))), end2 = A.clone().addScaledVector(v, L); tr.setFromUnitVectors(Wp[b].clone().sub(A).normalize(), E.clone().sub(A).normalize()).multiply(Wq[a]); R.turn(a, tr.clone()); R.fk();
      tr.setFromUnitVectors(Wp[c].clone().sub(Wp[b]).normalize(), end2.sub(Wp[b]).normalize()).multiply(Wq[b]); R.turn(b, tr.clone()); R.fk(); R.turn(c, eq);
    },
    arm(right, h, pole, w = 1) { const s = right ? 'Right' : 'Left', a = IX(s + 'Arm'), c = IX(s + 'Hand'); if (w <= 0) return; R.fk(); const d = h.clone().sub(Wp[a]); d.y *= .4; d.x *= .35; d.normalize(); const q = QI().setFromUnitVectors(V().set(0, 1, 0).applyQuaternion(Wq[c]), d).multiply(Wq[c]); R.limb(a, IX(s + 'ForeArm'), c, h.clone().addScaledVector(d, -.085), pole, q, w); },
    leg(right, ankle, pole, w = 1, q) { const s = right ? 'Right' : 'Left', c = IX(s + 'Foot'); R.limb(IX(s + 'UpLeg'), IX(s + 'Leg'), c, ankle, pole, q || BQ[c], w); if (!q) { const t = IX(s + 'ToeBase'); R.fk(); bones[t].quaternion.slerp(tq.copy(Wq[c]).invert().multiply(BQ[t]), w); } },
    save() { return { q: bones.map(b => b.quaternion.clone()), p: bones[0].position.clone() }; }, load(s2, w = 1) { bones.forEach((b, i) => w < 1 ? b.quaternion.slerp(s2.q[i], w) : b.quaternion.copy(s2.q[i])); w < 1 ? bones[0].position.lerp(s2.p, w) : bones[0].position.copy(s2.p); },
    /* the figure's own origin moves by (x, y, z) in the vehicle's frame and turns by a: keep the body where it is, then let pose() blend on from there */
    rebase(x, y, z, a) { tq.setFromAxisAngle(V().set(0, 1, 0), a); const p = bones[0].position; p.x += z; p.y -= y; p.z -= x; p.applyQuaternion(tq); bones[0].quaternion.premultiply(tq); state = 'ride'; }, helmet: null,
  };
}
