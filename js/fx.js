/* The picture: glow round bright lamps, motion blur, weather, slow motion and the graphics settings.
   FX.level: 0 low (the plain picture, nothing extra), 1 medium, 2 high. FX.draw() draws a frame, FX.time(dt) slows time down.
   Water is in water.js, dust and rain in particles.js, road surfaces in surface.js. */
'use strict';
(() => {
  const V3 = T3.Vector3, U = FX.U, WX = ['Clear', 'After rain', 'Rain'], pref = store.get('fx', {}), save = () => store.set('fx', pref), H = FX.H = { sky: [], pre: [] };
  Object.assign(FX, { blur: false, slow: pref.near !== false, t: 0, real: 1 / 60, ms: 16, main: null, ao: () => false, shade: null });

  /* ---------- one triangle over the whole screen ---------- */
  const fsScene = new T3.Scene(), fsCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T3.Mesh(new T3.BufferGeometry()); tri.geometry.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.frustumCulled = false; fsScene.add(tri); fsScene.matrixWorldAutoUpdate = false;
  FX.quad = (uniforms, frag, o) => new T3.ShaderMaterial(Object.assign({ uniforms, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + frag, depthTest: false, depthWrite: false, toneMapped: false }, o));
  FX.pass = (mat, to) => { const a = ren.autoClear; ren.autoClear = false; tri.material = mat; ren.setRenderTarget(to); ren.render(fsScene, fsCam); ren.autoClear = a; };
  FX.target = (w, h, o) => new T3.WebGLRenderTarget(w, h, Object.assign({ type: T3.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter }, o));

  /* ---------- glow: the bright parts, made smaller step by step, then spread out again on the way back ---------- */
  const DN = FX.quad({ t: { value: null }, p: { value: new T3.Vector2() }, k: { value: 1.2 }, first: { value: 0 } }, `uniform sampler2D t;uniform vec2 p;uniform float k,first;
    vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(24.));if(first>.5){float m=max(c.r,max(c.g,c.b));c*=smoothstep(k*.8,k*1.7,m);c/=1.+.08*m;}return c;}
    void main(){gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.);}`),
    UP = FX.quad({ t: { value: null }, p: { value: new T3.Vector2() }, k: { value: .75 } }, `uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,u+p*vec2(-1.,0.)).rgb+texture2D(t,u+p*vec2(1.,0.)).rgb+texture2D(t,u+p*vec2(0.,1.)).rgb+texture2D(t,u+p*vec2(0.,-1.)).rgb;c=c*2.+texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb;gl_FragColor=vec4(c*k/12.,1.);}`, { blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, transparent: true });

  /* ---------- the last step: motion blur, glow, then the film-like tone curve. Alpha says how much of the tone curve a pixel needs: none for sky and haze ---------- */
  const uL = { t: { value: null }, b: { value: null }, d: { value: null }, o: { value: null }, aoK: { value: 0 }, glow: { value: .3 }, iPV: { value: new T3.Matrix4() }, pPV: { value: new T3.Matrix4() }, own: { value: new T3.Matrix4() }, oC: { value: new V3() }, oH: { value: new V3() }, amt: { value: 0 }, sat: { value: 1.05 } };
  const LAST = n => FX.quad(uL, `uniform sampler2D t,b,d,o;uniform float glow,amt,sat,aoK;uniform mat4 iPV,pPV,own;uniform vec3 oC,oH;
    ${n ? `vec3 at(vec2 q){vec4 p=iPV*vec4(q*2.-1.,texture2D(d,q).r*2.-1.,1.);return p.xyz/p.w;} bool mine(vec3 w){vec3 l=abs((own*vec4(w,1.)).xyz-oC);return l.x<oH.x&&l.y<oH.y&&l.z<oH.z;}` : ''}
    void main(){vec4 c=texture2D(t,u);
    ${n ? `vec3 w=at(u);if(!mine(w)){vec4 q=pPV*vec4(w,1.);if(q.w>.05){vec2 v=(u-(q.xy/q.w*.5+.5))*amt;float l=length(v*vec2(1.6,.9));v*=min(1.,.05/max(l,1e-5));if(l>.0009){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5,k=1.;for(int i=0;i<${n};i++){vec2 e=u+v*((float(i)+.5+j)/${n}.-.5);if(!mine(at(e))){c+=texture2D(t,e);k+=1.;}}c/=k;}}}` : ''}
    if(aoK>0.){float m=max(c.r,max(c.g,c.b));c.rgb*=mix(1.,texture2D(o,u).r,aoK*clamp(c.a,0.,1.)*(1.-.75*smoothstep(.35,1.6,m)));}
    c.rgb=mix(c.rgb,toneMapping(c.rgb),clamp(c.a,0.,1.))+toneMapping(texture2D(b,u).rgb*glow);float g=dot(c.rgb,vec3(.3,.59,.11));c.rgb=max(mix(vec3(g),c.rgb,sat),0.);gl_FragColor=linearToOutputTexel(vec4(c.rgb,1.));}`, { toneMapped: true });
  const last = {}; let chain = [], W = 0, HH = 0, L = -1, B1 = null;
  skyMat.fragmentShader = skyMat.fragmentShader.replace('vec4(c,1.)', 'vec4(c,skyA)').replace('varying vec3 d;', 'varying vec3 d;uniform float skyA;'); skyMat.uniforms.skyA = { value: 1 };

  function targets() {
    const s = ren.getDrawingBufferSize(new T3.Vector2()); if (s.x === W && s.y === HH && L === FX.level && B1 === (FX.blur || FX.ao()) && FX.main) return; W = s.x; HH = s.y; L = FX.level; B1 = FX.blur || FX.ao(); if (FX.main) { if (FX.main.depthTexture) FX.main.depthTexture.dispose(); FX.main.dispose(); } chain.forEach(c => c.dispose());
    FX.main = FX.target(W, HH, { samples: L > 1 ? 4 : 2, depthBuffer: true }); if (B1) { const d = FX.main.depthTexture = new T3.DepthTexture(W, HH, T3.UnsignedIntType); d.minFilter = d.magFilter = T3.NearestFilter; }
    chain = []; for (let i = 0, k = L > 1 ? 2 : 4; i < (L > 1 ? 6 : 5); i++, k *= 2) chain.push(FX.target(Math.max(2, W / k | 0), Math.max(2, HH / k | 0)));
  }

  /* where the camera and the player's own vehicle were a frame ago: what moves with the camera stays sharp */
  const view = new T3.Matrix4(), PV = new T3.Matrix4(), m1 = new T3.Matrix4(), m2 = new T3.Matrix4(), was = { P: new T3.Matrix4(), V: new T3.Matrix4(), ok: false, x: 0, z: 0 };
  function motion() {
    cam.updateMatrixWorld(); m1.makeTranslation(cam.position.x, cam.position.y, cam.position.z); view.copy(cam.matrixWorldInverse).multiply(m1); PV.multiplyMatrices(cam.projectionMatrix, view); uL.iPV.value.copy(PV).invert(); uL.pPV.value.multiplyMatrices(was.P, m2.copy(was.V).multiply(m1));
    const far = Math.hypot(cam.position.x - was.x, cam.position.z - was.z) > 6; uL.amt.value = !was.ok || far ? 0 : Math.min(2, .024 / Math.max(FX.real, .004)) * (FX.level > 1 ? .62 : .55); was.P.copy(cam.projectionMatrix); was.V.copy(cam.matrixWorldInverse); was.x = cam.position.x; was.z = cam.position.z; was.ok = true;
    const v = RM.veh, s = v && V.spec(v.kind); m2.makeRotationY(v ? v.yaw : 0).multiply(new T3.Matrix4().makeTranslation(cam.position.x - RM.x, cam.position.y - RM.y, cam.position.z - RM.z)); uL.own.value.copy(m2); if (v) { uL.oC.value.set(0, 1.25 + .14, 0); uL.oH.value.set(s.len / 2 + .35, 1.25 + (s.h > 2 ? .6 : 0), s.wid / 2 + (isBike(v.kind) ? .3 : .2)); } else { uL.oC.value.set(0, 1.1, 0); uL.oH.value.set(.75, 1.02, .75); }
  }

  /* Get the graphics card to prepare its shader programs ahead of the first picture, in the background, so that the first frame
     after "Enter" does not freeze for many seconds. Draws nothing. The promise ends when every program is ready (or at once
     where the browser cannot do this in the background). Asking again while nothing new has appeared costs almost nothing.
     hooks false leaves out the extra passes that need the player to be in the street already. */
  FX.warm = (hooks = true) => {
    if (!ren.compileAsync) return Promise.resolve(0); const t0 = performance.now(), on = FX.level >= 1;
    if (on) { targets(); const roam = roaming(); if (hooks) for (const f of H.pre) f(roam); skyMat.uniforms.skyA.value = 0; ren.setRenderTarget(FX.main); }
    let p; try { p = [ren.compileAsync(scene, cam)]; if (on) { const fog = scene.fog; scene.fog = null; p.push(ren.compileAsync(scene, cam)); scene.fog = fog; } /* the second set is for the passes that draw without fog */ } catch (e) { p = []; } if (on) { ren.setRenderTarget(null); skyMat.uniforms.skyA.value = 1; }
    return Promise.all(p).then(() => performance.now() - t0, () => 0);
  };

  FX.draw = () => {
    if (FX.level < 1) { skyMat.uniforms.skyA.value = 1; ren.render(scene, cam); return; }
    targets(); const roam = roaming(); for (const f of H.pre) f(roam); skyMat.uniforms.skyA.value = 0; ren.setRenderTarget(FX.main); ren.render(scene, cam); skyMat.uniforms.skyA.value = 1; uL.aoK.value = FX.ao() ? LIGHT.ao : 0; if (uL.aoK.value) uL.o.value = FX.shade(FX.main);
    const mb = FX.blur && roam; if (mb) motion(); else was.ok = false;
    let from = FX.main; DN.uniforms.first.value = 1; chain.forEach(c => { DN.uniforms.t.value = from.texture; DN.uniforms.p.value.set((from === FX.main ? (L > 1 ? .5 : 1) : .5) / from.width, (from === FX.main ? (L > 1 ? .5 : 1) : .5) / from.height); FX.pass(DN, c); DN.uniforms.first.value = 0; from = c; });
    for (let i = chain.length - 1; i > 0; i--) { UP.uniforms.t.value = chain[i].texture; UP.uniforms.p.value.set(1 / chain[i].width, 1 / chain[i].height); FX.pass(UP, chain[i - 1]); }
    uL.t.value = FX.main.texture; uL.b.value = chain[0].texture; uL.d.value = FX.main.depthTexture; uL.glow.value = lerp(.16, .42, SKY.night); const n = mb ? FX.level > 1 ? 10 : 6 : 0; FX.pass(last[n] || (last[n] = LAST(n)), null);
  };

  /* ---------- time: T slows it down for a few seconds; so does a very close shave ---------- */
  const T = FX.T = { want: 1, left: 0, cool: 0, k: 1 };
  FX.slowmo = (secs, k) => { T.left = secs; T.want = k; };
  FX.time = dt => {
    FX.real = Math.max(dt, .001); FX.ms = lerp(FX.ms, FX.real * 1000, .02); T.cool -= dt; if (T.left > 0) { if ((T.left -= dt) <= 0) T.want = 1; } T.k += (T.want - T.k) * (1 - Math.exp(-dt * (T.want < T.k ? 9 : 3.2))); if (Math.abs(T.k - 1) < .004 && T.want === 1) T.k = 1; FX.scale = T.k; const g = dt * T.k; FX.t += g;
    { const w = [0, .78, 1][FX.weather], r = FX.weather === 2 ? 1 : 0; FX.wet += clamp(w - FX.wet, -dt / 14, dt / 5); FX.rain += clamp(r - FX.rain, -dt / 4, dt / 3); } auto(dt); return g;
  };
  function near() {
    const v = RM.veh; if (!FX.slow || FX.level < 1 || !v || T.cool > 0 || Math.abs(v.v) < 11 || RIDE.busy()) return; const s = V.spec(v.kind), c = Math.cos(v.yaw), q = Math.sin(v.yaw);
    for (const K2 of traffic.kinds) for (const e of K2.a) { if (!e.r) continue; const a = e.x - v.x, b = e.z - v.z; if (a * a + b * b > 60 || Math.abs((e.y || 0) - v.y) > 2) continue; const u = a * c + b * q, w = Math.abs(b * c - a * q), hx = e.tx * e.dir, hz = e.tz * e.dir, gap = w - (s.wid + e.wid) / 2, rel = Math.hypot(v.v * c - e.v * hx, v.v * q - e.v * hz); if (Math.abs(u) < (s.len + e.len) / 2 && gap > .04 && gap < .5 && rel > 10) { FX.slowmo(.75, .3); T.cool = 14; return; } }
  }
  ROAM.on('tick', near); ROAM.on('crash', () => { T.cool = Math.max(T.cool, 3); }); ROAM.on('stop', () => { T.want = T.k = 1; T.left = 0; });

  /* motion blur by itself: on high always, on medium only while frames come quickly */
  let good = 0; function auto(dt) { if (pref.blur !== undefined) { FX.blur = !!pref.blur && FX.level > 0; return; } if (FX.level !== 1) { FX.blur = FX.level > 1; if (FX.level < 2 || FX.ms < 30) return; } if (FX.ms > 22) { FX.blur = false; good = -20; } else if (FX.ms < 17.8 && (good += dt) > 6) FX.blur = true; }

  /* ---------- weather and light. Rain greys the sky and dims the sun ---------- */
  const grey = new T3.Color(), GR = new T3.Color(), set0 = setSky, light0 = lightFor, night0 = cityNight, topC = new T3.Color(), horC = new T3.Color();
  setSky = k => { set0(k); FX.wet = [0, .78, 1][FX.weather]; FX.rain = FX.weather === 2 ? 1 : 0; };
  lightFor = (u, lit, f) => {
    light0(u, lit, f); const r = FX.rain, X = skyMat.uniforms; topC.set(SKY.top); horC.set(SKY.hor); if (r > 0) { const l = lerp(.4, .035, SKY.night); grey.setRGB(l * .82, l * .9, l); GR.setRGB(l * 1.25, l * 1.3, l * 1.34); topC.lerp(grey, .82 * r); horC.lerp(GR, .82 * r); if (u < .5) { scene.fog.color.copy(horC); scene.fog.far *= 1 - .5 * r; sun.intensity *= 1 - .72 * r; hemi.intensity *= 1 + .45 * r; } }
    X.top.value.copy(topC); X.hor.value.copy(horC); X.sc.value.set(SKY.sun).multiplyScalar((SKY === SKIES.fog ? .15 : 1) * (1 - .94 * r)); if (FX.level > 0 && u < .5) hemi.intensity *= 1 + 2 * SKY.night; U.uSkyT.value.copy(topC); U.uSkyH.value.copy(horC); U.uSunD.value.copy(sunDir); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity); U.uFx.value.x = u < .5 ? FX.wet : 0; U.uFx.value.y = FX.rain; for (const q of H.sky) q(u);
  };
  /* lamps and signs shine much brighter than paper white, so that they glow; the plain picture keeps its old values */
  cityNight = v => { night0(v); if (FX.level < 1) { VL.color.setScalar(1); return; } MAT.bulb.color.multiplyScalar(1 + 7 * v); VL.color.setScalar(1 + 3 * v); MAT.pool.opacity = .36 * v; if (MAT.shop) MAT.shop.emissiveIntensity = v * 1.5; if (MAT.board) MAT.board.emissiveIntensity = v * 1.35; if (GJ.mat) GJ.mat.emissiveIntensity = 1.15 * v; };

  /* pools of light on the road in front of other people's vehicles at night, and a red one behind when they brake */
  const PN2 = 48, pg = new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm = new T3.InstancedMesh(pg, new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: T3.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -20, map: canvas(128, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = x / w, b = Math.abs((y + .5) / h * 2 - 1), e = Math.exp(-Math.pow(b / (.2 + a * .6), 4) * 1.4) * (1 - smooth(.8, 1, b)) * smooth(0, .08, a) * Math.pow(1 - a, 1.6) * 255, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = e; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }) }), PN2), M4 = new T3.Matrix4(), Q4 = new T3.Quaternion(), UPV = new V3(0, 1, 0), P4 = new V3(), S4 = new V3(), C4 = new T3.Color(); pm.frustumCulled = false; pm.count = 0; pm.setColorAt(0, C4); surface.add(pm); let pn = 0;
  const add0 = FLEET.add, beg0 = FLEET.begin, end0 = FLEET.end, LEN2 = { bus: 16, bike: 11, erick: 7, auto: 9 };
  const pool = (x, y, z, yaw, off, l, w, c) => { if (pn >= PN2) return; Q4.setFromAxisAngle(UPV, -yaw); const e = off + l / 2; M4.compose(P4.set(x + Math.cos(yaw) * e, y, z + Math.sin(yaw) * e), Q4, S4.set(l, 1, w)); pm.setMatrixAt(pn, M4); pm.setColorAt(pn++, c); };
  FLEET.begin = () => { pn = 0; beg0(); };
  FLEET.add = (k, x, y, z, yaw, c, o) => { add0(k, x, y, z, yaw, c, o); if (!o.on || SKY.night < .2 || FX.level < 1 || (x - cam.position.x) ** 2 + (z - cam.position.z) ** 2 > 8100) return; const s = VEHICLES[k]; pool(x, y + .035, z, yaw, s.len / 2 - .2, LEN2[k] || 13, k === 'bike' ? 4 : 6.5, C4.setRGB(.62, .52, .36).multiplyScalar(SKY.night)); if (o.brake) pool(x, y + .035, z, yaw + Math.PI, s.len / 2 - .2, 3.4, 3.2, C4.setRGB(.7, .05, .02).multiplyScalar(SKY.night)); };
  FLEET.end = () => { end0(); pm.count = pn; pm.visible = pn > 0; if (pn) pm.instanceMatrix.needsUpdate = pm.instanceColor.needsUpdate = true; };

  /* ---------- settings ---------- */
  const NAMES = ['Low', 'Medium', 'High'];
  FX.apply = () => { FX.level = +$('sGfx').value; cityNight(SKY.night); if (FX.level < 1) { FX.blur = false; if (FX.main) { if (FX.main.depthTexture) FX.main.depthTexture.dispose(); FX.main.dispose(); FX.main = null; } } FX.fire('level'); };
  FX.on = {}; FX.fire = e => { for (const f of FX.on[e] || []) f(); }; FX.listen = (e, f) => (FX.on[e] = FX.on[e] || []).push(f);
  FX.setWeather = (w, now) => { FX.weather = pref.weather = w; save(); if (now) { FX.wet = [0, .78, 1][w]; FX.rain = w === 2 ? 1 : 0; } ui(); };
  FX.weather = pref.weather || 0;
  const opt = (id, label, L, v) => { const l = document.createElement('label'); l.className = 'fld'; const s = document.createElement('span'); s.textContent = label; const e = document.createElement('select'); e.id = id; L.forEach((t, i) => e.add(new Option(t, i))); e.value = v; l.append(s, e); return [l, e]; };
  const [wl, ws] = opt('sWx', 'Weather', WX, FX.weather); { const two = $('sSky').closest('.two'); two.style.gridTemplateColumns = 'repeat(3,1fr)'; two.append(wl); ws.addEventListener('change', () => FX.setWeather(+ws.value, 1)); }
  const box = document.createElement('div'); box.className = 'two'; box.id = 'fxBox'; const [a, gs] = opt('pGfx', 'Graphics', NAMES, 1), [b, pw] = opt('pWx', 'Weather', WX, FX.weather), [c, pb] = opt('pMb', 'Motion blur', ['Automatic', 'On', 'Off'], 0), [d, pn3] = opt('pNr', 'Slow motion at close shaves', ['On', 'Off'], 0); box.append(a, b, c, d); $('resume').closest('.row').before(box);
  const change = v => { $('sGfx').value = v; store.set('trip', [+$('sFrom').value, +$('sTo').value, $('sSky').value, $('sGfx').value]); gfx(); };
  gs.addEventListener('change', () => change(gs.value)); pw.addEventListener('change', () => FX.setWeather(+pw.value)); pb.addEventListener('change', () => { if (pb.value === '0') delete pref.blur; else pref.blur = pb.value === '1'; save(); auto(0); }); pn3.addEventListener('change', () => { FX.slow = pref.near = pn3.value === '0'; save(); });
  function ui() { gs.value = $('sGfx').value; pw.value = ws.value = FX.weather; pb.value = pref.blur === undefined ? 0 : pref.blur ? 1 : 2; pn3.value = FX.slow ? 0 : 1; }
  const pause0 = roamPause; roamPause = (...q) => { ui(); pause0(...q); };
  { const k = $('kRoam'), put = (x, y) => { const e = document.createElement('b'), f = document.createElement('span'); e.textContent = x; f.textContent = y; k.append(e, f); }; put('T', 'Slow motion'); put('N', 'Change the weather'); put('G', 'Graphics low, medium, high'); put('B', 'Motion blur on or off'); }
  ROAM.on('key', k => {
    if (k === 't') { if (T.left > 0) { T.left = 0; T.want = 1; } else FX.slowmo(5, .28); return true; }
    if (k === 'n') { FX.setWeather((FX.weather + 1) % 3); toast(`Weather: ${WX[FX.weather].toLowerCase()}`); return true; }
    if (k === 'g') { change((+$('sGfx').value + 1) % 3); ui(); toast(`Graphics: ${NAMES[FX.level].toLowerCase()}`); return true; }
    if (k === 'b') { if (FX.level < 1) { toast('Motion blur needs medium or high graphics.'); return true; } pref.blur = !FX.blur; save(); auto(0); toast(`Motion blur ${FX.blur ? 'on' : 'off'}`); return true; }
    return false;
  });
})();
