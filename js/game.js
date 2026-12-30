/* Lucknow Metro driving game: physics, speed protection, timetable, scoring, cameras, sound, HUD */
'use strict';
const $ = i => document.getElementById(i), KMH = 3.6, NOTCH = { 4: 1.0, 3: .75, 2: .5, 1: .25, 0: 0, '-1': -.25, '-2': -.5, '-3': -.8, '-4': -1.1 };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lko-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('lko-' + k, JSON.stringify(v)); } catch { } } };
const coarse = matchMedia('(pointer:coarse)').matches;
let G = null, train, ai = [], aiMesh = [], crowd, traffic, ready = false, cabFrame, sigLamp;

/* ---------- renderer ---------- */
const ren = new T3.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }), cam = new T3.PerspectiveCamera(62, 1, .15, 4200); scene.add(cam);
ren.shadowMap.type = T3.PCFSoftShadowMap; ren.toneMapping = T3.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
/* keeps the game smooth: if frames stay slow, draw fewer pixels, and go back if that does not help */
const pace = { k: 1, max: 1, sum: 0, n: 0, odd: 0, tick(ms) { ren.shadowMap.needsUpdate = !(this.odd ^= 1); if (ms > 120 || document.hidden) return; this.sum += ms; if (++this.n < 90 && this.sum < 2500) return; const a = this.sum / this.n; this.sum = this.n = 0; const go = k => { this.k = k; ren.setPixelRatio(this.max * k); size(); }; if (this.was && a > this.was * .93) { go(this.old); this.stop = 1; } else if (a > 24 && this.k > .6 && !this.stop) { this.was = a; this.old = this.k; go(Math.max(.6, this.k * .8)); return; } this.was = 0; } };
function gfx() { FX.level = +$('sGfx').value; const hi = FX.level > 0; ren.shadowMap.enabled = sun.castShadow = hi; ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = true; pace.k = 1; pace.was = pace.stop = pace.sum = pace.n = 0; pace.max = Math.min(devicePixelRatio, hi ? 1.75 : 1); ren.setPixelRatio(pace.max); size(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); FX.apply(); }
function size() { ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }

/* ---------- sound ---------- */
const S = { on: true, init() { if (this.c) { this.c.resume(); return; } try { const c = this.c = new (window.AudioContext || webkitAudioContext)(), M = this.m = c.createGain(); M.gain.value = this.on ? .5 : 0; M.connect(c.destination); const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 9; } const s = c.createBufferSource(); s.buffer = n; s.loop = true; this.rf = c.createBiquadFilter(); this.rf.type = 'lowpass'; this.rg = c.createGain(); this.rg.gain.value = 0; s.connect(this.rf).connect(this.rg).connect(M); s.start(); this.mo = [1, 1.503].map((k, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'triangle' : 'sawtooth'; g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; o.connect(f).connect(g).connect(M); o.start(); return { o, g, f, k }; }); } catch { } },
  tick(v, a, ug) { if (!this.c) return; const t = this.c.currentTime, r = v / 22; this.rf.frequency.setTargetAtTime(180 + r * (ug ? 900 : 520), t, .1); this.rg.gain.setTargetAtTime(r * (ug ? .55 : .32), t, .1); const kmh = v * KMH, f = kmh < 12 ? 210 + kmh * 9 : kmh < 28 ? 150 + kmh * 10 : 90 + kmh * 8; for (const m of this.mo) { m.o.frequency.setTargetAtTime(f * m.k, t, .05); m.f.frequency.setTargetAtTime(f * 1.6 * m.k, t, .05); m.g.gain.setTargetAtTime(v > .1 ? Math.min(1, Math.abs(a)) * .055 * (1 - r * .45) : 0, t, .08); } },
  note(f, at, d, g = .16, type = 'sine') { if (!this.c) return; const t = this.c.currentTime + at, o = this.c.createOscillator(), q = this.c.createGain(); o.type = type; o.frequency.value = f; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + .015); q.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(q).connect(this.m); o.start(t); o.stop(t + d); },
  chime() { [659, 523, 784].forEach((f, i) => this.note(f, i * .28, .9)); }, beep() { for (let i = 0; i < 5; i++) this.note(980, i * .22, .12, .08, 'square'); }, warn() { this.note(1250, 0, .14, .1, 'square'); }, horn() { for (const f of [311, 370]) this.note(f, 0, 1.1, .2, 'sawtooth'); },
  say(hi, en) { if (!this.on || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const V = speechSynthesis.getVoices(); for (const [t, l] of [[hi, 'hi-IN'], [en, 'en-IN']]) { const v = V.find(q => q.lang.replace('_', '-') === l); if (l === 'hi-IN' && !v) continue; const u = new SpeechSynthesisUtterance(t); u.lang = l; if (v) u.voice = v; u.rate = .95; speechSynthesis.speak(u); } } catch { } },
  set(v) { this.on = v; if (this.m) this.m.gain.value = v ? .5 : 0; if (!v) try { speechSynthesis.cancel(); } catch { } $('bSnd').textContent = v ? 'Sound on' : 'Sound off'; } };

/* ---------- running data ---------- */
const target = (st, dir) => st.s + dir * 44.5, POP = [3, 1.2, 2, 1.6, 1.8, 2.6, 2.2, 1.2, 1.1, 4, 1.8, 1.6, 4, 1.4, 2.6, 1.8, 2.2, 1.8, 1.6, 1.6, 3.6];
function profile(from, to, dir) {                   // fastest legal speed for each 5 m, m/s, and the time it takes
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / 5)), V = []; for (let i = 0; i <= n; i++) V.push(zone(from + dir * i * 5, dir) / KMH); V[n] = 0; V[0] = Math.min(V[0], 1);
  for (let i = n - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * .72 * 5)); const f = V.slice(); f[0] = 0; for (let i = 1; i <= n; i++) f[i] = Math.min(f[i], Math.sqrt(f[i - 1] ** 2 + 2 * .72 * 5));
  let t = 0; for (let i = 1; i <= n; i++) t += 10 / Math.max(f[i] + f[i - 1], .6); return { V, t, from, dir, at(s) { const q = clamp((s - from) * dir / 5, 0, n - .001), i = q | 0; return lerp(V[i], V[i + 1], q - i); } };
}
const zone = (s, dir) => { let m = 99; for (let q = 0; q <= TRAIN; q += 10) m = Math.min(m, limitAt(s - dir * q)); return m; };
function permitted(s, dir, v) {                      // continuous braking curve to every lower limit ahead
  let m = zone(s, dir) / KMH, next = null; const cur = m; for (let d = 10; d < 420; d += 10) { const q = s + dir * d; let l = limitAt(q) / KMH; if (dir > 0 ? q > LEN - 25 : q < 25) l = 0; if (l < cur - .1 && !next) next = { v: l * KMH, d }; m = Math.min(m, Math.sqrt(l * l + 2 * .85 * Math.max(0, d - 6))); } return { v: m, next };
}

