/* Passenger mode: ticket halls, walking, tickets, gates, boarding and leaving trains.
   A place is given as q = metres along the line, n = metres to the right of the line, h = metres above the rail. */
'use strict';
const LANES = [-3.4, -2.3, -1.2, 1.2, 2.3, 3.4], GQ = 5, E0Q = 10, E1Q = 20, EYE = 1.6;
const hallOf = st => { const ug = st.ug, w1 = st.edge + 5; return { ug, F: ug ? UH : C0, C: ug ? 8.6 : -2.6, w: ug ? 8 : w1 - .12, w1, n0: w1 + 2.6, sh: t => ug ? 0 : stairOut(st, t), E: st.edge, H: elev(st.s) }; };
/* fares by number of stations travelled, as charged on the real line */
const FARES = [[1, 10], [2, 15], [6, 20], [9, 30], [13, 40], [17, 50], [20, 60]], fare = (a, b) => { const n = Math.abs(a - b); return n ? FARES.find(f => n <= f[0])[1] : 10; };
const rupee = v => '₹' + (v % 1 ? v.toFixed(2) : v);

/* ---------- ticket halls ---------- */
const HSIGN = () => canvas(1024, 512, g => {
  const T = (t, x, y, f, k, a = 'left', m) => { g.font = `${f} ${HF}`; g.fillStyle = k; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y, m); }, bar = (x, y, k) => { g.fillStyle = k; g.fillRect(x, y, 512, 128); g.fillStyle = '#c5141f'; g.fillRect(x, y + 119, 512, 9); }, up = (x, y, k, s = 1) => { g.strokeStyle = k; g.lineWidth = 10 * s; g.beginPath(); g.moveTo(x, y + 28 * s); g.lineTo(x, y - 26 * s); g.moveTo(x - 22 * s, y - 4 * s); g.lineTo(x, y - 28 * s); g.lineTo(x + 22 * s, y - 4 * s); g.stroke(); };
  g.fillStyle = '#17181a'; g.fillRect(0, 0, 1024, 512); bar(0, 0, '#17181a'); T('टिकट', 28, 62, '700 58px', '#fff'); T('Tickets', 220, 62, '700 58px', '#fff'); bar(512, 0, '#17181a'); T('ट्रेन', 540, 62, '700 58px', '#fff'); T('To trains', 670, 62, '700 54px', '#fff'); up(960, 60, '#f8c93e');
  bar(0, 128, '#17181a'); T('मुंशी पुलिया', 28, 166, '700 40px', '#fff', 'left', 380); T('Munshipulia', 28, 214, '700 40px', '#fff', 'left', 380); up(460, 188, '#f8c93e'); bar(512, 128, '#17181a'); T('सी.सी.एस. एयरपोर्ट', 540, 166, '700 40px', '#fff', 'left', 380); T('CCS Airport', 540, 214, '700 40px', '#fff', 'left', 380); up(972, 188, '#f8c93e');
  /* ticket machine front */
  g.fillStyle = '#d7dadc'; g.fillRect(0, 256, 256, 256); g.fillStyle = '#c5141f'; g.fillRect(0, 256, 256, 34); T('टिकट  Tickets', 128, 275, '700 23px', '#fff', 'center'); g.fillStyle = '#0d2b45'; g.fillRect(22, 302, 150, 104); g.fillStyle = '#f4f2ea'; g.fillRect(28, 308, 138, 92); g.strokeStyle = '#c5141f'; g.lineWidth = 4; g.beginPath(); g.moveTo(38, 384); g.lineTo(70, 360); g.lineTo(110, 356); g.lineTo(156, 324); g.stroke(); for (const [x, y] of [[38, 384], [70, 360], [110, 356], [156, 324]]) { g.fillStyle = '#17181a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.fillStyle = '#24282c'; g.fillRect(190, 302, 46, 12); g.fillRect(190, 330, 46, 34); for (let i = 0; i < 6; i++) { g.fillStyle = '#8c9296'; g.fillRect(193 + (i % 3) * 14, 334 + (i / 3 | 0) * 14, 11, 10); } g.fillStyle = '#24282c'; g.fillRect(40, 430, 120, 46); g.fillStyle = '#3fae66'; g.fillRect(190, 390, 46, 26); T('UPI', 213, 404, '700 17px', '#fff', 'center');
  g.fillStyle = '#0d5b33'; g.fillRect(256, 256, 128, 128); up(320, 320, '#fff', 1.4); g.fillStyle = '#2a2d31'; g.fillRect(384, 256, 128, 128); T('टोकन', 448, 300, '700 30px', '#fff', 'center'); T('Tap here', 448, 342, '700 25px', '#f8c93e', 'center');
  g.fillStyle = '#c5141f'; g.fillRect(512, 256, 256, 128); T('ग्राहक सेवा', 640, 300, '700 36px', '#fff', 'center'); T('Customer care', 640, 346, '700 32px', '#fff', 'center');
  const s = g.createLinearGradient(0, 256, 0, 512); s.addColorStop(0, '#bfe0f5'); s.addColorStop(.6, '#fdf6e3'); s.addColorStop(1, '#fffdf6'); g.fillStyle = s; g.fillRect(768, 256, 256, 256);
});
const HE = { tick: [0, 0, .5, .25], trains: [.5, 0, 1, .25], n: [0, .25, .5, .5], s: [.5, .25, 1, .5], tvm: [0, .5, .25, 1], go: [.25, .5, .375, .75], tap: [.375, .5, .5, .75], care: [.5, .5, .75, .75], day: [.75, .5, 1, 1] };
let flaps;
function buildHalls() {
  const sm = new T3.MeshBasicMaterial({ map: HSIGN(), vertexColors: true }), W1 = col('#eceae4'), G1 = col('#c9cccd'), G2 = col('#9a9d9e'), DK = col('#34383c'), RD = col('#b3202b'), LMP = col('#fffaf0'), FL = col('#cfccc6'), wht = [1, 1, 1], YL = col('#f0c41d');
  for (const st of ST) {
    const { ug, F, C, w, E, w1, n0 } = hallOf(st), s = st.s, b = new B(), fl = new B(), pn = new B(), sl = new B(), gl = new B(), l = new B(), sg = new B(), cm = new B(), rd = new B(), Q0 = s - 22, Q1 = s + 30;
    const V = (q, n, h) => { const p = at(q, n, h); return [p.x, p.y, p.z]; }, bx = (B, q, n, h, hl, hh, hd, k) => { const p = at(q, n, h); B.box(p.x, p.y, p.z, hl, hh, hd, p.tx, p.tz, k); };
    /* picture centred at (q,n), bottom at h, facing fq along the line and fn across it */
    const pic = (B, q, n, h, fq, fn, hw, H, r) => { const p = at(q, n, h), nx = p.tx * fq - p.tz * fn, nz = p.tz * fq + p.tx * fn, e = [nz * hw, -nx * hw]; B.quad([p.x - e[0], p.y, p.z - e[1]], [p.x + e[0], p.y, p.z + e[1]], [p.x + e[0], p.y + H, p.z + e[1]], [p.x - e[0], p.y + H, p.z - e[1]], wht, [r[0], 1 - r[3], r[2], 1 - r[3], r[2], 1 - r[1], r[0], 1 - r[1]]); };
    const board = (B, q, n, h, hw, H, r, along) => { along ? bx(b, q, n, h - .02, hw + .03, H + .04, .05, DK) : bx(b, q, n, h - .02, .05, H + .04, hw + .03, DK); for (const f of [-1, 1]) along ? pic(B, q, n + f * .06, h, 0, f, hw, H, r) : pic(B, q + f * .06, n, h, f, 0, hw, H, r); for (const e of [-.7, .7]) sl.tube(V(q + (along ? e * hw : 0), n + (along ? 0 : e * hw), h + H), V(q + (along ? e * hw : 0), n + (along ? 0 : e * hw), C), .015, G2, 4); };
    const sheet = (B, q0, q1, n, m, h, k) => B.sweep(s + q0, s + q1, [[n, h], [m, h]], k, 6), wall = (B, q0, q1, n, h0, h1, k) => B.sweep(s + q0, s + q1, [[n, h0], [n, h1]], k, 6), cross = (B, q, n, m, h0, h1, k) => B.quad(V(q, n, h0), V(q, m, h0), V(q, m, h1), V(q, n, h1), k, [0, 0, Math.abs(m - n) / 4, 0, Math.abs(m - n) / 4, (h1 - h0) / 4, 0, (h1 - h0) / 4]);
    /* floor, ceiling and walls, left open for the stairs and the street door */
    const fh = F + (ug ? 0 : .012); if (ug) { sheet(fl, -22, E0Q, -w, w, fh, FL); sheet(fl, E1Q, 30, -w, w, fh, FL); for (const t of [-1, 1]) sheet(fl, E0Q, E1Q, t * 1.3, t * w, fh, FL); sheet(pn, -22, 30, -w, w, C, W1); }
    else { sheet(fl, -22, 30, -w, w, fh, FL); sheet(pn, -22, E0Q, -w, w, C, W1); sheet(pn, E1Q, 30, -w, w, C, W1); sheet(pn, E0Q, E1Q, -E - 2.7, E + 2.7, C, W1); for (const t of [-1, 1]) { sheet(pn, E0Q, E1Q, t * (E + 4.3), t * w, C, W1); cross(pn, s + E0Q, t * (E + 2.7), t * (E + 4.3), F, PH - .25, W1); } }
    for (const q of [Q0, Q1]) cross(pn, q, -w, w, F, C, W1);
    for (const t of [-1, 1]) {
      const door = st.sides.includes(t); if (door) { wall(pn, -22, -5.6, t * w, F, C, W1); wall(pn, -2.4, 30, t * w, F, C, W1); wall(pn, -5.6, -2.4, t * w, F + 2.35, C, W1); for (const q of [-5.6, -2.4]) bx(rd, s + q, t * w, F, .07, 2.35, .1, RD); bx(rd, s - 4, t * w, F + 2.35, 1.66, .08, .1, RD); board(cm, s - 4, t * (w - 1.3), C - .5, .95, .32, CE.exitG, true); } else wall(pn, -22, 30, t * w, F, C, W1);
      wall(b, -21.9, door ? -5.7 : 29.9, t * (w - .02), F, F + .14, DK); if (door) wall(b, -2.3, 29.9, t * (w - .02), F, F + .14, DK);
      /* ticket machines */
      for (const q of [-.9, .6, 2.1]) { bx(sl, s + q, t * (w - .32), F, .46, 1.92, .3, G1); pic(sg, s + q, t * (w - .63), F + .42, 0, -t, .42, 1.42, HE.tvm); } board(sg, s + .6, t * (w - 1.0), C - .52, 1.1, .36, HE.tick, true);
      for (const [q, r, hw] of [[-9, CE.map, 1.5], [-12.4, CE.ad0, .72], [-14.6, CE.ad1, .72], [12, CE.ad2, .72], [23, CE.map, 1.4]]) { bx(sl, s + q, t * (w - .03), F + .42, hw + .05, 1.7, .025, G2); pic(cm, s + q, t * (w - .07), F + .46, 0, -t, hw, 1.62, r); }
      /* signs to each direction */
      const r = t < 0 ? HE.n : HE.s; board(sg, s + 9.2, t * (ug ? 3.6 : E + .9), C - .5, .95, .36, r, false); board(sg, s + 19.4, t * (ug ? 3.6 : E + 1.4), C - .5, .95, .36, ug ? r : r, false);
      /* fence from the gates to the wall, customer care desk */
      const a = t * 3.95, z = t * w; gl.quad(V(s + GQ, a, F + .1), V(s + GQ, z, F + .1), V(s + GQ, z, F + 1.15), V(s + GQ, a, F + 1.15), wht); sl.tube(V(s + GQ, a, F + 1.2), V(s + GQ, z, F + 1.2), .03, G1, 7); for (let i = 0; i <= 3; i++) { const n = lerp(a, z, i / 3); sl.tube(V(s + GQ, n, F), V(s + GQ, n, F + 1.2), .028, G1, 6); }
    }
    { bx(sl, s - 17.5, 0, F, .5, 1.02, 2.2, G1); bx(b, s - 17.5, 0, F + 1.02, .6, .05, 2.3, DK); gl.quad(V(s - 17, -2.2, F + 1.05), V(s - 17, 2.2, F + 1.05), V(s - 17, 2.2, F + 2.1), V(s - 17, -2.2, F + 2.1), wht); board(sg, s - 16.7, 0, C - .5, 1.0, .4, HE.care, false); }
    /* gates */
    for (const n of [.65, 1.75, 2.85, 3.95]) for (const t of [-1, 1]) { const m = t * n; bx(sl, s + GQ, m, F, .85, .98, .13, G1); bx(b, s + GQ, m, F + .98, .85, .04, .15, DK); for (const f of [-1, 1]) { bx(b, s + GQ + f * .5, m, F + 1.02, .16, .05, .1, RD); pic(sg, s + GQ + f * .86, m, F + .5, f, 0, .11, .22, HE.go); } }
    gl.quad(V(s + GQ, -.65, F + .1), V(s + GQ, .65, F + .1), V(s + GQ, .65, F + 1.1), V(s + GQ, -.65, F + 1.1), wht); board(sg, s + GQ, 0, C - .56, 1.5, .42, HE.trains, false);
    /* columns and lamps */
    if (ug) for (const q of [-14, 12, 26]) for (const t of [-1, 1]) { b.tube(V(s + q, t * 4.8, F), V(s + q, t * 4.8, C), .32, G1, 18); rd.tube(V(s + q, t * 4.8, F + 1.9), V(s + q, t * 4.8, F + 2.0), .33, RD, 18); }
    else for (const q of [-8, 8, 24]) { b.tube(V(s + q, 0, F), V(s + q, 0, C), .6, G1, 22); rd.tube(V(s + q, 0, F + 1.85), V(s + q, 0, F + 1.97), .61, RD, 22); }
    for (let q = -19; q < 30; q += 4) for (const n of [-w * .72, -2.6, 2.6, w * .72]) if (!(ug && q > 9 && q < 21 && Math.abs(n) < 1.5) && !(!ug && q > 9 && q < 21 && Math.abs(n) > E + 2.4)) bx(l, s + q, n, C - .03, 1.1, .03, .09, LMP);
    if (ug) {                                            // rail round the stair well, passage up to the street
      for (const t of [-1, 1]) { gl.quad(V(s + E0Q, t * 1.36, F + .1), V(s + E1Q, t * 1.36, F + .1), V(s + E1Q, t * 1.36, F + 1), V(s + E0Q, t * 1.36, F + 1), wht); sl.tube(V(s + E0Q, t * 1.36, F + 1.08), V(s + E1Q, t * 1.36, F + 1.08), .03, G1, 7); for (let q = E0Q; q <= E1Q; q += 2.5) sl.tube(V(s + q, t * 1.36, F), V(s + q, t * 1.36, F + 1.08), .025, G1, 6); }
      gl.quad(V(s + E0Q, -1.36, F + .1), V(s + E0Q, 1.36, F + .1), V(s + E0Q, 1.36, F + 1), V(s + E0Q, -1.36, F + 1), wht); sl.tube(V(s + E0Q, -1.36, F + 1.08), V(s + E0Q, 1.36, F + 1.08), .03, G1, 7);
      for (let i = 0; i < 14; i++) { bx(b, s - 4, w + 1.15 + i * .3, F, 1.6, (i + 1) * .17, .15, i % 2 ? G1 : W1); bx(b, s - 4, w + 1.03 + i * .3, F + (i + 1) * .17, 1.6, .006, .025, YL); } const T = F + 2.38, N = w + 5.2, M = N + 3.2, P = (q, n, h) => V(s + q, n, h);
      fl.quad(P(-5.6, w, fh), P(-2.4, w, fh), P(-2.4, w + 1, fh), P(-5.6, w + 1, fh), FL, [0, 0, .8, 0, .8, .25, 0, .25]); fl.quad(P(-5.6, N, T), P(-2.4, N, T), P(-2.4, M, T), P(-5.6, M, T), FL, [0, 0, .8, 0, .8, .8, 0, .8]); for (const q of [-5.6, -2.4]) { pn.quad(P(q, w, F), P(q, M, F), P(q, M, T + 2.4), P(q, w, F + 2.4), W1, [0, 0, 2, 0, 2, 1.1, 0, .6]); sl.tube(P(q + (q < -4 ? .1 : -.1), w + 1, F + 1), P(q + (q < -4 ? .1 : -.1), N, T + 1), .03, G1, 7); } pn.quad(P(-5.6, w, F + 2.4), P(-2.4, w, F + 2.4), P(-2.4, M, T + 2.4), P(-5.6, M, T + 2.4), W1, [0, 0, .8, 0, .8, 2, 0, 2]);
      pic(sg, s - 4, M, T, 0, -1, 1.6, 2.4, HE.day); l.quad(P(-4.4, w + 1, F + 2.6), P(-3.6, w + 1, F + 2.6), P(-3.6, N, T + 2.36), P(-4.4, N, T + 2.36), LMP);
    } else for (const t of st.sides) {                  // railing where the street stairs meet the hall
      const n0 = w1 + 2.6 + stairOut(st, t), A = V(s - 2.05, t * (w1 + .75), F), Z = V(s - 2.05, t * (n0 + 1.85), F), Y = V(s - 6, t * (n0 + 1.85), F), up = (p, h) => [p[0], p[1] + h, p[2]]; for (const [p, q] of [[A, Z], [Z, Y]]) { gl.quad(up(p, .1), up(q, .1), up(q, 1), up(p, 1), wht); sl.tube(up(p, 1.08), up(q, 1.08), .03, G1, 7); sl.tube(p, up(p, 1.08), .028, G1, 6); }
    }
    const G = ug ? deep : surface, o = { far: .1 }; add(G, b, MAT.conc, o); add(G, fl, ug ? SM.floorU : SM.floor, o); add(G, pn, ug ? SM.panelU : SM.panel, o); add(G, sl, MT.steel, o); add(G, gl, MT.glass, o); add(G, l, MAT.lamp, o); add(G, sg, sm, o); add(G, cm, SM.common, o); add(G, rd, SM.red, o);
  }
  const f = new B(); f.box(.19, .35, 0, .19, .6, .025, 1, 0, col('#d4141f')); f.box(.3, .5, 0, .05, .3, .03, 1, 0, col('#f4f2ea')); flaps = new T3.InstancedMesh(f.mesh(MAT.solid).geometry, new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }), LANES.length * 2); flaps.frustumCulled = false; flaps.visible = false; scene.add(flaps);
}

