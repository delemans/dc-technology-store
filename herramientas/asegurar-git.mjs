// herramientas/asegurar-git.mjs (09/12/2026) — Si «git» no está en el PATH (pasó al cambiar de perfil de Windows:
// el vigilante del catálogo falló con «spawnSync git ENOENT»), lo busca donde lo instala Git para Windows y lo agrega
// al PATH de ESTE proceso (y de lo que lance). No toca la configuración de Windows.
// Uso: import './asegurar-git.mjs';  (antes de llamar a git)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export function carpetasCandidatas(env = process.env) {
    const c = [];
    if (env.LOCALAPPDATA) c.push(path.join(env.LOCALAPPDATA, 'Programs', 'Git', 'cmd'));
    if (env.ProgramFiles) c.push(path.join(env.ProgramFiles, 'Git', 'cmd'));
    if (env['ProgramFiles(x86)']) c.push(path.join(env['ProgramFiles(x86)'], 'Git', 'cmd'));
    // Tareas que corren como SYSTEM: su LOCALAPPDATA no es el del director → se revisan los perfiles de C:\Users
    try {
        for (const u of fs.readdirSync('C:\\Users')) c.push(path.join('C:\\Users', u, 'AppData', 'Local', 'Programs', 'Git', 'cmd'));
    } catch { /* no es Windows o no se puede leer */ }
    return [...new Set(c)];
}

export function asegurarGit({ env = process.env, existe = fs.existsSync, probar = () => execFileSync('git', ['--version'], { stdio: 'ignore' }) } = {}) {
    try { probar(); return 'PATH'; } catch { /* no está en el PATH */ }
    const carpeta = carpetasCandidatas(env).find((d) => existe(path.join(d, 'git.exe')));
    if (!carpeta) return null;
    env.PATH = `${env.PATH ?? ''}${path.delimiter}${carpeta}`;
    return carpeta;
}

asegurarGit();
