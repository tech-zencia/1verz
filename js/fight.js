/* Fighting on foot. 1 punches, 2 kicks; pressing again during a move chains the next one (punch, hook, punch ... / kick, roundhouse).
   The move plays while standing, walking or running. At the moment the fist or foot lands, whatever is within reach in front is hit:
   - people on the footpath stagger and run off, and fall after a second hit or a kick (crash.js gets them up again); others nearby scatter
   - police officers fall, which is a serious crime (cops.js)
   - street things (cones, pots, crates, bins: crash.js props) are knocked away; riders are kicked off two-wheelers; cars only sound
   Some men hit back: the man you punched (or one standing near) leaves the crowd as a figure of his own, runs at you and throws punches until he is
   knocked out, you are, or you get away; then he walks back to his place. Police officers chasing you on foot swing at you too.
   You have 100 health (the bar under the buttons, shown while it matters); it comes back after a few quiet seconds. At 0 you are knocked out:
   a doctor's fee, a few seconds on the ground, then up again. Hold Q to block, which takes most of a blow.
   Friends in a room see the moves (net.js) and can hit each other: the blow goes through the server, which checks the reach and sets the damage. FIGHT.attack('punch' | 'kick') · FIGHT.MOVES · FIGHT.hp · FIGHT.brawlers · FIGHT.hurt(n) */
