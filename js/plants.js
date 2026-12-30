/* Plants: branching trees with leaf sprays, bark, wind and sunlight through the leaves, and blades of grass around the player.
   city.js still decides where every tree stands and how big it is. PLANTS.kinds() only swaps the shapes, PLANTS.done() gives the trunks bark
   and notes where the trees are, so that the nearest ones can be drawn in full. Everything is made in code, with its own random numbers. */
'use strict';
const PLANTS = (() => {
  const V3 = T3.Vector3, PI = Math.PI, U = { time: { value: 0 }, near: { value: new T3.Vector3(0, 0, 0) }, sway: { value: 1 }, nite: { value: 1 }, sunD: FX.U.uSunD, sunC: FX.U.uSunC };
  let r = 4711; const rn = () => (r = r * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rn();

  /* ---------- pictures: four leaf sprays, each growing up from the middle of its lower edge ---------- */
  const N = 512, tex = (w, h, f, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); f(g); const d = g.getImageData(0, 0, w, h).data;
    /* see-through points take a leaf-like colour, or the edges would turn dark when made smaller */
    let R = 0, G = 0, B1 = 0, k = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200) { R += d[i]; G += d[i + 1]; B1 += d[i + 2]; k++; } if (k) for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a < 40) { d[i] = R / k; d[i + 1] = G / k; d[i + 2] = B1 / k; } }
    const t = new T3.DataTexture(new Uint8Array(d.buffer), w, h, T3.RGBAFormat); t.flipY = true; if (srgb) t.colorSpace = T3.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.magFilter = T3.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  let SAT = 0; const green = (l, h = 0) => `hsl(${rr(68, 92) + h},${rr(20, 38) + SAT}%,${l}%)`;
  function leaf(g, x, y, a, L, W, l, h = 0, wave = 0) {                 // one leaf: two halves of different brightness and a vein
    g.save(); g.translate(x, y); g.rotate(a); const p = s => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .3, s * W, L * .7, s * W * .8 + wave, L, wave); g.quadraticCurveTo(L * .5, wave * .4, 0, 0); g.fill(); };
    g.fillStyle = green(l, h); p(-1); g.fillStyle = green(l * .84, h); p(1); g.strokeStyle = `rgba(235,235,180,${.28 + rn() * .2})`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, wave * .4, L, wave); g.stroke(); g.restore();
  }
  const twig = (g, x, y, a, L, w, f, bend = .5) => {                    // a bent stalk; f is called along it
    let k = a, px = x, py = y; const n = 14, b = rr(-bend, bend) / n; g.strokeStyle = '#8b7a56'; for (let i = 1; i <= n; i++) { const qx = px + Math.cos(k) * L / n, qy = py + Math.sin(k) * L / n; g.lineWidth = Math.max(1, w * (1 - i / n * .75)); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; k += b; f(px, py, k, i / n); }
  };
  const inside = (g, i, f) => { g.save(); g.beginPath(); g.rect(i % 2 * N + 3, (i >> 1) * N + 3, N - 6, N - 6); g.clip(); g.translate(i % 2 * N, (i >> 1) * N); f(); g.restore(); };
  const LEAVES = tex(N * 2, N * 2, g => {
    const spray = (n, spread, f) => { const S = []; twig(g, N / 2, N, -PI / 2, N * .8, 8, (x, y, a, t) => { if (t > .12) S.push([x, y, a, t]); }, .25); for (let i = 0; i < n; i++) { const [x, y, a, t] = S[Math.floor(i / n * S.length)], s = i % 2 ? 1 : -1; f(x, y, a + s * rr(.35, spread) * (1.15 - t * .7), t, i / n); } };
    /* neem: feathers of small, narrow, curved leaflets */
    inside(g, 0, () => { for (const [n, l0] of [[24, 36], [26, 50], [24, 66]]) spray(n, 1.5, (x, y, a, t) => twig(g, x, y, a, rr(90, 215) * (1.1 - t * .45), 2.2, (u, v, k, q) => { if (q > .1) for (const s of [-1, 1]) leaf(g, u, v, k + s * rr(.75, 1.15) - s * q * .35, rr(17, 27) * (1.12 - q * .5), rr(2.8, 4.2), l0 + rr(-9, 13), 0, s * 3); }, 1.1)); });
    /* mango, jamun, peepal: whorls of long broad leaves, some of them fresh and lighter */
    inside(g, 1, () => { for (const [n, l0] of [[20, 34], [22, 47], [20, 62]]) spray(n, 1.45, (x, y, a, t) => twig(g, x, y, a, rr(70, 150) * (1.1 - t * .4), 4, (u, v, k, q) => { if (q < .35 || rn() < .25) return; const m = q > .97 ? 6 : 1; for (let j = 0; j < m; j++) leaf(g, u, v, k + (m > 1 ? (j / (m - 1) - .5) * 2.6 : rr(-1.1, 1.1)), rr(32, 52), rr(5.5, 8.5), l0 + rr(-8, 12), rn() < .1 ? -14 : 0, rr(-5, 5)); }, .7)); });
    /* ashoka: long wavy leaves that hang */
    inside(g, 2, () => { for (const l0 of [32, 42, 52, 63]) for (let i = 0; i < 95; i++) { const x = N / 2 + rr(-1, 1) * 165, y = rr(20, N * .78); leaf(g, x, y, PI / 2 + (x - N / 2) / 330 + rr(-.35, .35), rr(48, 78), rr(4.5, 7), l0 + rr(-8, 9), 4, rr(-7, 7)); } });
    /* gulmohar: ferny leaves under flat bunches of red and orange flowers */
    inside(g, 3, () => { spray(22, 1.5, (x, y, a, t) => twig(g, x, y, a, rr(85, 150) * (1.1 - t * .45), 2.5, (u, v, k, q) => { if (q > .08) for (const s of [-1, 1]) for (let j = 1; j < 8; j++) { const w = k + s * 1.05; g.fillStyle = green(rr(48, 74), 4); g.beginPath(); g.ellipse(u + Math.cos(w) * j * 5.4, v + Math.sin(w) * j * 5.4, 3.7, 2, w, 0, 7); g.fill(); } }, .9));
      for (let i = 0; i < 30; i++) { const x = N / 2 + rr(-1, 1) * 150, y = rr(50, 330); for (let j = 0; j < 9; j++) { const a = rn() * 6.283, d = rn() * 24, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, h = rr(4, 20), l = rr(46, 62); for (let e = 0; e < 5; e++) { const w = a + e * 1.257; g.fillStyle = `hsl(${h},88%,${l - e * 2}%)`; g.beginPath(); g.ellipse(X + Math.cos(w) * 5.5, Y + Math.sin(w) * 5.5, 6, 3.7, w, 0, 7); g.fill(); } } } });
  });
  /* half a palm leaf from stalk to tip: long narrow leaflets with gaps */
  const FRONDS = tex(1024, 256, g => { for (const l0 of [46, 64]) for (let i = 0; i < 92; i++) { const x = 6 + i * 10.4 + rr(-3, 3), t = i / 92, L = 236 * Math.pow(Math.sin(PI * Math.min(1, .2 + t * .78)), .7), a = rr(.95, 1.2) - t * .55; leaf(g, x, 0, a, L, rr(5, 7.5), l0 + rr(-7, 10), -4, rr(-6, 6)); } g.fillStyle = '#a9a266'; g.fillRect(0, 0, 1024, 7); });
  const BARK = tex(256, 512, g => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 1500; i++) { const x = rn() * 256, y = rn() * 512, l = rr(16, 74), v = rn() < .55 ? 0 : 255; for (const X of [x, x - 256]) for (const Y of [y, y - 512]) { g.strokeStyle = `rgba(${v},${v},${v},${v ? .1 : .19})`; g.lineWidth = rr(1, 4.5); g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + rr(-7, 7), Y + l * .3, X + rr(-7, 7), Y + l * .7, X + rr(-5, 5), Y + l); g.stroke(); } } }, false); BARK.wrapS = BARK.wrapT = T3.RepeatWrapping;
  const TURF = tex(512, 512, g => { g.fillStyle = 'hsl(80,16%,34%)'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const x = rn() * 512, y = rn() * 512, a = rn() * 6.283, l = rr(9, 24), t = i / 15000, dry = rn() < .1; g.strokeStyle = dry ? `hsl(${rr(42, 54)},32%,${rr(48, 66)}%)` : `hsl(${rr(72, 94)},${rr(16, 32)}%,${20 + t * 34 + rr(0, 14)}%)`; g.lineWidth = rr(1, 2.3); for (const X of [x, x - 512, x + 512]) for (const Y of [y, y - 512, y + 512]) { if (X < -30 || X > 542 || Y < -30 || Y > 542) continue; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * .5 + rr(-3, 3), Y + Math.sin(a) * l * .5 + rr(-3, 3), X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } } }); TURF.wrapS = TURF.wrapT = T3.RepeatWrapping;

  /* ---------- shapes ---------- */
  class Mesh {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
    v(p, n, c, u, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.u.push(u, w); return this.p.length / 3 - 1; }
    /* round limb through points with radii */
    limb(P, R, k, sides, v0 = 0) {
      let prev = null, v = v0; for (let i = 0; i < P.length; i++) { const d = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), x = new V3(1, 0, .13).cross(d).normalize(), y = d.clone().cross(x), row = []; if (i) v += P[i].distanceTo(P[i - 1]) * 1.5; for (let j = 0; j <= sides; j++) { const a = j / sides * 2 * PI, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); row.push(this.v(P[i].clone().addScaledVector(n, R[i]), n, k, j / sides * (R[0] > .03 ? 2 : 1), v)); } if (prev) for (let j = 0; j < sides; j++) this.i.push(prev[j], prev[j + 1], row[j + 1], prev[j], row[j + 1], row[j]); prev = row; }
    }
    /* a leaf spray: grows from o along d; bent once in the middle, lit as part of a round crown */
    card(o, d, side, L, W, cell, k, C, bend) {
      const x = side.clone().multiplyScalar(W / 2), nn = d.clone().cross(side).normalize(), m = o.clone().addScaledVector(d, L * .5).addScaledVector(nn, bend), e = o.clone().addScaledVector(d, L * .97).addScaledVector(nn, bend * .2), u0 = cell % 2 / 2 + .004, v0 = 1 - (cell >> 1) / 2 - .5 + .004, q = .492, rows = []; [[o, 0], [m, .5], [e, 1]].forEach(([p, t]) => { const row = []; for (const s of [-1, 1]) { const P = p.clone().addScaledVector(x, s), n = P.clone().sub(C); n.y = n.y * 1.25 + .25; n.normalize(); row.push(this.v(P, n, k(P), u0 + (s + 1) / 2 * q, v0 + t * q)); } rows.push(row); });
      for (let i = 0; i < 2; i++) this.i.push(rows[i][0], rows[i][1], rows[i + 1][1], rows[i][0], rows[i + 1][1], rows[i + 1][0]);
    }
    geo() { const g = new T3.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new T3.Float32BufferAttribute(a, s)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('uv', this.u, 2); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  }
  const dirOf = (a, el) => new V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
  /* a spreading tree about 2.2 units high. o: trunk height h, radius r, crown centre cy and sizes sx, sy, boughs, leaf cell, far cards */
  function spreading(o) {
    r = o.seed; const wood = new Mesh(), low = new Mesh(), leaves = [], C = new V3(0, o.cy - o.sy * .25, 0), bark = o.bark;
    const T = [0, .08, .35, .7, 1].map((t, i) => new V3(i > 1 ? rr(-.035, .035) : 0, t * o.h, i > 1 ? rr(-.035, .035) : 0)), TR = [1.75, 1.15, 1, .88, .8].map(k => k * o.r); wood.limb(T, TR, bark, 9); low.limb([T[0], T[2], T[4]], [TR[0], TR[2], TR[4]], bark, 5);
    const lump = (a, y) => 1 + .17 * Math.sin(a * 2 + o.seed) + .12 * Math.sin(a * 5 + y * 4), grow = (from, to, r0, r1, sag, sides) => { const P = [], R = [], n = 4; for (let i = 0; i <= n; i++) { const t = i / n, p = from.clone().lerp(to, t); p.y += Math.sin(t * PI) * sag; if (i && i < n) p.add(new V3(rr(-.03, .03), rr(-.03, .03), rr(-.03, .03))); P.push(p); R.push(lerp(r0, r1, t)); } wood.limb(P, R, bark, sides); return P; };
    for (let i = 0; i < o.boughs; i++) {
      const a = i * 2.39996 + rr(-.2, .2), f = (i + .5) / o.boughs, el = lerp(-.25, 1.35, Math.pow(f, .8)), q = lump(a, el), E = new V3(Math.cos(a) * Math.cos(el) * o.sx * .66 * q, o.cy + Math.sin(el) * o.sy * .62, Math.sin(a) * Math.cos(el) * o.sx * .66 * q), S = T[4].clone().lerp(T[3], rn() * .7), B1 = grow(S, E, o.r * .52, o.r * .16, .06, 6); if (i < 5) low.limb([S, B1[2], E], [o.r * .5, o.r * .34, o.r * .15], bark, 3);
      for (let j = 0; j < o.twigs; j++) {
        const s = B1[2 + j % 3], b = a + rr(-1.25, 1.25), e2 = clamp(el + rr(-.75, .75), -.55, 1.5), z = lump(b, e2) * rr(.8, 1), tip = new V3(Math.cos(b) * Math.cos(e2) * o.sx * z, o.cy + Math.sin(e2) * o.sy * z, Math.sin(b) * Math.cos(e2) * o.sx * z), P = grow(s, tip, o.r * .15, o.r * .05, .03, 3); leaves.push([P[2], P[4], 0], [P[4], P[4].clone().add(P[4]).sub(P[3]), 1], [P[3], P[4], 2]);
      }
    }
    const shade = p => { const d = Math.min(1.1, Math.hypot((p.x - 0) / o.sx, (p.y - o.cy) / o.sy, p.z / o.sx)), h = clamp((p.y - o.cy) / o.sy * .5 + .5, 0, 1), k = (.2 + .8 * d * d) * (.5 + .62 * h) * rr(.78, 1.16); return [k, k, k * .96]; }, full = new Mesh(), far = new Mesh();
    const put = (M, [a, b], size, cell) => { const out = b.clone().sub(C).normalize(), d = b.clone().sub(a).normalize().lerp(out, .45).add(new V3(rr(-.45, .45), rr(-.35, .3) - o.droop, rr(-.45, .45))).normalize(), side = new V3(rr(-1, 1), rr(-.5, .5), rr(-1, 1)).cross(d).normalize(), L = size * rr(.85, 1.2); M.card(b.clone().addScaledVector(d, -L * .42), d, side, L, L, cell, shade, C, rr(-.1, .1) * size); };
    leaves.forEach((l, i) => { put(full, l, o.leaf * .9, o.cell); if (l[2] || i % 2) put(full, l, o.leaf * .8, o.cell); }); for (let i = 0; i < o.far; i++) put(far, leaves[Math.floor((i + .5) / o.far * leaves.length)], o.leaf * o.big, o.cell);
    return { c: far.geo(), t: low.geo(), nc: full.geo(), nt: wood.geo() };
  }
  /* ashoka: a narrow spire of hanging leaves */
  function spire(o) {
    r = o.seed; const wood = new Mesh(), low = new Mesh(), full = new Mesh(), far = new Mesh(), T = [0, .1, .6, 1.4, 2.1].map(y => new V3(rr(-.01, .01), y, rr(-.01, .01))), R = [1.6, 1, .85, .5, .15].map(k => k * .036); wood.limb(T, R, o.bark, 8); low.limb([T[0], T[2], T[4]], [R[0], R[2], R[4]], o.bark, 4);
    const make = (M, n, z) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = lerp(.42, 2.28, t), a = i * 2.39996, w = .31 * Math.pow(Math.sin(PI * clamp(.13 + t * .84, 0, 1)), .7) * rr(.85, 1.1), out = dirOf(a, 0), p = out.clone().multiplyScalar(w * .62); p.y = y + .1; const d = out.clone().multiplyScalar(rr(.25, .55)).add(new V3(0, -1, 0)).normalize(), side = new V3(-out.z, 0, out.x).add(new V3(rr(-.4, .4), 0, rr(-.4, .4))).normalize(), k = rr(.55, .95) * (.7 + .4 * t), L = .5 * z;
      /* the picture hangs from its top edge */ M.card(p.clone().addScaledVector(d, L * .75), d.clone().negate(), side, L, L * .82, 2, () => [k, k, k], new V3(0, y - .06, 0), rr(-.03, .03)); } };
    make(full, 130, 1); make(far, 46, 1.35); return { c: far.geo(), t: low.geo(), nc: full.geo(), nt: wood.geo() };
  }
  /* palm: arching leaves, each two rows of leaflets folded along the stalk */
  function palm(o) {
    r = o.seed; const wood = new Mesh(), low = new Mesh(), P = [], R = [], K = []; for (let i = 0; i <= 26; i++) { const t = i / 26; P.push(new V3(.03 * Math.sin(t * 2.2), t, .02 * t * t)); R.push(.03 * (i === 0 ? 1.7 : i === 1 ? 1.25 : 1 - t * .25) * (i % 2 ? 1.07 : .95)); } wood.limb(P, R, o.bark, 9); low.limb([P[0], P[13], P[26]], [.036, .029, .024], o.bark, 5); const top = P[26];
    const make = (M, n, seg) => { for (let i = 0; i < n; i++) { const a = i * 2.39996 + rr(-.1, .1), t = i / n, el0 = lerp(1.3, -.5, Math.pow(t, .85)), L = rr(.52, .66) * (1 - .15 * Math.abs(t - .4)), out = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-out.z, 0, out.x), k = lerp(1.05, .62, t), row = []; let p = top.clone(), el = el0; const dry = i > n - 3 && rn() < .7; for (let j = 0; j <= seg; j++) { const f = j / seg, d = out.clone().multiplyScalar(Math.cos(el)).add(new V3(0, Math.sin(el), 0)), up = side.clone().cross(d).normalize(); if (up.y < 0) up.negate(); const w = .135, fold = .55 + f * .25, c = dry ? [k * 1.5, k * .95, k * .5] : [k, k, k]; row.push([p.clone(), side, up, w, fold, f, c]); p = p.clone().addScaledVector(d, L / seg); el -= (1.75 / seg) * (.5 + f); }
      for (const s of [-1, 1]) { let prev = null; for (const [q, sd, up, w, fold, f, c] of row) { const e = q.clone().addScaledVector(sd, s * w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold)), n2 = up.clone().multiplyScalar(.8).addScaledVector(sd, s * .3).add(new V3(0, .35, 0)).normalize(), x = [M.v(q, n2, c, f, .99), M.v(e, n2, c, f, .02)]; if (prev) M.i.push(prev[0], prev[1], x[1], prev[0], x[1], x[0]); prev = x; } } } };
    const full = new Mesh(), far = new Mesh(); make(full, 26, 7); make(far, 17, 4); for (let i = 0; i < 9; i++) { const a = rn() * 6.283, c = top.clone().add(new V3(Math.cos(a) * .035, -.03 - rn() * .03, Math.sin(a) * .035)); wood.limb([c.clone().add(new V3(0, .014, 0)), c.clone().add(new V3(0, .007, 0)), c.clone().add(new V3(0, -.007, 0)), c.clone().add(new V3(0, -.015, 0))], [.002, .013, .013, .002], [.33, .3, .1], 6); } return { c: far.geo(), t: low.geo(), nc: full.geo(), nt: wood.geo() };
  }
  function shrub(o) {
    r = o.seed; const full = new Mesh(), far = new Mesh(), C = new V3(0, .15, 0), sh = p => { const k = .35 + .7 * clamp(p.y / .95, 0, 1); return [k, k, k]; }, make = (M, n, z) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, el = Math.asin(clamp(1 - (i + .5) / n * 1.05, -.1, 1)), out = dirOf(a, el), q = (1 + .14 * Math.sin(a * 3)) * rr(.62, .9), p = new V3(out.x * .72 * q, .05 + out.y * .82 * q, out.z * .72 * q), d = out.clone().add(new V3(rr(-.5, .5), rr(0, .6), rr(-.5, .5))).normalize(), side = new V3(rr(-1, 1), rr(-.5, .5), rr(-1, 1)).cross(d).normalize(), L = .46 * z; M.card(p.addScaledVector(d, -L * .55), d, side, L, L, i % 3 ? 1 : 0, sh, C, rr(-.05, .05)); } }; make(full, 74, 1); make(far, 24, 1.45); return { c: far.geo(), t: null, nc: full.geo(), nt: null };
  }

  /* ---------- materials ---------- */
  const NOFLIP = T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
  const WIND = `uniform float pTime,pSway;uniform vec3 pNear;varying vec3 vPl;
vec3 blow(vec3 p,vec3 root,float h,float stiff){float a=root.x*.11+root.z*.09,g=.55+.45*sin(pTime*.31+root.x*.02+root.z*.017);vec2 w=vec2(sin(pTime*1.1+a)+.4*sin(pTime*2.3+a*1.7),cos(pTime*.9+a*1.3)*.6)*.018*h*h*g;vec3 f=vec3(sin(pTime*5.1+p.x*3.1+p.y*2.3),sin(pTime*4.3+p.z*2.9+p.x),cos(pTime*4.7+p.z*3.3+p.y))*.026*g*stiff;return (vec3(w.x,0.,w.y)+f)*pSway;}
bool gone(vec3 root,float far){float d=distance(root.xz,pNear.xy)+fract(root.x*7.31+root.z*3.17)*3.;return pNear.z>0.&&(far>.5?d<pNear.z:d>=pNear.z);}`;
  const PROJ = (far, stiff) => `vec4 plR=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);{vec4 q=modelMatrix*instanceMatrix*vec4(transformed,1.);vPl=q.xyz;if(gone(plR.xyz,${far}))transformed=vec3(0.);else if(distance(cameraPosition.xz,plR.xz)<140.){vec3 b=blow(q.xyz,plR.xyz,transformed.y,${stiff});transformed+=(transpose(mat3(instanceMatrix))*b)/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));}}`;
  const uni = s => { s.uniforms.pTime = U.time; s.uniforms.pNear = U.near; s.uniforms.pSway = U.sway; s.uniforms.pSunD = U.sunD; s.uniforms.pSunC = U.sunC; s.uniforms.pNite = U.nite; };
  function foliage(m, key, far, stiff) {
    m.customProgramCacheKey = () => 'plant' + key; m.onBeforeCompile = s => {
      uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + WIND).replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n' + PROJ(far, stiff) + '\n#else\n{vec4 q=modelMatrix*vec4(transformed,1.);vPl=q.xyz;float g=.55+.45*sin(pTime*.31+q.x*.02+q.z*.017);transformed+=vec3(sin(pTime*5.1+q.x*3.1+q.y*2.3),sin(pTime*4.3+q.z*2.9+q.x),cos(pTime*4.7+q.z*3.3+q.y))*.006*g*pSway;}\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;uniform float pNite;uniform vec3 pSunD,pSunC;float plF=0.;')
        /* keep crowns full when the picture is made smaller; flowers keep their own colour, leaves take the tree's tint */
        .replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 t=vMapUv*vec2(textureSize(map,0)),a=dFdx(t),b=dFdy(t);diffuseColor.a*=1.+max(0.,.5*log2(max(dot(a,a),dot(b,b))))*.3;plF=step(diffuseColor.g*1.35,diffuseColor.r)*step(diffuseColor.b*3.,diffuseColor.r);}')
        .replace('#include <color_fragment>', '{vec3 v=vColor.rgb;v=mix(vec3(dot(v,vec3(.3,.6,.1))),v,.68)*.78;diffuseColor.rgb*=mix(v,vec3(dot(v,vec3(.4,.5,.1))*3.1),plF)*pNite;}').replace('#include <normal_fragment_begin>', NOFLIP)
        .replace('#include <opaque_fragment>', '{vec3 V=normalize(vPl-cameraPosition);float lit=dot(pSunC,vec3(1.)),nl=max(dot(normalize((vec4(normal,0.)*viewMatrix).xyz),pSunD),.08),sh=lit>.01?clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb*pSunC,vec3(1.))*.3183*nl,1e-4),0.,1.):0.;float t=pow(max(dot(V,pSunD),0.),4.);outgoingLight+=diffuseColor.rgb*vec3(1.,1.12,.5)*pSunC*(.025+.3*t)*(.2+.8*sh);}\n#include <opaque_fragment>');
    }; m.needsUpdate = true; return m;
  }
  const barkOf = far => { const m = lam({}); m.side = T3.FrontSide; m.customProgramCacheKey = () => 'plant-bark' + far; m.onBeforeCompile = s => { uni(s); s.uniforms.bark = { value: BARK }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBk;\n' + WIND).replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk=uv;\n#ifdef USE_INSTANCING\n' + PROJ(far, '0.') + '\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBk;varying vec3 vPl;uniform float pNite;uniform sampler2D bark;').replace('#include <color_fragment>', '#include <color_fragment>\n{float b=texture2D(bark,vBk).r;diffuseColor.rgb*=(.25+1.9*b*b)*pNite;diffuseColor.rgb*=mix(.7,1.,smoothstep(0.,.7,vPl.y));}'); }; return m; };
  const barkFar = barkOf('1.'), barkNear = barkOf('0.'), leafNear = lam({ alphaTest: .4 }), frondNear = lam({ alphaTest: .35 });

  /* ---------- clipped hedges and potted bushes. The landmarks draw them as plain green blocks; every face painted in a hedge colour is noted
     here as it is built and later covered with leaf sprays. Nothing in the landmark files has to change ---------- */
  const HEDGE = tex(1024, 512, g => { SAT = 24; for (const c of [0, 1]) { g.save(); g.translate(c * 512, 0); g.beginPath(); g.rect(3, 3, 506, 506); g.clip(); for (const l0 of [15, 23, 32, 42]) for (let i = 0; i < 210; i++) { const a = rn() * 6.283, d = Math.sqrt(rn()) * (l0 < 30 ? 208 : 198), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d; leaf(g, x, y, rn() * 6.283, rr(26, 42), rr(8, 12), l0 + rr(-5, 8), 26, rr(-3, 3)); }
    if (c) for (let i = 0; i < 52; i++) { const a = rn() * 6.283, d = Math.sqrt(rn()) * 190, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, h = (rr(-9, 7) + 360) % 360, l = rr(42, 56), R = rr(9, 14); for (let e = 0; e < 5; e++) { const w = a + e * 1.257; g.fillStyle = `hsl(${h},84%,${l - e * 2}%)`; g.beginPath(); g.ellipse(x + Math.cos(w) * R * .62, y + Math.sin(w) * R * .62, R * .7, R * .46, w, 0, 7); g.fill(); } g.fillStyle = '#e9c54a'; g.beginPath(); g.arc(x, y, R * .2, 0, 7); g.fill(); } g.restore(); } SAT = 0; });
  const HQ = [], hedges = [], hedgeM = lam({ alphaTest: .42 }); let HK = null, FK = null, hqN = -1;
  { const q0 = B.prototype.quad, like = (k, b, i) => { const s = k[i] / b[i]; return s > .7 && s < 1.5 && Math.abs(k[0] - b[0] * s) < .004 && Math.abs(k[1] - b[1] * s) < .004 && Math.abs(k[2] - b[2] * s) < .004; };
    B.prototype.quad = function (a, b, c, d, k, uv, nm) { q0.call(this, a, b, c, d, k, uv, nm); if (k[1] > k[0] * 1.3) { if (!HK) HK = ['#3b6a2b', '#3f6a2b', '#3a652a', '#48702f'].map(h => col(h)); if (HK.some(h => like(k, h, 1))) HQ.push([a, b, c, d, 0]); } else if (k[0] > k[1] * 2.5) { if (!FK) FK = col('#c2344e'); if (like(k, FK, 0)) HQ.push([a, b, c, d, 1]); } }; }
  /* faces are sorted into squares of ground; a square gets its leaves only while the player is near, and loses them again far away */
  function hedgeBuild() {
    const M = new Map(), S = 28; for (const q of HQ) { const x = (q[0][0] + q[2][0]) / 2, z = (q[0][2] + q[2][2]) / 2, key = Math.floor(x / S) + ',' + Math.floor(z / S); let h = M.get(key); if (!h) { h = hedges.find(e => e.key === key); if (!h) hedges.push(h = { key, q: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, m: null, n: 0 }); M.set(key, h); if (h.m) { surface.remove(h.m); h.m.geometry.dispose(); h.m = null; } } h.q.push(q); for (const p of q.slice(0, 4)) { h.x0 = Math.min(h.x0, p[0]); h.x1 = Math.max(h.x1, p[0]); h.z0 = Math.min(h.z0, p[2]); h.z1 = Math.max(h.z1, p[2]); } }
    HQ.length = 0; for (const h of M.values()) { h.x = (h.x0 + h.x1) / 2; h.z = (h.z0 + h.z1) / 2; h.r = Math.hypot(h.x1 - h.x0, h.z1 - h.z0) / 2 + .5; }
  }
  function hedgeLeaves(h) {
    r = 9151 + (Math.abs(Math.round(h.x * 13 + h.z * 7)) % 5000); const m = new Mesh(), up = new V3(0, 1, 0), C = [];
    /* which side of a face is the outside: the one turned away from the middle of its own shape. Faces that were drawn one after the other
       and touch belong to one shape; only those within a metre count, so that a long or ring-shaped hedge is judged piece by piece */
    const mid = q => [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4], vk = p => p[0].toFixed(3) + ',' + p[1].toFixed(3) + ',' + p[2].toFixed(3), I = []; { let run = 0, S = new Set(); for (const q of h.q) { const K = [vk(q[0]), vk(q[1]), vk(q[2]), vk(q[3])]; if (!K.some(k => S.has(k))) { run++; S = new Set(); } for (const k of K) S.add(k); I.push([run, mid(q)]); } }
    const middle = i => { const [run, c] = I[i], o = new V3(); let n = 0; for (let j = Math.max(0, i - 400); j < Math.min(I.length, i + 400); j++) { const e = I[j]; if (e[0] !== run) continue; const m = e[1]; if ((m[0] - c[0]) ** 2 + (m[1] - c[1]) ** 2 + (m[2] - c[2]) ** 2 < 1) { o.x += m[0]; o.y += m[1]; o.z += m[2]; n++; } } return o.multiplyScalar(1 / n); };
    for (let qi = 0; qi < h.q.length; qi++) { const q5 = h.q[qi], [a, b, c, d, fl] = q5;
      const A = new V3(a[0], a[1], a[2]), Bv = new V3(b[0], b[1], b[2]), Cv = new V3(c[0], c[1], c[2]), D = new V3(d[0], d[1], d[2]), e1 = Bv.clone().sub(A), n = D.clone().sub(A).cross(e1), n2 = D.clone().sub(Cv).cross(Bv.clone().sub(Cv)), area = (n.length() + n2.length()) / 2; if (area < .003) continue; if (n.lengthSq() < 1e-9) n.copy(n2).negate(); n.normalize(); { const c = I[qi][1], o = new V3(c[0], c[1], c[2]).sub(middle(qi)); if (o.lengthSq() > .0004 && o.dot(n) < 0) n.negate(); } if (n.y < -.6) continue;
      const lu = Math.max(e1.length(), D.distanceTo(Cv)), lv = Math.max(D.distanceTo(A), Cv.distanceTo(Bv)), nu = Math.max(1, Math.round(lu / .2)), nv = Math.max(1, Math.round(lv / .2)); e1.normalize(); const w = n.clone().cross(e1);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const u = (i + rn()) / nu, v = (j + rn()) / nv, p = A.clone().lerp(Bv, u).lerp(D.clone().lerp(Cv, u), v), ph = rn() * 6.283, t = e1.clone().multiplyScalar(Math.cos(ph)).addScaledVector(w, Math.sin(ph)), s2 = n.clone().cross(t), tl = rr(.08, .5) * (rn() < .5 ? -1 : 1), y = s2.multiplyScalar(Math.cos(tl)).addScaledVector(n, Math.sin(tl)), s = rr(.25, .36) / 2, k = rr(.8, 1.12) * (n.y > .6 ? 1.08 : 1), nl = n.clone().multiplyScalar(.7).addScaledVector(up, .5).add(new V3(rr(-.2, .2), 0, rr(-.2, .2))).normalize(), cl = fl && rn() < .8 ? 1 : 0; p.addScaledVector(n, .035); C.push([rn(), p, t, y, s, k, nl, cl]);
      }
    }
    /* mixed up, so that drawing only the first part of the list thins the hedge evenly */
    C.sort((a, b) => a[0] - b[0]); for (const [, p, t, y, s, k, nl, cl] of C) { const o = []; for (const [i2, j2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.push(m.v(p.clone().addScaledVector(t, i2 * s).addScaledVector(y, j2 * s), nl, [k, k, k * .96], cl * .5 + .006 + (i2 + 1) / 2 * .488, .006 + (j2 + 1) / 2 * .988)); m.i.push(o[0], o[1], o[2], o[0], o[2], o[3]); }
    const g = m.geo(); h.m = new T3.Mesh(g, hedgeM); h.m.receiveShadow = true; h.n = m.i.length; surface.add(h.m);
  }

  /* ---------- called from city.js ---------- */
  let KINDS = null; const all = [], grid = new Map(), G = 40;
  function kinds(list, leafM, frondM) {
    const brown = col('#75604c'), grey = col('#938878'), mk = { 0: { h: 1, r: .072, cy: 1.55, sx: 1.02, sy: .74, boughs: 9, twigs: 9, leaf: .52, big: 1.5, far: 64, cell: 0, droop: .12, bark: brown, seed: 101 }, 1: { h: 1.02, r: .066, cy: 1.58, sx: 1.12, sy: .64, boughs: 9, twigs: 9, leaf: .52, big: 1.5, far: 60, cell: 1, droop: .08, bark: grey, seed: 211 }, 3: { h: .98, r: .062, cy: 1.5, sx: 1.24, sy: .5, boughs: 9, twigs: 9, leaf: .54, big: 1.5, far: 60, cell: 3, droop: .3, bark: grey, seed: 307 } };
    mk[6] = Object.assign({}, mk[0], { far: 34, big: 1.95, seed: 101 }); mk[7] = Object.assign({}, mk[1], { far: 32, big: 1.95, seed: 211 });
    KINDS = list.map((k, i) => { const g = mk[i] ? spreading(mk[i]) : i === 2 ? spire({ bark: brown, seed: 401 }) : i === 4 ? palm({ bark: grey, seed: 503 }) : shrub({ seed: 601 }); k.c = g.c; if (k.t) k.t = g.t; return g; });
    for (const [m, t, a, n, key, stiff] of [[leafM, LEAVES, .4, leafNear, 'leaf', '1.'], [frondM, FRONDS, .35, frondNear, 'frond', '.7']]) { m.map = n.map = t; m.alphaTest = a; foliage(m, key + 'F', '1.', stiff); foliage(n, key + 'N', '0.', stiff); } hedgeM.map = HEDGE; foliage(hedgeM, 'hedge', '0.', '.5');
  }
  function done() {
    const at = new Map(KINDS.map((g, i) => [g.c, i])), tk = new Set(KINDS.map(g => g.t).filter(Boolean)), m = new T3.Matrix4(), c = new T3.Color(); surface.traverse(o => {
      if (!o.isInstancedMesh) return; if (tk.has(o.geometry)) { o.material = barkFar; return; } const k = at.get(o.geometry); if (k === undefined) return;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const e = m.elements; if (Math.abs(e[5]) < .01) continue; if (o.instanceColor) o.getColorAt(i, c); else c.set(1, 1, 1); const t = { k: k === 6 ? 0 : k === 7 ? 1 : k, x: e[12], z: e[14], m: m.clone(), c: c.clone() }, q = Math.floor(t.x / G) + ',' + Math.floor(t.z / G); all.push(t); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(t); } });
    for (const g of KINDS.slice(0, 6)) { g.n = 0; g.m = [new T3.InstancedMesh(g.nc, g === KINDS[4] ? frondNear : leafNear, MAX), g.nt && new T3.InstancedMesh(g.nt, barkNear, MAX)].filter(Boolean); g.m[0].setColorAt(0, c.set(1, 1, 1)); g.m.forEach((x, i) => { x.count = 0; x.frustumCulled = false; x.receiveShadow = true; x.castShadow = false; if (i) x.instanceMatrix = g.m[0].instanceMatrix; surface.add(x); }); }
    grass(); hook();
  }
  /* the nearest trees change places with their full versions */
  const MAX = 90; let lx = 1e9, lz = 1e9, lv = -1;
  function nearest(x, z) {
    const R = FX.level < 1 ? 0 : FX.level > 1 ? 58 : 34; if (Math.hypot(x - lx, z - lz) < 3 && lv === FX.level) return; lx = x; lz = z; lv = FX.level; const L = []; if (R) for (let i = Math.floor((x - R) / G); i <= Math.floor((x + R) / G); i++) for (let j = Math.floor((z - R) / G); j <= Math.floor((z + R) / G); j++) for (const t of grid.get(i + ',' + j) || []) { const f = Math.fround(t.x) * 7.31 + Math.fround(t.z) * 3.17, d = Math.hypot(t.x - x, t.z - z); if (d < R + .5) L.push([d, t]); }
    L.sort((a, b) => a[0] - b[0]); const K = KINDS.slice(0, 6); let lim = R; for (const g of K) g.n = 0; for (const [d, t] of L) { const g = K[t.k]; if (g.n >= MAX) { lim = Math.min(lim, d - .1); break; } g.m[0].setMatrixAt(g.n, t.m); g.m[0].setColorAt(g.n++, t.c); }
    for (const g of K) { g.m.forEach(m => { m.count = g.n; m.visible = g.n > 0; }); g.m[0].instanceMatrix.needsUpdate = true; g.m[0].instanceColor.needsUpdate = true; } U.near.value.set(x, z, Math.max(0, lim));
  }

  /* ---------- lawns. A small picture taken from above says where grass is the top layer, how high it lies and what colour it has ---------- */
  const SIZE = 64, MASK = { value: null }, uG = { on: { value: 0 }, at: { value: new T3.Vector4(0, 0, SIZE, 0) }, tuf: { value: new T3.Vector2(17, .3) }, edge: { value: null } }, top = new T3.OrthographicCamera(-SIZE / 2, SIZE / 2, SIZE / 2, -SIZE / 2, .1, 9); let RT = null, ET = null, EQ = null, blades = null, gx = 1e9, gz = 1e9, gy = 0;
  { const m = CM.grass, was = m.onBeforeCompile, k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => k0() + '-turf' + (FX.level > 0 ? 1 : 0); m.onBeforeCompile = function (s, g) {
    was.call(this, s, g); if (FX.level < 1) return; s.uniforms.turf = { value: TURF }; s.uniforms.gEd = uG.edge; s.uniforms.gAt = uG.at; s.uniforms.gOn = uG.on; s.uniforms.pNite = U.nite; s.uniforms.gWet = FX.U.uFx; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGy;').replace('#include <project_vertex>', '#include <project_vertex>\nvGy=(modelMatrix*vec4(transformed,1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGy;uniform sampler2D turf,gEd;uniform float gOn,pNite;uniform vec4 gWet,gAt;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\nvec3 gBase=diffuseColor.rgb;{vec2 q=vWP;vec3 a=texture2D(turf,q*.53).rgb,b=texture2D(turf,vec2(q.y*.8+q.x*.6,q.y*.6-q.x*.8)*.19).rgb;vec3 t=a*(.45+b*2.1)*3.4;diffuseColor.rgb*=mix(vec3(1.),t,.85);diffuseColor.rgb*=(1.-.3*gWet.x)*pNite;diffuseColor.rgb*=vec3(.8,.88,.74)*(.6+.3*vn(q*.23));diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.2,1.04,.66),smoothstep(.56,.8,vn(q*.041+7.))*.45);if(gOn<.5&&gAt.w>.5){vec2 e=vec2((q.x-gAt.x)/gAt.z+.5,.5-(q.y-gAt.y)/gAt.z);float f=1.-smoothstep(.36,.47,max(abs(e.x-.5),abs(e.y-.5)));if(f>0.){float ed=(1.-texture2D(gEd,e).r)*f,s=smoothstep(.33,.43,ed+(vn(q*2.3)-.5)*.22+(vn(q*9.)-.5)*.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.095,.06)*(.75+.5*vn(q*5.))*pNite,s);}}}').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(gOn>.5)gl_FragColor=vec4(-1.-gBase.r,gBase.gb,vGy);');
  }; }
  function grass() {
    const g = new T3.InstancedBufferGeometry(), P = [], A = [], I = []; r = 8123; for (let b = 0; b < 9; b++) { const a = b * .7 + rn(), x = rr(-.13, .13), z = rr(-.13, .13), h = rr(.55, 1.1), l = rr(.25, .7), o = P.length / 3; for (const [t, w] of [[0, 1], [.5, .8], [1, 0]]) for (const s of w ? [-1, 1] : [0]) { P.push(x, z, s * w); A.push(a, t, h, l); } I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); }
    g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('bl', new T3.Float32BufferAttribute(A, 4)); g.setAttribute('normal', new T3.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T3.Float32BufferAttribute(P.map(() => 1), 3)); g.setIndex(I); g.instanceCount = 0;
    const m = lam({}); m.customProgramCacheKey = () => 'plant-blades'; m.onBeforeCompile = s => {
      uni(s); s.uniforms.mask = MASK; s.uniforms.gEd = uG.edge; s.uniforms.gAt = uG.at; s.uniforms.gTu = uG.tuf; s.uniforms.gWet = FX.U.uFx;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 bl;uniform sampler2D mask,gEd;uniform vec4 gAt;uniform vec2 gTu;uniform float pTime,pSway;varying vec3 vPl;varying vec4 vGr;
vec2 gh(vec2 p){p=mod(p,1021.);return fract(sin(vec2(dot(p,vec2(12.98,78.23)),dot(p,vec2(39.35,11.13))))*4375.85);}`).replace('#include <begin_vertex>', `vec3 transformed;{
float n=ceil(gTu.x*2./gTu.y),id=float(gl_InstanceID);vec2 c=vec2(mod(id,n),floor(id/n))+floor(cameraPosition.xz/gTu.y)-floor(n*.5),h=gh(c),root=(c+h)*gTu.y;
float dist=distance(root,cameraPosition.xz),keep=1.-smoothstep(gTu.x*.55,gTu.x,dist);vec2 wp=root+position.xy;
vec4 k=texture2D(mask,vec2((wp.x-gAt.x)/gAt.z+.5,.5-(wp.y-gAt.y)/gAt.z));float ed=1.-texture2D(gEd,vec2((root.x-gAt.x)/gAt.z+.5,.5-(root.y-gAt.y)/gAt.z)).r;bool no=k.r>-.9||h.x*.9+.05>keep||ed+(h.y-.5)*.2>.35;
float patchy=.5+.5*sin(root.x*.7+sin(root.y*.43)*2.)*sin(root.y*.61+1.3),H=bl.z*(.06+.075*patchy+(h.y>.965?.13:0.))*mix(.75,1.,keep)*(1.+1.2*smoothstep(.07,.22,ed)),wd=.0048*(1.+dist*.13),t=bl.y;
float g=.5+.5*sin(pTime*1.3+root.x*.5+root.y*.3);vec2 d=vec2(cos(bl.x),sin(bl.x)),e=vec2(-d.y,d.x);vec2 p=wp+e*position.z*wd+d*bl.w*H*t*t+vec2(g*.35+.12*sin(pTime*6.+root.x*3.+bl.x),g*.2)*H*t*t*pSway;
transformed=no?vec3(0.,-999.,0.):vec3(p.x,k.a+H*t*(1.-.25*bl.w*t),p.y);vGr=vec4(-1.-k.r,k.gb,t);vPl=transformed;
if(h.y>.9)vGr.rgb=mix(vGr.rgb,vec3(.4,.33,.15),.5*t);vGr.rgb*=.8+.5*h.x;}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;varying vec4 vGr;uniform float pNite;uniform vec3 pSunD,pSunC;uniform vec4 gWet;').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(vec3(dot(vGr.rgb,vec3(.3,.6,.1))),vGr.rgb,.76)*vec3(.66,.75,.6)*mix(.5,1.4,vGr.a)*(1.-.25*gWet.x)*pNite;').replace('#include <normal_fragment_begin>', NOFLIP).replace('#include <opaque_fragment>', '{float t=pow(max(dot(normalize(vPl-cameraPosition),pSunD),0.),3.);outgoingLight+=reflectedLight.directDiffuse*vec3(1.1,1.3,.4)*vGr.a*(.1+1.1*t);}\n#include <opaque_fragment>');
    };
    blades = new T3.Mesh(g, m); blades.frustumCulled = false; blades.receiveShadow = true; blades.visible = false; surface.add(blades);
  }
  function lawn(x, y, z) {
    const far = Math.hypot(x - gx, z - gz) > 5 || Math.abs(y - gy) > 1.5; if (!far && lv === FX.level) return; gx = Math.round(x); gz = Math.round(z); gy = y; if (!RT) { RT = FX.target(320, 320, { depthBuffer: true, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }); MASK.value = RT.texture; }
    top.position.set(gx, y + 1.6, gz); top.up.set(0, 0, -1); top.lookAt(gx, y - 5, gz); top.updateMatrixWorld(); const off = [blades, ...MOVERS(), ...FLEETM(), ...cells.filter(c => c.m.isInstancedMesh || Math.hypot(c.x - gx, c.z - gz) - c.r > SIZE).map(c => c.m), ...KINDS.slice(0, 6).flatMap(g => g.m)], sh = ren.shadowMap.needsUpdate, w = FX.U.uFx.value.z, fog = scene.fog; scene.fog = null; FX.U.uFx.value.z = 0; ren.shadowMap.needsUpdate = false; uG.on.value = 1; const t0 = ren.getRenderTarget(); FX.hidden(off, () => { ren.setRenderTarget(RT); ren.render(scene, top); }); uG.on.value = 0; if (!ET) { ET = FX.target(160, 160); EQ = FX.quad({ t: MASK }, 'uniform sampler2D t;void main(){float s=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec2 o=vec2(float(x),float(y));if(dot(o,o)<10.5)s+=step(texture2D(t,u+o/320.).r,-.9);}gl_FragColor=vec4(s/37.,0.,0.,1.);}'); uG.edge.value = ET.texture; } FX.pass(EQ, ET); ren.setRenderTarget(t0); ren.shadowMap.needsUpdate = sh; FX.U.uFx.value.z = w; scene.fog = fog; uG.at.value.set(gx, gz, SIZE, 1);
  }
  const FLEETM = () => typeof FLEET === 'undefined' || !FLEET ? [] : Object.values(FLEET.kits).flatMap(k => [...k.m, k.glass].filter(Boolean));
  const MOVERS = () => [typeof HERO !== 'undefined' && HERO.g, ...(RM.cars || []).map(v => v.g)].filter(Boolean);
  let hooked = false;
  function hook() {
    if (hooked || !FX.H) return; hooked = true; FX.listen('level', () => { const k = CM.grass.customProgramCacheKey; surface.traverse(o => { if (o.material && o.material.customProgramCacheKey === k) o.material.needsUpdate = true; }); if (FX.level < 1) { nearest(1e7, 1e7); blades.visible = false; for (const h of hedges) if (h.m) h.m.visible = false; } }); FX.H.pre.push(roam => {
      if (!KINDS || !blades) return; U.time.value = FX.U.uTime.value || performance.now() / 1000; U.nite.value = 1 - .58 * SKY.night; U.sway.value = 1 + (FX.rain || 0) * .9; const p = cam.position, low = roam && RM.y !== undefined ? RM.y : p.y; const lev = lv; nearest(roam ? p.x : 1e7, roam ? p.z : 1e7); const show = !!roam && FX.level > 0 && p.y - low < 12; if (show) { if (lev !== FX.level) gx = 1e9; lawn(p.x, low, p.z); const hi = FX.level > 1; uG.tuf.value.set(hi ? 24 : 15, hi ? .19 : .25); const n = Math.ceil(uG.tuf.value.x * 2 / uG.tuf.value.y); blades.geometry.instanceCount = n * n; } blades.visible = show; uG.at.value.w = show ? 1 : 0;
      if (HQ.length) { if (HQ.length === hqN) hedgeBuild(); hqN = HQ.length; } const R = FX.level > 1 ? 190 : 130; let made = 0; for (const h of hedges) { const d = Math.hypot(h.x - p.x, h.z - p.z) - h.r, v = d < R; if (v && !h.m && (made++ < 1 || d < 25)) hedgeLeaves(h); if (!h.m) continue; if (d > R + 160) { surface.remove(h.m); h.m.geometry.dispose(); h.m = null; continue; } h.m.visible = v; if (v) h.m.geometry.setDrawRange(0, d < 32 ? h.n : Math.floor(h.n * (d < 75 ? .6 : .36) / 6) * 6); }
    });
  }
  return { kinds, done, hook, U, all, get near() { return KINDS && KINDS.slice(0, 6).map(g => g.n); }, get blades() { return blades; }, get mask() { return RT; }, get hedges() { return hedges; }, tris: () => KINDS.map(g => [g.c, g.t, g.nc, g.nt].map(x => x ? x.index.count / 3 : 0)) };
})();
