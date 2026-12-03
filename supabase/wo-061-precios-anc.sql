-- =====================================================================
-- WO-061 · Precios IGUALES a la tienda de ANC (03/12/2026, decisión del director: «tal cual, transparente»).
--   La ganancia ($1.000–$2.000 por pantalla) es el descuento que el proveedor le da al director al comprar; por eso:
--   1) cada plan de ANC se cobra al precio de la tienda pública de ANC (plataformas, licencias y tecnología);
--   2) combos APAGADOS (reglas_combo.activa = false): un descuento se comería la ganancia;
--   3) el cupón (DCTECH2026 y cualquiera) ya NO aplica a plataformas, licencias ni pines: solo a tecnología y servicio técnico.
--   Generado por herramientas/recalcular-precios-anc.mjs · 29 planes · idempotente. Pegar en Supabase → SQL Editor → Run.
-- =====================================================================
do $$ begin
    if to_regclass('public.catalogo_precios') is null then raise exception 'Nada se aplicó. Falta public.catalogo_precios (wo-032).'; end if;
end $$;
with nuevos(producto_id, variante, precio, costo) as (values
    ('reloj-inteligente-smartwatch-d16-con-auriculares-inalambricos-incorporados', 'Unidad Completa', 180000, 180000),
    ('diademas-inalambricas-cr-8-con-luces-r9s7x', 'Unidad Completa', 100000, 100000),
    ('diademas-gamer-a3s-alambrico', 'Unidad Gamer', 80000, 80000),
    ('reloj-inteligente-smartwatch-gt5-pro-en-acero-inoxidable', 'Acero Inoxidable', 140000, 140000),
    ('auriculares-inalambricos-de-gancho-sp16', 'Unidad Estándar', 75000, 75000),
    ('auriculares-inalambricos-m25-con-powerbank', 'Gamer M25', 40000, 40000),
    ('reloj-inteligente-smartwatch-p13-de-lujo-en-acero-inoxidable', 'Acero de Lujo P13', 130000, 130000),
    ('netflix', 'Pantalla Colombia 30 días', 17000, 17000),
    ('prime-video', 'Pantalla (1 Dispositivo)', 10000, 10000),
    ('disney-plus', 'Pantalla Premium', 15000, 15000),
    ('hbo-max', 'Pantalla Estándar 1 Mes', 8000, 8000),
    ('hbo-max', 'Pantalla Platino 1 Mes', 12000, 12000),
    ('hbo-max', 'Cuenta Completa Estándar 1 Mes', 18000, 18000),
    ('crunchyroll', 'Perfil Mega Fan 1 Mes', 10000, 10000),
    ('vix-premium', 'Pantalla 1 Mes', 8000, 8000),
    ('paramount-plus', 'Pantalla 1 Mes', 10000, 10000),
    ('universal-plus', 'Pantalla 1 Mes', 10000, 10000),
    ('viki-rakuten', 'Pantalla 1 Mes', 10000, 10000),
    ('apple-tv', 'Perfil 1 Mes', 12000, 12000),
    ('mubi', 'Perfil 1 Mes', 10000, 10000),
    ('directv-go', 'Pantalla con Win Play', 35000, 35000),
    ('spotify-premium', 'Suscripción 1 Mes', 14000, 14000),
    ('spotify-premium', 'Suscripción 3 Meses', 34000, 34000),
    ('deezer-premium', 'Suscripción 1 Mes', 10000, 10000),
    ('canva-pro', 'Acceso 1 Mes', 10000, 10000),
    ('canva-pro', 'Acceso 1 Año Completo', 40000, 40000),
    ('duolingo-super', 'Suscripción 1 Mes', 10000, 10000),
    ('mcafee-antivirus', 'Licencia 1 Año (1 PC)', 45000, 45000),
    ('mcafee-antivirus', 'Licencia 1 Año (5 PCs)', 130000, 130000))
update public.catalogo_precios c
   set precio = n.precio, costo_proveedor = n.costo, costo_proveedor_at = now(), precio_anterior = null, updated_at = now()
  from nuevos n
 where c.producto_id = n.producto_id and c.variante = n.variante
   and (c.precio <> n.precio or c.costo_proveedor is distinct from n.costo);
-- 2) Combos apagados (se pueden volver a activar desde el panel si algún día hay margen)
do $$ begin
    if to_regclass('public.reglas_combo') is not null then update public.reglas_combo set activa = false, updated_at = now() where activa; end if;
end $$;
-- 3) Cupón solo fuera de plataformas: se ajusta crear_orden_web (wo-032) sin reescribirla. Lo «sin combo» que recibe
--    cupón pasa a ser «sin combo Y no digital». Si la función no tiene el texto esperado, no se toca y se avisa.
do $$
declare d text; n text; f oid; c int := 0;
begin
    for f in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'crear_orden_web' loop
        d := pg_get_functiondef(f);
        if position('not in (''streaming'', ''licencias'', ''pines'')' in d) > 0 then c := c + 1; continue; end if;
        n := replace(d, 'l->>''combo'' = ''''', '(l->>''combo'' = '''' and coalesce(l->>''tipo'', '''') not in (''streaming'', ''licencias'', ''pines''))');
        n := replace(n, 'a->>''combo'' = ''''', '(a->>''combo'' = '''' and coalesce(a->>''tipo'', '''') not in (''streaming'', ''licencias'', ''pines''))');
        n := replace(n, 'El cupón no se acumula con el combo: aplica a productos fuera del combo.', 'El cupón aplica a tecnología y servicio técnico; las plataformas ya tienen el precio más bajo.');
        if n = d then raise notice 'crear_orden_web (%) no tiene el texto esperado: no se cambió', f::regprocedure; continue; end if;
        execute n; c := c + 1;
    end loop;
    if c = 0 then raise exception 'Nada del cupón se aplicó: no se encontró crear_orden_web (wo-032).'; end if;
end $$;
-- Verificación: precios = ANC, combos apagados
select count(*) filter (where costo_proveedor is not null and precio <> costo_proveedor) as planes_distintos_a_anc,
       (select count(*) from public.reglas_combo where activa) as combos_activos
  from public.catalogo_precios where activo and coalesce(proveedor, '') <> 'emprendered';
