/* The "Play with friends" part of the start screen: your name, make a room or join one with its code, copy the invite link, leave.
   It shows only where the game comes from server.js (which answers /alive; Cloud Run keeps /healthz for itself); from plain files there is nobody to connect to.
   The connection itself is net.js. */
'use strict';
addEventListener('load', () => {
  const at = document.getElementById('go'), menu = document.getElementById('menu'); if (!at || typeof NET === 'undefined') return;
  const el = (t, o = {}, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; }, Q = new URLSearchParams(location.search);
  document.head.append(el('style', { textContent: '#fr{display:grid;gap:10px}#fr[hidden]{display:none}#fr input{font:inherit;font-size:17px;color:var(--ink);background:var(--pap);border:0;border-radius:6px;min-height:44px;padding:0 10px;width:100%;min-width:0}#fr input:focus-visible{outline:3px solid var(--yel);outline-offset:2px}#frCode{text-transform:uppercase;letter-spacing:.18em}#fr .row{display:grid;grid-template-columns:1fr auto;gap:8px}#fr .row button{padding:0 18px}#frWho{margin:0;font-size:17px;font-weight:600}#frWho b{letter-spacing:.14em;font-weight:800}#frNote{min-height:1.2em;font-size:14px;font-weight:600}#frOr{font-size:14px;opacity:.9;text-align:center;margin:-4px 0}' }));
  const name = el('input', { id: 'frName', maxLength: 16, autocomplete: 'nickname', placeholder: 'Your name' }), code = el('input', { id: 'frCode', maxLength: 5, autocomplete: 'off', placeholder: 'Code', inputMode: 'text' }); code.setAttribute('aria-label', 'Room code'); code.size = 6;
  const bNew = el('button', { className: 'alt', id: 'frNew', type: 'button', textContent: 'Create a room' }), bJoin = el('button', { className: 'alt', id: 'frJoin', type: 'button', textContent: 'Join' }), bCopy = el('button', { className: 'alt', id: 'frCopy', type: 'button', textContent: 'Copy invite link' }), bLeave = el('button', { className: 'alt', id: 'frLeave', type: 'button', textContent: 'Leave room' });
  const who = el('p', { id: 'frWho' }), note = el('small', { id: 'frNote' }); note.setAttribute('role', 'status');
  const out = el('div', { id: 'frOut' }, el('label', { className: 'fld' }, el('span', { textContent: 'Your name' }), name), bNew, el('div', { id: 'frOr', textContent: 'or join a friend\'s room' }), el('div', { className: 'row' }, code, bJoin)), inn = el('div', { id: 'frIn', hidden: true }, who, el('div', { className: 'two' }, bCopy, bLeave));
  for (const d of [out, inn]) d.style.cssText = 'display:grid;gap:10px';
  const box = el('div', { id: 'fr', hidden: true }, el('h2', { textContent: 'Play with friends' }), out, inn, note); box.querySelector('h2').style.margin = '8px 0 -2px';
  at.parentNode.insertBefore(box, at.previousElementSibling && at.previousElementSibling.previousElementSibling || at);   /* above "Metro trip" */
  for (const i of [name, code]) i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') (i === code || code.value ? bJoin : bNew).click(); });
  try { name.value = Q.get('name') || store.get('pname', ''); } catch (e) { } if (Q.has('room') && Q.get('room') !== 'new') code.value = Q.get('room').toUpperCase().slice(0, 5);
  const link = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('room', NET.me.room); return u.href; };
  const myName = () => { const n = name.value.trim(); if (!n) { note.textContent = 'Type your name first.'; name.focus(); return ''; } return n; };
  bNew.onclick = () => { const n = myName(); if (n) { note.textContent = ''; NET.join('new', n); } };
  bJoin.onclick = () => { const n = myName(), c = code.value.toUpperCase().replace(/[^A-Z]/g, ''); if (!n) return; if (c.length !== 5) { note.textContent = 'A room code has five letters.'; code.focus(); return; } note.textContent = ''; NET.join(c, n); };
  bLeave.onclick = () => { NET.leave(); try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch (e) { } note.textContent = 'You left the room.'; };
  bCopy.onclick = async () => { const l = link(); try { await navigator.clipboard.writeText(l); note.textContent = 'Link copied. Send it to your friends.'; } catch (e) { note.textContent = l; } };
  function draw() {
    const s = NET.status(), busy = s.want && !s.on && !s.stopped && !s.away; inn.hidden = !s.on; out.hidden = s.on; bNew.disabled = bJoin.disabled = busy;
    if (s.on) { who.textContent = ''; who.append('Room ', el('b', { textContent: s.room }), ' · ' + (s.names.length ? 'you and ' + s.names.join(', ') : 'only you so far')); if (!note.textContent || /Joining|left|Type|five/.test(note.textContent)) note.textContent = 'Everyone presses "Explore the city" to meet in the street.'; }
    else if (s.stopped) { note.textContent = s.stopped; NET.leave(); } else if (busy) note.textContent = 'Joining...';
  }
  NET.onchange = draw;
  fetch('alive', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { if (t.trim() !== 'ok') return; box.hidden = false; draw(); if (Q.has('room') && !name.value && !menu.inert) name.focus(); }).catch(() => { });
});
