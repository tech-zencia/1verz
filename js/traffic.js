/* How other people drive. Speed follows the Intelligent Driver Model (free road, gap and closing speed), lane changes follow
   MOBIL (worth it for me, safe for whoever is behind there), both by Treiber, Hennecke, Helbing and Kesting.
   On top: overtaking on two-way streets, planning the next turn, giving way, slowing for bends and speed breakers,
   indicators and brake lights. city.js keeps the list of vehicles and their places; this decides speed and lane. */
'use strict';
const TRAF = (() => {
  /* a gentle pull-away, b comfortable braking (m/s2), t time gap (s), s gap when standing (m), turn speed round a square corner (m/s) */
  const P = { car: { a: 1.7, b: 2.3, t: 1.05, s: 1.5, turn: 4.4 }, hatch: { a: 1.8, b: 2.4, t: 1, s: 1.4, turn: 4.6 }, auto: { a: 1.3, b: 2.2, t: .85, s: 1.1, turn: 4 }, erick: { a: .9, b: 1.8, t: .9, s: 1, turn: 2.8 }, bike: { a: 2.3, b: 2.7, t: .75, s: 1, turn: 4.8 }, bus: { a: 1, b: 1.8, t: 1.4, s: 2, turn: 2.9 } };
  const idm = (p, v, v0, lead, gap) => { const s = p.s + Math.max(0, v * p.t + v * (v - lead) / (2 * Math.sqrt(p.a * p.b))), f = v < v0 ? 1 - (v / Math.max(v0, .1)) ** 4 : -(v - v0) * 1.3 / p.a; return p.a * (f - (s / Math.max(gap, .12)) ** 2); }, free = (p, v, v0) => idm(p, v, v0, v, 1e6);
  /* Metro pillars in the road. Where a street runs under the viaduct its centre line can pass through the pillars, so the lanes
     next to them are closed: pier(r) lists the pillars standing in a road (how far along it, how far from its centre line), found once per road from
     the pillar solids; strip(c) is the part of the road's width they take up near vehicle c, and the lanes there are the usual
     ones that miss the strip, or one beside it. */
  const pier = r => { if (r.pier !== undefined) return r.pier; r.pier = null; if (typeof SOL === 'undefined' || r.fo || !r.cum || r.one && r.w >= 7) return null;   /* city.js laneRoom() looks after wide one-way roads */ const A = [], seen = new Set(), o = {}, L = r.cum[r.cum.length - 1];
    for (let d = 0; d <= L; d += 6) { alongRoad(r, d, 0, o); for (const b of SOL.get(sk(o.x, o.z)) || []) { if (b.p || b.h !== 99 || b.a > 1.3 || b.b > 1.3 || b.a < .9 || b.b < .9) continue; const dx = b.x - o.x, dz = b.z - o.z; if (Math.abs(dx * o.tx + dz * o.tz) > 5) continue; const n = dz * o.tx - dx * o.tz; if (Math.abs(n) > r.w * .5 || seen.has(b)) continue; seen.add(b); A.push({ d: d + dx * o.tx + dz * o.tz, n }); } }
    return r.pier = A.length ? A : null; };
  const strip = c => { const A = pier(c.r); if (!A) return null; let lo = 1e9, hi = -1e9; for (const q of A) { const g = (q.d - c.d) * (c.dir || 1); if (g < -7 || g > 12 + c.v * 2.2) continue; lo = Math.min(lo, q.n - 1.15); hi = Math.max(hi, q.n + 1.15); } return hi > lo ? { lo, hi } : null; };
  const lanesOf = (c, k) => { const L = lanes0(c, k), P = strip(c); if (!P) return L; const f = c.r.one ? -1 : -c.dir, ok = l => l * f + .95 < P.lo || l * f - .95 > P.hi, F = L.filter(ok); if (F.length) return F;
    const w = c.r.w, N = [(P.lo - 1) / f, (P.hi + 1) / f].filter(l => Math.abs(l) <= .44 * w && (c.r.one || l > 0)); return N.length ? [N.sort((a, b) => Math.abs(a - c.lane) - Math.abs(b - c.lane))[0]] : L; };
  const lanes0 = (c, k) => { const w = c.r.w, two = k === 'bike' || k === 'erick'; if (c.r.fo) return [c.lane]; return c.r.one ? w >= 6 ? [.27 * w, -.22 * w] : [c.lane] : w >= 9 ? [two ? .36 * w : .33 * w, .14 * w] : [(two ? .36 : .25) * w]; };
  const stat = { change: 0, over: 0, yield: 0 };

  /* everyone near c, seen from c: how far ahead, how far to the right, which way they go */
  function look(c, L, apart) { const hx = c.tx * c.dir, hz = c.tz * c.dir, o = []; for (const e of L) { if (e === c || !e.r || apart(e, c)) continue; const a = e.x - c.x, b = e.z - c.z, g = a * hx + b * hz; if (g > 48 || g < -30) continue; o.push({ e, g, s: b * hx - a * hz, dot: (e.tx * hx + e.tz * hz) * e.dir }); } return o; }
  /* the vehicle ahead and the one behind if c drove `off` metres further to the left */
  function gaps(c, S, off) { let f = null, r = null; for (const q of S) { if (q.dot < .5 || Math.abs(q.s + off) > (c.wid + q.e.wid) / 2 + .3) continue; if (q.g >= 0) { if (!f || q.g < f.g) f = q; } else if (!r || q.g > r.g) r = q; } return [f, r]; }
  const span = (c, q) => Math.abs(q.g) - (c.len + q.e.len) / 2;
  /* is there room beside c to move left (to > 0) or right */
  const room = (c, S, to) => { for (const q of S) { const s = -q.s * to; if (q.dot > -.5 && s > 0 && Math.abs(q.g) < (c.len + q.e.len) / 2 + .6 && s < (c.wid + q.e.wid) / 2 + .28) return false; } return true; };
  /* nobody coming the other way for the time an overtaking takes */
  const clearAhead = (c, all, D2) => { const hx = c.tx * c.dir, hz = c.tz * c.dir; for (const e of all) { if (e === c || !e.r) continue; const a = e.x - c.x, b = e.z - c.z, g = a * hx + b * hz; if (g > -4 && g < D2 && Math.abs(b * hx - a * hz) < c.r.w * .8 && (e.tx * hx + e.tz * hz) * e.dir < .3) return false; } if (RM.veh) { const v = RM.veh, a = v.x - c.x, b = v.z - c.z, g = a * hx + b * hz; if (g > -4 && g < D2 && Math.abs(b * hx - a * hz) < c.r.w * .8 && Math.cos(v.yaw) * hx + Math.sin(v.yaw) * hz < .3) return false; } return true; };

  /* the road to take where this one ends */
  function plan(tr, c, k) {
    const E = c.dir > 0 ? c.r.p[c.r.p.length - 1] : c.r.p[0], q = c.dir > 0 ? c.r.p[c.r.p.length - 2] : c.r.p[1], l = Math.hypot(E[0] - q[0], E[1] - q[1]) || 1, hx = (E[0] - q[0]) / l, hz = (E[1] - q[1]) / l, A = []; c.end = E; c.bend = 0; c.plan = c.r; c.join = 0;
    for (const r of tr.near) if (r !== c.r && (k !== 'bus' || r.w >= 9)) for (let j = 0; j < r.p.length; j++) if (Math.abs(r.p[j][0] - E[0]) + Math.abs(r.p[j][1] - E[1]) < 5) { for (const s of [1, -1]) { const n = r.p[j + s]; if (!n || s < 0 && r.one) continue; const m = Math.hypot(n[0] - r.p[j][0], n[1] - r.p[j][1]) || 1, x = (n[0] - r.p[j][0]) / m, z = (n[1] - r.p[j][1]) / m, d = x * hx + z * hz; if (d > -.4) A.push([r, d, Math.atan2(hx * z - hz * x, d)]); } break; }
    if (!A.length) return; A.sort((a, b) => b[1] - a[1]); const w = Math.random() < .7 ? A[0] : A[Math.random() * A.length | 0]; c.go = w[0]; c.bend = w[2]; c.join = A.length > 1 ? Math.max(...A.map(a => a[0].w)) : 0;
  }

  let clock = 0;
  /* sets the wished acceleration; true when c is stuck inside somebody */
  function drive(tr, c, k, dt, round, apart) {
    const p = P[k], hx = c.tx * c.dir, hz = c.tz * c.dir; let tight = false; if (c.lr !== c.r) { c.lr = c.r; c.lt = c.lane; c.plan = null; c.over = 0; c.lc = 1 + c.seed * 2; if (c.bend && Math.abs(c.bend) > .4) c.slow = 1.3; c.bend = 0; c.sigT = Math.min(c.sigT || 0, .7); }
    if (c.lt === undefined) c.lt = c.lane; const S = look(c, round(c, 0), apart), left = c.dir > 0 ? c.r.L - c.d : c.d; c.lc = (c.lc || 0) - dt; c.tk = (c.tk === undefined ? c.seed * .3 : c.tk) - dt; const think = c.tk <= 0; if (think) c.tk = .22;
    if (think) { if (left < 46 && c.plan !== c.r) plan(tr, c, k); c.hump = c.y ? 1e9 : SUSP.ahead(c.x, c.z, hx, hz, 30); } else if (c.hump < 1e8) c.hump -= c.v * dt;

    /* wished speed: bends, breakers, the moment after a turn */
    let v0 = c.v0; const corner = b => { b = Math.abs(b); return b < .3 ? 99 : lerp(9, p.turn, clamp((b - .3) / 1.1, 0, 1)); }; if (c.plan === c.r && c.bend) v0 = Math.min(v0, Math.sqrt(corner(c.bend) ** 2 + 2 * 1.5 * Math.max(0, left - 3))); if (c.slow > 0) { c.slow -= dt; v0 = Math.min(v0, p.turn + 1.2); } if (c.hump < 34) { const vb = k === 'bus' ? 2.6 : k === 'bike' ? 4.4 : 3.6; v0 = Math.min(v0, Math.sqrt(vb * vb + 2 * 1.3 * Math.max(0, c.hump - 1))); }
    let acc = free(p, c.v, v0), lead = null, wait = false;
    for (const q of S) {
      const e = q.e, half = (c.wid + e.wid) / 2, s = Math.abs(q.s); if (q.g < (c.len + e.len) * .4 && q.g > -1 && s < (c.wid + e.wid) * .45) tight = true;
      /* side by side and too close: both ease apart; level with each other: the later one drops back */
      if (q.dot > .5 && Math.abs(q.g) < (c.len + e.len) / 2 + .2 && s < half + .15) { const w = c.r.w, to = q.s > 0 || q.s === 0 && c.i > e.i ? 1 : -1, l = clamp(c.lane + to * dt * .7, c.r.one ? -.38 * w : .12 * w, .4 * w); if (room(c, S, to)) { if (Math.abs(c.lt - c.lane) > .05 && (c.lt - c.lane) * to < 0 && s > .4) c.lt = l; else if (Math.abs(c.lt - c.lane) < .05) c.lt = l; c.lane = l; } if (Math.abs(q.g) <= .8 && e.i < c.i && s < half) acc = Math.min(acc, -3); }
      if (q.g <= 0) continue;
      if (q.dot > .5) { if (s < half + .22 && (q.g > .8 || e.i < c.i)) { const g = span(c, q), a = idm(p, c.v, v0, Math.max(0, e.v * q.dot), g); if (a < acc) acc = a; if (g < .25) acc = Math.min(acc, -9); if (!lead || q.g < lead.g) lead = q; } }
      else if (q.dot > -.6) { if (!(c.push > 0) && (e.i < c.i || e.v < .3 || s < c.wid / 2 + 1) && s < c.wid / 2 + e.len / 2 + .6 && q.g < c.len / 2 + e.len / 2 + 5 + c.v * c.v / 5) { acc = Math.min(acc, idm(p, c.v, v0, 0, q.g - c.len / 2 - e.wid / 2 - .5)); wait = true; } }
      else if (s < half + .05 && q.g < 34 && !(c.push > 0 && c.v < 2.5)) { if (e.r !== c.r || c.v < .4) wait = true; acc = Math.min(acc, idm(p, c.v, v0, 0, q.g - (c.len + e.len) / 2 - 1)); if (c.over) { c.lt = c.base; } if (!c.r.one && e.r === c.r) c.dodge = .8; }
    }
    /* two that meet head-on both squeeze to their left */
    if (c.dodge > 0) { c.dodge -= dt; if (room(c, S, 1)) c.lane = Math.max(c.lane, Math.min(c.lane + dt * .9, c.r.w * .4)); if (!c.over) c.lt = c.lane; }
    /* the player: on foot, or a vehicle to follow, pass or wait for */
    for (const o of HOLD) { if (apart(o, c)) continue; const a = o.x - c.x, b = o.z - c.z, g = a * hx + b * hz, s = Math.abs(b * hx - a * hz), v = RM.veh, al = v ? Math.cos(v.yaw) * hx + Math.sin(v.yaw) * hz : 0, hw = v ? Math.abs(al) > .7 ? VEHICLES[v.kind].wid / 2 : o.r : .4, hl = v ? Math.abs(al) > .7 ? o.r : VEHICLES[v.kind].wid / 2 : .4; if (g > 0 && g < 40 && s < c.wid / 2 + hw + (v ? .3 : .75)) { const vl = v ? Math.max(0, v.v * al) : 0, gp = g - hl - c.len / 2; acc = Math.min(acc, idm(p, c.v, v0, vl, gp)); if (gp < .5) acc = Math.min(acc, -9); if (!lead || g < lead.g) lead = { g, s: b * hx - a * hz, dot: 1, e: { v: vl, len: hl * 2, wid: hw * 2, r: 1, me: 1 } }; } }

    /* giving way before joining: wider roads first, then whoever is already closer */
    if (c.plan === c.r && c.join && left < 17 && left > 2.5 && !(c.push > 0) && (Math.abs(c.bend) > .5 || c.join > c.r.w + .5)) for (const q of S) { const e = q.e; if (e.r === c.r) continue; const a = c.end[0] - e.x, b = c.end[1] - e.z, d = Math.hypot(a, b), ex = e.tx * e.dir, ez = e.tz * e.dir, to = a * ex + b * ez; if (to < -2 || Math.abs(b * ex - a * ez) > 4.5 || !(d < 6 || e.v > .8 && to / e.v < 3)) continue; if (e.r.w > c.r.w + .5 || e.r.w > c.r.w - .5 && d < left - 1) { acc = Math.min(acc, idm(p, c.v, v0, 0, Math.max(.15, left - 4 - c.len / 2))); wait = true; if (!c.gave) stat.yield++; c.gave = 1; break; } }
    if (wait && c.v < .4) { if ((c.held = (c.held || 0) + dt) > 3.5 + c.seed * 4) { c.held = 0; c.push = 3.5; } } else if (!wait) c.gave = 0; if (c.push > 0) c.push -= dt;

    /* lane changes */
    if (think && c.lc <= 0 && !c.r.fo && !tight && !(c.dodge > 0) && Math.abs(c.lt - c.lane) < .05 && c.v > 1.2) {
      const L = lanesOf(c, k), now = lead ? idm(p, c.v, v0, Math.max(0, lead.e.v), span(c, lead)) : free(p, c.v, v0); let best = .4, to = null;
      if (left > 30) for (const l of L) { const off = l - c.lane; if (Math.abs(off) < .7) continue; const [f, r] = gaps(c, S, off), a = f ? idm(p, c.v, v0, f.e.v, span(c, f)) : free(p, c.v, v0); if (f && span(c, f) < 1.2 || r && span(c, r) < .8) continue; let cost = 0; if (r) { const pr = P.car, n = idm(pr, r.e.v, r.e.v0, c.v, span(c, r)); if (n < -2.4) continue; cost = .25 * Math.max(0, free(pr, r.e.v, r.e.v0) - n); } if (HOLD.some(o => { const x = o.x - c.x, z = o.z - c.z, g = x * hx + z * hz; return g < 6 && g > -9 && Math.abs(z * hx - x * hz + off) < 1.7; })) continue; const gain = a - now - cost + (l > c.lane ? .32 : 0); if (gain > best) { best = gain; to = l; } }      // keeping left is the habit
      if (to !== null) { c.sig = to > c.lane ? -1 : 1; c.sigT = 2.4; c.lt = to; c.lc = 4 + c.seed * 3; stat.change++; }
      /* two-way street with one lane each way: swing out to pass if the other side is empty for long enough */
      else if (L.length < 2 && !c.r.one && !c.over && lead && !lead.e.me && c.r.w >= 6 && k !== 'bus' && left > 60 && lead.e.v < c.v0 - 1.4 && lead.e.v > .5 && span(c, lead) < 13 && !(c.hump < 40)) { const T = (lead.g + lead.e.len + 9) / Math.max(1.5, c.v0 - lead.e.v), off = -.2 * c.r.w - c.lane, [f, r] = gaps(c, S, off); if (T < 9 && !f && !(r && span(c, r) < 6) && clearAhead(c, tr.all, Math.min(150, T * (c.v0 + 9) + 18))) { c.over = 1; c.base = c.lane; c.lt = -.2 * c.r.w; c.sig = 1; c.sigT = 2.2; c.ot = 0; stat.over++; } }
    }
    if (c.over) { c.ot += dt; const off = c.base - c.lane, [f, r] = gaps(c, S, off); if (c.lt !== c.base && (c.ot > 1.5 && !(f && span(c, f) < 2.5) && !(r && span(c, r) < 1.4) || think && !clearAhead(c, tr.all, 30 + c.v * 4))) { c.lt = c.base; c.sig = -1; c.sigT = 1.8; } if (c.lt === c.base) { if (f && span(c, f) < 1 && c.v > f.e.v - 1) acc = Math.min(acc, -3); if (Math.abs(off) < .1) { c.over = 0; c.lc = 3; } } }
    if (c.lt !== c.lane) { const e = c.lt - c.lane, want = clamp(e * 1.1, -1, 1) * Math.min(1.35, c.v * .22); c.lv = lerp(c.lv || 0, want, 1 - Math.exp(-dt * 4)); if (!room(c, S, Math.sign(e))) { c.lv = 0; if ((c.no = (c.no || 0) + dt) > 1.2 && !c.over) { c.lt = c.lane; c.no = 0; c.sigT = 0; } } else c.no = 0; c.lane += clamp(c.lv * dt, -Math.abs(e), Math.abs(e)); if (Math.abs(c.lt - c.lane) < .04) { c.lane = c.lt; c.lv = 0; } }

    /* indicators: before a turn, while changing lanes */
    if (c.sigT > 0) c.sigT -= dt; if (c.plan === c.r && left < 34 && Math.abs(c.bend) > .4) { c.sig = c.bend < 0 ? -1 : 1; c.sigT = Math.max(c.sigT || 0, .3); } if (!(c.sigT > 0)) c.sig = 0; c.want = acc; return tight;
  }
  function move(c, dt) { const P = c.r && !c.over && strip(c); if (P) { const f = c.r.one ? -1 : -c.dir, t = c.lt === undefined ? c.lane : c.lt; if (!(t * f + .95 < P.lo || t * f - .95 > P.hi)) { const L = lanesOf(c, c.kind || 'car'); c.lt = L.sort((x, y) => Math.abs(x - c.lane) - Math.abs(y - c.lane))[0]; } } const a = clamp(c.want, -8.5, 3); c.a = (c.a || 0) + clamp(a - (c.a || 0), -34 * dt, 7 * dt); if (c.v < .05 && c.a < 0) c.a = 0; c.v = Math.max(0, c.v + c.a * dt); if (c.v < .04 && c.want <= .02) c.v = 0; c.stopT = c.a < -.7 ? .25 : Math.max(0, (c.stopT || 0) - dt); c.brake = c.stopT > 0 || c.v < .3; }

  /* the player's own indicators follow the handlebar or wheel */
  ROAM.on('tick', dt => { clock += dt; FLEET.BLINK.value = clock * 1.5 % 1 < .55 ? 1 : 0; const v = RM.veh; if (!v || !v.g) return; const P0 = v.g.userData.parts, s = P0.own && P0.own.userData.sig; if (!s) return; const st = v.steer || 0, i = RM.input ? RM.input.steer : 0; if (Math.abs(i) > .5 && Math.abs(st) > .05 && Math.abs(v.v) < 12 && !RIDE.busy()) { v.sigN = (v.sigN || 0) + dt; if (v.sigN > .35) { v.sig = Math.sign(i); v.sigT = 1.2; } } else { v.sigN = 0; if ((v.sigT = (v.sigT || 0) - dt) < 0) v.sig = 0; } s.value.set(v.sig < 0 ? FLEET.BLINK.value : 0, v.sig > 0 ? FLEET.BLINK.value : 0); });
  /* the lane of the new road that is nearest to where c comes from, so that turns do not cut across each other */
  const enter = (c, k, r, d, s, ox, oz) => { const o = {}; let best = 1e9; for (const l of lanesOf(c, k)) { alongRoad(r, d, -l * (r.one ? 1 : s), o); const m = Math.hypot(o.x - ox, o.z - oz); if (m < best) { best = m; c.lane = l; } } };
  return { enter, drive, move, stat, P, idm };
})();