function fresh(from, to, auto) { const dir = to > from ? 1 : -1, o = ST[from]; return { mode: 'run', dir, from, to, next: from, s: target(o, dir), v: 0, a: 0, lever: -2, eb: false, auto, ride: auto, cam: auto ? 1 : 0, yaw: 0, pitch: 0, zoom: 1, fast: 1, door: 1, doors: 'open', dwell: 14, waited: 0, t: 0, legT: 0, due: 0, onboard: 90 + POP[from] * 40 | 0, carried: 0, comfort: 100, log: [], atp: false, marks: new Set(), said: 0, prof: null, moving: false, u: 0, lit: 1, dark: 0, dist: 0, top: 0, jerkT: 0 }; }
function start(from, to, auto) {
  S.init(); stopRoam(); const dir = to > from ? 1 : -1, o = ST[from]; setSky($('sSky').value); gfx();
  paxOff(); G = fresh(from, to, auto);
  G.carried = G.onboard; crowd.fill(o, dir, 26); setTimeout(() => G && crowd.board(doorSpots(), 0), 400);
  ai = []; for (let s = 900; s < LEN - 300; s += 2600) ai.push({ s, v: 12, dwell: 0, i: 0 }); for (const a of ai) aiNext(a);
  envFor(ren, $('sSky').value); train.doors(1, doorSide(o)); $('menu').hidden = $('end').hidden = $('pause').hidden = true; $('hud').hidden = false; $('lever').style.opacity = 1; buttons(); size(); { const p = at(G.s); cull(p.x, p.z, true); } camR = 0; tsPos = null; toast(`Welcome aboard. ${ST[from].en} to ${ST[to].en}.`);
  S.chime(); S.say(`लखनऊ मेट्रो में आपका स्वागत है। यह मेट्रो ${ST[to].hi} तक जाएगी।`, `Welcome to Lucknow Metro. This train goes to ${ST[to].en}.`);
}
const trackN = s => -G.dir * gap(s), doorSide = st => -st.k, doorSpots = () => { const o = []; for (let c = 0; c < 4; c++) for (const d of DOORX) o.push(G.s - G.dir * (PITCH * (c + .5)) + G.dir * d); return o; };
function toggleDoors() {
  if (!G || G.mode !== 'run') return; const st = ST[G.next];
  if (G.doors === 'open') { if (G.waited < 5) return toast('Passengers are still at the doors.'); if (G.next === G.to && G.moving) return; G.doors = 'closing'; S.beep(); crowd.stop(); return; }
  if (G.doors !== 'closed') return; if (!G.moving) { G.doors = 'opening'; return; }
  const e = Math.abs(G.s - target(st, G.dir)); if (G.v > .05) return toast('Stop completely before opening the doors.'); if (e > 5) return toast(G.s * G.dir < target(st, G.dir) * G.dir ? `Creep forward ${e.toFixed(0)} m more to reach the platform mark.` : 'Doors stay shut here.');
  arrive(st, e);
}
function arrive(st, e) {
  const late = G.t - G.due, stop = Math.round(e <= .5 ? 50 : e <= 5 ? lerp(48, 15, (e - .5) / 4.5) : 0), time = Math.round(30 * clamp(1 - Math.max(0, late - 5) / 60, 0, 1)), ride = Math.round(.2 * G.comfort), out = Math.min(G.onboard, st.i === G.to ? G.onboard : Math.round(G.onboard * (.08 + POP[st.i] * .05)));
  G.log.push({ st, e, late, pts: stop + time + ride }); G.onboard -= out; G.out = out; G.doors = 'opening'; G.moving = false; G.waited = 0; G.dwell = st.i === G.to ? 8 : 22; if (!G.pax) crowd.fill(st, G.dir, st.i === G.to ? 4 : 10 + POP[st.i] * 9); crowd.board(doorSpots(), Math.min(22, 4 + out / 9 | 0)); S.note(880, 0, .25); S.note(660, .25, .4);
  if (G.pax) { if (G.fast > 1) { G.fast = 1; buttons(); } return; }
  toast(`${e <= .5 ? 'Perfect stop' : e <= 2 ? 'Good stop' : 'Stopped'}, ${e.toFixed(1)} m from the mark. +${stop + time + ride} points`); G.lever = Math.min(G.lever, -2);
}
function depart() {                                  // doors have closed
  const st = ST[G.next], inn = Math.round(POP[st.i] * 28 * clamp(G.waited / 14, .25, 1) * (st.i === G.to ? 0 : 1)); if (G.log.length || st.i !== G.from) { G.onboard += inn; G.carried += inn; }
  G.next += G.dir; G.moving = true; const nx = ST[G.next]; G.prof = profile(G.s, target(nx, G.dir), G.dir); G.due = G.t + G.prof.t * 1.07 + 6; G.comfort = 100; G.said = 0;
}
function missed() {
  const st = ST[G.next]; G.log.push({ st, e: null, late: 0, pts: 0 }); toast(`You passed the stop at ${st.en}.`); if (G.next === G.to) { G.finish = true; return; }
  G.next += G.dir; G.prof = profile(G.s, target(ST[G.next], G.dir), G.dir); G.due = G.t + G.prof.t * 1.07 + 6; G.said = 0;
}
function finish() {
  G.mode = 'end'; const n = Math.abs(G.to - G.from), pts = G.log.reduce((a, b) => a + b.pts, 0), pc = Math.round(pts / n), key = `${G.from}-${G.to}`, stars = pc >= 90 ? 3 : pc >= 70 ? 2 : pc >= 45 ? 1 : 0;
  $('eT').textContent = G.ride ? 'End of the ride' : ['Trip finished', 'One star run', 'Two star run', 'Three star run'][stars]; const best = store.get('best', {}); let extra = ''; if (!G.assisted && !G.ride) { if (pc > (best[key] || 0)) { best[key] = pc; store.set('best', best); extra = ' New personal best.'; } else extra = ` Your best is ${best[key]}.`; }
  $('eS').textContent = `${G.ride || G.assisted ? 'Autopilot was used, so no record is saved.' : `Average ${pc} of 100 per station.${extra}`} ${G.carried} passengers carried over ${(G.dist / 1000).toFixed(1)} km in ${clock(G.t)}, top speed ${Math.round(G.top * KMH)} km/h.`;
  $('eR').innerHTML = '<tr><th>Station</th><th>Stop error</th><th>Timing</th><th>Points</th></tr>' + G.log.map(l => `<tr><td>${l.st.en}</td><td>${l.e === null ? 'Missed' : l.e.toFixed(1) + ' m'}</td><td>${l.e === null ? '' : l.late > 5 ? Math.round(l.late) + ' s late' : 'On time'}</td><td>${l.pts}</td></tr>`).join('');
  $('end').hidden = false; $('hud').hidden = true; $('again').focus(); S.tick(0, 0, 0); S.chime();
}
const clock = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;

