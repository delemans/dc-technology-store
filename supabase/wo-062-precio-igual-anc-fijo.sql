-- =====================================================================
-- WO-062 · Precio = ANC, FIJO (04/12/2026). Complemento de wo-061.
--   wo-061 dejó 33 planes con margen (los que no estaban en su lista) y el flujo de n8n anterior (anc_margen)
--   vuelve a subir el precio en cada sincronización. Esto:
--   1) pone TODO plan de ANC (no Emprendered, con costo leído) al precio de ANC: precio = costo_proveedor;
--   2) deja un trigger: cada vez que alguien (n8n, panel) guarde un plan de ANC, el precio queda igual al costo de ANC.
--   Servicios propios (sin costo_proveedor) y Emprendered no se tocan. Idempotente. Supabase → SQL Editor → Run.
-- =====================================================================
create or replace function public.precio_igual_anc()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if coalesce(new.proveedor, '') <> 'emprendered' and coalesce(new.costo_proveedor, 0) > 0 then
        new.precio := new.costo_proveedor;
        new.precio_anterior := null;
    end if;
    return new;
end $$;

drop trigger if exists trg_precio_igual_anc on public.catalogo_precios;
create trigger trg_precio_igual_anc before insert or update on public.catalogo_precios
    for each row execute function public.precio_igual_anc();

update public.catalogo_precios
   set precio = costo_proveedor, precio_anterior = null, updated_at = now()
 where coalesce(proveedor, '') <> 'emprendered' and coalesce(costo_proveedor, 0) > 0 and precio <> costo_proveedor;

-- Verificación: debe dar 0 y 0
select count(*) filter (where coalesce(costo_proveedor, 0) > 0 and precio <> costo_proveedor) as planes_distintos_a_anc,
       (select count(*) from public.reglas_combo where activa) as combos_activos
  from public.catalogo_precios where coalesce(proveedor, '') <> 'emprendered';
