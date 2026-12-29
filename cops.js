/* Police and the wanted level.
   - Officers stand at police posts and on main roads, some walk a short beat; they turn to watch the player.
   - Police cars and motorbikes (the saloon and the Jawa in white, with a blue band and a light bar) stand at the posts,
     a patrol drives past now and then.
   - Crimes add heat, heat gives one to five stars (COPS.RULE has every number). At one star officers near by run at the
     player, from two stars vehicles chase along the roads, from three there are roadblocks ahead.
   - Out of sight of every officer the stars go one by one. A stopped or walking player an officer reaches is busted:
     a fine, and a new start at the nearest police post. Nobody has a gun.
   Each player has their own stars: nothing here is sent to other players (net.js).
   Events for others: ROAM 'wanted'(stars, before), 'busted'(fine, post name).
   Load after jobs.js, hud.js and crash.js, before net.js. Only uses what tools/ROAM.md lists; changes no other file's state
   except: PARKR.pbar / MASS.pbar (the barricade), and wraps round others(), takeVehicle(), gpsIcon() and gpsMini(). */
'use strict';
const COPS = (() => {
  const hyp = Math.hypot, R = Math.random, TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const DBG = /[?&]cops\b/.test(location.search);

  /* ---------- every number of the game in one place ---------- */
  const RULE = {
    need: [0, 10, 25, 45, 70, 100],          // heat needed for each star
    heat: { person: 10, rider: 8, bump: 4, carjack: 10, officer: 20, ram: 12, steal: 20, bar: 3 },
    fade: [0, 9, 12, 15, 18, 21],            // seconds out of sight before the top star goes
    metro: 2.5, away: 1.5,                   // the clock runs this much faster in the metro / outside the search circle
    swap: 4,                                 // seconds taken off by changing vehicle unseen
    circle: s => 70 + 20 * s,                // radius of the search circle, metres
    seeFoot: 45, seeCar: [0, 55, 70, 80, 90, 100],   // how far an officer on foot / in a vehicle sees
    blur: 9,                                 // above this speed (m/s) an officer on foot only knows a vehicle within 14 m
    run: [0, 5, 5.2, 5.3, 5.4, 5.5],         // officers' running speed, m/s (the player runs 5.6)
    cars: [0, 0, 2, 3, 4, 5],                // vehicles chasing
    pace: [0, 0, .7, .78, .86, .94],         // share of its top speed a chasing vehicle uses
    block: [0, 0, 0, 16, 12, 9],             // seconds between roadblocks
    fine: s => 100 + 150 * s,                // rupees
    bustFoot: .8, bustCar: 1.5, bustByCar: 2.5,      // seconds an officer / a police vehicle must stay on a slow player
    figures: 6,                              // officers drawn at once
  };

  /* ---------- state ---------- */
  let stars = 0, heat = 0, hideT = 0, seen = false, disguise = false, clock = 0, bust = null, arrest = 0, msg = '', flashT = 0, spawnT = 0, blockT = 0, patrolT = 8, whistleT = 0, postT = 0, staffT = 0, seeT = 0, markT = 0, ready = false, group = null;
  const lkp = { x: 0, z: 0 }, cool = {}, FIG = [], OFF = [], VEH = [], BARS = [], BLOCKS = [], POSTS = [], CELLS = new Map(), marks = new Set();
  const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const snd = (k, g) => { try { if (typeof CRASH !== 'undefined') CRASH.SND.play(k, g); } catch (e) { } }, note = (...a) => { try { if (S.on && S.c) S.note(...a); } catch (e) { } };
  /* nothing solid between two points (sampled every 4 m) */
  const los = (ax, az, bx, bz) => { const d = hyp(bx - ax, bz - az), n = Math.ceil(d / 4); for (let i = 1; i < n; i++) if (inSolid(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
  const inView = (x, z) => { const dx = x - cam.position.x, dz = z - cam.position.z, l = hyp(dx, dz) || 1; return (dx * Math.cos(RM.yaw) + dz * Math.sin(RM.yaw)) / l > .4; };

  /* ---------- the wanted level ---------- */
  function level(n) { n = clamp(n, 0, 5); if (n === stars) return; const was = stars; stars = n; flashT = 1.2; if (n > was) { for (let i = 0; i < n; i++) note(880 + i * 110, i * .07, .12, .07, 'triangle'); hideT = 0; } else if (!n) { note(660, 0, .18, .06, 'sine'); note(440, .16, .3, .06, 'sine'); disguise = false; } ROAM.fire('wanted', n, was); draw(); }
  /* points for something the player did; min = at least this many stars */
  function crime(pts, why, min = 0, key = why) { if (API.off) return;
    if (bust || !roaming() || cool[key] > clock) return; cool[key] = clock + 1.5; heat = Math.min(RULE.need[5] + 20, heat + pts); let s = 0; while (s < 5 && heat >= RULE.need[s + 1]) s++; s = Math.max(s, min, stars); if (heat < RULE.need[s]) heat = RULE.need[s];
    lkp.x = RM.x; lkp.z = RM.z; if (s > stars) { hideT = 0; disguise = false; if (!stars) toast(`${why}. The police are looking for you.`); level(s); }
  }
  const witness = () => stars > 0 || OFF.some(o => !o.fall && hyp(o.x - RM.x, o.z - RM.z) < 70) || VEH.some(v => v.crew && hyp(v.x - RM.x, v.z - RM.z) < 80);
  function clear() { heat = 0; hideT = 0; seen = false; arrest = 0; level(0); }
  /* does anyone see the player right now */
  function look() {
    let see = false; if (stars && !RM.metro) {
      const k = disguise ? .5 : 1, fast = !!RM.veh && Math.abs(RM.veh.v) > RULE.blur; for (const o of OFF) { if (o.fall) continue; const d = hyp(o.x - RM.x, o.z - RM.z); if (d < (fast ? 14 : RULE.seeFoot * k) && (d < 10 || los(o.x, o.z, RM.x, RM.z))) { see = true; break; } }   /* someone on foot cannot make out who is in a vehicle going past at speed */
      if (!see) for (const v of VEH) { if (!v.crew) continue; const d = hyp(v.x - RM.x, v.z - RM.z); if (d < RULE.seeCar[stars] * k && (d < 12 || los(v.x, v.z, RM.x, RM.z))) { see = true; break; } }
    }
    if (see) { lkp.x = RM.x; lkp.z = RM.z; hideT = 0; if (disguise && [...OFF, ...VEH].some(u => hyp(u.x - RM.x, u.z - RM.z) < 18)) disguise = false; } seen = see;
  }
  /* out of sight: the stars go one by one. Also called from a timer while the player is in the metro */
  function cooling(dt) {
    if (!stars || seen) return; const out = hyp(RM.x - lkp.x, RM.z - lkp.z) > RULE.circle(stars); hideT += dt * (RM.metro ? RULE.metro : out ? RULE.away : 1);
    if (hideT >= RULE.fade[stars]) { hideT = 0; heat = RULE.need[stars - 1]; level(stars - 1); if (!stars) { heat = 0; toast('The police have lost you.'); } }
  }

  /* ---------- shapes: merged boxes with a colour for each corner ---------- */
  function shape(parts) {
    const P = [], N = [], C = [], I = []; let n = 0; const m = new T3.Matrix4(), e = new T3.Euler(), q = new T3.Quaternion(), v = new T3.Vector3(), one = new T3.Vector3(1, 1, 1), nm = new T3.Matrix3();
    for (const [g, c, x = 0, y = 0, z = 0, rx = 0, rz = 0, ry = 0] of parts) { m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one); nm.getNormalMatrix(m); const p = g.attributes.position, nn = g.attributes.normal, k = new T3.Color(c); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(k.r, k.g, k.b); } for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + n); n += p.count; g.dispose(); }
    const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); G.setIndex(I); return G;
  }
  const box = (a, b, c) => new T3.BoxGeometry(a, b, c), cyl = (a, b, h, s = 10) => new T3.CylinderGeometry(a, b, h, s);
  const RED = '#c8281e', BLUE = '#1f3f8a', WHITE = '#f2f2ee';
  let M = null;
  function mats() {
    if (M) return M; const paint = new T3.MeshLambertMaterial({ vertexColors: true }), lit = c => new T3.MeshBasicMaterial({ color: c, fog: false }), glowT = canvas(64, 64, g => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.25, '#fff8'); s.addColorStop(1, '#fff0'); g.clearRect(0, 0, 64, 64); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
    const glow = c => new T3.SpriteMaterial({ map: glowT, color: c, transparent: true, depthWrite: false, fog: false, blending: T3.AdditiveBlending }), pool = new T3.MeshBasicMaterial({ map: glowT, color: '#fff', transparent: true, depthWrite: false, fog: false, blending: T3.AdditiveBlending, opacity: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -14 });
    const band = canvas(1024, 128, g => { g.fillStyle = BLUE; g.fillRect(0, 0, 1024, 128); g.fillStyle = RED; g.fillRect(0, 0, 1024, 18); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 78px ${FONT}`; g.fillText('POLICE', 250, 76); g.fillText('पुलिस', 640, 74); g.font = `800 60px ${FONT}`; g.fillText('112', 900, 76); });
    const tag = canvas(256, 96, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 96); g.fillStyle = BLUE; g.fillRect(0, 70, 256, 26); g.fillStyle = RED; g.fillRect(0, 64, 256, 8); g.fillStyle = BLUE; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 50px ${FONT}`; g.fillText('POLICE', 128, 34); });
    const stop = canvas(512, 128, g => { g.fillStyle = '#e8c21a'; g.fillRect(0, 0, 512, 128); g.fillStyle = RED; g.fillRect(0, 0, 512, 12); g.fillRect(0, 116, 512, 12); g.fillStyle = '#16181c'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 62px ${FONT}`; g.fillText('पुलिस · POLICE', 256, 66); });
    const map = t => new T3.MeshLambertMaterial({ map: t });
    return M = { paint, red: lit('#ff2a1a'), blue: lit('#2a55ff'), redOff: lit('#5a1512'), blueOff: lit('#16245c'), gr: glow('#ff3020'), gb: glow('#3060ff'), pool, band: map(band), tag: map(tag), stop: map(stop), glowT };
  }
  /* red and blue take turns, each with a double blink */
  function flash() { if (!M) return; const p = clock * 1.7 % 1, q = p * 2 % 1, on = q < .18 || (q > .3 && q < .48), r = p < .5 && on, b = p >= .5 && on; M.red.color.setRGB(r ? 4 : .25, r ? .25 : .03, r ? .15 : .03); M.blue.color.setRGB(b ? .2 : .03, b ? .5 : .05, b ? 4.5 : .3); M.gr.opacity = r ? .95 : 0; M.gb.opacity = b ? .95 : 0; const n = typeof SKY !== 'undefined' ? SKY.night : 0; M.pool.color.setRGB(r ? 1 : 0, .1, b ? 1 : 0); M.pool.opacity = (r || b) ? .12 + .5 * n : 0; }

  /* ---------- police vehicles: the saloon and the Jawa, dressed ---------- */
  function dress(v) {
    const m = mats(), P = v.g.userData.parts, b = P.body, s = V.spec(v.kind), L = v.lamp = { on: null, r: [], b: [], x: [] }, add = (o, x, y, z) => { o.position.set(x, y, z); b.add(o); return o; }, lens = (geo, red, x, y, z) => { const o = add(new T3.Mesh(geo, red ? m.redOff : m.blueOff), x, y, z); (red ? L.r : L.b).push(o); return o; }, glow = (red, x, y, z, k) => { const o = add(new T3.Sprite(red ? m.gr : m.gb), x, y, z); o.scale.setScalar(k); o.visible = false; L.x.push(o); };
    if (v.kind === 'car') {
      add(new T3.Mesh(shape([[box(.3, .05, 1.16), '#22252b', 0, .025, 0], [box(.2, .1, .16), '#e9e9e6', 0, .1, 0]]), m.paint), -.12, s.h - .035, 0);
      lens(box(.24, .1, .46), true, -.12, s.h + .065, -.33); lens(box(.24, .1, .46), false, -.12, s.h + .065, .33); glow(true, -.12, s.h + .12, -.33, 1.5); glow(false, -.12, s.h + .12, .33, 1.5);
      for (const t of [1, -1]) { const p = add(new T3.Mesh(new T3.PlaneGeometry(2.3, .26), m.band), -.05, .7, t * (s.wid / 2 + .012)); if (t < 0) p.rotation.y = Math.PI; }
      const f = add(new T3.Mesh(new T3.PlaneGeometry(.9, .34), m.tag), s.len / 2 - .62, .945, 0); f.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    } else {
      add(new T3.Mesh(shape([[cyl(.014, .014, .5, 6), '#c9c9cf', 0, .25, 0], [box(.3, .22, .15), WHITE, .18, -.36, .25], [box(.3, .22, .15), WHITE, .18, -.36, -.25], [box(.31, .05, .155), BLUE, .18, -.36, .25], [box(.31, .05, .155), BLUE, .18, -.36, -.25]]), m.paint), -.86, .98, 0);
      lens(cyl(.05, .05, .09, 10), true, -.86, 1.52, 0); lens(cyl(.05, .05, .09, 10), false, -.86, 1.43, 0); glow(true, -.86, 1.52, 0, .9); glow(false, -.86, 1.43, 0, .9);
      for (const t of [1, -1]) { const p = add(new T3.Mesh(new T3.PlaneGeometry(.28, .105), m.tag), -.68, .67, t * .33); if (t < 0) p.rotation.y = Math.PI; }
    }
    const pool = new T3.Mesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m.pool); pool.scale.set(11, 1, 11); pool.position.y = .05; pool.visible = false; pool.renderOrder = 3; v.g.add(pool); L.x.push(pool);
  }
  function lights(v, on) { const L = v.lamp; if (!L || L.on === on) return; L.on = on; for (const o of L.r) o.material = on ? M.red : M.redOff; for (const o of L.b) o.material = on ? M.blue : M.blueOff; for (const o of L.x) o.visible = on; }
  function addCop(kind, x, z, yaw, mode) {
    const v = { kind, x, z, yaw, y: groundY(x, z), v: 0, steer: 0, hp: 100, g: null, col: WHITE, cop: 1, mode: 'park', crew: 0, route: null, ri: 0, rt: 0, stuck: 0, rev: 0, tries: 0, drop: 0, age: 0 };
    v.g = V.spec(kind).build(WHITE); dress(v); surface.add(v.g); VEH.push(v); setMode(v, mode || 'park'); poseVehicle(v, 0); return v;
  }
  function setMode(v, m) { v.mode = m; const man = m === 'chase' || m === 'patrol' || m === 'leave'; v.crew = man ? (v.kind === 'car' ? 2 : 1) : m === 'block' ? 1 : 0; if (!!v.driver !== man) setDriver(v, man); lights(v, m === 'chase' || m === 'block'); v.siren = m === 'chase'; v.route = null; v.rt = 0; v.stuck = 0; v.rev = 0; if (!man) v.v = 0; }
  function dropCop(v) { const i = VEH.indexOf(v); if (i >= 0) VEH.splice(i, 1); v.g.removeFromParent(); for (const o of OFF) if (o.car === v) o.car = null; }
  /* the player takes a parked police vehicle: it becomes one of theirs, lights off */
  function adopt(v) { const i = VEH.indexOf(v); if (i >= 0) VEH.splice(i, 1); lights(v, false); v.siren = false; v.cop = 2; v.crew = 0; if (v.post) { v.post.gone = clock; v.post = null; } if (!RM.cars.includes(v)) RM.cars.push(v); }

  /* a place on a road between a and b metres from the player, out of sight if one can be found */
  function roadSpot(a, b, ahead, cx = RM.x, cz = RM.z) {
    let best = null, bs = 1e9; for (let i = 0; i < 9; i++) {
      const an = ahead === undefined ? R() * TAU : ahead + (R() - .5) * 1.2, d = a + R() * (b - a), n = gpsNearest(cx + Math.cos(an) * d, cz + Math.sin(an) * d); if (!n || n.d > 45 || !n.tx && !n.tz) continue;
      const dd = hyp(n.x - cx, n.z - cz); if (dd < a * .8 || dd > b * 1.3 || hyp(n.x - RM.x, n.z - RM.z) < 90 || FO.on(n.x, n.z) !== null || inRampFast(n.x, n.z)) continue; const vis = inView(n.x, n.z) && los(n.x, n.z, RM.x, RM.z), sc = (vis ? 500 : 0) + dd; if (sc < bs) { bs = sc; best = n; }
    } return best;
  }
  function spawnChaser() {
    /* a vehicle already standing near by sets off first */
    let v = VEH.filter(q => q.mode === 'park' && hyp(q.x - RM.x, q.z - RM.z) < 160).sort((a, b) => hyp(a.x - RM.x, a.z - RM.z) - hyp(b.x - RM.x, b.z - RM.z))[0]; if (v) { if (v.post) v.post.gone = clock; v.post = null; return setMode(v, 'chase'); }
    const cx = seen ? RM.x : lkp.x, cz = seen ? RM.z : lkp.z, n = roadSpot(120, 200, undefined, cx, cz); if (!n) return; let hx = n.tx, hz = n.tz; if (!n.one && (cx - n.x) * hx + (cz - n.z) * hz < 0) { hx = -hx; hz = -hz; } const o = Math.min(1.7, n.w / 4), bikes = VEH.filter(q => q.kind === 'bike' && q.mode === 'chase').length, cars = VEH.filter(q => q.kind === 'car' && q.mode === 'chase').length;
    v = addCop(cars > bikes ? 'bike' : 'car', n.x + hz * o, n.z - hx * o, Math.atan2(hz, hx), 'chase'); v.v = 8;
  }

  /* ---------- driving: along the roads (gpsRoute) until the target is in plain view, then straight at it ---------- */
  function plan(v, tx, tz) { v.rt = 1.2 + R() * .7; const e = v.route && v.route[v.route.length - 1]; if (e && hyp(e[0] - tx, e[1] - tz) < 18 && v.ri < v.route.length - 1) return; let r = null; try { r = gpsRoute(v.x, v.z, tx, tz); } catch (er) { } v.route = r && r.pts.length > 1 ? r.pts : null; v.ri = 1; }
  function follow(v, top) {
    const P = v.route; if (!P) return null; const look = 7 + Math.abs(v.v) * .55; while (v.ri < P.length - 1 && hyp(P[v.ri][0] - v.x, P[v.ri][1] - v.z) < look) v.ri++;
    const p = P[v.ri], q = P[v.ri - 1] || p, n = P[v.ri + 1]; let hx = p[0] - q[0], hz = p[1] - q[1]; const l = hyp(hx, hz) || 1; hx /= l; hz /= l; let vc = top; if (n) { const th = Math.abs(wrap(Math.atan2(n[1] - p[1], n[0] - p[0]) - Math.atan2(hz, hx))); if (th > .3) vc = lerp(11, 4.5, clamp((th - .3) / 1.2, 0, 1)); } else vc = 3;
    const d = hyp(p[0] - v.x, p[1] - v.z); return { x: p[0] + hz * 1.7, z: p[1] - hx * 1.7, top: Math.min(top, Math.sqrt(vc * vc + 2 * 4.5 * d)), end: !n && d < 9 };
  }
  function steer(v, ax, az, top, dt, O) {
    const S0 = V.spec(v.kind), c = Math.cos(v.yaw), s = Math.sin(v.yaw), a = wrap(Math.atan2(az - v.z, ax - v.x) - v.yaw); let st = clamp(a * 2, -1, 1), want = Math.min(top, lerp(top, 5, Math.min(1, Math.abs(a) / 1.1))), gas = 0, hand = false;
    /* something in the way: go round it, on the right where there is room */
    for (const o of O) { if (o.own === v) continue; const dx = o.x - v.x, dz = o.z - v.z, g = dx * c + dz * s, la = dz * c - dx * s; if (g < 1 || g > 9 + Math.abs(v.v) * .9 || Math.abs(la) > S0.wid / 2 + 1.5) continue; const mine = o.own === RM.veh && v.mode === 'chase'; if (mine) continue; st = clamp(st + (la > 0 ? -1 : 1) * clamp(1.4 - g * .08, .3, 1), -1, 1); want = Math.min(want, Math.max(3.5, (o.v || 0) * (o.tx * c + o.tz * s) + 2 + g * .5)); }
    if (v.rev > 0) { v.rev -= dt; gas = -1; st = -v.revS; } else { gas = v.v < want - .4 ? 1 : v.v > want + 1.5 ? -1 : 0; if (top <= 0) { gas = 0; hand = true; } }
    const x0 = v.x, z0 = v.z; driveVehicle(v, { gas, steer: st, hand }, dt, 'road'); collide(v, O); v.y = lerp(v.y, groundY(v.x, v.z, v.y), 1 - Math.exp(-dt * 12)); v.pitch = lerp(v.pitch || 0, FO.pitch(v.x, v.z, v.y, Math.cos(v.yaw), Math.sin(v.yaw)), 1 - Math.exp(-dt * 9));
    /* stuck: back off and try again */
    if (top > 2 && v.rev <= 0 && hyp(v.x - x0, v.z - z0) < .6 * dt) { if ((v.stuck += dt) > 1.6) { v.stuck = 0; v.rev = 1.3; v.revS = (R() < .5 ? -1 : 1); v.tries++; v.route = null; } } else if (Math.abs(v.v) > 3) { v.stuck = 0; if (Math.abs(v.v) > 7) v.tries = 0; }
  }
  /* walls, and other vehicles: the police vehicle is the one that gives way, except against the player's */
  function collide(v, O) {
    const S0 = V.spec(v.kind), Rr = S0.wid / 2, n = Math.max(2, Math.round(S0.len / S0.wid)), c = Math.cos(v.yaw), s = Math.sin(v.yaw); let hx = 0, hz = 0;
    for (let i = 0; i < n; i++) {
      const l = lerp(-S0.len / 2 + Rr, S0.len / 2 - Rr, i / (n - 1)), px = v.x + c * l, pz = v.z + s * l, q = pushOut(px, pz, Rr, foot(px, pz, v.y)); let ex = q.x - px, ez = q.z - pz;
      for (const o of O) { if (o.own === v || Math.abs(o.x - px) > 12 || Math.abs(o.z - pz) > 12) continue; const m = pushCar(px + ex, pz + ez, Rr, o); if (!m) continue; const me = o.own && o.own === RM.veh; if (me) ram(v, o.own, m); const k = me ? .5 : 1; ex += m.nx * m.d * k; ez += m.nz * m.d * k; if (o.c && Math.abs(v.v) > 2) o.c.stun = Math.max(o.c.stun || 0, .7); }
      if (ex || ez) { v.x += ex; v.z += ez; const L = hyp(ex, ez); hx += ex / L; hz += ez / L; if (i === 0 || i === n - 1) v.yaw += clamp((ez * c - ex * s) / (S0.len * .5) * (i ? 1 : -1), -.06, .06) * .6; }
    }
    if (hx || hz) { const L = hyp(hx, hz) || 1, k = (c * hx + s * hz) / L * v.v; if (k < 0) v.v *= Math.max(0, 1 - Math.abs(k / (v.v || 1)) * 1.1); }
  }
  /* a police vehicle drives into the player's: a shove, a bit of a spin, some damage */
  function ram(v, p, m) {
    if (cool.rammed > clock) return; const c = Math.cos(v.yaw), s = Math.sin(v.yaw), pc = Math.cos(p.yaw), ps = Math.sin(p.yaw), rel = hyp(c * v.v - pc * p.v, s * v.v - ps * p.v), into = -(c * m.nx + s * m.nz) * v.v; if (rel < 2.5 || into < 1.5) return; cool.rammed = clock + .7;
    const al = c * pc + s * ps, side = (v.x - p.x) * -ps + (v.z - p.z) * pc; p.v += (v.v * al - p.v) * .3; p.yaw += clamp(-Math.sign(side) * (1 - Math.abs(al)) * rel * .012, -.12, .12); p.hp = Math.max(0, p.hp - Math.min(8, rel * .5)); v.v *= .65; RM.shake = Math.max(RM.shake || 0, .22); ROAM.fire('crash', p, Math.min(8, rel * .6));
  }
  function driveCop(v, dt, O) {
    const dx = RM.x - v.x, dz = RM.z - v.z, d = hyp(dx, dz), top = V.spec(v.kind).top; v.age += dt;
    if (v.mode === 'park' || v.mode === 'block') {
      /* the player drove into it */
      if (v.hitT === RM.t && RM.veh) struck(v); return;
    }
    if (v.hitT === RM.t && RM.veh) struck(v);
    if (v.mode === 'chase') {
      if (!stars) { setMode(v, 'leave'); return; } if (d > (seen ? 340 : 520) || v.tries > 3 && d > 70) return dropCop(v);
      const tx = seen || d < 25 ? RM.x : lkp.x, tz = seen || d < 25 ? RM.z : lkp.z, td = hyp(tx - v.x, tz - v.z), pv = RM.veh ? RM.veh.v : 0, slow = !RM.veh || Math.abs(pv) < 2; if ((v.lt = (v.lt || 0) - dt) < 0) { v.lt = .3; v.direct = td < 48 && los(v.x, v.z, tx, tz); }
      let ax = tx, az = tz, vm = top * RULE.pace[stars] * (v.kind === 'bike' ? 1.05 : 1);
      if (v.direct) { if (seen && RM.veh) { ax += Math.cos(RM.veh.yaw) * pv * .4; az += Math.sin(RM.veh.yaw) * pv * .4; } if (seen && slow) vm = td < 7 ? 0 : Math.min(vm, 3 + td * .6); else if (!seen && td < 10) vm = 0; else if (seen) vm = Math.min(vm, Math.abs(pv) + 4 + td * .5); }
      else { if ((v.rt -= dt) < 0) plan(v, tx, tz); const f = follow(v, vm); if (f) { ax = f.x; az = f.z; vm = f.top; } else vm = Math.min(vm, 9); }
      steer(v, ax, az, vm, dt, O);
      /* stopped beside a player on foot or standing still: an officer gets out */
      if (seen && slow && d < 11 && Math.abs(v.v) < 1.5 && v.crew > 1 && clock > v.drop) { v.drop = clock + 6; const c = Math.cos(v.yaw), s = Math.sin(v.yaw), sd = dz * c - dx * s > 0 ? 1 : -1, p = pushOut(v.x - s * sd * 1.5, v.z + c * sd * 1.5, .3); if (!p.hit && addOfficer({ dyn: 1, x: p.x, z: p.z, yaw: Math.atan2(dz, dx), car: v })) v.crew--; }
      return;
    }
    /* patrol, or going home after a chase */
    if (stars >= 2 && seen && d < 90) return setMode(v, 'chase'); if (d > (v.mode === 'leave' ? 190 : 300) || v.mode === 'leave' && d > 90 && !inView(v.x, v.z) || v.tries > 3) return dropCop(v);
    if (!v.route || v.ri >= v.route.length - 1 && hyp(v.route[v.ri][0] - v.x, v.route[v.ri][1] - v.z) < 12) { if ((v.rt -= dt) < 0) { const a = v.dest === undefined ? Math.atan2(dz, dx) + (R() - .5) : R() * TAU, n = gpsNearest(v.x + Math.cos(a) * 500, v.z + Math.sin(a) * 500); v.dest = 1; if (n) plan(v, n.x, n.z); v.rt = 2; } }
    const f = follow(v, 11); if (f) steer(v, f.x, f.z, f.top, dt, O); else steer(v, v.x + Math.cos(v.yaw) * 9, v.z + Math.sin(v.yaw) * 9, 0, dt, O);
  }
  /* was it the player who drove into the police vehicle (and not the other way round) */
  function struck(v) { const p = RM.veh, pv = p.pv === undefined ? p.v : p.pv, dx = v.x - p.x, dz = v.z - p.z, l = hyp(dx, dz) || 1; if (Math.abs(pv) > 3 && (Math.cos(p.yaw) * dx + Math.sin(p.yaw) * dz) / l * Math.sign(pv) > .3) { crime(RULE.heat.ram, 'You rammed a police vehicle', 2, 'ram'); v.hp = Math.max(0, v.hp - Math.abs(pv) * 2); } }

  /* ---------- officers on foot ---------- */
  function figure() {
    let f = FIG.find(q => !q.used); if (f) return f; if (FIG.length >= RULE.figures) return null;
    const def = typeof CHARS !== 'undefined' && CHARS.npc && CHARS.npc('h') ? CHARS.npc('h') : typeof POLICE !== 'undefined' ? { id: 'h', skin: [.8, .64, .54], cloth: [.8, .72, .58], model: POLICE } : typeof CHARS !== 'undefined' ? CHARS.get('a') : null, c = HERO.spawn(def);   /* the khaki inspector of police.js; chars.js lists the same figure for its own page */ c.t = R() * 3; surface.add(c.g); c.g.visible = false; f = { c, used: null }; FIG.push(f); return f;
  }
  function addOfficer(o) { const f = figure(); if (!f) return null; Object.assign(o, { y: groundY(o.x, o.z, 0), sp: 0, mode: 'stand', t: R() * 4, fall: null, fig: f, hx: o.x, hz: o.z, hyaw: o.yaw, side: 0, sideT: 0, lazy: 0, told: 0 }); f.used = o; f.c.g.visible = true; OFF.push(o); return o; }
  function dropOfficer(o) { const i = OFF.indexOf(o); if (i >= 0) OFF.splice(i, 1); o.fig.used = null; o.fig.c.g.visible = false; if (o.slot) o.slot.off = null; if (o.car && VEH.includes(o.car)) o.car.crew++; }
  /* walk or run towards a point, round walls and vehicles */
  function walk(o, tx, tz, sp, dt, O) {
    const dx = tx - o.x, dz = tz - o.z, d = hyp(dx, dz); if (d < .25) { o.sp = lerp(o.sp, 0, 1 - Math.exp(-dt * 8)); return true; } let ux = dx / d, uz = dz / d; if (o.sideT > 0) { o.sideT -= dt; const k = o.side; [ux, uz] = [ux * .35 - uz * k, uz * .35 + ux * k]; const l = hyp(ux, uz); ux /= l; uz /= l; }
    o.sp += clamp(sp - o.sp, -14 * dt, 9 * dt); const st = Math.min(d, o.sp * dt), x0 = o.x, z0 = o.z; let x = o.x + ux * st, z = o.z + uz * st; for (const e of O) { if (Math.abs(e.x - x) > 9 || Math.abs(e.z - z) > 9) continue; const m = pushCar(x, z, .28, e); if (m) { x += m.nx * m.d; z += m.nz * m.d; } }
    const q = pushOut(x, z, .3, 0); o.x = q.x; o.z = q.z; const mv = hyp(o.x - x0, o.z - z0); if (mv > .001) o.yaw += wrap(Math.atan2(o.z - z0, o.x - x0) - o.yaw) * (1 - Math.exp(-dt * 11));
    if (mv < st * .35) { if ((o.lazy += dt) > .5) { o.lazy = 0; o.side = o.side && R() < .7 ? o.side : R() < .5 ? -1 : 1; o.sideT = .9 + R() * .6; } } else o.lazy = 0; return false;
  }
  const face = (o, a, dt, k = 4) => { o.yaw += wrap(a - o.yaw) * (1 - Math.exp(-dt * k)); };
  function officer(o, dt, O) {
    const dx = RM.x - o.x, dz = RM.z - o.z, d = hyp(dx, dz), v = RM.veh, pv = v ? Math.abs(v.v) : RM.speed;
    if (o.fall) { const f = o.fall; f.t += dt; if (f.t < .35) { const q = pushOut(o.x + f.dx * f.d * dt / .35, o.z + f.dz * f.d * dt / .35, .3, 0); o.x = q.x; o.z = q.z; } o.sp = 0; if (f.t > f.up + .7) o.fall = null; return; }
    /* the player's vehicle against the officer */
    if (v) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), S0 = V.spec(v.kind), dir = v.v < 0 ? -1 : 1, al = -(dx * c + dz * s), la = -(dz * c - dx * s); if (Math.abs(al) < S0.len / 2 + .32 && Math.abs(la) < S0.wid / 2 + .32 && Math.abs(v.y - o.y) < 2) { if (pv > 2.6) { o.fall = { t: 0, dx: c * dir, dz: s * dir, d: Math.min(3.5, .6 + pv * .22), up: 3 + R() * 1.5 }; v.v *= .93; RM.shake = Math.max(RM.shake || 0, .15); snd('thud', Math.min(.8, .3 + pv * .04)); crime(RULE.heat.officer, 'You ran down a police officer', 2, 'officer'); return; } const k = (la >= 0 ? 1 : -1) * (S0.wid / 2 + .34 - Math.abs(la)); o.x += -s * k; o.z += c * k; } }
    const hot = stars > 0, tx = seen ? RM.x : lkp.x, tz = seen ? RM.z : lkp.z, td = hyp(tx - o.x, tz - o.z);
    if (hot && td < (o.dyn ? 140 : 85)) {
      if (o.mode !== 'chase') { o.mode = 'chase'; if (d < 60 && whistleT < clock) { whistleT = clock + 5; note(2850, 0, .1, .05, 'square'); note(3050, .12, .28, .05, 'square'); } }
      const can = !v || pv < 7 || d < 16;
      if (seen && !can) { o.sp = lerp(o.sp, 0, 1 - Math.exp(-dt * 6)); face(o, Math.atan2(dz, dx), dt); }                      // too fast to catch on foot: watch, and call it in
      else if (seen) { if (d > (v ? 1.2 : .95)) walk(o, RM.x, RM.z, RULE.run[stars], dt, O); else { o.sp = lerp(o.sp, 0, 1 - Math.exp(-dt * 10)); face(o, Math.atan2(dz, dx), dt, 9); } }
      else if (td > 4) walk(o, tx, tz, Math.min(3.4, RULE.run[stars]), dt, O);
      else { o.sp = lerp(o.sp, 0, 1 - Math.exp(-dt * 6)); o.yaw += dt * Math.sin(clock * .7 + o.t) * 1.6; }                      // reached the place the player was last seen: look about
    } else if (o.mode === 'chase' || o.mode === 'back') {
      o.mode = 'back'; const h = o.car && VEH.includes(o.car) ? o.car : null, bx = h ? h.x : o.hx, bz = h ? h.z : o.hz, near = hyp(bx - o.x, bz - o.z); if (o.dyn && (near < 2.6 || d > 75 && !inView(o.x, o.z) || d > 130)) return dropOfficer(o);
      if (walk(o, bx, bz, 1.7, dt, O) || near < .4) { o.mode = 'stand'; o.t = 2 + R() * 5; }
    } else if (o.beat) {
      /* a short beat: to the far end, a pause, and back */
      if (o.mode === 'stand') { o.sp = lerp(o.sp, 0, 1 - Math.exp(-dt * 8)); if (d < 14) face(o, Math.atan2(dz, dx), dt, 3); if ((o.t -= dt) < 0) { o.mode = 'beat'; o.to = !o.to; } }
      else { const e = o.to ? o.beat : [o.hx, o.hz]; if (walk(o, e[0], e[1], 1.25, dt, O) || o.sideT > 0 && hyp(e[0] - o.x, e[1] - o.z) < 2) { o.mode = 'stand'; o.t = 3 + R() * 7; } }
    } else { o.sp = lerp(o.sp, 0, 1 - Math.exp(-dt * 8)); face(o, d < 22 ? Math.atan2(dz, dx) : o.hyaw + Math.sin(clock * .23 + o.t) * .7, dt, 2.5); }
  }
  const QY = new T3.Quaternion(), QT = new T3.Quaternion(), UP = new T3.Vector3(0, 1, 0), AX = new T3.Vector3();
  function poseOfficer(o, dt) {
    o.y = lerp(o.y, groundY(o.x, o.z, 0), 1 - Math.exp(-dt * 14)); const g = o.fig.c.g, f = o.fall; let lift = 0; QY.setFromAxisAngle(UP, -o.yaw);
    if (f) { const a = f.t < .35 ? f.t / .35 : f.t > f.up ? Math.max(0, 1 - (f.t - f.up) / .7) : 1, e = a * a * (3 - 2 * a) * 1.5; QT.setFromAxisAngle(AX.set(-f.dz, 0, f.dx).normalize(), -e); QY.premultiply(QT); lift = e * .09; }
    g.position.set(o.x, o.y + lift, o.z); g.quaternion.copy(QY); const far = hyp(o.x - RM.x, o.z - RM.z) > 95 && !o.dyn; if (!far || (o.skip = !o.skip)) HERO.poseOther(o.fig.c, o.sp, false, far ? dt * 2 : dt);
  }
  /* where officers stand on main roads: the same on every visit (180 m cells, seeded) */
  function cell(ci, cj) {
    const key = ci + ',' + cj; if (CELLS.has(key)) return CELLS.get(key); const r = rnd(ci * 83492791 ^ cj * 19349663 ^ 0x51ed), out = []; CELLS.set(key, out); if (r() > .75) return out;
    const n = gpsNearest((ci + .15 + r() * .7) * 180, (cj + .15 + r() * .7) * 180); if (!n || n.d > 80 || n.w < 7 || !n.tx && !n.tz) return out; const sd = r() < .5 ? 1 : -1, many = n.w >= 12 && r() < .55 ? 2 : 1, beat = r() < .5, len = (10 + r() * 14) * (r() < .5 ? 1 : -1);
    for (const side of [sd, -sd]) { const nx = -n.tz * side, nz = n.tx * side; for (let d = n.w / 2 + .9; d < n.w / 2 + 4; d += .5) { const x = n.x + nx * d, z = n.z + nz * d; if (!free(x, z)) continue; for (let i = 0; i < many; i++) { const X = x + n.tx * i * 1.5, Z = z + n.tz * i * 1.5; if (i && !free(X, Z)) continue; const s = { id: key + ':' + i, x: X, z: Z, yaw: Math.atan2(-nz, -nx), beat: null }; if (beat && !i) { const bx = x + n.tx * len, bz = z + n.tz * len; if (free(bx, bz) && free((x + bx) / 2, (z + bz) / 2)) s.beat = [bx, bz]; } out.push(s); } return out; } }
    return out;
  }
  const free = (x, z) => !onRoad(x, z, .35) && !pushOut(x, z, .5, 0).hit && FO.on(x, z) === null && !inRampFast(x, z) && lineD(x, z) > 3 && !DOORS.some(d => (d.x - x) ** 2 + (d.z - z) ** 2 < 36);
  function staff() {
    const ci = Math.floor(RM.x / 180), cj = Math.floor(RM.z / 180), want = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) want.push(...cell(ci + i, cj + j)); for (const p of POSTS) if (p.on) want.push(...p.slots);
    for (const s of want) s.d = hyp(s.x - RM.x, s.z - RM.z); want.sort((a, b) => a.d - b.d);
    for (const o of OFF.slice()) { const d = hyp(o.x - RM.x, o.z - RM.z); if (d > (o.mode === 'chase' && seen ? 190 : 150)) dropOfficer(o); }   /* a figure is only worth keeping near the player */
    for (const s of want) { if (s.d > 125 || OFF.length >= RULE.figures) break; if (s.off) continue; const o = addOfficer({ slot: s, x: s.x, z: s.z, yaw: s.yaw, beat: s.beat }); if (!o) break; s.off = o; }
  }

  /* ---------- barricades and roadblocks ---------- */
  let barGeo = null;
  function addBar(x, z, yaw) {
    const m = mats(); barGeo = barGeo || shape([[box(.05, 1.05, .05), '#e8c21a', 0, .525, -.7], [box(.05, 1.05, .05), '#e8c21a', 0, .525, .7], [box(.04, .05, 1.4), '#e8c21a', 0, .4, 0], [box(.5, .04, .05), '#3a3a3c', 0, .02, -.7], [box(.5, .04, .05), '#3a3a3c', 0, .02, .7], [box(.03, .36, 1.4), '#e8c21a', 0, .82, 0]]);
    const g = new T3.Group(), f = new T3.Mesh(barGeo, m.paint); f.castShadow = true; g.add(f); for (const t of [1, -1]) { const p = new T3.Mesh(new T3.PlaneGeometry(1.36, .34), m.stop); p.position.set(t * .018, .82, 0); p.rotation.y = t * Math.PI / 2; g.add(p); }
    const b = { x, z, y: groundY(x, z, 0), yaw, st: 0, g, vx: 0, vz: 0, vy: 0, h: 0, tilt: 0, td: 1, t: 0 }; g.position.set(x, b.y, z); g.rotation.y = -yaw; surface.add(g); BARS.push(b); return b;   /* the board faces along yaw; it is long across */
  }
  function bars(dt) {
    const v = RM.veh; for (const b of BARS) {
      if (b.st === 0 && v && Math.abs(v.v) > 4) { const S0 = V.spec(v.kind), c = Math.cos(v.yaw), s = Math.sin(v.yaw), dir = Math.sign(v.v), fx = v.x + c * dir * (S0.len / 2 - S0.wid / 2), fz = v.z + s * dir * (S0.len / 2 - S0.wid / 2); if (hyp(b.x - fx, b.z - fz) < S0.wid / 2 + .85 + Math.abs(v.v) * .06) { b.st = 1; b.t = 0; b.vx = c * v.v * (.8 + R() * .3) + (R() - .5) * 2; b.vz = s * v.v * (.8 + R() * .3) + (R() - .5) * 2; b.vy = 2.5 + Math.abs(v.v) * .15; b.td = (c * dir * Math.cos(b.yaw) + s * dir * Math.sin(b.yaw)) >= 0 ? 1 : -1; b.spin = (R() - .5) * 6; v.v *= .9; RM.shake = Math.max(RM.shake || 0, .15); snd('metal', Math.min(.8, .3 + Math.abs(v.v) * .04)); crime(RULE.heat.bar, 'You broke through a police barricade', 0, 'bar'); } }
      if (b.st !== 1) continue; b.t += dt; b.vy -= 9.8 * dt; b.h += b.vy * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.tilt = Math.min(Math.PI / 2, b.tilt + dt * 7); b.yaw += b.spin * dt; const q = pushOut(b.x, b.z, .4, 0); b.x = q.x; b.z = q.z;
      if (b.h <= 0) { b.h = 0; if (b.vy < -2) snd('metal', .25); b.vy = b.vy < -1.5 ? -b.vy * .3 : 0; const f = Math.exp(-dt * 6); b.vx *= f; b.vz *= f; b.spin *= f; if (hyp(b.vx, b.vz) < .3 && !b.vy && b.tilt >= 1.57) b.st = 2; }
      b.g.position.set(b.x, b.y + b.h + Math.sin(b.tilt) * .03, b.z); b.g.rotation.set(0, -b.yaw, -b.tilt * b.td, 'YXZ');
    }
  }
  function dropBar(b) { const i = BARS.indexOf(b); if (i >= 0) BARS.splice(i, 1); b.g.removeFromParent(); }
  /* two cars across the road ahead of the player, barricades at the kerbs, the gap between the cars left open at three stars */
  function roadblock() {
    const v = RM.veh; if (!v || Math.abs(v.v) < 6 || BLOCKS.length >= (stars > 4 ? 2 : 1)) return false; const n = roadSpot(130 + Math.abs(v.v) * 3, 210 + Math.abs(v.v) * 3, v.yaw); if (!n || n.w < 6) return false;
    const al = Math.abs(n.tx * Math.cos(v.yaw) + n.tz * Math.sin(v.yaw)), nd = (x, z) => { const q = gpsNearest(x, z); return q ? q.d : 99; }; if (al < .6 || BLOCKS.some(b => hyp(b.x - n.x, b.z - n.z) < 120) || nd(n.x + n.tx * 14, n.z + n.tz * 14) > 8 || nd(n.x - n.tx * 14, n.z - n.tz * 14) > 8) return false;
    const nx = -n.tz, nz = n.tx, yaw = Math.atan2(n.tz, n.tx), B = { x: n.x, z: n.z, tx: n.tx, tz: n.tz, cars: [], bars: [], offs: [], t: 0 }, two = n.w >= 9.5, offs = two ? [-n.w / 4, n.w / 4] : [0];
    for (const o of offs) { const c = addCop('car', n.x + nx * o, n.z + nz * o, yaw + Math.PI / 2 * (o > 0 ? -1 : 1), 'block'); c.blk = B; B.cars.push(c); }
    const edge = two ? n.w / 4 + 2.26 : 2.26; for (const sd of [-1, 1]) { const room = n.w / 2 - edge; if (room > .9) B.bars.push(addBar(n.x + nx * sd * (edge + room / 2), n.z + nz * sd * (edge + room / 2), yaw)); }
    if (two && stars > 3) B.bars.push(addBar(n.x, n.z, yaw));
    for (const sd of [-1, 1]) { const x = n.x + nx * sd * (n.w / 2 + 1.2), z = n.z + nz * sd * (n.w / 2 + 1.2); if (free(x, z)) { const o = addOfficer({ dyn: 1, x, z, yaw: Math.atan2(RM.z - z, RM.x - x) }); if (o) B.offs.push(o); } }
    BLOCKS.push(B); return true;
  }
  function blocks(dt) {
    for (const B of BLOCKS.slice()) { B.t += dt; const d = hyp(B.x - RM.x, B.z - RM.z); if (d > 300 || (stars < 3 || B.t > 70) && d > 110 && !(inView(B.x, B.z) && d < 220)) {
      BLOCKS.splice(BLOCKS.indexOf(B), 1); for (const c of B.cars) if (VEH.includes(c) && c.mode === 'block') dropCop(c); for (const b of B.bars) dropBar(b); for (const o of B.offs) if (OFF.includes(o) && o.mode !== 'chase') dropOfficer(o); continue; }
      /* the player got past: the cars join the chase */
      if (stars >= 2 && seen && B.t > 3 && d > 25 && d < 120 && RM.veh && (RM.x - B.x) * Math.cos(RM.veh.yaw) + (RM.z - B.z) * Math.sin(RM.veh.yaw) > 20) for (const c of B.cars) if (c.mode === 'block' && VEH.filter(q => q.mode === 'chase').length < RULE.cars[stars] + 1) { c.blk = null; setMode(c, 'chase'); }
    }
  }

  /* ---------- police posts. src 0: the place is from OpenStreetMap (amenity=police), 1: guessed ---------- */
  const POST = [
    ['Hazratganj', 'हज़रतगंज', 1599, -1906, 0], ['Charbagh', 'चारबाग़', -560, -236, 1], ['Chowk', 'चौक', -2097, -3965, 0], ['Kaiserbagh', 'क़ैसरबाग़', 348, -2550, 1],
    ['Alambagh', 'आलमबाग़', -2034, 411, 0], ['Mahanagar', 'महानगर', 2854, -4777, 0], ['Gomti Nagar', 'गोमती नगर', 6395, -2716, 0], ['Polytechnic', 'पॉलिटेक्निक', 6479, -4778, 0]];
  /* the nearest stretch of roadside with room for the booth and two parked vehicles */
  function site(x0, z0) {
    const ok = (X, Z, tx, tz, nx, nz, a, b) => { if ((X + 553) ** 2 + (Z + 182) ** 2 < 1600 || onRoad(X, Z, 2.6) || lineD(X, Z) < 7 || inRampFast(X, Z) || FO.on(X, Z) !== null || DOORS.some(d => (d.x - X) ** 2 + (d.z - Z) ** 2 < 196)) return false; for (let u = -a; u <= a; u += 1.5) for (const w of [-b, 0, b]) { const x = X + tx * u + nx * w, z = Z + tz * u + nz * w; if (pushOut(x, z, .7, 0).hit || onRoad(x, z, .2)) return false; } return true; };
    for (const full of [1, 0]) for (let r = 0; r < 260; r += 7) for (let i = 0; i < (r ? 14 : 1); i++) { const a = i / 14 * TAU, e = roadNear(x0 + Math.cos(a) * r, z0 + Math.sin(a) * r, 22); if (!e || e.w < 6) continue; const sd = e.side, o = e.w / 2 + 3.4, X = e.x - e.tz * sd * o, Z = e.z + e.tx * sd * o, nx = e.tz * sd, nz = -e.tx * sd; if (ok(X, Z, e.tx, e.tz, nx, nz, full ? 8.5 : 2.4, 1.6)) return { x: X, z: Z, nx, nz, full, w: e.w }; }
    return null;
  }
  function buildPost(p, i) {
    const [en, hi, x0, z0, src] = p, s = site(x0, z0); if (!s) return null; const { x, z, nx, nz } = s, yaw = Math.atan2(-nx, nz), tx = Math.cos(yaw), tz = Math.sin(yaw), W = (u, w) => [x + tx * u + nx * w, z + tz * u + nz * w], m = mats(), cream = '#e9e2cf';
    const g = new T3.Group(), geo = shape([[box(2.6, .12, 2.2), '#8d8a84', 0, .06, 0], [box(2.6, 2.3, .1), cream, 0, 1.27, -1.05], [box(.1, 2.3, 2.2), cream, -1.25, 1.27, 0], [box(.1, 2.3, 2.2), cream, 1.25, 1.27, 0], [box(1.5, 1, .1), cream, -.5, .62, 1.05], [box(.1, 2.3, .1), cream, .25, 1.27, 1.05],
      [box(2.62, .26, .12), RED, 0, .51, -1.05], [box(2.62, .26, .12), BLUE, 0, .25, -1.05], [box(.12, .26, 2.22), RED, -1.25, .51, 0], [box(.12, .26, 2.22), BLUE, -1.25, .25, 0], [box(.12, .26, 2.22), RED, 1.25, .51, 0], [box(.12, .26, 2.22), BLUE, 1.25, .25, 0], [box(1.52, .26, .12), RED, -.5, .51, 1.05], [box(1.52, .26, .12), BLUE, -.5, .25, 1.05],
      [box(3.1, .1, 2.9), BLUE, 0, 2.47, .15], [box(3, .06, 2.8), '#d9d4c6', 0, 2.39, .15], [box(1.1, .06, .55), '#6b4a2c', -.5, .98, .55], [box(.06, .86, .5), '#6b4a2c', -1, .55, .55], [box(.06, .86, .5), '#6b4a2c', 0, .55, .55], [box(.4, .45, .4), '#2f3a55', -.5, .34, -.2], [box(.4, .5, .06), '#2f3a55', -.5, .8, -.4],
      [box(.08, .5, .08), '#c9c9cf', -1.3, 2.77, 1.44], [box(.08, .5, .08), '#c9c9cf', 1.3, 2.77, 1.44]]);
    const hut = new T3.Mesh(geo, m.paint); hut.castShadow = hut.receiveShadow = true; g.add(hut);
    const sign = canvas(1024, 256, c => { c.fillStyle = RED; c.fillRect(0, 0, 1024, 128); c.fillStyle = BLUE; c.fillRect(0, 128, 1024, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 84px ${FONT}`; c.fillText('पुलिस सहायता केन्द्र · ' + hi, 512, 66, 900); c.font = `800 56px ${FONT}`; c.fillText('POLICE ASSISTANCE BOOTH · ' + en.toUpperCase(), 512, 194, 900); });
    const sm = new T3.MeshLambertMaterial({ map: sign }); for (const t of [1, -1]) { const b = new T3.Mesh(new T3.PlaneGeometry(2.8, .7), sm); b.position.set(0, 2.95, 1.5 + t * .012); if (t < 0) b.rotation.y = Math.PI; g.add(b); }
    const lamp = new T3.Mesh(box(.22, .14, .22), m.blueOff); lamp.position.set(0, 2.59, .15); g.add(lamp);
    g.position.set(x, groundY(x, z, 0), z); g.rotation.y = -yaw; group.add(g); solidBox(x, z, tx, tz, 1.3, 1.1, 2.6);
    const slots = [[1.95, 1.75], [-.5, 2.05]].map(([u, w], k) => { const q = W(u, w); return { id: 'post' + i + ':' + k, x: q[0], z: q[1], yaw: Math.atan2(nz, nx), beat: null }; }).filter(q => !pushOut(q.x, q.z, .4, 0).hit);
    const park = s.full ? [['car', ...W(5.6, .1), yaw], ['bike', ...W(-3.1, .3), yaw + 1.2]] : [['bike', ...W(-2.3, .5), yaw + 1.2]], at = W(-.4, 2.9), to = W(-.4, 9);
    const P = { i, en, hi, src, x, z, g, slots, park, veh: [], on: false, gone: -1e9, at, to }; return P;
  }
  function posts() {
    for (const p of POSTS) { const d = hyp(p.x - RM.x, p.z - RM.z), on = d < 330, mk = d < 450 || !!GPS.open; p.g.visible = d < 700; if (mk !== GPS.marks.has('pp' + p.i)) { if (mk) gpsMark('pp' + p.i, p.x, p.z, 'police', 'Police post, ' + p.en); else gpsMark('pp' + p.i, null); }   /* far posts only on the big map, or they would crowd the rim of the small one */ if (on && !p.on) { if (clock - p.gone > 240) for (const [k, x, z, yaw] of p.park) if (!others().some(o => hyp(o.x - x, o.z - z) < 2.6)) { const v = addCop(k, x, z, yaw, 'park'); v.post = p; p.veh.push(v); } } else if (!on && p.on && d > 400) { for (const v of p.veh) if (v.post === p && v.mode === 'park') dropCop(v); p.veh = []; for (const s of p.slots) if (s.off && s.off.mode !== 'chase') dropOfficer(s.off); } if (on || d > 400) p.on = on; }
  }
  function build() {
    if (ready) return; ready = true; group = new T3.Group(); surface.add(group); PARKR.pbar = [.3, .75]; MASS.pbar = .3; POST.forEach((p, i) => { try { const P = buildPost(p, i); if (P) POSTS.push(P); else console.warn('police post: no room near', p[0]); } catch (e) { console.error(e); } });
  }

  /* ---------- busted ---------- */
  function busted(by) {
    if (bust) return; const fine = Math.min(Math.max(0, Math.floor(RM.money)), RULE.fine(stars)), p = POSTS.slice().sort((a, b) => hyp(a.x - RM.x, a.z - RM.z) - hyp(b.x - RM.x, b.z - RM.z))[0]; bust = { t: 0, fine, p, moved: false, stars };
    for (const f of [392, 330, 262]) note(f, f === 392 ? 0 : f === 330 ? .16 : .32, .3, .09, 'sawtooth'); const e = $('copBust'); e.querySelector('i').textContent = p ? `Fine ₹${fine} · Police post, ${p.en}` : `Fine ₹${fine}`; e.hidden = false; requestAnimationFrame(() => e.classList.add('on')); siren(0, true);
  }
  function bustTick(dt) {
    const b = bust; b.t += dt; RM.keys = {}; if (RM.veh) RM.veh.v *= Math.exp(-dt * 6);
    if (!b.moved && b.t > 2.4) {
      b.moved = true; if (RM.veh) leaveVehicle(true); RM.money = Math.max(0, RM.money - b.fine); reset(); if (b.p) { placeAt(b.p.at[0], b.p.at[1], b.p.to[0], b.p.to[1]); try { cull(RM.x, RM.z, true); } catch (e) { } }
      stars = b.stars; heat = 0; hideT = 0; seen = false; level(0); ROAM.fire('busted', b.fine, b.p ? b.p.en : '');
    }
    if (b.t > 3.6) { $('copBust').classList.remove('on'); if (b.t > 4.2) { $('copBust').hidden = true; bust = null; toast(b.fine ? `You paid a fine of ₹${b.fine}.` : 'You had no money for the fine. Let off with a warning.'); } }
  }
  /* an officer on foot has reached the player, or a police vehicle has them boxed in */
  function arresting(dt) {
    if (!stars || !seen) { arrest = 0; return; } const v = RM.veh, pv = v ? Math.abs(v.v) : RM.speed, S0 = v && V.spec(v.kind); let need = 0;
    for (const o of OFF) { if (o.fall || o.mode !== 'chase') continue; const d = hyp(o.x - RM.x, o.z - RM.z); if (!v && d < 1.35) need = RULE.bustFoot; else if (v && pv < 2 && d < S0.len / 2 + 1.3) need = RULE.bustCar; if (need) break; }
    if (!need && stars >= 2 && pv < 1.5) for (const c of VEH) if (c.mode === 'chase' && Math.abs(c.v) < 2 && hyp(c.x - RM.x, c.z - RM.z) < (v ? S0.len / 2 : .4) + V.spec(c.kind).len / 2 + 1.6) { need = RULE.bustByCar; break; }
    if (!need) { arrest = Math.max(0, arrest - dt * 2); return; } arrest += dt; if (arrest >= need) { arrest = 0; busted(); }
  }
  /* everything that came out for a chase goes away at once (a new start, the metro, an arrest) */
  function reset() { for (const v of VEH.slice()) if (v.mode !== 'park') dropCop(v); for (const o of OFF.slice()) if (o.dyn) dropOfficer(o); else { o.mode = 'stand'; o.x = o.hx; o.z = o.hz; o.fall = null; } for (const b of BARS.slice()) dropBar(b); BLOCKS.length = 0; arrest = 0; spawnT = 2; blockT = 6; }

  /* ---------- the siren: two notes in turn, from the nearest vehicle that has it on ---------- */
  let SI = null;
  function siren(g, now) {
    if (!S.on || !S.c || S.c.state !== 'running') return; const c = S.c, t = c.currentTime;
    if (!SI) { if (g <= 0) return; const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = .9; a.gain.value = 0; o.connect(f); o2.connect(f); f.connect(a).connect(S.m); o.start(); o2.start(); SI = { o, o2, a }; }
    const hi = clock * 1.15 % 1 < .5, f = hi ? 960 : 720; SI.o.frequency.setTargetAtTime(f, t, .025); SI.o2.frequency.setTargetAtTime(f * 1.005, t, .025);
    SI.a.gain.cancelScheduledValues(t); SI.a.gain.setTargetAtTime(g, t, now ? .02 : .08); SI.a.gain.setTargetAtTime(0, t + .3, .12);      // falls silent by itself when the game stops calling (pause, menu)
  }

  /* ---------- on screen: the stars, a line under them, the busted card ---------- */
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#copHud{position:fixed;top:17px;right:212px;z-index:5;display:none;pointer-events:none;font-family:Mukta,"Segoe UI",sans-serif;transition:opacity .5s}
body.street #copHud{display:block}#copHud[hidden]{display:none!important}#copHud.off{opacity:0}
#copHud{padding:2px 14px 5px;border-radius:22px;background:#14110fc7;box-shadow:inset 0 0 0 1px #f2c14e66;min-width:150px;text-align:center}#copStars{display:inline-flex;gap:3px}
#copStars b{font:400 24px/1 "Segoe UI Symbol","Noto Sans Symbols2",sans-serif;color:#ffffff2e;transition:color .25s,transform .25s}#copStars b.on{color:#f2c14e;text-shadow:0 0 10px #f2c14eaa}
#copHud.lost #copStars b.on{animation:copBlink .9s steps(2,start) infinite}#copHud.new #copStars b.on{transform:scale(1.25)}
#copMsg{font-size:11.5px;line-height:13px;font-weight:700;letter-spacing:.2px;color:#fff;white-space:nowrap}
@keyframes copBlink{50%{color:#ffffff59;text-shadow:none}}
#copBust{position:fixed;inset:0;z-index:7;display:grid;place-content:center;justify-items:center;gap:2px;pointer-events:none;background:radial-gradient(circle,#30080ad9 0,#0b0304f2 75%);opacity:0;transition:opacity .5s;font-family:Mukta,"Segoe UI",sans-serif;color:#fff;text-align:center}
#copBust.on{opacity:1}#copBust[hidden]{display:none}#copBust b{font:800 clamp(52px,11vw,120px)/1 Mukta,"Segoe UI",sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 0 30px #c8281e}
#copBust u{text-decoration:none;font:400 clamp(26px,5vw,46px)/1.2 "Yatra One",Mukta,"Nirmala UI",sans-serif;color:#f2c14e}#copBust i{font-style:normal;font-size:clamp(16px,2.6vw,22px);margin-top:14px;opacity:.92}
@media(max-width:800px),(max-height:480px){#copHud{top:134px;right:auto;left:50%;transform:translateX(-50%)}#copStars b{font-size:20px}#copMsg{font-size:11px}}
@media(prefers-reduced-motion:reduce){#copHud.lost #copStars b.on{animation:none;opacity:.6}}` }));
  const hudEl = Object.assign(document.createElement('div'), { id: 'copHud', hidden: true, innerHTML: '<div id="copStars" role="img"></div><div id="copMsg" role="status"></div>' }), bustEl = Object.assign(document.createElement('div'), { id: 'copBust', hidden: true, innerHTML: '<b>BUSTED</b><u>पकड़े गए</u><i></i>' });
  document.body.append(hudEl, bustEl); for (let i = 0; i < 5; i++) hudEl.firstChild.append(Object.assign(document.createElement('b'), { textContent: '★' }));
  let shown = -1, shownMsg = null, shownLost = null;
  function draw() {
    const lost = stars > 0 && !seen, m = !stars ? '' : arrest > .15 ? 'Stop! You are being arrested' : seen ? 'The police can see you' : RM.metro ? 'Lost in the crowd' : 'Out of sight. Stay hidden';
    if (stars !== shown) { shown = stars; [...hudEl.firstChild.children].forEach((b, i) => b.classList.toggle('on', i < stars)); hudEl.firstChild.setAttribute('aria-label', `Wanted level ${stars} of 5`); if (stars) { hudEl.hidden = false; hudEl.classList.remove('off'); } else { hudEl.classList.add('off'); setTimeout(() => { if (!stars) hudEl.hidden = true; }, 600); } }
    if (m !== shownMsg) { shownMsg = m; hudEl.lastChild.textContent = m; } if (lost !== shownLost) { shownLost = lost; hudEl.classList.toggle('lost', lost); } hudEl.classList.toggle('new', flashT > 0);
  }
  /* the small map: police posts, police on the move, and the circle they search while the player is out of sight */
  const icon0 = gpsIcon;
  gpsIcon = function (x, a, b, kind, r) {
    if (kind === 'police') { x.fillStyle = BLUE; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r * .9, b - r * .6); x.lineTo(a + r * .8, b + r * .3); x.lineTo(a, b + r); x.lineTo(a - r * .8, b + r * .3); x.lineTo(a - r * .9, b - r * .6); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU - Math.PI / 2, l = r * (i % 2 ? .2 : .5); x.lineTo(a + Math.cos(q) * l, b + Math.sin(q) * l); } x.fill(); return; }
    if (kind === 'cop') { const red = clock * 3 % 1 < .5; x.fillStyle = red ? '#ff3b30' : '#3b6bff'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, r * .62, 0, TAU); x.fill(); x.stroke(); return; }
    return icon0(x, a, b, kind, r);
  };
  const mini0 = gpsMini; let k0 = 0, last = 0;
  gpsMini = function () {
    mini0(); const now = performance.now(), c = $('mini'); if (now - last < 30 || !c.clientWidth || typeof GPS !== 'undefined' && GPS.open) return; const dt = Math.min(.2, (now - last) / 1000); last = now;
    const w = c.clientWidth, Rr = w / 2, r = Rr - 10, v = RM.veh, want = w / (v ? clamp(300 + Math.abs(v.v || 0) * 15, 300, 680) : 230); k0 = k0 ? lerp(k0, want, 1 - Math.exp(-dt * 1.5)) : want; if (!stars || seen || bust) return;
    const x = c.getContext('2d'), a = -RM.yaw - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), px = Rr + ((lkp.x - RM.x) * ca - (lkp.z - RM.z) * sa) * k0, py = Rr + r * .22 + ((lkp.x - RM.x) * sa + (lkp.z - RM.z) * ca) * k0, red = clock * 2 % 1 < .5;
    x.save(); x.beginPath(); x.arc(Rr, Rr, r - 5, 0, TAU); x.clip(); x.beginPath(); x.arc(px, py, RULE.circle(stars) * k0, 0, TAU); x.fillStyle = red ? '#ff3b3033' : '#3b6bff33'; x.fill(); x.strokeStyle = red ? '#ff3b30cc' : '#3b6bffcc'; x.lineWidth = 2; x.setLineDash([6, 5]); x.stroke(); x.restore();
  };
  function marking() {
    const now = new Set(); if (stars) { VEH.forEach(v => { if (v.mode === 'chase' || v.mode === 'block') { v.mk = v.mk || 'cop' + (marking.n = (marking.n || 0) + 1); now.add(v.mk); gpsMark(v.mk, v.x, v.z, 'cop', 'Police'); } }); OFF.forEach(o => { if (o.mode === 'chase') { o.mk = o.mk || 'cop' + (marking.n = (marking.n || 0) + 1); now.add(o.mk); gpsMark(o.mk, o.x, o.z, 'cop', 'Police'); } }); }
    for (const k of marks) if (!now.has(k)) { gpsMark(k, null); marks.delete(k); } for (const k of now) marks.add(k);
  }

  /* ---------- one frame ---------- */
  function tick(dt) {
    clock += dt; if (bust) return bustTick(dt); if (!ready) return; flash(); if (flashT > 0) flashT -= dt;
    if ((postT -= dt) < 0) { postT = .7; posts(); } if ((staffT -= dt) < 0) { staffT = .4; staff(); }
    const O = others(); for (const o of OFF.slice()) officer(o, dt, O); for (const o of OFF) poseOfficer(o, dt);
    for (const v of VEH.slice()) driveCop(v, dt, O); for (const v of VEH) { poseVehicle(v, dt); if (v.mode !== 'park') HOLD.push({ x: v.x, z: v.z, y: v.y, r: V.spec(v.kind).len / 2 }); }
    bars(dt); blocks(dt); if ((seeT -= dt) < 0) { seeT = .2; look(); } cooling(dt); arresting(dt);
    /* the chase: vehicles from two stars, roadblocks from three; a patrol passes when all is quiet */
    const ch = VEH.filter(v => v.mode === 'chase').length; if (stars >= 2 && ch < RULE.cars[stars] && (spawnT -= dt) < 0) { spawnT = stars > 3 ? 2.5 : 4; spawnChaser(); }
    if (stars >= 3 && (blockT -= dt) < 0) blockT = roadblock() ? RULE.block[stars] : 3;
    if (!stars && (patrolT -= dt) < 0) { patrolT = 30 + R() * 30; if (!VEH.some(v => v.mode === 'patrol')) { const n = roadSpot(170, 230); if (n) { let hx = n.tx, hz = n.tz; if (!n.one && (RM.x - n.x) * hx + (RM.z - n.z) * hz < 0) { hx = -hx; hz = -hz; } const o = Math.min(1.7, n.w / 4); addCop(R() < .6 ? 'car' : 'bike', n.x + hz * o, n.z - hx * o, Math.atan2(hz, hx), 'patrol').v = 7; } } }
    let g = 0; for (const v of VEH) if (v.siren) g = Math.max(g, .1 / (1 + hyp(v.x - RM.x, v.z - RM.z) / 38)); if (g > .004) siren(g); if ((markT -= dt) < 0) { markT = .25; marking(); }
  }
  ROAM.on('start', () => { try { build(); } catch (e) { console.error(e); } for (const v of VEH.slice()) dropCop(v); for (const o of OFF.slice()) dropOfficer(o); for (const b of BARS.slice()) dropBar(b); BLOCKS.length = 0; for (const p of POSTS) { p.on = false; p.veh = []; p.gone = -1e9; } if (group) group.visible = true; stars = heat = 0; shown = -1; seen = false; bust = null; arrest = 0; clock = 0; patrolT = 10; postT = staffT = 0; k0 = 0; for (const k in cool) delete cool[k]; bustEl.hidden = true; bustEl.classList.remove('on'); hudEl.hidden = true; draw(); });
  ROAM.on('stop', () => { for (const v of VEH.slice()) dropCop(v); for (const o of OFF.slice()) dropOfficer(o); for (const b of BARS.slice()) dropBar(b); BLOCKS.length = 0; if (group) group.visible = false; stars = heat = 0; bust = null; hudEl.hidden = true; bustEl.hidden = true; marking(); });
  ROAM.on('tick', dt => { try { tick(dt); } catch (e) { if (!tick.err) { tick.err = 1; console.error(e); } } });
  ROAM.on('hud', () => { if (roaming()) draw(); });
  ROAM.on('hit', () => crime(RULE.heat.person, 'You knocked someone down', 0, 'person'));
  ROAM.on('spill', () => crime(RULE.heat.rider, 'You knocked a rider off', 0, 'rider'));
  ROAM.on('bump', (c, rel) => { if (rel > 3.2 && witness()) crime(RULE.heat.bump, 'You hit a vehicle in front of the police', 0, 'bump'); });
  ROAM.on('enter', () => { if (stars && !seen) { hideT += RULE.swap; disguise = true; } });
  ROAM.on('key', k => { if (!DBG && !window.TESTING) return false; if (k === 'k') { crime(RULE.need[Math.min(5, stars + 1)] - heat, 'Test', Math.min(5, stars + 1), 'dbg' + clock); return true; } if (k === 'l') { clear(); return true; } return false; });
  /* in a station or a train the street does not tick: the clock for the stars runs here, and whoever was chasing goes home */
  setInterval(() => { if (!RM.on || !RM.metro || RM.paused) return; if (VEH.some(v => v.mode !== 'park') || OFF.some(o => o.dyn)) reset(); if (stars) { seen = false; cooling(.5); } }, 500);

  /* solid to the player: police vehicles (they can be shoved, and a parked one can be taken) and standing barricades */
  { const o0 = others; others = function (skip) { const o = o0(skip); for (const v of VEH) if (v !== skip && Math.abs(v.y - RM.y) < 2.5 && (v.x - RM.x) ** 2 + (v.z - RM.z) ** 2 < 3600) o.push({ own: v, y: v.y, k: v.kind, x: v.x, z: v.z, tx: Math.cos(v.yaw), tz: Math.sin(v.yaw), v: v.v }); for (const b of BARS) if (b.st === 0 && (b.x - RM.x) ** 2 + (b.z - RM.z) ** 2 < 3600) o.push({ bar: b, y: b.y, k: 'pbar', x: b.x, z: b.z, tx: Math.cos(b.yaw), tz: Math.sin(b.yaw), v: 0 }); return o; };
    const t0 = takeVehicle; takeVehicle = function (o) { const c = o && o.own && o.own.cop === 1 ? o.own : null, jack = !!(o && o.c); if (c && c.mode !== 'park') { toast('The officers are not giving you this one.'); return; } if (c) adopt(c); const r = t0(o); if (c) crime(RULE.heat.steal, 'You took a police vehicle', 2, 'steal'); else if (jack) crime(RULE.heat.carjack, "You took someone's vehicle", 0, 'carjack'); return r; }; }

  const API = { off: false, RULE, POST, posts: POSTS, officers: OFF, vehicles: VEH, blocks: BLOCKS, bars: BARS, cells: CELLS, cell, crime, clear, set: n => { n = clamp(n | 0, 0, 5); heat = RULE.need[n]; lkp.x = RM.x; lkp.z = RM.z; hideT = 0; level(n); }, get stars() { return stars; }, get heat() { return heat; }, get seen() { return seen; }, get hide() { return hideT; }, get busted() { return !!bust; }, lkp, bust: () => busted(), roadblock, spawn: spawnChaser, addCop }; return API;
})();
