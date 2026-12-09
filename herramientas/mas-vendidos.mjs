// herramientas/mas-vendidos.mjs — Qué es lo que más se mueve en ANC (03/12/2026, pedido del director).
// Dos fuentes reales, nada estimado:
//   1) Ranking «Más vendidos» de la tienda pública de ANC (orden best-selling de Tiendanube), página por página.
//   2) Historial de disponibilidad.json en git (el vigilante lo guarda varias veces al día): unidades que bajaron en los
//      productos físicos y cuántas veces cada plataforma se agotó y volvió (rotación).
// Escribe herramientas/mas-vendidos.json, que usa rotacion-diciembre.mjs para darle más días de publicidad a lo que más
// se vende. Si ANC no responde, no toca el archivo anterior.
//   node --use-system-ca herramientas/mas-vendidos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import './asegurar-git.mjs'; // git aunque no esté en el PATH (perfil nuevo de Windows, 09/12/2026)

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'herramientas', 'mas-vendidos.json');
const URL_TIENDA = 'https://allnecessarycolombia.com/productos/';
const plano = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- 1) Ranking «Más vendidos» ---------- */
const nombres = [];
for (let n = 1; n <= 10; n++) {
    const r = await fetch(`${URL_TIENDA}${n === 1 ? '' : `page/${n}/`}?sort_by=best-selling`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) { if (n === 1) { console.log(`⚠ La tienda de ANC respondió ${r.status}: no se cambia el ranking.`); process.exit(0); } break; }
    const html = await r.text(), antes = nombres.length;
    const re = /data-variants="([^"]+)"[\s\S]*?product-item-name-\d+">([^<]+)/g;
    for (let m; (m = re.exec(html));) {
        const nombre = m[2].trim(); if (nombres.some((x) => x.nombre === nombre)) continue;
        const variantes = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
        nombres.push({ nombre, disponible: variantes.some((v) => v.available !== false && v.stock !== 0) });
    }
    if (nombres.length === antes) break;
}
if (nombres.length < 10) { console.log(`⚠ Solo se leyeron ${nombres.length} productos del ranking: no se cambia nada.`); process.exit(0); }

// Nombre de ANC → nuestro producto (tabla de equivalencias; si no está, por nombre parecido en productos.json)
const { _nota, ...eq } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'herramientas', 'equivalencias-ancpagos.json'), 'utf8'));
const productos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'productos.json'), 'utf8'));
const idDe = (nombre) => Object.entries(eq).find(([, v]) => plano(v.proveedor) === plano(nombre))?.[0]
    ?? productos.find((p) => !p.id.startsWith('er-') && plano(p.nombre) === plano(nombre))?.id ?? null;
const ranking = nombres.map((x, i) => ({ puesto: i + 1, nombre: x.nombre, id: idDe(x.nombre), disponible_en_anc: x.disponible }));

/* ---------- 2) Movimiento real en el historial ---------- */
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 << 20 });
const unidades = {}, rotacion = {};
let lecturas = 0, desde = null;
try {
    const commits = git('log', '--reverse', '--format=%H|%cI', '--', 'disponibilidad.json').trim().split('\n').filter(Boolean).map((l) => l.split('|'));
    let previos = null;
    for (const [h, t] of commits) {
        let d; try { d = JSON.parse(git('show', `${h}:disponibilidad.json`)); } catch { continue; }
        lecturas++; desde ??= t.slice(0, 10);
        for (const [id, e] of Object.entries(d.existencias ?? {})) {
            if (id.startsWith('er-')) continue;
            const n = typeof e === 'number' ? e : Math.max(0, ...Object.values(e ?? {}));
            const u = (unidades[id] ??= { inicio: n, hoy: n, bajaron: 0, repuso: 0 });
            if (n < u.hoy) u.bajaron += u.hoy - n; else if (n > u.hoy) u.repuso += n - u.hoy;
            u.hoy = n;
        }
        const ocultos = Object.fromEntries(Object.entries(d.ocultos ?? {}).filter(([id, m]) => !id.startsWith('er-') && !/Emprende Red|Sin proveedor/.test(m)));
        if (previos) for (const id of Object.keys(ocultos)) if (!previos[id] && /Agotado/.test(ocultos[id])) (rotacion[id] ??= { agotado: 0 }).agotado++;
        previos = ocultos;
    }
} catch (e) { console.log(`⚠ Sin historial de git (${e.message.split('\n')[0]}): solo el ranking.`); }

const resultado = { _nota: 'Generado por herramientas/mas-vendidos.mjs. Lo usa rotacion-diciembre.mjs (más días de publicidad para lo que más se vende).',
    leido: new Date().toISOString(), fuente: 'Tienda pública de ANC, orden «Más vendidos»', ranking,
    historial: { desde, lecturas, unidades, rotacion } };
fs.writeFileSync(SALIDA, JSON.stringify(resultado, null, 1) + '\n');

console.log(`Ranking «Más vendidos» de ANC (${ranking.length} productos):`);
for (const r of ranking) console.log(`  ${String(r.puesto).padStart(2)}. ${r.nombre}${r.id ? '' : '  (no lo vendemos)'}${r.disponible_en_anc ? '' : '  · AGOTADO'}`);
console.log(`\nHistorial desde ${desde} (${lecturas} lecturas):`);
for (const [id, u] of Object.entries(unidades)) console.log(`  ${id}: ${u.inicio} → ${u.hoy} unidades (bajaron ${u.bajaron}, repuso ${u.repuso})`);
for (const [id, r] of Object.entries(rotacion).sort((a, b) => b[1].agotado - a[1].agotado)) console.log(`  ${id}: se agotó ${r.agotado} ${r.agotado === 1 ? 'vez' : 'veces'}`);
console.log(`\nGuardado: ${path.relative(RAIZ, SALIDA)}`);