/* ---------- where feet can go ---------- */
function mapOf(st) {
  const { ug, F, w, w1, n0, E, H } = hallOf(st), s = st.s, R = [], O = [], c = v => () => v;
  const r = (id, q0, q1, t, a, b, h) => R.push({ id, q0: s + q0, q1: s + q1, n0: Math.min(t * a, t * b), n1: Math.max(t * a, t * b), h, t }), o = (id, q0, q1, n0, n1) => O.push({ id, q0: s + q0, q1: s + q1, n0: Math.min(n0, n1), n1: Math.max(n0, n1) }), disc = (id, q, n, rr) => O.push({ id, q: s + q, n, r: rr });
  r('hall', -21.6, 29.6, 1, -w + .35, w - .35, c(F)); o('hall', -18.4, -16.7, -2.6, 2.6);
  for (const t of [-1, 1]) { o('hall', -1.6, 2.8, t * (w - .95), t * w); o('hall', GQ - .1, GQ + .1, t * 3.9, t * w); for (const n of [.65, 1.75, 2.85, 3.95]) o('hall', GQ - 1.05, GQ + 1.05, t * n - .33, t * n + .33); } o('hall', GQ - .2, GQ + .2, -.7, .7);
  if (ug) {
    for (const q of [-14, 12, 26]) for (const t of [-1, 1]) disc('hall', q, t * 4.8, .6); o('hall', E0Q - .3, E1Q, -1.65, 1.65);
    r('stair', E0Q, E1Q + .3, 1, -1, 1, q => lerp(PH, F, clamp((q - s - E0Q) / 10, 0, 1))); r('plat', -47.5, 47.5, 1, -E + .3, E - .3, c(PH)); o('plat', E0Q, E1Q + .4, -1.55, 1.55); o('plat', -15.1, -12.9, -1.2, 1.2); for (let q = -42; q < 48; q += 9) if (q < E0Q - 1 || q > E1Q + 1) for (const t of [-1, 1]) disc('plat', q, t * 1.5, .55); for (const q of [-28, -4, 4, 28, 38]) o('plat', q - 1.5, q + 1.5, -.6, .8);
    r('link', -5.3, -2.7, 1, w - .4, w + 1.2, c(F)); R.push({ id: 'up', q0: s - 5.3, q1: s - 2.7, n0: w + 1, n1: w + 5.3, t: 1, h: (q, n) => F + 2.38 * clamp((n - w - 1) / 4.2, 0, 1) }); r('street', -5.3, -2.7, 1, w + 5.2, w + 7.7, c(F + 2.38));
  } else {
    for (const q of [-8, 8, 24]) disc('hall', q, 0, .88);
    for (const t of [-1, 1]) { o('hall', E0Q - .25, E1Q + .05, t * (E + 2.45), t * (E + 4.55)); r('stair', E0Q, E1Q + .3, t, E + 3, E + 4, q => lerp(PH, F, clamp((q - s - E0Q) / 10, 0, 1))); r('plat', -47.5, 47.5, t, E + .3, E + 4.55, c(PH)); o('plat', E0Q, E1Q + .3, t * (E + 2.4), t * (E + 4.6)); o('plat', -7.1, -4.9, t * (E + 2.8), t * (E + 5)); for (const q of [-31, -17, 29]) o('plat', q - 1.5, q + 1.5, t * (E + 3.8), t * (E + 5)); }
    for (const t of st.sides) { const n0 = w1 + 2.6 + stairOut(st, t); r('link', -5.3, -2.7, t, w - .4, w1 + 1, c(F)); r('link', -6.2, -2.4, t, w1 + .95, n0 + 1.5, c(F)); r('up', -17.2, -6, t, n0 - 1.4, n0 + 1.4, q => lerp(-H, F, clamp((q - s + 17) / 11, 0, 1))); r('street', -27, -17, t, n0 - 1.8, n0 + 1.8, c(-H)); } for (const t of st.sides) { const n0 = w1 + 2.6 + stairOut(st, t); o('street', -21.6, -20.8, t * (n0 + .3), t * (n0 + 2)); }
  }
  return { st, R, O, side: st.sides[0], ...hallOf(st) };
}
const PX = { on: 0 };
/* floor under (q,n) that can be reached from height h, or null */
function floorAt(M, q, n, h) {
  let best = null; for (const r of M.R) { if (q < r.q0 || q > r.q1 || n < r.n0 || n > r.n1) continue; const y = r.h(q, n), d = Math.abs(y - h); if (d > .55 || (best && d >= best.d)) continue; if (M.O.some(o => o.id === r.id && (o.r ? Math.hypot(q - o.q, n - o.n) < o.r : q > o.q0 && q < o.q1 && n > o.n0 && n < o.n1))) continue; best = { y, d, r }; }
  if (best && best.r.id === 'hall' && Math.abs(q - M.st.s - GQ) < .28) { const i = LANES.findIndex(v => Math.abs(v - n) < .5); if (i < 0 || i !== PX.lane) return null; } return best;
}

