/* Suspension: every wheel follows the road on its own spring and damper, and the body sits on top: it sinks, pitches under
   brakes and throttle, rolls in bends and bounces over bumps. Also the speed breakers on the smaller streets.
   vehicles.js still does the handling; this only moves what you see, plus a little lost speed on a breaker. */
'use strict';
const SUSP = (SOUND => {
  /* k spring (1/s2 for each unit of body mass), c damper (1/s), up most travel up and down in m, cg height of the centre of mass, ir and ip how hard it is to roll and pitch (gyration radius squared) */
  const W2 = f => (f * 6.2832) ** 2, S = { hatch: { f: 1.55, z: .34, cg: .52, up: .085, ir: .32, ip: 1.45 }, car: { f: 1.35, z: .32, cg: .52, up: .095, ir: .36, ip: 1.9 }, auto: { f: 1.95, z: .24, cg: .62, up: .07, ir: .2, ip: .62 }, bike: { f: 1.9, z: .36, cg: .6, up: .1, ir: 1, ip: .5 }, scooter: { f: 1.9, z: .34, cg: .55, up: .1, ir: 1, ip: .5 }, cruiser: { f: 1.8, z: .36, cg: .52, up: .1, ir: 1, ip: .5 }, street: { f: 2.1, z: .4, cg: .6, up: .1, ir: 1, ip: .5 }, erick: { f: 1.9, z: .2, cg: .66, up: .06, ir: .2, ip: .62 }, bus: { f: 1.15, z: .3, cg: 1.15, up: .12, ir: 1.1, ip: 8.5 }, lowbus: { f: 1.15, z: .3, cg: 1.1, up: .12, ir: 1.1, ip: 7.5 }, coach: { f: 1.05, z: .32, cg: 1.3, up: .12, ir: 1.2, ip: 11 }, zaz: { f: 1.6, z: .3, cg: .5, up: .08, ir: .26, ip: 1.1 }, coupe: { f: 1.9, z: .4, cg: .44, up: .06, ir: .4, ip: 1.8 } };
  for (const k in S) { const s = S[k]; s.k = W2(s.f); s.c = 2 * s.z * s.f * 6.2832; }

  /* ---------- speed breakers: painted humps across streets, away from junctions, never on flyovers ---------- */
  const H = .095, HL = .85, list = [], hash = new Map(), key = (x, z) => Math.floor(x / 12) * 9973 + Math.floor(z / 12); let built = false;
  function place() {
    if (built) return; built = true; let r = 5150; const rn = () => (r = r * 16807 % 2147483647) / 2147483647, o = {}, one = (R, d) => {
      if (d < 26 || d > R.L - 26) return; alongRoad(R, d, 0, o); const { x, z, tx, tz } = o, h = R.w / 2; if (inRampFast(x, z) || FO.y(x, z, 99) !== null || LKO0 && (LKO0.open(x, z) || LKO0.baz(x, z)) || list.some(b => (b.x - x) ** 2 + (b.z - z) ** 2 < 6400)) return;
      for (const a of [-12, -5, 0, 5, 12]) for (const [c, ...q] of [0, h, -h].map(e => [0, x + tx * a - tz * e, z + tz * a + tx * e])) { if (!isFinite(q[0])) return; let n = 0; const seen = new Set(); for (const s of RI.get(rk(q[0], q[1])) || []) { const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1, t = clamp(((q[0] - s[0]) * dx + (q[1] - s[1]) * dz) / L, 0, 1); if ((s[0] + dx * t - q[0]) ** 2 + (s[1] + dz * t - q[1]) ** 2 < (s[4] + 1) ** 2 && Math.abs(dx * tz - dz * tx) / Math.sqrt(L) > .35 && !seen.has(s[5])) { seen.add(s[5]); n++; } } if (n) return; }
      for (let e = -h + .4; e <= h - .4; e += .8) if (pushOut(x - tz * e, z + tx * e, .2, 0).hit) return; const b = { x, z, tx, tz, h: h - .12 }; list.push(b); const seen = new Set(); for (let e = -h; e <= h; e += 2) for (const a of [-1, 1]) { const k = key(x - tz * e + tx * a, z + tx * e + tz * a); if (!seen.has(k)) { seen.add(k); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(b); } }
    };
    for (const R of ROADS) if (R.w >= 5 && R.w < 12 && !R.fo && R.L > 90 && list.length < 420) for (let d = 40 + rn() * 60; d < R.L - 30; d += 130 + rn() * 160) if (rn() < .7) one(R, d);
    const G = new Grid(400), ye = col('#d8a21f'), bl = col('#25231f'); for (const b of list) { const g = G.get(b.x, b.z), n = Math.round(b.h * 2 / .5), P = (a, e, y) => [b.x + b.tx * a - b.tz * e, .162 + y, b.z + b.tz * a + b.tx * e]; for (let i = 0; i < n; i++) { const e0 = -b.h + i / n * 2 * b.h, e1 = e0 + 2 * b.h / n; for (let j = 0; j < 6; j++) { const a0 = (j / 3 - 1) * HL, a1 = ((j + 1) / 3 - 1) * HL; g.quad(P(a0, e0, hump(a0)), P(a0, e1, hump(a0)), P(a1, e1, hump(a1)), P(a1, e0, hump(a1)), i % 2 ? ye : bl); } } }
    const m = lam({}); FX.skin(m, 'hump', { t: 'a', s: '.62', s2: '.171', n: '.6', c: '.45', soak: '.7', pud: '0.', film: '.8', dry: '.05' }); m.polygonOffset = true; m.polygonOffsetFactor = -5; m.polygonOffsetUnits = -20; G.each(b => { b.i.length && upward(b); add(surface, b, m, { recv: 1, far: .35 }); }); surface.updateMatrixWorld(true);
  }
  const hump = a => Math.abs(a) < HL ? H * (.5 + .5 * Math.cos(a / HL * Math.PI)) : 0;
  const breaker = (x, z) => { for (const b of hash.get(key(x, z)) || []) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dz * b.tx - dx * b.tz) < b.h) { const y = hump(dx * b.tx + dz * b.tz); if (y) return y; } } return 0; };
  /* how far ahead along a heading the next breaker is, or 1e9 */
  const ahead = (x, z, hx, hz, R) => { let m = 1e9; for (let i = 0; i <= R; i += 6) for (const b of hash.get(key(x + hx * i, z + hz * i)) || []) { const dx = b.x - x, dz = b.z - z, d = dx * hx + dz * hz; if (d > -1 && d < m && Math.abs(b.tx * hx + b.tz * hz) > .8 && Math.abs(dz * hx - dx * hz) < b.h) m = d; } return m; };
  /* small unevenness: broken edges and patches on the road, much more on dirt */
  const wave = (a, b) => Math.sin(a * 1.9 + b * .7) * .45 + Math.sin(a * .83 - b * 1.31 + 1.7) * .35 + Math.sin(a * 4.1 + b * 2.9 + .4) * .2, rough = (x, z, dirt) => wave(x, z) * (dirt ? .021 : .0045) + (dirt ? Math.max(0, wave(x * .31, z * .37) - .55) * -.06 : 0);

  const st = new WeakMap(), clampY = (v, m) => clamp(v, -m, m);
  function pose(v, dt) {
    const P = v.g && v.g.userData.parts; if (!P) return; const s = P.s, q = S[v.kind], bike = !!s.lean; let e = st.get(v); if (!e) st.set(v, e = { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, v: v.v, yaw: v.yaw, w: [], base: P.turn.map(t => t[0].position.y), hit: 0, off: 1 });
    const near = (v.x - RM.x) ** 2 + (v.z - RM.z) ** 2 < 3600; if (!near || FX.level < 1 && v !== RM.veh) { if (!e.off) { e.off = 1; put(v, P, e, bike, 0); } return; } e.off = 0;
    const c = Math.cos(v.yaw), n = Math.sin(v.yaw), [fx, fz] = s.front, [bx, bz] = s.rear, Wh = bike ? [[fx, 0], [bx, 0]] : [...(fz ? [[fx, fz], [fx, -fz]] : [[fx, 0]]), [bx, bz], [bx, -bz]], still = Math.abs(v.v) < .05 && e.rest && v !== RM.veh;
    if (dt > 0 && !still) {
      const tp = Math.tan(v.pitch || 0); Wh.forEach(([a, b], i) => { const x = v.x + c * a - n * b, z = v.z + n * a + c * b, g = clamp(groundY(x, z, v.y) - v.y - tp * a, -.22, .22) + breaker(x, z) + rough(x, z, v.dirt), w = e.w[i] || (e.w[i] = { y: g, v: 0 }); const y0 = w.y; w.y += (g - w.y) * (1 - Math.exp(-dt * 45)); w.v = (w.y - y0) / dt; });
      const ax = clamp((v.v - e.v) / dt, -11, 9); let d = v.yaw - e.yaw; d -= 6.28319 * Math.round(d / 6.28319); const ay = clamp(d / dt * v.v, -10, 10); e.v = v.v; e.yaw = v.yaw; e.ax = lerp(e.ax || 0, ax, 1 - Math.exp(-dt * 22)); e.ay = lerp(e.ay || 0, ay, 1 - Math.exp(-dt * 22));
      const N = Math.ceil(Math.min(dt, .06) / .0045), h = Math.min(dt, .06) / N; for (let j = 0; j < N; j++) {
        let F = 0, Mp = 0, Mr = 0; const share = 1 / Wh.length; Wh.forEach(([a, b], i) => { const w = e.w[i], by = e.y + e.p * a - e.r * b, vb = e.vy + e.vp * a - e.vr * b; let f = q.k * (w.y - by) + q.c * (w.v - vb) * (w.v > vb ? .75 : 1.2); const over = Math.abs(w.y - by) - q.up; if (over > 0) f += Math.sign(w.y - by) * over * q.k * 9; f *= share; F += f; Mp += f * a; Mr -= f * b; });
        e.vy += F * h; e.y += e.vy * h; e.vp += (Mp + e.ax * q.cg * .62) / q.ip * h; e.p += e.vp * h; if (!bike) { e.vr += (Mr - e.ay * q.cg * .62) / q.ir * h; e.r += e.vr * h; } }
      e.y = clampY(e.y, .32); e.p = clampY(e.p, .2); e.r = clampY(e.r, .2); if (!isFinite(e.y + e.p + e.r)) Object.assign(e, { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, w: [] });
      e.rest = Math.abs(e.vy) + Math.abs(e.vp) + Math.abs(e.vr) < .002; const mid = breaker(v.x + c * fx, v.z + n * fx); if (mid > .05 && Math.abs(v.v) > 5 && v === RM.veh && RM.t - (e.hit || 0) > .5) { e.hit = RM.t; const k = Math.abs(v.v); v.v *= 1 - Math.min(.28, (k - 5) * .022); v.last = v.v; RM.shake = Math.min(.25, k * .016); S0.note(62, 0, .14, Math.min(.4, k * .025), 'triangle'); }
    } put(v, P, e, bike, 1, Wh);
  }
  const S0 = { note: (...a) => SOUND.note(...a) };
  function put(v, P, e, bike, on, Wh) {
    const y = on ? e.y : 0, p = on ? e.p : 0, r = on ? e.r : 0; if (bike) {
      P.lean.position.y = y; P.lean.rotation.z = p; P.body.rotation.z = 0; P.body.position.y = 0; const at = (o, i, a) => { o.position.y = (on && e.w[i] ? clamp(e.w[i].y - (y + p * a), -.11, .11) : 0); }; at(P.turn[0][1], 0, P.s.front[0]); P.back.position.y = P.s.r + (on && e.w[1] ? clamp(e.w[1].y - (y + p * P.s.rear[0]), -.11, .11) : 0);
      if (HERO.g && HERO.g.parent === v.g) { HERO.g.position.y = y; HERO.g.rotation.z = p; } return;
    }
    P.body.position.y = y; P.body.rotation.z = p; P.body.rotation.x = r; const two = P.turn.length > 1; P.turn.forEach((t, i) => { t[0].position.y = e.base[i] + (on && e.w[i] ? e.w[i].y : 0); }); const a = e.w[two ? 2 : 1], b = e.w[two ? 3 : 2]; if (on && a && b) { P.back.position.y = P.s.r + (a.y + b.y) / 2; P.back.rotation.x = -(a.y - b.y) / (2 * P.s.rear[1]); } else { P.back.position.y = P.s.r; P.back.rotation.x = 0; }
  }
  const pose0 = V.pose; V.pose = (v, dt) => { const g = dt; pose0(v, g); pose(v, g); };
  ROAM.on('start', place);

  /* other people's vehicles near the player: one spring for the whole body */
  const fleet = (c, k, dt) => { const s = VEHICLES[k], q = S[k], hx = Math.cos(c.yaw), hz = Math.sin(c.yaw), b = c.sp || (c.sp = { y: 0, v: 0, p: 0, w: 0, r: 0, u: 0, l: c.v, yaw: c.yaw }); if (!dt) return; const f = breaker(c.x + hx * s.front[0], c.z + hz * s.front[0]), g = breaker(c.x + hx * s.rear[0], c.z + hz * s.rear[0]), a = clamp((c.v - b.l) / dt, -8, 4); let d = c.yaw - b.yaw; d -= 6.28319 * Math.round(d / 6.28319); b.l = c.v; b.yaw = c.yaw; const y = (f + g) / 2, p = (f - g) / (s.front[0] - s.rear[0]) + a * q.cg * .62 / (q.k * 1.1), r = isBike(k) ? 0 : -clamp(d / dt * c.v, -6, 6) * q.cg * .5 / (q.k * .5), h = Math.min(dt, .05) / 3; for (let i = 0; i < 3; i++) { b.v += ((y - b.y) * q.k * 2 - b.v * q.c * 1.6) * h; b.y += b.v * h; b.w += ((p - b.p) * q.k * 2 - b.w * q.c * 1.6) * h; b.p += b.w * h; b.u += ((r - b.r) * q.k - b.u * q.c) * h; b.r += b.u * h; } b.y = clampY(b.y, .2); b.p = clampY(b.p, .12); b.r = clampY(b.r, .1); };
  return { S, list, breaker, ahead, pose, fleet, state: v => st.get(v), place };
})(S);
