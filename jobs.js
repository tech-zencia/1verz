/* Free roam work: rickshaw rides, food deliveries, eight story missions, money and saving.
   Uses only the shared API in tools/ROAM.md. Functions of gps.js and vehicles.js are optional: every call is checked. */
'use strict';
const JOBS = (() => {
  const KEY = 'jobs', TAU = Math.PI * 2, has = {
    gps: () => typeof gpsSet === 'function', route: () => typeof gpsRoute === 'function', near: () => typeof gpsNearest === 'function',
    mark: () => typeof gpsMark === 'function', cars: () => typeof VEHICLES !== 'undefined',
  };
  const rs = v => '₹' + Math.round(v).toLocaleString('en-IN'), pick = a => a[Math.random() * a.length | 0], hyp = Math.hypot;
  const mins = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };

  /* ---------- saving: anything missing or damaged falls back to a fresh start ---------- */
  const FRESH = { money: 500, done: 0, rides: 0, drops: 0 };
  function load() {
    let d = null; try { d = store.get(KEY, null); } catch { }
    const num = (v, def, hi) => typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(hi, Math.floor(v)) : def;
    if (!d || typeof d !== 'object') d = {};
    return { money: num(d.money, FRESH.money, 1e9), done: num(d.done, 0, STORY.length), rides: num(d.rides, 0, 1e6), drops: num(d.drops, 0, 1e6) };
  }
  let P = { ...FRESH }, savedMoney = -1;
  function save() { const m = isFinite(RM.money) ? Math.max(0, Math.round(RM.money)) : P.money; P.money = savedMoney = m; try { store.set(KEY, { ...P }); } catch { } }
  function pay(v) { RM.money = Math.round((isFinite(RM.money) ? RM.money : 0) + v); save(); [784, 1047, 1319].forEach((f, i) => S.note(f, i * .09, .35, .12)); }

  /* ---------- spots at the edge of a drivable road ---------- */
  let SEG = null, RIV = null;
  function segments() { SEG = []; RIV = []; for (const [w, k, a] of D.roads) for (let i = 2; i < a.length; i += 2) { const x = a[i - 2], z = a[i - 1], dx = a[i] - x, dz = a[i + 1] - z, l = hyp(dx, dz); if (l > .3) (k < 2 ? SEG : RIV).push([x, z, dx / l, dz / l, l, w, k]); } }
  const segD = (s, x, z) => { const t = clamp((x - s[0]) * s[2] + (z - s[1]) * s[3], 0, s[4]); return [hyp(s[0] + s[2] * t - x, s[1] + s[3] * t - z), t]; };
  function near(x, z) {
    if (has.near()) return gpsNearest(x, z);
    if (!SEG) segments(); let b = null, bd = 1e9, bt = 0; for (const s of SEG) { if (Math.abs(s[0] - x) - s[4] > bd || Math.abs(s[1] - z) - s[4] > bd) continue; const [d, t] = segD(s, x, z); if (d < bd) { bd = d; b = s; bt = t; } }
    return b && { x: b[0] + b[2] * bt, z: b[1] + b[3] * bt, tx: b[2], tz: b[3], w: b[5], d: bd, one: b[6] === 1 };
  }
  const wet = (x, z) => { if (!SEG) segments(); for (const s of RIV) if (segD(s, x, z)[0] < (s[6] === 3 ? 95 : s[5] / 2 + 2)) return true; return false; };
  /* stairs, lifts and gates of the metro stand on the footpath beside each station */
  const atStation = (x, z) => ST.some(q => { const p = at(q.s), dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.tx + dz * p.tz) < 78 && Math.abs(dx * p.tz - dz * p.tx) < 26; });
  function edge(n, side) {                            // side 1 = left of the legal direction (India drives on the left), -1 = the other side
    const lx = n.tz * side, lz = -n.tx * side, a = n.w / 2 - 1.2, b = n.w / 2 + 1, s = { x: n.x + lx * a, z: n.z + lz * a, px: n.x + lx * b, pz: n.z + lz * b, tx: n.tx * side, tz: n.tz * side };
    s.yaw = Math.atan2(s.tz, s.tx); s.face = Math.atan2(-lz, -lx);
    if (typeof FO !== 'undefined' && (FO.find(s.x, s.z) || FO.find(s.px, s.pz))) return null;      // not on or under a flyover
    if (!onRoad(s.x, s.z, -.6) || blocked(s.x, 1, s.z) || blocked(s.px, 1, s.pz) || onRoad(s.px, s.pz, .3)) return null;
    if (lineD(s.x, s.z) < 6 || lineD(s.px, s.pz) < 7 || atStation(s.px, s.pz) || wet(s.px, s.pz)) return null;
    if (typeof pushOut === 'function' && (pushOut(s.x, s.z, 1).hit || pushOut(s.px, s.pz, .35).hit)) return null;      // the core's exact outlines
    const m = near(s.x, s.z); if (!m || m.one && (m.tx * s.tx + m.tz * s.tz < .7 || (s.x - m.x) * m.tz - (s.z - m.z) * m.tx < 0)) return null;      // at a junction another road may be nearer
    if (typeof SPOTS !== 'undefined') for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const q of SPOTS.get((Math.floor(s.x / 150) + i) + ',' + (Math.floor(s.z / 150) + j)) || []) if (hyp(q.x - s.x, q.z - s.z) < 4.5 || hyp(q.x - s.px, q.z - s.pz) < 1.6) return null;      // something is parked there
    for (const e of [-6, 6]) if (!onRoad(s.x + s.tx * e, s.z + s.tz * e, .5)) return null;            // room for a vehicle to stand
    return s;
  }
  function spot(x, z, reach = 320) {
    for (let r = 0; r <= reach; r += r < 60 ? 12 : 26) for (let i = 0, k = r ? 12 : 1; i < k; i++) {
      const a = i / k * TAU + r, n = near(x + Math.cos(a) * r, z + Math.sin(a) * r); if (!n || n.d > 90) continue;
      for (const side of n.one ? [1] : ((x - n.x) * n.tz - (z - n.z) * n.tx >= 0 ? [1, -1] : [-1, 1])) { const s = edge(n, side); if (s) return s; }
    } return null;
  }
  const byLine = (s, ds = 0, n = 0) => { const p = at(clamp(s + ds, 5, LEN - 5)); return [p.x - p.tz * n, p.z + p.tx * n]; };
  const stSpot = (i, ds, n) => spot(...byLine(ST[i].s, ds, n), 600);
  function routeLen(ax, az, bx, bz) { if (has.route()) { const r = gpsRoute(ax, az, bx, bz); return r ? r.len : null; } return hyp(ax - bx, az - bz) * 1.35; }

  /* real places a passenger can ask for */
  const NICE = { 'Lucknow Charbagh Station': 'Charbagh railway station', 'Lucknow Metro Depot': 'Metro depot', 'Jama Masjid Munshipuliya,Indira Nagar': 'Jama Masjid, Munshipulia', 'GPO Lucknow': 'GPO' };
  let PLACES = [];
  function places() {
    if (PLACES.length) return; for (const q of ST) { const s = stSpot(q.i, 95, 12) || stSpot(q.i, -95, -12); if (s) PLACES.push({ name: q.en + (/Station$/.test(q.en) ? '' : ' metro station'), hi: q.hi, s }); }
    for (const [s, k, n] of D.marks) { if (n === 'Jai Jagat') continue; const e = spot(...byLine(s, 0, k * 30), 260); if (e) PLACES.push({ name: NICE[n] || n, hi: '', s: e }); }
  }
  const closest = (x, z) => { let b = PLACES[0], d = 1e9; for (const p of PLACES) { const q = hyp(p.s.x - x, p.s.z - z); if (q < d) { d = q; b = p; } } return b ? b.name.replace(' metro station', '') : 'the city'; };

  /* ---------- people and ground markers ---------- */
  let root = null, geoRing, geoTip, matRing, matMan; const marks = new Map(), geoMan = {};
  function merge(parts) {
    const p = [], n = [], c = [], k = new T3.Color(); for (const [g0, colour] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes; k.set(colour); p.push(...a.position.array); n.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) c.push(k.r, k.g, k.b); g.dispose(); g0.dispose(); }
    const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); o.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return o;
  }
  const LOOKS = [['#d8453a', '#f4ede0', 1], ['#2f6f9f', '#3a3d46', 0], ['#e6a62c', '#7d2f56', 1], ['#f1ece0', '#6d6250', 0], ['#3d8b62', '#e9dfc8', 1], ['#7a4a8c', '#2c3340', 0]];
  function man(i) {                                    // faces +x, stands on y = 0; the right arm is separate so that it can wave
    i %= LOOKS.length; if (geoMan[i]) return geoMan[i]; const [top, low, dress] = LOOKS[i], skin = pick(['#a9744f', '#8f5f3f', '#b98560']), P3 = [], put = (g, c, x, y, z, rx = 0) => P3.push([g.rotateX(rx).translate(x, y, z), c]);
    if (dress) { put(new T3.CylinderGeometry(.16, .27, .86, 10), top, 0, .55, 0); for (const z of [-.09, .09]) put(new T3.CylinderGeometry(.06, .05, .2, 6), low, 0, .1, z); } else for (const z of [-.1, .1]) put(new T3.CylinderGeometry(.085, .07, .84, 8), low, 0, .43, z);
    for (const z of [-.1, .1]) put(new T3.BoxGeometry(.24, .07, .1), '#2b211b', .04, .035, z);
    put(new T3.CylinderGeometry(.21, .17, .58, 10).scale(.72, 1, 1), top, 0, 1.13, 0); put(new T3.CylinderGeometry(.055, .06, .12, 8), skin, 0, 1.46, 0); put(new T3.SphereGeometry(.115, 12, 9).scale(1, 1.18, .92), skin, 0, 1.6, 0); put(new T3.SphereGeometry(.122, 12, 9).scale(1, 1.02, .98), '#1d1613', -.028, 1.645, 0);
    if (dress) put(new T3.BoxGeometry(.05, .66, .16).rotateZ(.05), low, .14, 1.02, -.04, .28);
    put(new T3.CylinderGeometry(.05, .042, .56, 7), top, 0, 1.1, -.245, -.1); put(new T3.SphereGeometry(.048, 7, 6), skin, 0, .8, -.275);
    const arm = merge([[new T3.CylinderGeometry(.05, .042, .5, 7).translate(0, -.25, 0), top], [new T3.SphereGeometry(.05, 7, 6).translate(0, -.54, 0), skin]]);
    return geoMan[i] = [merge(P3), arm];
  }
  function build() {
    root = new T3.Group(); (typeof surface === 'undefined' ? scene : surface).add(root); geoRing = new T3.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0); const a = geoRing.attributes.position, c = []; for (let i = 0; i < a.count; i++) c.push(1, 1, 1, a.getY(i) > .5 ? 0 : .75); geoRing.setAttribute('color', new T3.Float32BufferAttribute(c, 4));
    geoTip = new T3.ConeGeometry(.36, .75, 4).rotateX(Math.PI); matRing = {}; matMan = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide });
  }
  const ringMat = c => matRing[c] = matRing[c] || [new T3.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, side: T3.DoubleSide, depthWrite: false, fog: false }), new T3.MeshBasicMaterial({ color: c, fog: false })];
  function put(id, s, o = {}) {                        // o: colour, r radius, who person number, kind and label for the map
    drop(id); if (!root) return; const g = new T3.Group(), [mr, mt] = ringMat(o.colour || '#f8c93e'), m = { s, g, who: null }; g.position.set(s.x, .17, s.z);
    const r = o.r || 2.6; m.ring = new T3.Mesh(geoRing, mr); m.ring.scale.set(r, 1.5, r); m.ring.renderOrder = 3; m.tip = new T3.Mesh(geoTip, mt); m.tip.position.y = 4; g.add(m.ring, m.tip);
    if (o.who !== undefined) { const [b, arm] = man(o.who); m.who = new T3.Group(); const body = new T3.Mesh(b, matMan); m.arm = new T3.Mesh(arm, matMan); m.arm.position.set(0, 1.36, .24); body.castShadow = true; m.who.add(body, m.arm); m.who.position.set(s.px - s.x, .12, s.pz - s.z); m.who.rotation.y = -s.face; g.add(m.who); }
    root.add(g); marks.set(id, m); if (has.mark()) gpsMark(id, s.x, s.z, o.kind || 'job', o.label || '');
  }
  function drop(id) { const m = marks.get(id); if (!m) return; root && root.remove(m.g); marks.delete(id); if (has.mark()) gpsMark(id, null); }
  function animate() {
    root.visible = true;
    const t = RM.t || performance.now() / 1000; for (const m of marks.values()) { const d = hyp(m.s.x - RM.x, m.s.z - RM.z); m.g.visible = d < 480 && !RM.metro; if (!m.g.visible) continue; m.tip.position.y = 3.6 + Math.sin(t * 2.4) * .3; m.tip.rotation.y = t * 1.5; if (m.who) { m.who.visible = d < 170; m.arm.rotation.x = d < 45 ? -2.5 + Math.sin(t * 7) * .35 : -.12; } }
  }

  /* ---------- where the player is ---------- */
  const flat = () => !RM.metro && Math.abs(RM.y || 0) < 3, dist = s => hyp(s.x - RM.x, s.z - RM.z);
  const halted = () => !RM.veh || Math.abs(RM.veh.v || 0) < .8, reach = () => !RM.veh ? 4 : typeof isBus === 'function' && isBus(RM.veh.kind) ? 11 : 8;
  const here = s => flat() && dist(s) < reach() && halted();
  const plain = k => typeof isBike === 'function' && isBike(k) ? 'bike' : typeof isBus === 'function' && isBus(k) ? 'bus' : typeof VEHICLES !== 'undefined' && VEHICLES[k] && VEHICLES[k].pack ? 'car' : k;                               // any two-wheeler will do
  const kindOf = () => RM.veh ? plain(RM.veh.kind) : null, NAME = { hatch: 'car', car: 'car', auto: 'auto-rickshaw', bike: 'motorbike', erick: 'e-rickshaw', bus: 'bus' };
  const PACE = { hatch: 6, car: 6, auto: 6, bike: 6.5, erick: 3.8, bus: 5, foot: 1.7 };                // average speed in m/s that a time limit allows for
  let mine = [];
  function findCar(kinds, x, z, r) { let b = null, bd = r; for (const v of RM.cars || []) { if (!v || !kinds.includes(plain(v.kind)) || v.hp <= 0) continue; const d = hyp(v.x - x, v.z - z); if (d < bd) { bd = d; b = v; } } return b; }
  /* the kerb near s from which the route to the next place runs straight on, not back or across a divided road */
  const FACE = new Map(); function facing(s, to) {
    if (!s || !to || !has.route()) return s; const key = [s.x, s.z, to.x, to.z].map(Math.round).join(); if (FACE.has(key)) return FACE.get(key);
    const ahead = o => { const r = gpsRoute(o.x, o.z, to.x, to.z), q = r && r.pts.find(p => hyp(p[0] - o.x, p[1] - o.z) > 25); return q ? ((q[0] - o.x) * o.tx + (q[1] - o.z) * o.tz) / hyp(q[0] - o.x, q[1] - o.z) > .4 : !!r; };
    let best = s; if (!ahead(s)) { const C = []; for (let d = -112; d <= 112; d += 14) for (const w of [0, 14, -14, 26, -26]) { const n = near(s.x + s.tx * d - s.tz * w, s.z + s.tz * d + s.tx * w); if (n) for (const side of n.one ? [1] : [1, -1]) { const o = edge(n, side); if (o && hyp(o.x - s.x, o.z - s.z) < 120 && !C.some(q => hyp(q.x - o.x, q.z - o.z) < 3)) C.push(o); } } C.sort((a, b) => hyp(a.x - s.x, a.z - s.z) - hyp(b.x - s.x, b.z - s.z)); best = C.find(ahead) || s; }
    if (FACE.size > 200) FACE.clear(); FACE.set(key, best); return best;
  }
  function needCar(kinds, s, to) {                         // one of these vehicles must stand near s, so that no job can get stuck
    if (RM.veh && kinds.includes(plain(RM.veh.kind))) return RM.veh; const f = findCar(kinds, s.x, s.z, 130); if (f) return f; s = facing(s, to);
    const free = p => onRoad(p.x, p.z, 0) && !blocked(p.x, 1, p.z) && !(typeof others === 'function' ? others() : RM.cars || []).some(v => hyp(v.x - p.x, v.z - p.z) < (kinds[0] === 'bus' ? 8 : 4.5)) && !(typeof pushOut === 'function' && pushOut(p.x, p.z, 1).hit);
    const e = [9, -9, 13, -13, 18, -18, 24, -24, 30, -30, 38, -38].map(d => ({ x: s.x + s.tx * d, z: s.z + s.tz * d })).find(free) || s;
    try {
      if (typeof addVehicle === 'function') {           // the core keeps few vehicles about: make room first
        if (RM.cars.length > 5 && typeof dropVehicle === 'function') { const o = RM.cars.filter(v => v !== RM.veh && hyp(v.x - RM.x, v.z - RM.z) > 80).sort((a, b) => hyp(b.x - RM.x, b.z - RM.z) - hyp(a.x - RM.x, a.z - RM.z))[0]; if (o) dropVehicle(o); }
        return addVehicle(kinds[0], e.x, e.z, s.yaw);
      }
      if (!has.cars() || !VEHICLES[kinds[0]] || !RM.cars) return null;
      const v = { kind: kinds[0], x: e.x, y: .16, z: e.z, yaw: s.yaw, v: 0, steer: 0, hp: 100, g: VEHICLES[kinds[0]].build() }; scene.add(v.g); RM.cars.push(v); mine.push(v); if (typeof poseVehicle === 'function') poseVehicle(v, 0); return v;
    } catch (err) { console.warn('jobs.js could not place a vehicle', err); return null; }
  }
  function moveTo(s) {                                 // back to the start of a job after a failure
    const v = RM.veh; if (v) { v.x = s.x; v.z = s.z; v.yaw = s.yaw; v.v = 0; if (typeof poseVehicle === 'function') poseVehicle(v, 0); } RM.x = v ? s.x : s.px; RM.z = v ? s.z : s.pz; RM.yaw = s.yaw;
  }
  let guide = null;                                    // the point the player is sent to by this file
  function lead(s, label) { if (guide && guide.x === s.x && guide.z === s.z) return; guide = { x: s.x, z: s.z, label }; if (has.gps()) gpsSet(s.x, s.z, label); }
  function unlead() { if (guide && typeof gpsClear === 'function') { const t = typeof gpsTarget !== 'undefined' ? gpsTarget : null; if (!t || hyp(t.x - guide.x, t.z - guide.z) < 1) gpsClear(); } guide = null; }
  function left(s) { if (guide && typeof gpsLeft === 'function' && typeof gpsTarget !== 'undefined' && gpsTarget && hyp(gpsTarget.x - s.x, gpsTarget.z - s.z) < 1) { const v = gpsLeft(); if (isFinite(v) && v > 0) return v; } return dist(s); }

  /* ---------- talk: one short line at a time ---------- */
  let talk = [], talkT = 0; function say(lines) { talk = lines.slice(); talkT = 0; speak(); }
  function speak() { const l = talk[0]; $('jobSay').hidden = !l; if (!l) return; $('jobSay').firstChild.textContent = l[0]; $('jobSay').lastChild.textContent = l[1]; talkT = 1.6 + l[1].length * .055; S.note(520, 0, .08, .05); }
  function nextLine() { if (!talk.length) return false; talk.shift(); speak(); return true; }

  /* ---------- the story ---------- */
  /* a step: at [station, metres along the line, metres to its side], by = vehicles it must be done with ('foot' to walk), time = seconds to spare on top of the drive */
  const G_ = 'Guddu', M_ = 'Meena', Z_ = 'Zoya', N_ = 'Nani', B_ = 'Bablu';
  const STORY = [
    { name: 'Two cups of tea', from: [9, 130, 14], who: 1, by: G_, pay: 100, intro: [[G_, 'Welcome to Lucknow! I am Guddu. I run autos from here.'], [G_, 'Nobody works before tea. The stall is a short walk away. Bring two cups?']], steps: [
      { do: 'go', at: [9, 330, 16], by: 'foot', who: 3, label: 'Tea stall', text: 'Walk to the tea stall', time: 80 },
      { do: 'go', at: [9, 130, 14], by: 'foot', who: 1, label: 'Guddu', text: 'Take the tea back to Guddu while it is hot', time: 60, say: [['Tea seller', 'Two cups, extra ginger. Do not spill them!']] }],
      end: [[G_, 'Perfect. Now we can call it a morning.']] },
    { name: 'Glass bangles', from: [9, 130, 14], who: 1, by: G_, pay: 250, intro: [[G_, 'Take my auto. Meena in Hazratganj is waiting for a box of glass bangles.'], [G_, 'Glass, mind you. Drive as if your grandmother is in the back.']], steps: [
      { do: 'car', by: ['auto'], text: 'Get in the auto-rickshaw' },
      { do: 'go', at: [12, 110, 14], by: ['auto'], who: 2, label: "Meena's shop", text: 'Take the bangles to Meena in Hazratganj', crash: 8 },
      { do: 'go', at: [9, 130, 14], by: ['auto'], who: 1, label: 'Guddu', text: 'Take the sweets back to Guddu at Charbagh', crash: 8, say: [[M_, 'Not one broken! My cousin Sana is getting married this week.'], [M_, 'Give Guddu this box of sweets. And tell him it is not all for him.']] }],
      end: [[G_, 'Only one box? She knows me too well.']] },
    { name: 'Skip the traffic', from: [9, 130, 14], who: 1, by: G_, pay: 300, intro: [[G_, 'Nani lives at Munshipulia, right across the city. These sweets are for her.'], [G_, 'The roads are jammed today. Leave the auto here and take the metro.']], steps: [
      { do: 'in', st: 9, text: 'Go into Charbagh metro station' },
      { do: 'out', st: 20, text: 'Ride to Munshipulia, the last stop, and come out to the street' },
      { do: 'go', at: [20, -110, 14], by: 'foot', who: 4, label: 'Nani', text: 'Walk to Nani with the sweets' }],
      end: [[N_, 'All the way from Charbagh, and still fresh? The metro is a fine thing.'], [N_, 'Come back when you are hungry. No, come back anyway.']] },
    { name: 'While it is hot', from: [20, -110, 14], who: 4, by: N_, pay: 350, intro: [[N_, 'I made kebabs for the whole family, and the family is all over the place!'], [N_, 'Take the motorbike. First Indira Nagar, then Bhootnath. Hurry, they get cold.']], steps: [
      { do: 'car', by: ['bike'], text: 'Get on the motorbike' },
      { do: 'go', at: [19, 110, 14], by: ['bike'], who: 0, label: 'Aunt in Indira Nagar', text: 'Take the first tiffin to Indira Nagar', time: 75 },
      { do: 'go', at: [18, 100, 14], by: ['bike'], who: 3, label: 'Uncle at Bhootnath', text: 'Take the second tiffin to Bhootnath Market', time: 65, say: [['Aunt', 'Still steaming! Uncle is next. He has been phoning me since noon.']] }],
      end: [['Uncle', 'Ah, that smell. I heard you coming two streets away.']] },
    { name: 'Exam at ten', from: [17, 100, 14], who: 2, by: Z_, pay: 400, intro: [[Z_, 'You are the one with the sweets! I am Zoya. My exam starts soon and I overslept.'], [Z_, 'Please, the university. Fast, but I would like to arrive in one piece.']], steps: [
      { do: 'car', by: ['hatch', 'car', 'auto'], text: 'Get in the car with Zoya' },
      { do: 'go', at: [14, -90, -14], by: ['hatch', 'car', 'auto'], label: 'University', text: 'Get Zoya to the university', time: 90, crash: 10 }],
      end: [[Z_, 'Four minutes to spare. If I pass, you get half the credit.']] },
    { name: 'The band on the bus', from: [15, 100, 14], who: 5, by: B_, pay: 500, intro: [[B_, 'Bablu, of the Bablu Brass Band. We play at the wedding, but my players are everywhere.'], [B_, 'We have a bus. We do not have a driver. You see where this is going?']], steps: [
      { do: 'car', by: ['bus'], text: 'Get in the bus' },
      { do: 'go', at: [14, 110, 14], by: ['bus'], who: 3, label: 'Drummers', text: 'Pick up the drummers at the university', crash: 12 },
      { do: 'go', at: [13, 110, 14], by: ['bus'], who: 1, label: 'Trumpets', text: 'Pick up the trumpets at KD Singh Babu Stadium', crash: 12, say: [['Drummer', 'Mind the potholes. The big drum rolls.']] },
      { do: 'go', at: [12, 110, 14], by: ['bus'], label: 'Rehearsal', text: 'Take the band to Hazratganj', crash: 12, say: [[B_, 'All here! Somebody play something.'], ['Trumpet', 'Not in the bus, Bablu.']] }],
      end: [[B_, 'You drive in perfect time. Ever thought of the tambourine?']] },
    { name: 'The left-behind trunk', from: [12, 110, 14], who: 2, by: M_, pay: 600, intro: [[M_, 'Disaster. The trunk with the wedding clothes was left at Alambagh Bus Station.'], [M_, 'Take the metro there. An e-rickshaw will bring you and the trunk to Charbagh.']], steps: [
      { do: 'in', st: 12, text: 'Go into Hazratganj metro station' },
      { do: 'out', st: 6, text: 'Ride to Alambagh Bus Station and come out to the street' },
      { do: 'go', at: [6, 110, 14], by: 'foot', who: 5, label: 'Lost property', text: 'Fetch the trunk' },
      { do: 'car', by: ['erick'], text: 'Load the trunk into the e-rickshaw', say: [['Porter', 'Heavy! What is in here, the whole wedding?']] },
      { do: 'go', at: [9, 130, 14], by: ['erick'], who: 1, label: 'Guddu', text: 'Bring the trunk to Guddu at Charbagh', crash: 10 }],
      end: [[G_, 'An e-rickshaw! Quiet, isn\'t it? Do not tell my autos I said that.']] },
    { name: 'The big evening', from: [9, 130, 14], who: 1, by: G_, pay: 1500, intro: [[G_, 'Today is the day. The good car is washed and it is yours tonight.'], [G_, 'Collect Meena, then Zoya, and bring them to the garden at Badshah Nagar.']], steps: [
      { do: 'car', by: ['car', 'hatch'], text: 'Get in the car' },
      { do: 'go', at: [12, 110, 14], by: ['car', 'hatch'], who: 2, label: 'Meena', text: 'Pick up Meena in Hazratganj', time: 110, crash: 10 },
      { do: 'go', at: [14, -90, -14], by: ['car', 'hatch'], who: 0, label: 'Zoya', text: 'Pick up Zoya at the university', time: 100, crash: 10, say: [[M_, 'Careful with the cake. Yes, there is also a cake.']] },
      { do: 'go', at: [16, 100, 14], by: ['car', 'hatch'], who: 4, label: 'Wedding garden', text: 'Bring everyone to the garden at Badshah Nagar', time: 100, crash: 10, say: [[Z_, 'I passed! Drive, drive, I will tell you on the way.']] }],
      end: [[N_, 'There you are. Everybody is here because of you.'], [G_, 'You came with one bag, and now half of Lucknow knows your name.'], [B_, 'Band! From the top!']] },
  ];
  const SPOTC = new Map(), anchor = a => { const k = a.join(); if (!SPOTC.has(k)) SPOTC.set(k, stSpot(...a)); return SPOTC.get(k); };

  const SHOPS = [
    { name: 'Zaika Gali Kebabs', food: 'kebabs', at: [12, -110, -14], who: 3 }, { name: 'Teen Bhai Kulcha', food: 'kulcha', at: [9, -120, -14], who: 1 },
    { name: 'Garam Tawa Corner', food: 'kebabs', at: [5, 120, -14], who: 5 }, { name: 'Misri & Malai Sweets', food: 'sweets', at: [19, -120, -14], who: 2 }];
  const PEOPLE = ['Farah', 'Imran', 'Neha', 'Rohit', 'Shalini', 'Arif', 'Kavita', 'Danish', 'Pooja', 'Sameer'];

  /* ---------- the job in hand ---------- */
  let J = null, fail = null, menu = false, wait = [], tryT = 0, miss = 0, note = '', noteT = 0, carT = 0, wasMetro = false, crashT = 0;
  const tell = (m, t = 5) => { note = m; noteT = t; };
  function idle() {                                    // show what is on offer when nothing is in hand
    J = null; unlead(); drop('job-goal'); drop('job-car'); const m = STORY[P.done]; if (m) { const s = anchor(m.from); if (s) put('job-story', s, { who: m.who, label: `${m.by}: ${m.name}` }); }
    SHOPS.forEach((h, i) => { const s = anchor(h.at); if (s) put('job-shop' + i, s, { who: h.who, colour: '#ee7420', label: h.name }); });
  }
  function busy() { drop('job-story'); SHOPS.forEach((_, i) => drop('job-shop' + i)); clearWait(); menu = false; fail = null; }
  function clearWait() { for (const w of wait) drop(w.id); wait = []; }
  function goal(s, label, who, kind = 'drop') { put('job-goal', s, { who, kind, label, colour: '#4fd08a', r: 3 }); lead(s, label); }
  function cancel(msg) { if (!J) return; talk = []; speak(); idle(); if (msg) tell(msg); }
  function lose(why) { const j = J; talk = []; speak(); drop('job-goal'); drop('job-car'); unlead(); J = null; fail = { why, j, t: 120 }; menu = false; S.note(330, 0, .3, .12); S.note(247, .22, .5, .12); }
  function retry() { if (!fail) return; if (RM.metro) return tell('Come out of the metro first, then try again.'); const j = fail.j; fail = null; if (j.type === 'story') { moveTo(anchor(STORY[j.m].from)); begin(true); } else if (j.type === 'food') { moveTo(j.from); order(j.shop, j.to); } }
  function giveUp() { fail = null; idle(); }

  /* rides */
  const RIDE = { auto: { base: 30, km: 16, far: 6500 }, erick: { base: 15, km: 12, far: 2800 } };
  function seekFares(dt) {
    const r = RIDE[kindOf()]; if (J || fail || !r || !flat()) { if (wait.length && !RIDE[kindOf()]) clearWait(); return; }
    wait = wait.filter(w => { if (dist(w.s) < 520) return true; drop(w.id); return false; });
    if ((tryT -= dt) < 0 && wait.length < 3) {
      tryT = miss > 8 ? .3 : .7; const a = RM.veh.yaw + (Math.random() - .5) * (wait.length || miss > 8 ? TAU : 2.2), d = 70 + Math.random() * 260, x = RM.x + Math.cos(a) * d, z = RM.z + Math.sin(a) * d, n = near(x, z); miss++;
      if (n && n.d < 60) { const s = edge(n, n.one || Math.random() < .5 ? 1 : -1); if (s && dist(s) > 35 && !wait.some(w => hyp(w.s.x - s.x, w.s.z - s.z) < 45)) { const l = routeLen(RM.x, RM.z, s.x, s.z); if (l !== null && l < 1100) { const w = { id: 'job-fare' + (seekFares.n = (seekFares.n || 0) + 1), s, who: Math.random() * LOOKS.length | 0 }; wait.push(w); miss = 0; put(w.id, s, { who: w.who, label: 'Passenger' }); } } }
    }
    for (const w of wait) if (here(w.s)) { hail(w); break; }
  }
  function hail(w) {
    const r = RIDE[kindOf()]; let best = null; for (let i = 0; i < 8 && !best; i++) { const p = pick(PLACES), d = hyp(p.s.x - w.s.x, p.s.z - w.s.z); if (d < 500 || d > r.far) continue; const l = routeLen(w.s.x, w.s.z, p.s.x, p.s.z); if (l !== null && l < d * 2 + 900) best = { p, l }; }
    if (!best) { const near2 = PLACES.map(p => [p, hyp(p.s.x - w.s.x, p.s.z - w.s.z)]).filter(q => q[1] > 250).sort((a, b) => a[1] - b[1]).slice(0, 4); for (const [p] of near2) { const l = routeLen(w.s.x, w.s.z, p.s.x, p.s.z); if (l !== null) { best = { p, l }; break; } } }
    drop(w.id); wait = wait.filter(q => q !== w); if (!best) { tell('Too far for this passenger. They will wait for someone else.'); return; }
    busy(); const { p, l } = best; J = { type: 'ride', to: p.s, name: p.name, len: l, base: r.base + l / 1000 * r.km, t: 0, par: l / PACE[kindOf()] + 25, bumps: 0, out: 0, by: kindOf() };
    goal(p.s, p.name); say([['Passenger', pick([`${p.name}, chalenge?`, `${p.name}, please.`, `Namaste. ${p.name}, and no hurry. Well, a small hurry.`, `Can you take me to ${p.name}?`]) + (p.hi && Math.random() < .5 ? ` (${p.hi})` : '')]]); S.note(660, 0, .2, .1);
  }
  const fareNow = j => { const quick = clamp(1.6 - j.t / j.par, 0, 1), tip = j.base * .4 * Math.min(1, quick * 1.6), cut = Math.min(.6, j.bumps * .1); return { tip, cut, sum: Math.round((j.base + tip) * (1 - cut)) }; };
  function ride(dt) {
    const j = J; j.t += dt; if (kindOf() !== j.by) { if ((j.out += dt) > 40) { cancel('Your passenger gave up waiting and walked.'); return; } } else j.out = 0;
    if (kindOf() === j.by && here(j.to)) { const f = fareNow(j); P.rides++; pay(f.sum); idle(); tell(`Fare ${rs(f.sum)}` + (f.tip >= 1 ? `, with a tip of ${rs(f.tip * (1 - f.cut))}` : '') + (f.cut ? `. ${Math.round(f.cut * 100)}% off for the bumps` : '')); }
  }

  /* food */
  function order(i, to) {
    const h = SHOPS[i], from = anchor(h.at); let l = null; if (to) l = routeLen(from.x, from.z, to.x, to.z);
    for (let k = 0; k < 30 && !to; k++) { const a = Math.random() * TAU, d = 700 + Math.random() * 1900, s = spot(from.x + Math.cos(a) * d, from.z + Math.sin(a) * d, 60); if (!s || hyp(s.x - from.x, s.z - from.z) < 450) continue; const q = routeLen(from.x, from.z, s.x, s.z); if (q !== null && q < 5200) { to = s; l = q; } }
    if (!to || l === null) { tell('No orders right now. Try again in a moment.'); return false; }
    busy(); J = { type: 'food', shop: i, from, to, len: l, who: pick(PEOPLE), where: closest(to.x, to.z), heat: 100, spill: 0, cool: 100 / ((l / PACE.bike + 35) * 1.7), pay: 40 + l / 1000 * 18, t: 0 };
    needCar(['bike'], from, to); goal(to, `${J.who}, near ${J.where}`, Math.random() * LOOKS.length | 0); say([[h.name, `${h.food[0].toUpperCase() + h.food.slice(1)} for ${J.who}, near ${J.where}. Go while they are hot!`]]); return true;
  }
  function food(dt) {
    const j = J; j.t += dt; j.heat -= j.cool * dt; if (j.heat <= 0) return lose(`The ${SHOPS[j.shop].food} went cold.`); if (RM.veh && kindOf() !== 'bike') return;
    if (here(j.to)) { const tip = j.pay * .7 * clamp((j.heat - 15) / 60, 0, 1) * Math.max(0, 1 - j.spill * .15), sum = Math.round(j.pay + tip); P.drops++; pay(sum); idle(); tell(`${j.who} paid ${rs(sum)}` + (tip >= 1 ? `, with a tip of ${rs(tip)}` : `. No tip, the food was ${j.spill > 3 ? 'shaken' : 'cooling'}`)); }
  }

  /* missions */
  function begin() { const m = P.done, q = STORY[m]; if (!q) return; busy(); J = { type: 'story', m, i: -1, bumps: 0, t: 0, limit: 0 }; next(); say(q.intro.concat(talk)); }
  function next() {
    const j = J, q = STORY[j.m]; j.i++; j.bumps = 0; j.t = 0; j.limit = 0; j.len = 0; drop('job-goal'); drop('job-car'); const c = q.steps[j.i];
    if (!c) { P.done = j.m + 1; pay(q.pay); idle(); say(q.end); tell(`Mission complete: ${q.name}. ${rs(q.pay)}`, 8); [523, 659, 784, 1047].forEach((f, i) => S.note(f, i * .14, .6, .14)); return; }
    const nx = q.steps[j.i + 1]; j.at = !c.at ? null : Array.isArray(c.by) && nx && nx.at ? facing(anchor(c.at), anchor(nx.at)) : anchor(c.at); if (c.say) say(c.say);
    if (c.do === 'go') { goal(j.at, c.label, c.who); if (c.time) { const l = routeLen(RM.x, RM.z, j.at.x, j.at.z) ?? dist(j.at) * 1.8; j.limit = l / PACE[c.by === 'foot' ? 'foot' : c.by[0]] + c.time; } }
    else if (c.do === 'car') { j.near = j.i ? { ...anchor(STORY[j.m].steps[j.i - 1].at || q.from) } : anchor(q.from); carT = 0; }
    else { const e = byLine(ST[c.st].s), s = { x: e[0], z: e[1] }; if (c.do === 'in') lead(s, ST[c.st].en + ' metro station'); else unlead(); }
  }
  const atSt = (i, r) => { const p = at(ST[i].s); return hyp(p.x - RM.x, p.z - RM.z) < r; };
  function story(dt) {
    const j = J, c = STORY[j.m].steps[j.i], by = Array.isArray(c.by) ? c.by : null;
    if (by && c.do === 'go' && !RM.veh || c.do === 'car') { if ((carT -= dt) < 0 && flat()) { carT = 4; const o = c.do === 'car' ? j.near : { x: RM.x, z: RM.z }; let v = findCar(by, o.x, o.z, c.do === 'car' ? 130 : 200); if (!v && !(RM.veh && by.includes(kindOf()))) { const s = c.do === 'car' ? j.near : spot(RM.x, RM.z); const nx = STORY[j.m].steps[j.i + 1]; if (s) v = needCar(by, s, c.do === 'car' ? nx && nx.at && anchor(nx.at) : j.at); } if (v && c.do === 'car' && v !== RM.veh) { if (has.mark()) gpsMark('job-car', v.x, v.z, 'car', NAME[v.kind]); lead(v, NAME[v.kind]); } } }
    if (c.do === 'car') { if (by.includes(kindOf())) { if (has.mark()) gpsMark('job-car', null); next(); } return; }
    if (c.do === 'in') { if (RM.metro && !wasMetro) { if (atSt(c.st, 320)) next(); else tell(`This is the wrong station. Go to ${ST[c.st].en}.`); } return; }
    if (c.do === 'out') { if (RM.veh) return lose('You took the road and got stuck in the traffic.'); if (!RM.metro && wasMetro) { if (atSt(c.st, 380)) next(); else if (!atSt(STORY[j.m].steps[j.i - 1].st, 380)) tell(`This is not ${ST[c.st].en}. Go back in and ride on.`, 7); } return; }
    if (j.limit && !talk.length && (j.t += dt) > j.limit) return lose('You ran out of time.');
    if (by ? by.includes(kindOf()) && here(j.at) : !RM.veh && here(j.at)) next();
  }
  /* the core sends no tick or hud while the player is inside the metro, so this looks four times a second */
  function poll() {
    if (!root || !RM.metro) return; root.visible = false; noteT -= .25; if (talk.length && (talkT -= .25) <= 0) nextLine(); if (menu && !J) menu = false;
    if (J && J.type === 'story') story(0); wasMetro = true; draw(); lay();
  }
  setInterval(poll, 250);
  function bump(v, speed) {
    if (!J || v !== RM.veh || !(speed > 5)) return; const again = crashT > (speed > 9 ? 2 : 0); crashT = 3; if (again) return;      // light touches are free, and nudging about in one jam counts once
    const n = speed > 9 ? 2 : 1; if (J.type === 'ride') { J.bumps += n; if (J.bumps === n) say([['Passenger', pick(['Careful, please!', 'Slowly! I have eggs in this bag.', 'Oh! Was that a wall?'])]]); }
    else if (J.type === 'food') { J.spill += n; if (J.spill === n) say([['You', 'The box! Some of it spilled.']]); } else { J.bumps++; const c = STORY[J.m].steps[J.i]; if (c && c.crash && J.bumps > c.crash) lose('Too many knocks. Drive more gently.'); }
  }

  /* ---------- panels ---------- */
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#jobs{position:fixed;inset:0;pointer-events:none;font-variant-numeric:tabular-nums}#jobs>*{position:absolute}#jobs button{pointer-events:auto}
#jobCash{display:flex;align-items:center;justify-content:space-between;gap:8px;width:176px;padding:0 12px;background:var(--ink);border-bottom:4px solid var(--red);font-size:20px;line-height:1}#jobCash small{font-size:14px;opacity:.85}#jobCash:hover{background:#3a3f47}
#jobBox{width:260px;background:var(--ink);border-bottom:6px solid var(--red);border-radius:6px;padding:8px 14px 10px}#jobBox b{display:block;font-size:18px;line-height:1.2}#jobBox p{margin:2px 0 0;font-size:16px;font-weight:400;line-height:1.3}
#jobNum{display:flex;justify-content:space-between;gap:10px;margin-top:4px;font-size:17px}#jobNum .low{color:var(--yel)}#jobBar{height:7px;margin-top:5px;border-radius:3px;background:#4a4e55;overflow:hidden}#jobBar i{display:block;height:100%;background:var(--yel)}
#jobBtn{display:grid;gap:6px;margin-top:8px}#jobBtn button{background:#4a4e55;text-align:left;padding:4px 10px;font-size:15px;line-height:1.2}#jobBtn button:hover{background:#5b606a}#jobBtn button.hot{background:var(--yel);color:var(--ink)}
#jobSay{left:50%;transform:translateX(-50%);bottom:222px;width:max-content;max-width:min(520px,calc(100vw - 24px));padding:8px 18px 10px;border-radius:6px;background:#23262be6;text-align:center;font-weight:400;font-size:18px;line-height:1.3}#jobSay b{display:block;color:var(--yel);font-size:15px}
#jobs.phone #jobCash{width:104px;padding:0 9px;font-size:17px}#jobs.phone #jobCash small{display:none}#jobs.phone #jobBox{padding:6px 10px 7px;border-bottom-width:4px}#jobs.phone #jobBox b{font-size:16px}#jobs.phone #jobBox p{font-size:14px}#jobs.phone #jobNum{font-size:15px;margin-top:2px}
#jobs.phone #jobSay{bottom:284px;font-size:16px;padding:6px 14px 8px}#jobs.low #jobSay{bottom:112px;max-width:calc(100vw - 340px)}#jobs.low.talk #jobBox{display:none}#jobs.low #jobBtn{grid-template-columns:1fr 1fr}` }));
  const ui = document.createElement('div'); ui.id = 'jobs'; ui.hidden = true; ui.innerHTML = '<button id="jobCash" title="Jobs (J)"><span></span><small></small></button><div id="jobBox" hidden><b></b><p></p><div id="jobNum"><span></span><span></span></div><div id="jobBar"><i></i></div><div id="jobBtn"></div></div><div id="jobSay" role="status" hidden><b></b><span></span></div>'; $('hud').after(ui);
  $('jobCash').lastChild.textContent = coarse ? 'Jobs' : 'Jobs (J)'; $('jobCash').addEventListener('click', e => { e.currentTarget.blur(); toggle(); });
  let shown = '', btns = [], uiT = 0, cash = -1, layT = 0;
  const put1 = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function toggle() { if (fail) return retry(); menu = !menu; draw(); }
  function options() {
    if (fail) return [['Try again', retry, 1], ['Leave it', giveUp]]; if (!menu) return []; if (J) return [['Leave this job', () => { menu = false; cancel('Job cancelled.'); }], ['Keep going', () => { menu = false; }, 1]];
    const o = [], m = STORY[P.done], go = (s, l) => () => { menu = false; lead(s, l); tell(`Follow the route to ${l}.`); };
    if (m && anchor(m.from)) o.push([`Mission ${P.done + 1}: ${m.name}`, go(anchor(m.from), m.by), 1]);
    let b = -1, bd = 1e9; SHOPS.forEach((h, i) => { const s = anchor(h.at); if (s && dist(s) < bd) { bd = dist(s); b = i; } }); if (b >= 0) o.push(['Deliver food by motorbike', go(anchor(SHOPS[b].at), SHOPS[b].name)]);
    o.push(['Carry passengers in an auto', () => { if (RIDE[kindOf()]) { menu = false; tell('Stop beside anyone who waves.'); return; } const v = findCar(['auto', 'erick'], RM.x, RM.z, 1e9), s = v || spot(RM.x, RM.z), c = v || s && needCar(['auto'], s); if (c) go(c, NAME[c.kind])(); else tell('No rickshaw is free right now.'); }], ['Close', () => { menu = false; }]); return o;
  }
  const metres = d => d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m';
  function view() {                                    // -> title, text, left figure, right figure, bar 0..1 or null, warn
    const by = k => `Get back in the ${NAME[k]}`; if (fail) return [fail.j.type === 'story' ? 'Mission failed' : 'Order lost', fail.why, '', '', null];
    if (menu && !J) return ['Jobs', P.done < STORY.length ? `${P.done} of ${STORY.length} missions done` : 'All missions done. The city is yours.', `${P.rides} rides`, `${P.drops} deliveries`, null];
    if (!J) return noteT > 0 ? ['', note, '', '', null] : RIDE[kindOf()] ? ['For hire', wait.length ? 'Stop beside someone who waves' : 'Looking for passengers. Keep driving.', '', '', null] : null;
    if (J.type === 'ride') { const f = fareNow(J); return ['To ' + J.name, kindOf() !== J.by ? by(J.by) : dist(J.to) < 45 ? 'Stop at the green marker' : 'Quick and smooth earns a tip', metres(left(J.to)), rs(f.sum), null]; }
    if (J.type === 'food') return [`${SHOPS[J.shop].food[0].toUpperCase() + SHOPS[J.shop].food.slice(1)} for ${J.who}`, RM.veh && kindOf() !== 'bike' ? 'This order goes by motorbike' : dist(J.to) < 45 ? 'Stop at the green marker' : 'Near ' + J.where, metres(left(J.to)), J.heat > 60 ? 'Hot' : J.heat > 30 ? 'Warm' : 'Nearly cold', J.heat / 100, J.heat < 30];
    const q = STORY[J.m], c = q.steps[J.i], bk = Array.isArray(c.by) && c.do === 'go' && !c.by.includes(kindOf()), t = J.limit ? J.limit - J.t : 0;
    return [q.name, noteT > 0 ? note : bk ? by(c.by[0]) : c.by === 'foot' && RM.veh ? 'Get out and walk' : c.do === 'out' && RM.metro ? `Get off at ${ST[c.st].en}` : c.text, J.at ? metres(left(J.at)) : '', J.limit ? mins(t) : c.crash ? `${J.bumps} of ${c.crash} knocks` : '', J.limit ? clamp(t / J.limit, 0, 1) : null, J.limit && t < 20 || c.crash && J.bumps >= c.crash];
  }
  function draw() {
    const m = Math.round(RM.money || 0); if (m !== cash) { cash = m; put1($('jobCash').firstChild, rs(m)); }
    const v = view(), o = options(), box = $('jobBox'); box.hidden = !v; if (v) { const [a, p] = box.children, [l, r] = $('jobNum').children; a.hidden = !v[0]; put1(a, v[0]); put1(p, v[1]); $('jobNum').hidden = !v[2] && !v[3]; put1(l, v[2]); put1(r, v[3]); r.className = v[5] ? 'low' : ''; $('jobBar').hidden = v[4] === null; if (v[4] !== null) $('jobBar').firstChild.style.width = Math.round(v[4] * 100) + '%'; }
    const k = (fail ? 'f' : J ? 'j' : '') + o.map(q => q[0]).join('|'); btns = o.map(q => q[1]); if (k !== shown) { shown = k; $('jobBtn').hidden = !o.length; $('jobBtn').replaceChildren(...o.map((q, i) => { const b = document.createElement('button'); b.textContent = coarse ? q[0] : `${i + 1}  ${q[0]}`; if (q[2]) b.className = 'hot'; b.addEventListener('click', () => { btns[i] && btns[i](); uiT = 0; }); return b; })); }
    ui.classList.toggle('talk', talk.length > 0);
  }
  /* sits under the small map on a laptop, and between the buttons and the small map on a phone. Measured, so it follows the core's layout */
  const msgReset = () => { for (const k of ['top', 'left', 'transform', 'width', 'maxWidth']) $('msg').style[k] = ''; };
  function lay() {
    const w = innerWidth, h = innerHeight, low = h <= 480, phone = w <= 800 || low, r = $('mini').getBoundingClientRect(), t = $('tools').getBoundingClientRect(), big = r.width > 260, c = $('jobCash'), b = $('jobBox'), msg = $('msg'); ui.classList.toggle('phone', phone); ui.classList.toggle('low', low);
    c.style.visibility = b.style.visibility = big ? 'hidden' : ''; if (big) return; const mr = r.width ? w - r.right : 12, mt = r.width ? r.bottom : 56, tb = t.height ? t.bottom : 100, ml = r.width ? r.left : w - 12;
    if (low) { c.style.right = w - ml + 8 + 'px'; c.style.top = (t.right > ml - 124 ? tb + 6 : 56) + 'px'; } else { c.style.right = mr + 'px'; c.style.top = mt + 8 + 'px'; }
    if (phone) { b.style.right = 'auto'; b.style.left = (low ? 156 : 8) + 'px'; b.style.top = tb + 6 + 'px'; b.style.width = Math.min(low ? 300 : 330, ml - (low ? 156 : 8) - 8) + 'px'; } else { b.style.left = 'auto'; b.style.right = mr + 'px'; b.style.top = mt + 8 + 44 + 8 + 'px'; b.style.width = ''; }
    /* on a phone the short messages of the core move clear of the job panel while it is open: below it, or beside it when the screen is low */
    const q = b.hidden || ui.classList.contains('talk') && low ? null : b.getBoundingClientRect(), n = $('next').getBoundingClientRect(); msgReset(); $('jobSay').style.bottom = low && n.height ? h - n.top + 6 + 'px' : '';
    const cb = c.getBoundingClientRect().bottom, low2 = Math.max(cb, q ? q.bottom : 0) + 8; if (phone && !low && low2 > msg.getBoundingClientRect().top) msg.style.top = low2 + 'px'; if (low && q) { msg.style.top = cb + 8 + 'px'; msg.style.left = q.right + 8 + 'px'; msg.style.transform = 'none'; msg.style.width = 'auto'; msg.style.maxWidth = Math.max(120, ml - 8 - q.right - 8) + 'px'; }
  }

  /* ---------- events ---------- */
  ROAM.on('start', () => { P = load(); RM.money = P.money; savedMoney = P.money; build(); places(); J = fail = null; menu = false; wait = []; note = ''; noteT = 0; talk = []; speak(); wasMetro = !!RM.metro; cash = -1; ui.hidden = false; idle(); draw(); lay(); });
  ROAM.on('stop', () => {
    if (!root) return; save(); talk = []; speak(); unlead(); clearWait(); for (const id of [...marks.keys()]) drop(id); if (has.mark()) gpsMark('job-car', null); J = fail = null; menu = false; ui.hidden = true; msgReset();
    for (const v of mine) { const i = (RM.cars || []).indexOf(v); if (i >= 0) RM.cars.splice(i, 1); scene.remove(v.g); } mine = [];
    root.removeFromParent(); root = null; geoRing.dispose(); geoTip.dispose(); matMan.dispose(); for (const k in matRing) for (const m of matRing[k]) m.dispose(); for (const k in geoMan) { geoMan[k].forEach(g => g.dispose()); delete geoMan[k]; }
  });
  ROAM.on('tick', dt => {
    if (!root) return; crashT -= dt; noteT -= dt; if (talk.length && (talkT -= dt) <= 0) nextLine(); if (fail && (fail.t -= dt) <= 0) giveUp();
    if (J) (J.type === 'ride' ? ride : J.type === 'food' ? food : story)(dt); else seekFares(dt); wasMetro = !!RM.metro;
    if (Math.round(RM.money) !== savedMoney && (tryS -= dt) < 0) { tryS = 3; save(); }
  }); let tryS = 0;
  ROAM.on('hud', dt => { if (!root) return; animate(); if ((uiT -= dt) <= 0) { uiT = .15; draw(); } if ((layT -= dt) <= 0) { layT = .3; lay(); } });
  ROAM.on('crash', bump);
  ROAM.on('act', () => {
    if (!root || J || fail || !flat() || !halted()) return null; const m = STORY[P.done], s = m && anchor(m.from); if (s && dist(s) < reach() + 1) return { t: `Talk to ${m.by}`, f: begin };
    for (let i = 0; i < SHOPS.length; i++) { const q = anchor(SHOPS[i].at); if (q && dist(q) < reach() + 1) return { t: `Take an order of ${SHOPS[i].food}`, f: () => order(i) }; } return null;
  });
  ROAM.on('key', k => { if (!root) return false; if (k === 'j') { const a = !J && !fail && !menu && ROAM.h.act ? jobHere() : null; if (a) a.f(); else toggle(); uiT = 0; return true; } if (k === 'enter' && talk.length) return nextLine(); if (btns.length && /^[1-4]$/.test(k) && btns[k - 1]) { btns[k - 1](); uiT = 0; return true; } return false; });
  const myAct = ROAM.h.act[ROAM.h.act.length - 1], jobHere = () => myAct();
  addEventListener('pagehide', () => { if (root) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && root) save(); });

  return { get job() { return J; }, get failed() { return fail; }, get waiting() { return wait; }, get talk() { return talk; }, get saved() { return P; }, STORY, SHOPS, PLACES, anchor, spot, retry, giveUp, load, routeLen, marks, begin, order, poll, facing };
})();