/* ---------- people in the hall: they come in, pass the gates and go up, or stand at the machines ---------- */
class HallCrowd extends Crowd {
  constructor() { super(16); }
  open(M) {
    this.st = M.st; this.side = 1; this.list = []; const s = M.st.s, { ug, F, w, E, H } = M, e = M.side, n0 = M.n0 + M.sh(e);
    for (let i = 0; i < 16; i++) {
      this.spawn(s, 0, 'path'); const p = this.list[i]; if (!p) break; const t = i % 2 ? 1 : -1, j = () => (Math.random() - .5) * .5, L = t * 3.4;
      if (i < 4) { p.path = [[s + [-.9, 2.1][i >> 1], t * (w - 1.35), F]]; p.face = 0; p.look = [0, t]; }
      else if (i < 7) { p.path = [[s - 16 + (i - 4) * 1.1, (i - 5) * 1.3, F]]; p.look = [i === 5 ? -1 : 1, i === 4 ? 1 : 0]; }
      else { const out = ug ? [[s - 4 + j(), w + 7, F + 2.38], [s - 4, w + 5.2, F + 2.38], [s - 4 + j(), w + 1, F]] : [[s - 24, e * (n0 + j()), -H], [s - 17, e * (n0 + j()), -H], [s - 6, e * n0, F], [s - 4, e * n0, F]]; p.path = [...out, [s - 4 + j(), e * (w - 1), F], [s + 3.4, L, F], [s + 6.6, L, F], ...(ug ? [[s + 20.7, t * 2.4 + j(), F], [s + 20.7, j(), F], [s + E1Q, 0, F], [s + E0Q, 0, PH], [s + 8.6, j(), PH]] : [[s + 21.6, t * (E + 2 + j()), F], [s + 20.8, t * (E + 3.5), F], [s + E1Q, t * (E + 3.5), F], [s + E0Q, t * (E + 3.5), PH], [s + 8.8, t * (E + 3.4), PH]])]; p.i = Math.random() * (p.path.length - 1) | 0; p.f = 1; p.v = 1.2 + Math.random() * .5; }
      const a = p.path[p.i = p.i || 0]; [p.s, p.n, p.h] = a;
    }
  }
  walk(p, dt) { if (p.path.length < 2) { p.ds = p.look[0]; p.dn = p.look[1]; return 0; } let j = p.i + p.f; if (j < 0 || j >= p.path.length) { p.t = 3 + Math.random() * 14; p.f = -p.f; j = p.i + p.f; } if ((p.t = (p.t || 0) - dt) > 0 && (p.i === 0 || p.i === p.path.length - 1)) return -1; const T = p.path[j], a = T[0] - p.s, b = T[1] - p.n, c = T[2] - p.h, l = Math.hypot(a, b), k = Math.min(1, p.v * dt / Math.max(l, .001)); p.s += a * k; p.n += b * k; p.h += c * k; if (l > .02) { p.ds = a / l; p.dn = b / l; } if (k >= 1) p.i = j; return 1; }
}

