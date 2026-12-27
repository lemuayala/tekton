// Abre la portada en Safari de un iPhone simulado. Un intermediario agrega a la página un guion que baja solo y cuenta qué pasa.
import { execSync, spawn } from 'node:child_process'
import { createServer, request } from 'node:http'
import { statSync } from 'node:fs'
const sh = (c, ms = 240_000) => execSync(c, { encoding: 'utf8', maxBuffer: 1 << 28, timeout: ms })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const N = process.env.NOMBRE
const inject = `<script>(()=>{const say=(o)=>fetch('/__di',{method:'POST',body:JSON.stringify(o),keepalive:true}).catch(()=>{});
for(const k of ['error','warn'])((o)=>console[k]=(...a)=>{say({[k]:a.map(x=>x&&x.stack||String(x)).join(' ').slice(0,400)});o(...a)})(console[k]);
addEventListener('error',e=>say({pageerror:e.message}));addEventListener('unhandledrejection',e=>say({rechazo:String(e.reason&&e.reason.stack||e.reason).slice(0,400)}));
say({abre:navigator.userAgent.slice(20,120),gpu:!!navigator.gpu,ric:typeof requestIdleCallback,screen:[screen.width,screen.height],nota:Object.entries(localStorage)});
const s=()=>document.querySelector('#inicio');const st=()=>{const c=s()&&s().querySelector('canvas');return{stage:s()&&s().dataset.stage,canvas:c&&c.width+'x'+c.height,alto:innerHeight,cuadro:s()&&s().firstElementChild.clientHeight,y:Math.round(scrollY),t:Math.round(performance.now()/1000)}};
addEventListener('webglcontextlost',e=>say({perdido:e.statusMessage||'sin motivo',t:Math.round(performance.now()/1000),lienzo:e.target.width+'x'+e.target.height,visto:e.target.isConnected}),true);
addEventListener('error',e=>e.target!==window&&say({recurso:e.target.src||e.target.href||String(e.target)}),true);
{const o=HTMLCanvasElement.prototype.getContext;let k=0;HTMLCanvasElement.prototype.getContext=function(t,...a){const r=o.call(this,t,...a);if(/webgl|webgpu/.test(t)){k++;say({contexto:k,tipo:t,ok:!!r,t:Math.round(performance.now())});this.addEventListener('webglcontextlost',e=>say({perdidoAca:e.statusMessage||'sin motivo',cual:this.id||this.className||this.width,t:Math.round(performance.now())}));this.addEventListener('webglcontextcreationerror',e=>say({noCreo:e.statusMessage}))}return r}}
let frames=0;(function f(){frames++;requestAnimationFrame(f)})();setInterval(()=>{say({...st(),fps:Math.round(frames/3)});frames=0},3000);
const wait=setInterval(()=>{const g=st().stage;if(!s()||!(g==='live'||g==='failed'||performance.now()>90000))return;clearInterval(wait);say({listo:st()});
setTimeout(()=>{const t0=performance.now(),el=s(),end=(el.clientHeight-el.firstElementChild.clientHeight)*0.97;(function go(){const k=Math.min(1,(performance.now()-t0)/22000);scrollTo(0,end*k);if(k<1)requestAnimationFrame(go);else setTimeout(()=>{const b=document.querySelector('[aria-label="Girar a la derecha"]');b&&b.click();setTimeout(()=>b&&b.click(),2000);setTimeout(()=>say({fin:st()}),4500)},2500)})()},4000)},300)})()</script>`
let ready = false, end = false
createServer((req, res) => {
  if (req.url === '/__di') { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { console.log('PAG', b); if (b.startsWith('{"listo"')) ready = true; if (b.startsWith('{"fin"')) end = true; res.end() }); return }
  const t0 = Date.now(); res.on('close', () => { if (/chunks|\.json|texturas|wasm/.test(req.url) && Date.now() - t0 > 3000) console.log('LENTO', req.url.slice(-60), Date.now() - t0, res.writableFinished) }); const up = request({ host: 'localhost', port: 3103, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity' } }, (r) => {
    const h = { ...r.headers }; delete h['content-security-policy']
    if (!/text\/html/.test(h['content-type'] ?? '')) { res.writeHead(r.statusCode, h); return r.pipe(res) }
    let b = ''; r.setEncoding('utf8'); r.on('data', (d) => (b += d)); r.on('end', () => { delete h['content-length']; delete h['transfer-encoding']; res.writeHead(r.statusCode, h); res.end(b.replace('<head>', '<head>' + inject)) })
  })
  req.pipe(up); up.on('error', () => res.end())
}).listen(3104)
const devices = JSON.parse(sh('xcrun simctl list devices available -j')).devices
const all = Object.entries(devices).flatMap(([os, l]) => l.map((d) => ({ os, ...d }))).filter((d) => /iOS/.test(d.os) && /iPhone/.test(d.name))
const phone = all.filter((d) => /Pro Max/.test(d.name)).sort((a, b) => a.os.localeCompare(b.os)).pop()
console.log('uso', phone.os, phone.name)
sh(`xcrun simctl boot ${phone.udid} || true`); sh(`xcrun simctl bootstatus ${phone.udid} -b`)
const mem = () => sh(`ps -axo rss,comm | grep -iE 'WebContent|WebKit.GPU' | grep -v grep | sort -rn | head -4 | awk '{print int($1/1024)"MB " $NF}' | sed 's#/.*/##' || true`).trim().replace(/\n/g, ' | ')
const emit = (n, f) => { const t = sh(`base64 -i ${f}`).replace(/\s/g, ''); for (let i = 0; i < t.length; i += 6000) console.log(`@@IMG ${N}-${n} ${t.slice(i, i + 6000)}`) }
const shoot = (n) => { sh(`xcrun simctl io ${phone.udid} screenshot --type=jpeg /tmp/f.jpg && sips -Z 1300 -s formatOptions 60 /tmp/f.jpg --out /tmp/g.jpg`); emit(n, '/tmp/g.jpg') }
for (let i = 0; i < 3; i++) try { sh(`xcrun simctl openurl ${phone.udid} http://localhost:3104/`, 60_000); break } catch (e) { console.log('openurl', String(e).slice(0, 200)) }
let t = 0; while (!ready && t < 150) { await sleep(3000); t += 3; if (t % 15 === 0) console.log(t, mem()) }
shoot('0')
const rec = spawn('xcrun', ['simctl', 'io', phone.udid, 'recordVideo', '--codec=h264', '--force', '/tmp/sim.mov'], { stdio: 'inherit' })
for (let i = 0; i < 16 && !end; i++) { await sleep(3000); console.log(mem()); if (i % 3 === 0) shoot(`p${String(i).padStart(2, '0')}`) }
rec.kill('SIGINT'); await sleep(5000); shoot('z')
try { console.log('video', statSync('/tmp/sim.mov').size) } catch (e) { console.log(String(e)) }
process.exit(0)
