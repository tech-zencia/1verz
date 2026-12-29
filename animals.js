/* animals.js: the tonga horse and the street cow, modelled as rounded bodies instead of boxes, with small movements while they stand.

   Load after city.js and before oldcity.js builds (any place after city.js in index.html works: nothing runs until the city is built).
   - ocTonga() in oldcity.js calls ANIMALS.tonga(x, z, yaw) and then leaves its own box horse out. Cart, driver and collision stay as they were.
   - The cows are the 'cow' entries of SPOTS, as before; the old instanced box cows of Traffic are switched off here (count 0) and these drawn instead.
   - Every animal is a handful of shared shapes (body, neck, head, tail, upper and lower legs) drawn with instancing: eight draw calls per kind
     however many animals there are, and none at all when no animal is within ANIMALS.far metres.
   - ANIMALS.on = 0 before the city is built gives the old box animals back. Nothing here touches collisions or random numbers.
   All shapes, sizes, colours and the harness are made by hand from general knowledge of the animals: no photos were traced, no model downloaded. */
const ANIMALS = (() => {
  const A = { on: 1, cowsOn: 0, far: 260, horses: [], cows: [], live: [], rigs: [], t: 0, log: {}, kinds: {} };
  const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], lp = (a, b, f) => a + (b - a) * f, cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- a small builder for rounded shapes: every vertex is shared, so the surface is shaded smooth ---------- */
  class G {
    constructor() { this.p = []; this.c = []; this.i = []; }
    v(p, k) { this.p.push(p[0], p[1], p[2]); this.c.push(k[0], k[1], k[2]); return this.p.length / 3 - 1; }
    /* Skin over a row of rings. A ring is [point, up, down, half width, colour, colour of the lower half]; a point with two numbers lies at z = o.z.
       "up" is the side of o.ref (the back of a body, the front of a leg). o.arc = [from, to] covers only part of the way round (straps, cloths),
       o.g makes it that much fatter, o.e squares the section off (2 is an ellipse), o.tp narrows the upper half. Returns each ring's frame. */
    loft(R, o = {}) {
      const n = o.n || 10, open = !!o.arc, a0 = open ? o.arc[0] : 0, a1 = open ? o.arc[1] : 6.28319, cols = open ? n + 1 : n, e = 2 / (o.e || 2), g = o.g || 0, F = [], base = this.p.length / 3;
      R = R.map(r => { const p = r[0].length === 2 ? [r[0][0], r[0][1], o.z || 0] : r[0], u = r[1]; return { p, u, d: r[2] === undefined ? u : r[2], w: r[3] === undefined ? u : r[3], k: r[4] || o.k, kd: r[5] || o.kd, tp: r[6] === undefined ? o.tp || 0 : r[6] }; });
      R.forEach((r, i) => {
        const L1 = R.length - 1, t = unit(o.loop ? add3(R[i === L1 ? 1 : i + 1].p, R[i === 0 ? L1 - 1 : i - 1].p, -1) : add3(R[Math.min(i + 1, L1)].p, R[Math.max(i - 1, 0)].p, -1)); let ref = o.ref || (Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]);
        const nn = unit(add3(ref, t, -dot(ref, t))), b = cross(t, nn); F.push({ p: r.p, t, n: nn, b, u: r.u, d: r.d, w: r.w });
        for (let j = 0; j < cols; j++) {
          const a = a0 + (a1 - a0) * j / n, c0 = Math.cos(a), s0 = Math.sin(a), c = Math.sign(c0) * Math.abs(c0) ** e, s = Math.sign(s0) * Math.abs(s0) ** e, ru = (c > 0 ? r.u : r.d) + g, w = (r.w + g) * (1 - r.tp * Math.max(0, c));
          let k = r.k; if (r.kd) k = mix(k, r.kd, cl((-c + .15) / .7, 0, 1)); if (o.kf) k = o.kf(i, a, k) || k;
          this.v([r.p[0] + nn[0] * c * ru + b[0] * s * w, r.p[1] + nn[1] * c * ru + b[1] * s * w, r.p[2] + nn[2] * c * ru + b[2] * s * w], k);
        }
      });
      const V = (i, j) => base + i * cols + (open ? j : j % n);
      for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const a = V(i, j), b = V(i, j + 1), c = V(i + 1, j), d = V(i + 1, j + 1); this.i.push(a, b, c, b, d, c); }
      if (!open && o.cap !== 0) { const L = R.length - 1, s = this.v(R[0].p, R[0].k), q = this.v(R[L].p, R[L].k); for (let j = 0; j < n; j++) { this.i.push(s, V(0, j + 1), V(0, j), q, V(L, j), V(L, j + 1)); } }
      return F;
    }
    ball(p, r, k, sx = 1, sy = 1, sz = 1, n = 8) { const R = []; for (let i = 0; i <= 4; i++) { const a = Math.PI * i / 4, q = Math.max(.02, Math.sin(a)) * r; R.push([[p[0] - Math.cos(a) * r * sx, p[1], p[2]], q * sy, q * sy, q * sz]); } this.loft(R, { n, k }); }
    rope(P, r, k, n = 5) { this.loft(P.map((p, i) => [p, Array.isArray(r) ? r[i] : r]), { n, k }); }
    /* a sheet through rows of points (manes, tassels) */
    sheet(rows, k) { const base = this.p.length / 3, m = rows[0].length; rows.forEach((r, i) => r.forEach((p, j) => this.v(p, Array.isArray(k[0]) ? k[Math.min(j, k.length - 1)] : k))); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = base + i * m + j, b = a + 1, c = a + m, d = c + 1; this.i.push(a, b, c, b, d, c); } }
    geo() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(new Float32Array(this.p.length / 3 * 2), 2)); g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
  }
  /* the trunk as a table of [x, top, bottom, half width]; mid says how far up the widest place is */
  const trunk = (T, mid) => T.map(([x, top, bot, w]) => [[x, lp(bot, top, mid)], (top - bot) * (1 - mid), (top - bot) * mid, w]);
  const ringAt = (R, x) => { let i = 0; while (i < R.length - 2 && R[i + 1][0][0] < x) i++; const a = R[i], b = R[i + 1], f = cl((x - a[0][0]) / (b[0][0] - a[0][0]), 0, 1); return [[x, lp(a[0][1], b[0][1], f)], lp(a[1], b[1], f), lp(a[2], b[2], f), lp(a[3], b[3], f)]; };
  /* a strap or cloth lying on the trunk between x0 and x1 */
  const band = (g, R, x0, x1, lift, arc, k, n = 12, e, tp) => g.loft((Array.isArray(x0) ? x0 : [x0, (x0 + x1) / 2, x1]).map((x, i) => { const r = ringAt(R, x); return [r[0], r[1], r[2], r[3], Array.isArray(k[0]) ? k[i] : k]; }), { arc, g: lift, n, cap: 0, e, tp });
  const C = h => col(h);

  /* ---------- the tonga horse: a small lean bay, about 1.42 m at the withers, in harness ---------- */
  function horse() {
    const coat = C('#633a20'), light = C('#77492a'), dark = C('#38210f'), pt = C('#1b1411'), hoof = C('#2b2622'), hair = C('#15100e'), lea = C('#1c1512'), brass = C('#c79a3a'), red = C('#a8261f'), gold = C('#d8aa34'), grn = C('#1f6a45'), eye = C('#0b0908'), pink = C('#5a4038');
    const P = {}, mk = () => new G(), body = P.body = mk(), neck = P.neck = mk(), head = P.head = mk(), tail = P.tail = mk(), fu = P.fu = mk(), fl = P.fl = mk(), hu = P.hu = mk(), hl = P.hl = mk();
    const TR = trunk([[-.75, 1.24, 1.04, .05], [-.71, 1.33, .92, .16], [-.6, 1.415, .81, .245], [-.43, 1.45, .775, .275], [-.22, 1.42, .8, .262], [0, 1.39, .745, .285], [.22, 1.39, .715, .28], [.4, 1.415, .71, .252], [.52, 1.44, .74, .225], [.64, 1.385, .8, .2], [.74, 1.28, .88, .155], [.8, 1.18, .97, .07]], .52);
    body.loft(TR.map(r => [...r, coat, light]), { n: 14, tp: .22 });
    /* harness on the body: red cloth with a gold edge under a leather pad, girth, back strap, a strap round the quarters, loops to the shafts */
    band(body, TR, [.2, .225, .226, .474, .475, .5], 0, .012, [-1.2, 1.2], [gold, gold, red, red, gold, gold], 12, 2, .22); band(body, TR, .28, .4, .028, [-.8, .8], lea, 10, 2, .22); band(body, TR, .31, .37, .012, [0, 6.28319], lea, 14, 2, .22);
    band(body, TR, -.7, .28, .012, [-.09, .09], lea, 2, 2, 0); band(body, TR, -.47, -.42, .01, [-1.95, 1.95], lea, 12, 2, .22);
    const side = (x, y) => { const r = ringAt(TR, x), c = (y - r[0][1]) / (y > r[0][1] ? r[1] : r[2]); return r[3] * Math.sqrt(Math.max(0, 1 - c * c)) * (1 - .22 * Math.max(0, c)); };
    { const Q = []; for (const x of [.3, .1, -.15, -.4, -.6, -.72]) Q.push([x, 1.0, side(x, 1.0) + .012]); Q.push([-.775, 1.0, 0]); for (let i = 5; i >= 0; i--) Q.push([Q[i][0], 1.0, -Q[i][2]]); body.loft(Q.map(p => [p, .028, .028, .007]), { n: 4, k: lea, ref: [0, 1, 0], cap: 0 }); }
    for (const t of [-1, 1]) { body.rope([[.34, 1.22, t * (side(.34, 1.22) + .01)], [.34, 1.02, t * .36], [.34, .93, t * .436]], .016, lea, 5); body.loft([[[.3, .93, t * .436], .045], [[.38, .93, t * .436], .045]], { n: 8, k: brass, ref: [0, 1, 0], cap: 0 }); for (const x of [.33, .35]) body.ball([x + .01, 1.46, t * .09], .016, brass); }
    for (const t of [-1, 1]) body.rope([[.34, 1.462, t * .09], [-.1, 1.43, t * .13], [-.43, 1.462, t * .13], [-.72, 1.38, t * .13], [-1.06, 1.43, t * .1]], .007, lea, 4);   /* reins, from the pad to the driver's hands */
    /* collar round the base of the neck, brass hames on it, a tassel each side */
    const NK = [[[.56, 1.13], .2, .23, .165], [[.66, 1.25], .185, .2, .14], [[.8, 1.43], .135, .15, .092], [[.96, 1.62], .105, .11, .075], [[1.07, 1.75], .085, .09, .068]];
    { const a = NK[0], b = NK[1], at = f => [[lp(a[0][0], b[0][0], f), lp(a[0][1], b[0][1], f)], lp(a[1], b[1], f), lp(a[2], b[2], f), lp(a[3], b[3], f)], ring = (f, g) => { const r = at(f); return [r[0], r[1] + g, r[2] + g, r[3] + g]; };
      body.loft([ring(.6, .0), ring(.72, .04), ring(1.0, .052), ring(1.28, .04), ring(1.4, .0)], { n: 14, k: lea, ref: [-1, 1, 0], kf: (i, a, k) => i === 2 ? red : k, cap: 0 });
      for (const t of [-1, 1]) { body.loft([ring(.93, .06), ring(1.07, .06)], { n: 6, k: brass, ref: [-1, 1, 0], arc: t > 0 ? [.25, 2.7] : [-2.7, -.25], cap: 0 }); body.ball([.63, 1.49, t * .06], .022, brass); body.rope([[.7, 1.0, t * .2], [.7, .93, t * .205], [.7, .86, t * .2]], [.014, .026, .004], t > 0 ? red : grn, 6); } }
    /* neck, with the mane lying on the off side */
    const NF = neck.loft(NK.map(r => [...r, coat, light]), { n: 12, ref: [-1, 1, 0], tp: .3 });
    { const rows = NF.map((f, i) => { const top = add3(f.p, f.n, f.u + .022), jag = i % 2 ? .1 : .15; return [add3(top, f.b, -.012), add3(top, f.b, .015), add3(add3(f.p, f.n, f.u - .045), f.b, f.w * .5 + .014), add3(add3(f.p, f.n, f.u - jag), f.b, f.w * .8 + .018)]; }); neck.sheet(rows, hair);
      const rows2 = NF.map(f => { const top = add3(f.p, f.n, f.u + .025); return [add3(top, f.b, .015), add3(top, f.b, -.012), add3(add3(f.p, f.n, f.u - .03), f.b, -f.w * .4)]; }); neck.sheet(rows2, hair); }
    for (const t of [-1, 1]) neck.rope([[1.36, 1.3, t * .062], [1.0, 1.36, t * .13], [.62, 1.4, t * .2], [.36, 1.462, t * .09]], .007, lea, 4);   /* reins, bit to pad */
    /* head: long, deep at the jaw, narrow at the muzzle */
    const HD = [[[1.045, 1.8], .04, .05, .05], [[1.09, 1.735], .078, .11, .092], [[1.165, 1.61], .078, .125, .098], [[1.25, 1.47], .062, .09, .074, coat, dark], [[1.32, 1.355], .052, .062, .056, dark, pt], [[1.37, 1.275], .05, .055, .058, pt, pt], [[1.395, 1.235], .028, .032, .04, pt, pt]];
    const HF = head.loft(HD.map(r => [r[0], r[1], r[2], r[3], r[4] || coat, r[5] || coat]), { n: 12, ref: [1, .35, 0], e: 2.3 });
    for (const t of [-1, 1]) {
      head.ball([1.185, 1.635, t * .088], .024, eye, 1, 1, .7); head.ball([1.385, 1.275, t * .04], .013, eye);
      head.loft([[[1.07, 1.775, t * .055], .022, .022, .03, coat], [[1.075, 1.85, t * .068], .012, .016, .034, coat, pink], [[1.085, 1.925, t * .072], .003, .003, .006, dark]], { n: 6, ref: [1, 0, 0] });   /* ear */
      /* bridle: cheek strap, blinker beside the eye, bit ring */
      head.rope([[1.095, 1.78, t * .075], [1.19, 1.585, t * .104], [1.335, 1.33, t * .062]], .009, lea, 4);
      head.loft([[[1.135, 1.7, t * .112], .003, .003, .03], [[1.155, 1.655, t * .122], .003, .003, .042], [[1.175, 1.61, t * .112], .003, .003, .03]], { n: 6, k: lea, ref: [0, 0, t] }); head.ball([1.345, 1.31, t * .066], .02, brass, .4, 1, 1);
    }
    { const ring = (i, f, g) => { const a = HD[i], b = HD[i + 1]; return [[lp(a[0][0], b[0][0], f), lp(a[0][1], b[0][1], f)], lp(a[1], b[1], f) + g, lp(a[2], b[2], f) + g, lp(a[3], b[3], f) + g]; };
      head.loft([ring(3, .5, .008), ring(3, .78, .008)], { n: 10, k: lea, ref: [1, .35, 0], e: 2.3, cap: 0 }); head.loft([ring(1, .12, .008), ring(1, .34, .008)], { n: 10, k: lea, ref: [1, .35, 0], e: 2.3, arc: [-1.7, 1.7], cap: 0 });   /* noseband, browband */
      head.ball([1.185, 1.725, 0], .03, red, .7, 1, 1); head.sheet([[[1.08, 1.82, -.03], [1.12, 1.8, -.035], [1.17, 1.72, -.04]], [[1.085, 1.825, 0], [1.13, 1.8, 0], [1.19, 1.7, 0]], [[1.08, 1.82, .03], [1.12, 1.8, .035], [1.17, 1.72, .04]]], hair); }   /* a red rosette, the forelock */
    /* tail */
    tail.loft([[[-.7, 1.31], .03, .035, .035], [[-.775, 1.3], .04, .05, .045], [[-.84, 1.2], .05, .06, .055], [[-.875, 1.02], .06, .07, .07], [[-.885, .8], .06, .065, .07], [[-.88, .6], .045, .05, .055], [[-.87, .44], .012, .012, .015]], { n: 8, k: hair, ref: [-1, 0, 0] });
    /* legs, drawn at z = 0 and set out to each side when placed: bay above, black below the knee and hock */
    const leg = (g, R, o) => g.loft(R, Object.assign({ n: 8, ref: [1, 0, 0] }, o));
    leg(fu, [[[.6, 1.1], .1, .13, .085, coat], [[.6, .9], .085, .105, .078, coat], [[.6, .76], .062, .078, .058, coat], [[.6, .6], .046, .054, .045, coat], [[.6, .5], .043, .043, .043, dark], [[.6, .44], .047, .04, .046, pt], [[.6, .405], .034, .034, .036, pt]]);
    leg(fl, [[[.6, .46], .036, .034, .036, pt], [[.6, .4], .034, .034, .034, pt], [[.6, .26], .026, .03, .026, pt], [[.6, .135], .034, .042, .033, pt], [[.622, .075], .03, .03, .03, pt], [[.636, .058], .043, .038, .043, hoof], [[.652, .0], .056, .044, .05, hoof]]);
    leg(hu, [[[-.44, 1.2], .15, .16, .1, coat], [[-.4, .95], .125, .135, .088, coat], [[-.44, .78], .075, .085, .062, coat], [[-.52, .64], .05, .058, .046, coat], [[-.575, .56], .042, .056, .044, dark], [[-.585, .51], .038, .046, .04, pt]]);
    leg(hl, [[[-.575, .58], .038, .046, .04, pt], [[-.58, .5], .038, .044, .038, pt], [[-.572, .33], .029, .032, .027, pt], [[-.565, .135], .036, .044, .034, pt], [[-.542, .075], .03, .03, .03, pt], [[-.528, .058], .043, .038, .043, hoof], [[-.512, .0], .056, .044, .05, hoof]]);
    return { P, piv: { neck: [.6, 1.16, 0], head: [1.07, 1.75, 0], tail: [-.71, 1.31, 0], fu: [.6, 1.02, 0], fl: [.6, .44, 0], hu: [-.44, 1.14, 0], hl: [-.58, .55, 0] }, zf: .125, zh: .135 };
  }

  /* ---------- the street cow: a desi cow with a hump, a dewlap and a long tail, about 1.22 m at the back. White vertices: each one is tinted ---------- */
  function cow() {
    const coat = [.95, .93, .88], light = [1, .98, .94], dust = [.74, .68, .58], nose = [.13, .11, .1], hoof = [.2, .18, .16], horn = [.34, .31, .27], tip = [.1, .09, .08], eye = [.03, .03, .03], tuft = [.12, .1, .09], pink = [.78, .56, .5], rim = [.38, .33, .3];
    const P = {}, mk = () => new G(), body = P.body = mk(), neck = P.neck = mk(), head = P.head = mk(), tail = P.tail = mk(), fu = P.fu = mk(), fl = P.fl = mk(), hu = P.hu = mk(), hl = P.hl = mk();
    const grey = [.8, .78, .75];
    const TT = [[-.755, 1.17, .96, .09, .2], [-.72, 1.215, .83, .19, .2], [-.6, 1.24, .72, .25, .22], [-.41, 1.25, .63, .28, .1], [-.15, 1.22, .56, .3, .34], [.08, 1.2, .525, .305, .36], [.3, 1.2, .53, .285, .36], [.46, 1.215, .56, .25, .34], [.58, 1.19, .62, .215, .3], [.68, 1.12, .7, .17, .3], [.75, 1.03, .8, .07, .3]], TR = trunk(TT, .45);
    body.loft(TR.map((r, i) => [...r, i > 6 ? grey : coat, light, TT[i][4]]), { n: 14, e: 2.35 });
    { const H = []; for (let i = 0; i <= 8; i++) { const f = i / 8, h = Math.sin(Math.PI * f) ** .8; H.push([[.2 + .42 * f, 1.12], .03 + .14 * h, .05, .05 + .1 * h]); } body.loft(H, { n: 12, k: grey }); }   /* hump, over the shoulders */
    body.ball([-.3, .62, 0], .115, pink, 1.1, .8, .9); for (const t of [-1, 1]) for (const x of [-.34, -.25]) body.rope([[x, .54, t * .045], [x, .48, t * .05]], [.016, .01], pink, 5);   /* udder */
    const NK = [[[.5, .92], .22, .27, .16], [[.64, .99], .19, .24, .135], [[.8, 1.06], .15, .185, .11], [[.94, 1.115], .115, .125, .095]];
    neck.loft(NK.map((r, i) => [...r, i < 3 ? grey : coat, light]), { n: 12, ref: [-.3, 1, 0], tp: .2 });
    neck.loft([[[.98, .97], .05, .01, .016], [[.88, .84], .13, .014, .024], [[.78, .72], .2, .016, .03], [[.69, .63], .22, .016, .032], [[.62, .585], .16, .014, .028], [[.56, .6], .08, .01, .016]], { n: 6, k: light, ref: [.5, 1, 0] });   /* dewlap */
    const HD = [[[.9, 1.18], .04, .05, .065], [[.955, 1.135], .085, .105, .115], [[1.04, 1.065], .082, .11, .115], [[1.125, .995], .068, .095, .092], [[1.195, .935], .06, .082, .084, coat, dust], [[1.25, .89], .058, .074, .086, dust, nose], [[1.285, .86], .05, .062, .08, nose, nose], [[1.303, .845], .03, .035, .055, nose, nose]];
    head.loft(HD.map(r => [r[0], r[1], r[2], r[3], r[4] || coat, r[5] || coat]), { n: 12, ref: [1, .9, 0], e: 2.5 });
    for (const t of [-1, 1]) {
      head.ball([1.06, 1.09, t * .108], .021, eye, 1, 1, .6); head.ball([1.292, .875, t * .036], .012, eye);
      head.loft([[[.965, 1.13, t * .095], .014, .014, .032, coat], [[.955, 1.115, t * .18], .014, .016, .052, coat, pink], [[.945, 1.085, t * .255], .004, .004, .008, coat]], { n: 6, ref: [1, 0, 0] });   /* ear, held sideways */
      head.rope([[.945, 1.185, t * .065], [.93, 1.25, t * .135], [.935, 1.34, t * .16], [.96, 1.42, t * .13]], [.03, .025, .017, .003], horn, 6);
    }
    tail.loft([[[-.71, 1.165], .03, .03, .032, coat], [[-.775, 1.125], .027, .03, .028, coat], [[-.805, 1.02], .022, .022, .022, coat], [[-.81, .7], .016, .016, .016, coat], [[-.81, .47], .013, .013, .013, dust], [[-.81, .4], .035, .035, .035, tuft], [[-.81, .28], .04, .04, .04, tuft], [[-.81, .17], .006, .006, .006, tuft]], { n: 6, ref: [-1, 0, 0] });
    const leg = (g, R) => g.loft(R, { n: 8, ref: [1, 0, 0] });
    leg(fu, [[[.5, .9], .08, .09, .04, coat], [[.5, .76], .1, .115, .078, coat], [[.5, .6], .066, .076, .06, coat], [[.5, .47], .052, .054, .05, coat], [[.5, .4], .054, .048, .052, coat], [[.5, .36], .043, .043, .043, coat]]);
    leg(fl, [[[.5, .42], .045, .045, .045, coat], [[.5, .35], .044, .044, .044, coat], [[.5, .22], .035, .038, .035, coat], [[.5, .11], .044, .05, .042, dust], [[.514, .066], .04, .04, .04, dust], [[.522, .052], .054, .048, .054, hoof], [[.54, 0], .064, .052, .06, hoof]]);
    leg(hu, [[[-.42, 1.04], .13, .14, .07, coat], [[-.36, .84], .14, .15, .1, coat], [[-.43, .68], .085, .095, .07, coat], [[-.51, .55], .056, .066, .053, coat], [[-.56, .475], .05, .066, .052, coat], [[-.57, .43], .044, .052, .046, coat]]);
    leg(hl, [[[-.56, .5], .044, .052, .046, coat], [[-.565, .43], .044, .05, .044, coat], [[-.548, .27], .036, .04, .034, coat], [[-.532, .11], .044, .05, .042, dust], [[-.514, .066], .04, .04, .04, dust], [[-.504, .052], .054, .048, .054, hoof], [[-.487, 0], .064, .052, .06, hoof]]);
    return { P, piv: { neck: [.54, .98, 0], head: [.93, 1.13, 0], tail: [-.72, 1.16, 0], fu: [.5, .86, 0], fl: [.5, .4, 0], hu: [-.42, 1.0, 0], hl: [-.56, .475, 0] }, zf: .132, zh: .158 };
  }

  /* ---------- the tonga itself: two big spoked wheels, a painted body on springs, back-to-back seats, an arched striped canopy,
     shafts that run through the loops of the harness to the horse's shoulders, and the driver. Same frame as the horse (its feet at 0, 0). ---------- */
  const AX = -1.85, RW = .6, ZW = .74;
  function cart() {
    const wood = C('#6b4423'), dkw = C('#41280f'), red = C('#a3231c'), yel = C('#d9a62e'), grn = C('#1f6a45'), iron = C('#26221f'), brass = C('#c79a3a'), cream = C('#e6dbc2'), cloth = C('#e9e5da'), pyj = C('#d9d4c6'), skin = C('#b07a55'), hair = C('#191412'), seat = C('#5a1f1a'), lea = C('#1c1512'), eye = C('#0b0908');
    const b = new G(), w = new G();
    /* wheel: about its own centre, axle along z */
    { const N = 20, R0 = RW - .04, P = []; for (let i = 0; i <= N; i++) { const a = i / N * 6.28319; P.push([[Math.cos(a) * R0, Math.sin(a) * R0, 0], .03, .03, .04]); } w.loft(P, { n: 6, ref: [0, 0, 1], loop: 1, cap: 0, k: yel, kf: (i, a, k) => Math.sin(a) > .45 ? iron : k });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28319 + .26, c = Math.cos(a), s = Math.sin(a); w.loft([[[c * .07, s * .07, 0], .024], [[c * (R0 - .03), s * (R0 - .03), 0], .017]], { n: 5, k: i % 2 ? yel : red, ref: [0, 0, 1], cap: 0 }); }
      w.loft([[[0, 0, -.11], .045], [[0, 0, -.07], .09], [[0, 0, .07], .09], [[0, 0, .11], .045]], { n: 10, k: red, ref: [1, 0, 0] }); for (const t of [-1, 1]) w.ball([0, 0, t * .115], .035, brass); }
    /* running gear */
    b.rope([[AX, RW, -ZW + .1], [AX, RW, ZW - .1]], .03, iron, 6);
    for (const t of [-1, 1]) { b.rope([[AX - .46, .8, t * .5], [AX - .2, .71, t * .5], [AX, .69, t * .5], [AX + .2, .71, t * .5], [AX + .46, .8, t * .5]], .02, iron, 5); b.rope([[AX, .63, t * .5], [AX, .7, t * .5]], .035, iron, 5); }
    /* body: floor, footboard, panelled sides with a yellow rail, boards front and back, the box the seats stand on */
    const box = (x0, x1, y, hy, hz, k, z = 0) => b.loft([[[x0, y, z], hy, hy, hz], [[x1, y, z], hy, hy, hz]], { n: 8, e: 9, k, ref: [0, 1, 0] });
    box(-2.5, -1.15, .85, .035, .57, wood); b.loft([[[-1.15, .85, 0], .025, .025, .5], [[-.9, .7, 0], .025, .025, .46]], { n: 8, e: 9, k: wood, ref: [0, 1, 0] }); box(-2.4, -1.3, 1.02, .13, .47, dkw);
    for (const t of [-1, 1]) { b.loft([[[-2.5, 1.0, t * .56], .12, .12, .018], [[-2.18, 1.04, t * .56], .16, .16, .018], [[-1.85, 1.06, t * .56], .18, .18, .018], [[-1.52, 1.04, t * .56], .16, .16, .018], [[-1.2, 1.0, t * .56], .12, .12, .018]], { n: 8, e: 7, k: red, ref: [0, 1, 0] });
      b.rope([[-2.5, 1.13, t * .565], [-2.18, 1.21, t * .565], [-1.85, 1.25, t * .565], [-1.52, 1.21, t * .565], [-1.2, 1.13, t * .565]], .02, yel, 5); for (const x of [-2.18, -1.85, -1.52]) b.ball([x, 1.04, t * .582], .035, yel, 1, 1, .35); }
    for (const [x, h] of [[-2.5, .09], [-1.2, .11]]) b.loft([[[x, .9 + h, -.56], h, h, .018], [[x, .9 + h, .56], h, h, .018]], { n: 8, e: 7, k: grn });
    box(-1.64, -1.3, 1.19, .05, .5, seat); box(-2.4, -2.04, 1.19, .05, .5, seat); box(-1.88, -1.8, 1.44, .22, .5, red); b.rope([[-1.84, 1.67, -.5], [-1.84, 1.67, .5]], .025, yel, 5);
    /* canopy on four posts: arched across, a little higher in the middle, red and cream stripes, a yellow fringe */
    for (const t of [-1, 1]) for (const x of [-2.45, -1.25]) { b.rope([[x, .9, t * .54], [x, 2.14, t * .54]], .022, wood, 5); b.ball([x, 1.6, t * .54], .034, brass); }
    { const X = [-2.64, -2.3, -1.85, -1.4, -1.04], Z = 9, hw = .7, top = (x, z) => 2.13 + .2 * (1 - (z / hw) ** 2) + .05 * Math.sin(Math.PI * (x + 2.64) / 1.6), rows = X.map(x => { const r = []; for (let j = 0; j <= Z; j++) { const z = -hw + 2 * hw * j / Z; r.push([x, top(x, z), z]); } return r; });
      for (let j = 0; j < Z; j++) b.sheet(rows.map(r => [r[j], r[j + 1]]), j % 2 ? cream : red);
      for (const r of [rows[0], rows[rows.length - 1]]) b.sheet([r, r.map(p => [p[0], p[1] - .09, p[2]])], yel); for (const j of [0, Z]) b.sheet([rows.map(r => r[j]), rows.map(r => [r[j][0], r[j][1] - .09, r[j][2]])], yel); }
    /* shafts, and the traces from the collar back to them */
    for (const t of [-1, 1]) { b.rope([[-2.45, .9, t * .5], [-1.2, .92, t * .5], [-.5, .94, t * .47], [.34, .93, t * .436], [.74, .97, t * .43]], [.03, .03, .028, .026, .02], wood, 6); b.ball([.76, .972, t * .43], .026, brass); b.rope([[.67, 1.2, t * .205], [.2, 1.0, t * .37], [-.3, .955, t * .455]], .011, lea, 4); }
    b.ball([-1.2, 1.3, .62], .04, brass); b.ball([-1.2, 1.37, .62], .028, cream);   /* a small lamp */
    /* the driver: white kurta and pyjama, a cap, hands forward on the reins */
    b.loft([[[-1.47, 1.2], .12, .13, .17], [[-1.46, 1.36], .125, .115, .165], [[-1.45, 1.55], .13, .11, .18], [[-1.44, 1.68], .1, .1, .19], [[-1.43, 1.745], .05, .05, .07]], { n: 10, k: cloth, ref: [1, 0, 0] });
    b.rope([[-1.43, 1.72, 0], [-1.42, 1.81, 0]], .045, skin, 6); b.ball([-1.465, 1.9, 0], .088, hair); b.ball([-1.41, 1.895, 0], .1, skin, 1, 1.12, .92); b.ball([-1.31, 1.885, 0], .018, skin); b.ball([-1.325, 1.853, 0], .04, hair, .45, .3, 1.2); for (const t of [-1, 1]) b.ball([-1.322, 1.915, t * .036], .012, eye);
    b.loft([[[-1.415, 1.945], .1, .104, .1], [[-1.415, 2.0], .085, .09, .086], [[-1.415, 2.03], .03, .03, .03]], { n: 10, k: cream, ref: [1, 0, 0] });
    for (const t of [-1, 1]) { b.rope([[-1.44, 1.66, t * .2], [-1.36, 1.44, t * .24], [-1.1, 1.41, t * .12]], [.052, .043, .033], cloth, 6); b.ball([-1.06, 1.41, t * .1], .04, skin);
      b.rope([[-1.46, 1.27, t * .1], [-1.12, 1.25, t * .13], [-1.0, .87, t * .13]], [.078, .062, .04], pyj, 6); b.ball([-.95, .79, t * .13], .05, lea, 1.6, .5, 1); }
    b.rope([[-1.06, 1.41, .1], [-.6, 2.02, .2]], .008, dkw, 4);   /* whip */
    return { b, w };
  }

  /* ---------- drawing: one instanced mesh per part ---------- */
  const NAMES = ['body', 'neck', 'head', 'tail', 'fu', 'fl', 'hu', 'hl'], K = A.kinds;
  const inst = (g, n) => { A.mat = A.mat || std({ roughness: .78, metalness: 0 }); const m = new T3.InstancedMesh(g, A.mat, n); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; m.visible = false; surface.add(m); return m; };
  function kind(name, make, n) {
    if (K[name]) return K[name]; const d = make(), k = K[name] = { n, m: {}, piv: {}, zf: d.zf, zh: d.zh, tris: 0, shown: 0 };
    for (const p of NAMES) { const g = d.P[p].geo(), legs = p.length === 2; k.m[p] = inst(g, legs ? n * 2 : n); k.tris += g.index.count / 3 * (legs ? 2 : 1); if (d.piv[p]) k.piv[p] = new T3.Vector3(...d.piv[p]); }
    A.log[name] = { triangles: k.tris, most: n }; return k;
  }
  function carts(n) { if (A.cart) return A.cart; const d = cart(), gb = d.b.geo(), gw = d.w.geo(); A.cart = { n, body: inst(gb, n), wheel: inst(gw, n * 2), shown: 0 }; A.log.cart = { triangles: gb.index.count / 3 + gw.index.count / 3 * 2, most: n }; return A.cart; }
  const M0 = new T3.Matrix4(), M1 = new T3.Matrix4(), M2 = new T3.Matrix4(), M3 = new T3.Matrix4(), R = new T3.Matrix4(), E = new T3.Euler(), Q = new T3.Quaternion(), UP = new T3.Vector3(0, 1, 0), V0 = new T3.Vector3(), V1 = new T3.Vector3(), SC = new T3.Vector3(), CO = new T3.Color(), ONE = new T3.Vector3(1, 1, 1);
  /* out = parent, then a turn about the point p */
  const turn = (out, parent, p, rx, ry, rz) => { R.makeRotationFromEuler(E.set(rx, ry, rz)); V1.copy(p).applyMatrix4(R); R.setPosition(p.x - V1.x, p.y - V1.y, p.z - V1.z); return out.multiplyMatrices(parent, R); };
  const bump = (u, w) => u > 0 && u < w ? Math.sin(Math.PI * u / w) ** 2 : 0, mod = (a, b) => ((a % b) + b) % b, TAU = 6.28319;
  /* what a standing animal is doing at time t: angles in radians for each joint */
  const POSE = {
    horse(s, t, o) {
      const T1 = 9 + 7 * s, u1 = mod(t + 31 * s, T1), nod = bump(u1, 1.3), up = bump(u1 - .3, 1.1), env = Math.max(0, Math.sin(.55 * t + 20 * s)) ** 3, T2 = 14 + 11 * s, u2 = mod(t + 77 * s, T2), paw = u2 < 2.4 ? bump(u2 % 1.2, 1.2) : 0, sd = s < .5 ? 0 : 1, rest = (s * 7 % 1) < .6 ? ((s * 13 % 1) < .5 ? 0 : 1) : -1;
      o.nz = .025 * Math.sin(.6 * t + 6 * s) - .13 * nod; o.ny = .07 * Math.sin(.21 * t + 9 * s); o.hz = .04 * Math.sin(.8 * t + 3 * s) + .2 * up; o.hx = 0; o.tx = .08 * Math.sin(1.1 * t + s) + .5 * env * Math.sin(7 * t); o.tz = -.12 * env;
      o.fu[0] = o.fu[1] = o.fl[0] = o.fl[1] = o.hu[0] = o.hu[1] = o.hl[0] = o.hl[1] = 0; o.fu[sd] = .3 * paw; o.fl[sd] = -.8 * paw; if (rest >= 0) { o.hl[rest] = .24; o.hu[rest] = -.02; }
    },
    cow(s, t, o) {
      const T1 = 22 + 9 * s, low = bump(mod(t + 50 * s, T1), 6), chew = cl(Math.sin(.3 * t + 4 * s) * 3 + 1.5, 0, 1), env = Math.max(0, Math.sin(.7 * t + 11 * s)) ** 2, T2 = 13 + 9 * s, st = bump(mod(t + 40 * s, T2), .7), sd = s < .5 ? 0 : 1;
      o.ny = .26 * Math.sin(.13 * t + 9 * s) * (.6 + .4 * Math.sin(.05 * t + s)); o.nz = .04 * Math.sin(.37 * t + 5 * s) - .28 * low; o.hz = .04 * Math.sin(.5 * t + 2 * s) + .18 * low; o.hx = .05 * chew * Math.sin(8.5 * t); o.tx = .12 * Math.sin(.9 * t + s) + .6 * env * Math.sin(5.5 * t); o.tz = -.05 * env;
      o.fu[0] = o.fu[1] = o.fl[0] = o.fl[1] = o.hu[0] = o.hu[1] = o.hl[0] = o.hl[1] = 0; o.hu[sd] = .2 * st; o.hl[sd] = -.45 * st;
    }
  };
  /* legs while going: a.ph is how far through a stride, a.go how much it is moving (0 to 1), a.trot 0 a walk (four beats), 1 a trot (diagonal pairs).
     A leg swings forward with the knee or hock bent, and goes back straight on the ground. */
  const WALK = [.25, .75, 0, .5], TROT = [0, .5, .5, 0], AMP = { horse: [[.26, .7, .24, .5], [.4, 1.1, .34, .8]], cow: [[.21, .55, .19, .4], [.3, .8, .26, .6]] };
  function gait(name, a, o) {
    const g = a.go, tr = a.trot > .5, F = tr ? TROT : WALK, [af, bf, ah, bh] = AMP[name][tr ? 1 : 0], mixA = (v, w) => v + (w - v) * g;
    for (let j = 0; j < 2; j++) { const p = a.ph + F[j] * TAU, q = a.ph + F[2 + j] * TAU; o.fu[j] = mixA(o.fu[j], af * Math.sin(p)); o.fl[j] = mixA(o.fl[j], -bf * Math.max(0, Math.cos(p))); o.hu[j] = mixA(o.hu[j], ah * Math.sin(q)); o.hl[j] = mixA(o.hl[j], -bh * Math.max(0, Math.cos(q))); }
    o.nz = mixA(o.nz, (name === 'cow' ? .05 : .03) * Math.sin(a.ph * 2 + .6) - (name === 'cow' ? .06 : 0)); o.ny *= 1 - g * .7; o.hz = mixA(o.hz, .03 * Math.sin(a.ph * 2)); o.tx = mixA(o.tx, .16 * Math.sin(a.ph)); o.tz += tr ? -.25 * g : 0;
  }
  /* a cow lying down: body on the ground, legs folded under it */
  const SIT = { fu: .9, fl: -2.47, hu: .2, hl: 1.37 }; A.SIT = SIT; A.sitTail = -.5; A.sitDrop = .56;
  const O = { fu: [0, 0], fl: [0, 0], hu: [0, 0], hl: [0, 0] };
  function place(k, name, i, a, t) {
    const m = k.m, p = k.piv, sit = a.sit || 0, s = a.s || 1; POSE[name](a.seed, t, O); if (a.go > .01) gait(name, a, O);
    if (sit) { const e = sit * sit * (3 - 2 * sit); for (const q in SIT) for (let j = 0; j < 2; j++) O[q][j] += (SIT[q] - O[q][j]) * e; O.nz += .1 * e; O.tx *= 1 - e * .7; O.tz += A.sitTail * e; M0.compose(V0.set(a.x, a.y - A.sitDrop * e * s, a.z), Q.setFromAxisAngle(UP, -a.yaw), SC.setScalar(s)); }
    else M0.compose(V0.set(a.x, a.y, a.z), Q.setFromAxisAngle(UP, -a.yaw), SC.setScalar(s));
    m.body.setMatrixAt(i, M0);
    turn(M1, M0, p.neck, 0, O.ny, O.nz); m.neck.setMatrixAt(i, M1); turn(M2, M1, p.head, O.hx, 0, O.hz); m.head.setMatrixAt(i, M2); turn(M1, M0, p.tail, O.tx, 0, O.tz); m.tail.setMatrixAt(i, M1);
    for (let j = 0; j < 2; j++) { const z = j ? 1 : -1; M3.copy(M0).multiply(R.makeTranslation(0, 0, z * k.zf)); turn(M1, M3, p.fu, 0, 0, O.fu[j]); m.fu.setMatrixAt(i * 2 + j, M1); turn(M2, M1, p.fl, 0, 0, O.fl[j]); m.fl.setMatrixAt(i * 2 + j, M2);
      M3.copy(M0).multiply(R.makeTranslation(0, 0, z * k.zh)); turn(M1, M3, p.hu, 0, 0, O.hu[j]); m.hu.setMatrixAt(i * 2 + j, M1); turn(M2, M1, p.hl, 0, 0, O.hl[j]); m.hl.setMatrixAt(i * 2 + j, M2); }
  }
  function placeCart(c, i, a) { M0.compose(V0.set(a.x, a.y, a.z), Q.setFromAxisAngle(UP, -a.yaw), ONE); c.body.setMatrixAt(i, M0); for (let j = 0; j < 2; j++) { R.makeRotationZ(a.roll || 0).setPosition(AX, RW, j ? ZW : -ZW); c.wheel.setMatrixAt(i * 2 + j, M1.multiplyMatrices(M0, R)); } }
  const tint = (k, i, c) => { for (const p of NAMES) { const m = k.m[p]; if (p.length === 2) { m.setColorAt(i * 2, c); m.setColorAt(i * 2 + 1, c); } else m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } };
  const show = (k, n) => { for (const p of NAMES) { const m = k.m[p]; m.count = p.length === 2 ? n * 2 : n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } k.shown = n; };
  const showCart = (c, n) => { c.body.count = n; c.wheel.count = n * 2; c.body.visible = c.wheel.visible = n > 0; if (n) c.body.instanceMatrix.needsUpdate = c.wheel.instanceMatrix.needsUpdate = true; c.shown = n; };

  /* coats. Horses are bays; a tint near 1 turns one darker or more chestnut without spoiling the harness. Cows take the whole colour from the tint. */
  const HC = [[1, 1, 1], [.62, .58, .56], [1.22, 1, .82], [.8, .74, .7], [1.05, .92, .8]], CC = ['#b4aea1', '#b4aea1', '#b0a792', '#b3a383', '#a8835a', '#855734', '#673b23', '#8f8a83', '#2d2927', '#aaa497'];

  /* called by ocTonga: x, z is where the old cart had its origin; the horse stands 1.5 m ahead of that, the new cart behind the horse */
  A.tonga = (x, z, yaw) => { const hx = x + Math.cos(yaw) * 1.5, hz = z + Math.sin(yaw) * 1.5; if (A.horses.some(h => (h.x - hx) ** 2 + (h.z - hz) ** 2 < .01)) return; const n = A.horses.length, seed = mod(Math.sin(hx * 12.9898 + hz * 78.233) * 43758.5453, 1); A.horses.push({ x: hx, y: .17, z: hz, yaw, seed, s: 1, c: HC[n % HC.length] }); };

  /* the ground under an animal: the street's own height where roam.js can say, else the old fixed one */
  const gy = (x, z) => { try { if (typeof groundY === 'function') { const y = groundY(x, z, 0); if (y > 0 && y < .6) return y; } } catch (e) { } return .17; };

  /* ---------- tongas on the move. A trotting tonga is one more kind of traffic: city.js and traffic.js drive it like any slow vehicle
     (so others brake behind it and overtake, and it turns at junctions), roam.js and crash.js collide with it by weight. This file only
     says what it is, makes it stop at the stands, and draws it. ---------- */
  A.MOVING = 4; A.rigs = [];
  const TK = { k: 'tonga', v: 3.1, a: [] }, DEF = { name: 'Tonga', len: 4.1, wid: 1.55, h: 2.3, r: RW, top: 4, front: [.7, 0], rear: [-1.3, ZW], seat: [0, 1, 0], cam: [7, 3], tonga: 1 };
  let hooked = false;
  function hook() {
    if (hooked) return; hooked = true; for (let i = 0; i < (typeof coarse !== 'undefined' && coarse ? 2 : A.MOVING); i++) TK.a.push({ tonga: 1 });
    if (typeof VEHICLES !== 'undefined' && !VEHICLES.tonga) VEHICLES.tonga = DEF; if (typeof TRAF !== 'undefined') TRAF.P.tonga = { a: .8, b: 1.6, t: 1.1, s: 1.4, turn: 2.6 };
    if (typeof PARKR !== 'undefined') PARKR.tonga = [2.05, .8]; if (typeof MASS !== 'undefined') MASS.tonga = .6;
    if (typeof FLEET !== 'undefined' && FLEET) { const add = FLEET.add, colour = FLEET.colour; FLEET.add = function (kind, x, y, z, yaw, c, o) { if (kind === 'tonga') { A.rigs.push(o); o.dy = y; return; } return add.call(this, kind, x, y, z, yaw, c, o); }; FLEET.colour = function (k, seed) { return k === 'tonga' ? '#a3231c' : colour.call(this, k, seed); }; }
    if (typeof SUSP !== 'undefined' && SUSP.fleet) { const f = SUSP.fleet; SUSP.fleet = function (c, k, dt) { if (k !== 'tonga') return f.call(this, c, k, dt); }; }
    if (typeof TRAF !== 'undefined') {
      const mv = TRAF.move, dr = TRAF.drive;
      /* a tonga near a stand pulls up for a while, then trots on */
      TRAF.move = function (c, dt) { if (c.tonga && c.r) { c.cool = (c.cool || 0) - dt; if (c.rest > 0) { c.rest -= dt; c.want = Math.min(c.want, c.v > .1 ? -1.6 : 0); if (c.v < .1) { c.v = 0; c.a = 0; c.want = 0; } } else if (c.cool <= 0 && A.horses.some(h => !h.c0 && (h.x - c.x) ** 2 + (h.z - c.z) ** 2 < 324)) { c.rest = 7 + Math.random() * 9; c.cool = c.rest + 50; } } return mv.call(this, c, dt); };
      /* drivers and cows. A driver whose way is blocked by a cow steers round it where the road has room, and otherwise brakes and waits.
         When the cow is behind, the driver goes back to the old lane. */
      TRAF.drive = function (tr, c, k, dt, round, apart) {
        const res = dr.call(this, tr, c, k, dt, round, apart), L = A.live; if (!L.length || c.y > 2.5 || !c.r) return res; if (c.cw && c.cw.r !== c.r) c.cw = null;
        const hx = c.tx * c.dir, hz = c.tz * c.dir, f = c.r.one ? 1 : c.dir, w = c.r.w, base = c.cw ? c.cw.base : c.lt === undefined ? c.lane : c.lt, hi = w / 2 - c.wid / 2 - .1, lo = c.r.one ? -hi : Math.min(base, -.15 * w); let pick = null, held = false;
        for (const st of L) { const a = st.x - c.x, b = st.z - c.z; if (Math.abs(a) > 34 || Math.abs(b) > 34) continue; const g = a * hx + b * hz; if (g < -(c.len / 2 + 1.4) || g > 28) continue;
          const sn = Math.abs(hx * Math.sin(st.yaw) - hz * Math.cos(st.yaw)), need = c.wid / 2 + .45 + .6 * sn + .3, s = b * hx - a * hz, same = st.r === c.r && !c.r.fo;
          if (same) { const oc = st.o, at = l => Math.abs(oc + l * f); if (at(base) < need || c.cw && at(c.cw.to) < need - .1) { held = true; let best = null; for (const l of [-(oc + need) / f, -(oc - need) / f]) if (l >= lo - .01 && l <= hi + .01 && (best === null || Math.abs(l - base) < Math.abs(best - base))) best = l; if (best !== null && (pick === null || Math.abs(best - base) > Math.abs(pick - base))) pick = best; } }
          /* still in the way where the car is now: stop short of it */
          if (g > 0 && Math.abs(s) < need - .12) { const gap = g - c.len / 2 - .55 - .55 * (1 - sn) - .5; if (gap < 1.5 + c.v * 1.1 + c.v * c.v / 4) { c.want = Math.min(c.want, gap < .25 ? -9 : -c.v * c.v / (2 * gap) - (c.v < .6 ? .5 : 0)); if (gap < .25 && c.v < .5) { c.v = 0; c.want = Math.min(c.want, 0); } } } }
        if (held && pick !== null) { if (!c.cw) c.cw = { r: c.r, base }; c.cw.to = pick; c.lt = pick; c.lc = 2; c.over = 0; } else if (!held && c.cw) { c.lt = c.cw.base; c.cw = null; }
        return res;
      };
    }
    /* cows that walk are solid where they are now, not where the map first put them */
    if (typeof others === 'function') { const ot = others; others = function (skip) { const o = ot(skip); for (const q of o) { const st = q.s && q.s.an; if (st && st.live) { q.x = st.x; q.z = st.z; q.tx = Math.cos(st.yaw); q.tz = Math.sin(st.yaw); q.v = st.v; } } return o; }; }
  }
  /* where the horse of a moving tonga is, and which way the whole thing points: the wheels trail behind the horse like a trailer */
  function rig(c, dt) {
    const hx = Math.cos(c.yaw), hz = Math.sin(c.yaw), px = c.x + hx * .55, pz = c.z + hz * .55, T = c.tg || (c.tg = { ax: 1e9, az: 0, ph: 0, go: 0, y: .17 }); if ((T.ax - px) ** 2 + (T.az - pz) ** 2 > 16) { T.ax = px + hx * AX; T.az = pz + hz * AX; }
    let dx = px - T.ax, dz = pz - T.az; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; T.ax = px + dx * AX; T.az = pz + dz * AX; T.x = px; T.z = pz; T.yaw = Math.atan2(dz, dx); T.y = (c.dy || .17) - .01; T.seed = c.seed || 0; T.s = 1; T.roll = c.roll || 0;
    T.trot = c.v > 1.9 ? 1 : 0; T.ph = (T.ph + TAU * c.v * dt / (T.trot ? 2.3 : 1.7)) % TAU; T.go += cl((c.v > .15 ? 1 : 0) - T.go, -dt * 3, dt * 3); return T;
  }

  /* ---------- cows on the move. Each of the nearest cows walks along the road it was put beside: it ambles along the edge, stands,
     lies down, now and then crosses or stops in the road. Every step is tried first: no step into a wall, railing, pillar, island,
     parked vehicle or another cow, and it waits for the player and for traffic that is in its way. ---------- */
  A.live = [];
  const TMP = {}, rnd2 = (a, b) => a + Math.random() * (b - a);
  const roadOf = (x, z) => { if (typeof ROADS === 'undefined') return null; let best = null, bd = 1e9; for (const r of nearRoads(ROADS, x, z, 90)) { if (r.fo || !r.cum || r.L < 16) continue; for (let j = 1; j < r.p.length; j++) { const a = r.p[j - 1], b = r.p[j], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, f = cl(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), px = a[0] + dx * f, pz = a[1] + dz * f, d = Math.hypot(x - px, z - pz); if (d < bd) { const l = Math.sqrt(l2); bd = d; best = { r, d: r.cum[j - 1] + f * l, o: ((x - px) * -dz + (z - pz) * dx) / l }; } } } return best && bd < best.r.w / 2 + 4 ? best : null; };
  const parkedBy = (x, z) => { const o = [], a = Math.floor(x / 150), b = Math.floor(z / 150); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of SPOTS.get((a + i) + ',' + (b + j)) || []) if (e.kind !== 'cow' && (e.x - x) ** 2 + (e.z - z) ** 2 < 4900) o.push(e); return o; };
  const boxOf = k => typeof PARKR !== 'undefined' && PARKR[k === 'moto' ? 'bike' : k] || [1.3, .7];
  /* is something fixed in the way of a cow standing at x, z and facing hx, hz */
  const solidAt = (st, x, z, hx, hz) => {
    if (typeof pushOut === 'function') { if (pushOut(x, z, .62, .2).hit || pushOut(x + hx * .8, z + hz * .8, .42, .2).hit || pushOut(x - hx * .7, z - hz * .7, .42, .2).hit) return true; }
    for (const e of st.pk || []) { const [a, b] = boxOf(e.kind), dx = x - e.x, dz = z - e.z; if (Math.abs(dx * e.tx + dz * e.tz) < a + .95 && Math.abs(dz * e.tx - dx * e.tz) < b + .8) return true; }
    if (typeof RM !== 'undefined' && RM.cars) for (const v of RM.cars) { if (v === RM.veh) continue; const [a, b] = boxOf(v.kind), dx = x - v.x, dz = z - v.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw); if (Math.abs(dx * c + dz * s) < a + .95 && Math.abs(dz * c - dx * s) < b + .8) return true; }   /* vehicles left standing for the player */
    for (const q of A.live) if (q !== st && (q.x - x) ** 2 + (q.z - z) ** 2 < 4) return true;
    for (const h of A.horses) if ((h.x - x) ** 2 + (h.z - z) ** 2 < 9) return true; return false;
  };
  /* is a vehicle or the player in the way of a cow that wants to stand at x, z facing hx, hz: 1 wait for it to go, 2 it is standing there, go another way */
  const busyAt = (st, x, z, hx, hz) => {
    const fx = x + hx * .9, fz = z + hz * .9; if (typeof RM !== 'undefined' && RM.on) { const r = RM.veh ? 2.6 : 1.2; if ((RM.x - fx) ** 2 + (RM.z - fz) ** 2 < r * r) return 1; }
    if (typeof traffic === 'undefined' || !traffic || !traffic.all) return 0; let out = 0;
    for (const c of traffic.all) { if (!c.r || Math.abs(c.x - x) > 22 || Math.abs(c.z - z) > 22 || (c.y || 0) > 2.5) continue; const cx = c.tx * c.dir, cz = c.tz * c.dir, box = (px, pz) => Math.max(Math.abs((px - c.x) * cx + (pz - c.z) * cz) - c.len / 2, Math.abs((pz - c.z) * cx - (px - c.x) * cz) - c.wid / 2);
      if (Math.min(box(x, z), box(fx, fz), box(x - hx * .7, z - hz * .7)) < .75) { if (c.v > .3) return 1; out = 2; continue; }
      /* do not step out in front of one that is coming */
      if (c.v > .5) { const g = (fx - c.x) * cx + (fz - c.z) * cz, s = Math.abs((fz - c.z) * cx - (fx - c.x) * cz), s0 = Math.abs((st.z - c.z) * cx - (st.x - c.x) * cz); if (g > 0 && g < c.len / 2 + 4 + c.v * 1.6 && s < c.wid / 2 + .8 && s0 >= c.wid / 2 + .8) return 1; } }
    return out;
  };
  const quiet = (st, R0) => { if (typeof traffic !== 'undefined' && traffic && traffic.all) for (const c of traffic.all) if ((c.x - st.x) ** 2 + (c.z - st.z) ** 2 < R0 * R0) return false; if (typeof RM !== 'undefined' && RM.on && RM.veh && (RM.x - st.x) ** 2 + (RM.z - st.z) ** 2 < 400) return false; return true; };
  function adopt(e) {
    const r = e.c === undefined ? .5 : e.c, st = e.an = { e, seed: r, s: .9 + mod(r * 7.31, 1) * .2, c: new T3.Color(CC[Math.floor(mod(r * 37.7, 1) * CC.length)]), x: e.x, z: e.z, y: gy(e.x, e.z), yaw: Math.atan2(e.tz, e.tx), v: 0, sit: 0, go: 0, ph: 0, trot: 0, mode: 'stand', tm: rnd2(2, 14), dir: Math.random() < .5 ? 1 : -1 };
    st.pk = parkedBy(st.x, st.z); const q = roadOf(st.x, st.z);
    if (q) { st.r = q.r; st.d = st.d0 = q.d; st.o = q.o; alongRoad(q.r, q.d, q.o, TMP); const m = (TMP.x - st.x) ** 2 + (TMP.z - st.z) ** 2; alongRoad(q.r, q.d, -q.o, TMP); if ((TMP.x - st.x) ** 2 + (TMP.z - st.z) ** 2 < m) st.o = -q.o; } else st.fixed = 1;
    /* a cow that the map put inside a parked vehicle (parking.js moves vehicles, not cows) steps along the road to the first free place */
    const hx = Math.cos(st.yaw), hz = Math.sin(st.yaw); if (st.r && solidAt(st, st.x, st.z, hx, hz)) for (const k of [3, -3, 5, -5, 7, -7, 9, -9, 12, -12]) { const d = st.d + k; if (d < 3 || d > st.r.L - 3) continue; alongRoad(st.r, d, st.o, TMP); if (!solidAt(st, TMP.x, TMP.z, hx, hz)) { st.d = st.d0 = d; st.x = e.x = TMP.x; st.z = e.z = TMP.z; st.moved = k; A.log.cowsMoved = (A.log.cowsMoved || 0) + 1; break; } }
    return st;
  }
  const stand = (st, a, b) => { st.mode = 'stand'; st.tm = rnd2(a, b); st.v = 0; };
  function choose(st) {
    const w = st.r.w, sg = Math.sign(st.o) || 1, edge = sg * Math.max(.4, w / 2 - .45), atEdge = Math.abs(st.o) > w / 2 - 1.2, r = Math.random(); st.sp = rnd2(.5, .8);
    if (st.back || r < .5) { st.back = 0; if (Math.random() < .3) st.dir = -st.dir; st.mode = 'walk'; st.goal = st.d + st.dir * rnd2(6, 26); st.ot = edge; st.then = [6, 24]; }
    else if (r < .68 && atEdge) { st.mode = 'sit'; st.tm = rnd2(18, 50); }
    else if (r < .84 && quiet(st, 24)) { st.mode = 'walk'; st.goal = st.d + st.dir * rnd2(3, 8); st.ot = -edge; st.then = [5, 18]; st.sp = .7; }
    else if (r < .93 && quiet(st, 24)) { st.mode = 'walk'; st.goal = st.d + st.dir * rnd2(2, 6); st.ot = sg * Math.random() * w * .18; st.then = [5, 12]; st.back = 1; }
    else stand(st, 3, 9);
  }
  function cowStep(st, dt, tick) {
    const e = st.e; st.tm -= dt; let moved = 0;
    if (st.fixed) { st.v = 0; } else if (st.mode === 'sit') { st.v = 0; st.sit = Math.min(1, st.sit + dt / 2.4); if (st.tm <= 0) st.mode = 'up'; }
    else if (st.mode === 'up') { st.sit = Math.max(0, st.sit - dt / 2.4); if (st.sit <= 0) stand(st, 3, 9); }
    else if (st.mode === 'stand') { st.v = 0; if (st.tm <= 0) choose(st); }
    else if (st.mode === 'walk') {
      const side = cl(st.ot - st.o, -.4 * dt, .4 * dt), slow = Math.abs(st.ot - st.o) > .3 ? .5 : 1, to = Math.sign(st.goal - st.d) || 1, nd = st.d + to * st.sp * slow * dt, no = st.o + side;
      if (nd < 4 || nd > st.r.L - 4 || Math.abs(nd - st.d0) > 45) { st.dir = -to; st.back = 1; stand(st, 2, 6); }
      else { alongRoad(st.r, nd, no, TMP); const mx = TMP.x - st.x, mz = TMP.z - st.z, l = Math.hypot(mx, mz) || 1, hx = mx / l, hz = mz / l;
        if (solidAt(st, TMP.x, TMP.z, hx, hz)) { st.dir = -to; st.back = 1; st.ot = st.o; stand(st, 2, 6); A.log.cowTurns = (A.log.cowTurns || 0) + 1; }
        else if ((st.busy = busyAt(st, TMP.x, TMP.z, hx, hz)) === 2) { st.dir = -to; st.back = 1; st.ot = st.o; stand(st, 2, 6); }
        else if (st.busy) { st.v = 0; if ((st.held = (st.held || 0) + dt) > 12) { st.held = 0; stand(st, 3, 8); } }
        else { st.held = 0; st.d = nd; st.o = no; st.x = TMP.x; st.z = TMP.z; st.v = l / Math.max(dt, 1e-4); moved = l; let dy = ((Math.atan2(hz, hx) - st.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; st.yaw += cl(dy, -1.6 * dt, 1.6 * dt);
          if ((to > 0 ? nd >= st.goal : nd <= st.goal) && Math.abs(st.ot - no) < .15) stand(st, st.then[0], st.then[1]); } }
    }
    st.go += cl((moved ? 1 : 0) - st.go, -dt * 3, dt * 3); st.ph = (st.ph + TAU * moved / 1.25) % TAU; if (moved && tick) st.y += (gy(st.x, st.z) - st.y) * .5;
    e.x = st.x; e.z = st.z; e.tx = Math.cos(st.yaw); e.tz = Math.sin(st.yaw);
  }

  A.update = (dt, x, z) => {
    if (!A.on) return; A.t += dt; const t = A.t, far2 = A.far * A.far; A.frame = (A.frame || 0) + 1;
    /* horses and carts: the standing ones, then the ones on the road */
    let near = 1e12; for (const h of A.horses) near = Math.min(near, (h.x - x) ** 2 + (h.z - z) ** 2); const rigs = A.rigs, N = A.horses.length + A.MOVING;
    if (A.horses.length && near < far2 * 2.2 || rigs.length) {
      const k = K.horse || kind('horse', horse, N), c = carts(N); if (!k.tinted) { for (let i = 0; i < N; i++) tint(k, i, CO.setRGB(...(i < A.horses.length ? A.horses[i].c : HC[(i * 3 + 1) % HC.length]))); A.horses.forEach(h => { h.y = gy(h.x, h.z); }); k.tinted = 1; }
      let n = 0; if (near < far2 * 2.2) for (const h of A.horses) { place(k, 'horse', n, h, t + h.seed * 100); placeCart(c, n, h); n++; } else n = A.horses.length;
      if (near >= far2 * 2.2) for (let i = 0; i < n; i++) { M0.makeScale(0, 0, 0); for (const p of NAMES) { k.m[p].setMatrixAt(p.length === 2 ? i * 2 : i, M0); if (p.length === 2) k.m[p].setMatrixAt(i * 2 + 1, M0); } c.body.setMatrixAt(i, M0); c.wheel.setMatrixAt(i * 2, M0); c.wheel.setMatrixAt(i * 2 + 1, M0); }
      for (const v of rigs) { if (n >= N) break; const T = rig(v, dt); place(k, 'horse', n, T, t + T.seed * 100); placeCart(c, n, T); n++; } show(k, n); showCart(c, n);
    } else { if (K.horse && K.horse.shown) show(K.horse, 0); if (A.cart && A.cart.shown) showCart(A.cart, 0); }
    /* cows: the nearest few of the map's own cow places, looked up once a second; those are the ones that live */
    /* the user asked for the cows to be taken out (29 Dec 2026): with A.cowsOn 0 none is drawn, none walks, and the map's cow places are
       dropped so that nothing unseen is left to bump into. Set A.cowsOn = 1 before the game starts to have them back. */
    if (!A.cowsOn) { A.cowT = (A.cowT || 0) - dt; if (A.cowT <= 0 && typeof SPOTS !== 'undefined') { A.cowT = A.cowsGone ? 5 : 1; let n = 0; for (const [k, v] of SPOTS) { const m = v.filter(e => e.kind !== 'cow'); if (m.length !== v.length) { n += v.length - m.length; SPOTS.set(k, m); } } if (n) { A.log.cowsRemoved = (A.log.cowsRemoved || 0) + n; if (typeof gather === 'function' && typeof RM !== 'undefined' && RM.on) gather(); } A.cowsGone = 1; } if (A.live.length) A.live = A.cows = []; if (K.cow && K.cow.shown) show(K.cow, 0); return; }
    A.cowT = (A.cowT || 0) - dt;
    if (A.cowT <= 0 && typeof SPOTS !== 'undefined') { A.cowT = 1; const s = [], a = Math.floor(x / 150), b = Math.floor(z / 150); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const e of SPOTS.get((a + i) + ',' + (b + j)) || []) if (e.kind === 'cow') { const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < far2) s.push([d, e]); }
      s.sort((p, q) => p[0] - q[0]); for (const st of A.live) st.live = 0; A.live = s.slice(0, 10).map(q => { const st = q[1].an && q[1].an.e ? q[1].an : adopt(q[1]); st.live = 1; if (A.frame % 3 === 0) st.pk = parkedBy(st.x, st.z); return st; }); A.cows = A.live;
      if (A.live.length) { const k = K.cow || kind('cow', cow, 10); A.live.forEach((c, i) => tint(k, i, c.c)); } }
    if (A.live.length && K.cow) { const k = K.cow, step = Math.min(dt, .1); A.live.forEach((c, i) => { if (dt > 0) cowStep(c, step, (A.frame + i) % 20 === 0); place(k, 'cow', i, c, t + c.seed * 100); }); show(k, A.live.length); } else if (K.cow && K.cow.shown) show(K.cow, 0);
  };

  /* run with the street life, in every mode that has it, and keep the old box cows out of the picture */
  if (typeof Traffic === 'function') { const up = Traffic.prototype.update; Traffic.prototype.update = function (dt, x, z) {
    if (A.on) { try { hook(); A.rigs.length = 0; const want = A.MOVING > 0 && A.horses.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < 490000), i = this.kinds.indexOf(TK); if (want && i < 0) this.kinds.push(TK); if (!want && i >= 0) { this.kinds.splice(i, 1); for (const c of TK.a) { c.r = null; c.x = 1e9; } } } catch (e) { A.on = 0; A.log.error = String(e && e.stack || e); console.error('animals.js', e); } }
    const r = up.call(this, dt, x, z); if (A.on) { try { const p = this.park && this.park.find(q => q.k === 'cow'); if (p) for (const m of p.f.m) m.count = 0; A.update(dt, x, z); } catch (e) { A.on = 0; A.log.error = String(e && e.stack || e); console.error('animals.js', e); } } return r; }; }
  return A;
})();
