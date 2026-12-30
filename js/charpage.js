/* The character page: the "Character" button in the start screen (chars.js) opens it over the menu. Left: the character standing on a round rug, slowly turning
   (drag, or the two round buttons, to turn it). Right: its name, a few facts, a tile for every character with its picture, Save and a close button.
   A tile only shows that character; nothing changes until Save (CHARS.set). Keys: left / right = the next character, Enter = save, Escape = close.
   The page has its own small renderer on its own canvas. It is made when the page opens and let go when it closes (dispose + forceContextLoss), so the game pays
   nothing for it. The pictures in the tiles are drawn with that renderer and kept between visits. The figures share their pictures (textures) with the game's
   figures, so each one here wears copies of them: a copy is let go on closing without touching the game's.
   The player's own avatar is drawn here only, on the player's own screen; CHARS.send() still tells friends 'a'. */
'use strict';
const CHARPAGE = (() => {
  const el = (t, o = {}, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; }, me = { on: false }, pics = {}, done = {}, TH = 144;
  let root = null, stage, name, about, facts, grid, note, bSave, sel = 'a', R = null, was = null, inertWas = false;
  const all = () => (CHARS.own ? [CHARS.self] : []).concat(CHARS.list), def = id => all().find(c => c.id === id) || all()[0];
  const CSS = '#cp{position:fixed;inset:0;z-index:40;background:linear-gradient(#cf3f14,#ee7420);display:grid;grid-template-columns:minmax(0,1fr) minmax(340px,470px);color:var(--pap)}' +
    '#cpL{position:relative;min-height:0;overflow:hidden}#cpL:before{content:"";position:absolute;left:50%;bottom:15%;width:min(58%,62vh);height:76%;transform:translateX(-50%);border-radius:999px 999px 0 0;background:linear-gradient(#fff8eacc,#f8c93e66 70%,#f8c93e00);box-shadow:0 0 0 10px #fff8ea2e,0 0 70px #fff8ea55;filter:blur(1.5px)}' +
    '#cpL canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab}#cpL canvas.drag{cursor:grabbing}' +
    '#cpTurn{position:absolute;left:18px;bottom:18px;display:flex;gap:10px}#cpTurn button{width:50px;height:50px;border-radius:50%;background:var(--pap);color:var(--ink);font-size:28px;line-height:1;padding:0 0 4px;border-bottom:4px solid #0003}#cpTurn button:hover{background:#fff}' +
    '#cpTip{position:absolute;left:18px;bottom:76px;font-size:15px;font-weight:400;opacity:.9;pointer-events:none}' +
    '#cpR{background:var(--pap);color:var(--ink);margin:16px 16px 16px 0;border-radius:14px;border-bottom:10px solid var(--red);padding:20px 22px 18px;display:flex;flex-direction:column;gap:10px;overflow:auto;min-height:0}' +
    '#cpR h2{margin:0;font-size:18px;line-height:1.2;color:var(--deep);text-transform:uppercase;letter-spacing:.06em;padding-right:56px}' +
    '#cpName{font:400 44px/1.05 "Yatra One",Mukta,"Nirmala UI",sans-serif;margin:2px 0 0;padding-right:56px}#cpAbout{margin:0;font-weight:400;font-size:17px}' +
    '#cpFacts{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 14px;font-size:16px;border-top:2px solid #23262b1f;border-bottom:2px solid #23262b1f;padding:8px 0}#cpFacts dt{font-weight:400;opacity:.75}#cpFacts dd{margin:0;font-weight:600}' +
    '#cpGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
    '#cpGrid button{position:relative;display:grid;justify-items:center;gap:2px;background:#f6e6c0;color:var(--ink);border-radius:14px;padding:6px 4px 8px;font-size:15px;line-height:1.15;box-shadow:inset 0 0 0 2px #e4cd97}#cpGrid button:hover{background:#fbedca}' +
    '#cpGrid button[aria-checked=true]{background:#ffe7a0;box-shadow:inset 0 0 0 3px var(--org)}#cpGrid canvas{width:100%;max-width:112px;aspect-ratio:1;display:block}' +
    '#cpGrid i{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:50%;background:#2f8f55;display:none}#cpGrid i:after{content:"";position:absolute;left:8px;top:4px;width:6px;height:11px;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(45deg)}#cpGrid button[aria-checked=true] i{display:block}' +
    '#cpGrid u{position:absolute;left:6px;top:6px;text-decoration:none;font-size:11px;font-weight:800;background:var(--ink);color:#fff;border-radius:4px;padding:0 5px}' +
    '#cpNote{min-height:1.3em;font-size:14px;font-weight:600;color:var(--red)}#cpSave{margin-top:auto;flex:none;width:100%}' +
    '#cpX{position:absolute;top:28px;right:30px;width:48px;height:48px;border-radius:50%;background:var(--ink);color:#fff;font-size:26px;line-height:1;padding:0 0 3px;border-bottom:4px solid var(--red);z-index:2}#cpX:hover{background:#000}' +
    '@media(max-width:800px){#cp{display:block;overflow:auto}#cpL{height:min(46vh,400px);min-height:290px}#cpR{margin:0 10px 14px;overflow:visible;padding:16px 14px 14px}#cpName{font-size:36px}#cpX{position:fixed;top:10px;right:10px}#cpTip{display:none}#cpTurn{left:12px;bottom:10px}}';

  const build = () => {
    document.head.append(el('style', { textContent: CSS }));
    const bL = el('button', { type: 'button', textContent: '\u2039', title: 'Turn left' }), bR = el('button', { type: 'button', textContent: '\u203a', title: 'Turn right' }); bL.setAttribute('aria-label', 'Turn left'); bR.setAttribute('aria-label', 'Turn right');
    bL.onclick = () => nudge(-1); bR.onclick = () => nudge(1);
    stage = el('div', { id: 'cpL' }, el('div', { id: 'cpTurn' }, bL, bR), el('span', { id: 'cpTip', textContent: 'Drag to turn' }));
    name = el('div', { id: 'cpName' }); about = el('p', { id: 'cpAbout' }); facts = el('dl', { id: 'cpFacts' }); grid = el('div', { id: 'cpGrid' }); grid.setAttribute('role', 'radiogroup'); grid.setAttribute('aria-label', 'Characters');
    note = el('div', { id: 'cpNote' }); note.setAttribute('role', 'status'); bSave = el('button', { id: 'cpSave', className: 'go', type: 'button', textContent: 'Save' }); bSave.onclick = save;
    const x = el('button', { id: 'cpX', type: 'button', textContent: '\u00d7', title: 'Close without changing (Esc)' }); x.setAttribute('aria-label', 'Close without changing'); x.onclick = close;
    name.setAttribute('aria-live', 'polite');
    root = el('div', { id: 'cp', hidden: true }, stage, el('div', { id: 'cpR' }, el('h2', { textContent: 'Pick your character' }), name, about, facts, grid, note, bSave), x);
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Pick your character'); document.body.append(root);
    for (const c of all()) {
      const cv = pics[c.id] = el('canvas', { width: TH, height: TH }), b = el('button', { type: 'button' }, cv, el('span', { textContent: c.name }), el('i')); b.dataset.id = c.id; b.setAttribute('role', 'radio'); b.onclick = () => pick(c.id); grid.append(b);
    }
  };
  const tiles = () => [...grid.children];
  const show = () => {
    const c = def(sel), mine = c.id === 'me', kv = [['Outfit', c.about], ['On a bike', c.bare ? 'no helmet' : 'helmet'], ['Friends see', mine ? 'Sanjay' : c.name], ['Model by', c.by || 'not known']];
    name.textContent = c.name; about.textContent = c.say || ''; facts.replaceChildren(...kv.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
    for (const b of tiles()) { const on = b.dataset.id === sel, u = b.querySelector('u'); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if ((b.dataset.id === CHARS.mine) !== !!u) u ? u.remove() : b.append(el('u', { textContent: 'now' })); }
    note.textContent = '';
  };
  const pick = (id, focus) => { sel = def(id).id; show(); if (R) R.want(sel); if (focus) { const b = tiles().find(t => t.dataset.id === sel); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } } };
  const step = d => { const a = all(), i = a.findIndex(c => c.id === sel); pick(a[(i + d + a.length) % a.length].id, true); };
  const nudge = d => { if (R) R.nudge(d); };
  function save() { if (CHARS.set(sel)) close(); else note.textContent = 'Not while you are out in the city. Go back to the map first.'; }

  /* ---------- the 3D side: one renderer, every figure at the same spot, only the chosen one shown ---------- */
  const three = () => {
    const cv = el('canvas'); stage.prepend(cv); cv.setAttribute('aria-label', 'Your character. Drag to turn.');
    let gl; try { gl = new T3.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { cv.remove(); return null; }
    gl.setClearColor(0, 0); gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = T3.PCFSoftShadowMap; gl.toneMapping = T3.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
    const sc = new T3.Scene(), cam = new T3.PerspectiveCamera(28, 1, .1, 40), tcam = new T3.PerspectiveCamera(24, 1, .1, 20), figs = {}, queue = [], v3 = new T3.Vector3(), HEAD = ANIM.bones.findIndex(b => b[0] === 'Head');
    sc.add(new T3.HemisphereLight(0xfff4e0, 0xb86a3a, 1.5)); const sun = new T3.DirectionalLight(0xfff1d8, 2.6); sun.position.set(2.2, 4.5, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -.6, near: .5, far: 12 }); sun.shadow.camera.updateProjectionMatrix(); sc.add(sun); const rim = new T3.DirectionalLight(0xffd9a0, 1.3); rim.position.set(-3, 2.5, -3); sc.add(rim);
    /* the rug: cream with yellow and orange rings, drawn once */
    const rc = el('canvas', { width: 512, height: 512 }), x = rc.getContext('2d'), ring = (r, c, w) => { x.beginPath(); x.arc(256, 256, r, 0, 7); if (w) { x.lineWidth = w; x.strokeStyle = c; x.stroke(); } else { x.fillStyle = c; x.fill(); } };
    ring(256, '#b53410'); ring(244, '#fff3d6'); ring(214, '#f8c93e', 14); ring(190, '#e0501a', 4); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; x.beginPath(); x.arc(256 + Math.cos(a) * 229, 256 + Math.sin(a) * 229, 7, 0, 7); x.fillStyle = '#e0501a'; x.fill(); } ring(96, '#f8c93e66', 6); ring(60, '#e0501a33');
    const rt = new T3.CanvasTexture(rc); rt.colorSpace = T3.SRGBColorSpace; rt.anisotropy = 4; const rug = new T3.Mesh(new T3.CircleGeometry(.9, 64), new T3.MeshStandardMaterial({ map: rt, roughness: .95 })); rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true; sc.add(rug);
    /* a figure: its pictures are swapped for copies of the game's (see the top of this file). A copy is sent to the card when its picture has arrived, and again if that changes (the recolour) */
    const make = id => {
      if (figs[id]) return figs[id]; let c = null;
      try { if (id === 'me' && CHARS.mine !== 'me') { HERO.pick(null); try { c = HERO.spawn(null); } finally { HERO.pick(CHARS.get(CHARS.mine)); } } else c = HERO.spawn(id === 'me' ? null : CHARS.get(id)); } catch (e) { console.warn('character page: could not make', id, e); return null; }
      const f = figs[id] = { id, c, g: c.g, tex: [], mesh: [], v: 0, drawn: -1, ready: false, t0: performance.now() };
      c.g.traverse(m => { if (!m.isSkinnedMesh) return; f.mesh.push(m); for (const k of ['map', 'normalMap']) { const t = m.material[k]; if (t) { const n = t.clone(); n._sv = -1; m.material[k] = n; f.tex.push(n); } } });
      HERO.poseOther(c, 0, false, .016); c.g.visible = false; sc.add(c.g); return f;
    };
    const sync = f => { let ok = true; for (const t of f.tex) { const im = t.image; if (!im || (im.tagName === 'IMG' && !(im.complete && im.naturalWidth))) { ok = false; continue; } if (t._sv !== t.source.version) { t.needsUpdate = true; t._sv = t.source.version; f.v++; } } f.ready = ok; };
    /* a tile's picture: head and shoulders, drawn in a corner of the page's own canvas and copied out before the page itself is drawn over it */
    const thumb = (f, w, h) => {
      const pr = gl.getPixelRatio(), s = Math.min(TH, w, h), cur = figs[sel]; if (s < 8) return; for (const k in figs) figs[k].g.visible = figs[k] === f; rug.visible = false; const y0 = f.g.rotation.y; f.g.rotation.y = -Math.PI / 2 + .38; f.g.updateMatrixWorld(true);
      f.c.bones[HEAD].getWorldPosition(v3); const hy = v3.y + .02; tcam.position.set(0, hy + .05, 2.5); tcam.lookAt(0, hy - .06, 0);
      gl.setViewport(0, 0, s, s); gl.setScissor(0, 0, s, s); gl.setScissorTest(true); gl.render(sc, tcam); gl.setScissorTest(false); gl.setViewport(0, 0, w, h);
      const p = pics[f.id], px = p.getContext('2d'); px.clearRect(0, 0, TH, TH); px.drawImage(cv, 0, cv.height - s * pr, s * pr, s * pr, 0, 0, TH, TH);
      f.g.rotation.y = y0; rug.visible = true; for (const k in figs) figs[k].g.visible = figs[k] === cur; f.drawn = f.v; if (f.ready) done[f.id] = true;
    };
    let raf = 0, last = performance.now(), yaw = .35, goal = .35, hold = 0, drag = null, W = 0, H = 0, dead = false; const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const size = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; gl.setSize(w, h, false); cam.aspect = w / h; const t = Math.tan(14 * Math.PI / 180), d = Math.max(1.3 / t, .8 / (t * cam.aspect)); cam.position.set(0, 1.45, d); cam.lookAt(0, .82, 0); cam.updateProjectionMatrix(); };
    const frame = now => {
      if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000) || 0; last = now; size(); if (!W) return;
      const f = figs[sel] || make(sel);
      if (!drag) { hold -= dt; if (hold <= 0 && !still) goal += dt * .32; yaw += (goal - yaw) * Math.min(1, dt * 9); }
      for (const k in figs) { const o = figs[k]; sync(o); o.g.visible = o === f; }
      for (const k in figs) { const o = figs[k]; if (o.drawn !== o.v && (o.ready || now - o.t0 > 2500) || o.drawn < 0 && now - o.t0 > 2500) thumb(o, W, H); }
      if (f) { HERO.poseOther(f.c, 0, false, dt); f.g.rotation.y = yaw - Math.PI / 2; }
      gl.render(sc, cam);
    };
    const down = e => { if (e.button) return; drag = { x: e.clientX, y: yaw, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) { } cv.classList.add('drag'); },
      move = e => { if (drag && e.pointerId === drag.id) goal = yaw = drag.y + (e.clientX - drag.x) * .011; }, up = e => { if (drag && e.pointerId === drag.id) { drag = null; hold = 2.5; cv.classList.remove('drag'); } };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    raf = requestAnimationFrame(frame); const more = () => { if (dead) return; if (queue.length) make(queue.shift()); if (queue.length) setTimeout(more, 40); };   /* the other figures, one at a time, so the page opens at once */
    return {
      want(id) { if (!figs[id]) make(id); }, nudge(d) { goal += d * Math.PI / 4; hold = 3; }, need(ids) { for (const id of ids) if (!figs[id] && !queue.includes(id)) queue.push(id); setTimeout(more, 120); },
      end() {
        dead = true; cancelAnimationFrame(raf);
        for (const k in figs) { const f = figs[k]; sc.remove(f.g); for (const t of f.tex) t.dispose(); for (const m of f.mesh) { m.geometry.dispose(); m.material.dispose(); if (m.skeleton) m.skeleton.dispose(); } delete figs[k]; }
        rug.geometry.dispose(); rug.material.dispose(); rt.dispose(); sun.shadow.dispose(); gl.renderLists.dispose(); gl.dispose(); gl.forceContextLoss(); cv.remove();
      }
    };
  };

  const key = e => {
    if (!me.on) return; const k = e.key; e.stopPropagation(); if (e.type !== 'keydown' || k === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation();
    if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); step(-1); } else if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (k === 'Escape') { e.preventDefault(); close(); } else if (k === 'Enter') { e.preventDefault(); if (!e.repeat) e.target && e.target.id === 'cpX' ? close() : save(); }
  };
  for (const t of ['keydown', 'keyup', 'keypress']) addEventListener(t, key, true);

  function open() {
    if (me.on || typeof CHARS === 'undefined' || !all().length) return; if (!root) build(); me.on = true; was = document.activeElement; sel = def(CHARS.mine).id;
    const menu = document.getElementById('menu'); if (menu) { inertWas = menu.inert; menu.inert = true; } root.hidden = false; root.scrollTop = 0; show();
    R = three(); if (R) { R.want(sel); R.need(all().map(c => c.id).filter(id => !done[id])); } else note.textContent = 'The 3D view could not start here; you can still pick by name.';
    const b = tiles().find(t => t.dataset.id === sel); if (b) b.focus({ preventScroll: true });
  }
  function close() {
    if (!me.on) return; me.on = false; if (R) { R.end(); R = null; } root.hidden = true; const menu = document.getElementById('menu'); if (menu) menu.inert = inertWas;
    if (was && was.focus) try { was.focus({ preventScroll: true }); } catch (e) { } was = null;
  }
  me.open = open; me.close = close;
  return me;
})();
