/* The people on the footpaths: a man in a kurta (kurta.js) and three more men and three women (people.js); credits are in those files.
   Each kind is one instanced mesh, plus a lighter one for people far away. The walking and standing poses from anim.js are worked out
   once into a small texture and the graphics card bends each person.
   city.js: CROWD.make(list) gives everybody a kind; then every frame CROWD.begin(), CROWD.add(person, matrix, dt) for those in sight, CROWD.end(). */
'use strict';
const CROWD = {
  W: 16, I: 12, near: 17, kinds: {}, HAIR: [.03, .06, .03, .1, .045],
  /* share of the street, size, walking pace, clothes colour, second colour (trousers, dupatta, saree border), grey hair */
  WHO: {
    kurta: { n: 20, s: 1, v: 1, grey: [.62, .4, .06, .03, .78], a: ['#f2efe6', '#e9dfc6', '#8fb7cc', '#c9d3d6', '#b9a476', '#6f8f86', '#d9b25c', '#8a4a44', '#5d6f8c', '#f4f2ec', '#a9b59a'], b: ['#ffffff'] },
    polo: { n: 14, s: .95, v: 1.05, a: ['#b8433a', '#3f6ea5', '#f0ede4', '#3d7a5a', '#e0a53a', '#33384a', '#8c4f7a', '#9fb8c8', '#d97b46'], b: ['#3d4f70', '#2d3850', '#6f7f98', '#8d7c60', '#33343a'] },
    big: { n: 11, s: .98, v: .9, grey: null, a: ['#8fb4dc', '#e8c9a0', '#d98b7a', '#a8cfa8', '#efe9dc', '#c3a5d2', '#e6d27a'], b: ['#5a5046', '#3a3d46', '#77705f', '#2c2e36'] },
    formal: { n: 11, s: .93, v: 1, a: ['#e9eef6', '#f6f3ea', '#b5cbe6', '#e6c6cf', '#cfe0c8', '#8ea6c6'], b: ['#30343f', '#5a4d3d', '#6b7078', '#26282e'] },
    kurti: { n: 21, s: .97, v: .88, a: ['#1f8f8a', '#c23a5e', '#e8b23a', '#7a4aa0', '#e9e4d8', '#3f7f4a', '#e07a9a', '#2f5f9e', '#d9622e'], b: ['#f0c454', '#f3ece0', '#d43f63', '#e88f3a', '#4f9f8a', '#f2a9bd', '#5a62a8'] },
    saree: { n: 16, s: 1.02, v: .62, a: ['#c0243c', '#1f7a62', '#d9861f', '#7a2f86', '#2456a0', '#c9487c', '#8a9a3a', '#e9dcc0', '#7d2a24'], b: ['#f0c050', '#f4ead0', '#e8a030', '#d8445c', '#f0d890'] },
    jeans: { n: 7, s: .97, v: .92, a: ['#d4566e', '#f0e6d8', '#4f9aa8', '#e8b04a', '#8a6ab8', '#6fae84'], b: ['#43546f', '#2c3444', '#7c8ca4', '#23252c'] },
  },
  data(k) { return k === 'kurta' ? typeof KURTA !== 'undefined' && KURTA : typeof PEOPLE !== 'undefined' && PEOPLE[k]; },
  make(list) {
    const W = Object.entries(this.WHO).filter(([k]) => this.data(k)); if (!W.length) return false; const sum = W.reduce((a, w) => a + w[1].n, 0), run = {}, pick = a => a[Math.random() * a.length | 0];
    list.forEach((p, i) => { let r = (i + .5) / list.length * sum, k; for (const w of W) { k = w[0]; if ((r -= w[1].n) <= 0) break; } const o = this.WHO[k]; run[k] = (run[k] || 0) + 1; p.kind = k; p.v *= o.v; p.scale = (.95 + Math.random() * .1) * o.s; p.colA = new T3.Color(o.a[run[k] % o.a.length]); p.colB = new T3.Color(pick(o.b)); p.hair = o.grey ? pick(o.grey) : k === 'saree' && Math.random() < .25 ? .3 : pick(this.HAIR); });
    for (const k in run) this.kinds[k] = this.build(k, run[k]); return true;
  },
  build(k, n) {
    const D = this.data(k), un = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
    const nb = D.bones.length, rows = this.W + this.I, px = new Float32Array(nb * 3 * rows * 4), H = D.bones[0][3] / (ANIM.bones[0][3] * .01), st = D.stride || 1, turn = new T3.Matrix4().makeRotationY(Math.PI / 2), one1 = new T3.Vector3(1, 1, 1), q0 = new T3.Quaternion(), q1 = new T3.Quaternion(), P = new T3.Vector3(), P1 = new T3.Vector3(), G = [];
    const mean = {}, wk = ANIM.clips.walk, wq = wk.i16 = wk.i16 || un(wk.q, Int16Array); if (st < 1) D.bones.forEach((b, j) => { if (!(st < .8 ? /Leg|Foot|Toe|^Hips|Arm/ : /Leg|Foot|Toe|^Hips/).test(b[0])) return; const s = [0, 0, 0, 0]; for (let f = 0; f < wk.n; f++) { const o = (f * nb + j) * 4, g = wq[o] * wq[j * 4] + wq[o + 1] * wq[j * 4 + 1] + wq[o + 2] * wq[j * 4 + 2] + wq[o + 3] * wq[j * 4 + 3] < 0 ? -1 : 1; for (let a = 0; a < 4; a++) s[a] += wq[o + a] * g; } mean[j] = new T3.Quaternion(...s).normalize(); });
    for (let r = 0; r < rows; r++) {
      const w = r < this.W, cl = ANIM.clips[w ? 'walk' : 'idle'], Q = cl.i16 = cl.i16 || un(cl.q, Int16Array), f = (w ? r / this.W : (r - this.W) / this.I) * (cl.n - 1), i = f | 0, u = f - i;
      D.bones.forEach((b, j) => { const o = (i * nb + j) * 4; q0.fromArray(Q, o).normalize(); q1.fromArray(Q, o + nb * 4).normalize(); q0.slerp(q1, u); if (w && mean[j]) q0.slerp(mean[j], 1 - st); if (j) P.set(b[2], b[3], b[4]); else P.fromArray(cl.h, i * 3).lerp(P1.fromArray(cl.h, i * 3 + 3), u).multiplyScalar(.01 * H); const m = new T3.Matrix4().compose(P, q0, one1); G[j] = b[1] < 0 ? m.premultiply(turn) : m.premultiply(G[b[1]]); });
      for (let j = 0; j < nb; j++) { const e = G[j].clone().multiply(new T3.Matrix4().fromArray(D.inv, j * 16)).elements, o = (r * nb + j) * 12; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) px[o + a * 4 + b] = e[b * 4 + a]; }
    }
    const bt = new T3.DataTexture(px, nb * 3, rows, T3.RGBAFormat, T3.FloatType); bt.needsUpdate = true; const map = new T3.Texture(), im = new Image(); map.flipY = false; map.colorSpace = T3.SRGBColorSpace; map.anisotropy = 4; im.onload = () => { map.needsUpdate = true; }; map.image = im; im.src = D.map;
    const bend = s => { s.uniforms.uB = { value: bt }; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform sampler2D uB; attribute vec4 aBone, aWt, aRow;
      mat4 bAt(int r) { mat4 m = mat4(0.); for (int i = 0; i < 4; i++) { int x = int(aBone[i] + .5) * 3; m += aWt[i] * mat4(texelFetch(uB, ivec2(x, r), 0), texelFetch(uB, ivec2(x + 1, r), 0), texelFetch(uB, ivec2(x + 2, r), 0), vec4(0.)); } return m; }
      mat4 bNow() { return bAt(int(aRow.x + .5)) * (1. - aRow.z) + bAt(int(aRow.y + .5)) * aRow.z; }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = (vec4(objectNormal, 0.) * bNow()).xyz;').replace('#include <begin_vertex>', 'vec3 transformed = (vec4(position, 1.) * bNow()).xyz;'); };
    /* aMask: 0 own colour, 1 first colour, 2 hair, 3 second colour, 4 saree (grey parts of the picture are cloth, its bright edge takes the second colour, skin stays) */
    const mat = new T3.MeshLambertMaterial({ map, side: T3.DoubleSide }); mat.onBeforeCompile = s => { bend(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec3 aCol, aOne, aTwo; attribute float aMask; varying vec3 vTint, vEdge; varying float vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\n').replace('#include <uv_vertex>', '#include <uv_vertex>\n vTint = aMask < .5 ? aCol : aMask < 1.5 ? aCol * aOne : aMask < 2.5 ? vec3(aRow.w) : aMask < 3.5 ? aCol * aTwo : aOne; vEdge = aTwo; vCloth = aMask > 3.5 ? 1. : 0.;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vTint, vEdge; varying float vCloth;').replace('#include <color_fragment>', `vec3 tx = diffuseColor.rgb; if (vCloth > .5) { float hi = max(tx.r, max(tx.g, tx.b)), lo = min(tx.r, min(tx.g, tx.b)); tx *= mix(mix(vTint, vEdge, smoothstep(.5, .75, hi)), vec3(1.), smoothstep(.28, .5, (hi - lo) / (hi + .01))); } else tx *= vTint; diffuseColor.rgb = tx;`); };
    const deep = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking }); deep.onBeforeCompile = bend;
    const K = { H, st, lod: (D.lod || [D]).map(L => {
      const g = new T3.InstancedBufferGeometry(), q = un(L.p, Uint16Array), v = new Float32Array(q.length); for (let i = 0; i < q.length; i++) v[i] = q[i] * 2 / 65535 + [-1, -.1, -1][i % 3]; const set = (a, b, s, nm) => g.setAttribute(a, new T3.BufferAttribute(b, s, nm)), inst = (a, s) => { const b = new T3.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(T3.DynamicDrawUsage); g.setAttribute(a, b); return b; };
      set('position', v, 3); set('normal', un(L.nr, Int8Array), 3, true); set('uv', un(L.uv, Uint16Array), 2, true); const c4 = un(L.c, Uint8Array), c = new Float32Array(c4.length / 4 * 3), mk = new Float32Array(c4.length / 4); for (let i = 0; i < mk.length; i++) { for (let j = 0; j < 3; j++) c[i * 3 + j] = c4[i * 4 + j] / 255; mk[i] = c4[i * 4 + 3]; } if (D.lod) for (let i = 0; i < c.length; i++) c[i] = Math.pow(c[i], 2.2);
      set('aCol', c, 3); set('aMask', mk, 1); set('aBone', new Float32Array(un(L.j, Uint8Array)), 4); set('aWt', un(L.w, Uint8Array), 4, true); g.setIndex(new T3.BufferAttribute(un(L.f, Uint16Array), 1)); const row = inst('aRow', 4), one = inst('aOne', 3), two = inst('aTwo', 3); g.instanceCount = n;
      const m = new T3.InstancedMesh(g, mat, n); m.customDepthMaterial = deep; m.castShadow = true; m.frustumCulled = false; m.count = 0; surface.add(m); return { m, row, one, two };
    }) }; return K;
  },
  begin() { for (const k in this.kinds) for (const L of this.kinds[k].lod) L.m.count = 0; },
  add(p, M, dt) {                                      // the steps follow each person's own speed, so the feet do not slide
    const K = this.kinds[p.kind], c = ANIM.clips[p.rest ? 'idle' : 'walk']; p.ph = ((p.ph === undefined ? Math.random() : p.ph) + dt * (p.rest ? c.fps / c.n : p.v / (c.speed * K.st * K.H * p.scale) * c.fps / (c.n - 1))) % 1; const N = p.rest ? this.I : this.W, b = p.rest ? this.W : 0, f = p.ph * N, a = f | 0;
    const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z), L = K.lod[d < this.near || K.lod.length < 2 ? 0 : 1], i = L.m.count++; L.row.setXYZW(i, b + a % N, b + (a + 1) % N, f - a, p.hair); L.m.setMatrixAt(i, M); L.one.setXYZ(i, p.colA.r, p.colA.g, p.colA.b); L.two.setXYZ(i, p.colB.r, p.colB.g, p.colB.b);
  },
  end() { for (const k in this.kinds) for (const L of this.kinds[k].lod) { L.m.visible = L.m.count > 0; if (L.m.count) L.m.instanceMatrix.needsUpdate = L.row.needsUpdate = L.one.needsUpdate = L.two.needsUpdate = true; } },
};
