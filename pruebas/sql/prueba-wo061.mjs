// supabase/wo-061-precios-anc.sql (03/12/2026): precios = tienda de ANC, combos apagados y cupón fuera de plataformas (PGlite)
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const RAIZ = (process.argv[2] ?? new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/%20/g, ' ').replace(/\/$/, ''));
const ok = (c, m) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${m}`); if (!c) process.exitCode = 1; };
const db = new PGlite();
const sql = fs.readFileSync(`${RAIZ}/supabase/wo-061-precios-anc.sql`, 'utf8');
let error = null;
try { await db.exec(sql); } catch (e) { error = e.message; }
ok(/Nada se aplicó/.test(error ?? ''), 'sin catalogo_precios se detiene con «Nada se aplicó…»');

await db.exec(`create table public.catalogo_precios (producto_id text not null, variante text not null, producto text, tipo text, precio bigint not null, precio_anterior bigint,
    activo boolean not null default true, proveedor text, costo_proveedor bigint, costo_proveedor_at timestamptz, updated_at timestamptz not null default now(), primary key (producto_id, variante));
insert into public.catalogo_precios (producto_id, variante, tipo, precio, costo_proveedor) values ('netflix', 'Pantalla Colombia 30 días', 'streaming', 22000, 17000),
    ('hbo-max', 'Pantalla Estándar 1 Mes', 'streaming', 12000, 8000), ('reloj-inteligente-smartwatch-gt5-pro-en-acero-inoxidable', 'Acero Inoxidable', 'tecnologia', 175000, 140000),
    ('servicio-mantenimiento-computadores', 'Preventivo Software + Limpieza', 'servicios', 60000, null);
create table public.reglas_combo (min_plataformas smallint primary key, descuento_pct numeric(5, 2) not null, activa boolean not null default true, updated_at timestamptz not null default now());
insert into public.reglas_combo (min_plataformas, descuento_pct) values (2, 5), (3, 10);`);
// La función REAL de pedidos (wo-032): plpgsql no valida las tablas al crearla
const w32 = fs.readFileSync(`${RAIZ}/supabase/wo-032-fase3.sql`, 'utf8').split(/\r?\n/);
const ini = w32.findIndex((l) => l.startsWith('create function public.crear_orden_web('));
const fin = w32.findIndex((l, i) => i > ini && l === '$$;');
await db.exec(w32.slice(ini, fin + 1).join('\n'));

for (const vez of [1, 2]) { try { await db.exec(sql); } catch (e) { console.log(`ERROR (vez ${vez}):`, e.message); process.exit(1); } }
ok(true, 'wo-061 se aplica dos veces sin error');
const uno = async (q) => (await db.query(q)).rows[0];
ok(Number((await uno("select precio from public.catalogo_precios where producto_id = 'netflix'")).precio) === 17000 && Number((await uno("select precio from public.catalogo_precios where producto_id = 'hbo-max'")).precio) === 8000, 'plataformas al precio de ANC (Netflix $17.000, Max $8.000)');
ok(Number((await uno("select precio from public.catalogo_precios where producto_id like 'reloj%'")).precio) === 140000, 'tecnología al precio de ANC');
ok(Number((await uno("select precio from public.catalogo_precios where producto_id like 'servicio%'")).precio) === 60000, 'el servicio técnico propio no se toca');
ok(Number((await uno('select count(*) n from public.reglas_combo where activa')).n) === 0, 'combos apagados');
const def = (await uno("select pg_get_functiondef(p.oid) d from pg_proc p where p.proname = 'crear_orden_web'")).d;
const conFiltro = def.split("not in ('streaming', 'licencias', 'pines')").length - 1;
ok(conFiltro === 4, `el cupón solo cae en lo que no es plataforma (${conFiltro} puntos del cálculo)`);
ok(/l->>'combo' <> ''/.test(def) && /l->>'combo' = g\.combo/.test(def), 'el cálculo de combos no se tocó');
ok(/aplica a tecnología y servicio técnico/.test(def), 'mensaje claro cuando el cupón no aplica');
