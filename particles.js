/* Small things in the air: dust, exhaust, tyre smoke, spray and splashes from wet roads, sparks, and rain.
   One pool of soft pictures that always face the camera (all drawn in one go) and one box of falling streaks round the camera.
   PART.puff({...}) adds one. Nothing is drawn on low graphics. */
'use strict';
const PART = (() => {
  const MAX = 1300, U = FX.U, near = (a, b) => (a.x - RM.x) ** 2 + (a.z - RM.z) ** 2 < b * b, R = Math.random;
  /* kind: 0 soft cloud, 1 drop (a short streak along its path), 2 spark (glows) */
  const P = Array.from({ length: MAX }, () => ({ l: 0 })); let next = 0, live = 0;
  const A = n => { const a = new T3.InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(T3.DynamicDrawUsage); return a; }, g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const aP = A(4), aC = A(4), aV = A(4); g.setAttribute('p', aP); g.setAttribute('c', aC); g.setAttribute('v', aV); g.instanceCount = 0;
  const uL = { value: new T3.Vector3(1, 1, 1) }, mat = new T3.ShaderMaterial({ uniforms: { tNoi: U.tNoi, L: uL, far: { value: 200 } }, transparent: true, depthWrite: false, toneMapped: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 p,c,v;varying vec2 q;varying vec4 k;varying float t,s;varying vec2 o;void main(){q=position.xy;k=c;t=v.w;o=vec2(fract(p.w*7.31+c.a*.0),fract(v.w*.37));vec4 m=viewMatrix*vec4(p.xyz,1.);s=p.y;
      if(v.w<.5){float a=p.x*3.+p.z*2.1,x=cos(a),y=sin(a);m.xy+=mat2(x,y,-y,x)*position.xy*p.w;o=fract(p.xz*.137);}
      else{vec3 d=(viewMatrix*vec4(v.xyz,0.)).xyz;float l=length(d.xy);vec2 e=l>.001?d.xy/l:vec2(0.,1.);m.xy+=e*position.y*(p.w+l*(v.w>1.5?.016:.012))+vec2(-e.y,e.x)*position.x*p.w;}
      gl_Position=projectionMatrix*m;k.a*=smoothstep(.25,1.2,-m.z);}`,
    fragmentShader: `uniform sampler2D tNoi;uniform vec3 L;varying vec2 q;varying vec4 k;varying float t,s;varying vec2 o;void main(){float r=dot(q,q);if(r>1.)discard;
      if(t>1.5){float e=(1.-r)*(1.-r);gl_FragColor=vec4(k.rgb*e*k.a,0.);}
      else if(t>.5){float a=(1.-r)*k.a;gl_FragColor=vec4(k.rgb*L*a,a);}
      else{float n=texture2D(tNoi,q*.16+o).r*.6+texture2D(tNoi,q*.37+o.yx).g*.4,a=smoothstep(0.,.75,(1.-r)*(.35+n)-.08)*k.a;gl_FragColor=vec4(k.rgb*L*(.8+.35*q.y*.5+.2*n)*a,a);}}` });
  const mesh = new T3.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; surface.add(mesh);

  /* o: x y z, vx vy vz, s size, g how fast it grows, l life, a strength, c [r,g,b], k kind, w weight (falls), d drag */
  const puff = o => { const p = P[next]; next = (next + 1) % MAX; Object.assign(p, { vx: 0, vy: 0, vz: 0, s: .2, g: .5, l: 1, a: .3, c: GREY, k: 0, w: 0, d: 1.2 }, o); p.t = p.l; }, GREY = [.5, .5, .5], DUST = [.52, .43, .31], SMOKE = [.2, .2, .22], TYRE = [.62, .62, .64], MIST = [.6, .64, .68], DROP = [.72, .77, .82], FIRE = [9, 4.2, 1.1], S1 = (n) => (R() - .5) * n;
  function step(dt) {
    let n = 0; for (const p of P) { if (p.l <= 0) continue; if ((p.l -= dt) <= 0) continue; const e = Math.exp(-p.d * dt); p.vx *= e; p.vz *= e; p.vy = p.vy * e - p.w * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.w && p.y < p.f) { if (p.k === 2) { p.y = p.f; p.vy = Math.abs(p.vy) * .35; } else { p.l = 0; continue; } } p.s += p.g * dt;
      const u = p.l / p.t, a = p.a * (p.k ? Math.min(1, u * 3) : u * Math.min(1, (1 - u) * 9 + .15)), i = n * 4; aP.array[i] = p.x; aP.array[i + 1] = p.y; aP.array[i + 2] = p.z; aP.array[i + 3] = p.s; aC.array[i] = p.c[0]; aC.array[i + 1] = p.c[1]; aC.array[i + 2] = p.c[2]; aC.array[i + 3] = a; aV.array[i] = p.vx; aV.array[i + 1] = p.vy; aV.array[i + 2] = p.vz; aV.array[i + 3] = p.k; n++; }
    live = n; g.instanceCount = n; mesh.visible = n > 0 && FX.level > 0; if (n) for (const a of [aP, aC, aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }

  /* ---------- where they come from ---------- */
  const PIPE = { bike: [-.34, .23, .16], street: [-.48, .27, .15], scooter: [-.62, .2, .12], cruiser: [-1.02, .16, -.2], auto: [-1.2, .3, .3], car: [-2.05, .26, .42], hatch: [-1.75, .26, .42], bus: [-6.05, .4, .7], lowbus: [-5.2, .35, .7], coach: [-7.4, .4, .8], zaz: [-1.72, .24, .4], coupe: [-2.1, .26, .42] }, SOOT = { zaz: .22, coupe: .05, bike: .1, street: .05, scooter: .16, cruiser: .07, auto: .2, car: .07, hatch: .07, bus: .36, lowbus: .3, coach: .2 };
  const chance = n => { const i = n | 0; return i + (R() < n - i ? 1 : 0); };
  /* e: x y z yaw v kind; gas 0..1, dirt, slip in m/s; q how much of it all (less for far ones) */
  function wake(e, dt, q) {
    const s = VEHICLES[e.k], c = Math.cos(e.yaw), n = Math.sin(e.yaw), v = Math.abs(e.v), fwd = Math.sign(e.v) || 1, pipe = PIPE[e.k], y0 = e.y + .02;
    if (pipe && (e.gas > .1 || v < 3)) for (let i = chance(dt * q * (4 + 14 * e.gas)); i--;) { const a = SOOT[e.k] * (.5 + e.gas); puff({ x: e.x + c * pipe[0] - n * pipe[2], y: y0 + pipe[1], z: e.z + n * pipe[0] + c * pipe[2], vx: c * (e.v * .5 - 1.4) + S1(.4), vy: .25 + R() * .35, vz: n * (e.v * .5 - 1.4) + S1(.4), s: .05 + R() * .04, g: .55, l: .7 + R() * .9, a, c: SMOKE, d: 2 }); }
    const sides = s.rear[1] ? [-s.rear[1], s.rear[1]] : [0], wet = FX.wet > .15 && !(e.y > 1 && FX.rain < .1);
    for (const b of sides) {
      const x = e.x + c * s.rear[0] - n * b, z = e.z + n * s.rear[0] + c * b, pud = wet ? FX.puddle(x, z) : 0;
      if (wet && v > 3.5) { const k = clamp((v - 3) / 12, 0, 1), m = (1 + 1.6 * pud) * q * k; for (let i = chance(dt * 70 * m); i--;) puff({ x: x - c * s.r * fwd, y: y0 + .06 + R() * .1, z: z - n * s.r * fwd, vx: c * e.v * .35 + S1(1.2) - n * S1(1.6), vy: .9 + R() * 1.9 * k, vz: n * e.v * .35 + S1(1.2) + c * S1(1.6), s: .008 + R() * .011, g: 0, l: .6, a: .55, c: DROP, k: 1, w: 9.8, d: .5, f: y0 }); for (let i = chance(dt * 24 * m); i--;) puff({ x: x - c * s.r, y: y0 + .15, z: z - n * s.r, vx: c * e.v * .42 + S1(.7), vy: .5 + R() * .6, vz: n * e.v * .42 + S1(.7), s: .14 + R() * .1, g: 1.1, l: .5 + R() * .5, a: .17, c: MIST, d: 1.6 });
        /* a puddle taken at speed: a sheet of water to each side */
        if (pud > .3) for (let i = chance(dt * 60 * k * pud * q); i--;) { const o = b ? Math.sign(b) : R() < .5 ? 1 : -1, u = 1.4 + R() * 2.6 * k; puff({ x: x + c * (s.front[0] - s.rear[0]) * R(), y: y0 + .03, z: z + n * (s.front[0] - s.rear[0]) * R(), vx: c * e.v * .55 - n * o * u, vy: 1.1 + R() * 2.2 * k, vz: n * e.v * .55 + c * o * u, s: .012 + R() * .02, g: 0, l: .8, a: .6, c: DROP, k: 1, w: 9.8, d: .3, f: y0 }); } }
      else if (!wet || e.dirt) { const dust = (e.dirt ? clamp(v / 7, 0, 1.4) : clamp((v - 7) / 30, 0, .22)) * (1 - .8 * FX.wet); for (let i = chance(dt * 16 * dust * q); i--;) puff({ x: x - c * .2, y: y0 + .08, z: z - n * .2, vx: c * e.v * .25 + S1(1), vy: .35 + R() * .5, vz: n * e.v * .25 + S1(1), s: .16 + R() * .14, g: .95, l: 1 + R() * 1.3, a: .1 + .14 * Math.min(1, dust), c: DUST, d: 1.8 }); }
      if (e.slip > 1.6 && !e.dirt && v > 2) { const m = clamp(e.slip / 6, .2, 1) * (1 - .75 * FX.wet); for (let i = chance(dt * 26 * m * q); i--;) puff({ x, y: y0 + .06, z, vx: c * e.v * .2 + S1(1), vy: .3 + R() * .5, vz: n * e.v * .2 + S1(1), s: .16, g: 1.3, l: .8 + R() * .9, a: .2 * m, c: TYRE, d: 1.7 }); }
    }
  }
  const sparks = (x, y, z, n, vx, vz) => { for (let i = 0; i < n; i++) puff({ x, y, z, vx: vx + S1(6), vy: R() * 3.6, vz: vz + S1(6), s: .007 + R() * .006, g: 0, l: .25 + R() * .5, a: 1, c: FIRE, k: 2, w: 9.8, d: .6, f: y - .5 > RM.y ? RM.y + .02 : y - .5 }); };
  const me = {}, q0 = { gas: 0, slip: 0 }; let walk = 0;
  ROAM.on('tick', dt => {
    if (FX.level < 1) { if (live) { for (const p of P) p.l = 0; step(0); } return; } const more = FX.level > 1 ? 1 : .6, v = RM.veh;
    if (v) { me.x = v.x; me.y = v.y; me.z = v.z; me.yaw = v.yaw; me.v = v.v; me.k = v.kind; me.gas = Math.max(0, v.gas || 0); me.dirt = v.dirt; me.slip = Math.max(Math.abs(v.slide || 0), v.hand && Math.abs(v.v) > 4 ? 4 : 0); wake(me, dt, more * 1.3); const sp = SUSP.state(v); if (sp && sp.hit === RM.t && Math.abs(v.v) > 10 && v.kind !== 'bike') sparks(v.x, v.y + .1, v.z, 14, Math.cos(v.yaw) * v.v * .6, Math.sin(v.yaw) * v.v * .6); }
    else if (RM.speed > .5 && FX.wet > .15 && (walk -= dt * RM.speed) < 0) { walk = 1.1; const p = FX.puddle(RM.x, RM.z); if (p > .3) for (let i = 0; i < 9; i++) puff({ x: RM.x + S1(.3), y: RM.y + .02, z: RM.z + S1(.3), vx: S1(1.8), vy: .6 + R(), vz: S1(1.8), s: .008 + R() * .008, g: 0, l: .5, a: .55, c: DROP, k: 1, w: 9.8, d: .3, f: RM.y }); }
    for (const K2 of traffic.kinds) for (const c of K2.a) { if (!c.r || !near(c, 42)) continue; q0.x = c.x; q0.y = Math.max(.16, c.y || 0); q0.z = c.z; q0.yaw = c.yaw; q0.v = c.v; q0.k = K2.k; q0.gas = clamp((c.a || 0) / 1.5, 0, 1); wake(q0, dt, more * .5); }
    /* raindrops breaking on the ground */
    if (FX.rain > .1) for (let i = chance(dt * 420 * FX.rain * more); i--;) { const a = R() * 6.283, d = 1.5 + Math.sqrt(R()) * 13, x = cam.position.x + Math.cos(a) * d, z = cam.position.z + Math.sin(a) * d; if (covered(x, z)) continue; puff({ x, y: RM.y + .02, z, vx: S1(.6), vy: .7 + R() * .6, vz: S1(.6), s: .012 + R() * .008, g: .05, l: .16, a: .5, c: DROP, k: 1, w: 9.8, d: 0, f: RM.y }); }
    step(dt); { const n = SKY.night, l = lerp(.82, .09, n) * (1 - .35 * FX.rain), w = SKY === SKIES.morning ? .06 : 0; uL.value.set(l + w, l, l - w + .03 * n); }
  });
  ROAM.on('crash', (v, k) => { if (FX.level < 1) return; const s = VEHICLES[v.kind], x = v.x + Math.cos(v.yaw) * s.len * .5, z = v.z + Math.sin(v.yaw) * s.len * .5; sparks(x, v.y + .5, z, Math.min(46, 6 + k * 3 | 0), Math.cos(v.yaw) * 2, Math.sin(v.yaw) * 2); for (let i = 0; i < 6; i++) puff({ x: x + S1(.6), y: v.y + .3 + R() * .4, z: z + S1(.6), vx: S1(2), vy: .4 + R() * .5, vz: S1(2), s: .16, g: .8, l: .8 + R(), a: .1, c: DUST, d: 2 }); });
  ROAM.on('stop', () => { for (const p of P) p.l = 0; step(0); rain.visible = false; if (rs) rs.g.gain.value = 0; });

  /* ---------- rain: streaks that fall for ever in a box that moves with the camera; none below the metro line ---------- */
  const RN = 5200, B3 = [26, 15, 26], rg = new T3.InstancedBufferGeometry(); rg.setAttribute('position', new T3.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); rg.setIndex([0, 1, 2, 0, 2, 3]); { const a = new Float32Array(RN * 4); for (let i = 0; i < a.length; i++) a[i] = R(); rg.setAttribute('s', new T3.InstancedBufferAttribute(a, 4)); }
  const uR = { off: { value: new T3.Vector3() }, vel: { value: new T3.Vector3() }, st: { value: new T3.Vector3() }, k: { value: 0 }, col: { value: new T3.Color() }, dk: { value: new T3.Vector4(0, 0, 1, 0) }, dh: { value: new T3.Vector2(-9, 0) } };
  const rain = new T3.Mesh(rg, new T3.ShaderMaterial({ uniforms: uR, transparent: true, depthWrite: false, toneMapped: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, side: T3.DoubleSide,
    vertexShader: `attribute vec4 s;uniform vec3 off,st;uniform vec4 dk;uniform vec2 dh;varying float a;varying float x;void main(){const vec3 B=vec3(${B3.map(n => n.toFixed(1))});vec3 w=mod(s.xyz*B+off*(.9+.2*s.w)*vec3(1.,1.,1.)-cameraPosition,B)-B*.5;vec3 g=w+cameraPosition;float e=abs((g.x-dk.x)*dk.w-(g.z-dk.y)*dk.z);
      a=(g.y<dh.x&&e<dh.y)||g.y<.1?0.:1.;vec3 p0=(viewMatrix*vec4(g,1.)).xyz,p1=(viewMatrix*vec4(g+st*(.7+.6*s.w),1.)).xyz;vec2 d=p1.xy/max(-p1.z,.1)-p0.xy/max(-p0.z,.1);float l=length(d);d=l>1e-5?vec2(-d.y,d.x)/l:vec2(1.,0.);vec3 p=mix(p0,p1,position.y);float W=max(.004,-p.z*.0015);p.xy+=d*position.x*W;x=position.x;
      a*=smoothstep(.6,2.2,-p0.z)*(1.-smoothstep(9.,13.,length(w.xz)))*(.004/W*.6+.4);if(a<=0.||p0.z>-.3||p1.z>-.3)p=vec3(0.,0.,9.);gl_Position=projectionMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 col;uniform float k;varying float a,x;void main(){float e=a*k*(1.-x*x);gl_FragColor=vec4(col*e,e);}` })); rain.frustumCulled = false; rain.renderOrder = 7; rain.visible = false; surface.add(rain);
  /* the metro deck near the player: a place on it, its direction, its height and half its width */
  let ds = -1, dt0 = 0; const dk = { x: 1e6, z: 1e6, tx: 1, tz: 0, h: -9 }, S9 = ST[ST.length - 1].s;
  function deck() { const d = s => { const p = at(clamp(s, 0, S9)); return (p.x - RM.x) ** 2 + (p.z - RM.z) ** 2; }; let b = ds, m = ds < 0 ? 1e12 : d(ds); if (ds < 0 || m > 6e4) { m = 1e12; for (let s = 0; s <= S9; s += 60) { const e = d(s); if (e < m) { m = e; b = s; } } } for (let h = 40; h > 1; h /= 2) for (const s of [b - h, b + h]) { const e = d(s); if (e < m) { m = e; b = s; } } ds = clamp(b, 0, S9); const p = at(ds); dk.x = p.x; dk.z = p.z; dk.tx = p.tx; dk.tz = p.tz; dk.h = m < 1600 ? elev(ds) - 1.2 : -9; uR.dk.value.set(p.x, p.z, p.tx, p.tz); uR.dh.value.set(dk.h > 4 ? dk.h : -9, 4.9); }
  const covered = (x, z) => dk.h > 4 && RM.y < dk.h && Math.abs((x - dk.x) * dk.tz - (z - dk.z) * dk.tx) < 4.9; let rs = null; const was = new T3.Vector3(), cv = new T3.Vector3();
  FX.H.pre.push(roam => {
    rain.visible = roam && FX.rain > .02; mesh.visible = mesh.visible && roam; if (!rain.visible) { if (rs) rs.g.gain.value = 0; was.copy(cam.position); return; } const dt = FX.real * FX.scale; if ((dt0 -= dt) < 0) { dt0 = .4; deck(); }
    cv.copy(cam.position).sub(was).divideScalar(Math.max(FX.real, .004)); if (cv.lengthSq() > 3600) cv.set(0, 0, 0); was.copy(cam.position); const V = uR.vel.value.set(1.1, -10.5, .5), o = uR.off.value; o.addScaledVector(V, dt); for (const a of ['x', 'y', 'z']) { const i = 'xyz'.indexOf(a), m = B3[i] * 10; o[a] = (o[a] % m + m) % m; }
    uR.st.value.copy(V).multiplyScalar(FX.scale).sub(cv).multiplyScalar(-.032); rg.instanceCount = (RN * (FX.level > 1 ? 1 : .55) * FX.rain) | 0; uR.k.value = lerp(.5, .42, SKY.night); const l = lerp(.75, .16, SKY.night); uR.col.value.setRGB(l * .95, l, l * 1.06);
    if (S.c && S.on !== undefined) { if (!rs) { const c = S.c, n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .35; a.gain.value = 0; s.connect(f).connect(a).connect(S.m); s.start(); rs = { g: a, f }; } const cov = covered(RM.x, RM.z); rs.g.gain.value = lerp(rs.g.gain.value, RM.paused ? 0 : FX.rain * (cov ? .05 : .1), .1); rs.f.frequency.value = cov ? 1100 : 2400; }
  });
  return { puff, sparks, count: () => live, deck: dk, covered };
})();