'use strict';
const FIGHT = (() => {
  const R = Math.random, hyp = Math.hypot;
  /* rate = how much faster than the recorded movement, at = part of the move where it lands, reach in metres, arc = half angle (cos), force = speed given to things, dmg = of a person's 2 */
  const MOVES = {
    punch: { rate: 1.6, at: .36, reach: 1.25, arc: .35, force: 4, dmg: 1, many: 1, next: 'hook', snd: 'soft' },
    hook: { rate: 2.1, at: .4, reach: 1.3, arc: .2, force: 5.5, dmg: 1, many: 1, next: 'punch', snd: 'thud' },
    kick: { rate: 1.6, at: .42, reach: 1.6, arc: .3, force: 7.5, dmg: 2, many: 1, next: 'roundhouse', snd: 'thud' },
    roundhouse: { rate: 2, at: .5, reach: 1.75, arc: -.1, force: 9, dmg: 2, many: 3, next: 'kick', snd: 'thud' } };
  const RULE = { hp: 100, punch: 10, hook: 15, cop: 12, block: .25, regenAfter: 6, regen: 6, fee: 100, ko: 4.5, max: 3, back: .6, join: .2, foe: 3 };
  let cur = null, queued = '', last = '', lastT = -9, stance = 0, told = false, hp = RULE.hp, hurtT = -99, koT = 0, blocking = false, bar = null, veil = null; const BR = [], MODELS = {};
  const len = n => { const c = ANIM.clips[n]; return c ? (c.n - 1) / c.fps : 1; }, snd = (n, g) => { try { if (typeof CRASH !== 'undefined') CRASH.SND.play(n, g, 0); } catch (e) { } };
  const can = () => typeof roaming === 'function' && roaming() && !RM.paused && !RM.veh && !RM.air && !RM.metro && !(typeof RIDE !== 'undefined' && RIDE.out) && typeof HERO.play === 'function';
  function start(name) { const M = MOVES[name]; if (!HERO.play(name, { walk: true, rate: M.rate, fade: .08, then: () => { stance = 2.2; HERO.play('fightIdle', { loop: true, fade: .2 }); } })) return false; cur = { name, M, t: 0, hitAt: len(name) * M.at / M.rate, L: len(name) / M.rate, done: false }; last = name; snd('soft', .12); return true; }
  function attack(kind) {
    if (!can() || koT > 0 || (typeof EMOTE !== 'undefined' && EMOTE.on)) return false; blocking = false; if (!told) { told = true; if (typeof toast === 'function') toast('1 punch · 2 kick · press again for a combo · hold Q to block'); }
    const chain = RM.t - lastT < 1.6 && MOVES[last] && (kind === 'punch') === (last === 'punch' || last === 'hook') ? MOVES[last].next : kind;
    if (cur && cur.t < cur.L * .72) { queued = kind; return true; } lastT = RM.t; return start(chain);
  }
  const front = (x, z, M) => { const dx = x - RM.x, dz = z - RM.z, d = hyp(dx, dz); if (d > M.reach + .35) return -1; if (d < .25) return d; return (dx * Math.cos(RM.face) + dz * Math.sin(RM.face)) / d >= M.arc ? d : -1; };
  function land(M) {
    const fx = Math.cos(RM.face), fz = Math.sin(RM.face), T = [], y = RM.y || 0; let hits = 0;
    if (typeof traffic !== 'undefined' && traffic && traffic.c) for (const p of traffic.c.list) { if (!p.r || p.fall || Math.abs((p.r.y || 0) - y) > 1.6) continue; const d = front(p.x, p.z, M); if (d >= 0) T.push({ d, p, k: 'person' }); }
    if (typeof COPS !== 'undefined') for (const o of COPS.officers) { if (o.fall || Math.abs((o.y || 0) - y) > 1.6) continue; const d = front(o.x, o.z, M); if (d >= 0) T.push({ d, p: o, k: 'cop' }); }
    if (typeof CRASH !== 'undefined') for (const p of CRASH.props) { if (p.gone || p.st === 1) continue; const d = front(p.x, p.z, { reach: M.reach + (p.K.r || .3), arc: M.arc }); if (d >= 0) T.push({ d: d - (p.K.r || .3), p, k: 'prop' }); }
    if (typeof traffic !== 'undefined' && traffic && traffic.kinds) for (const K of traffic.kinds) for (const c of K.a) { if (!c.r || c.stun > 0 || Math.abs(c.x - RM.x) > 5 || Math.abs(c.z - RM.z) > 5 || Math.abs((c.y || 0) - y) > 1.6) continue; const S0 = V.spec(K.k), d = front(c.x, c.z, { reach: M.reach + S0.wid / 2, arc: M.arc }); if (d >= 0) T.push({ d: d - S0.wid / 2, p: c, k: K.k === 'bike' ? 'rider' : 'car', kind: K.k }); }
    for (const v of RM.cars || []) { if (v === RM.veh) continue; const S0 = V.spec(v.kind), d = front(v.x, v.z, { reach: M.reach + S0.wid / 2, arc: M.arc }); if (d >= 0) T.push({ d: d - S0.wid / 2, p: v, k: 'parked' }); }
    for (const b of BR) { if (b.state !== 'fight') continue; const d = front(b.x, b.z, M); if (d >= 0) T.push({ d, p: b, k: 'brawler' }); }
    if (typeof NET !== 'undefined' && NET.me.on) for (const q of NET.peers.values()) { if (!q.shown || !q.hero || !q.hero.g.visible || q.act === 'knocked' || Math.abs(q.y - y) > 1.6) continue; const d = front(q.x, q.z, M); if (d >= 0) T.push({ d, p: q, k: 'friend' }); }
    T.sort((a, b) => a.d - b.d);
    for (const t of T.slice(0, M.many)) {
      const p = t.p; hits++;
      if (t.k === 'person') {
        p.hp = (p.hp === undefined ? 2 : p.hp) - M.dmg;
        if (p.hp <= 0) { p.hp = undefined; p.fall = { t: 0, dx: fx, dz: fz, d: .5 + M.force * .14, up: 3 + R() * 2.5, rest: p.rest }; p.rest = true; p.run = 0; ROAM.fire('hit', p, M.force); }
        else if (!/kurti|saree/.test(p.kind) && R() < RULE.back && brawl(p)) { }
        else { p.run = 2.4 + R(); p.rx = fx * 2.8; p.rz = fz * 2.8; if (typeof COPS !== 'undefined') COPS.crime(COPS.RULE.heat.bump, 'You hit someone', 0, 'punch'); }
        snd(M.snd, .55); snd('soft', .4);
      } else if (t.k === 'friend') { snd(M.snd, .55); snd('soft', .4); NET.hit(p.id, Object.keys(MOVES).find(k => MOVES[k] === M));
      } else if (t.k === 'brawler') {
        p.hp -= M.dmg; snd(M.snd, .55); const q = typeof pushOut === 'function' ? pushOut(p.x + fx * .35, p.z + fz * .35, .3, p.y) : { x: p.x + fx * .35, z: p.z + fz * .35 }; p.x = q.x; p.z = q.z; p.atk = null; p.cd = Math.max(p.cd, .7);
        if (p.hp <= 0) { p.state = 'down'; p.t = 0; p.sp = 0; HERO.playOther(p.c, 'knocked', { hold: true, rate: 1.3, walk: true, fade: .1 }); ROAM.fire('hit', p.p, M.force); } else HERO.playOther(p.c, 'hit', { rate: 1.9, walk: true, fade: .06 });
      } else if (t.k === 'cop') { p.fall = { t: 0, dx: fx, dz: fz, d: .5 + M.force * .12, up: 3 + R() * 1.5 }; COPS.crime(COPS.RULE.heat.officer, 'You hit a police officer', 2, 'officer'); snd('thud', .6); }
      else if (t.k === 'prop') CRASH.knock(p, fx * M.force, fz * M.force, fx, fz, 0);
      else if (t.k === 'rider' && M.dmg > 1) { const side = (RM.x - p.x) * -p.tz * p.dir + (RM.z - p.z) * p.tx * p.dir > 0 ? -1 : 1; p.fall = { t: 0, side }; p.stun = 4.2 + R() * 2.2; p.safe = RM.t + p.stun + 3; snd('metal', .5); snd('thud', .4); ROAM.fire('spill', p, M.force); }
      else if (t.k === 'rider' || t.k === 'car') { p.stun = .9; p.safe = RM.t + 3; snd(t.k === 'car' ? 'metal' : 'plastic', .4); if (t.kind !== 'erick' && t.kind !== 'tonga' && typeof vehicleHorn === 'function') vehicleHorn({ kind: t.kind }); ROAM.fire('bump', p, 2); }
      else { snd('metal', .45); snd('thud', .3); if (p.hp !== undefined && M.dmg > 1) p.hp = Math.max(0, p.hp - 1); }
    }
    if (hits) { RM.shake = Math.max(RM.shake || 0, .1 + M.dmg * .04); scatter(); }
  }
  /* people close by get out of the way */
  function scatter() { if (typeof traffic === 'undefined' || !traffic || !traffic.c) return; for (const p of traffic.c.list) { if (!p.r || p.fall || p.run > 0 || p.brawl) continue; const dx = p.x - RM.x, dz = p.z - RM.z, d = hyp(dx, dz); if (d > 9 || d < .01) continue; if (d < 6 && !/kurti|saree/.test(p.kind) && R() < RULE.join && brawl(p)) continue; p.run = 1.2 + R() * 1.2; p.rx = dx / d * 2.4; p.rz = dz / d * 2.4; } }
  /* ---------- the ones who hit back ---------- */
  const QY = typeof T3 !== 'undefined' ? new T3.Quaternion() : null, UP = typeof T3 !== 'undefined' ? new T3.Vector3(0, 1, 0) : null;
  function model(k) { if (MODELS[k] !== undefined) return MODELS[k]; const D = typeof CROWD !== 'undefined' && CROWD.data(k); return MODELS[k] = D ? Object.assign({}, D, D.lod ? D.lod[0] : {}) : null; }
  function hookCrowd() { if (typeof CROWD === 'undefined' || CROWD.fightHook) return; CROWD.fightHook = true; const add = CROWD.add; CROWD.add = function (p, M, dt) { if (p.brawl) return; return add.call(this, p, M, dt); }; }
  function brawl(p) {
    if (BR.length >= RULE.max || p.brawl || p.fall || koT > 0) return false; const m = model(p.kind); if (!m) return false; hookCrowd(); let c; try { c = HERO.spawn({ model: m, one: [p.colA.r, p.colA.g, p.colA.b], two: [p.colB.r, p.colB.g, p.colB.b], skinV: p.hair }); } catch (e) { console.error(e); return false; }
    c.g.scale.setScalar(p.scale || 1); surface.add(c.g); const b = { p, c, x: p.x, z: p.z, y: (p.r && p.r.y) || RM.y || 0, yaw: Math.atan2(RM.z - p.z, RM.x - p.x), sp: 0, hp: RULE.foe, cd: .5 + R() * .6, atk: null, state: 'fight', t: 0, rest: p.rest };
    p.brawl = b; p.rest = true; p.run = 0; p.hp = undefined; BR.push(b); return true;
  }
  function drop(b) { const i = BR.indexOf(b); if (i >= 0) BR.splice(i, 1); b.c.g.removeFromParent(); b.p.brawl = null; b.p.rest = b.rest; b.p.safe = 3; }
  function step(b, tx, tz, v, dt) { const dx = tx - b.x, dz = tz - b.z, d = hyp(dx, dz) || 1, q = typeof pushOut === 'function' ? pushOut(b.x + dx / d * v * dt, b.z + dz / d * v * dt, .3, b.y) : { x: b.x + dx / d * v * dt, z: b.z + dz / d * v * dt }; b.x = q.x; b.z = q.z; b.sp = v; turn(b, Math.atan2(dz, dx), dt); }
  function turn(b, a, dt) { let e = a - b.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); b.yaw += e * Math.min(1, dt * 9); }
  function fighters(dt) {
    for (const b of BR.slice()) {
      const dx = RM.x - b.x, dz = RM.z - b.z, d = hyp(dx, dz); b.t += dt;
      if (b.state === 'fight') {
        if (RM.veh || RM.metro || d > 30 || b.t > 45 || koT > 0) { b.state = 'back'; b.t = 0; b.atk = null; HERO.playOther(b.c, ''); }
        else if (b.atk) { const A = b.atk; A.t += dt; b.sp = 0; turn(b, Math.atan2(dz, dx), dt); if (!A.done && A.t >= A.hitAt) { A.done = true; if (d < 1.6) hurt(RULE[A.name], b.x, b.z); else snd('soft', .1); } if (A.t >= A.L) b.atk = null; }
        else if (d > 1.15) step(b, RM.x, RM.z, Math.min(3.4, 1.2 + d), dt);
        else { b.sp = 0; turn(b, Math.atan2(dz, dx), dt); b.cd -= dt; if (b.cd <= 0) { const name = R() < .65 ? 'punch' : 'hook', M = MOVES[name], rate = 1.5; HERO.playOther(b.c, name, { rate, walk: true, fade: .08 }); b.atk = { name, t: 0, hitAt: len(name) * M.at / rate, L: len(name) / rate, done: false }; b.cd = .9 + R() * 1.1; } }
      } else if (b.state === 'down') { b.sp = 0; if (b.t > 4.2 && !b.up) { b.up = true; HERO.playOther(b.c, 'getUp', { rate: 1.3, walk: true }); } if (b.t > 4.2 + len('getUp') / 1.3) { b.state = 'back'; b.t = 0; HERO.playOther(b.c, ''); } }
      else { if (hyp(b.p.x - b.x, b.p.z - b.z) < .6 || b.t > 14) { drop(b); continue; } step(b, b.p.x, b.p.z, 2.3, dt); }
      if (typeof groundY === 'function') b.y = groundY(b.x, b.z, b.y); const g = b.c.g; g.position.set(b.x, b.y, b.z); g.quaternion.copy(QY.setFromAxisAngle(UP, -b.yaw)); HERO.poseOther(b.c, b.sp, false, dt);
    }
    /* officers on foot who have caught up swing as well */
    if (typeof COPS !== 'undefined' && !RM.veh && koT <= 0 && !COPS.busted) for (const o of COPS.officers) { if (o.fall || o.mode !== 'chase' || !o.fig) continue; const d = hyp(o.x - RM.x, o.z - RM.z); if (o.swing) { o.swing -= dt; if (o.swing <= 0) { o.swing = 0; if (d < 1.7) hurt(RULE.cop, o.x, o.z); } } else if (d < 1.5) { o.fcd = (o.fcd === undefined ? .6 : o.fcd) - dt; if (o.fcd <= 0) { o.fcd = 1.5 + R(); if (HERO.playOther(o.fig.c, 'punch', { rate: 1.5, walk: true, fade: .08 })) o.swing = len('punch') * MOVES.punch.at / 1.5; } } }
  }
  /* ---------- the player's health ---------- */
  function ui() {
    if (!bar) { bar = document.createElement('div'); bar.id = 'hpBar'; bar.style.cssText = 'position:fixed;left:14px;top:62px;z-index:6;width:150px;height:12px;border-radius:7px;background:rgba(20,22,26,.72);border:2px solid rgba(255,255,255,.75);overflow:hidden;display:none;pointer-events:none'; bar.setAttribute('role', 'img'); const i = document.createElement('i'); i.style.cssText = 'display:block;height:100%;width:100%;background:#4cc76a;transition:width .15s'; bar.append(i); document.body.append(bar);
      veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at center,rgba(150,0,0,0) 45%,rgba(150,0,0,.6) 100%)'; document.body.append(veil); }
    const on = roaming() && (hp < RULE.hp - .5 || BR.length > 0 || koT > 0); bar.style.display = on ? 'block' : 'none'; if (on) { const nb = document.getElementById('netBox'), r = nb && !nb.hidden ? nb.getBoundingClientRect() : null; bar.style.top = (r && r.height ? r.bottom + 8 : 62) + 'px'; const k = Math.max(0, hp / RULE.hp); bar.firstChild.style.width = k * 100 + '%'; bar.firstChild.style.background = k > .5 ? '#4cc76a' : k > .25 ? '#f0b53a' : '#e0453a'; bar.setAttribute('aria-label', 'Health ' + Math.round(hp)); }
    veil.style.opacity = koT > 0 ? 1 : Math.max(0, 1 - (RM.t - hurtT) / .5) * .8; veil.style.background = koT > 0 ? 'rgba(0,0,0,.72)' : 'radial-gradient(ellipse at center,rgba(150,0,0,0) 45%,rgba(150,0,0,.6) 100%)';
  }
  function hurt(n, fx, fz) {
    if (koT > 0 || !can()) return; if (blocking) { n *= RULE.block; snd('soft', .5); } else { snd('thud', .6); if (!cur) HERO.play('hit', { rate: 2, walk: true, fade: .06 }); }
    hp -= n; hurtT = RM.t; RM.shake = Math.max(RM.shake || 0, blocking ? .06 : .18); if (hp <= 0) ko();
  }
  /* a friend in the room landed a blow (net.js); the server has checked the reach and set the damage */
  function struck(q, n) { if (!can() || koT > 0 || !(n > 0)) return; const dx = q.x - RM.x, dz = q.z - RM.z; if (hyp(dx, dz) > 5) return; free = true; try { hurt(n, q.x, q.z); } finally { free = false; } if (koT > 0 && typeof toast === 'function') toast(q.name + ' knocked you out.'); }
  let free = false;   /* a knock-out by a friend costs nothing */
  function ko() {
    hp = 0; koT = RULE.ko; cur = null; queued = ''; blocking = false; HERO.play('knocked', { hold: true, rate: 1.2, walk: true, fade: .1 }); const fee = free ? 0 : Math.min(RULE.fee, Math.max(0, Math.round(RM.money || 0)));
    if (fee) RM.money = Math.round(RM.money - fee); if (typeof toast === 'function') toast('Knocked out.' + (fee ? ' The doctor took ₹' + fee + '.' : '')); ROAM.fire('ko', fee);
  }
  if (typeof ROAM !== 'undefined') {
    ROAM.on('tick', dt => {
      fighters(dt);
      if (koT > 0) { koT -= dt; for (const k in RM.keys || {}) RM.keys[k] = 0; RM.speed = 0; if (koT <= 0) { koT = 0; hp = RULE.hp; hurtT = -99; HERO.play('getUp', { rate: 1.4 }); } }
      else if (hp < RULE.hp && RM.t - hurtT > RULE.regenAfter) hp = Math.min(RULE.hp, hp + dt * RULE.regen);
      if (blocking && (!can() || !(RM.keys || {}).q)) { blocking = false; if (HERO.act() === 'block') HERO.stop(); }
      ui();
      if (cur) { if (HERO.act() !== cur.name) { cur = null; queued = ''; } else { cur.t += dt; if (!cur.done && cur.t >= cur.hitAt) { cur.done = true; land(cur.M); } if (queued && cur.t >= cur.L * .72) { const k = queued, n = cur.M.next; queued = ''; lastT = RM.t; start((k === 'punch') === (cur.name === 'punch' || cur.name === 'hook') ? n : k); } else if (cur.t >= cur.L) cur = null; } }
      if (stance > 0 && !cur) { stance -= dt; if (stance <= 0 && HERO.act() === 'fightIdle') HERO.stop(); }
    });
    /* the fighters' pictures are loaded ahead, or the first one to step out would be black for a moment */
    ROAM.on('start', () => setTimeout(() => { try { for (const k in (typeof CROWD !== 'undefined' && CROWD.kinds) || {}) { if (/kurti|saree/.test(k) || MODELS[k] !== undefined) continue; const m = model(k); if (m) HERO.spawn({ model: m }); } } catch (e) { console.error(e); } }, 2500));
    ROAM.on('stop', () => { cur = null; queued = ''; stance = 0; for (const b of BR.slice()) drop(b); hp = RULE.hp; koT = 0; blocking = false; if (bar) { bar.style.display = 'none'; veil.style.opacity = 0; } });
  }
  addEventListener('keydown', e => { if (e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === '1') attack('punch'); else if (k === '2') attack('kick'); else if (k === 'q' && can() && koT <= 0 && !cur) { blocking = true; HERO.play('block', { hold: true, walk: true, fade: .1 }); } });
  return { MOVES, RULE, attack, hurt, struck, brawl, brawlers: BR, get busy() { return !!cur; }, get hp() { return hp; }, get ko() { return koT > 0; } };
})();
