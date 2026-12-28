/* Driver career: twelve duties, faults on the line, stars and saved progress.
   Load after game.js and passenger.js. It wraps the game's own functions (step, depart, hint ...) and every wrapper
   passes straight through unless G.career is set, so free driving and passenger trips run the untouched code. */
'use strict';
(() => {
  const KEY = 'career', FAULT_COST = 15, STARS = [50, 72, 88], WORK = 30;       // points for 1, 2, 3 stars; speed at track work, km/h

  /* ---------- the duties ---------- */
  const worst = (c, k) => Math.max(0, ...c.g.log.map(l => l.e === null ? 999 : l[k]));
  const GOAL = {
    all: () => ['Stop at every station and open the doors.', c => worst(c, 'e') < 999],
    near: m => [`Stop within ${m} m of the mark at every station.`, c => worst(c, 'e') <= m],
    late: s => [`Never be more than ${s} seconds late.`, c => worst(c, 'late') <= s],
    speed: () => ['Do not set off the speed protection.', c => !c.atp && worst(c, 'e') < 999],
    red: () => ['Do not pass a red signal.', c => !c.spad && worst(c, 'e') < 999],
    smooth: () => ['No emergency brake and no hard stops.', c => c.ride >= 80 && worst(c, 'e') < 999],
    final: () => ['Miss no stop, pass no red signal and never be more than 45 seconds late.', c => !c.spad && worst(c, 'late') <= 45],
  };
  /* faults: [kind, stations it can happen at]. One station is picked at random for each run; for faults between stations it is the one just left */
  const DUTIES = [
    { name: 'First trip', from: 14, to: 16, sky: 'noon', goal: GOAL.all(), text: 'Two stops over the north side of the city. Take your time and learn the brakes.' },
    { name: 'Airport link', from: 4, to: 0, sky: 'morning', goal: GOAL.near(3), text: 'Take passengers with luggage to their flights. The last station is underground.' },
    { name: 'City centre', from: 9, to: 13, sky: 'morning', goal: GOAL.speed(), text: 'From Charbagh down into the tunnel. The curves are tight and the limits are low.' },
    { name: 'Stuck door', from: 16, to: 20, sky: 'noon', goal: GOAL.late(30), faults: [['door', [17, 18, 19]]], text: 'An easy run to Munshipulia, but one of the doors has been giving trouble.' },
    { name: 'Red signal', from: 13, to: 8, sky: 'sunset', goal: GOAL.red(), faults: [['hold', [12, 11, 10]]], text: 'Another train is slow to clear the tunnel. Look at the signal before you leave.' },
    { name: 'Track work', from: 1, to: 6, sky: 'noon', goal: GOAL.speed(), faults: [['work', [2, 3, 4]]], text: 'Workers are on the viaduct today. Slow down before you reach them.' },
    { name: 'Morning rush', from: 5, to: 12, sky: 'morning', rush: true, goal: GOAL.late(20), text: 'Full trains into the city. A heavy train is slower to start and slower to stop.' },
    { name: 'Rain', from: 20, to: 13, sky: 'rain', goal: GOAL.near(3), faults: [['wet', [19, 18, 17]], ['wet', [15, 14]]], text: 'The rails are wet. On some stretches the brakes will not grip as they should.' },
    { name: 'Evening rush', from: 12, to: 20, sky: 'sunset', rush: true, goal: GOAL.late(25), faults: [['door', [13, 14]], ['red', [15, 16]]], text: 'Everyone is going home. Keep to time with full trains.' },
    { name: 'Last train', from: 20, to: 9, sky: 'night', goal: GOAL.smooth(), faults: [['hold', [18, 17]], ['work', [16, 15]]], text: 'People are tired. Bring them home without a jolt.' },
    { name: 'Winter fog', from: 9, to: 0, sky: 'fog', goal: GOAL.near(2), faults: [['door', [8, 7]], ['work', [5]], ['red', [4, 3]]], text: 'You will see less than 200 m. Trust the distance on the sign.' },
    { name: 'The whole line', from: 0, to: 20, sky: 'fog', rush: true, goal: GOAL.final(), faults: [['work', [2, 3]], ['door', [5, 6]], ['hold', [9, 10]], ['red', [15, 16]], ['wet', [17, 18]]], text: 'All 21 stations, in fog, in the rush hour. Anything can happen.' },
  ];
  const TIP = {
    door: ['Blocked door', 'Leave the doors open until it is clear, then close them again.'],
    hold: ['Signal held at red', 'After the doors close, do not take power until the signal is green.'],
    red: ['Red signal on the way', 'Stop before it and wait for green.'],
    work: ['Track work', `Slow to ${WORK} km/h before the board and stay slow until the whole train is past.`],
    wet: ['Weak brakes', 'Brake earlier than usual until the next station.'],
  };
  SKIES.rain = { name: 'Rain', top: '#6f7c86', hor: '#a9b2b6', sun: '#dfe6ea', si: .7, hemi: 1.6, fog: 700, el: 45, az: 200, night: .25 };

  /* ---------- saved progress ---------- */
  function load() { const o = store.get(KEY, null), a = o && Array.isArray(o.stars) ? o.stars : [], b = o && Array.isArray(o.best) ? o.best : [], n = v => Number.isFinite(v) ? v : 0; return { stars: DUTIES.map((_, i) => clamp(Math.round(n(a[i])), 0, 3)), best: DUTIES.map((_, i) => clamp(Math.round(n(b[i])), 0, 100)) }; }
  const open = (i, s = load()) => i === 0 || s.stars[i - 1] > 0;

  /* ---------- a duty in progress ---------- */
  const legPos = (f, dir, k) => { const a = target(ST[f.at], dir), L = Math.abs(target(ST[f.at + dir], dir) - a); return a + dir * Math.min(L * k, L - 220); };
  function startDuty(i) {
    const d = DUTIES[i], sel = $('sSky'), old = sel.value, dir = d.to > d.from ? 1 : -1; close();
    if (!SKIES[d.sky]) return; let tmpOpt = null; if (![...sel.options].some(o => o.value === d.sky)) sel.add(tmpOpt = new Option('', d.sky));
    try { sel.value = d.sky; start(d.from, d.to, false); } finally { sel.value = old; if (tmpOpt) tmpOpt.remove(); }   // the player's own choice of weather is kept
    const c = G.career = { i, d, g: G, pen: 0, atp: 0, spad: 0, ride: 100, ov: null, faults: (d.faults || []).map(([k, at]) => ({ k, at: at[Math.random() * at.length | 0], st: 'wait', ok: null })) };
    for (const f of c.faults) { if (f.k === 'work') { f.a = legPos(f, dir, .45); f.b = f.a + dir * 200; } if (f.k === 'red') f.a = legPos(f, dir, .6); }
    if (d.rush) G.onboard = G.carried = Math.round(G.onboard * 1.8);
    toast(`Target: ${d.goal[0]}`); return G;
  }
  const live = () => G && G.career && G.mode !== 'end' ? G.career : null, find = (c, k) => c.faults.find(f => f.k === k && f.st === 'on');
  function solve(f) { if (f.st === 'done') return; f.st = 'done'; if (f.ok === null) f.ok = true; }
  function fail(c, f, why) { if (f.ok === false) return; f.ok = false; f.why = why; c.pen += FAULT_COST; toast(`${why} ${FAULT_COST} points lost.`); }
  function redPassed(c, f) { if (f.ok === false) return; c.spad++; c.g.eb = c.g.v > 0; c.g.lever = -4; c.g.comfort = Math.max(0, c.g.comfort - 50); S.warn(); fail(c, f, 'You passed a red signal.'); }

  /* temporary limits: written over the real ones only while the player's train is being worked out, then put back */
  function on(c) {
    const o = [], dir = c.g.dir, put = (a, b, v) => { const p = Math.round(Math.min(a, b) / 10), q = Math.round(Math.max(a, b) / 10); for (let i = Math.max(0, p); i <= Math.min(PN - 1, q); i++) { o.push(i, LIMIT[i]); LIMIT[i] = Math.min(LIMIT[i], v); } };
    for (const f of c.faults) { if (f.k === 'work' && f.st !== 'done') put(f.a, f.b, WORK); if (f.k === 'red' && f.st === 'on') put(f.a, f.a + dir * 60, 0); } c.ov = o.length ? o : null;
  }
  function off(c) { const o = c.ov; c.ov = null; if (o) for (let i = o.length - 2; i >= 0; i -= 2) LIMIT[o[i]] = o[i + 1]; }

  /* the lower limit ahead that needs the hardest braking, not just the first one */
  function tightest(c) { const g = c.g; let b = null; on(c); try { for (let d = 10; d < 450; d += 10) { const s = g.s + g.dir * d, v = limitAt(s), need = (g.v ** 2 - (v / KMH) ** 2) / 2 / Math.max(d - 10 - g.v * 1.5, 1); if (need > 0 && (!b || need > b.need)) b = { v, d, s, need }; } } finally { off(c); } return b; }

  function after(c, dt, v0) {
    const g = c.g, dir = g.dir, wet = find(c, 'wet');
    /* heavy trains and wet rails */
    const k = g.a > 0 ? (c.d.rush ? .85 : 1) : (c.d.rush ? .92 : 1) * (wet ? .65 : 1);
    if (k < 1 && g.a && (g.v > 0 || g.a > 0)) { const v = clamp(g.v + g.a * dt * (k - 1), 0, g.a < 0 ? Math.max(v0, g.v) : 26), ds = (v - g.v) / 2 * dt; g.s = clamp(g.s + dir * ds, 4, LEN - 4); g.dist += ds; g.v = v; }
    if (g.atp && !c.wasAtp) { c.atp++; const f = find(c, 'work'); if (f) fail(c, f, 'Too fast for the track work.'); } c.wasAtp = g.atp;
    if (g.moving) c.ride = Math.min(c.ride, g.comfort);
    for (const f of c.faults) {
      if (f.st === 'done') continue;
      if (f.k === 'door' && g.next === f.at && !g.moving) {
        if (f.st === 'on' && !f.clear && g.doors === 'open' && g.waited >= 9) { f.clear = true; S.note(880, 0, .25); }
        if (g.doors === 'closing' && !f.clear && g.door < .4) { if (f.st === 'on') fail(c, f, 'You closed the doors on someone.'); f.st = 'on'; g.doors = 'opening'; g.waited = 0; S.warn(); crowd.stop(); }
      } else if (f.k === 'hold' && f.st === 'on') {
        g.due += dt; f.left -= dt; if (Math.abs(g.s - f.s0) > .6) redPassed(c, f); if (f.left <= 0 && g.v === 0) { solve(f); c.green = ST[f.at].s + dir * 53.7; S.chime(); toast('The signal is green. You can go.'); }
      } else if (f.k === 'red') {
        const left = (f.a - g.s) * dir;
        if (f.st === 'wait') { if (g.moving && g.next === f.at + dir && left < 420) { f.st = 'on'; f.left = 10; S.warn(); toast('The signal ahead is red. Another train is in the way.'); } }
        else { if (left < -1) redPassed(c, f); if (g.v < .05 && (f.left -= dt) <= 0) { solve(f); off(c); on(c); c.green = f.a; g.due = Math.max(g.due, g.t + profile(g.s, target(ST[g.next], dir), dir).t * 1.07 + 10); S.chime(); toast('The signal is green. You can go.'); } }
      } else if (f.k === 'work' && f.st === 'on' && (g.s - dir * TRAIN - f.b) * dir > 12) { solve(f); toast('Track work passed. Normal speed again.'); }
    }
  }

  /* ---------- wrappers round the game ---------- */
  const step0 = step, depart0 = depart, arrive0 = arrive, missed0 = missed, finish0 = finish, hint0 = hint, hud0 = hud, present0 = present, aiStep0 = aiStep, auto0 = act.auto;
  step = dt => { const c = live(); if (!c) return step0(dt); const v0 = G.v; on(c); try { step0(dt); if (G === c.g && G.mode === 'run') after(c, dt, v0); } finally { off(c); } };
  aiStep = (a, dt) => { const c = live(); if (!c || !c.ov) return aiStep0(a, dt); off(c); try { aiStep0(a, dt); } finally { on(c); } };   // trains on the other track keep the normal limits
  depart = () => {
    const c = live(); if (!c) return depart0(); const g = c.g, st = g.next, over = g.log.length ? Math.max(0, g.waited - g.dwell - 4) : 0, was = g.onboard; depart0();
    if (c.d.rush) { const add = Math.min(Math.round((g.onboard - was) * .8), Math.max(0, 1100 - g.onboard)); g.onboard += add; g.carried += add; g.due = g.t + g.prof.t * 1.09 + 5 - over; }   // in the rush, leaving late counts against you
    for (const f of c.faults) {
      if (f.st === 'on' && f.k === 'door') solve(f); if (f.st !== 'wait' || f.at !== st) continue;
      if (f.k === 'hold') { f.st = 'on'; f.s0 = g.s; f.left = 20; S.warn(); }
      if (f.k === 'work') { f.st = 'on'; toast(`Track work ahead. ${WORK} km/h past the boards.`); }
      if (f.k === 'wet') { f.st = 'on'; g.due += 12; S.warn(); toast('Wet rails. The brakes are weak until the next station.'); }
    }
  };
  arrive = (st, e) => { const c = live(); if (c) c.ride = Math.min(c.ride, c.g.comfort); arrive0(st, e); if (c) for (const f of c.faults) if (f.st === 'on' && f.k !== 'door') solve(f); };
  missed = () => { const c = live(); if (c) for (const f of c.faults) if (f.st === 'on') { if (f.k === 'wet') fail(c, f, 'You ran past the stop.'); solve(f); } missed0(); };
  act.auto = () => live() ? toast('No autopilot on a duty.') : auto0();
  hint = () => {
    const c = live(); if (!c) return hint0(); const g = c.g, door = find(c, 'door'), hold = find(c, 'hold'), red = find(c, 'red'), work = find(c, 'work'), wet = find(c, 'wet');
    if (g.eb) return hint0();
    if (door && !g.moving) return g.doors !== 'open' ? '' : door.clear ? (coarse ? 'Door is clear. Tap Doors to close them' : 'Door is clear. Press D to close the doors') : 'Someone is in the way. Keep the doors open';
    if (hold) return 'Do not move. Wait for the green signal';
    if (red) return g.v < .05 ? 'Wait here for the green signal' : `Stop before the red signal, ${Math.max(0, Math.round((red.a - g.s) * g.dir))} m`;
    if (wet && g.moving && g.d > 0 && g.v > 1.5 && g.d < g.v * g.v / (2 * .48) + g.v * 1.5 && g.a > -.75) return coarse ? 'Brake early. Slide the lever down' : 'Brake early for the station (S)';
    if (g.moving && g.v > 1.5) { const n = tightest(c); if (n && n.need > .5 && g.a > -.45) return `Slow to ${n.v} km/h for the ${work && n.v === WORK && (n.s - work.a) * g.dir > -15 && (work.b - n.s) * g.dir > -15 ? 'track work' : 'curve ahead'}`; }
    return hint0().replace(/\d+\.\d+/, m => Math.round(m));
  };
  let note; const NOTE = { door: 'A door is blocked', hold: 'Signal held at red', red: 'Red signal ahead', work: `Track work, ${WORK} km/h`, wet: 'Wet rails, weak brakes' };
  hud = () => {
    const c = live(), h = $('hud'); if (h.classList.contains('duty') !== !!c) h.classList.toggle('duty', !!c); hud0(); if (!note) return; const f = c && ['door', 'hold', 'red', 'work', 'wet'].map(k => find(c, k)).find(Boolean), t = f && !(f.k === 'door' && f.clear) ? NOTE[f.k] : '';
    if (note.textContent !== t) { note.textContent = t; note.hidden = !t; }
  };
  finish = () => { const c = live(); if (!c) return finish0(); c.g.mode = 'end'; $('hud').hidden = true; S.tick(0, 0, 0); S.chime(); result(c); };

  /* ---------- things seen on the track ---------- */
  let props; function build() {
    const L = c => new T3.MeshLambertMaterial({ color: c }), post = new T3.CylinderGeometry(.05, .05, 2.6, 6), root = new T3.Group(), sig = new T3.Group(), a = new T3.Mesh(post, L(0x8b9096)), h = new T3.Mesh(new T3.BoxGeometry(.4, .85, .12), L(0x17191c)); a.position.y = 1.3; h.position.y = 2.7; sig.add(a, h);
    const board = (t, bg, fg) => { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 128, 128); x.fillStyle = fg; x.font = `800 ${t.length > 2 ? 52 : 84}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 70); const m = new T3.CanvasTexture(k); m.colorSpace = T3.SRGBColorSpace; const g = new T3.Group(), p = new T3.Mesh(post, a.material), q = new T3.Mesh(new T3.PlaneGeometry(.95, .95), new T3.MeshBasicMaterial({ map: m, side: T3.DoubleSide })); p.position.y = 1; p.position.z = -.07; q.position.y = 2.2; g.add(p, q); return g; };
    const v = [], H = 26; for (let i = 0; i < 520; i++) { const r = 4 + 26 * Math.sqrt(Math.random()), t = Math.random() * 6.283, y = Math.random() * H; for (const q of [y - H, y]) v.push(Math.cos(t) * r, q, Math.sin(t) * r, Math.cos(t) * r, q + .75, Math.sin(t) * r); }   // two copies, one above the other, so the fall can loop
    const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); const rain = new T3.LineSegments(rg, new T3.LineBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: .38, depthWrite: false })); rain.frustumCulled = false;
    props = { root, sig, b30: board(String(WORK), '#f8c93e', '#23262b'), bEnd: board('END', '#fff8ea', '#23262b'), rain, tilt: new T3.Vector3() }; root.add(sig, props.b30, props.bEnd, rain); scene.add(root);
  }
  const P = {}, UP = new T3.Vector3(0, 1, 0); function place(o, s, dir) { const p = at(s, -dir * (gap(s) + 1.75), 0, P); o.position.set(p.x, p.y, p.z); o.rotation.y = Math.atan2(-p.tx * dir, -p.tz * dir); o.visible = true; }
  present = dt => {
    const c = live(); present0(dt); if (!c) { if (props) props.root.visible = false; return; } if (!props) build();
    const g = c.g, dir = g.dir, red = find(c, 'red'), hold = find(c, 'hold'), work = find(c, 'work'); props.root.visible = true;
    if (c.green !== undefined && (g.s - c.green) * dir > 3) c.green = undefined; const lampAt = red ? red.a : hold ? ST[hold.at].s + dir * 53.7 : c.green;
    if (lampAt !== undefined) { const p = at(lampAt, -dir * (gap(lampAt) + 1.75), 2.72, P); sigLamp.position.set(p.x - p.tx * dir * .12, p.y, p.z - p.tz * dir * .12); sigLamp.material.color.set(red || hold ? 0xff2a1a : 0x2dff7a); }
    props.sig.visible = false; const line = c.faults.find(f => f.k === 'red'); if (line && (red || c.green === line.a)) place(props.sig, line.a, dir);
    props.b30.visible = props.bEnd.visible = false; if (work) { place(props.b30, work.a, dir); place(props.bEnd, work.b, dir); }
    const roof = g.cam === 0 && ST.some(q => Math.abs(q.s - g.s) < 66); props.rain.visible = c.d.sky === 'rain' && g.u < .4 && g.cam !== 1 && !roof;
    if (props.rain.visible) { const p = at(g.s, 0, 0, P), w = g.cam === 0 ? g.v * dir / 20 : 0; props.tilt.set(p.tx * w, 1, p.tz * w).normalize(); props.rain.quaternion.setFromUnitVectors(UP, props.tilt); props.rain.position.copy(cam.position).addScaledVector(props.tilt, 13 - g.t * 19 % 26); }
  };

  /* ---------- screens ---------- */
  const css = document.createElement('style'); css.textContent = `
.duty #bAuto,.duty #bFast{display:none}
#cNote{background:var(--deep);border-radius:6px;padding:7px 16px;font-size:18px}
#career p{margin:0;font-weight:400;font-size:17px}#career .card{gap:12px}
#cList{display:grid;gap:6px}
#cList button{display:grid;grid-template-columns:26px 1fr auto;gap:2px 10px;align-items:center;text-align:left;padding:7px 12px;background:var(--deep);line-height:1.2}
#cList button:hover:not(:disabled){background:var(--ink)}#cList button:disabled{cursor:default;background:transparent;box-shadow:inset 0 0 0 1px #ffffff59}
#cList .on{box-shadow:inset 0 0 0 2px var(--yel)}#cList i,.facts i{font-style:normal;font-weight:400;font-size:15px}#cList b,#cList i{display:block}
.stars{color:var(--yel);font-size:20px;letter-spacing:2px;white-space:nowrap}#career h2 .stars{font-size:36px;letter-spacing:5px;display:block}
.facts{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-weight:400;line-height:1.3}.facts b{color:var(--yel)}.facts b+span strong{font-weight:600}
@media(max-width:480px){.facts{grid-template-columns:1fr;gap:0}.facts b+span{margin-bottom:7px}#career .card{padding:18px 16px}#career h2{font-size:30px}#cList button{padding:7px 8px}#career td,#career th{font-size:14px}}`; document.head.append(css);
  note = document.createElement('div'); note.id = 'cNote'; note.setAttribute('role', 'status'); note.hidden = true; $('msg').prepend(note);
  const box = document.createElement('div'); box.id = 'career'; box.className = 'panel'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Driver career'); document.body.append(box);
  const star = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`, route = d => `${ST[d.from].en} to ${ST[d.to].en}`;
  let screen = '', back = null; function close() { box.hidden = true; screen = ''; $('menu').inert = false; }
  function show2(name, html, first) { screen = name; box.innerHTML = `<div class="card">${html}</div>`; box.hidden = false; $('menu').inert = true; box.scrollTop = 0; const e = box.querySelector(first); if (e) e.focus({ preventScroll: name !== 'list' }); return s => box.querySelector(s); }
  const tap = (q, s, f) => { const e = q(s); if (e) e.addEventListener('click', f); };
  function toMenu() { close(); if (G) act.menu(); label(); $('bCareer').focus(); }

  function list() {
    if (G) act.menu(); label(); const s = load(), now = DUTIES.findIndex((_, i) => open(i, s) && !s.stars[i]), sum = s.stars.reduce((a, b) => a + b, 0);
    const q = show2('list', `<h2>Driver career</h2><p>${now < 0 ? 'All duties done.' : `Duty ${now + 1} of ${DUTIES.length} is next.`} You have ${sum} of ${DUTIES.length * 3} stars.${now < 0 ? '' : ' One star opens the next duty.'}</p><div id="cList">${DUTIES.map((d, i) => `<button data-i="${i}" class="${i === now ? 'on' : ''}" ${open(i, s) ? '' : 'disabled'}><b>${i + 1}</b><span><b>${d.name}</b><i>${route(d)}</i></span>${open(i, s) ? star(s.stars[i]) : '<i>Locked</i>'}</button>`).join('')}</div><button class="alt" id="cX">Back to map</button>`, now < 0 ? '#cList button' : '#cList .on');
    for (const b of box.querySelectorAll('#cList button')) b.addEventListener('click', () => brief(+b.dataset.i)); tap(q, '#cX', toMenu);
  }
  function minutes(d) { const dir = d.to > d.from ? 1 : -1; let t = 20; for (let i = d.from; i !== d.to; i += dir) t += profile(target(ST[i], dir), target(ST[i + dir], dir), dir).t * 1.1 + 26; return Math.max(1, Math.round(t / 60)); }
  function brief(i) {
    if (G) act.menu(); const d = DUTIES[i], s = load(), n = Math.abs(d.to - d.from), kinds = [...new Set((d.faults || []).map(f => f[0]))]; if (!open(i, s)) return list();
    const q = show2('brief', `<h2>${i + 1}. ${d.name}</h2><p>${d.text}</p><div class="facts"><b>Route</b><span>${route(d)}, ${n} stops, about ${minutes(d)} minutes</span><b>Conditions</b><span>${SKIES[d.sky].name}${d.rush ? ', rush hour. Heavy train, tight timing' : ''}</span><b>Target</b><span><strong>${d.goal[0]}</strong></span><b>Stars</b><span>Meet the target with ${STARS[0]} points for one star, ${STARS[1]} for two, ${STARS[2]} for three. ${kinds.length ? `Each fault handled badly costs ${FAULT_COST}.` : ''}</span>${kinds.map(k => `<b>${TIP[k][0]}</b><span>${TIP[k][1]}</span>`).join('')}${s.stars[i] ? `<b>Your best</b><span>${star(s.stars[i])} ${s.best[i]} points</span>` : ''}</div><div class="row"><button class="go" id="cGo">Start duty</button><button class="alt" id="cX">All duties</button></div>`, '#cGo');
    tap(q, '#cGo', () => startDuty(i)); tap(q, '#cX', list);
  }
  function grade3(c) { const g = c.g, n = Math.abs(g.to - g.from), pts = clamp(Math.round(g.log.reduce((a, l) => a + l.pts, 0) / n) - c.pen, 0, 100), met = !g.assisted && g.log.length === n && c.d.goal[1](c); return { pts, met, stars: met ? STARS.filter(v => pts >= v).length : 0 }; }
  function result(c) {
    const { pts, met, stars } = grade3(c), g = c.g, s = load(), i = c.i, more = i + 1 < DUTIES.length, was = more && open(i + 1, s), rec = stars && pts > s.best[i] && s.stars[i]; if (stars) { s.stars[i] = Math.max(s.stars[i], stars); s.best[i] = Math.max(s.best[i], pts); store.set(KEY, s); } const next = more && open(i + 1, s);
    const title = stars ? 'Duty done' : 'Not this time', why = stars ? (next && !was ? `Duty ${i + 2}, ${DUTIES[i + 1].name}, is open.` : rec ? 'Your best run on this duty.' : !more && !s.stars.includes(0) ? 'You have finished the driver career.' : '') : met ? `You need ${STARS[0]} points for a star.` : 'You need to meet the target for a star.';
    const fl = c.faults.filter(f => f.ok !== null).map(f => `<b>${TIP[f.k][0]}</b><span>${f.ok ? 'Handled well' : `${f.why} −${FAULT_COST} points`}</span>`).join('');
    const q = show2('result', `<h2>${title} ${star(stars)}</h2><p>${pts} points. ${why}</p><div class="facts"><b>Target</b><span>${c.d.goal[0]} <strong>${met ? 'Met.' : 'Not met.'}</strong></span>${fl}</div><table><tr><th>Station</th><th>Stop error</th><th>Timing</th><th>Points</th></tr>${g.log.map(l => `<tr><td>${l.st.en}</td><td>${l.e === null ? 'Missed' : l.e.toFixed(1) + ' m'}</td><td>${l.e === null ? '' : l.late > 5 ? Math.round(l.late) + ' s late' : 'On time'}</td><td>${l.pts}</td></tr>`).join('')}</table><div class="row">${next && stars ? '<button class="go" id="cNext">Next duty</button>' : ''}<button class="${next && stars ? 'alt' : 'go'}" id="cAgain">Try again</button><button class="alt" id="cX">All duties</button></div>`, next && stars ? '#cNext' : '#cAgain');
    tap(q, '#cNext', () => brief(i + 1)); tap(q, '#cAgain', () => startDuty(i)); tap(q, '#cX', list);
  }
  addEventListener('keydown', e => {
    if (!screen) return; const k = e.key; if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return screen === 'list' ? toMenu() : list(); }
    if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'Tab') return; const b = [...box.querySelectorAll('button:not(:disabled)')], i = b.indexOf(document.activeElement), d = k === 'ArrowUp' || (k === 'Tab' && e.shiftKey) ? -1 : 1; e.preventDefault(); b[(i + d + b.length) % b.length].focus();
  }, true);

  /* ---------- the way in, on the start screen ---------- */
  const btn = document.createElement('button'); btn.className = 'alt'; btn.id = 'bCareer'; btn.disabled = true; $('go').after(btn); btn.addEventListener('click', list);
  function label() { const s = load(), n = s.stars.filter(Boolean).length; btn.textContent = n ? `Driver career, ${n} of ${DUTIES.length} duties done` : 'Driver career'; }
  label(); const wait = setInterval(() => { if (!ready) return; btn.disabled = false; clearInterval(wait); }, 200); if (ready) btn.disabled = false;
  window.careerMode = { DUTIES, list, brief, startDuty, load, tightest, grade: grade3 };
})();
