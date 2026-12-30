/* Water on the road: a small ripple simulation round the player (a height field, stepped on the graphics card) pushed by
   wheels, feet and raindrops, and a mirror picture of the street for the wet asphalt to reflect. surface.js draws with both. */
'use strict';
(() => {
  const U = FX.U, N = 256, SIZE = 20, NS = 12;
  /* ---------- ripples: red = height, green = height one step ago ---------- */
  const mk = () => FX.target(N, N, { minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, wrapS: T3.ClampToEdgeWrapping, wrapT: T3.ClampToEdgeWrapping }); let A = null, B1 = null, ox = 0, oz = 0, acc = 0, tick = 0;
  const src = Array.from({ length: NS }, () => new T3.Vector4()), STEP = FX.quad({ t: { value: null }, mv: { value: new T3.Vector2() }, s: { value: src }, rain: { value: 0 }, k: { value: 0 } }, `uniform sampler2D t;uniform vec2 mv;uniform vec4 s[${NS}];uniform float rain,k;
    float rnd(vec2 p){p=fract(p*vec2(.1031,.1030)+k*.0713);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
    void main(){float e=1./${N}.;vec2 q=u+mv;vec2 h=texture2D(t,q).rg;float a=texture2D(t,q+vec2(e,0.)).r+texture2D(t,q-vec2(e,0.)).r+texture2D(t,q+vec2(0.,e)).r+texture2D(t,q-vec2(0.,e)).r;
    float n=(2.*h.r-h.g+.36*(a-4.*h.r))*.975;for(int i=0;i<${NS};i++){vec2 d=(u-s[i].xy)/s[i].z;float l=dot(d,d);if(l<4.)n-=s[i].w*exp(-l*2.)*(1.-l*.5);}
    vec2 c=floor(u*${N}./3.);if(rain>0.&&rnd(c)>1.-.0011*rain){vec2 f=fract(u*${N}./3.)-.5;n-=.34*exp(-dot(f,f)*9.);}
    vec2 b=abs(u-.5);n*=1.-smoothstep(.42,.5,max(b.x,b.y))*.3;if(any(greaterThan(abs(q-.5),vec2(.5))))h=vec2(n=0.);gl_FragColor=vec4(clamp(n,-2.,2.),h.r,0.,1.);}`);
  let ns = 0; const push = (x, z, r, w) => { if (ns >= NS) return; const a = (x - ox) / SIZE + .5, b = (z - oz) / SIZE + .5; if (a < 0 || a > 1 || b < 0 || b > 1) return; src[ns++].set(a, b, r / SIZE, w); };
  FX.poke = push; const wheels = (x, z, yaw, k, v) => { const s = VEHICLES[k], c = Math.cos(yaw), q = Math.sin(yaw), a = Math.min(.5, Math.abs(v) * .055); if (a < .02) return; for (const [f, w] of [s.front, s.rear]) for (const t of w ? [-w, w] : [0]) push(x + c * f - q * t, z + q * f + c * t, k === 'bike' ? .13 : .2, a); };
  function ripples(roam) {
    if (!roam || FX.wet < .1) { U.uRip.value.w = 0; return; } if (!A) { A = mk(); B1 = mk(); for (const t of [A, B1]) { ren.setRenderTarget(t); ren.setClearColor(0, 0); ren.clear(); } }
    const g = SIZE / N; acc = Math.min(acc + FX.real * FX.scale * 60, 2.2); if (acc < 1) { U.uRip.value.w = 1; return; } while (acc >= 1) {
      acc--; const nx = Math.round(RM.x / g) * g, nz = Math.round(RM.z / g) * g, mx = nx - ox, mz = nz - oz; ox = nx; oz = nz; ns = 0;
      if (RM.veh) wheels(RM.veh.x, RM.veh.z, RM.veh.yaw, RM.veh.kind, RM.veh.v); else if (RM.speed > .3 && !(tick % 9)) push(RM.x, RM.z, .16, .3); for (const K2 of traffic.kinds) for (const c of K2.a) if (c.r && ns < NS - 3 && Math.abs(c.x - ox) < 10 && Math.abs(c.z - oz) < 10) wheels(c.x, c.z, c.yaw, K2.k, c.v); for (let i = ns; i < NS; i++) src[i].set(9, 9, 1, 0);
      const M = STEP.uniforms; M.t.value = A.texture; M.mv.value.set(mx / SIZE, mz / SIZE); M.rain.value = FX.rain; M.k.value = tick++ % 997; FX.pass(STEP, B1); [A, B1] = [B1, A];
    } U.tRip.value = A.texture; U.uRip.value.set(ox, oz, SIZE, 1);
  }

  /* ---------- mirror picture: the street upside down below the road, small and blurred, without the ground and far things ---------- */
  const rc = new T3.PerspectiveCamera(), up = new T3.Vector3(), dir = new T3.Vector3(), pl = new T3.Plane(), cp = new T3.Vector4(), q = new T3.Vector4(), bias = new T3.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); let RT = null, rw = 0, hide = [], hideFor = null, odd = 0, seen = 0;
  const FLATS = new Set([CM.ground, CM.grass, CM.dirt, CM.road, CM.mark, CM.sett, CM.gali, CM.water, LKDM, MAT.pave, MAT.kerb, MAT.pool]), ground = m => FLATS.has(m.material) || m.material.userData && m.material.userData.fx && m.material.userData.fx !== 'conc';
  const cull0 = cull; cull = (x, z, f) => { const a = cullX, b = cullZ; cull0(x, z, f); if (f || a !== cullX || b !== cullZ) hideFor = null; };
  FX.far = (R, x, z) => { const o = []; for (const c of cells) if (c.m.visible && (ground(c.m) || Math.hypot(c.x - x, c.z - z) - c.r > R)) o.push(c.m); return o; };
  FX.hidden = (list, f) => { const on = []; for (const m of list) if (m.visible) { m.visible = false; on.push(m); } f(); for (const m of on) m.visible = true; };
  function mirror(roam) {
    const h = U.uFx.value.w, on = roam && FX.wet > .1 && Math.abs(RM.y - .16) < .6 && cam.position.y > .3; U.uFx.value.z = on && seen ? 1 : 0; if (!on) { seen = 0; return; } if (seen && FX.level < 2 && (odd = (odd + 1) % 3)) return;
    const w = Math.round(ren.domElement.width / (FX.level > 1 ? 2 : 4)); if (!RT || rw !== w) { RT && RT.dispose(); rw = w; RT = FX.target(w, Math.round(w * ren.domElement.height / ren.domElement.width), { depthBuffer: true, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }); }
    if (!hideFor) hideFor = FX.far(FX.level > 1 ? 260 : 85, cam.position.x, cam.position.z);
    cam.updateMatrixWorld(); cam.getWorldDirection(dir); rc.position.set(cam.position.x, 2 * h - cam.position.y, cam.position.z); up.set(0, 1, 0).applyQuaternion(cam.quaternion); rc.up.set(up.x, -up.y, up.z); rc.lookAt(rc.position.x + dir.x, rc.position.y - dir.y, rc.position.z + dir.z); rc.near = cam.near; rc.far = cam.far; rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix);
    U.mRef.value.copy(bias).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), dir.set(0, h + .03, 0)).applyMatrix4(rc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = rc.projectionMatrix.elements; q.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    const sh = ren.shadowMap.needsUpdate, z = U.uFx.value.z; ren.shadowMap.needsUpdate = false; U.uFx.value.z = 0; U.tRef.value = null; FX.hidden(hideFor, () => { ren.setRenderTarget(RT); ren.render(scene, rc); }); ren.shadowMap.needsUpdate = sh; U.tRef.value = RT.texture; U.uFx.value.z = 1; seen = 1;
  }
  FX.H.pre.push(ripples, mirror);
})();
