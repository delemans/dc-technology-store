// 03/12/2026 · Precios de ANC «tal cual» (decisión del director): mismo precio de la tienda de ANC, sin combos ni cupón en
// plataformas (la ganancia es el descuento que da el proveedor al comprar, $1.000–$2.000 por pantalla).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { precioVenta, REGLA } from '../../herramientas/precios-margen.mjs';
const require = createRequire(import.meta.url);
const ok = (c, m) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${m}`); if (!c) process.exitCode = 1; };
const RAIZ = new URL('../../', import.meta.url);
const ruta = (f) => new URL(f, RAIZ).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/%20/g, ' ');

// La regla
ok([8000, 10000, 17000, 45000, 140000].every((c) => precioVenta(c) === c) && precioVenta(0) === null, 'el precio de venta es el mismo de ANC');
ok(REGLA.descuentoMax === 0, 'la regla no deja espacio para descuentos en lo de ANC');

// n8n usa la misma regla al leer ANC
const flujo = fs.readFileSync(ruta('n8n/generar_flujo_n8n.js'), 'utf8');
ok(/const precioVenta = \(c\) => Number\(c\);/.test(flujo) && /precio: precioVenta\(v\.precio\)/.test(flujo), 'n8n: precio = ANC al leer la tienda');
ok(/if \(false && digital && promo/.test(flujo), 'el bot no aplica el cupón a lo digital');

// El catálogo: cada plan de ANC visible tiene el precio de ANC del último costo leído
const comp = ruta('herramientas/salida/comparacion-ancpagos.json');
if (fs.existsSync(comp)) {
    const { filtrar } = require(ruta('herramientas/disponibilidad.js'));
    const eq = JSON.parse(fs.readFileSync(ruta('herramientas/equivalencias-ancpagos.json'), 'utf8'));
    const c = JSON.parse(fs.readFileSync(comp, 'utf8'));
    const prod = filtrar(JSON.parse(fs.readFileSync(ruta('productos.json'), 'utf8'))).filter((p) => !p.oculto && eq[p.id]);
    const malos = [];
    for (const p of prod) for (const v of p.variantes) {
        const f = c.filas.find((x) => x.producto_id === p.id && x.variante === v.nombre && x.costo > 0) ?? (eq[p.id].variantes?.[v.nombre] === '' ? (c.faltan ?? []).find((x) => x.producto === eq[p.id].proveedor && !x.variante && x.costo > 0) : null);
        if (f && Number(v.precio) !== f.costo) malos.push(`${p.id} · ${v.nombre}: ${v.precio} ≠ ${f.costo}`);
    }
    ok(!malos.length, `productos.json con el precio de ANC ${malos.slice(0, 4).join(' | ')}`);
}
const sql = fs.readFileSync(ruta('supabase/wo-061-precios-anc.sql'), 'utf8');
ok(/activa = false/.test(sql) && /crear_orden_web/.test(sql), 'wo-061 apaga combos y saca el cupón de las plataformas');
const carrito = fs.readFileSync(ruta('carrito.js'), 'utf8');
ok(/!\['streaming', 'licencias', 'pines'\]\.includes\(l\.tipo\)/.test(carrito), 'el carrito muestra lo mismo que cobra la base (sin cupón en plataformas)');
