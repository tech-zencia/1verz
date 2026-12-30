/* Surfaces: fine detail for asphalt, footpaths, concrete and paint, and what they look like when wet.
   Loaded after city.js and before anything is built, so every copy of a road material made later has it too.
   Pictures are made in code. On low graphics (FX.level 0) all materials stay exactly as they were. */
'use strict';
const FX = {
  level: (() => { try { const v = JSON.parse(localStorage.getItem('lko-trip'))[3]; return v === undefined ? 1 : +v; } catch { return 1; } })(),
  wet: 0, rain: 0, weather: 0, scale: 1,
  U: { tAsph: { value: null }, tConc: { value: null }, tNoi: { value: null }, tRef: { value: null }, tRip: { value: null }, mRef: { value: new T3.Matrix4() }, uFx: { value: new T3.Vector4(0, 0, 0, .16) }, uRip: { value: new T3.Vector4(0, 0, 1, 0) }, uSunD: { value: new T3.Vector3(0, 1, 0) }, uSunC: { value: new T3.Color(0, 0, 0) }, uSkyT: { value: new T3.Color() }, uSkyH: { value: new T3.Color() }, uTime: { value: 0 } },
};
(() => {
  let r = 90210; const rn = () => (r = r * 16807 % 2147483647) / 2147483647, U = FX.U;                          // own random numbers: the city must not move
  const tex = (d, n, aniso) => { const t = new T3.DataTexture(d, n, n, T3.RGBAFormat, T3.UnsignedByteType); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  /* smooth noise that repeats every n points, f cells across */
  const smoothN = (n, f) => { const g = Float32Array.from({ length: f * f }, rn), o = new Float32Array(n * n); for (let y = 0; y < n; y++) { const v = y / n * f, j = v | 0, b = v - j, B1 = b * b * (3 - 2 * b), j1 = (j + 1) % f; for (let x = 0; x < n; x++) { const u = x / n * f, i = u | 0, a = u - i, A = a * a * (3 - 2 * a), i1 = (i + 1) % f; o[y * n + x] = lerp(lerp(g[j * f + i], g[j * f + i1], A), lerp(g[j1 * f + i], g[j1 * f + i1], A), B1); } } return o; };
  const fbm = (n, f, k) => { const o = new Float32Array(n * n); let a = .5, s = 0; for (let q = 0; q < k; q++, f *= 2, a *= .55) { const m = smoothN(n, f); for (let i = 0; i < o.length; i++) o[i] += m[i] * a; s += a; } for (let i = 0; i < o.length; i++) o[i] /= s; return o; };
  /* height map -> slope in red and green, colour in blue, height in alpha */
  const pack = (h, c, n, k) => { const d = new Uint8Array(n * n * 4), b = v => clamp(Math.round(v * 255), 0, 255); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, sx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], sy = h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]; d[i * 4] = b(.5 - sx * k); d[i * 4 + 1] = b(.5 - sy * k); d[i * 4 + 2] = b(c[i]); d[i * 4 + 3] = b(h[i]); } return d; };
  const discs = (h, c, n, count, r0, r1, f) => { for (let q = 0; q < count; q++) { const x = rn() * n, y = rn() * n, R = r0 + rn() * (r1 - r0), H = rn(), T = rn(), e = .75 + rn() * .5; for (let j = Math.floor(-R * 1.3); j <= R * 1.3; j++) for (let i = Math.floor(-R * 1.3); i <= R * 1.3; i++) { const d = Math.hypot(i * e, j / e) / R; if (d < 1) f(((y + j | 0) + n) % n * n + ((x + i | 0) + n) % n, d, H, T, h, c); } } };
  { const n = 512, h = new Float32Array(n * n).fill(.18), base = fbm(n, 6, 5), c = new Float32Array(n * n); for (let i = 0; i < c.length; i++) c[i] = .34 + base[i] * .2; discs(h, c, n, 7800, 2.4, 6.4, (i, d, H, T, h, c) => { const v = .3 + (.35 + .3 * H) * Math.sqrt(1 - d * d * .9); if (v > h[i]) { h[i] = v; c[i] = .36 + T * T * .42 + base[i] * .08; } }); for (let i = 0; i < h.length; i++) h[i] = h[i] * .8 + base[i] * .2; U.tAsph.value = tex(pack(h, c, n, 1.1), n, FX.level > 1 ? 8 : 4); }
  { const n = 512, a = fbm(n, 4, 7), g = fbm(n, 64, 3), h = new Float32Array(n * n), c = new Float32Array(n * n); for (let i = 0; i < h.length; i++) { h[i] = .55 + (a[i] - .5) * .5 + (g[i] - .5) * .22; c[i] = .5 + (a[i] - .5) * .5 + (g[i] - .5) * .22; } discs(h, c, n, 620, 1.2, 4.2, (i, d, H, T, h, c) => { h[i] -= (.22 + .2 * H) * (1 - d); c[i] -= .16 * (1 - d); }); U.tConc.value = tex(pack(h, c, n, 1.8), n, FX.level > 1 ? 8 : 4); }
  const NN = 256, na = fbm(NN, 5, 4), nb = fbm(NN, 9, 4), ND = new Uint8Array(NN * NN * 4); { const s = a => { const q = Array.from(a).sort((x, y) => x - y), lo = q[q.length * .02 | 0], hi = q[q.length * .98 | 0]; return a.map(v => clamp((v - lo) / (hi - lo), 0, 1)); }, A = s(na), B1 = s(nb); for (let i = 0; i < NN * NN; i++) { ND[i * 4] = A[i] * 255; ND[i * 4 + 1] = B1[i] * 255; ND[i * 4 + 2] = rn() * 255; ND[i * 4 + 3] = 255; } U.tNoi.value = tex(ND, NN, 4); }
  const look = (u, v, ch) => { u = (u - Math.floor(u)) * NN - .5; v = (v - Math.floor(v)) * NN - .5; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (x, y) => ND[((y + NN) % NN * NN + (x + NN) % NN) * 4 + ch] / 255; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); };
  /* how deep the standing water is here, 0 to 1: the same sum the shader does */
  FX.puddle = (x, z) => { if (FX.wet < .05) return 0; const t = clamp((look(x * .021, z * .021, 0) * .65 + look(x * .083, z * .083, 1) * .35 - lerp(1, .56, FX.wet)) / .08, 0, 1); return t * t * (3 - 2 * t); };

  const HEAD = `
varying vec3 vFX; uniform sampler2D tDet,tNoi,tRef,tRip; uniform mat4 mRef; uniform vec4 uFx,uRip; uniform vec3 uSunD,uSunC,uSkyT,uSkyH;
vec3 fxN=vec3(0.); vec2 fxW=vec2(0.); float fxPud=0.,fxCav=.5,fxUp=1.;
float fxPuddle(vec2 q){float n=texture2D(tNoi,q*.021).r*.65+texture2D(tNoi,q*.083).g*.35; return smoothstep(0.,.08,n-mix(1.,.56,uFx.x));}
vec3 fxSky(vec3 r){float h=clamp(r.y,0.,1.);return mix(uSkyH,uSkyT,pow(h,.55));}`;
  const wetC = (soak, pud) => `if(uFx.x>.01){fxPud=fxUp*${pud}*fxPuddle(vFX.xz);diffuseColor.rgb*=mix(1.,${soak},uFx.x*(.35+.65*fxUp));diffuseColor.rgb*=1.-.35*fxPud;
if(fxPud>0.&&uRip.w>0.){vec2 e=(vFX.xz-uRip.xy)/uRip.z; if(max(abs(e.x),abs(e.y))<.48){float t=1./256.;e+=.5;float h=texture2D(tRip,e).r;fxW=vec2(h-texture2D(tRip,e+vec2(t,0.)).r,h-texture2D(tRip,e+vec2(0.,t)).r)*2.6;}}}`;
  const FLAT = (o) => `{vec2 q=vFX.xz;
#if FXL > 1
vec4 a=texture2D(tDet,q*${o.s}),b=texture2D(tDet,vec2(q.y,-q.x)*${o.s2}+.37);
#else
vec4 a=texture2D(tDet,q*${o.s}),b=vec4(.5);
#endif
fxN.xz=((a.xy-.5)+(b.xy-.5)*.7)*${o.n};fxCav=a.a;diffuseColor.rgb*=mix(1.,(.5+a.b)*(.72+.56*b.b),${o.c});${wetC(o.soak, o.pud)}}`;
  const TRI = (o) => `{vec3 g=normalize(vNormal),w=abs((vec4(g,0.)*viewMatrix).xyz);fxUp=smoothstep(.75,.95,w.y);w=w*w*w;w/=w.x+w.y+w.z;
#if FXL > 1
vec4 a=texture2D(tDet,vFX.zy*${o.s}),b=texture2D(tDet,vFX.xz*${o.s}),c=texture2D(tDet,vFX.xy*${o.s});
#else
w=step(vec3(max(w.y,w.z),max(w.x,w.z),max(w.x,w.y)),w);vec2 e=(w.x>.5?vFX.zy:w.y>.5?vFX.xz:vFX.xy)*${o.s};vec4 a=texture2D(tDet,e),b=a,c=a;w/=max(w.x+w.y+w.z,1.);
#endif
fxN=(vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z)*${o.n};float k=a.b*w.x+b.b*w.y+c.b*w.z;fxCav=.5;diffuseColor.rgb*=mix(1.,.5+k,${o.c});${o.x || ''}${wetC(o.soak, o.pud)}}`;
  const NORM = `{vec3 n=fxN*mix(1.,mix(.55,.04,fxPud),uFx.x);n.xz+=fxW*fxPud;normal=normalize(normal+(viewMatrix*vec4(n,0.)).xyz);}`;
  const SHINE = (o) => `{vec3 V=normalize(cameraPosition-vFX),N=normalize(vec3(0.,1.,0.)+fxN*mix(1.,mix(.4,.03,fxPud),uFx.x)+vec3(fxW.x,0.,fxW.y)*fxPud);float nv=max(dot(N,V),.03),F=.02+.98*pow(1.-nv,5.);
vec3 R=reflect(-V,N);R.y=abs(R.y);float film=uFx.x*mix(1.,.45,smoothstep(.35,.75,fxCav))*${o.film},k=fxUp*max(mix(${o.dry},film*.9,uFx.x),fxPud);vec3 c=fxSky(R);
if(uFx.z>.5&&k>.02&&abs(vFX.y-uFx.w)<.4){vec4 p=mRef*vec4(vFX.x,uFx.w,vFX.z,1.);vec2 u=p.xy/p.w,j=(N.xz)*vec2(.05,.09);float l=mix(3.2,.4,fxPud);
#if FXL > 1
vec3 q=textureLod(tRef,u+j,l).rgb*.4+textureLod(tRef,u+j*1.6+vec2(0.,.012*(1.-fxPud)),l).rgb*.3+textureLod(tRef,u+j*.5-vec2(0.,.012*(1.-fxPud)),l).rgb*.3;
#else
vec3 q=textureLod(tRef,u+j,l).rgb;
#endif
c=q;}
float lit=dot(uSunC,vec3(1.)),sh=lit>.01?clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb*uSunC,vec3(1.))*.3183*max(dot(N,uSunD),.05),1e-4),0.,1.):0.;
vec3 H=normalize(V+uSunD);float rg=mix(mix(.62,.3,uFx.x),.09,fxPud),a2=rg*rg*rg*rg,dn=max(dot(N,H),0.);dn=dn*dn*(a2-1.)+1.;float hv=1.-max(dot(H,V),0.);
outgoingLight=mix(outgoingLight,c,clamp(F*k,0.,1.))+uSunC*min(a2/(3.1416*dn*dn)*(.03+.97*hv*hv*hv*hv*hv)*.3,9.)*sh*max(k,.12*fxUp);}`;

  /* wraps whatever the material already does to its shader */
  FX.skin = (m, key, o) => {
    if (m.userData.fx) return m; m.userData.fx = key; const was = m.onBeforeCompile, k0 = m.customProgramCacheKey, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
    m.customProgramCacheKey = () => (own ? k0() : 'plain') + (FX.level > 0 ? '-fx' + key + FX.level : '');
    m.onBeforeCompile = function (s, g) {
      was.call(this, s, g); if (FX.level < 1) return; for (const u of ['tNoi', 'tRef', 'tRip', 'mRef', 'uFx', 'uRip', 'uSunD', 'uSunC', 'uSkyT', 'uSkyH']) s.uniforms[u] = U[u]; s.uniforms.tDet = o.t === 'a' ? U.tAsph : U.tConc;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFX;').replace('#include <project_vertex>', '#include <project_vertex>\nvFX=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = `#define FXL ${FX.level}\n` + s.fragmentShader.replace('#include <common>', '#include <common>' + HEAD).replace('#include <alphamap_fragment>', (o.tri ? TRI(o) : FLAT(o)) + '\n#include <alphamap_fragment>').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORM).replace('#include <opaque_fragment>', SHINE(o) + '\n#include <opaque_fragment>');
    }; return m;
  };
  const A = (x) => Object.assign({ t: 'a', s: '.62', s2: '.171', n: '1.15', c: '.8', soak: '.52', pud: '1.', film: '1.', dry: '.1' }, x), C = (x) => Object.assign({ t: 'c', s: '.45', s2: '.13', n: '.9', c: '.7', soak: '.62', pud: '.8', film: '.7', dry: '.03' }, x);
  FX.skin(CM.road, 'road', A()); FX.skin(CM.mark, 'mark', A({ c: '.3', n: '.7', soak: '.75' })); FX.skin(LKDM, 'decal', A({ c: '.4' })); FX.skin(CM.gali, 'gali', A({ n: '.8' })); FX.skin(CM.sett, 'sett', C({ n: '1.', pud: '.9' }));
  FX.skin(CM.dirt, 'dirt', C({ s: '.7', n: '1.3', film: '.25', dry: '0.', pud: '.85' })); FX.skin(MAT.pave, 'pave', C({ n: '.8' })); FX.skin(MAT.kerb, 'kerb', C({ tri: 1, s: '.8', film: '.5' }));
  FX.skin(MAT.conc, 'conc', C({ tri: 1, s: '.31', n: '1.1', c: '.85', film: '.2', dry: '0.', pud: '0.', soak: '.85', x: '{float s=abs(fract(vFX.y/1.52)-.5);diffuseColor.rgb*=1.-.16*smoothstep(.488,.497,s)*(1.-w.y);diffuseColor.rgb*=1.-.22*texture2D(tNoi,vec2((vFX.x+vFX.z)*.11,vFX.y*.018)).r*(1.-w.y);}' }));
  /* vehicle paint: dust low on the body and a little unevenness; clean and glossy when it rains */
  FX.paint = m => {
    const was = m.onBeforeCompile, k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => k0() + (FX.level > 0 ? '-fx' : ''); m.onBeforeCompile = function (s, g) {
      was.call(this, s, g); if (FX.level < 1) return; s.uniforms.tConcP = U.tConc; s.uniforms.uFx = U.uFx; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFP;').replace('#include <project_vertex>', '#include <project_vertex>\nvFP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFP; uniform sampler2D tConcP; uniform vec4 uFx; float fxD=0.;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n{vec4 d=texture2D(tConcP,vec2(vFP.x+vFP.z*.7,vFP.y)*.55);fxD=smoothstep(1.05,.15,vFP.y+(d.b-.5)*.9)*(1.-.75*uFx.x);float k=step(vRM.z,.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.23,.16),fxD*.34*k);roughnessFactor=clamp(roughnessFactor+(fxD*.4+(d.b-.5)*.12)*k-uFx.x*.12*step(.3,roughnessFactor),.05,1.);}');
    }; return m;
  };
  /* far haze is already the colour you see: tell the last step of the picture (fx.js) not to tone it down again */
  T3.ShaderChunk.fog_fragment = T3.ShaderChunk.fog_fragment.replace(/#endif\s*$/, '#if defined( OPAQUE ) && ! defined( TONE_MAPPING )\n gl_FragColor.a = 1. - fogFactor;\n#endif\n#endif');
})();
