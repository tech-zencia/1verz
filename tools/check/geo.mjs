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
  await C('Page.navigate', { url: 'http://localhost:8137/'+(process.argv[4]||'') }); await Z(1500);
  for(let i=0;i<200;i++){ if(await J(`try{return ready===true}catch(e){return false}`)===true) break; await Z(200); }
  console.log(await J(`while(document.readyState!=='complete')await new Promise(r=>setTimeout(r,50)); while(!ready&&performance.now()<60000)await new Promise(r=>setTimeout(r,30)); const l=performance.now()|0; window.errs=[]; addEventListener('error',e=>errs.push(e.message+e.lineno)); window.TESTING=1; for(const f of ['view','selftest','paxtest','roamtest']) await new Promise(r=>{const s=document.createElement('script');s.src='tools/'+f+'.js';s.onload=r;document.body.append(s)}); $('loadGo').click(); return 'load '+l+' ready '+ready+'\\n'+''+'\\nerrors '+errs.join()`));

  const out=await J(`const R={}; let n=0; surface.updateMatrixWorld(true); surface.traverse(m=>{ if(!m.isMesh||!m.geometry||!m.geometry.attributes.position||m.isInstancedMesh||m.isSkinnedMesh)return; const g=m.geometry; if(m.parent!==surface)return; const p=g.attributes.position.array,c=g.attributes.color&&g.attributes.color.array,u=g.attributes.uv&&g.attributes.uv.array; for(let i=0;i<p.length/3;i++){ const x=p[i*3],y=p[i*3+1],z=p[i*3+2]; const k=Math.floor(x/60)+','+Math.floor(z/60); let h=Math.round(x*50)*31+Math.round(y*50)*17+Math.round(z*50)*13; if(c)h+=Math.round(c[i*3]*200)*7+Math.round(c[i*3+1]*200)*3; if(u)h+=Math.round(u[i*2]*300)*5+Math.round(u[i*2+1]*300)*11; h=Math.imul(h|0,2654435761|0)>>>8; const q=R[k]||(R[k]=[0,0]); q[0]=(q[0]+h)%9007199254740881; q[1]++; } }); return JSON.stringify(R)`);
  fs.writeFileSync(SP+'/geo_'+(process.argv[4]?'old':'new')+'.json',out); console.log(out.length);
  await C('Browser.close');
} finally { try { ws?.close(); } catch { } p.kill(); }