/* ---------- simulation step ---------- */
function step(dt) { if (G.mode === 'end') return;
  const g = G; if (g.pax && paxTick(dt)) return; g.t += dt; const P = permitted(g.s, g.dir, g.v); g.perm = P.v; g.nextLim = P.next; g.lim = zone(g.s, g.dir); const st = ST[g.next], tg = target(st, g.dir), d = (tg - g.s) * g.dir; g.d = d;
  /* doors */
  if (g.doors === 'opening') { g.door = Math.min(1, g.door + dt / 2.2); if (g.door >= 1) g.doors = 'open'; }
  if (g.doors === 'closing') { g.door = Math.max(0, g.door - dt / 2.4); if (g.door <= 0) { g.doors = 'closed'; if (!g.moving) { depart(); return; } } }
  if (g.doors === 'open') { g.waited += dt; if (g.next === g.to && !g.moving && g.waited > 6 && !g.pax) return finish(); if (g.auto && g.waited > g.dwell) toggleDoors(); }
  /* demand */
  let cmd; const locked = g.doors !== 'closed';
  if (g.auto) {
    if (locked || !g.moving) cmd = -.8; else {
      const need = d > .02 ? g.v * g.v / (2 * d) : 2; if (d < 60 && need > .5 || need > .7) cmd = -Math.min(need, 1.3); else { const lead = g.prof.at(g.s + g.dir * (g.v * .5 + .5)); let vt = Math.min(lead, g.perm - .6); if (d < 60) vt = Math.max(vt, Math.min(.7, d)); cmd = clamp((vt - g.v) * .9, -1, .85); }
      if (d < .3 && g.v < .25) { cmd = -1; if (g.v < .06) { g.v = 0; arrive(st, Math.abs(d)); } }
    } g.lever = clamp(Math.round(cmd * 4), -4, 4);
  } else { cmd = NOTCH[g.lever]; if (locked && cmd > 0) cmd = 0; }
  /* automatic train protection */
  if (!g.auto) { const over = (g.v - g.perm) * KMH; if (over > 6 && !g.atp) { g.atp = true; g.comfort = Math.max(0, g.comfort - 35); toast('Speed protection took over the brakes.'); } if (g.atp && over < -1) g.atp = false; g.over = over > 2; if (g.over && (g.warnT = (g.warnT || 0) - dt) <= 0) { S.warn(); g.warnT = .5; } } else { g.atp = g.over = false; }
  if (g.atp) cmd = -1.1; if (g.eb) cmd = -1.4;
  if (cmd > 0) cmd *= Math.min(1, 9.7 / Math.max(g.v, .1));                 // constant power above 35 km/h
  const j = (g.eb ? 3 : 1.3) * dt; g.a += clamp(cmd - g.a, -j, j); if (g.auto && cmd < 0) g.a = cmd;
  let acc = g.a - (g.v > 0 ? .012 + .00012 * g.v * g.v : 0); if (!g.auto) acc -= 9.81 * grade(g.s) * g.dir * (g.v > .02 || cmd > 0 ? 1 : 0);
  const v0 = g.v; g.v = Math.max(0, Math.min(26, g.v + acc * dt)); if (g.v === 0 && v0 > 0) { if (g.a < -.9 && !g.auto) { g.comfort = Math.max(0, g.comfort - 15); g.shake = .5; } } if (g.v === 0 && cmd <= 0) { g.a = 0; if (g.eb) { g.eb = false; g.lever = -2; } }
  if (g.eb && g.v > 1 && !g.ebHit) { g.ebHit = true; g.comfort = Math.max(0, g.comfort - 50); } if (!g.eb) g.ebHit = false;
  const ds = (v0 + g.v) / 2 * dt; g.s = clamp(g.s + g.dir * ds, 4, LEN - 4); g.dist += ds; g.top = Math.max(g.top, g.v);
  /* announcements and landmarks */
  if (g.moving) {
    if (g.pax && !PX.car) g.said = 2;
    if (g.said === 0 && g.dist && d < Math.abs(tg - g.prof.from) - 70) { g.said = 1; S.chime(); S.say(`अगला स्टेशन ${st.hi} है।`, `Next station is ${st.en}.`); toast(`अगला स्टेशन ${st.hi} · Next station ${st.en}`); }
    if (g.said === 1 && d < 230) { g.said = 2; S.say(`${st.hi}। दरवाज़े ${st.k > 0 ? 'बाईं' : 'दाईं'} ओर खुलेंगे।`, `${st.en}. Doors will open on the ${st.k > 0 ? 'left' : 'right'}. Please mind the gap.`); }
    if (d < -5.5 && !g.finish) missed();
  }
  if (g.finish && g.v === 0) return finish();
  if (!g.pax || PX.car) for (const m of MARKS) if (!g.marks.has(m) && Math.abs(m[0] - g.s) < 25 && g.v > 3) { g.marks.add(m); toast(elev(g.s) < -4 ? `Above you: ${m[2]}` : m[1] === 0 ? `Crossing the ${m[2]}` : `On your ${m[1] * g.dir > 0 ? 'right' : 'left'}: ${m[2]}`); }
  for (const a of ai) aiStep(a, dt);
}
const MARKS = D.marks.filter(m => m[2] !== 'Jai Jagat').map(m => [m[0], m[1], m[2].replace('Lucknow Charbagh Station', 'Charbagh railway station').replace('Lucknow Metro Depot', 'Metro depot').replace('Jama Masjid Munshipuliya,Indira Nagar', 'Jama Masjid, Munshipulia').replace('GPO Lucknow', 'General Post Office').replace('Thoubern', 'Thoburn').replace('Vidhan Sabha', 'Vidhan Sabha, the state assembly')]).concat([[14790, 0, 'Gomti river'], [18990, 0, 'Kukrail nala']]);
/* trains on the other track */
function aiNext(a) { const d = -G.dir; let b = null; for (const st of ST) { const q = (target(st, d) - a.s) * d; if (q > 3 && (!b || q < (target(b, d) - a.s) * d)) b = st; } a.st = b; }
function aiStep(a, dt) { const dir = -G.dir; if (a.dwell > 0) { a.dwell -= dt; if (a.dwell <= 0) aiNext(a); return; } if (!a.st) { a.s = dir > 0 ? target(ST[0], 1) : target(ST[20], -1); a.v = 0; a.dwell = 20; return; } const d = (target(a.st, dir) - a.s) * dir, vt = Math.min(limitAt(a.s) / KMH, limitAt(a.s + dir * 60) / KMH + 2, Math.sqrt(1.4 * Math.max(d, 0)) + .1); a.v += clamp(vt - a.v, -1.2 * dt, .8 * dt); a.s += dir * a.v * dt; if (d < .3) { a.v = 0; a.dwell = 24; } }

