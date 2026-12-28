import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [exe, SP] = process.argv.slice(2), port = 9394, dir = SP + '/hlprofile3';
const p = spawn(exe, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--window-size=1280,760', '--no-first-run', '--use-angle=d3d11', '--enable-gpu', 'about:blank'], { stdio: 'ignore' });
const Z = ms => new Promise(r => setTimeout(r, ms)); let ws, id = 0; const W = new Map();
try {
  let t; for (let i = 0; i < 50 && !t; i++) { await Z(200); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch { } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { W.get(m.id)(m); W.delete(m.id); } };
  const C = (method, params = {}) => new Promise(r => { W.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const J = async x => { const r = await C('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }); return r.result.exceptionDetails ? 'ERR ' + JSON.stringify(r.result.exceptionDetails.exception?.description) : r.result.result.value; };
  const S = async n => { const r = await C('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(`${SP}/${n}.jpg`, Buffer.from(r.result.data, 'base64')); };
  await C('Page.enable'); await C('Network.enable'); await C('Network.setCacheDisabled', { cacheDisabled: true });
  await C('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
  await C('Page.navigate', { url: 'http://localhost:8137/' }); await Z(1500);
  for(let i=0;i<200;i++){ if(await J(`try{return ready===true}catch(e){return false}`)===true) break; await Z(200); }
  console.log(await J(`while(document.readyState!=='complete')await new Promise(r=>setTimeout(r,50)); while(!ready&&performance.now()<60000)await new Promise(r=>setTimeout(r,30)); const l=performance.now()|0; window.errs=[]; addEventListener('error',e=>errs.push(e.message+e.lineno)); window.TESTING=1; for(const f of ['view','selftest','paxtest','roamtest']) await new Promise(r=>{const s=document.createElement('script');s.src='tools/'+f+'.js';s.onload=r;document.body.append(s)}); $('loadGo').click(); return 'load '+l+' ready '+ready+'\\n'+''+'\\nerrors '+errs.join()`));

  console.log(await J(`return ren.info?JSON.stringify([performance.now()|0, D.gen.length, traffic?1:0]):''`));
  const SH=JSON.parse(fs.readFileSync(SP+'/'+(process.argv[4]||'oc.json'),'utf8')), only=process.argv[5]?process.argv[5].split(',').map(Number):SH.map((_,i)=>i);
  await J(`startRoam(8); $('toast').hidden=true; $('hud').hidden=true;`); let sk='';
  for(const k of only){ const [a,b,c,x,y,z,sky,fov,sim]=SH[k]; console.log(k,await J(`if('${sky}'!=='${sk}'){setSky('${sky}'); envFor(ren,'${sky}');} RM.paused=false; RM.keys={}; const p=pushOut(${a}+(${x}-(${a}))*.02,${c}+(${z}-(${c}))*.02,.4); RM.x=p.x; RM.z=p.z; RM.y=.1; gather(); for(let i=0;i<${sim||60};i++)roamFrame(1/30); RM.paused=true; HERO.g.visible=false; cam.position.set(${a},${b},${c}); cam.up.set(0,1,0); cam.lookAt(${x},${y},${z}); cam.fov=${fov||55}; cam.updateProjectionMatrix(); sky.position.copy(cam.position); look.set(${a}+(${x}-(${a}))*Math.min(1,60/Math.hypot(${x}-(${a}),${z}-(${c}))),0,${c}+(${z}-(${c}))*Math.min(1,60/Math.hypot(${x}-(${a}),${z}-(${c})))); lightFor(0,1,look); beam.intensity=0; cull(${a},${c},true); ren.shadowMap.needsUpdate=true; ren.render(scene,cam); return ren.info.render.calls+' calls '+(ren.info.render.triangles/1e6).toFixed(2)+'M tris '+traffic.near.length+' roads near '+errs.join()`)); sk=sky; await S('oc'+k); }
  await C('Browser.close');
} finally { try { ws?.close(); } catch { } p.kill(); }
