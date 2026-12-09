// herramientas/borrar-estados.mjs — Borra estados publicados por el bot (09/12/2026, pedido del director: salían
// repetidos y desde el celular no se podían borrar). Requiere el parche local de Evolution «PARCHE DC: borrar estados»
// (whatsapp.baileys.service.ts → deleteMessage con statusJidList) y Evolution reiniciado.
//
//   node --use-system-ca herramientas/borrar-estados.mjs            → muestra los estados de las últimas 24 h (no borra)
//   node --use-system-ca herramientas/borrar-estados.mjs --todos    → borra TODOS los de las últimas 24 h
//   node --use-system-ca herramientas/borrar-estados.mjs --dejar-ultimo → borra todos menos la última publicación
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { cargarEntorno, requerir } = require('./entorno.js');
const env = cargarEntorno(); requerir(env, ['EVOLUTION_URL', 'EVOLUTION_API_KEY', 'EVOLUTION_INSTANCIA']);
const EVO = env.EVOLUTION_URL.replace(/\/+$/, ''), INST = env.EVOLUTION_INSTANCIA;
const pedir = async (metodo, ruta, cuerpo) => {
    const r = await fetch(`${EVO}${ruta}`, { method: metodo, headers: { apikey: env.EVOLUTION_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(600000) });
    const t = await r.text(); if (!r.ok) throw new Error(`Evolution ${r.status}: ${t.slice(0, 200)}`); return t ? JSON.parse(t) : {};
};
const r = await pedir('POST', `/chat/findMessages/${INST}`, { where: { key: { remoteJid: 'status@broadcast', fromMe: true } }, limit: 200 });
const todos = (r.messages?.records ?? r.records ?? r ?? []).filter((m) => m?.key?.id && Number(m.messageTimestamp) * 1000 > Date.now() - 24 * 3600e3)
    .sort((a, b) => b.messageTimestamp - a.messageTimestamp);
const texto = (m) => (m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || m.message?.conversation || m.message?.extendedTextMessage?.text || '').split('\n')[0].slice(0, 50);
const hora = (m) => new Date(m.messageTimestamp * 1000).toLocaleString('es-CO', { timeZone: 'America/Bogota' });
// La última publicación = los estados a menos de 10 min del más reciente (una pieza sale en varias tandas)
const ultimo = todos[0] ? Number(todos[0].messageTimestamp) : 0;
const borrar = process.argv.includes('--todos') ? todos : process.argv.includes('--dejar-ultimo') ? todos.filter((m) => Number(m.messageTimestamp) < ultimo - 600) : [];
console.log(`Estados de las últimas 24 h: ${todos.length}`);
for (const m of todos) console.log(`  ${borrar.includes(m) ? '🗑' : '·'} ${hora(m)} · ${m.messageType} · ${texto(m)}`);
if (!borrar.length) { console.log(process.argv.length > 2 ? 'Nada que borrar.' : 'Para borrar: --todos o --dejar-ultimo'); process.exit(0); }
let ok = 0;
for (const m of borrar) {
    try { await pedir('DELETE', `/chat/deleteMessageForEveryone/${INST}`, { id: m.key.id, remoteJid: 'status@broadcast', fromMe: true }); ok++; }
    catch (e) { console.log(`  ⚠ ${m.key.id}: ${e.message.slice(0, 100)}`); }
}
console.log(`Borrados: ${ok} de ${borrar.length}`);
