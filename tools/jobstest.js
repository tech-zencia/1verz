// Test for jobs.js. On the game page (after "Building the city" is done) load roam.js, vehicles.js, gps.js, jobs.js, then this file, and run
// await jobstest()  -> a report object, problems in .bad. Files that are not there yet are replaced by small stand-ins.
// It puts back the saved game it found. jobstest.show(name) sets up one panel for a screenshot.
window.TESTING = 1;
(() => {
  const used = [];
  if (typeof gpsNearest !== 'function') {
    used.push('gps'); const P = [], E = [], ids = new Map(), SG = [];
    const node = (x, z) => { const k = Math.round(x) + ',' + Math.round(z); if (!ids.has(k)) { ids.set(k, P.length); P.push([x, z]); E.push([]); } return ids.get(k); };
    for (const [w, k, a] of D.roads) if (k < 2) for (let i = 2; i < a.length; i += 2) { const u = node(a[i - 2], a[i - 1]), v = node(a[i], a[i + 1]), l = Math.hypot(P[u][0] - P[v][0], P[u][1] - P[v][1]); if (l < .3) continue; E[u].push([v, l]); E[v].push([u, k ? l * 1.5 : l]); SG.push([u, v, l, w, k]); }
    window.gpsNearest = (x, z) => { let b, d = 1e9, bt; for (const s of SG) { const A = P[s[0]], C = P[s[1]], t = clamp(((x - A[0]) * (C[0] - A[0]) + (z - A[1]) * (C[1] - A[1])) / s[2] ** 2, 0, 1), q = Math.hypot(lerp(A[0], C[0], t) - x, lerp(A[1], C[1], t) - z); if (q < d) { d = q; b = s; bt = t; } } const A = P[b[0]], C = P[b[1]]; return { x: lerp(A[0], C[0], bt), z: lerp(A[1], C[1], bt), tx: (C[0] - A[0]) / b[2], tz: (C[1] - A[1]) / b[2], w: b[3], d, one: !!b[4], u: b[0], v: b[1] }; };
    window.gpsRoute = (ax, az, bx, bz) => {
      const a = gpsNearest(ax, az), b = gpsNearest(bx, bz), g = new Map([[a.v, 0], [a.u, 0]]), from = new Map(), Q = [[0, a.v], [0, a.u]], done = new Set(), goal = new Set([b.u, b.v]); let end = null;
      while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [, u] = Q.splice(m, 1)[0]; if (done.has(u)) continue; done.add(u); if (goal.has(u)) { end = u; break; } for (const [v, l] of E[u]) { const c = g.get(u) + l; if (c < (g.get(v) ?? 1e12)) { g.set(v, c); from.set(v, u); Q.push([c + Math.hypot(P[v][0] - bx, P[v][1] - bz), v]); } } }
      if (end === null) return null; const pts = [[bx, bz]]; for (let u = end; u !== undefined; u = from.get(u)) pts.unshift(P[u]); pts.unshift([ax, az]); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { pts, len }; };
    window.gpsTarget = null; window.gpsSet = (x, z, label) => gpsTarget = { x, z, label }; window.gpsClear = () => gpsTarget = null; window.gpsLeft = () => gpsTarget ? Math.hypot(gpsTarget.x - RM.x, gpsTarget.z - RM.z) : 0; window.gpsMark = () => { };
  }
  if (typeof VEHICLES === 'undefined') {
    used.push('vehicles'); window.VEHICLES = {}; for (const [k, l, w, h] of [['hatch', 3.7, 1.6, 1.5], ['car', 4.4, 1.7, 1.5], ['auto', 2.7, 1.3, 1.8], ['bike', 2, .7, 1.2], ['erick', 2.8, 1, 1.8], ['bus', 9, 2.4, 3]]) VEHICLES[k] = { name: k, len: l, wid: w, h, build() { const g = new T3.Group(), m = new T3.Mesh(new T3.BoxGeometry(l, h, w), new T3.MeshLambertMaterial({ color: '#2f7a4f' })); m.position.y = h / 2; g.add(m); return g; } };
    window.poseVehicle = v => { v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = -v.yaw; };
  }
  const DT = .2, tick = (n = 1, dt = DT) => { for (let i = 0; i < n; i++) { if (RM.metro) { JOBS.poll(); continue; } RM.t += dt; ROAM.fire('tick', dt); if (i % 5 === 0) ROAM.fire('hud', dt * 5); } };
  const car = kind => { if (!kind) { const v = RM.veh; RM.veh = null; if (v) ROAM.fire('leave', v); return; } const had = RM.cars.find(v => v.kind === kind && Math.hypot(v.x - RM.x, v.z - RM.z) < 160), v = had || { kind, x: RM.x, y: .16, z: RM.z, yaw: 0, v: 0, steer: 0, hp: 100, g: VEHICLES[kind].build() }; if (!had) { v.fake = 1; RM.cars.push(v); } RM.veh = v; RM.x = v.x; RM.z = v.z; ROAM.fire('enter', v); };
  const setPos = (x, z) => { RM.x = x; RM.z = z; RM.y = .16; if (RM.veh) { RM.veh.x = x; RM.veh.z = z; } };
  function go(s, speed, walk, until) {                 // moves along the route to a spot, returns seconds taken
    const r = gpsRoute(RM.x, RM.z, s.x, s.z), pts = r ? r.pts.concat([[s.x, s.z]]) : [[s.x, s.z]]; let i = 0, t = 0; if (RM.veh) RM.veh.v = speed; while (i < pts.length && t < 4000) { const dx = pts[i][0] - RM.x, dz = pts[i][1] - RM.z, d = Math.hypot(dx, dz), m = speed * DT; if (d <= m) { setPos(...pts[i++]); } else setPos(RM.x + dx / d * m, RM.z + dz / d * m); tick(); t += DT; if (until && until()) break; }
    if (RM.veh) RM.veh.v = 0; return t; }
  const V = { hatch: 11, car: 11, auto: 9.5, bike: 11, erick: 5.4, bus: 8 };
  /* is this spot good? checked again here, without the code of jobs.js */
  const inPoly = (a, x, z) => { let c = false; for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if (a[i + 1] > z !== a[j + 1] > z && x < (a[j] - a[i]) * (z - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) c = !c; return c; };
  function check(s) { const e = [], n = gpsNearest(s.x, s.z); if (!onRoad(s.x, s.z, 0)) e.push('off road'); if (n.w / 2 - n.d > 1.6) e.push('not at the edge'); if (blocked(s.x, 1, s.z) || blocked(s.px, 1, s.pz)) e.push('in a building'); if (D.blds.some(([p]) => inPoly(p, s.px, s.pz) || inPoly(p, s.x, s.z))) e.push('in a mapped building'); if (onRoad(s.px, s.pz, 0)) e.push('person on road'); if (D.water.some(w => inPoly(w, s.px, s.pz))) e.push('in water'); if (typeof inSolid === 'function' && (inSolid(s.x, s.z) || inSolid(s.px, s.pz))) e.push('in something solid'); if (typeof DOORS !== 'undefined' && DOORS.some(d => Math.hypot(d.x - s.px, d.z - s.pz) < 3)) e.push('in a metro entrance'); if (lineD(s.px, s.pz) < 6) e.push('under the metro line'); if (n.one && (s.px - s.x) * n.tz - (s.pz - s.z) * n.tx < 0) e.push('right-hand side'); return e.join(', '); }
  const bad = [], fail = (...a) => { bad.push(a.join(' ')); };
  const seen = new Map(), look = where => { for (const [id, m] of JOBS.marks) { const k = m.s.x + ',' + m.s.z; if (seen.has(k)) continue; const e = check(m.s); seen.set(k, e); if (e) fail(where, id, Math.round(m.s.x), Math.round(m.s.z), e); } };
  const act = () => { const a = ROAM.ask('act'); if (a) a.f(); return a && a.t; };
  function mission(o = {}) {                           // plays the next mission; o.crash, o.slow, o.road make it fail
    const n = JOBS.saved.done, q = JOBS.STORY[n], from = JOBS.anchor(q.from), cash = RM.money; if (!JOBS.job) { car(null); setPos(from.px, from.pz); tick(); const a = act(); if (!/^Talk/.test(a || '')) return fail('mission', n + 1, 'no talk action:', a); }
    let guard = 0; while (JOBS.job && JOBS.job.m === n && guard++ < 30) {
      const j = JOBS.job, i = j.i, c = q.steps[i]; look('mission ' + (n + 1)); tick(120, .1); if (JOBS.job !== j || j.i !== i) continue;
      if (c.do === 'car') { const near = RM.cars.find(v => c.by.includes(v.kind) && Math.hypot(v.x - j.near.x, v.z - j.near.z) < 135); if (!near) fail('mission', n + 1, 'no vehicle was provided:', c.by[0]); car(c.by[0]); tick(2); if (o.crash) { for (let k = 0; k < 16; k++) { ROAM.fire('crash', RM.veh, 12); tick(6); } if (!JOBS.failed) fail('mission', n + 1, 'did not fail after 16 crashes'); return; } }
      else if (c.do === 'in') { car(null); const p = at(ST[c.st].s); setPos(p.x, p.z); RM.metro = true; tick(3); if (o.road) { const e = at(ST[c.st].s + 90); RM.metro = false; setPos(e.x, e.z); tick(3); if (JOBS.job.i !== 1) fail('left metro at the start and moved on'); car('auto'); tick(2); if (!JOBS.failed) fail('road in metro mission did not fail'); return; } const w = at(ST[c.st + (c.st < 10 ? 2 : -2)].s); setPos(w.x, w.z); RM.metro = false; tick(2); if (JOBS.job.i !== 1) fail('wrong station accepted'); RM.metro = true; tick(2); }
      else if (c.do === 'out') { const p = at(ST[c.st].s); setPos(p.x, p.z); tick(3); RM.metro = false; tick(3); }
      else { if (o.slow && c.time) { for (let k = 0; k < 9000 && !JOBS.failed; k++) tick(); if (!JOBS.failed) fail('mission', n + 1, 'time limit did not end it'); return; } const wrong = c.by === 'foot'; if (wrong) car(null); const spare = go(j.at, wrong ? 2.4 : V[RM.veh.kind], wrong); if (j.limit) res.time.push(`${n + 1}.${i + 1} ${Math.round(spare)} of ${Math.round(j.limit)} s`); tick(4); }
      if (JOBS.failed) return fail('mission', n + 1, 'step', i + 1, JOBS.failed.why);
    }
    if (JOBS.saved.done !== n + 1) return fail('mission', n + 1, 'not finished'); if (RM.money !== cash + q.pay) fail('mission', n + 1, 'paid', RM.money - cash); const st = store.get('jobs'); if (st.done !== n + 1 || st.money !== RM.money) fail('mission', n + 1, 'not saved'); return true;
  }
  const res = { time: [], bad };
  const again = o => { ROAM.fire('stop'); store.set('jobs', o); RM.cars = []; RM.veh = null; RM.metro = false; ROAM.fire('start'); };
  window.jobstest = async (rides = 50, foods = 30) => {
    const kept = localStorage.getItem('lko-jobs'), rest = () => new Promise(r => setTimeout(r)); bad.length = 0; res.stand = used.join(' ') || 'none'; res.time = []; if (typeof startRoam === 'function') { startRoam(9); stopRoam(); if (kept === null) localStorage.removeItem('lko-jobs'); } RM.on = RM.paused = true; if (JOBS.marks.size) ROAM.fire('stop');
    try {
      /* damaged saves */
      for (const v of [null, '{', '"x"', '[]', '5', '{"money":"a","done":-3}', '{"money":1e99,"done":99}', '{"money":null,"rides":{}}', 'undefined']) { if (v === null) localStorage.removeItem('lko-jobs'); else localStorage.setItem('lko-jobs', v); try { const p = JOBS.load(); if (!(p.money >= 0 && p.money <= 1e9 && p.done >= 0 && p.done <= 8 && p.rides >= 0)) fail('load', v, JSON.stringify(p)); } catch (e) { fail('load', v, e.message); } }
      again({ money: 500, done: 0, rides: 0, drops: 0 }); if (RM.money !== 500) fail('start money'); look('start'); res.places = JOBS.PLACES.length; for (const p of JOBS.PLACES) { const e = check(p.s); if (e) fail('place', p.name, e); }
      for (const q of JOBS.STORY) { if (!JOBS.anchor(q.from)) fail('no spot for', q.name); for (const c of q.steps) if (c.at && !JOBS.anchor(c.at)) fail('no spot for', q.name, c.label); } for (const h of JOBS.SHOPS) if (!JOBS.anchor(h.at)) fail('no spot for', h.name);
      /* story, with failures and retry on the way */
      const F = { 0: { slow: 1 }, 1: { crash: 1 }, 2: { road: 1 }, 3: { slow: 1 }, 4: { crash: 1 }, 5: { crash: 1 }, 6: { road: 1 }, 7: { slow: 1 } }; res.missions = 0; res.retries = 0;
      for (let n = 0; n < 8; n++) { await rest(); if (JOBS.saved.done !== n) { fail('stopped at mission', n + 1); break; } const cash = RM.money; mission(F[n]); if (!JOBS.failed) { fail('mission', n + 1, 'no failure to retry'); } else { ROAM.fire('hud', 1); if (RM.money !== cash) fail('money changed by failing'); RM.metro = false; ROAM.ask('key', 'j'); const s = JOBS.anchor(JOBS.STORY[n].from); if (!JOBS.job || JOBS.job.i !== 0 && JOBS.STORY[n].steps[0].do !== 'car' || Math.hypot(RM.x - s.x, RM.z - s.z) > 6) fail('mission', n + 1, 'retry did not go back to the start'); else res.retries++; }
        if (mission()) res.missions++; }
      if (JOBS.marks.has('job-story')) fail('story marker left after the last mission');
      /* rides: passengers are found by driving around */
      res.rides = 0; res.fares = []; const dest = new Set(); again({ money: 100, done: 8, rides: 0, drops: 0 });
      for (let n = 0; n < rides; n++) {
        await rest(); const kind = n % 3 ? 'auto' : 'erick', o = JOBS.PLACES[Math.random() * JOBS.PLACES.length | 0].s; RM.cars = []; RM.veh = null; setPos(o.x, o.z); car(kind); RM.veh.yaw = Math.random() * 6.28; RM.veh.v = 5; tick(150); look('ride'); if (!JOBS.waiting.length) { fail('no passenger near', Math.round(o.x), Math.round(o.z)); continue; }
        const w = JOBS.waiting[0]; go(w.s, V[kind], 0, () => JOBS.job); tick(3); const j = JOBS.job; if (!j || j.type !== 'ride') { fail('passenger did not get in', JSON.stringify(w.s)); continue; } dest.add(j.name); const cash = RM.money; if (n % 4 === 1) { ROAM.fire('crash', RM.veh, 6); ROAM.fire('crash', RM.veh, 6); if (j.bumps !== 1) fail('crash counted', j.bumps); }
        look('ride'); go(j.to, V[kind], 0, () => JOBS.job !== j); tick(2); if (JOBS.job) { fail('ride not finished', j.name); ROAM.ask('key', 'j'); ROAM.ask('key', '1'); continue; } const f = RM.money - cash; if (!(f > 0) || f > 400) fail('fare', f, Math.round(j.len)); res.fares.push(`${(j.len / 1000).toFixed(1)}km ₹${f}`); res.rides++; }
      res.dest = dest.size; if (JOBS.saved.rides !== res.rides) fail('ride count');
      /* the passenger leaves when the driver does */
      { const o = JOBS.PLACES[9].s; RM.veh = null; RM.cars = []; setPos(o.x, o.z); car('auto'); tick(150); const w = JOBS.waiting[0]; if (w) { go(w.s, 9, 0, () => JOBS.job); tick(3); const c = RM.money; car(null); tick(230); if (JOBS.job || RM.money !== c) fail('passenger waited for ever'); } else fail('no passenger for the leave test'); }
      /* food */
      res.foods = 0; res.tips = []; for (let n = 0; n < foods; n++) {
        await rest(); const h = JOBS.SHOPS[n % 4], s = JOBS.anchor(h.at); RM.veh = null; RM.cars = []; setPos(s.px, s.pz); tick(2); const a = act(), j = JOBS.job; if (!j || j.type !== 'food') { fail('no order at', h.name, a); continue; } look('food'); if (!RM.cars.some(v => v.kind === 'bike')) fail('no bike at', h.name); car('bike'); const c = RM.money; go(j.to, 11, 0, () => JOBS.job !== j); tick(3); if (JOBS.job || JOBS.failed) { fail('food not delivered', JOBS.failed ? JOBS.failed.why : ''); if (JOBS.failed) JOBS.giveUp(); continue; } res.foods++; res.tips.push(`${(j.len / 1000).toFixed(1)}km ₹${RM.money - c} ${Math.round(j.heat)}%`); }
      { const s = JOBS.anchor(JOBS.SHOPS[0].at); RM.veh = null; setPos(s.px, s.pz); tick(2); act(); for (let k = 0; k < 9000 && !JOBS.failed; k++) tick(); if (!JOBS.failed) fail('food never went cold'); else { ROAM.ask('key', '1'); if (!JOBS.job || Math.hypot(RM.x - s.px, RM.z - s.pz) > 6) fail('food retry'); ROAM.ask('key', 'j'); ROAM.ask('key', '1'); if (JOBS.job) fail('cancel did not work'); } }
      res.marks = seen.size; ROAM.fire('stop'); if (JOBS.marks.size) fail('marks left after stop'); if (!document.getElementById('jobs').hidden) fail('panels left after stop');
    } catch (e) { fail('error', e.stack); }
    if (kept === null) localStorage.removeItem('lko-jobs'); else localStorage.setItem('lko-jobs', kept); RM.on = RM.paused = false; RM.veh = null; RM.metro = false; RM.cars = []; return res; };
  /* the metro missions through the real core: its own doors, station change and exit, and real frames */
  window.jobstest.metro = async () => {
    const kept = localStorage.getItem('lko-jobs'), out = [], nap = t => new Promise(r => setTimeout(r, t)), frames = n => { for (let i = 0; i < n; i++) roamFrame(1 / 30); };
    for (const [n, a, b] of [[2, 9, 20], [6, 12, 6]]) {
      stopRoam(); store.set('jobs', { money: 1000, done: n, rides: 0, drops: 0 }); startRoam(a); const s = JOBS.anchor(JOBS.STORY[n].from); RM.x = s.px; RM.z = s.pz; frames(8); RM.act.f(); if (!JOBS.job) { out.push('not started'); continue; }
      for (let i = 0; i < 40 && JOBS.talk.length; i++) frames(30); enterMetro(DOORS.find(d => d.st.i === a)); await nap(700); out.push(`in ${JOBS.job.i === 1}, "${document.querySelector('#jobBox p').textContent}"`);
      PX.ticket = null; enter(ST[b]); leaveMetro(); frames(10); out.push(`out at ${Math.round(RM.x)},${Math.round(RM.z)} ${JOBS.job.i === 2}`); const g = JOBS.job.at; RM.x = g.px; RM.z = g.pz; frames(10);
      if (n === 6) { const v = RM.cars.find(q => q.kind === 'erick'); out.push('e-rickshaw ' + !!v); frames(200); const w = v || RM.cars.find(q => q.kind === 'erick'); RM.x = w.x + 1; RM.z = w.z + 1; takeVehicle({ own: w }); frames(10); const e = JOBS.job.at; w.x = e.x; w.z = e.z; w.v = 0; frames(10); }
      out.push(`mission ${n + 1} done ${JOBS.saved.done === n + 1}`); }
    stopRoam(); if (kept === null) localStorage.removeItem('lko-jobs'); else localStorage.setItem('lko-jobs', kept); return out; };
  /* drives to a spot with the core's real physics, traffic and collisions, by steering at a point ahead on the route; returns seconds */
  window.jobstest.drive = async (s, limit = 900) => {
    const v = RM.veh, SP = VEHICLES[v.kind], r = gpsRoute(v.x, v.z, s.x, s.z), P = [[v.x, v.z]], DT2 = 1 / 25; for (const q of r.pts.concat([[s.x, s.z]])) { const a = P[P.length - 1], d = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.ceil(d / 3); for (let i = 1; i <= n; i++) P.push([lerp(a[0], q[0], i / n), lerp(a[1], q[1], i / n)]); }
    const step = () => { roamStep(DT2); ROAM.fire('tick', DT2); traffic.update(DT2, RM.x, RM.z); t += DT2; }, dirAt = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    let i = 0, n0 = 0, t = 0, still = 0, back = 0, best = -1, bumps = 0, lane = 1.6, fr = 0, walls = new Map(); const job = JOBS.job, at0 = job.i, count = () => bumps++; ROAM.h.crash.push(count); const ang = (x, z) => { const d = Math.atan2(z - v.z, x - v.x) - v.yaw; return Math.atan2(Math.sin(d), Math.cos(d)); };
    while (t < limit && JOBS.job === job && job.i === at0) {
      if (++fr % 400 === 0) await new Promise(r => setTimeout(r)); if (back > 0) { RM.keys = { s: 1 }; back -= DT2; step(); continue; }
      while (n0 < P.length - 1 && Math.hypot(P[n0 + 1][0] - v.x, P[n0 + 1][1] - v.z) <= Math.hypot(P[n0][0] - v.x, P[n0][1] - v.z)) n0++; const last = Math.hypot(s.x - v.x, s.z - v.z), [tx, tz] = dirAt(n0), wide = Math.max(1.6, gpsNearest(v.x, v.z).w / 2 - 1), obs = others(v).map(o => { const dx = o.x - v.x, dz = o.z - v.z; return { f: dx * tx + dz * tz, lat: (o.x - P[n0][0]) * tz - (o.z - P[n0][1]) * tx, v: o.v * (o.tx * tx + o.tz * tz), w: PARKR[o.k][1] + SP.wid / 2 + .35, l: PARKR[o.k][0] + SP.len / 2 }; }).filter(o => o.f > -o.l && o.f < 32);
      if (fr % 6 === 1 || !walls.size) { walls.clear(); for (let q = -wide; q <= wide; q += .5) { let g = 36; for (let k = 0; k < 13 && g === 36; k++) { const m = Math.min(P.length - 1, n0 + k), [mx, mz] = dirAt(m); if (pushOut(P[m][0] + mz * q, P[m][1] - mx * q, SP.wid / 2 + .15).hit) g = Math.max(0, k * 3 - SP.len / 2 - 1); } walls.set(q.toFixed(1), g); } }
      /* the lane with the longest free run, near to the left side and to where the vehicle already is */
      let bs = -1e9, cap = 99; for (let q = -wide; q <= wide; q += .5) { const wall = walls.get(q.toFixed(1)) ?? 36; let free = Math.min(32, wall), c = wall < 36 ? Math.sqrt(7 * wall) : 99; for (const o of obs) if (Math.abs(o.lat - q) < o.w) { const g = Math.max(0, o.f - o.l); free = Math.min(free, g + Math.max(0, o.v) * 2.5); c = Math.min(c, Math.max(0, o.v) + Math.sqrt(6 * g)); } const k = free - Math.abs(q - 1.6) * 1.2 - Math.abs(q - lane) * 1.5; if (k > bs) { bs = k; lane = q; cap = c; } }
      i = Math.min(P.length - 1, n0 + Math.round((5 + Math.abs(v.v) * .55) / 3)); const [ax, az] = dirAt(i), q = last < 14 ? [s.x, s.z] : [P[i][0] + az * lane, P[i][1] - ax * lane], e = ang(...q), bend = Math.abs(ang(...P[Math.min(P.length - 1, n0 + 9)]));
      const top = last < 7 ? 0 : Math.max(1.8, Math.min(cap, last < 40 ? 4 + last * .12 : bend > .5 ? 5 : bend > .2 ? 8 : 11)), K = RM.keys = {}; if (v.v < top - .4) K.w = 1; else if (v.v > top + .8 || top === 0 && v.v > .2) K.s = 1; if (e > .05) K.d = 1; if (e < -.05) K.a = 1; step();
      if (n0 > best) { best = n0; still = 0; } else if (last > 8 && (still += DT2) > 4) { still = 0; if (back < 0) { unstick(); back = 0; } else back = 1.5; }
    }
    ROAM.h.crash.splice(ROAM.h.crash.indexOf(count), 1); RM.keys = {}; return `${Math.round(t)} s, ${bumps} hits`; };
  window.jobstest.play = async n => {                  // one story mission (0 to 7, not the metro ones) with real driving
    const q = JOBS.STORY[n], row = [q.name], kept = localStorage.getItem('lko-jobs'), byDist = s => (a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z); stopRoam(); store.set('jobs', { money: 500, done: n, rides: 0, drops: 0 }); startRoam(9); const s = JOBS.anchor(q.from); RM.x = s.px; RM.z = s.pz; for (let k = 0; k < 12; k++) roamFrame(1 / 30); JOBS.begin();
    for (let g = 0; g < 9 && JOBS.job; g++) { const j = JOBS.job, c = q.steps[j.i]; for (let k = 0; k < 400 && JOBS.talk.length; k++) roamFrame(1 / 20); if (c.do === 'car') { const v = RM.cars.filter(v => c.by.includes(v.kind)).sort(byDist(s))[0]; if (!v) { row.push('NO VEHICLE'); break; } row.push(`${v.kind} ${Math.round(Math.hypot(v.x - s.x, v.z - s.z))} m away`); RM.x = v.x + 1; RM.z = v.z + 1; takeVehicle({ own: v }); for (let k = 0; k < 5; k++) roamFrame(1 / 30); } else { const lim = j.limit, d = await jobstest.drive(j.at); row.push(d + (lim ? ` (limit ${Math.round(lim)} s)` : '')); if (/^900/.test(d)) break; } }
    row.push(JOBS.failed ? JOBS.failed.why : JOBS.saved.done === n + 1 ? 'DONE' : 'not done'); stopRoam(); if (kept === null) localStorage.removeItem('lko-jobs'); else localStorage.setItem('lko-jobs', kept); return row.join(' | '); };
  window.jobstest.kit = { car, setPos, tick, act, again, go, check };
})();
