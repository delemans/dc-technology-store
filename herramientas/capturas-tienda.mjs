// herramientas/capturas-tienda.mjs — Capturas reales de la tienda en celular (videos de presentación e instructivos)
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const OUT = process.argv[2] ?? 'herramientas/salida/capturas', BASE = process.argv[3] ?? 'https://www.dctecnology.xyz'; fs.mkdirSync(OUT,{recursive:true});
const P = 9800 + Math.floor(Math.random()*90);
const c = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--hide-scrollbars',`--remote-debugging-port=${P}`,`--user-data-dir=${process.env.TEMP}/cap-${P}`,'about:blank'],{stdio:'ignore'});
const z=(m)=>new Promise(r=>setTimeout(r,m)); let l; for(let i=0;i<60;i++){try{l=await (await fetch(`http://127.0.0.1:${P}/json/list`)).json(); if(l.some(t=>t.type==='page'))break;}catch{} await z(200);}
const ws=new WebSocket(l.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}));
let n=0;const pend=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pend.get(m.id)?.(m.result??m.error);pend.delete(m.id);}});
const cdp=(method,params={})=>new Promise(r=>{const k=++n;pend.set(k,r);ws.send(JSON.stringify({id:k,method,params}));});
const ev=(e)=>cdp('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}).then(r=>r.result?.value);
await cdp('Page.enable'); const [W,H,S]=process.argv[4]==='pc'?[1366,768,1]:[390,844,2];
await cdp('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:S,mobile:W<600});
const shots=[['inicio','/?sinintro',null],['catalogo','/?sinintro#catalogo','window.scrollTo(0,330)'],['regalos','/?sinintro#regalos',`window.scrollTo(0,document.getElementById('regalos').getBoundingClientRect().top+scrollY-150)`],['ficha','/?sinintro&producto=reloj-inteligente-smartwatch-gt5-pro-en-acero-inoxidable',null],['cuenta','/?sinintro#cuenta',null]];
for(const [id,u,js] of shots){ await cdp('Page.navigate',{url:'about:blank'}); await cdp('Page.navigate',{url:BASE+u}); await z(7000); if(js){await ev(js);await z(1500);}
 const r=await cdp('Page.captureScreenshot',{format:'jpeg',quality:88}); fs.writeFileSync(`${OUT}/${id}.jpg`,Buffer.from(r.data,'base64')); }
ws.close(); c.kill(); console.log('ok');
