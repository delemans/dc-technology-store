// Rotación de la publicidad de diciembre (herramientas/rotacion-diciembre.mjs): más días para lo que más se vende,
// sin repetir producto en el mismo día ni en el mismo turno dos días seguidos; regalo digital desde el 18/12.
import fs from 'node:fs';
import { ordenRotacion, productosDelDia, pesoDe } from '../../herramientas/rotacion-diciembre.mjs';

const ok = (c, m) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${m}`); if (!c) process.exitCode = 1; };
const mk = (id, tipo) => ({ id, tipo });
const datos = [
    ...['reloj-a', 'reloj-b', 'diadema', 'audifonos'].map((i) => mk(i, 'tecnologia')),
    ...['netflix', 'disney', 'max', 'prime', 'crunchy', 'paramount', 'spotify', 'vix', 'mubi', 'deezer'].map((i) => mk(i, 'streaming')),
    ...['canva', 'mcafee'].map((i) => mk(i, 'licencias')),
    ...['mantenimiento', 'revision'].map((i) => mk(i, 'servicios')),
];
const ranking = { ranking: ['disney', 'max', 'netflix', 'prime', 'crunchy', 'paramount', 'spotify', 'vix', 'canva', 'mubi', 'deezer', 'mcafee', 'audifonos', 'reloj-a', 'reloj-b', 'diadema'].map((id, k) => ({ puesto: k + 1, id })) };

ok(pesoDe(mk('disney', 'streaming'), ranking) === 3 && pesoDe(mk('vix', 'streaming'), ranking) === 2 && pesoDe(mk('mubi', 'streaming'), ranking) === 2 && pesoDe(mk('reloj-a', 'tecnologia'), ranking) === 1, 'pesos: top 5 → 3, puestos 6 a 12 → 2, el resto → 1');
ok(pesoDe(mk('revision', 'servicios'), ranking) === 2 && pesoDe(mk('x', 'streaming'), null) === 1, 'servicio propio → 2; sin ranking → 1');

const orden = ordenRotacion(datos, ranking);
const veces = (id) => orden.filter((x) => x.id === id).length;
ok(veces('disney') === 3 && veces('vix') === 2 && veces('reloj-a') === 1 && datos.every((x) => veces(x.id) >= 1), 'cada producto sale según su peso y ninguno queda por fuera');
ok(orden.every((x, k) => k === 0 || x.id !== orden[k - 1].id), 'la rotación nunca pone el mismo producto dos veces seguidas');
const sin = ordenRotacion(datos, null);
ok(sin.length === datos.length + 2 && datos.every((x) => sin.filter((y) => y.id === x.id).length === (x.tipo === 'servicios' ? 2 : 1)), 'sin ranking: uno de cada producto (servicio técnico 2)');

const digital = (x) => x.tipo !== 'tecnologia' && x.tipo !== 'servicios';
let mismoDia = 0, seguido = 0, regaloFisico = 0, prev = null;
for (let i = 0; i < 34; i++) {
    const h = productosDelDia(orden, i, { soloDigital: i >= 20, digital });
    const ids = [h.regalo.id, h.video1.id, h.video2.id, h.feed.id];
    if (new Set(ids).size < 4) mismoDia++;
    if (prev) for (let k = 0; k < 4; k++) if (ids[k] === prev[k]) seguido++;
    if (i >= 20 && !digital(h.regalo)) regaloFisico++;
    prev = ids;
}
ok(mismoDia === 0, 'ningún día repite producto entre sus piezas');
ok(seguido === 0, 'ningún turno repite el mismo producto dos días seguidos');
ok(regaloFisico === 0, 'desde el 18/12 el regalo del día siempre es digital');

// El paquete y los videos usan la misma rotación (si no, faltarían videos del día)
const paquete = fs.readFileSync(new URL('../../herramientas/paquete-diario.mjs', import.meta.url), 'utf8');
const videos = fs.readFileSync(new URL('../../herramientas/videos-diciembre.mjs', import.meta.url), 'utf8');
ok(/productosDelDia\(orden, i/.test(paquete) && /productosDelDia\(orden, i/.test(videos), 'paquete-diario y videos-diciembre eligen con la misma función');
// Número de archivo fijo por producto: si algo se agota o vuelve, los demás no cambian de nombre
const publicidad = fs.readFileSync(new URL('../../herramientas/publicidad-diciembre.mjs', import.meta.url), 'utf8');
ok(/n: String\(Object\.keys\(GANCHOS\)\.indexOf\(p\.id\) \+ 1\)/.test(publicidad), 'el número de cada pieza es fijo por producto');
