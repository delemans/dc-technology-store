// herramientas/carpeta-anuncios.mjs (09/12/2026) — Dónde está «Anuncios DC Tecnology».
// Al cambiar de perfil de Windows el Escritorio viejo quedó copiado en Escritorio\Desktop y los scripts buscaban en
// USERPROFILE\Desktop: el paquete diario no encontraba ningún video y no publicó nada. Se busca en los sitios posibles
// y las rutas guardadas por el perfil anterior (paquete-plan.json) se pasan a la carpeta actual.
import fs from 'node:fs';
import path from 'node:path';

const NOMBRE = 'Anuncios DC Tecnology';

export function carpetasPosibles(env = process.env) {
    const perfil = env.USERPROFILE ?? 'C:/Users/dise12';
    return [
        path.join(perfil, 'Desktop', NOMBRE),
        path.join(perfil, 'Desktop', 'Desktop', NOMBRE),
        path.join(perfil, 'OneDrive', 'Desktop', NOMBRE),
        path.join(perfil, 'OneDrive', 'Escritorio', NOMBRE),
    ];
}

// La primera que exista; si ninguna, la de siempre (Escritorio\Anuncios DC Tecnology) para crearla ahí
export function carpetaAnuncios({ env = process.env, existe = fs.existsSync } = {}) {
    const c = carpetasPosibles(env);
    return c.find((d) => existe(d)) ?? c[0];
}

export const ANUNCIOS = carpetaAnuncios();

// Una ruta guardada con otra carpeta de anuncios (perfil anterior) → la misma dentro de la carpeta actual
export function rutaAnuncio(f, raiz = ANUNCIOS) {
    const m = String(f ?? '').match(/[\\/]Anuncios DC Tecnology[\\/](.+)$/i);
    return m ? path.join(raiz, ...m[1].split(/[\\/]/)) : f;
}
