// asegurar-git (09/12/2026): si git no está en el PATH, se agrega la carpeta donde lo instala Git para Windows
import path from 'node:path';
const m = await import(new URL('../../herramientas/asegurar-git.mjs', import.meta.url).href);
const ok = (c, msg) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${msg}`); if (!c) process.exitCode = 1; };
const falla = () => { throw new Error('ENOENT'); };

const env1 = { PATH: 'C:\\Windows', LOCALAPPDATA: 'C:\\Users\\nuevo\\AppData\\Local' };
const esperada = path.join('C:\\Users\\nuevo\\AppData\\Local', 'Programs', 'Git', 'cmd');
const r1 = m.asegurarGit({ env: env1, probar: falla, existe: (f) => f === path.join(esperada, 'git.exe') });
ok(r1 === esperada && env1.PATH.endsWith(esperada) && env1.PATH.startsWith('C:\\Windows'), 'sin git en el PATH: agrega la carpeta del perfil (sin borrar lo que había)');

const env2 = { PATH: 'C:\\Windows' };
ok(m.asegurarGit({ env: env2, probar: () => {} }) === 'PATH' && env2.PATH === 'C:\\Windows', 'si git ya está en el PATH no cambia nada');

const env3 = { PATH: 'C:\\Windows', LOCALAPPDATA: 'C:\\x' };
ok(m.asegurarGit({ env: env3, probar: falla, existe: () => false }) === null && env3.PATH === 'C:\\Windows', 'si no encuentra git no inventa rutas');

ok(m.carpetasCandidatas({ ProgramFiles: 'C:\\Program Files' }).includes(path.join('C:\\Program Files', 'Git', 'cmd')), 'también busca en Archivos de programa (instalación para todos)');