/* ---------- cameras ---------- */
const CAMS = ['Cab', 'Passenger', 'Chase', 'Trackside', 'Drone']; let tsPos = null, camR = 0; const eye = new T3.Vector3(), look = new T3.Vector3(), tmp = {}, tmp2 = {};
function camera(dt) {
  const g = G, c0 = train.cars[0].g, ug = elev(g.s) < -3 || elev(g.s - g.dir * 60) < -3, mode = g.cam, hs = stationAt(g.s - g.dir * 20), hall = hs && Math.abs(g.s - g.dir * 20 - hs.s) < 70; train.root.visible = true; /* the street hides the train, so show it again when driving */ train.cars[0].front.visible = mode !== 0; cabFrame.visible = mode === 0; let fov = 62; g.shake = Math.max(0, (g.shake || 0) - dt); const j = Math.sin(g.t * 23) * .0035 * g.v / 22 + (g.shake ? Math.sin(g.t * 60) * .03 * g.shake : 0);
  for (const c of train.cars) c.riders.visible = true;
  if (mode === 0) { eye.set(9.35, 2.5 + j, -.3); look.set(9.35 + Math.cos(g.yaw) * Math.cos(g.pitch), 2.5 + j + Math.sin(g.pitch) - .05, -.3 + Math.sin(g.yaw) * Math.cos(g.pitch)); c0.updateMatrixWorld(); eye.applyMatrix4(c0.matrixWorld); look.applyMatrix4(c0.matrixWorld); }
  else if (mode === 1) { const c = train.cars[1].g, y = g.yaw - 1.0, p = g.pitch - .04; c.updateMatrixWorld(); eye.set(-5.1, 2.35 + j, .45); look.set(-5.1 + Math.cos(y) * Math.cos(p), 2.35 + j + Math.sin(p), .45 + Math.sin(y) * Math.cos(p)); eye.applyMatrix4(c.matrixWorld); look.applyMatrix4(c.matrixWorld); fov = 72; train.cars[1].riders.visible = false; }
  else if (ug || mode === 3 || (mode === 2 && hall)) {
    if (hall) { const e = hs.s + g.dir * clamp((g.s - hs.s) * g.dir + 15, -40, 46.5), q = at(e, -g.dir * (hs.edge + hs.k * 2.3), PH + 2.05, tmp); eye.set(q.x, q.y, q.z); const r = at(g.s - g.dir * 7, trackN(g.s), 2, tmp2); look.set(r.x, r.y, r.z); tsPos = null; fov = 58; }
    else if (ug || mode === 2) { const q = at(g.s + g.dir * (13 + g.v * .3), trackN(g.s) + .9 * g.dir, 2.7, tmp); eye.set(q.x, q.y, q.z); const r = at(g.s - g.dir * 10, trackN(g.s), 2, tmp2); look.set(r.x, r.y, r.z); tsPos = null; }
    else { if (!tsPos || (g.s - tsPos) * g.dir > 130 || Math.abs(g.s - tsPos) > 400) { tsPos = g.s + g.dir * 150; const n = stationAt(tsPos); if (n) tsPos = n.s + g.dir * 78; } const q = at(tsPos, -g.dir * 6.5, 4.6, tmp); eye.set(q.x, Math.max(2, q.y), q.z); const m = clamp((tsPos - g.s) * g.dir, -88, 0), r = at(g.s + g.dir * m, trackN(g.s), 2, tmp2); look.set(r.x, r.y, r.z); fov = 50; }
  } else { const R = mode === 2 ? 46 : 150, y = g.yaw + (mode === 2 ? .2 : .7), p = clamp((mode === 2 ? .24 : .5) - g.pitch, .06, 1.4), q = at(g.s - g.dir * (mode === 2 ? 22 : 40), trackN(g.s), 2, tmp), hd = Math.atan2(q.tz * g.dir, q.tx * g.dir) + Math.PI + y; let r = R * g.zoom; look.set(q.x, q.y, q.z); for (let i = 0; i < 9; i++, r *= .82) { eye.set(q.x + Math.cos(hd) * r * Math.cos(p), Math.max(1.5, q.y + r * Math.sin(p)), q.z + Math.sin(hd) * r * Math.cos(p)); if (!blocked(eye.x, eye.y, eye.z)) break; } const k = camR ? 1 - Math.exp(-dt * 4) : 1; camR = lerp(camR || r, r, r < camR ? 1 : k); eye.set(q.x + Math.cos(hd) * camR * Math.cos(p), Math.max(1.5, q.y + camR * Math.sin(p)), q.z + Math.sin(hd) * camR * Math.cos(p)); }
  cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  g.ugCam = ug;
}

/* ---------- frame ---------- */
function present(dt) {
  const g = G; train.pose(g.s, g.dir, trackN); train.doors(g.door < 1 && g.door > 0 ? smooth(0, 1, g.door) : g.door, doorSide(ST[g.next]));
  const near = ai.map(a => [Math.abs(a.s - g.dir * 0 - g.s), a]).sort((a, b) => a[0] - b[0]); aiMesh.forEach((m, i) => { const a = near[i]; m.root.visible = !!a && a[0] < Math.min(900, SKY.fog * 1.2); if (m.root.visible) { m.pose(a[1].s, -g.dir, s => g.dir * gap(s)); m.doors(a[1].dwell > 2 && a[1].dwell < 22 ? 1 : 0, a[1].st ? doorSide(a[1].st) : -1); } });
  if (g.pax) { paxMove(dt); if (G !== g || g.mode === 'end') return; if (RM.on && metroTick()) return; paxCam(dt); } else camera(dt); const w = g.pax ? PX.w : g.s - g.dir * 20, y = elev(g.pax ? w : g.cam === 0 ? g.s : g.s - g.dir * 30), u = smooth(-3.2, -6.4, y), q = g.pax ? stationAt(w) : stationAt(g.s) || stationAt(g.s - g.dir * 60), lit = q && q.ug ? 1 : 0; g.u = u; g.lit += clamp(lit - g.lit, -dt, dt); look.copy(cam.position); const f = at(w, 0, 0, tmp); look.set(f.x, f.y, f.z); lightFor(u, g.lit, look); envUse(u);
  const h = at(g.s + g.dir * .5, trackN(g.s), 1.6, tmp), k = at(g.s + g.dir * 45, trackN(g.s), .5, tmp2); beam.position.set(h.x, h.y, h.z); beam.target.position.set(k.x, k.y, k.z); sky.position.copy(cam.position);
  const sg = ST[g.moving ? g.next : g.next], sp = at(sg.s + g.dir * 53.7, -g.dir * (gap(sg.s) + 1.75), 2.72, tmp); sigLamp.position.set(sp.x, sp.y, sp.z); sigLamp.material.color.set(g.moving || g.doors !== 'closed' ? 0xff2a1a : 0x2dff7a);
  crowd.update(dt, g.cam !== 1 || true); if (u < .98) traffic.update(dt, f.x, f.z); cull(cam.position.x, cam.position.z);
  { const k = !g.pax || PX.car ? 1 : g.hold ? 0 : clamp(1 - Math.abs(g.s - g.dir * 44 - PX.q) / 260, 0, 1); S.tick(g.v * k, g.a * k, u); } hud();
}
/* Before the first picture of the street or of a metro trip, the graphics card has to prepare its shader programs. Done in one go that
   froze the page for many seconds; warm() has it done in the background first, with a short notice on screen, and the game waits. */
