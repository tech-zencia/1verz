/* The emote wheel, on foot. Hold Z: a ring of movements opens; point at one with the mouse and let go of Z to play it. A short tap on Z repeats the last one.
   The ring has four pages (the tabs in the middle, or keys 1 to 4 while it is open). The "Moves" button in the top bar opens the same ring to click or tap.
   Walking or jumping ends a movement; the ones marked stay hold their pose or loop until then. The movements are anim-more.js, played by HERO.play (hero.js).
   EMOTE.open() · EMOTE.close() · EMOTE.play(name) · EMOTE.PAGES */
'use strict';
const EMOTE = (() => {
  /* [clip, label, how]: how = 'hold' stays in the last pose, 'sit' sits down and stays, 'up' stands up from sitting; looping clips loop by themselves */
  const PAGES = [
    ['Hello', [['wave', 'Wave'], ['salute', 'Salute'], ['point', 'Point'], ['talk', 'Talk'], ['phone', 'Phone call'], ['text', 'Texting'], ['look', 'Look around'], ['yawn', 'Yawn'], ['handsUp', 'Hands up', 'hold'], ['pickUp', 'Pick up']]],
    ['Party', [['dance', 'Dance'], ['clap', 'Clap'], ['cheer', 'Cheer'], ['sitClap', 'Clap sitting'], ['roll', 'Roll'], ['push', 'Push'], ['door', 'Open door'], ['climb', 'Climb']]],
    ['Rest', [['sit', 'Sit down', 'sit'], ['stand', 'Stand up', 'up'], ['sitHigh', 'Sit back'], ['sitGround', 'Sit on ground'], ['lean', 'Lean'], ['lie', 'Lie down'], ['crouchIdle', 'Crouch']]],
    ['Fight', [['fightIdle', 'Stance'], ['punch', 'Punch'], ['hook', 'Hook'], ['kick', 'Kick'], ['roundhouse', 'Round kick'], ['block', 'Block', 'hold'], ['hit', 'Take a hit'], ['knocked', 'Fall down', 'hold'], ['getUp', 'Get up']]]];
  let box = null, ring = null, tabs = null, page = 0, pick = -1, open = false, byKey = false, downAt = 0, last = 'wave', btn = null, mx = 0, my = 0;
  const can = () => typeof roaming === 'function' && roaming() && !RM.paused && !RM.veh && !RM.air && !RM.metro && !(typeof RIDE !== 'undefined' && RIDE.out) && typeof HERO.play === 'function' && !(typeof FIGHT !== 'undefined' && FIGHT.ko);
  const how = n => { for (const p of PAGES) for (const e of p[1]) if (e[0] === n) return e[2] || ''; return ''; };
  function play(n) {
    if (!can() || !HERO.clips().includes(n)) return false; const h = how(n); last = n;
    if (typeof FIGHT !== 'undefined' && (n === 'punch' || n === 'kick')) return FIGHT.attack(n);
    return h === 'sit' ? HERO.play('sit', { then: 'sitIdle' }) : h === 'hold' ? HERO.play(n, { hold: true }) : HERO.play(n);
  }
  function build() {
    if (box) return; const st = document.createElement('style');
    st.textContent = '#emo{position:fixed;inset:0;z-index:30;display:none;background:radial-gradient(circle at center,rgba(20,22,26,.55) 0,rgba(20,22,26,.25) 46%,rgba(20,22,26,0) 70%)}#emo.on{display:block}#emoRing{position:absolute;left:50%;top:50%;width:0;height:0}#emoRing button{position:absolute;transform:translate(-50%,-50%);min-width:104px;min-height:44px;padding:6px 12px;border-radius:22px;border:2px solid rgba(255,255,255,.55);background:rgba(35,38,43,.9);color:#fff;font:inherit;font-size:15px;font-weight:600;white-space:nowrap;cursor:pointer;opacity:1}#emoRing button.sel{background:#f8c93e;color:#23262b;border-color:#fff;transform:translate(-50%,-50%) scale(1.12)}#emoTabs{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;grid-template-columns:1fr 1fr;gap:6px;width:176px}#emoTabs button{min-height:40px;padding:0 6px;border-radius:8px;border:0;background:rgba(255,248,234,.9);color:#23262b;font:inherit;font-size:14px;font-weight:700;cursor:pointer}#emoTabs button.sel{background:#e0501a;color:#fff}#emoTip{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);color:#fff;font-size:14px;font-weight:600;text-shadow:0 1px 3px #000;white-space:nowrap}';
    document.head.append(st); box = document.createElement('div'); box.id = 'emo'; ring = document.createElement('div'); ring.id = 'emoRing'; tabs = document.createElement('div'); tabs.id = 'emoTabs'; const tip = document.createElement('div'); tip.id = 'emoTip'; box.append(ring, tabs, tip); document.body.append(box);
    PAGES.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = (i + 1) + ' ' + p[0]; b.onclick = e => { e.stopPropagation(); show(i); }; tabs.append(b); });
    box.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; aim(); }); box.addEventListener('click', e => { if (e.target === box || e.target === ring) close(); });
  }
  function show(i) {
    page = (i + PAGES.length) % PAGES.length; pick = -1; ring.textContent = ''; [...tabs.children].forEach((b, k) => b.classList.toggle('sel', k === page)); const L = PAGES[page][1].filter(e => HERO.clips().includes(e[0])), r = Math.min(innerWidth * .4, innerHeight * .36, 250);
    L.forEach((e, k) => { const a = -Math.PI / 2 + k / L.length * Math.PI * 2, b = document.createElement('button'); b.type = 'button'; b.textContent = e[1]; b.dataset.n = e[0]; b.style.left = Math.cos(a) * r * (innerWidth < 600 ? .78 : 1.25) + 'px'; b.style.top = Math.sin(a) * r + 'px'; b.onclick = ev => { ev.stopPropagation(); close(); play(e[0]); }; ring.append(b); });
    document.getElementById('emoTip').textContent = byKey ? 'Point at a move and let go of Z · 1 to 4 change page' : 'Pick a move · tap outside to close';
  }
  /* the button nearest to where the mouse points from the middle, once it has left the middle */
  function aim() { if (!open || !byKey) return; const dx = mx - innerWidth / 2, dz = my - innerHeight / 2; let best = -1, bd = 1e9; if (Math.hypot(dx, dz) > 70) [...ring.children].forEach((b, k) => { const d = Math.hypot(parseFloat(b.style.left) - dx, parseFloat(b.style.top) - dz); if (d < bd) { bd = d; best = k; } }); if (best !== pick) { pick = best; [...ring.children].forEach((b, k) => b.classList.toggle('sel', k === pick)); } }
  function openIt(key) { if (open || !can()) return false; build(); open = true; byKey = !!key; box.classList.add('on'); show(page); mx = innerWidth / 2; my = innerHeight / 2; for (const k in RM.keys || {}) RM.keys[k] = 0; return true; }
  function close() { if (!open) return; open = false; box.classList.remove('on'); }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
    if (open) { if (k >= '1' && k <= String(PAGES.length)) { show(+k - 1); aim(); } else if (k === 'escape') close(); else if (k === 'arrowright' || k === 'arrowleft') show(page + (k === 'arrowright' ? 1 : -1)); if (k !== 'z') { e.stopImmediatePropagation(); e.preventDefault(); } return; }
    if (k === 'z' && !e.repeat) { downAt = performance.now(); openIt(true); }
  }, true);
  addEventListener('keyup', e => { if (e.key.toLowerCase() !== 'z' || !open || !byKey) return; const b = ring.children[pick], quick = performance.now() - downAt < 220; close(); if (b) play(b.dataset.n); else if (quick) play(last); }, true);
  addEventListener('blur', close);
  addEventListener('load', () => { const s = document.getElementById('bSnd'); if (!s) return; btn = document.createElement('button'); btn.id = 'bEmo'; btn.type = 'button'; btn.textContent = 'Moves'; btn.title = 'Emotes (hold Z)'; btn.hidden = true; btn.onclick = () => { open ? close() : openIt(false); btn.blur(); }; s.parentNode.append(btn); });
  if (typeof ROAM !== 'undefined') { ROAM.on('tick', () => { if (btn) { const on = !RM.veh && !RM.metro; if (btn.hidden === on) btn.hidden = !on; } if (open && !can()) close(); }); ROAM.on('stop', () => { close(); if (btn) btn.hidden = true; }); }
  return { PAGES, play, open: () => openIt(false), close, get on() { return open; } };
})();
