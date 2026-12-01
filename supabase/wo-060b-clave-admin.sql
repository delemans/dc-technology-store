-- =====================================================================
-- WO-060b · Poner una contraseña NUEVA a la cuenta administradora del panel (cuando no la recuerdas).
--   La contraseña actual no se puede ver (Supabase solo guarda su huella), pero sí se puede cambiar.
--   1) Cambia ESCRIBE_AQUI por tu contraseña nueva (mínimo 10 caracteres) SOLO en el SQL Editor; no la guardes en este archivo.
--   2) Supabase → SQL Editor → pegar → Run. El resultado te dice con qué correo entras.
--   3) Borra la consulta del SQL Editor (queda en su historial) y entra en https://www.dctecnology.xyz/admin.html
--   También sirve «¿Olvidaste tu contraseña?» en el panel: llega un enlace al correo administrador.
-- =====================================================================
do $$
declare
    v_nueva text := 'ESCRIBE_AQUI';   -- ◀◀◀ tu contraseña nueva
    v_total int;
begin
    if to_regclass('public.administradores') is null then
        raise exception 'Nada se aplicó. Falta public.administradores (wo-015).';
    end if;
    select count(*) into v_total from public.administradores;
    if v_total = 0 then
        raise exception 'Nada se aplicó. No hay ningún administrador: aplica wo-015a con tu correo.';
    end if;
    if v_total > 1 then
        raise exception 'Nada se aplicó. Hay % administradores; para no cambiar el equivocado usa «¿Olvidaste tu contraseña?» en el panel.', v_total;
    end if;
    if v_nueva = 'ESCRIBE_' || 'AQUI' or length(v_nueva) < 10 then
        raise exception 'Nada se aplicó. Escribe tu contraseña nueva (mínimo 10 caracteres) en la línea marcada.';
    end if;
    update auth.users u
       set encrypted_password = extensions.crypt(v_nueva, extensions.gen_salt('bf')),
           email_confirmed_at = coalesce(u.email_confirmed_at, now()),
           updated_at = now()
      from public.administradores a
     where a.user_id = u.id;
end $$;
select u.email as entras_con_este_correo, u.last_sign_in_at as ultimo_ingreso
  from public.administradores a join auth.users u on u.id = a.user_id;