let warmKey = '', warmT = null;
function warm(first) {
  const key = (roaming() ? 'street' : G && G.pax ? 'pax' : 'drive') + FX.level + $('sSky').value; if (key === warmKey) return true; if (warmT || typeof FX.warm !== 'function') return !warmT;
  let e = $('prep'); if (!e) {
    e = document.createElement('div'); e.id = 'prep'; e.setAttribute('role', 'status');
    document.head.append(Object.assign(document.createElement('style'), { textContent: '#prep{position:fixed;inset:0;z-index:40;overflow:hidden;background:#1a1440;color:#fff;text-align:center}#prep[hidden]{display:none}#prep svg{position:absolute;inset:0;width:100%;height:100%}#prep div{position:absolute;left:0;right:0;top:8.5vh;line-height:1;text-shadow:0 3px 0 #7a1f4a70,0 10px 34px #2a0f3a99}#prep b{display:block;font:400 min(17vh,23vw)/1 "Yatra One",Mukta,"Nirmala UI",sans-serif}#prep i{display:block;margin-top:1.6vh;font:800 min(3.3vh,5.2vw)/1.2 Mukta,"Segoe UI",sans-serif;letter-spacing:.14em;text-transform:uppercase}#prep u{display:block;width:min(240px,50vw);height:6px;margin:2.2vh auto 0;border-radius:3px;background:#ffffff30;overflow:hidden}#prep u::after{content:"";display:block;width:40%;height:100%;border-radius:3px;background:linear-gradient(90deg,#ffab45,#ffe07a);animation:prepGo 1.1s ease-in-out infinite alternate}@keyframes prepGo{from{transform:translateX(-20%)}to{transform:translateX(170%)}}' }));
    const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('preserveAspectRatio', 'xMidYMax slice'); v.setAttribute('aria-hidden', 'true'); const d = document.createElement('div'); d.innerHTML = '<b>लखनऊ</b><i>Getting the city ready</i><u></u>'; e.append(v, d); document.body.append(e);
  }
  if (typeof LOADER !== 'undefined' && LOADER.poster) try { LOADER.poster(e.firstChild); } catch (x) { console.error(x); }
  e.hidden = false; try { first(); } catch (x) { console.error(x); } const done = () => { warmKey = key; warmT = null; e.hidden = true; }; warmT = FX.warm(false).then(done, done); setTimeout(() => { if (warmT) done(); }, 30000); return false;
}
let last = 0, menuT = 0; function frame(t) {
  requestAnimationFrame(frame); const ms = t - last, dt = Math.min(.05, ms / 1000 || 0); last = t; if (!ready) return; if (roaming()) { if (!RM.paused && warm(() => roamFrame(FX.time(dt)))) { roamFrame(FX.time(dt)); pace.tick(ms); FX.draw(); } return; } if (!G) return;
  if (G.mode === 'run' && warm(() => { step(1 / 240); present(1 / 240); })) { const n = G.auto ? G.fast : 1; for (let i = 0; i < n * 2 && G.mode === 'run'; i++) step(dt / 2); present(dt); pace.tick(ms); FX.draw(); }
}

/* ---------- HUD ---------- */
let toastT; function toast(m) { const e = $('toast'); e.textContent = m; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 5000); }
function set(id, v) { const e = $(id); if (e.textContent !== v) e.textContent = v; } function show(id, v) { const e = $(id); if (e.hidden === !!v) e.hidden = !v; }
function hint() { const g = G; if (g.eb) return 'Emergency brake on. Hold tight.'; if (g.auto) return ''; if (g.doors === 'open') { if (g.next === g.to && !g.moving) return ''; return g.waited < 8 ? 'Passengers are boarding' : coarse ? 'Tap Doors to close them' : 'Press D to close the doors'; } if (g.doors !== 'closed') return '';
  if (g.moving && g.v < .05) { const d = g.d; if (Math.abs(d) <= 5) return coarse ? 'Tap Doors to open them' : 'Press D to open the doors'; return d < 40 ? `Creep forward ${d.toFixed(0)} m to the mark` : coarse ? 'Slide the lever up for power' : stationAt(g.s) ? 'Doors shut, signal green. Press W for power' : 'Press W for power'; }
  const bd = g.v * g.v / (2 * .72) + g.v * 1.2; if (g.d < bd && g.d > 0 && g.v > 1.5 && g.a > -.45) return coarse ? 'Slide the lever down to brake' : 'Brake now for the station (S)'; if (g.nextLim && g.v * KMH > g.nextLim.v + 1 && g.nextLim.d < 260 && g.a > -.2) return `Slow to ${g.nextLim.v} km/h for the curve ahead`; return ''; }