/* ---------- the trip ---------- */
let hall, marker;
function startPax(from, to) {
  S.init(); if (!RM.on) { setSky($('sSky').value); gfx(); envFor(ren, $('sSky').value); } if (!hall) { hall = new HallCrowd(); marker = new T3.Mesh(new T3.ConeGeometry(.2, .42, 4).rotateX(Math.PI), new T3.MeshBasicMaterial({ color: 0xf8c93e, depthTest: false, transparent: true, opacity: .95, fog: false })); marker.renderOrder = 9; scene.add(marker); }
  Object.assign(PX, { on: 1, from, to, ticket: null, inside: false, car: null, lane: -1, laneT: 0, r: null, out: false, eh: undefined, x: 0, z: 0, t: 0, dist: 0, pitch: 0, bob: 0, done: 0, sit: false, spent: 0, keys: {}, jx: 0, jy: 0, bot: null, gone: 0, told: '' });
  enter(ST[from]); const M = PX.M, r = M.R.find(v => v.id === 'street' && v.t === M.side); PX.q = M.ug ? M.st.s - 4 : M.st.s - (blocked(at(M.st.s - 24.5, M.side * (M.n0 + M.sh(M.side))).x, 2, at(M.st.s - 24.5, M.side * (M.n0 + M.sh(M.side))).z) ? 19 : 24.5); PX.n = M.ug ? M.w + 7 : M.side * (M.n0 + M.sh(M.side)); PX.h = r.h(PX.q, PX.n); const p = at(PX.q); PX.yaw = Math.atan2(p.tz, p.tx) - (M.ug ? Math.PI / 2 : 0);
  serve(Math.sign(to - from)); $('menu').hidden = $('end').hidden = $('pause').hidden = $('tkt').hidden = true; $('hud').hidden = false; document.body.classList.add('pax'); flaps.visible = true; size(); const c = at(PX.q, PX.n); cull(c.x, c.z, true); buttons(); $('kDrive').hidden = true; $('kWalk').hidden = false; $('resume').textContent = 'Keep walking';
  toast(coarse ? 'Use the round pad to walk. Drag to look around.' : 'Walk with W A S D. Drag to look around, or click to use the mouse.');
}
function enter(st) { PX.M = mapOf(st); hall.open(PX.M); PX.lane = -1; }
/* put a train into service towards dir for the player's station */
function serve(dir) {
  const i = PX.M.st.i, last = dir > 0 ? 20 : 0, origin = i === 20 - last, keepAi = G && G.pax && G.dir === dir ? ai : null; G = fresh(i, last, true); Object.assign(G, { pax: true, dir, cam: 1, doors: 'closed', door: 0, onboard: 120, carried: 0, fast: 1 });
  const st = ST[i], tg = target(st, dir); if (origin) { G.s = tg; G.doors = 'open'; G.door = 1; G.origin = true; }
  else { const d = Math.min(700, Math.abs(tg - target(ST[i - dir], dir))); G.s = tg - dir * d; G.moving = true; G.prof = profile(G.s, tg, dir); G.due = G.prof.t; G.said = 2; G.hold = true; }
  G.to = last; if (keepAi) ai = keepAi; else { ai = []; for (let s = 900; s < LEN - 300; s += 2600) if (Math.abs(s - st.s) > 500) ai.push({ s, v: 12, dwell: 0, i: 0 }); for (const a of ai) aiNext(a); }
  if (level() !== 'plat' || !crowd.list.length || crowd.st !== st || crowd.side !== -dir) crowd.fill(st, dir, 24); PX.gone = 0; PX.eta = 0;
}
const level = () => PX.car ? 'car' : PX.r ? PX.r.id : 'street';
const need = () => Math.sign(PX.to - PX.M.st.i);
/* true while the train must stay as it is */
function paxTick(dt) {
  const g = G, P = PX; if (P.car) { if (g.moving && g.d < 300 && g.filled !== g.next) { g.filled = g.next; crowd.fill(ST[g.next], g.dir, g.next === g.to ? 4 : 10 + POP[g.next] * 7); } if (g.next === g.to && !g.moving) g.waited = Math.min(g.waited, 5); return false; }
  if (g.hold) { if (!P.inside) return true; g.hold = false; g.v = Math.min(g.prof.at(g.s + g.dir * 25), zone(g.s, g.dir) / KMH, 18); }
  if (g.origin && !g.moving) g.waited = Math.min(g.waited, g.dwell - 8); if (g.next === g.to && !g.moving) g.waited = Math.min(g.waited, 5);
  const tail = (g.s - g.dir * TRAIN - P.M.st.s) * g.dir; if (g.next !== P.M.st.i || tail > 60) { const d = need() || g.dir; if (tail > (P.M.ug ? 170 : 650)) { serve(d); if (P.told !== 'next') toast('The next train is on its way.'); P.told = 'next'; } } return false;
}
/* which way should trains run?  a side platform decides it, otherwise the ticket does */
function chooseService() {
  if (PX.car || !G || PX.done) return; const M = PX.M; let d = need(); if (!M.ug && level() === 'plat') { const v = -PX.r.t; if (M.st.i + v >= 0 && M.st.i + v <= 20) d = v; } if (!d || d === G.dir) return; if (!G.hold && Math.abs(G.s - G.dir * 44 - M.st.s) < 110) return; serve(d);
}
const doorsAt = () => G.v === 0 && G.door > .85 && !G.hold && G.doors !== 'closing' && ST[G.next] === (PX.car ? ST[G.next] : PX.M.st);
const carHeading = c => -train.cars[c].g.rotation.y, carMid = c => G.s - G.dir * PITCH * (c + .5);
function boardTrain() { const P = PX, off = clamp((G.s - P.q) * G.dir, .1, TRAIN - .1), c = off / PITCH | 0; P.car = { c }; P.x = PITCH * (c + .5) - off; P.z = doorSide(ST[G.next]) * 1.1; P.yaw -= carHeading(c); P.sit = false; P.r = null; if (P.on1 === undefined || P.on1 === null) P.on1 = P.M.st.i; hall.st = null; P.told = ''; const wrong = need() && need() !== G.dir; toast(wrong ? `This train goes to ${ST[G.to].en}, away from ${ST[P.to].en}. Get off and take the other platform.` : `You are on board. Get off at ${ST[P.to].en}.`); }
function alight() { const P = PX, st = ST[G.next], c = P.car.c; P.yaw += carHeading(c); P.q = carMid(c) + G.dir * P.x; enter(st); P.n = -G.dir * (st.edge + st.k * .36); P.h = PH; P.car = null; const f = floorAt(P.M, P.q, P.n, P.h); P.r = f ? f.r : P.M.R.find(r => r.id === 'plat'); G.fast = 1; buttons(); if (st.i === P.to) toast(`Welcome to ${st.en}. Follow the arrow to the exit.`); else toast(`This is ${st.en}. Your ticket is for ${ST[P.to].en}.`); }
const doorX = x => DOORX.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);

