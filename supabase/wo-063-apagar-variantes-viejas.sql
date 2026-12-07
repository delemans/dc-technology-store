-- =====================================================================
-- WO-063 · Apaga variantes viejas que la web ya no muestra pero el bot seguía vendiendo (07/12/2026).
--   Caso real: el bot vendió «Netflix Pantalla Colombia (1 Dispositivo)» a $15.000, variante vieja sin costo de ANC;
--   la vigente es «Pantalla Colombia 30 días» a $17.000 (igual que la web y ANC). Se apagan las 15 que no están en el
--   catálogo de la web (productos.json). No se borra nada: activo = false. Idempotente. Supabase → SQL Editor → Run.
-- =====================================================================
with viejas(producto_id, variante) as (values
    ('netflix', 'Pantalla Colombia (1 Dispositivo)'),
    ('netflix', 'Pantalla Internacional (1 Dispositivo)'),
    ('hbo-max', 'Pantalla 1 Mes'),
    ('hbo-max', 'Cuenta Completa 1 Mes'),
    ('hbo-max', 'Cuenta Completa 3 Meses'),
    ('hbo-max', 'Cuenta Completa 6 Meses'),
    ('office-365', 'Licencia 1 Año (5 Dispositivos)'),
    ('office-365', 'Licencia Vitalicia'),
    ('office-2016-2019-2021-2024-pro-plus', 'Office Pro Plus Multidispositivo'),
    ('iptv-smarters', '1 Mes (1 Dispositivo)'),
    ('iptv-smarters', '1 Mes (2 Dispositivos)'),
    ('iptv-smarters', '12 Meses (1 Dispositivo)'),
    ('iptv-smarters', '12 Meses (2 Dispositivos)'),
    ('iptv-smarters', '3 Meses (1 Dispositivo)'),
    ('iptv-smarters', '6 Meses (1 Dispositivo)'))
update public.catalogo_precios c set activo = false, updated_at = now()
  from viejas v where c.producto_id = v.producto_id and c.variante = v.variante and c.activo;

-- Verificación: debe dar 0
with viejas(producto_id, variante) as (values
    ('netflix', 'Pantalla Colombia (1 Dispositivo)'),
    ('netflix', 'Pantalla Internacional (1 Dispositivo)'),
    ('hbo-max', 'Pantalla 1 Mes'),
    ('hbo-max', 'Cuenta Completa 1 Mes'),
    ('hbo-max', 'Cuenta Completa 3 Meses'),
    ('hbo-max', 'Cuenta Completa 6 Meses'),
    ('office-365', 'Licencia 1 Año (5 Dispositivos)'),
    ('office-365', 'Licencia Vitalicia'),
    ('office-2016-2019-2021-2024-pro-plus', 'Office Pro Plus Multidispositivo'),
    ('iptv-smarters', '1 Mes (1 Dispositivo)'),
    ('iptv-smarters', '1 Mes (2 Dispositivos)'),
    ('iptv-smarters', '12 Meses (1 Dispositivo)'),
    ('iptv-smarters', '12 Meses (2 Dispositivos)'),
    ('iptv-smarters', '3 Meses (1 Dispositivo)'),
    ('iptv-smarters', '6 Meses (1 Dispositivo)'))
select count(*) as viejas_activas from public.catalogo_precios c join viejas v using (producto_id, variante) where c.activo;
