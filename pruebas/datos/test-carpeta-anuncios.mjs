// carpeta-anuncios (09/12/2026): al cambiar de perfil el Escritorio viejo quedó en Escritorio\Desktop y el paquete
// diario no encontraba los videos (no publicó nada desde las 10:00)
import path from 'node:path';
const m = await import(new URL('../../herramientas/carpeta-anuncios.mjs', import.meta.url).href);
const ok = (c, msg) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${msg}`); if (!c) process.exitCode = 1; };

const env = { USERPROFILE: 'C:\\Users\\nuevo' };
const anidada = path.join('C:\\Users\\nuevo', 'Desktop', 'Desktop', 'Anuncios DC Tecnology');
ok(m.carpetaAnuncios({ env, existe: (d) => d === anidada }) === anidada, 'encuentra la carpeta copiada en Escritorio\\Desktop');
ok(m.carpetaAnuncios({ env, existe: () => true }) === path.join('C:\\Users\\nuevo', 'Desktop', 'Anuncios DC Tecnology'), 'si hay varias, manda la del Escritorio normal');
ok(m.carpetaAnuncios({ env, existe: () => false }) === path.join('C:\\Users\\nuevo', 'Desktop', 'Anuncios DC Tecnology'), 'si no existe ninguna, la del Escritorio (para crearla)');

const vieja = 'C:\\Users\\dise12\\Desktop\\Anuncios DC Tecnology\\Diciembre 2026\\Educativos 1080x1920\\E1-como-comprar-paso-a-paso.mp4';
ok(m.rutaAnuncio(vieja, anidada) === path.join(anidada, 'Diciembre 2026', 'Educativos 1080x1920', 'E1-como-comprar-paso-a-paso.mp4'), 'la ruta del plan del perfil anterior pasa a la carpeta actual');
ok(m.rutaAnuncio('C:/otra/cosa.mp4', anidada) === 'C:/otra/cosa.mp4' && m.rutaAnuncio(undefined, anidada) === undefined, 'lo que no es de la carpeta de anuncios no se toca');
