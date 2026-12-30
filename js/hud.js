/* The screen while walking and driving in the city: round turning map, speedometer, place names, money, prompts.
   Only the street (body.street) is restyled; the metro game, the passenger mode and all menus keep their own look.
   On a phone or a low window the map goes round and the panels go glassy, the rest stays where jobs.js lays it out.
   Reads RM, GPS, gpsTarget and V; changes nothing in the game. Load after jobs.js and career.js. */
'use strict';
const HUD = (() => {
  const TAU = Math.PI * 2, GOLD = '#f2c14e', INK = '#14110f', wide = () => innerWidth > 800 && innerHeight > 480;
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
body.street #mini{border:0;border-radius:50%;background:none;filter:drop-shadow(0 4px 10px #0008)}
body.street #tools button,body.street #toast,body.street #jobBox,body.street #jobCash,body.street #jobSay{background:#14110fc7;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
body.street #tools button{min-height:36px;border-radius:18px;padding:0 14px;font-size:14px;box-shadow:inset 0 0 0 1px #f2c14e40}body.street #tools button:hover{background:#2a241fd9}
body.street #toast{border-radius:20px;padding:7px 18px;box-shadow:inset 0 0 0 1px #f2c14e40}
body.street #jobBox{border-bottom:0;border-left:4px solid ${GOLD};border-radius:4px 12px 12px 4px}body.street #jobCash{border-bottom:0;border-radius:22px;box-shadow:inset 0 0 0 1px #f2c14e66}
body.street #next{background:#14110fc7;border-bottom:0;border-radius:14px;box-shadow:inset 0 0 0 1px #f2c14e66;backdrop-filter:blur(6px)}body.street #next b{color:${GOLD}}
body.street #jobCash span{color:${GOLD};font-weight:800;letter-spacing:.3px}body.street #jobSay{border-radius:12px;text-shadow:0 1px 2px #000}
#hudX{position:fixed;inset:0;pointer-events:none;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px #000c,0 0 12px #0008}#hudX>*{position:absolute}
#hSpd{right:18px;bottom:16px;width:232px;height:232px;filter:drop-shadow(0 4px 10px #0008);transition:opacity .35s,transform .35s}#hSpd.off{opacity:0;transform:translateY(24px) scale(.94)}
#hLoc{left:262px;bottom:26px;display:grid;gap:1px;max-width:min(420px,calc(50vw - 372px))}#hLoc b{font-size:22px;line-height:1.15;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hLoc i{font-style:normal;font-weight:400;font-size:15px;opacity:.92}
#hTurn{left:262px;bottom:88px;display:flex;align-items:center;gap:10px;padding:6px 16px 6px 8px;border-radius:22px;background:#14110fc7;box-shadow:inset 0 0 0 1px #f2c14e66;font-size:17px;text-shadow:none;max-width:min(460px,calc(50vw - 372px))}
#hTurn svg{width:30px;height:30px;flex:none}#hTurn span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hArea{right:270px;bottom:30px;text-align:right;opacity:0;transform:translateY(8px);transition:opacity .6s,transform .6s}#hArea.on{opacity:1;transform:none}#hArea.foot{right:28px}
#hArea b{display:block;font-family:"Yatra One",Mukta,"Nirmala UI",sans-serif;font-weight:400;font-size:44px;line-height:1.1;color:#fff}#hArea i{font-style:normal;font-size:20px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:${GOLD}}
#hAct{left:50%;bottom:26px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 18px 6px 8px;border-radius:24px;background:#14110fc7;box-shadow:inset 0 0 0 1px #f2c14e66;font-size:18px;text-shadow:none;pointer-events:auto;cursor:pointer;color:var(--pap);min-height:0;border:0}
#hAct kbd{font:800 16px/1 Mukta,"Segoe UI",sans-serif;background:${GOLD};color:${INK};border-radius:8px;padding:8px 11px;box-shadow:0 2px 0 #9c7618}
@media(min-width:801px) and (min-height:481px){
body.street #mini{top:auto;right:auto;left:16px;bottom:14px;width:236px;height:236px}body.street #next{display:none}
body.street #jobCash{top:16px!important;right:18px!important;width:auto;min-width:150px;gap:14px;padding:0 16px;font-size:24px}body.street #jobBox{top:72px!important;right:18px!important;left:auto!important;width:280px}
body.street.keys #act{display:none!important}body.street #jobSay{bottom:170px}}
@media(max-width:800px),(max-height:480px){#hSpd,#hLoc,#hTurn,#hAct{display:none}#hArea{right:50%;transform:translateX(50%);bottom:auto;top:27vh;text-align:center}#hArea.on{transform:translateX(50%)}#hArea.foot{right:50%}#hArea b{font-size:32px}#hArea i{font-size:15px}}
@media(prefers-reduced-motion:reduce){#hArea,#hSpd{transition:none}}` }));
  const ui = document.createElement('div'); ui.id = 'hudX'; ui.hidden = true; ui.innerHTML = `<canvas id="hSpd" class="off" aria-hidden="true"></canvas><div id="hTurn" hidden><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="${GOLD}"/><path fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></div><div id="hLoc"><b></b><i></i></div><div id="hArea" role="status"><b></b><i></i></div><button id="hAct" hidden><kbd>E</kbd><span></span></button>`;
  $('hud').after(ui); const E = id => document.getElementById(id), put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  E('hAct').addEventListener('click', e => { e.currentTarget.blur(); if (RM.act) RM.act.f(); });

  /* ---------- the map: dark, round, turns with the camera ---------- */
  let k0 = 0, last = 0;
  const scallop = (x, R, r, n, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU; x.moveTo(R + Math.cos(a) * r + 6.5, R + Math.sin(a) * r); x.arc(R + Math.cos(a) * r, R + Math.sin(a) * r, 6.5, 0, TAU); } x.fill(); };
  function map() {
    const now = performance.now(); if (now - last < 30) return; const c = $('mini'); if (!c.clientWidth || GPS.open) return; const dt = Math.min(.2, (now - last) / 1000); last = now;
    const [x, w] = fit(c), R = w / 2, r = R - 10, v = RM.veh, want = w / (v ? clamp(300 + Math.abs(v.v || 0) * 15, 300, 680) : 230); k0 = k0 ? lerp(k0, want, 1 - Math.exp(-dt * 1.5)) : want;
    const k = k0, cx = R, cy = R + r * .22, a = -RM.yaw - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), X = (p, q) => cx + ((p - RM.x) * ca - (q - RM.z) * sa) * k, Y = (p, q) => cy + ((p - RM.x) * sa + (q - RM.z) * ca) * k, far = r * 1.3 / k, S = gpsShapes();
    x.clearRect(0, 0, w, w); scallop(x, R, r - 1, 28, INK); x.save(); x.beginPath(); x.arc(R, R, r, 0, TAU); x.clip(); x.fillStyle = '#2d3139'; x.fillRect(0, 0, w, w);
    x.save(); x.translate(cx, cy); x.rotate(a); x.scale(k, k); x.translate(-RM.x, -RM.z); const see = q => q.x1 > RM.x - far && q.x0 < RM.x + far && q.z1 > RM.z - far && q.z0 < RM.z + far, fill = (l, col) => { x.fillStyle = col; for (const q of l) if (see(q)) x.fill(q.p); }, line = (l, col, f) => { x.strokeStyle = col; for (const q of l) if (see(q)) { x.lineWidth = f(q); x.stroke(q.p); } };
    fill(S.green, '#2f4636'); fill(S.water, '#28506a'); x.lineCap = x.lineJoin = 'round'; line(S.river, '#28506a', () => 2 / k); line(S.drains, '#28506a', q => Math.max(q.w, 2 / k)); line(S.rail, '#4a4640', () => 1.2 / k);
    line(S.minor, '#646a74', q => Math.max(q.w, 2.6 / k)); line(S.major, '#a4a9b1', q => Math.max(q.w * 1.15, 4.2 / k)); line(S.line, '#e2434f', () => 3 / k);
    { const rt = GPS.route; if (rt && gpsTarget) { const P = rt.pts, e = P[P.length - 1], i = Math.min(GPS.i, P.length - 1), t = clamp((GPS.s - rt.cum[i - 1]) / (rt.cum[i] - rt.cum[i - 1] || 1), 0, 1), s = [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]; x.beginPath(); x.moveTo(s[0], s[1]); for (let j = i; j < P.length; j++) x.lineTo(P[j][0], P[j][1]); x.strokeStyle = INK; x.lineWidth = 9 / k; x.stroke(); x.strokeStyle = GOLD; x.lineWidth = 5.5 / k; x.stroke(); x.setLineDash([2 / k, 6 / k]); x.lineWidth = 3 / k; for (const [p, q] of [[[RM.x, RM.z], s], [e, [gpsTarget.x, gpsTarget.z]]]) if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 14) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); } x.setLineDash([]); } }
    x.restore();
    /* icons; those of a job stay on the rim when out of view */
    const edge = (px, py, m) => { const dx = px - R, dy = py - R, d = Math.hypot(dx, dy); return d < r - m ? [px, py, 0] : [R + dx / d * (r - m), R + dy / d * (r - m), 1]; };
    for (const p of gpsPins()) { const [px, py, out] = edge(X(p.x, p.z), Y(p.x, p.z), 12); if (!out) gpsIcon(x, px, py, p.kind, w < 140 ? 6 : 9); else if (p.kind !== 'metro' && p.kind !== 'place') gpsIcon(x, px, py, p.kind, w < 140 ? 5 : 7); }
    if (gpsTarget) { const tx = X(gpsTarget.x, gpsTarget.z), ty = Y(gpsTarget.x, gpsTarget.z), [px, py, out] = edge(tx, ty, 14); if (!out) gpsIcon(x, px, py, 'target', 8); else { x.save(); x.translate(px, py); x.rotate(Math.atan2(ty - R, tx - R)); x.fillStyle = '#ff6a2b'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(11, 0); x.lineTo(-8, -9); x.lineTo(-8, 9); x.closePath(); x.stroke(); x.fill(); x.restore(); } }
    { const ya = v ? v.yaw - RM.yaw - Math.PI / 2 : -Math.PI / 2; x.save(); x.translate(cx, cy); x.rotate(ya); x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(12, 0); x.lineTo(-9, -9); x.lineTo(-4, 0); x.lineTo(-9, 9); x.closePath(); x.stroke(); x.fill(); x.restore(); }
    { const g = x.createRadialGradient(R, R, r * .62, R, R, r); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0006'); x.fillStyle = g; x.fillRect(0, 0, w, w); } x.restore();
    x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(R, R, r - 1, 0, TAU); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = 1.5; x.beginPath(); x.arc(R, R, r - 4.5, 0, TAU); x.stroke();
    { const nx = R + sa * (r - 4), ny = R - ca * (r - 4); x.fillStyle = GOLD; x.beginPath(); x.arc(nx, ny, 10, 0, TAU); x.fill(); x.fillStyle = INK; x.font = `800 13px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', nx, ny + .5); }
    if (gpsTarget) { x.fillStyle = '#14110fd9'; x.beginPath(); x.arc(R, R, r - 6, Math.PI * .22, Math.PI * .78); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.font = `600 13px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(gpsDist(gpsLeft()), R, R + r * .8); }
  }
  gpsMini = map;                                       // roam.js draws the small map through this name

  /* ---------- the speedometer: one face per kind of vehicle ---------- */
  const LOOK = {
    car: { face: ['#23262d', '#0d0e11'], tick: '#f3f1ea', num: '#f3f1ea', acc: GOLD, rim: '#3a3d45', font: FONT, w: 600 },
    street: { face: ['#191a1f', '#050506'], tick: '#ffffff', num: '#ffffff', acc: '#ff3b30', rim: '#ff3b30', font: FONT, w: 800, slant: 1, red: .78 },
    bike: { face: ['#f4ecd6', '#d9cba6'], tick: '#2a2118', num: '#2a2118', acc: '#b3261e', rim: '#c9c9cf', font: 'Georgia,"Times New Roman",serif', w: 700, lite: 1 },
    scooter: { face: ['#e9f3ec', '#b9d6c5'], tick: '#23403a', num: '#23403a', acc: '#e0501a', rim: '#f5f5f2', font: 'Georgia,"Times New Roman",serif', w: 700, lite: 1 },
    cruiser: { face: ['#f1f1ee', '#cfd0d2'], tick: '#17181b', num: '#17181b', acc: '#b3261e', rim: '#e3e4e6', font: FONT, w: 700, lite: 1 },
    auto: { face: ['#1d241c', '#0b0f0a'], tick: '#f8c93e', num: '#f8c93e', acc: '#3fbf6a', rim: '#1f7a45', font: FONT, w: 800 },
  }; LOOK.hatch = LOOK.car; LOOK.bus = LOOK.car; LOOK.erick = LOOK.auto;
  const A0 = Math.PI * .75, SW = Math.PI * 1.5, faces = new Map(), GEARS = { scooter: 0, erick: 0, auto: [.3, .55, .8], bus: [.16, .3, .5, .75] }, G5 = [.2, .37, .57, .8];
  const top = k => { const t = V.spec(k).top * 3.6; return Math.ceil(t * 1.12 / 20) * 20; };
  function face(kind, px) {
    const key = kind + px; if (faces.has(key)) return faces.get(key); const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), R = px / 2, u = px / 232, L = LOOK[kind] || LOOK.car, mx = top(kind), r = R - 12 * u;
    scallop.call(null, x, R, r, 28, INK); x.scale(1, 1); x.fillStyle = L.rim; x.beginPath(); x.arc(R, R, r, 0, TAU); x.fill(); const g = x.createRadialGradient(R, R * .8, r * .1, R, R, r); g.addColorStop(0, L.face[0]); g.addColorStop(1, L.face[1]); x.fillStyle = g; x.beginPath(); x.arc(R, R, r - 5 * u, 0, TAU); x.fill();
    if (L.red) { x.strokeStyle = L.acc; x.lineWidth = 5 * u; x.beginPath(); x.arc(R, R, r - 11 * u, A0 + SW * L.red, A0 + SW); x.stroke(); }
    const step = mx <= 60 ? 10 : 20; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = 'butt';
    for (let s = 0; s <= mx; s += step / 2) { const a = A0 + SW * s / mx, big = s % step === 0, c1 = Math.cos(a), s1 = Math.sin(a), r0 = r - 9 * u, r1 = r0 - (big ? 13 : 7) * u; x.strokeStyle = L.red && s / mx >= L.red ? L.acc : L.tick; x.globalAlpha = big ? 1 : .6; x.lineWidth = (big ? 3 : 1.6) * u; x.beginPath(); x.moveTo(R + c1 * r0, R + s1 * r0); x.lineTo(R + c1 * r1, R + s1 * r1); x.stroke(); x.globalAlpha = 1; if (big && (mx <= 100 || s % 40 === 0 || mx <= 140)) { x.fillStyle = L.num; x.font = `${L.slant ? 'italic ' : ''}${L.w} ${15 * u}px ${L.font}`; x.fillText(s, R + c1 * (r1 - 13 * u), R + s1 * (r1 - 13 * u)); } }
    x.fillStyle = L.num; x.globalAlpha = .7; x.font = `600 ${11 * u}px ${FONT}`; x.fillText('km/h', R, R - 34 * u); x.globalAlpha = 1; faces.set(key, c); return c;
  }
  let shown = 0, spdOn = false;
  function speedo(dt) {
    const c = E('hSpd'), v = RM.veh; if (!!v !== spdOn) { spdOn = !!v; c.classList.toggle('off', !v); } if (!v || !c.clientWidth) return; const [x, w] = fit(c), R = w / 2, u = w / 232, L = LOOK[v.kind] || LOOK.car, mx = top(v.kind), sp = Math.abs(v.v) * 3.6, r = R - 12 * u; shown = lerp(shown, sp, 1 - Math.exp(-dt * 14));
    x.clearRect(0, 0, w, w); x.drawImage(face(v.kind, Math.round(w * Math.min(devicePixelRatio, 2))), 0, 0, w, w); x.textAlign = 'center'; x.textBaseline = 'middle';
    /* how fast, as a glowing arc and a needle */
    const a = A0 + SW * clamp(shown / mx, 0, 1.02); x.strokeStyle = L.acc; x.globalAlpha = .9; x.lineWidth = 4 * u; x.lineCap = 'round'; x.beginPath(); x.arc(R, R, r - 4 * u, A0, Math.max(A0 + .001, a)); x.stroke(); x.globalAlpha = 1;
    x.save(); x.translate(R, R); x.rotate(a); x.fillStyle = L.acc; x.shadowColor = '#000a'; x.shadowBlur = 5 * u; x.beginPath(); x.moveTo(-16 * u, -3.4 * u); x.lineTo(r - 24 * u, -1.1 * u); x.lineTo(r - 24 * u, 1.1 * u); x.lineTo(-16 * u, 3.4 * u); x.closePath(); x.fill(); x.restore(); x.fillStyle = L.lite ? '#2a2118' : '#0b0b0d'; x.beginPath(); x.arc(R, R, 9 * u, 0, TAU); x.fill(); x.strokeStyle = L.rim; x.lineWidth = 2 * u; x.stroke();
    /* figures, gear and the state of the vehicle in the open part of the dial */
    x.fillStyle = L.num; x.font = `${L.slant ? 'italic ' : ''}800 ${38 * u}px ${FONT}`; x.fillText(Math.round(sp), R, R + 38 * u);
    const G = v.kind in GEARS ? GEARS[v.kind] : G5, f = Math.abs(v.v) / V.spec(v.kind).top, gear = v.v < -.3 ? 'R' : Math.abs(v.v) < .3 ? 'N' : G ? String(1 + G.filter(q => f > q).length) : 'D';
    x.fillStyle = L.acc; x.beginPath(); x.roundRect(R - 13 * u, R + 56 * u, 26 * u, 21 * u, 6 * u); x.fill(); x.fillStyle = L.lite || L.acc === GOLD || v.kind === 'auto' || v.kind === 'erick' ? INK : '#fff'; x.font = `800 ${16 * u}px ${FONT}`; x.fillText(gear, R, R + 67 * u);
    const hp = clamp((v.hp ?? 100) / 100, 0, 1), bw = 64 * u, bx = R - bw / 2, by = R + 84 * u; x.fillStyle = L.lite ? '#0003' : '#fff3'; x.beginPath(); x.roundRect(bx, by, bw, 6 * u, 3 * u); x.fill(); if (hp > 0) { x.fillStyle = hp > .5 ? '#4fd08a' : hp > .25 ? GOLD : '#ff3b30'; x.beginPath(); x.roundRect(bx, by, Math.max(6 * u, bw * hp), 6 * u, 3 * u); x.fill(); }
   
  }

  /* ---------- words: where you are, the next turn, what E does, the name of a place as you enter it ---------- */
  const ARROW = { left: 'M21 24V14H10m5-5-5 5 5 5', right: 'M11 24V14h11m-5-5 5 5-5 5', straight: 'M16 25V8m-6 6 6-6 6 6', back: 'M21 24V13a5 5 0 0 0-10 0v8m-4-4 4 4 4-4', end: 'M16 8v8m0 6v.5' };
  let areaK = '', areaT = 0, slow = 0, street = '';
  function banner(top2, sub, t = 4.5) { const e = E('hArea'); put(e.firstChild, top2); put(e.lastChild, sub); e.firstChild.style.fontSize = top2.length > 13 ? '30px' : ''; e.classList.add('on'); areaT = t; }
  function words(dt) {
    const v = RM.veh, wd = wide(); if (areaT > 0 && (areaT -= dt) <= 0) E('hArea').classList.remove('on'); E('hArea').classList.toggle('foot', !v); if ((slow -= dt) > 0) return; slow = .25;
    const st = oldPlace(RM.x, RM.z) || area(); if (st.en !== areaK) { const first = !areaK; areaK = st.en; banner(st.hi || st.en, st.hi ? st.en : 'Lucknow', first ? 6 : 4.5); }
    if (!wd) return; const n = typeof gpsNearest === 'function' && gpsNearest(RM.x, RM.z); if (n && n.d < 45 && n.name) street = n.name; else if (!n || n.d > 90) street = ''; put(E('hLoc').firstChild, street || st.en); put(E('hLoc').lastChild, street ? `${st.en}${st.hi ? ' · ' + st.hi : ''}` : st.hi || '');
    const T = gpsTarget, t = E('hTurn'); t.hidden = !T; if (T) { const say = (typeof gpsTurn === 'function' && gpsTurn()) || T.label || 'Your marker', lo = say.toLowerCase(), key = /u-turn|turn round/.test(lo) ? 'back' : /left/.test(lo) ? 'left' : /right/.test(lo) ? 'right' : /arriv|reach|here|marker/.test(lo) || !gpsTurn() ? 'end' : 'straight', p = t.querySelector('path'); if (p.getAttribute('d') !== ARROW[key]) p.setAttribute('d', ARROW[key]); put(t.children[1], say); }
    const A = RM.act, b = E('hAct'), ok = !!A && !coarse && !(v && Math.abs(v.v) > .6 && A.t === 'Get out'); b.hidden = !ok; if (ok) put(b.lastChild, A.t);
  }

  ROAM.on('start', () => { ui.hidden = false; document.body.classList.toggle('keys', !coarse); areaK = ''; areaT = 0; slow = 0; k0 = 0; shown = 0; spdOn = false; E('hSpd').classList.add('off'); E('hArea').classList.remove('on'); });
  ROAM.on('stop', () => { ui.hidden = true; });
  ROAM.on('enter', v => { const s = V.spec(v.kind); banner(s.hi || s.name, s.hi ? s.name : '', 3.5); shown = 0; });
  ROAM.on('hud', dt => { const on = roaming(); if (ui.hidden === on) ui.hidden = !on; if (!on) return; speedo(dt); words(dt); });
  /* inside a station the core sends no hud event: hide with it */
  setInterval(() => { if (!ui.hidden && !roaming()) ui.hidden = true; }, 300);
  return { map, banner, LOOK };
})();
