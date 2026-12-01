-- =====================================================================
-- WO-060 · REINICIO: deja en cero los datos de PRUEBA (pedidos, clientes, avisos, sesiones) para arrancar producción.
--   NO TOCA: catálogo y precios, medios de pago, reglas de combo, cupones, promociones, gastos fijos, administradores,
--   códigos de pines en stock, bajas de WhatsApp (habeas data) ni el libro de PQR (obligación legal).
--   1) Así como está SOLO MUESTRA cuántas filas hay en cada tabla. No borra nada.
--   2) Para reiniciar: cambia «false» por «true» en la línea marcada y vuelve a correr.
--   Antes de borrar, guarda una copia completa de cada tabla en el esquema respaldo_AAAAMMDD_HH24MISS (recuperable).
--   Si otra tabla depende de estas, se detiene y no cambia nada. Deja UN pedido de prueba: DC-PRUEB.
-- NO va en APLICAR-PENDIENTES.sql (se corre una sola vez, a propósito). Supabase → SQL Editor → pegar → Run.
-- =====================================================================
create temp table if not exists _reinicio_conteo (tabla text, filas bigint, accion text);
truncate _reinicio_conteo;

do $$
declare
    v_confirmar boolean := false;   -- ◀◀◀ cambia false por true para REINICIAR
    v_tablas text[] := array['notificaciones_whatsapp', 'accesos_vistos', 'subidas_comprobante', 'comprobantes_web', 'reportes_falla',
        'rastreos', 'otp_cliente', 'sesiones_cliente', 'triangulaciones', 'garantias', 'compras_proveedor', 'pedidos', 'ordenes_web', 'clientes', 'wa_eventos'];
    v_existen text[] := '{}';
    v_esquema text := 'respaldo_' || to_char(now() at time zone 'America/Bogota', 'YYYYMMDD_HH24MISS');
    t text;
    n bigint;
begin
    if to_regclass('public.catalogo_precios') is null or to_regclass('public.ordenes_web') is null then
        raise exception 'Nada se aplicó. Esta no parece la base de DC Tecnology (faltan catalogo_precios u ordenes_web).';
    end if;
    foreach t in array v_tablas loop
        if exists (select 1 from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'public' and c.relname = t and c.relkind in ('r', 'p')) then
            execute format('select count(*) from public.%I', t) into n;
            insert into _reinicio_conteo values (t, n, case when v_confirmar then 'reiniciada (copia en ' || v_esquema || ')' else 'solo se contó' end);
            v_existen := v_existen || t;
        end if;
    end loop;
    if not v_confirmar then return; end if;

    execute format('create schema %I', v_esquema);
    execute format('revoke all on schema %I from public', v_esquema);
    foreach t in array v_existen loop
        execute format('create table %I.%I as table public.%I', v_esquema, t, t);
    end loop;
    -- Todas juntas y SIN cascade: si una tabla que no está en la lista depende de ellas, Postgres se detiene aquí
    execute 'truncate table ' || (select string_agg(format('public.%I', x), ', ') from unnest(v_existen) x) || ' restart identity';
    -- Los pines que quedaron amarrados a un pedido de prueba no se tocan: revísalos con #stock

    -- Pedido de prueba para practicar en el panel (Pagos por revisar). Cuando termines, vuelve a correr este archivo.
    insert into public.ordenes_web (codigo, secreto_hash, whatsapp, nombre, items, total_declarado, metodo, estado)
    select 'DC-PRUEB', md5(random()::text || clock_timestamp()::text), '573223284622', 'CLIENTE DE PRUEBA',
           jsonb_build_array(jsonb_build_object('producto_id', c.producto_id, 'producto', coalesce(c.producto, c.producto_id), 'variante', c.variante, 'cantidad', 1, 'precio', c.precio)),
           c.precio, 'NEQUI', 'ESPERANDO_PAGO'
      from public.catalogo_precios c where c.activo and c.precio > 0 and c.tipo = 'streaming' order by c.precio limit 1;
end $$;

select tabla, filas as filas_que_habia, accion from _reinicio_conteo order by filas desc, tabla;
