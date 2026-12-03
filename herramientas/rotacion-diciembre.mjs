// herramientas/rotacion-diciembre.mjs — Qué producto sale cada día en la publicidad de diciembre (03/12/2026, pedido del director:
// «análisis de lo que más se mueve en ANC y el plan día a día»). Lo usan paquete-diario.mjs (piezas del día) y
// videos-diciembre.mjs (qué videos grabar primero), así los dos siempre coinciden.
// Peso de cada producto = cuántas veces aparece en la rotación:
//   · Ranking «Más vendidos» de la tienda de ANC (herramientas/mas-vendidos.json, lo genera mas-vendidos.mjs):
//     puestos 1–5 → 3, puestos 6–12 → 2, el resto → 1.
//   · Servicio técnico propio → 2 (no depende de existencias y deja el margen completo).
//   · Sin ranking (archivo ausente) → todos 1: la rotación de antes, intercalando tipos.
// La rotación reparte los pesos sin repetir seguido (round robin ponderado) y los productos de un mismo día nunca se repiten.
import fs from 'node:fs';
import path from 'node:path';

export function leerRanking(RAIZ) {
    try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'herramientas', 'mas-vendidos.json'), 'utf8')); } catch { return null; }
}

export function pesoDe(x, ranking) {
    if (x.tipo === 'servicios') return 2;
    const puesto = ranking?.ranking?.find((r) => r.id === x.id)?.puesto;
    if (!puesto) return 1;
    return puesto <= 5 ? 3 : puesto <= 12 ? 2 : 1;
}

export function ordenRotacion(datos, ranking) {
    // Base: tipos intercalados (tecnología, plataformas, licencias, servicios), como antes
    const grupos = ['tecnologia', 'streaming', 'pines', 'licencias', 'servicios'].map((t) => datos.filter((x) => x.tipo === t));
    const base = [];
    for (let i = 0; base.length < datos.length; i++) for (const g of grupos) if (g[i]) base.push(g[i]);
    // Round robin ponderado (suave): el más pesado sale más veces, pero repartido en el mes
    const w = base.map((x) => pesoDe(x, ranking)), total = w.reduce((a, b) => a + b, 0), cur = w.map(() => 0), orden = [];
    for (let k = 0; k < total; k++) {
        let m = 0;
        for (let j = 0; j < base.length; j++) { cur[j] += w[j]; if (cur[j] > cur[m]) m = j; }
        cur[m] -= total; orden.push(base[m]);
    }
    return orden;
}

// Productos del día i (0 = 28/11): video 1, video 2 (otra versión, de OTRO producto), imagen de feed y regalo del día.
// Ninguno se repite en el mismo día; desde el 18/12 el regalo del día es digital.
export function productosDelDia(orden, i, { soloDigital = false, digital = () => true } = {}) {
    const N = orden.length, usados = new Set();
    // Si el elegido ya salió hoy se salta de 7 en 7 (o el primo siguiente que recorra toda la lista): saltar de 1 en 1
    // tomaría el de mañana y el mismo producto saldría dos días seguidos
    const mcd = (a, b) => (b ? mcd(b, a % b) : a);
    const toma = (lista, k) => { const L = lista.length, s = [7, 11, 13, 17, 19, 23, 1].find((p) => mcd(p, L) === 1); for (let j = 0; j < L; j++) { const x = lista[((i + k + j * s) % L + L) % L]; if (!usados.has(x.id)) { usados.add(x.id); return x; } } return lista[((i + k) % L + L) % L]; };
    // El regalo rota en su propia lista (solo digitales desde el 18/12) y se elige primero: días seguidos no repiten regalo
    const regalo = toma(soloDigital ? orden.filter(digital) : orden, 26);
    const video1 = toma(orden, 0), video2 = toma(orden, 13), feed = toma(orden, 7);
    return { video1, video2, feed, regalo };
}
