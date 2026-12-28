/* Riding a motorbike through Sanjay's eyes (C key): the Jawa's own bars, his own hands on the grips, a speedometer with a moving
   needle, tell-tale lamps and two round mirrors that show the real street behind. The head stays steadier than the bike.
   Also lets the driver of a car or bus feel the suspension in the inside view. */
'use strict';
const BIKEVIEW = (() => {
  const V3 = T3.Vector3, PI = Math.PI, EYE = new V3(-.35, 1.45, 0), KIT = { bike: { top: 120, eye: [-.35, 1.45, 0], front: .68, r: .31, stem: [[-.355, .735, .205], [-.345, .79, .225], [-.325, .86, .3], [-.32, .905, .345]], mir: [-.322, .93, .362], dial: [-.225, .785, 0], arm: [[-.315, .745, 0], [-.215, .765, 0]] }, street: { top: 180, eye: [-.34, 1.49, 0], front: .732, r: .304, black: 1, stem: [[-.43, .815, .235], [-.425, .87, .27], [-.422, .9, .3], [-.42, .93, .335]], mir: [-.42, .955, .352], dial: [-.3, .8, .02], arm: [[-.33, .76, .02], [-.29, .785, .02]] }, scooter: { top: 120, eye: [-.23, 1.44, 0], front: .6705, r: .2213, stem: [[-.262, .79, .2], [-.27, .85, .25], [-.29, .91, .31], [-.305, .94, .34]], mir: [-.308, .958, .361], dial: [-.24, .87, 0], arm: [[-.23, .8, 0], [-.235, .845, 0]] }, cruiser: { top: 160, eye: [-.5, 1.3, 0], front: .8335, r: .319, stem: [[-.7, .8, .36], [-.73, .87, .355], [-.75, .92, .35]], mir: [-.756, .958, .35], dial: [-.47, .67, 0], arm: [[-.47, .62, 0], [-.47, .655, 0]] } }, std = o => { const m = new T3.MeshStandardMaterial(o); return m; }, CHR0 = std({ color: 0xe6e8ea, metalness: 1, roughness: .1, envMapIntensity: 1.25 }), BLK = std({ color: 0x15161a, roughness: .55, metalness: .1 }), GLS = std({ color: 0xffffff, roughness: .05, metalness: 0, transparent: true, opacity: .1 });
  const up = new V3(0, 1, 0), tube = (pts, r, m, n = 40) => new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, 14, false), m), rod = (a, b, r, m, r1 = r) => { const A = new V3(...a), B1 = new V3(...b), d = B1.clone().sub(A), o = new T3.Mesh(new T3.CylinderGeometry(r1, r, d.length(), 20), m); o.position.copy(A).add(B1).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, d.normalize()); return o; }, ball = (p, r, m, s = [1, 1, 1]) => { const o = new T3.Mesh(new T3.SphereGeometry(r, 26, 18), m); o.position.set(...p); o.scale.set(...s); return o; };

  /* ---------- the dial: 0 to 120 km/h over 240 degrees ---------- */
  let TOP = 120; const A0 = 2.0944, dialC = document.createElement('canvas'); dialC.width = dialC.height = 512; const dialT = new T3.CanvasTexture(dialC); dialT.colorSpace = T3.SRGBColorSpace; dialT.anisotropy = 8; let shown = '';
  function dial(km) {
    const s = km.toFixed(1).padStart(7, '0'); if (s + TOP === shown) return; shown = s + TOP; const g = dialC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050608'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k <= TOP; k += 5) { const a = k / TOP * 2 * A0 - A0, big = k % 20 === 0; g.save(); g.rotate(a); g.fillStyle = k >= TOP * .83 ? '#ff5a3c' : '#f2efe6'; g.fillRect(big ? -4.5 : -2, -232, big ? 9 : 4, big ? 38 : k % 10 ? 16 : 26); g.restore(); if (big) { g.fillStyle = '#f2efe6'; g.font = '600 46px "Segoe UI",Arial,sans-serif'; g.fillText(k, Math.sin(a) * 160, -Math.cos(a) * 160); } }
    g.fillStyle = '#c9c6bc'; g.font = '500 30px "Segoe UI",Arial,sans-serif'; g.fillText('km/h', 0, -78); g.fillStyle = '#1d1f24'; g.fillRect(-84, 74, 168, 46); g.strokeStyle = '#55585f'; g.lineWidth = 2; g.strokeRect(-84, 74, 168, 46); g.fillStyle = '#f2efe6'; g.font = '500 34px Consolas,monospace'; g.fillText(s, 0, 99); dialT.needsUpdate = true;
  }

  /* ---------- mirrors: one wide picture looking back, each mirror shows its own side of it ---------- */
  const rear = new T3.PerspectiveCamera(30, 2.4, .3, 1500), live = side => new T3.ShaderMaterial({ uniforms: { t: { value: null }, side: { value: side }, on: { value: 0 }, sky: FX.U.uSkyH, night: FLEET.NIGHT }, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=position.xy/.0705;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform float side,on;uniform vec3 sky;varying vec2 u;void main(){float r=dot(u,u);vec2 q=u*(.86+.2*r);vec2 c=vec2(.5+side*.2+q.x*.235,.49+q.y*.52);vec4 a=on>.5?texture2D(t,vec2(1.-c.x,c.y)):vec4(mix(sky*.28,sky,smoothstep(-.1,.25,u.y)),1.);a.rgb*=.92*(1.-.45*smoothstep(.72,1.,r));gl_FragColor=a;
    #ifdef PLAIN
    gl_FragColor=linearToOutputTexel(gl_FragColor);
    #endif
    }` });
  let RT = null, tick = 0, C = null; const ALL = {};

  function make(kind) {
    const Q = KIT[kind], CHR = Q.black ? BLK : CHR0;
    const g = new T3.Group(), add = (...m) => { for (const o of m) { o.castShadow = true; g.add(o); } return m[0]; };
    /* bars, grips, levers and tank are the bike's own; mirrors that show the street and a dial that works are added here */
    const lamps = {}; for (const s of [1, -1]) {
      add(tube(Q.stem.map(p => [p[0], p[1], s * p[2]]), .0062, CHR, 24));
      const M = new T3.Group(); M.position.set(Q.mir[0], Q.mir[1], s * Q.mir[2]); const shell = new T3.Mesh(new T3.SphereGeometry(.079, 30, 14, 0, 2 * PI, 0, PI / 2), CHR); shell.scale.set(1, .42, 1); shell.rotation.x = PI / 2; shell.rotateX(PI); const rim = new T3.Mesh(new T3.TorusGeometry(.0745, .006, 12, 44), CHR), face = new T3.Mesh(new T3.CircleGeometry(.0715, 48), live(s)); face.position.z = .001; M.add(shell, rim, face); M.rotation.order = 'YXZ'; M.rotation.y = -PI / 2 - s * -.42; M.rotation.x = -.16; g.add(M); lamps[s > 0 ? 'mr' : 'ml'] = face.material;
    }
    /* speedometer, tilted towards the rider */
    const D = new T3.Group(); D.position.set(...Q.dial); const n = new V3(Q.eye[0] - Q.front - Q.dial[0] + .02, Q.eye[1] - Q.r - Q.dial[1], 0).normalize(), z = n, x = new V3(0, 0, 1), y = z.clone().cross(x); D.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(x, y, z)); const R = .066;
    const cup = new T3.Mesh(new T3.CylinderGeometry(R + .006, R * .72, .062, 40), CHR); cup.rotation.x = PI / 2; cup.position.z = -.033; const rim = new T3.Mesh(new T3.TorusGeometry(R + .001, .0062, 14, 56), CHR), fm = new T3.MeshStandardMaterial({ map: dialT, emissiveMap: dialT, emissive: 0xffffff, emissiveIntensity: .12, roughness: .85, envMapIntensity: .4 }), face = new T3.Mesh(new T3.CircleGeometry(R, 56), fm); face.position.z = -.0018;
    const nd = new T3.Group(), red = new T3.MeshStandardMaterial({ color: 0xff3a1c, emissive: 0xff2a10, emissiveIntensity: .5 }), hand = new T3.Mesh(new T3.PlaneGeometry(.0034, .068), red); hand.position.y = .02; const cap = new T3.Mesh(new T3.CircleGeometry(.0075, 24), BLK); cap.position.z = .0006; nd.add(hand, cap); nd.position.z = .0012; const gl = new T3.Mesh(new T3.CircleGeometry(R, 40), GLS); gl.position.z = .004;
    const lampOf = (px, c) => { const m = new T3.MeshBasicMaterial({ color: 0 }), o = new T3.Mesh(new T3.CircleGeometry(.0052, 20), m); o.position.set(px, -.047, .0014); m.userData.c = new T3.Color(c); D.add(o); return m; }; lamps.l = lampOf(-.021, '#28e04a'); lamps.r = lampOf(.021, '#28e04a'); lamps.hi = lampOf(-.0075, '#3a7bff'); lamps.n = lampOf(.0075, '#35d060'); for (const o of [cup, rim]) o.castShadow = true; D.add(cup, rim, face, nd, gl); g.add(D, rod(...Q.arm, .011, BLK));
    dial(12480); return { g, nd, fm, red, lamps, sp: 0 };
  }

  /* only arms and legs of the figure are drawn while looking out of its eyes */
  const only = { value: 0 }, LIMB = ANIM.bones.map(([n], i) => /ForeArm|Hand|Arm$|Leg|Foot|Toe/.test(n) ? i : -1).filter(i => i >= 0); let patched = null;
  function limbs() { if (patched === HERO.g) return; patched = HERO.g; HERO.g.traverse(o => { if (!o.isSkinnedMesh) return; const m = o.material, was = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.uniforms.only = only; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vLimb;float isL(float i){return ${LIMB.map(i => `step(abs(i-${i}.),.5)`).join('+')};}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLimb=isL(skinIndex.x)*skinWeight.x+isL(skinIndex.y)*skinWeight.y+isL(skinIndex.z)*skinWeight.z+isL(skinIndex.w)*skinWeight.w;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLimb;uniform float only;').replace('#include <clipping_planes_fragment>', 'if(only>.5&&vLimb<.5)discard;\n#include <clipping_planes_fragment>'); }; m.customProgramCacheKey = () => 'limb'; m.needsUpdate = true; }); }

  /* the unseen chest is moved down and back, so that the arms come up from the lower corners as they do in real life */
  const SP = ANIM.bones.findIndex(b => b[0] === 'Spine'), DROP = [0, -.2, -.17]; let sp0 = null;
  function arms(v) {
    const R = HERO.rig, b = R.bones()[SP], P = v.g.userData.parts, m = P.s.man[0], p = P.turn[0][0].position, q = new T3.Quaternion().setFromAxisAngle(P.axis, -(v.steer || 0)); sp0 = sp0 || b.position.clone(); b.position.set(sp0.x + DROP[0], sp0.y + DROP[1], sp0.z + DROP[2]); R.fk();
    m.hands.forEach((h, i) => { const g = new V3(h[0] + .03, h[1] + .012, h[2]).sub(p).applyQuaternion(q).add(p); R.arm(!i, R.v2r([g.x, g.y, g.z]), R.v2r([-.5, -1, (i ? -1 : 1) * .3]), 1); });
  }
  let on = null, ry = 0, whole = null; const e1 = new V3(), q1 = new T3.Quaternion();
  function set(v) {
    if (on === v) return; if (on && on.g) { const P = on.g.userData.parts, f = P.turn[0][0]; f.children[0].geometry = whole; if (C) f.remove(C.g); } on = v; if (v) v.g.userData.parts.detail(0); only.value = v ? 1 : 0; FLEET.back = !!v; const h = HERO.bones[ANIM.bones.findIndex(b => b[0] === 'Head')]; if (h) h.scale.setScalar(v ? .001 : 1); if (!v && sp0) HERO.rig.bones()[SP].position.copy(sp0); if (!v) return;
    limbs(); C = ALL[v.kind] || (ALL[v.kind] = make(v.kind)); TOP = KIT[v.kind].top; EYE.set(...KIT[v.kind].eye); shown = ''; const f = v.g.userData.parts.turn[0][0]; whole = f.children[0].geometry; f.children[0].geometry = v.g.userData.parts.bare(); f.add(C.g); C.sp = Math.abs(v.v) * 3.6;
  }
  const cam0 = roamCam; roamCam = dt => {
    const v = RM.veh, bike = RM.first && v && isBike(v.kind) && v.g && !RIDE.busy(); set(bike ? v : null); cam0(dt); for (const o of RM.cars) if (isBike(o.kind) && o !== on && o.g) { const D = (o.x - cam.position.x) ** 2 + (o.z - cam.position.z) ** 2; o.g.userData.parts.detail(D < (FX.level > 1 ? 64 : 12) ? 0 : D < 900 ? 1 : 2); } if (!RM.first || !v) return; const e = SUSP.state(v), P = v.g.userData.parts;
    if (!bike) { if (e) { cam.position.y += e.y; cam.rotateX(e.p * .6 * Math.cos(RM.yaw - v.yaw)); } return; }
    HERO.g.visible = true; arms(v); v.g.updateMatrixWorld(true); e1.copy(EYE); P.lean.localToWorld(e1); cam.position.copy(e1); const roll = P.lean.rotation.x, f = Math.cos(RM.yaw - v.yaw), p = RM.pitch - .13 + (v.pitch || 0) * .8 * f + (e ? e.p * .45 * f : 0), a = RM.yaw + (v.steer || 0) * .25, cp = Math.cos(p); if (RM.shake > 0) cam.position.y += Math.sin(RM.t * 70) * .02;
    cam.up.set(0, 1, 0); cam.lookAt(e1.x + Math.cos(a) * cp, e1.y + Math.sin(p), e1.z + Math.sin(a) * cp); cam.rotateZ(-roll * .62 * f); const fov = 64 + Math.min(12, Math.abs(v.v) * .42); ry = ry ? lerp(ry, fov, 1 - Math.exp(-dt * 5)) : fov; if (Math.abs(cam.fov - ry) > .01) { cam.fov = ry; cam.updateProjectionMatrix(); }
    /* needle, lamps, trip meter */
    const kmh = Math.abs(v.v) * 3.6; C.sp += (kmh - C.sp) * (1 - Math.exp(-dt * 9)); C.nd.rotation.z = A0 - clamp(C.sp / TOP, 0, 1.03) * 2 * A0 + (kmh > 4 ? Math.sin(RM.t * 41) * .006 : 0); dial(12480 + Math.floor(RM.dist / 100) / 10); const n = SKY.night; C.fm.emissiveIntensity = .1 + .55 * n; C.red.emissiveIntensity = .4 + 1.4 * n; const L = C.lamps, set1 = (m, k) => m.color.copy(m.userData.c).multiplyScalar(k ? 2.6 : .07), bl = FLEET.BLINK.value; set1(L.l, v.sig < 0 && bl); set1(L.r, v.sig > 0 && bl); set1(L.hi, n > .2); set1(L.n, kmh < 1);
  };

  /* the street behind, small, every second or third frame */
  let hide = null, hx = 1e9, hz = 1e9; const m4 = new T3.Matrix4();
  FX.H.pre.push(roam => {
    if (!roam || !on || !C) return; const F = [C.lamps.ml, C.lamps.mr]; if (tick++ % (FX.level > 1 ? 2 : 3)) return; const w = FX.level > 1 ? 640 : 420, h = Math.round(w / 2.4); if (!RT || RT.width !== w) { RT && RT.dispose(); RT = FX.target(w, h, { depthBuffer: true, samples: 2 }); }
    if (!hide || Math.hypot(cam.position.x - hx, cam.position.z - hz) > 12) { hx = cam.position.x; hz = cam.position.z; hide = FX.far(FX.level > 1 ? 220 : 110, hx, hz).filter(m => !(m.material && (m.material === CM.road || m.material === CM.mark || m.material === MAT.pave || m.material === MAT.kerb || m.material === CM.ground || m.material === CM.grass || m.material === CM.dirt || m.material === LKDM))); }
    const v = on, c = Math.cos(v.yaw), s = Math.sin(v.yaw); rear.position.set(v.x + c * .3, v.y + 1.3, v.z + s * .3); rear.up.set(0, 1, 0); rear.lookAt(v.x - c * 9, v.y + 1.02, v.z - s * 9); const U = FX.U, sh = ren.shadowMap.needsUpdate, z0 = U.uFx.value.z, sk = sky.position.clone(); ren.shadowMap.needsUpdate = false; U.uFx.value.z = 0; v.g.visible = false; const A = skyMat.uniforms.skyA, a0 = A.value; A.value = 0; sky.position.copy(rear.position); FX.hidden(hide, () => { ren.setRenderTarget(RT); ren.render(scene, rear); }); sky.position.copy(sk); A.value = a0; v.g.visible = true; U.uFx.value.z = z0; ren.shadowMap.needsUpdate = sh; for (const m of F) { m.uniforms.t.value = RT.texture; m.uniforms.on.value = 1; }
  });
  FX.listen('level', () => { for (const C of Object.values(ALL)) for (const m of [C.lamps.ml, C.lamps.mr]) { const p = FX.level < 1 ? { PLAIN: 1 } : {}; m.uniforms.on.value = 0; m.defines = p; m.needsUpdate = true; } if (FX.level < 1 && RT) { RT.dispose(); RT = null; } });
  ROAM.on('stop', () => set(null)); ROAM.on('leave', () => set(null));
  return { get on() { return !!on; }, EYE };
})();