function hud() {
  if (G.pax) return paxHud();
  const g = G, st = ST[g.next], stopd = !g.moving; set('nLbl', stopd ? (g.next === g.to ? 'Last stop' : 'Now at') : 'Next station'); set('nEn', st.en); set('nHi', st.hi); const near = g.moving && g.d < 20; show('gauge', near); if (near) $('gauge').lastElementChild.style.left = clamp(50 - g.d / 20 * 50, 0, 100) + '%';
  const left = g.due - g.t; set('dD', stopd ? (g.doors === 'open' && g.next !== g.to ? `Leave in ${Math.max(0, Math.ceil(g.dwell - g.waited))} s` : '') : g.d < 100 ? `${g.d.toFixed(1)} m` : g.d < 1000 ? `${Math.round(g.d / 10) * 10} m` : `${(g.d / 1000).toFixed(2)} km`); set('dT', stopd ? '' : left >= 0 ? `Due in ${clock(left)}` : `${clock(-left)} late`);
  const h = hint(); set('hint', h); show('hint', h); const w = g.atp ? 'Speed protection is braking' : g.over ? 'Too fast' : ''; set('warn', w); show('warn', w); const pts = g.log.reduce((a, b) => a + b.pts, 0); $('stat').innerText = `${pts} points\n${g.onboard} on board\n${clock(g.t)} driving`; $('bDoor').className = h.includes('Doors to') || h.includes('Press D') ? 'hot' : ''; set('bDoor', g.doors === 'open' ? 'Close doors' : 'Open doors');
  dial(); lever(); strip(); mini();
}
function fit(c) { const r = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; }
const FONT = 'Mukta,"Nirmala UI","Segoe UI",sans-serif';
function dial() {
  const [x, w] = fit($('dial')), c = w / 2, R = c - 3, A = v => (.75 + v / 90 * 1.5) * Math.PI, v = G.v * KMH, k = w / 190; x.fillStyle = '#23262b'; x.beginPath(); x.arc(c, c, R, 0, 7); x.fill(); x.lineWidth = 9 * k; x.strokeStyle = '#454a52'; x.beginPath(); x.arc(c, c, R - 9 * k, A(0), A(90)); x.stroke(); x.strokeStyle = '#c41e2a'; x.beginPath(); x.arc(c, c, R - 9 * k, A(Math.min(90, G.perm * KMH)), A(90)); x.stroke();
  x.fillStyle = '#d9d6cc'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${Math.max(11, 13 * k)}px ${FONT}`; for (let i = 0; i <= 90; i += 10) { const a = A(i); if (k > .8 || i % 20 === 0) x.fillText(i, c + Math.cos(a) * (R - 28 * k), c + Math.sin(a) * (R - 28 * k)); }
  const a = A(clamp(v, 0, 90)); x.strokeStyle = '#f8c93e'; x.lineWidth = 5 * k; x.beginPath(); x.moveTo(c + Math.cos(a) * 34 * k, c + Math.sin(a) * 34 * k); x.lineTo(c + Math.cos(a) * (R - 15 * k), c + Math.sin(a) * (R - 15 * k)); x.stroke(); x.fillStyle = '#fff'; x.font = `800 ${38 * k}px ${FONT}`; x.fillText(Math.round(v), c, c); x.font = `400 ${Math.max(11, 13 * k)}px ${FONT}`; x.fillText('km/h', c, c + 25 * k); x.fillStyle = G.over ? '#ff6b5c' : '#f8c93e'; x.font = `600 ${Math.max(12, 15 * k)}px ${FONT}`; x.fillText(`Limit ${Math.floor(G.perm * KMH + .3)}`, c, w - 22 * k);
}
function lever() {
  const [x, w, h] = fit($('lever')), y = n => 24 + (4 - n) / 8 * (h - 54), n = G.eb ? -4 : G.lever; x.fillStyle = '#4a4f57'; x.fillRect(w * .62 - 4, y(4), 8, y(-4) - y(4)); x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = `600 14px ${FONT}`;
  for (let i = 4; i >= -4; i--) { x.fillStyle = i === n ? '#fff' : i > 0 ? '#7ecb94' : i < 0 ? '#f0907f' : '#cfcfcf'; x.fillText(i > 0 ? 'P' + i : i < 0 ? 'B' + -i : 'N', 9, y(i)); } x.fillStyle = G.eb ? '#c41e2a' : n > 0 ? '#3fae66' : n < 0 ? '#e0501a' : '#e9e4d6'; x.fillRect(w * .62 - 20, y(n) - 9, 40, 18); x.fillStyle = '#0005'; x.fillRect(w * .62 - 20, y(n) - 1, 40, 2);
}
function strip() {
  const [x, w, h] = fit($('line')), a = ST[0].s, z = ST[20].s, m = 34, X = s => m + (s - a) / (z - a) * (w - 2 * m), y = 14, A = G.pax ? PX.ticket ? PX.ticket.from : PX.from : G.from, Z = G.pax ? PX.to : G.to, f = Math.min(A, Z), t = Math.max(A, Z); x.lineWidth = 4; x.strokeStyle = '#5a5f68'; x.beginPath(); x.moveTo(X(a), y); x.lineTo(X(z), y); x.stroke(); x.strokeStyle = '#c41e2a'; x.beginPath(); x.moveTo(X(ST[f].s), y); x.lineTo(X(ST[t].s), y); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 13px ${FONT}`; let used = [];
  for (const st of ST) { const done = G.pax ? !PX.car && st.i === PX.M.st.i : (st.i - G.next) * G.dir < 0 || (!G.moving && st.i === G.next); x.fillStyle = st.i < f || st.i > t ? '#5a5f68' : done ? '#f8c93e' : '#fff'; x.beginPath(); x.arc(X(st.s), y, 5, 0, 7); x.fill(); }
  for (const i of G.pax ? [PX.car ? G.next : PX.M.st.i, Z, A] : [G.next, G.to, G.from]) { const st = ST[i], tw = x.measureText(st.en).width / 2 + 8, c = clamp(X(st.s), tw, w - tw); if (used.some(([p, q]) => Math.abs(p - c) < q + tw)) continue; used.push([c, tw]); x.fillStyle = i === (G.pax && !PX.car ? PX.M.st.i : G.next) ? '#fff' : '#b9bcc2'; x.fillText(st.en, c, 31); }
  if (G.pax && G.hold) return; const c = X(G.s - G.dir * 44); x.fillStyle = '#f8c93e'; x.beginPath(); x.moveTo(c + 9 * G.dir, y); x.lineTo(c - 7 * G.dir, y - 8); x.lineTo(c - 7 * G.dir, y + 8); x.fill();
}
/* ---------- maps ---------- */
function trace(x, a, X, Y) { x.beginPath(); for (let i = 0; i < a.length; i += 2) i ? x.lineTo(X(a[i]), Y(a[i + 1])) : x.moveTo(X(a[i]), Y(a[i + 1])); }
const MB = { x0: -7000, z0: -8600, w: 15600, h: 17600, k: .11 }; let base;
function drawBase() { base = document.createElement('canvas'); base.width = MB.w * MB.k; base.height = MB.h * MB.k; const x = base.getContext('2d'), X = v => (v - MB.x0) * MB.k, Y = v => (v - MB.z0) * MB.k; x.fillStyle = '#efe7d3'; x.fillRect(0, 0, base.width, base.height); x.fillStyle = '#c3d3a0'; for (const [a] of D.green) { trace(x, a, X, Y); x.fill(); } x.fillStyle = '#8dbccb'; for (const a of D.water) { trace(x, a, X, Y); x.fill(); } x.lineCap = 'round'; for (const [w, o, a] of D.roads) { if (o === 3) continue; x.strokeStyle = o === 2 ? '#8dbccb' : w > 9 ? '#fffdf6' : '#dccfb2'; x.lineWidth = w > 9 ? 2.4 : 1.3; trace(x, a, X, Y); x.stroke(); } x.strokeStyle = '#8b8172'; x.lineWidth = 1; for (const a of D.rail) { trace(x, a, X, Y); x.stroke(); } x.strokeStyle = '#c41e2a'; x.lineWidth = 5; trace(x, D.line, X, Y); x.stroke(); x.fillStyle = '#fff'; x.lineWidth = 2; for (const st of ST) { const p = at(st.s); x.beginPath(); x.arc(X(p.x), Y(p.z), 4.5, 0, 7); x.fill(); x.stroke(); } }
let big = false; function mini() {
  const [x, w, h] = fit($('mini')), walk = G.pax && !PX.car, p = walk ? at(PX.q, PX.n) : at(G.s - G.dir * 30), z = big ? w / 1150 : w / 260, X = v => ((v - MB.x0) * MB.k - (p.x - MB.x0) * MB.k) * z + w / 2, Y = v => ((v - MB.z0) * MB.k - (p.z - MB.z0) * MB.k) * z + h / 2; x.fillStyle = '#efe7d3'; x.fillRect(0, 0, w, h); x.drawImage(base, X(MB.x0), Y(MB.z0), base.width * z, base.height * z); x.fillStyle = '#23262b'; x.font = `600 13px ${FONT}`; x.textBaseline = 'middle'; for (const st of ST) if (big || st.i === (walk ? PX.M.st.i : G.next)) { const q = at(st.s); x.lineWidth = 4; x.strokeStyle = '#efe7d3'; x.strokeText(st.en, X(q.x) + 8, Y(q.z)); x.fillText(st.en, X(q.x) + 8, Y(q.z)); }
  x.save(); x.translate(w / 2, h / 2); x.rotate(walk ? PX.yaw : Math.atan2(p.tz * G.dir, p.tx * G.dir)); x.fillStyle = '#23262b'; x.beginPath(); x.moveTo(10, 0); x.lineTo(-8, -8); x.lineTo(-4, 0); x.lineTo(-8, 8); x.fill(); x.restore();
}
/* places where free roam can begin: id, name, where the player stands, what they face. Any metro station works too */
const START = [
  ['rumi', 'Rumi Gate', -1812, -4588, -1764.7, -4565.6], ['bara', 'Bara Imambara', -1694, -4338, -1711, -4283], ['clock', 'Husainabad Clock Tower', -2130, -4772, -2185, -4878], ['chhota', 'Chhota Imambara', -2500, -4947, -2516, -4908], ['chowk', 'Chowk', -2073, -3932, -2085, -4040],
  ['charbagh', 'Charbagh railway station', -553, -182, -553, -130], ['residency', 'The Residency', -492, -3447, -452, -3490], ['chattar', 'Chattar Manzil', 182, -3141, 224, -3191], ['kaiser', 'Kaiserbagh, Safed Baradari', 151.5, -2509.5, 196.4, -2473.1], ['vidhan', 'Vidhan Sabha', 1360, -1565, 1398, -1517], ['gpo', 'General Post Office, Hazratganj', 1571.9, -1689.6, 1563, -1650], ['canning', 'Canning College, Lucknow University', 746.5, -3633, 733.4, -3680], ['lugate', 'Lucknow University main gate', 885.5, -3776, 872.4, -3775.6], ['mall', 'Phoenix United Mall', -3390, 3530, -3303, 3463], ['airport', 'Airport, Terminal 3', -5100, 7085, -5047, 7229], ['jmpark', 'Janeshwar Mishra Park', 4511.5, -575.3, 4517.4, -554.2]];