function paxMove(dt) {
  const P = PX, K = P.keys; P.t += dt; if ((P.laneT -= dt) <= 0) P.lane = -1; let f = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0) - P.jy, r = (K.d ? 1 : 0) - (K.a ? 1 : 0) + P.jx; const turn = (K.arrowright ? 1 : 0) - (K.arrowleft ? 1 : 0); P.yaw += turn * dt * 1.9; if (!$('tkt').hidden) f = r = 0;
  if (P.bot) { const w = P.bot(); if (w) { P.yaw = w; f = 1; r = 0; } else f = r = 0; }
  const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; } const sp = (K.shift || Math.hypot(P.jx, P.jy) > .97 ? 4.6 : 2.7) * dt; let vx = (Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * sp, vz = (Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * sp; const go = Math.hypot(vx, vz); P.walk = go > 1e-4;
  if (P.car) {
    if (P.sit) { if (P.walk) { P.sit = false; P.z = Math.sign(P.z) * .7; } else return; }
    const side = doorSide(ST[G.next]), open = doorsAt(), ok = (x, z) => { const c = P.car.c, a = Math.abs(z); if ((c === 0 && x > 8.1) || (c === 3 && x < -8.1)) return false; if (Math.abs(x) > 10.1) return a < .5; const d = Math.abs(x - doorX(x)); return a < .72 || (d < .56 && (a < 1.12 || (open && z * side > 0))); };
    if (!open && Math.abs(P.z) > 1.12) P.z = Math.sign(P.z) * 1.1; if (ok(P.x + vx, P.z + vz)) { P.x += vx; P.z += vz; } else if (ok(P.x + vx, P.z)) P.x += vx; else if (ok(P.x, P.z + vz)) P.z += vz; else return; P.dist += go; P.bob += go;
    if (P.x < -PITCH / 2 && P.car.c < 3) { P.car.c++; P.x += PITCH; } else if (P.x > PITCH / 2 && P.car.c > 0) { P.car.c--; P.x -= PITCH; } if (Math.abs(P.z) > 1.48) alight(); return;
  }
  const p = at(P.q), M = P.M, n = 1 + Math.ceil(go / .15), dq = (vx * p.tx + vz * p.tz) / n, dn = (vz * p.tx - vx * p.tz) / n;
  if (go > 0) for (let i = 0; i < n; i++) {
    let a = floorAt(M, P.q + dq, P.n + dn, P.h), q = P.q + dq, m = P.n + dn; if (!a && P.r && P.r.id === 'plat' && doorsAt()) { const s0 = -G.dir, e = (Math.abs(m) - M.E) * M.st.k; if (Math.sign(m) === s0 && e < .3) { const D = doorSpots().reduce((x, y) => Math.abs(y - q) < Math.abs(x - q) ? y : x); if (Math.abs(D - q) < .6) { if (e < .12) { P.q = q; P.n = m; boardTrain(); return; } P.q = q; P.n = m; P.h = PH; P.dist += go / n; continue; } } }
    if (!a) { a = floorAt(M, P.q + dq, P.n, P.h); m = P.n; } if (!a) { a = floorAt(M, P.q, P.n + dn, P.h); q = P.q; m = P.n + dn; } if (!a) break; const was = P.q; P.q = q; P.n = m; P.h = a.y; P.r = a.r; P.dist += go / n; P.bob += go / n;
    if (a.r.id === 'hall' && (was - M.st.s - GQ) * (q - M.st.s - GQ) <= 0 && was !== q) passed(q > M.st.s + GQ);
  }
  if (!P.r) { const a = floorAt(M, P.q, P.n, P.h); if (a) P.r = a.r; }
  if (P.r && P.r.id === 'street' && P.out && !P.done && !RM.on) arrived();
}
/* ---------- tickets and gates ---------- */
function passed(inn) { PX.inside = inn; PX.laneT = 2; if (!inn && PX.ticket && PX.ticket.used) { PX.out = true; toast('Follow the arrow to the street.'); } }
function gate(i) {
  const P = PX, T = P.ticket, here = P.M.st.i; if (!P.inside) { if (!T) { S.warn(); return toast('Buy a ticket first.'); } if (T.used) { S.warn(); return toast('This ticket is already used. Buy another.'); } if (T.from !== here) return toast('This ticket starts at another station.'); T.in = true; toast(`${T.card ? 'Card accepted' : 'Token accepted'}. The gate is open.`); }
  else { const due = here === T.from ? 0 : fare(T.from, here), more = Math.max(0, due - T.full); if (more) { const v = T.card ? more * .9 : more; P.spent += v; toast(`You travelled past your ticket. Extra fare ${rupee(v)} paid.`); } else toast(T.card ? 'Card accepted. The gate is open.' : 'Token collected. The gate is open.'); T.used = true; }
  S.note(1320, 0, .12); S.note(1760, .1, .2); P.lane = i; P.laneT = 7;
}
function openTickets() { const s = $('sTk'), i = PX.M.st.i; s.textContent = ''; for (const st of ST) if (st.i !== i) s.add(new Option(st.en, st.i)); s.value = PX.to === i ? (i ? 0 : 20) : PX.to; showFare(); $('tkt').hidden = false; if (document.exitPointerLock) document.exitPointerLock(); PX.keys = {}; $('tkBuy').focus(); }
function showFare() { const a = PX.M.st.i, b = +$('sTk').value, f = fare(a, b), n = Math.abs(a - b); $('tkFrom').textContent = `From ${ST[a].en}, ${n} ${n === 1 ? 'stop' : 'stops'}`; $('tkBuy').textContent = `Token ${rupee(f)}`; $('tkCard').textContent = `GoSmart card ${rupee(f * .9)}`; }
function buy(card) { const P = PX, a = P.M.st.i, b = +$('sTk').value, f = fare(a, b); if (P.ticket && !P.ticket.used && !P.ticket.in) P.spent -= P.ticket.paid; P.to = b; P.ticket = { from: a, to: b, full: f, paid: card ? f * .9 : f, card }; P.spent += P.ticket.paid; P.out = false; $('tkt').hidden = true; S.note(988, 0, .15); S.note(1318, .12, .3); toast(`Ticket to ${ST[b].en}. Go to the gates.`); chooseService(); $('gl').focus?.(); }
function arrived() {
  const P = PX, st = P.M.st; P.done = 1; G.mode = 'end'; if (document.exitPointerLock) document.exitPointerLock(); document.body.classList.remove('pax'); $('eT').textContent = st.i === P.to ? 'You have arrived' : 'Back on the street'; const n = Math.abs(P.ticket.from - st.i);
  $('eS').textContent = `${ST[P.ticket.from].en} to ${st.en}: ${n} ${n === 1 ? 'stop' : 'stops'} in ${clock(P.t)}. You paid ${rupee(P.spent)} and walked ${Math.round(P.dist)} m.`; $('eR').innerHTML = ''; $('again').textContent = 'Travel again'; $('end').hidden = false; $('hud').hidden = true; $('again').focus(); S.tick(0, 0, 0); S.chime();
}
function paxOff() { if (!PX.on) return; PX.on = 0; document.body.classList.remove('pax'); if (marker) marker.visible = false; if (flaps) flaps.visible = false; if (hall) { hall.st = null; hall.update(0, true); } $('tkt').hidden = true; $('kDrive').hidden = false; $('kWalk').hidden = true; $('resume').textContent = 'Keep driving'; $('again').textContent = 'Drive again'; for (const c of train.cars) c.stand.visible = true; train.root.visible = true; if (document.exitPointerLock) document.exitPointerLock(); }

/* what the player can do right here */
function action() {
  const P = PX, M = P.M; if (!$('tkt').hidden) return null; if (P.car) { if (P.sit) return { t: 'Stand up', f: () => { P.sit = false; P.z = Math.sign(P.z) * .7; } }; const s = seatNear(); return s ? { t: 'Sit down', f: () => { P.sit = true; P.x = s[0]; P.z = s[1]; P.yaw = s[1] > 0 ? -Math.PI / 2 : Math.PI / 2; P.pitch = 0; } } : null; }
  if (level() !== 'hall') return null; const q = P.q - M.st.s; if (Math.abs(P.n) > M.w - 2.2 && q > -2 && q < 3.2 && !P.inside && !(P.ticket && P.ticket.in && !P.ticket.used)) return { t: P.ticket && !P.ticket.used ? 'Change ticket' : 'Buy ticket', f: openTickets };
  if (P.lane < 0 && Math.abs(q - GQ) < 2.6 && Math.abs(P.n) < 4.1) { let i = 0; LANES.forEach((v, j) => { if (Math.abs(v - P.n) < Math.abs(LANES[i] - P.n)) i = j; }); return { t: P.ticket && P.ticket.card ? 'Tap card' : 'Tap token', f: () => gate(i) }; } return null;
}
function seatNear() { const P = PX, a = Math.abs(P.z); if (a < .45 || a > .75 || Math.abs(P.x - doorX(P.x)) < 1.3 || Math.abs(P.x) > 9.2 || (P.car.c === 0 && P.x > 7) || (P.car.c === 3 && P.x < -7)) return null; const t = Math.sign(P.z); return PROTO[P.car.c].seats.some(q => q[1] * t > 0 && Math.abs(q[0] - P.x) < .48) ? null : [P.x, t * 1.14]; }

/* next place to walk to, always reachable in a straight line */
function goal() {
  const P = PX, M = P.M, s = M.st.s, { E, w, ug } = M, L = level(), q = P.q - s, n = P.n, e = M.side, n0 = M.n0 + M.sh(e), W = (a, b, h) => [s + a, b, h ?? P.h];
  if (P.car) { const d = ST[G.next]; if (!G.moving && d.i === P.to && G.door > .3) return { car: 1, x: doorX(P.x), z: Math.abs(P.x - doorX(P.x)) < .35 ? doorSide(d) * 1.7 : 0 }; return null; }
  const toStairs = () => { const v = Math.sign(n) || 1, side = ug ? 3.4 : E + 1.4, c = ug ? 0 : v * (E + 3.5); if (Math.abs(n - c) < .5 && q < E0Q + .3 && q > E0Q - 3) return W(E0Q + .5, c); if (q > E0Q - .9) return Math.abs(Math.abs(n) - side) > .5 ? W(q, v * side) : W(E0Q - 1.4, v * side); return q < E0Q - 2.4 ? W(E0Q - 1.4, v * side) : W(E0Q - 1.5, c); };
  const t = (need() || G.dir) > 0 ? -1 : 1, leave = P.out || (P.inside && M.st.i === P.to);
  if (P.out || !P.inside) {
    if (P.out) { if (L === 'hall') return Math.abs(q + 4) > .8 && Math.abs(n) > w - 2.4 ? W(-4, e * (w - 3)) : W(-4, e * (w - .2)); if (L === 'link') return ug ? W(-4, w + 1.5) : Math.abs(n) < n0 - .5 ? W(-4, e * (n0 + .1)) : W(-8, e * n0); if (L === 'up') return ug ? W(-4, w + 6.2) : W(-19, e * n0, -M.H); return RM.on ? ug ? W(-4, w + 7.6) : W(-26, e * n0) : null; }
    if (L === 'street') return ug ? W(-4, w + 4.8) : q < -21.8 && Math.abs(n) > n0 + .1 ? W(-22.2, e * (n0 - .4)) : W(-16.5, e * (n0 - .4)); if (L === 'up') return ug ? W(-4, w + .6) : W(-4.6, e * n0, M.F); if (L === 'link') return W(-4, e * (w - 1.2));
    if (!P.ticket || P.ticket.used) return W(.6, -e * (w - 1.35)); return W(P.lane >= 0 ? GQ + 1.6 : GQ - 1.35, LANES[P.lane >= 0 ? P.lane : t > 0 ? 4 : 1]);
  }
  if (leave) {
    if (L === 'plat') return toStairs();
    if (L === 'stair') return W(E1Q + .9, ug ? 0 : P.r.t * (E + 3.5), M.F); const v = Math.sign(n) || 1; if (q > GQ + 1.65) { if (q > E1Q - .4 && (ug ? Math.abs(n) < 2.1 : Math.abs(n) > E + 2.2)) return W(E1Q + 1.1, v * (ug ? 2.5 : E + 1.9)); return W(GQ + 1.35, v * 2.3); } return W(P.lane >= 0 ? GQ - 1.6 : GQ + 1.35, LANES[P.lane >= 0 ? P.lane : v > 0 ? 4 : 1]);
  }
  if (L === 'hall') { if (q < E1Q + .2 && (ug ? Math.abs(n) > .5 : n * t < E + 2.3)) return W(E1Q + 1, t * (ug ? 2.5 : E + 2)); return Math.abs(n - (ug ? 0 : t * (E + 3.5))) > .35 ? W(E1Q + .9, ug ? 0 : t * (E + 3.5)) : W(E1Q - .6, ug ? 0 : t * (E + 3.5)); }
  if (L === 'stair') return !ug && P.r.t !== t ? W(E1Q + .9, P.r.t * (E + 3.5), M.F) : W(E0Q - .9, ug ? 0 : t * (E + 3.5), PH);
  if (!ug && P.r && P.r.t !== t) return toStairs();
  if (ug && n * t < 1) return W(7.2, (q > 6 && q < 9.95 ? t : Math.sign(n) || 1) * 3.4);          // cross the island clear of benches and columns
  const D = doorSpots().map(v => v + target(M.st, G.dir) - G.s).filter(v => v < s + 9).reduce((a, b) => Math.abs(b - s - 6) < Math.abs(a - s - 6) ? b : a), wt = t * (E + M.st.k * 1.35); if (doorsAt() && G.dir === -t) return Math.abs(P.q - D) > .3 ? [D, t * (E + M.st.k * .9), P.h] : [D, t * (E - M.st.k * .6), P.h]; return [D, wt, P.h];
}

/* ---------- picture, sound and signs for the walker ---------- */
function paxCam(dt) {
  const P = PX, g = G; train.root.visible = !g.hold; for (const c of train.cars) { c.riders.visible = true; c.stand.visible = true; } train.cars[0].front.visible = true; cabFrame.visible = false; const b = Math.sin(P.bob * 4.2) * .022; let y = P.yaw;
  if (P.car) { const c = train.cars[P.car.c], j = Math.sin(P.t * 23) * .003 * g.v / 22; c.stand.visible = false; c.g.updateMatrixWorld(); const h = P.sit ? 2.16 : 1.02 + EYE + b; eye.set(P.x, h + j, P.z - (P.sit ? Math.sign(P.z) * .12 : 0)); look.set(P.x + Math.cos(y) * Math.cos(P.pitch), h + j + Math.sin(P.pitch), eye.z + Math.sin(y) * Math.cos(P.pitch)); eye.applyMatrix4(c.g.matrixWorld); look.applyMatrix4(c.g.matrixWorld); P.w = carMid(P.car.c); }
  else { const p = at(P.q, P.n, P.h, tmp); P.eh = P.eh === undefined || Math.abs(P.eh - p.y) > 1.2 ? p.y : lerp(P.eh, p.y, 1 - Math.exp(-dt * 14)); eye.set(p.x, P.eh + EYE + b, p.z); look.set(eye.x + Math.cos(y) * Math.cos(P.pitch), eye.y + Math.sin(P.pitch), eye.z + Math.sin(y) * Math.cos(P.pitch)); P.w = P.q; }
  cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); if (cam.fov !== 68) { cam.fov = 68; cam.updateProjectionMatrix(); }
  if (!P.car) { const M = P.M, m = new T3.Matrix4(), q = new T3.Quaternion(), U = new T3.Vector3(0, 1, 0), V = new T3.Vector3(), Z = new T3.Vector3(); LANES.forEach((n, i) => { const o = i === P.lane || hall.list.some(k => Math.abs(k.n - n) < .3 && Math.abs(k.s - M.st.s - GQ) < 1.5); P['f' + i] = clamp((P['f' + i] || 0) + (o ? dt : -dt) * 4, 0, 1); for (const f of [-1, 1]) { const a = at(M.st.s + GQ, n + f * .42, M.F, tmp2); q.setFromAxisAngle(U, Math.atan2(-a.tz, a.tx) - f * -Math.PI / 2); m.compose(V.set(a.x, a.y, a.z), q, Z.set(1 - P['f' + i] * .9, 1, 1)); flaps.setMatrixAt(i * 2 + (f > 0 ? 1 : 0), m); } }); flaps.instanceMatrix.needsUpdate = true; hall.update(dt, true); }
  else hall.update(dt, true); flaps.visible = !P.car;
  const T = goal(); marker.visible = !!T && !T.car; if (marker.visible) { const a = at(T[0], T[1], T[2], tmp2), d = Math.hypot(a.x - eye.x, a.z - eye.z); marker.position.set(a.x, a.y + 1.75 + Math.sin(P.t * 4) * .08, a.z); marker.rotation.y = P.t * 2; marker.scale.setScalar(clamp(d / 7, .55, 2.2)); P.gd = d; }
}
function paxSay() {                                      // [what to do, Hindi, right-hand note]
  const P = PX, g = G, st = ST[P.to], i = P.M.st.i; if (P.car) { const left = Math.abs(P.to - g.next); if (g.moving) return g.next === P.to ? [`Get off next: ${st.en}`, st.hi, g.d < 1000 ? `${Math.round(g.d / 10) * 10} m` : `${(g.d / 1000).toFixed(1)} km`] : (P.to - g.next) * g.dir > 0 ? [`Next stop: ${ST[g.next].en}`, ST[g.next].hi, `${left} more to ${st.en}`] : [`Wrong way: get off at ${ST[g.next].en}`, ST[g.next].hi, '']; if (g.next === P.to) return [`This is ${st.en}. Get off now`, st.hi, '']; if (g.next === g.to) return ['This train ends here. Please get off', 'कृपया उतर जाएँ', '']; return [`Now at ${ST[g.next].en}`, ST[g.next].hi, (P.to - g.next) * g.dir > 0 ? `Stay on for ${st.en}` : 'Get off here']; }
  if (P.out) return ['Walk out to the street', 'बाहर का रास्ता', '']; if (!P.inside) return !P.ticket || P.ticket.used ? ['Buy a ticket', 'टिकट खरीदें', ''] : ['Tap your ticket at a gate', 'गेट पर टिकट लगाएँ', ''];
  if (i === P.to) return level() === 'hall' ? ['Tap out at a gate', 'गेट पर टिकट लगाएँ', ''] : ['Take the stairs to the exit', 'निकास', '']; const eta = g.hold ? '' : g.moving && g.next === i ? `Train in ${clock(Math.max(0, g.due - g.t))}` : '';
  if (level() !== 'plat') return [`Go to the train for ${ST[need() > 0 ? 20 : 0].en}`, ST[need() > 0 ? 20 : 0].hi, eta]; if (!P.M.ug && P.r.t !== -need()) return ['Wrong platform. Use the other stairs', 'दूसरे प्लेटफ़ॉर्म पर जाएँ', '']; if (doorsAt()) return ['Board the train', 'ट्रेन में चढ़ें', g.origin ? 'Leaves once you are on' : `Leaves in ${Math.max(0, Math.ceil(g.dwell - g.waited))} s`]; return ['Wait behind the yellow line', 'पीली रेखा के पीछे रहें', eta];
}
function paxHud() {
  const P = PX, T = paxSay(), A = action(); set('nLbl', P.ticket ? `${ST[P.ticket.from].en} to ${ST[P.to].en}` : `Going to ${ST[P.to].en}`); set('nEn', T[0]); set('nHi', T[1]); show('gauge', false); set('dD', marker.visible && P.gd > 2 ? `${Math.round(P.gd)} m` : ''); set('dT', T[2]); show('hint', false); show('warn', false); show('act', A); if (A) set('act', coarse ? A.t : `${A.t} (E)`); const ff = P.car ? G.moving : level() === 'plat' && !G.hold && !doorsAt(); show('bFast', ff); if (!ff && G.fast > 1) { G.fast = 1; buttons(); }
  $('hud').dataset.car = P.car ? 1 : 0; strip(); mini(); chooseService(); if (!P.car && G.moving && G.next === P.M.st.i && G.d < 260 && P.inside && G.told !== 1) { G.told = 1; S.chime(); S.say(`${ST[G.to].hi} जाने वाली ट्रेन आ रही है।`, `The train to ${ST[G.to].en} is arriving. Please stand behind the yellow line.`); }
}
function paxKey(e, down) {
  const k = e.key.toLowerCase(), P = PX; if (!down) { P.keys[k] = 0; return; } if (k === 'escape' && !$('tkt').hidden) { $('tkt').hidden = true; return; } if (k === 'p' || k === 'escape') return act.pause(); if (G.mode !== 'run' || !$('tkt').hidden) return; if (/^(w|a|s|d|shift|arrow.*)$/.test(k)) { P.keys[k] = 1; if (k !== 'shift') e.preventDefault(); return; } if (e.repeat) return;
  if (k === 'e' || k === ' ' || (k === 'enter' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); const A = action(); if (A) A.f(); } else if (k === 'm') act.map(); else if (k === 'f') act.fast();
}
addEventListener('keyup', e => { if (PX.on) paxKey(e, false); }); addEventListener('blur', () => { PX.keys = {}; });
{ const J = $('stick'), k = J.firstElementChild, f = e => { const r = J.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } PX.jx = l < .12 ? 0 : x; PX.jy = l < .12 ? 0 : y; k.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; }, z = () => { PX.jx = PX.jy = 0; k.style.transform = ''; }; J.addEventListener('pointerdown', e => { J.setPointerCapture(e.pointerId); f(e); }); J.addEventListener('pointermove', e => { if (e.buttons) f(e); }); J.addEventListener('pointerup', z); J.addEventListener('pointercancel', z); }
$('act').addEventListener('click', e => { const A = roaming() ? roamAction() : action(); if (A) A.f(); e.currentTarget.blur(); }); $('sTk').addEventListener('change', showFare); $('tkBuy').addEventListener('click', () => buy(false)); $('tkCard').addEventListener('click', () => buy(true)); $('tkX').addEventListener('click', () => { $('tkt').hidden = true; });
{ let x = 0, y = 0; const C = $('gl'); C.addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; }); C.addEventListener('click', e => { if (!PX.on || !G || G.mode !== 'run' || coarse || document.pointerLockElement || Math.hypot(e.clientX - x, e.clientY - y) > 5) return; try { const p = C.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch { } }); document.addEventListener('mousemove', e => { if (PX.on && document.pointerLockElement === C) turnHead(e.movementX * .0024, -e.movementY * .0024); }); }
function turnHead(a, b) { PX.yaw += a; PX.pitch = clamp(PX.pitch + b, -1.3, 1.3); }
