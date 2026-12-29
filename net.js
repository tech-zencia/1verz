/* Playing together. With server.js running, players in the same room see each other walking, riding and driving.
   Open the game with ?room=new&name=Asha to make a room, or ?room=ABCDE&name=Ravi to join one; NET.join(room, name) does the same.
   Only the players are shared: traffic, people, trains, jobs and money stay each player's own.
   What is sent, ten times a second: [x, y, z, facing, speed, in the air, vehicle kind or '', vehicle yaw, vehicle speed, steering, colour, hidden,
   movement name, its number, its speed, 1 hold + 2 keeps going while walking]. The last four show a punch, a kick or an emote (fight.js, emote.js) to the others. */
'use strict';
const NET = (() => {
  const Q = new URLSearchParams(location.search), me = { on: false, id: 0, room: '', name: '', max: 8 }, peers = new Map(), DELAY = .16, FAR = 450, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  let act = { n: 0, rate: 1, f: 0 }, inOther = false, ws = null, want = null, tries = 0, idleAt = null, stopped = '', badge = null, markT = 0, timer = 0, sendTimer = 0;
  const say = m => { try { if (typeof toast === 'function') toast(m); } catch (e) { } }, now = () => performance.now() / 1000, turn = (a, b, u) => a + (((b - a + Math.PI) % 6.283185 + 6.283185) % 6.283185 - Math.PI) * u;

  /* ---------- the connection ---------- */
  function connect() {
    clearTimeout(timer); if (!want || ws || stopped) return; let s;
    try { s = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch (e) { return again(); }
    ws = s; let opened = false;
    s.onopen = () => { opened = true; s.send(JSON.stringify({ t: 'join', room: want.room, name: want.name, ch: want.ch, again: want.was ? 1 : 0 })); };
    s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } try { got(m); } catch (x) { console.error(x); } };
    s.onclose = () => { if (ws !== s) return; ws = null; const was = me.on; me.on = false; clearPeers(); show(); if (stopped || idleAt) return; if (!opened && ++tries >= 5) { stopped = 'Could not reach the game server.'; say(stopped); return show(); } if (was) say('Connection lost. Joining again.'); again(); };
    s.onerror = () => { };
  }
  const again = () => { clearTimeout(timer); timer = setTimeout(connect, Math.min(8000, 600 * 2 ** Math.min(tries, 4))); };
  function got(m) {
    if (m.t === 'hi') {
      tries = 0; me.on = true; me.id = m.id; me.room = m.room; me.name = m.name; me.max = m.max || 8; want.room = m.room; want.name = m.name; want.was = true;
      try { const u = new URL(location.href); u.searchParams.set('room', m.room); u.searchParams.delete('name'); history.replaceState(null, '', u); store.set('pname', m.name); } catch (e) { }
      for (const q of m.peers) { const p = add(q); if (q.p) p.snaps.push({ t: now(), p: q.p }); } say(m.peers.length ? 'Joined room ' + m.room + ' with ' + m.peers.map(q => q.name).join(', ') + '.' : 'Room ' + m.room + ' is open. Share the link to play together.'); show();
    } else if (m.t === 'join') { add(m); say(m.name + ' joined.'); show(); }
    else if (m.t === 'left') { const p = peers.get(m.id); if (p) { say(p.name + ' left.'); drop(p); } show(); }
    else if (m.t === 's') { const p = peers.get(m.id); if (p) { const S = p.snaps; S.push({ t: now(), p: m.p }); if (S.length > 24) S.shift(); } }
    else if (m.t === 'h') { const p = peers.get(m.id); if (p && typeof FIGHT !== 'undefined' && FIGHT.struck) FIGHT.struck(p, Math.min(25, +m.d || 0)); }
    else if (m.t === 'bye') { if (m.m === 'idle') { idleAt = roaming() ? [RM.x, RM.z] : [1e9, 0]; say('You were away, so you left the room. Move to join again.'); } else { stopped = m.m || 'The server closed the connection.'; say(stopped); } show(); }
  }
  function state() {
    const on = typeof roaming === 'function' && roaming(), v = on ? RM.veh : null;
    return on ? [r2(RM.x), r2(RM.y), r2(RM.z), r3(RM.face || 0), r2(RM.speed || 0), RM.air ? 1 : 0, v ? v.kind : '', v ? r3(v.yaw) : 0, v ? r2(v.v) : 0, v ? r3(v.steer || 0) : 0, v ? (v.col === undefined ? '' : v.col) : '', RM.metro ? 1 : 0, ...(v || !HERO.act ? ['', act.n, 1, 0] : [HERO.act().slice(0, 12), act.n, act.rate, act.f])] : [0, 0, 0, 0, 0, 0, '', 0, 0, 0, '', 1];
  }
  function tickSend() {
    if (idleAt) { if (roaming() && Math.hypot(RM.x - idleAt[0], RM.z - idleAt[1]) > 1.5) { idleAt = null; tries = 0; connect(); } return; }
    if (me.on && ws && ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(JSON.stringify({ t: 's', p: state() }));
  }

  /* ---------- the other players ---------- */
  function add(q) { let p = peers.get(q.id); if (!p) { p = { id: q.id, name: q.name, ch: q.ch, snaps: [], hero: null, veh: null, tag: null, x: 0, y: 0, z: 0, shown: false }; peers.set(q.id, p); } return p; }
  function drop(p) { if (p.hero) p.hero.g.removeFromParent(); if (p.veh) p.veh.g.removeFromParent(); if (p.tag) { p.tag.removeFromParent(); p.tag.material.map.dispose(); p.tag.material.dispose(); } try { gpsMark('net' + p.id, null); } catch (e) { } peers.delete(p.id); }
  const clearPeers = () => { for (const p of [...peers.values()]) drop(p); };
  function tag(p) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const x = c.getContext('2d'); x.font = '700 46px Mukta, "Segoe UI", sans-serif'; const w = Math.min(360, x.measureText(p.name).width + 44);
    x.fillStyle = '#101422cc'; x.beginPath(); x.roundRect((384 - w) / 2, 14, w, 68, 34); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.name, 192, 50, 330);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(1.9, .475, 1); s.renderOrder = 5; surface.add(s); return s;
  }
  function vehicle(p, kind, col) {
    if (p.veh && p.veh.kind === kind && p.veh.col === col) return p.veh; if (p.veh) p.veh.g.removeFromParent(); p.veh = null;
    const spec = typeof V !== 'undefined' && V.spec ? V.spec(kind) : VEHICLES[kind]; if (!spec) return null;
    const v = { kind, col, x: 0, y: 0, z: 0, yaw: 0, v: 0, steer: 0, hp: 100, g: null, net: p.id }; v.g = col === '' ? spec.build() : spec.build(col); surface.add(v.g); p.veh = v;
    try { setDriver(v, true); const P = v.g.userData.parts; if (P && P.man) P.man.forEach((m, i) => m.visible = i === 0); } catch (e) { }   /* the built-in driver figure; the full body is drawn only for the player's own seat */
    return v;
  }
  function sample(p, T) {
    const S = p.snaps; if (!S.length) return null; let i = S.length - 1; while (i > 0 && S[i - 1].t > T) i--; const b = S[i], a = S[i - 1];
    if (!a || T >= b.t || b.p[6] !== a.p[6] || Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) > 40) return T >= b.t || !a ? S[S.length - 1].p : b.p;   /* too far apart to slide between: a new place or a new vehicle */
    const u = (T - a.t) / (b.t - a.t), A = a.p, B = b.p, o = B.slice(); for (const k of [0, 1, 2, 4, 8, 9]) o[k] = A[k] + (B[k] - A[k]) * u; o[3] = turn(A[3], B[3], u); o[7] = turn(A[7], B[7], u); return o;
  }
  function frame(dt) {
    const T = now() - DELAY;
    for (const p of peers.values()) {
      const S = p.snaps, s = sample(p, T), fresh = S.length && now() - S[S.length - 1].t < 4, far = s ? Math.hypot(s[0] - RM.x, s[2] - RM.z) : 1e9, show = !!s && fresh && !s[11] && far < FAR;
      if (!show) { if (p.hero) p.hero.g.visible = false; if (p.veh) p.veh.g.visible = false; if (p.tag) p.tag.visible = false; p.shown = false; continue; }
      p.x = s[0]; p.y = s[1]; p.z = s[2]; p.shown = true; let top = 2.02;
      if (s[6]) {
        const v = vehicle(p, s[6], s[10]); if (p.hero) p.hero.g.visible = false;
        if (v) { v.x = s[0]; v.y = s[1]; v.z = s[2]; v.yaw = s[7]; v.v = s[8]; v.steer = s[9]; v.g.visible = true; try { poseVehicle(v, dt); } catch (e) { v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = -v.yaw; } top = Math.max((VEHICLES[s[6]] || {}).h || 1.5, 1.62) + .78; }
      } else {
        if (p.veh) p.veh.g.visible = false; if (!p.hero) { p.hero = HERO.spawn(typeof CHARS !== 'undefined' ? CHARS.get(p.ch) : null); surface.add(p.hero.g); }
        const g = p.hero.g; g.visible = true; g.position.set(s[0], s[1], s[2]); g.rotation.y = -s[3]; if (HERO.playOther && s.length > 13) { const nm = s[12] || ''; if (nm !== p.act || (nm && s[13] !== p.actN)) { p.act = nm; p.actN = s[13]; try { HERO.playOther(p.hero, nm, nm ? { rate: s[14] || 1, hold: !!(s[15] & 1), walk: !!(s[15] & 2), fade: .1, then: nm === 'sit' ? 'sitIdle' : undefined } : undefined); } catch (e) { } } }
        HERO.poseOther(p.hero, s[4], s[5], dt);
      }
      if (!p.tag) p.tag = tag(p); p.tag.visible = far < 70; p.tag.position.set(s[0], s[1] + top, s[2]);
    }
    if ((markT -= dt) < 0) { markT = .5; for (const p of peers.values()) try { if (p.shown) gpsMark('net' + p.id, p.x, p.z, 'car', p.name); else gpsMark('net' + p.id, null); } catch (e) { } }
  }
  const hideAll = () => { for (const p of peers.values()) { if (p.hero) p.hero.g.visible = false; if (p.veh) p.veh.g.visible = false; if (p.tag) p.tag.visible = false; p.shown = false; } };

  /* ---------- the small panel that says who is in the room ---------- */
  function show() {
    try { if (api.onchange) api.onchange(); } catch (e) { console.error(e); }
    if (!want) { if (badge) badge.hidden = true; return; }
    if (!badge) {
      document.head.append(Object.assign(document.createElement('style'), { textContent: '#netBox{position:fixed;left:14px;top:58px;z-index:6;display:none;max-width:210px;padding:7px 11px 8px;border-radius:12px;background:#101422b8;color:#fff;font:600 13px/1.35 Mukta,"Segoe UI",sans-serif;pointer-events:none;text-shadow:0 1px 2px #0008}body.street #netBox{display:block}#netBox[hidden]{display:none!important}#netBox b{font-weight:800;letter-spacing:.12em}#netBox i{display:block;font-style:normal;opacity:.82;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(max-width:800px){#netBox{top:96px;font-size:12px}}' }));
      badge = Object.assign(document.createElement('div'), { id: 'netBox' }); badge.setAttribute('role', 'status'); document.body.append(badge);
    }
    badge.hidden = false; badge.textContent = '';
    const line = (t, tagName = 'i') => badge.append(Object.assign(document.createElement(tagName), { textContent: t }));
    if (stopped) return line(stopped); if (idleAt) return line('Away. Move to join again.'); if (!me.on) return line('Joining the room...');
    line('ROOM ' + me.room, 'b'); line(me.name + ' (you)'); for (const p of peers.values()) line(p.name);
  }

  /* ---------- joining the game's own loop ---------- */
  function hook() {
    if (hook.done || typeof ROAM === 'undefined') return; hook.done = true;
    /* every movement the player starts gets a number, so the same one played twice is seen twice */
    try { if (HERO.play && HERO.playOther) { const p0 = HERO.play, o0 = HERO.playOther; HERO.playOther = function () { inOther = true; try { return o0.apply(this, arguments); } finally { inOther = false; } }; HERO.play = function (name, o) { const ok = p0.apply(this, arguments); if (ok && !inOther) act = { n: (act.n + 1) % 9999, rate: Math.round(((o && o.rate) || 1) * 100) / 100, f: (o && o.hold ? 1 : 0) + (o && o.walk ? 2 : 0) }; return ok; }; } } catch (e) { console.error(e); }
    ROAM.on('tick', dt => { if (peers.size) frame(dt); }); ROAM.on('stop', hideAll);
    /* another player's vehicle is solid, and it is theirs: it cannot be taken */
    try { const o0 = others; others = function (skip) { const o = o0(skip); for (const p of peers.values()) { const v = p.veh; if (v && p.shown && v.g.visible && Math.abs(v.y - RM.y) < 2.5) o.push({ net: v, y: v.y, k: v.kind, x: v.x, z: v.z, tx: Math.cos(v.yaw), tz: Math.sin(v.yaw), v: v.v }); } return o; }; const t0 = takeVehicle; takeVehicle = function (o) { if (o && o.net) return; return t0(o); }; } catch (e) { console.error(e); }
  }
  function join(room, name, ch) { hook(); leave(); want = { room: room || 'new', name: name || 'Player', ch: ch || (typeof CHARS !== 'undefined' ? CHARS.send() : 'a') }; stopped = ''; idleAt = null; tries = 0; clearInterval(sendTimer); sendTimer = setInterval(tickSend, 100); show(); connect(); }
  function leave() { stopped = ''; idleAt = null; want = null; clearInterval(sendTimer); clearTimeout(timer); const s = ws; ws = null; me.on = false; if (s) try { s.close(); } catch (e) { } clearPeers(); show(); }
  /* a link with a room in it joins straight away when the name is known; otherwise the start screen asks for it (friends.js) */
  const api = { me, peers, join, leave, state, hit: (id, mv) => { if (me.on && ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'h', to: id, m: mv })); }, onchange: null, status: () => ({ want: !!want, on: me.on, room: me.room, stopped, away: !!idleAt, names: [...peers.values()].map(p => p.name) }) };
  if (Q.has('room')) addEventListener('load', () => { let n = Q.get('name'); if (!n) try { n = store.get('pname', ''); } catch (e) { } if (n) join(Q.get('room'), n); });
  return api;
})();