let hot = [], pickFrom = true, hover = -1; function menuMap() {
  const c = $('map'); if (!c.clientWidth) return; const [x, w, h] = fit(c), bot = innerWidth > 800 ? 110 : 20, k = Math.min((w - (w < 560 ? 130 : 210)) / 11900, (h - bot - 110) / 13900), ox = (w - 11900 * k) / 2 - (w > 700 ? 20 : 10), X = v => ox + (v + 5300) * k, Y = v => 84 + (v + 6800) * k, A = +$('sFrom').value, Z = +$('sTo').value;
  x.fillStyle = '#f3a02e55'; for (const [a] of D.green) { trace(x, a, X, Y); x.fill(); } x.fillStyle = '#ffd98a'; for (const a of D.water) { trace(x, a, X, Y); x.fill(); } x.strokeStyle = '#ffd98a'; x.lineJoin = x.lineCap = 'round'; x.lineWidth = 2; for (const [q, o, a] of D.roads) if (o === 3) { trace(x, a, X, Y); x.stroke(); } x.strokeStyle = '#a92f0c66'; for (const [q, o, a] of D.roads) if (o < 2 && q > 7) { x.lineWidth = q > 9 ? 1.6 : .8; trace(x, a, X, Y); x.stroke(); }
  const seg = (a, b) => D.line.slice(Math.round(a / 10) * 2, Math.round(b / 10) * 2 + 2); x.strokeStyle = '#7e1f0b'; x.lineWidth = 5; trace(x, seg(ST[0].s, ST[20].s), X, Y); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 8; trace(x, seg(ST[Math.min(A, Z)].s, ST[Math.max(A, Z)].s), X, Y); x.stroke(); hot = []; x.textBaseline = 'middle'; const small = w < 560;
  for (const st of ST) { const p = at(st.s), a = X(p.x), b = Y(p.z), on = (st.i - A) * (st.i - Z) <= 0, e = st.i === A || st.i === Z; x.fillStyle = e ? '#23262b' : on ? '#c41e2a' : '#ffd98a'; x.strokeStyle = on ? '#fff' : '#7e1f0b'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, e ? 9 : 5.5, 0, 7); x.fill(); x.stroke(); hot.push([a, b, st.i]); x.save(); x.translate(a, b); const tilt = st.i >= 15 && st.i <= 19, lft = [1, 8, 13, 14].includes(st.i) || (small && st.i === 20), dy = { 8: -13, 9: 9, 10: 8, 11: -3, 14: 12 }[st.i] || 0; if (tilt) x.rotate(.8); x.textAlign = lft ? 'right' : 'left'; x.font = `${e || st.i === hover ? 800 : 600} ${e ? 18 : small ? 13 : 15}px ${FONT}`; x.fillStyle = e || on ? '#fff' : '#ffe3b0'; if (!small || e || st.i === 0 || st.i === 20) x.fillText(st.en, lft ? -15 : 15, dy); x.restore(); }
  if (!small) { x.save(); x.fillStyle = '#ffe9bf'; x.font = `400 15px ${FONT}`; x.fillText('Gomti river', X(-4700), Y(-5500)); x.restore(); }
  const sv = $('sStart').value, my = START.find(q => q[0] === sv), gate = START[0], pin = (a, b, r, c) => { x.fillStyle = c; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(a, b - r * 1.9, r, Math.PI * .8, Math.PI * .2); x.lineTo(a, b); x.closePath(); x.fill(); x.stroke(); };
  if (START.indexOf(my) < 0 || START.indexOf(my) > 4) { const a = X(gate[2]), b = Y(gate[3]); pin(a, b, 6, '#7e1f0b'); hot.push([a, b - 8, 100]); x.fillStyle = hover === 100 ? '#fff' : '#ffe3b0'; x.textAlign = 'right'; x.font = `${hover === 100 ? 800 : 600} ${small ? 13 : 15}px ${FONT}`; x.fillText('Rumi Gate', a - 11, b - 11); }
  { const p = my ? { x: my[2], z: my[3] } : at(ST[+sv].s), a = X(p.x), b = Y(p.z), t = 'Start: ' + (my ? my[1] : ST[+sv].en); pin(a, b, 9, '#c41e2a'); x.font = `800 15px ${FONT}`; const tw = x.measureText(t).width + 16, l = clamp(a - tw / 2, 4, w - tw - 4); x.fillStyle = '#23262b'; x.beginPath(); x.roundRect(l, b - 57, tw, 26, 5); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(t, l + 8, b - 43); }
  const s = $('city'); const [g, sw, sh] = fit(s); g.bg = '#ea6c1e'; skyline(g, sw, sh, sh - 4, '#f8c93e');
}
$('map').addEventListener('pointermove', e => { const i = pick(e); if (i !== hover) { hover = i; menuMap(); } }); const pick = e => { const r = $('map').getBoundingClientRect(); let b = [30, -1]; for (const [x, y, i] of hot) { const d = Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y); if (d < b[0]) b = [d, i]; } return b[1]; };
$('map').addEventListener('click', e => { const i = pick(e); if (i < 0) return; if (i === 100) { $('sStart').value = 'rumi'; return menuChange(); } if (pickFrom) { $('sFrom').value = i; if (+$('sTo').value === i) $('sTo').value = i === 20 ? 0 : 20; } else if (i !== +$('sFrom').value) $('sTo').value = i; else return; pickFrom = !pickFrom; menuChange(); });
function menuChange() { const a = +$('sFrom').value, b = +$('sTo').value; if (a === b) $('sTo').value = a === 20 ? 19 : a + 1; const t = +$('sTo').value, km = Math.abs(ST[t].s - ST[a].s) / 1000, best = store.get('best', {})[`${a}-${t}`]; $('best').textContent = `${km.toFixed(1)} km, ${Math.abs(t - a)} ${Math.abs(t - a) === 1 ? 'stop' : 'stops'}.${best ? ` Your best: ${best} of 100.` : ' Click two stations on the map to change the trip.'}`; store.set('trip', [a, t, $('sSky').value, $('sGfx').value]); store.set('start', $('sStart').value); menuMap(); }

