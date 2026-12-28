/* Light: a sky with clouds, daylight that comes from that sky, soft shade in corners, and walls with plaster relief and
   glass that mirrors the sky. Loaded last. Low graphics (FX.level 0) keep the plain picture.
   The skies are photographs (skies.js), turned so that their sun stands where the shadows say it is; without skies.js, and in fog and on rainy nights,
   the painted sky with drifting clouds is used. */
'use strict';
const LIGHT = { ao: 1, clouds: .5, photos: {}, pics: 1, wear: 1, tex: 1 };
(() => {
  const V3 = T3.Vector3, U = FX.U, on = () => FX.level > 0;

  /* ---------- the sky: the same colours as before, plus clouds that drift, and stars ---------- */
  const X = Object.assign(skyMat.uniforms, { cl: { value: 0 }, clT: { value: 0 }, nite: { value: 0 }, tNoi: U.tNoi, ph: { value: null }, phK: { value: 0 }, phR: { value: 0 }, phM: { value: 1 } });
  skyMat.fragmentShader = skyMat.fragmentShader.replace('void main(){', `uniform float cl,clT,nite,phK,phR,phM;uniform sampler2D tNoi,ph;
float cn(vec2 p){return texture2D(tNoi,p).r*.56+texture2D(tNoi,p*2.7+.31).g*.27+texture2D(tNoi,p*7.3+.17).r*.17;}
void main(){`).replace(/gl_FragColor=vec4\(c,skyA\);/, `
if(cl>0.&&phK<.99&&v.y>.012){vec2 p=v.xz/(v.y+.14)*.075+vec2(clT,clT*.4);vec2 w=vec2(texture2D(tNoi,p*.6).g,texture2D(tNoi,p*.6+.5).r)*.09;float n=cn(p+w),a=smoothstep(.66-cl*.34,.86-cl*.26,n);
if(a>0.){vec2 q=normalize(sd.xz+1e-4)*.012;float sh=clamp((n-cn(p+w+q))*3.2+.62-.34*a*a,0.,1.);float lum=dot(top+hor,vec3(.2,.4,.07)),g=max(dot(v,sd),0.);
vec3 lit=mix(vec3(1.),sc/max(max(sc.r,sc.g),max(sc.b,.01)),.5)*min(1.,lum*1.75),dk=mix(hor,top,.45)*.82;vec3 k=mix(dk,lit,sh)+sc*pow(g,12.)*.25*(1.-a);c=mix(c,k,a*smoothstep(.012,.2,v.y)*.92);}}
if(nite>.5&&phK<.99&&v.y>.05){vec3 q=v*170.,i=floor(q);float h=fract(sin(dot(i,vec3(12.98,78.23,37.7)))*4375.85);if(h>.9965){float r=length(fract(q)-.5);c+=vec3(.55,.6,.7)*smoothstep(.34,.0,r)*(h-.9965)*285.*smoothstep(.05,.5,v.y);}}
if(phK>0.){float s0=max(dot(v,sd),0.),s1=sin(phR),o=cos(phR);vec3 r=vec3(v.x*o-v.z*s1,v.y,v.x*s1+v.z*o);vec3 P=texture2D(ph,vec2(atan(r.z,r.x)*.1591549+.5,asin(clamp(r.y,.002,1.))*.6366198)).rgb*phM;P=mix(P,hor,exp(-max(v.y,0.)*11.)*.88)+sc*pow(s0,1400.)*2.;c=mix(c,P,phK);}
gl_FragColor=vec4(c,skyA);`);

  /* ---------- daylight: what each direction of the sky gives, as nine numbers a colour. Walls facing the sun side get warm light,
     tops get blue, undersides get light back off the ground. The old light gave every side the same white ---------- */
  const probe = new T3.LightProbe(); probe.intensity = 0; scene.add(probe);
  const N = 160, DIR = []; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) * 2 / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; DIR.push(new V3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  const basis = DIR.map(d => { const b = []; T3.SphericalHarmonics3.getBasisAt(d, b); return b; }), c = new T3.Color(), gr = new T3.Color(), GK = new T3.Color('#a3937a'), avg = new T3.Color(); let stamp = '';
  /* which photograph goes with this hour and weather; it is unpacked the first time it is wanted */
  const pick = k => !LIGHT.pics || k === 'fog' ? null : FX.rain > .5 ? SKIES[k].night > .8 ? null : 'rain' : k, photo = k => { const n = pick(k); if (!n) return null; const p = LIGHT.photos[n]; if (!p) fetchSky(n); return p && p.tex ? p : null; };
  const turnOf = p => p.az * Math.PI / 180 - Math.atan2(sunDir.z, sunDir.x);
  function fetchSky(n) {
    const s = typeof SKYPICS === 'undefined' ? null : SKYPICS[n], p = LIGHT.photos[n] = { az: s ? s.az : 0, max: s ? s.max : 1 }; if (!s) return; const im = new Image(); im.onload = () => {
      const w = 64, h = 16, k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); const a = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 4); for (let i = 0; i < d.length; i++) { const v = a[i] / 255; d[i] = (v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)) * p.max; }
      p.small = { d, w, h, turn: 0 }; const t = new T3.Texture(im); t.colorSpace = T3.SRGBColorSpace; t.wrapS = T3.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; t.needsUpdate = true; p.tex = t;
    }; im.src = s.src;
  }
  const photoAt = (p, d, o) => { const r = Math.atan2(d.z, d.x) + p.turn, u = r / 6.283185 + .5, v = Math.asin(clamp(d.y, 0, 1)) / Math.PI * 2, i = Math.floor((u - Math.floor(u)) * p.w) % p.w, j = Math.min(p.h - 1, Math.floor((1 - v) * p.h)), q = (j * p.w + i) * 4; return o.setRGB(p.d[q], p.d[q + 1], p.d[q + 2]); };
  function daylight(top, hor, sc, k) {
    const ph = photo(k), sh = probe.sh.coefficients, sky3 = (d, o) => { if (ph) { ph.small.turn = turnOf(ph); return photoAt(ph.small, d, o); } o.copy(hor).lerp(top, Math.pow(d.y, .55)); const g = Math.pow(Math.max(0, d.dot(sunDir)), 6) * .5; o.r += sc.r * g; o.g += sc.g * g; o.b += sc.b * g; return o; };
    avg.setRGB(0, 0, 0); let n = 0; for (const d of DIR) if (d.y > 0) { sky3(d, c); avg.r += c.r * d.y; avg.g += c.g * d.y; avg.b += c.b * d.y; n += d.y; } avg.multiplyScalar(1 / n);
    const L = Math.max(.001, avg.r * .3 + avg.g * .59 + avg.b * .11), s = Math.max(0, sunDir.y) * (1 - FX.rain * .8) * (1 - SKY.night) * 1.1; gr.copy(GK).multiply(avg); gr.r += GK.r * sc.r * s * L; gr.g += GK.g * sc.g * s * L; gr.b += GK.b * sc.b * s * L; gr.multiplyScalar(.95);
    sh.forEach(q => q.set(0, 0, 0)); let sum = 0; DIR.forEach((d, i) => { if (d.y > 0) sky3(d, c); else c.copy(gr); const l = c.r * .3 + c.g * .59 + c.b * .11; c.r = lerp(l, c.r, .42); c.g = lerp(l, c.g, .42); c.b = lerp(l, c.b, .42); sum += l; for (let j = 0; j < 9; j++) { sh[j].x += c.r * basis[i][j]; sh[j].y += c.g * basis[i][j]; sh[j].z += c.b * basis[i][j]; } });
    const k9 = .66 * 4 / sum; sh.forEach(q => q.multiplyScalar(k9));                 // as bright overall as the old even light
  }

  /* ---------- reflections on paint and metal follow the sky and the weather ---------- */
  const env0 = envFor, made = {}, wx = () => (FX.rain > .5 ? 'r' : 'd') + (on() ? 1 : 0) + (photo(ENV.key) ? 'p' : '');
  envFor = (r, key) => { if (ENV.out[key]) { const w = (FX.rain > .5 ? 'r' : 'd') + (on() ? 1 : 0) + (photo(key) ? 'p' : ''); if (made[key] !== w) { ENV.out[key].dispose(); delete ENV.out[key]; made[key] = w; } } else made[key] = (FX.rain > .5 ? 'r' : 'd') + (on() ? 1 : 0) + (photo(key) ? 'p' : ''); env0(r, key); };

  /* after a change of graphics level every material that has its own shader lines is set up afresh; otherwise it would keep the settings of the level before */
  FX.listen('level', () => { const seen = new Set(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (!seen.has(m) && Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) { seen.add(m); const p = ren.properties.get(m); if (p && p.programs) p.programs.clear(); m.needsUpdate = true; } }); });
  const keyOf = () => Object.keys(SKIES).find(k => SKIES[k] === SKY), light0 = lightFor; let lastWx = '';
  lightFor = (u, lit, f) => {
    light0(u, lit, f); WY.value = typeof RM !== 'undefined' && RM.on && RM.y < 3 ? RM.y : 0; const k = keyOf(), ph = on() ? photo(k) : null, dry = 1 - FX.rain; X.clT.value = FX.t * .00035; X.nite.value = on() && dry > .5 && SKY.night > .8 ? 1 : 0; X.cl.value = on() && SKY !== SKIES.fog ? lerp(1.15, LIGHT.clouds, dry) : 0; X.phK.value = ph ? Math.abs(1 - 2 * FX.rain) : 0; if (ph) { X.ph.value = ph.tex; X.phR.value = turnOf(ph); X.phM.value = ph.max * (FX.rain > .5 ? lerp(1, .09, SKY.night) : 1); }
    if (!on()) { probe.intensity = 0; return; }
    const st = k + FX.rain.toFixed(1) + (ph ? pick(k) : ''); if (st !== stamp) { stamp = st; daylight(X.top.value, X.hor.value, X.sc.value, k); }
    probe.intensity = hemi.intensity * (1 - u); hemi.intensity *= u;
    if (u < .5 && (FX.rain < .02 || FX.rain > .98) && ENV.key) { const w = k + wx(); if (w !== lastWx) { lastWx = w; if (ENV.key === k) envFor(ren, k); } }
  };

  /* ---------- soft shade where things meet: under vehicles, kerbs and eaves, in doorways ---------- */
  const A = { d: { value: null }, iP: { value: new T3.Matrix4() }, P: { value: new T3.Matrix4() }, px: { value: new T3.Vector2() }, sc: { value: 1 } };
  const AO = n => FX.quad(A, `uniform sampler2D d;uniform mat4 iP,P;uniform vec2 px;uniform float sc;
    vec3 at(vec2 q){vec4 p=iP*vec4(vec3(q,textureLod(d,q,0.).r)*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec3 p=at(u);if(p.z<-140.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
    vec3 r=at(u+vec2(px.x,0.))-p,l=p-at(u-vec2(px.x,0.)),t=at(u+vec2(0.,px.y))-p,b=p-at(u-vec2(0.,px.y));
    vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));float R=mix(.75,2.6,smoothstep(4.,60.,-p.z)),k=min(R*sc/-p.z,.16),j=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))),s=0.;
    for(int i=0;i<${n};i++){float f=(float(i)+.5+j*.5)/${n}.,a=float(i)*2.4+j*6.283;vec3 v=at(u+vec2(cos(a),sin(a)*1.78)*k*f*f)-p;float D=dot(v,v);s+=max(dot(v,N)-.012*-p.z*.12-.02,0.)/(D+.02)*sqrt(D+.02)*smoothstep(R*R*1.6,R*R*.3,D);}
    float a=1.-clamp(s*${(2.5 / n).toFixed(4)},0.,.86);gl_FragColor=vec4(mix(a,1.,smoothstep(90.,140.,-p.z)),-p.z,0.,1.);}`),
    BL = FX.quad({ t: { value: null }, px: { value: new T3.Vector2() } }, `uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,u).rg;float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=textureLod(t,u+(vec2(float(x),float(y))+.5)*px,0.).rg;float k=max(0.,1.-abs(q.g-c.g)/(.06*c.g+.05))+1e-4;s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
  const mats = {}; let ta = null, tb = null;
  FX.ao = () => on() && LIGHT.ao > 0;
  FX.shade = main => {
    const w = main.width >> 1, h = main.height >> 1, n = FX.level > 1 ? 14 : 8; if (!ta || ta.width !== w || ta.height !== h) { for (const t of [ta, tb]) if (t) t.dispose(); ta = FX.target(w, h); tb = FX.target(w, h); ta.texture.minFilter = ta.texture.magFilter = T3.NearestFilter; }
    A.d.value = main.depthTexture; A.P.value.copy(cam.projectionMatrix); A.iP.value.copy(cam.projectionMatrixInverse); A.px.value.set(1 / main.width, 1 / main.height); A.sc.value = cam.projectionMatrix.elements[0] * .5; FX.pass(mats[n] || (mats[n] = AO(n)), ta); BL.uniforms.t.value = ta.texture; BL.uniforms.px.value.set(1 / w, 1 / h); FX.pass(BL, tb); return tb.texture;
  };

  /* ---------- walls: plaster you can see the trowel in, and window glass that mirrors the sky ---------- */
  /* weather on walls: streaks where rain runs down, damp patches, and dirt splashed up from the street */
  const WY = { value: 0 }, WEATHER = k => `{float wl=1.-step(max(w.x,w.z),w.y),s1=texture2D(tNo,vec2(e.x*.23,e.y*.05)).r,s2=texture2D(tNo,vec2(e.x*.9+.3,e.y*.12)).g,dm=smoothstep(.55,.85,texture2D(tNo,e*.021+.17).g),sk=smoothstep(.52,.88,s1*.6+s2*.4)*wl,lo=(1.-smoothstep(.1,1.7,vLW.y-lwY))*wl,W=(1.-lwG)*${k};diffuseColor.rgb*=1.-W*(.3*sk*(.45+.55*dm)+.16*dm);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.6,.54,.45),W*lo*(.4+.45*s2));}`;
  /* photographs on walls: plaster, old peeling paint, and brick showing where the plaster has come off */
  const WALLPIC = k => `{float sw=1.-step(max(w.x,w.z),w.y),K=(1.-lwG)*sw;vec2 q=e*.5,q2=vec2(.8*e.x-.6*e.y,.6*e.x+.8*e.y)*.37+.4;float pe=smoothstep(.5,.66,texture2D(tNo,e*.0037+.6).r)*${k > 1 ? '1.' : '0.'},t1=texture2D(spWc,q).r,t2=texture2D(spWc,q2).g;diffuseColor.rgb*=mix(1.,mix(4.*t1*t1,4.*t2*t2,pe),K*.9);vec2 b2=(texture2D(spWn,q).xy-.5)*.8*K;
${k > 1 ? `float sL=dot(diffuseColor.rgb,vec3(.3,.59,.11)),bm=smoothstep(.85,.88,texture2D(tNo,e*.0045+.31).b+(t2-.5)*.3+.07*(1.-smoothstep(.5,4.,vLW.y-lwY)))*step(diffuseColor.r,diffuseColor.g*1.45)*K*spOn*smoothstep(.12,.22,sL);vec3 bk=texture2D(spKc,e).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,bk*bk*1.25,bm);b2=mix(b2,(texture2D(spKn,e).xy-.5)*1.6,bm);` : ''}vec3 d2=w.x>w.z?vec3(0.,b2.y,b2.x):vec3(b2.x,b2.y,0.);normal=normalize(normal+(viewMatrix*vec4(d2,0.)).xyz);}`;
  LIGHT.wall = (m, key, glass, bump, dirt, pic) => {
    if (!m || m.userData.wall) return; m.userData.wall = 1; const was = m.onBeforeCompile, k0 = m.customProgramCacheKey, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
    m.customProgramCacheKey = () => (own ? k0() : 'plain') + (on() ? '-lw' + key + FX.level + (pic && pix() ? 'sp' : '') : '');
    m.onBeforeCompile = function (s, g) {
      was.call(this, s, g); if (!on()) return; for (const u of ['uSkyT', 'uSkyH', 'uSunD', 'uSunC', 'uFx']) s.uniforms[u] = U[u]; s.uniforms.tPl = U.tConc; s.uniforms.tNo = U.tNoi; s.uniforms.lwY = WY; const sp = pic && pix() ? pic : 0, spH = sp ? spUse(s, sp > 1 ? ['spWc', 'spWn', 'spKc', 'spKn'] : ['spWc', 'spWn']) : '';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;').replace('#include <project_vertex>', '#include <project_vertex>\nvLW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;uniform sampler2D tPl,tNo;uniform vec3 uSkyT,uSkyH,uSunD,uSunC;uniform vec4 uFx;uniform float lwY;float lwG=0.;' + spH)
        .replace('#include <map_fragment>', '#include <map_fragment>' + (glass ? '\n{vec3 q=diffuseColor.rgb;lwG=smoothstep(1.3,1.6,q.b/max(q.r,.002))*(1.-smoothstep(.22,.32,q.b));}' : ''))
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 n=(vec4(normal,0.)*viewMatrix).xyz,w=abs(n);vec2 e=w.y>max(w.x,w.z)?vLW.xz:w.x>w.z?vLW.zy:vLW.xy;vec4 a=texture2D(tPl,e*.42);vec2 b=(a.xy-.5)*${bump}*(1.-lwG);vec3 d=w.y>max(w.x,w.z)?vec3(b.x,0.,b.y):w.x>w.z?vec3(0.,b.y,b.x):vec3(b.x,b.y,0.);normal=normalize(normal+(viewMatrix*vec4(d,0.)).xyz);diffuseColor.rgb*=mix(1.,.62+a.b*.76,(1.-lwG)*.8);${sp ? WALLPIC(sp) : ''}${dirt ? WEATHER(dirt) : ''}}`)
        .replace('#include <opaque_fragment>', (glass ? `if(lwG>.02){vec3 V=normalize(vLW-cameraPosition),n=(vec4(normal,0.)*viewMatrix).xyz;if(dot(n,V)>0.)n=-n;vec2 e=floor(vec2(abs(n.x)>abs(n.z)?vLW.z:vLW.x,vLW.y)*vec2(.8,.6));n=normalize(n+(texture2D(tNo,e*.137).rgb-.5)*vec3(.09,.05,.09)+(texture2D(tNo,vLW.xy*.31+vLW.zz*.31).rgb-.5)*.025);
vec3 r=reflect(V,n);float F=.1+.9*pow(1.-max(dot(-V,n),0.),4.);vec3 k=mix(uSkyH,uSkyT,pow(clamp(r.y,0.,1.),.55));float az=atan(r.z,r.x),line=.05+.3*texture2D(tNo,vec2(floor(az*9.)*.113,.3)).r;k=mix(uSkyH*vec3(.34,.31,.28),k,smoothstep(line-.012,line+.012,r.y));k+=uSunC*pow(max(dot(r,uSunD),0.),700.)*2.;outgoingLight=mix(outgoingLight,k,lwG*clamp(F*1.25,0.,.92));}` : '') + '\n#include <opaque_fragment>');
    };
  };
  /* photographs of tar, pavers, plaster and brick (streetpics.js) laid over the drawn surfaces; they are unpacked the first time they are wanted */
  const pix = () => on() && LIGHT.tex && typeof STPICS !== 'undefined', SPU = { on: { value: 0 } }, SPN = { spRc: 'roadC', spRn: 'roadN', spBc: 'brokC', spBn: 'brokN', spPc: 'paveC', spPn: 'paveN', spWc: 'wallC', spWn: 'wallN', spKc: 'brickC', spKn: 'brickN' }; let spAsked = 0;
  for (const k in SPN) { const t = new T3.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; SPU[SPN[k]] = { value: t }; }
  const spUse = (s, names) => { if (!spAsked) { spAsked = 1; let left = 0; for (const k in STPICS) if (SPU[k]) { left++; const im = new Image(); im.onload = () => { const t = new T3.Texture(im); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; SPU[k].value = t; if (!--left) SPU.on.value = 1; }; im.src = STPICS[k]; } } for (const n of names) s.uniforms[n] = SPU[SPN[n]]; s.uniforms.spOn = SPU.on; return 'uniform sampler2D ' + names.join(',') + ';uniform float spOn;'; };
  const SPG = { road: ['spRc', 'spRn', 'spBc', 'spBn'], gali: ['spBc', 'spBn'], pave: ['spPc', 'spPn', 'spWc'] }, PIC = {
    road: `{float m2=smoothstep(.3,.7,rwN(p*.17+9.)),br=smoothstep(.56,.72,big)*.8;vec2 q=p*.24;diffuseColor.rgb*=mix(mix(spD(spRc,q),spD(spRc,spR(q)),m2),spD(spBc,p*.4),br);fxN.xz+=(mix(mix(texture2D(spRn,q).xy,texture2D(spRn,spR(q)).xy,m2),texture2D(spBn,p*.4).xy,br)-.5)*1.1;}`,
    gali: `{float m2=smoothstep(.3,.7,rwN(p*.17+9.));vec2 q=p*.4;diffuseColor.rgb*=mix(vec3(1.),mix(spD(spBc,q),spD(spBc,spR(q)),m2),.85);fxN.xz+=(mix(texture2D(spBn,q).xy,texture2D(spBn,spR(q)).xy,m2)-.5)*1.1;}`,
    pave: `{float r0=step(.75,fract(vMapUv.y))*spOn,t1=texture2D(spWc,p*.45).r;vec2 q=p*.55;vec3 c=texture2D(spPc,q).rgb;diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,4.*t1*t1,.8),c*c*1.5,r0);fxN.xz+=(texture2D(spPn,q).xy-.5)*1.2*r0;}` };
  /* wear on roads and pavements: cracks, squares of newer tar, dust, manhole covers. o: crack, patch, dust, hole (each 0 to 1) */
  const RW = `float rwH(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.98,78.23)))*4375.85);}float rwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rwH(i),rwH(i+vec2(1,0)),f.x),mix(rwH(i+vec2(0,1)),rwH(i+vec2(1,1)),f.x),f.y);}float rwF(vec2 p,float k){return 1.-smoothstep(.25,.9,max(fwidth(p.x),fwidth(p.y))*k);}vec3 spD(sampler2D t,vec2 q){vec3 s=texture2D(t,q).rgb;return 4.*s*s;}vec2 spR(vec2 q){return vec2(.8*q.x-.6*q.y,.6*q.x+.8*q.y)*.73+.37;}`;
  const WEAR = (o, ph) => `{vec2 p=vFX.xz;float f1=rwF(p,.3),big=rwN(p*.06+3.);diffuseColor.rgb*=mix(1.,.8+.38*rwN(p*.11+5.),${o.dust});${ph ? PIC[ph] : ''}
float ck=(1.-smoothstep(0.,.034,abs(rwN(p*.55)+.35*rwN(p*1.9)-.68)))*smoothstep(.36,.6,big)*f1*${o.crack};
vec2 g=floor(p/7.),l=fract(p/7.),sz=vec2(.12+.25*rwH(g+7.3),.1+.3*rwH(g+13.1)),q=abs(l-.5)-sz;float pt=step(.66,rwH(g))*(1.-smoothstep(-.012,0.,max(q.x,q.y)))*${o.patch};diffuseColor.rgb*=mix(1.,mix(.74,1.2,rwH(g+3.7)),pt*.8);
float du=smoothstep(.48,.8,rwN(p*.045+11.)*.7+rwN(p*.4)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.39,.32),du*.34*${o.dust});diffuseColor.rgb*=1.-${o.stain || '0.'}*(.3*du+.22*smoothstep(.5,.75,rwN(p*.9+2.)));{float ol=smoothstep(.74,.84,rwN(p*.8+31.)*.75+rwN(p*3.1)*.25)*${o.patch};diffuseColor.rgb*=1.-.26*ol;}diffuseColor.rgb*=1.-${ph ? '.22' : '.7'}*ck;${ph ? '' : 'fxN.xz+=vec2(ck*.5);'}
${o.hole ? `vec2 g2=floor(p/23.),l2=(fract(p/23.)-.5)*23.-(vec2(rwH(g2),rwH(g2+5.))-.5)*14.;float r=length(l2);if(rwH(g2+9.)>.7&&r<.5){float m=1.-smoothstep(.35,.37,r),t=step(.5,fract(l2.x*8.))*step(.5,fract(l2.y*8.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.08,.075)*(.75+.6*t*rwF(p,8.)),m);diffuseColor.rgb*=1.-.45*(smoothstep(.35,.38,r)-smoothstep(.4,.46,r));}` : ''}}`;
  LIGHT.ground = (m, key, o) => {
    if (!m || m.userData.wear) return; m.userData.wear = 1; const was = m.onBeforeCompile, k0 = m.customProgramCacheKey, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
    m.customProgramCacheKey = () => (own ? k0() : 'plain') + (on() && LIGHT.wear ? '-wr' + key + (pix() ? 'sp' : '') : ''); m.onBeforeCompile = function (s, g) { was.call(this, s, g); if (!on() || !LIGHT.wear || s.fragmentShader.indexOf('vFX') < 0) return; const ph = pix() && SPG[key] ? key : ''; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (ph ? spUse(s, SPG[ph]) : '') + RW).replace('#include <alphamap_fragment>', WEAR(o, ph) + '\n#include <alphamap_fragment>'); }; m.needsUpdate = true;
  };
  LIGHT.ground(CM.road, 'road', { crack: '1.', patch: '1.', dust: '1.', hole: 1 }); LIGHT.ground(CM.gali, 'gali', { crack: '1.', patch: '.6', dust: '.8' }); LIGHT.ground(MAT.pave, 'pave', { crack: '1.', patch: '0.', dust: '.5', stain: '1.' });
  const lkM = lkMaterials; lkMaterials = () => { lkM(); LIGHT.wall(MAT.facade, 'wall', 1, '.95', '1.', 2); LIGHT.wall(MAT.shop, 'shop', 0, '.6', '.5'); };

  /* the monuments share one kind of material; give them the same relief once they are all built */
  const env1 = envFor; let done = false; envFor = (r, k) => { env1(r, k); if (done) return; done = true; const set = new Set(); surface.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') && m.customProgramCacheKey() === 'landmark') set.add(m); }); set.forEach(m => { LIGHT.wall(m, 'mon', 0, '.7', '.4', 1); m.needsUpdate = true; }); };
})();
