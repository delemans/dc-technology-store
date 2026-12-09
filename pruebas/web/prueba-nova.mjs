// 01/12/2026 · Renovación visual (nova.js / nova.css): vitrina con precios reales, abre la ficha, sin desborde, buscador con
// productos disponibles y sin nada que no haya hoy; respeta «reducir movimiento».
import { spawn } from 'node:child_process';
const BASE = process.argv[2] ?? 'http://localhost:5599';
const PUERTO = 9800 + Math.floor(Math.random() * 90);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--disable-extensions', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${process.env.TEMP}/pnova-${PUERTO}`, 'about:blank'], { stdio: 'ignore' });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
let l; for (let i = 0; i < 60; i++) { try { l = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json(); if (l.some((t) => t.type === 'page')) break; } catch {} await esperar(200); }
const ws = new WebSocket(l.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(); const errs = [];
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result ?? m.error); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); });
const enviar = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (e) => (await enviar('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
const ok = (c, m) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${m}`); if (!c) process.exitCode = 1; };
await enviar('Page.enable'); await enviar('Runtime.enable');
for (const [w, h, movil] of [[360, 780, true], [390, 844, true], [1366, 768, false]]) {
    await enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: movil });
    await enviar('Page.navigate', { url: 'about:blank' }); await enviar('Page.navigate', { url: `${BASE}/?sinintro` });
    for (let i = 0; i < 80 && !(await ev("document.querySelectorAll('.nova-pieza').length")); i++) await esperar(150);
    await esperar(1200);
    ok(await ev("document.querySelectorAll('.nova-pieza').length >= 3"), `${w}px: la vitrina de la portada muestra productos`);
    ok(await ev("document.documentElement.scrollWidth <= innerWidth + 1"), `${w}px: sin desborde horizontal`);
    ok(await ev("[...document.querySelectorAll('.nova-pieza')].every((b) => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; })"), `${w}px: piezas fáciles de tocar`);
    ok(await ev(`(() => { const t = window.DCTienda.productos(); return [...document.querySelectorAll('.nova-pieza')].every((b) => { const n = b.querySelector('.nova-pieza__precio').textContent.replace(/[^0-9]/g, ''); return t.some((p) => !p.oculto && !p.agotado && String(Math.min(...p.variantes.map((v) => Number(v.precio)).filter((x) => x > 0))) === n); }); })()`), `${w}px: precios iguales a los de la tienda y solo disponibles`);
}
ok(await ev("/^Busca .+…$/.test(document.getElementById('searchInput').placeholder) && !/Netflix|Roblox|pines/i.test(document.getElementById('searchInput').placeholder) || window.DCTienda.productos().some((p) => !p.oculto && !p.agotado && /Netflix|Roblox/i.test(p.nombre))"), 'el buscador sugiere solo lo que hay');
await ev("document.querySelector('.nova-pieza').click()"); await esperar(900);
ok(await ev("!!window.DCTienda.productoActual()"), 'tocar una pieza abre la ficha del producto');
await enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await enviar('Page.navigate', { url: `${BASE}/?sinintro&quieto` }); await esperar(3500);
ok(await ev("getComputedStyle(document.querySelector('.hero-dc'), '::before').animationName === 'none'"), 'con «reducir movimiento» la portada queda quieta');
ok(errs.length === 0, `sin errores de JavaScript${errs.length ? `: ${errs[0].slice(0, 160)}` : ''}`);
ws.close(); chrome.kill(); process.exit(process.exitCode ?? 0);