/* ---------- controls ---------- */
function notch(d) { if (!G || G.mode !== 'run') return; if (G.auto) manual(); if (G.eb) return; G.lever = clamp(G.lever + d, -4, 4); if (d > 0 && G.doors !== 'closed') toast('Close the doors before you take power.'); }
function manual() { G.auto = false; G.fast = 1; G.ride = false; G.lever = clamp(Math.round(G.a * 4), -4, 4); if (G.cam === 1) G.cam = 0; toast('You are driving now.'); buttons(); }
function buttons() { $('bAuto').className = G.auto ? 'on' : ''; $('bAuto').textContent = G.auto ? 'Autopilot on' : 'Autopilot off'; $('bFast').textContent = `Speed ${G.fast}x`; $('bFast').hidden = !G.auto; $('bFast').title = G.pax ? 'Fast forward (F)' : 'Fast forward, autopilot only'; $('bCam').textContent = `Camera: ${CAMS[G.cam]}`; }
const act = {
  auto() { if (G.auto) manual(); else { G.auto = true; G.assisted = true; G.eb = false; if (G.moving) G.prof = profile(G.s, target(ST[G.next], G.dir), G.dir); } buttons(); }, cam() { G.cam = (G.cam + 1) % CAMS.length; G.yaw = G.pitch = 0; G.zoom = 1; tsPos = null; camR = 0; buttons(); cull(cam.position.x, cam.position.z, true); }, fast() { if (G.auto) { G.fast = G.fast === 1 ? 2 : G.fast === 2 ? 5 : 1; buttons(); } },
  eb() { if (G.auto) manual(); G.eb = G.v > 0; G.lever = -4; }, pause() { if (roaming()) return roamPause(); if (!G || G.mode === 'end') return; G.mode = G.mode === 'run' ? 'pause' : 'run'; $('pause').hidden = G.mode === 'run'; if (G.mode === 'pause') { if (document.pointerLockElement) document.exitPointerLock(); S.tick(0, 0, 0); $('resume').focus(); } }, map() { if (roaming() && typeof gpsBig === 'function') return gpsBig(true); big = !big; $('mini').className = big ? 'big' : ''; }, menu() { stopRoam(); paxOff(); G = null; $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; S.tick(0, 0, 0); try { speechSynthesis.cancel(); } catch { } menuChange(); },
};
addEventListener('keydown', e => { if (!G || /SELECT|INPUT/.test(e.target.tagName)) return; if (G.pax) { paxKey(e, true); return; } const k = e.key.toLowerCase(); if (k === 'p' || k === 'escape') { act.pause(); return; } if (G.mode !== 'run') return; const f = { w: () => notch(1), arrowup: () => notch(1), s: () => notch(-1), arrowdown: () => notch(-1), x: () => { if (G.auto) manual(); G.lever = 0; }, ' ': act.eb, d: toggleDoors, h: () => S.horn(), c: act.cam, a: act.auto, m: act.map, f: act.fast }[k]; if (f) { e.preventDefault(); if (e.repeat && !/^(w|s|arrow)/.test(k)) return; f(); } });
for (const [i, f] of Object.entries({ bCam: act.cam, bAuto: act.auto, bFast: act.fast, bSnd: () => S.set(!S.on), bPause: act.pause, bDoor: toggleDoors, bHorn: () => S.horn(), bEB: act.eb, resume: act.pause, quit: act.menu, back: act.menu, again: () => G.pax ? startPax(PX.ticket.from, PX.ticket.to) : start(G.from, G.to, G.ride), walk: () => startPax(+$('sFrom').value, +$('sTo').value), mini: act.map, go: () => start(+$('sFrom').value, +$('sTo').value, false), ride: () => start(+$('sFrom').value, +$('sTo').value, true) })) $(i).addEventListener('click', e => { f(); if (e.detail) e.currentTarget.blur(); });
{ const L = $('lever'), f = e => { const r = L.getBoundingClientRect(); if (G.auto) manual(); if (!G.eb) G.lever = clamp(Math.round(4 - (e.clientY - r.top - 24) / (r.height - 60) * 8), -4, 4); }; L.addEventListener('pointerdown', e => { L.setPointerCapture(e.pointerId); f(e); }); L.addEventListener('pointermove', e => { if (e.buttons) f(e); }); let px0, py0; const C = $('gl'); C.addEventListener('pointerdown', e => { px0 = e.clientX; py0 = e.clientY; C.setPointerCapture(e.pointerId); }); C.addEventListener('pointermove', e => { if (!e.buttons || !G) return; if (G.pax) { if (!document.pointerLockElement) turnHead((e.clientX - px0) * -.0045, (e.clientY - py0) * .0035); px0 = e.clientX; py0 = e.clientY; return; } G.yaw += (e.clientX - px0) * -.004 * (G.cam > 1 ? -1 : 1); G.pitch = clamp(G.pitch + (e.clientY - py0) * .003, -1.1, 1); px0 = e.clientX; py0 = e.clientY; }); C.addEventListener('dblclick', () => { if (G) G.yaw = G.pitch = 0; }); C.addEventListener('wheel', e => { if (G) G.zoom = clamp(G.zoom * (1 + e.deltaY * .001), .4, 2.5); }, { passive: true }); }
addEventListener('resize', () => { size(); if (!$('menu').hidden) menuMap(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.mode === 'run' && !window.TESTING) act.pause(); });

/* ---------- boot ---------- */
async function boot() {
  for (const i of ['sFrom', 'sTo']) for (const st of ST) $(i).add(new Option(st.en, st.i)); for (const k in SKIES) $('sSky').add(new Option(SKIES[k].name, k)); const t = store.get('trip', [9, 14, 'morning', coarse ? '0' : '1']); $('sFrom').value = t[0]; $('sTo').value = t[1]; $('sSky').value = t[2]; $('sGfx').value = t[3]; { const S0 = $('sStart'), grp = (n, L) => { const g = document.createElement('optgroup'); g.label = n; for (const [v, l] of L) g.append(new Option(l, v)); S0.append(g); }; grp('Old city', START.slice(0, 5)); grp('City', START.slice(5)); grp('Metro stations', ST.map(s => [s.i, s.en])); S0.value = store.get('start', 'rumi'); if (S0.selectedIndex < 0) S0.value = 'rumi'; }
  for (const i of ['sStart', 'sFrom', 'sTo', 'sSky', 'sGfx']) $(i).addEventListener('change', menuChange); menuChange();
  try { await Promise.race([Promise.all([document.fonts.load('600 40px Mukta', 'A'), document.fonts.load('600 40px Mukta', 'चारबाग'), document.fonts.load('800 40px Mukta', 'A')]), new Promise(r => setTimeout(r, 2500))]); } catch { } menuMap();
  const steps = [['Laying the ground', buildGround], ['Paving the roads', buildFlat], ['Raising the city', buildCity], ['Building the landmarks', buildLandmarks], ['Planting trees', buildTrees], ['Laying the track', buildTrack], ['Opening 21 stations', buildStations], ['Fitting out the ticket halls', () => buildHalls()], ['Opening the streets', () => buildSolids()], ['Parking the vehicles', () => { if (typeof VEHICLES !== 'undefined') for (const k in VEHICLES) VEHICLES[k].build(); }], ['Coupling the train', () => { train = makeTrain(); aiMesh = [makeTrain(), makeTrain()]; crowd = new Crowd(); traffic = new Traffic(coarse ? 60 : 170); drawBase(); sigLamp = new T3.Mesh(new T3.SphereGeometry(.17, 12, 8), new T3.MeshBasicMaterial({ color: 0x2dff7a })); scene.add(sigLamp); cabFrame = makeCab(); train.cars[0].g.add(cabFrame); }]];
  for (const [i, [n, f]] of steps.entries()) { LOADER.at((i + 1) / (steps.length + 1), n);  await new Promise(r => setTimeout(r, 20)); f(); }
  scene.updateMatrixWorld(true); ready = true; try { sessionStorage.removeItem('lost'); } catch { } $('go').disabled = $('ride').disabled = $('walk').disabled = $('roam').disabled = false;  size(); LOADER.done();
}
boot().catch(e => { console.error(e); LOADER.fail('Could not start 3D graphics on this device');  }); requestAnimationFrame(frame);
