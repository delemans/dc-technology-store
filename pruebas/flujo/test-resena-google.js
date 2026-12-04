// 04/12/2026 · El bot pide reseña en Google tras cada entrega, solo si Config bot → resena_google tiene un enlace.
const fs = require('fs');
const path = require('path');
const ok = (c, m) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${m}`); if (!c) process.exitCode = 1; };
const flujo = JSON.parse(fs.readFileSync(path.join(__dirname, '../../n8n/flujo_bot_dctechnology.json'), 'utf8'));
const nodo = (n) => flujo.nodes.find((x) => x.name === n);
const cfg = nodo('Config bot').parameters.assignments.assignments.find((a) => a.name === 'resena_google');
ok(cfg && cfg.value === '', 'Config bot trae resena_google vacío (no se pide reseña hasta tener el enlace)');
const manual = nodo('Entrega manual').parameters.jsCode;
ok((manual.match(/\.\.\.pedirResena\(t\.cliente\)/g) ?? []).length === 2, 'entrega manual (PIN y cuentas) pide la reseña al cliente');
ok(/pedirResena\(t\.cliente\)\[0\]/.test(nodo('Mensaje de entrega').parameters.jsCode), 'entrega automática agrega la reseña al mensaje');
// La función: sin enlace no envía nada; con enlace, un mensaje al cliente
const fuente = manual.match(/const pedirResena = [\s\S]*?: \[\]; \};/)[0];
const probar = (url) => new Function('$', `${fuente}; return pedirResena('573001112233');`)(() => ({ first: () => ({ json: { resena_google: url } }) }));
ok(probar('').length === 0 && probar('no-es-enlace').length === 0, 'sin enlace válido no se envía nada');
const r = probar('https://g.page/r/abc/review');
ok(r.length === 1 && r[0].json.numero === '573001112233' && r[0].json.texto.includes('https://g.page/r/abc/review') && r[0].json.texto.includes('DC Tecnology'), 'con enlace: mensaje con el enlace y la marca');
