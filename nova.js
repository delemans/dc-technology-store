// nova.js — Renovación visual del 01/12/2026 (estilos/nova.css). Sin librerías; respeta «reducir movimiento».
// 1) Vitrina viva de la portada: productos REALES con su precio vigente y unidades, alrededor del logo (PC) o en una tira
//    deslizable (celular). Tocar uno abre su ficha normal.
// 2) Inclinación 3D y brillo que sigue el puntero en las tarjetas (solo con mouse).
// 3) Buscador: el ejemplo rota con productos que sí están disponibles hoy.
// 4) Conteo animado de los títulos de sección y destello de los botones principales (CSS).
(() => {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const puntero = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const $ = (s) => document.querySelector(s);
    const desde = (p) => { const v = (p.variantes ?? []).map((x) => Number(x.precio)).filter((x) => x > 0); return v.length ? Math.min(...v) : 0; };
    const fmt = (v) => (window.DCTienda?.formatearPrecio ? window.DCTienda.formatearPrecio(v) : `$${Number(v).toLocaleString('es-CO')}`);
    const unidades = (p) => { const e = window.DCDisponibilidad?.existencias?.[p.id]; return typeof e === 'number' ? e : e && typeof e === 'object' ? Math.max(...Object.values(e)) : null; };
    const visibles = () => (window.DCTienda?.productos() ?? []).filter((p) => !p.oculto && !p.agotado && desde(p) > 0 && !['servicios', 'alquiler'].includes(p.tipo));

    function vitrina() {
        const texto = $('.hero-dc__texto'), hero = $('#hero');
        if (!hero || !texto || document.getElementById('nova-vitrina')) return;
        const tec = visibles().filter((p) => p.tipo === 'tecnologia' && p.imagen), dig = visibles().filter((p) => p.tipo === 'streaming' && p.imagen);
        const lista = [tec[0], dig[0], tec[1], tec[2], dig[1], tec[3]].filter(Boolean);
        if (lista.length < 3) return;
        const caja = document.createElement('div');
        caja.id = 'nova-vitrina';
        caja.setAttribute('role', 'group');
        caja.setAttribute('aria-label', 'Productos destacados disponibles hoy');
        lista.forEach((p, i) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'nova-pieza'; b.style.setProperty('--i', i);
            const u = unidades(p);
            const foto = document.createElement('span'); foto.className = 'nova-pieza__foto';
            const img = document.createElement('img'); img.src = p.imagen; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; foto.append(img);
            const n = document.createElement('span'); n.className = 'nova-pieza__nombre'; n.textContent = p.nombre.replace(/^Reloj Inteligente Smartwatch/i, 'Reloj').replace(/^Auriculares Inalámbricos/i, 'Audífonos');
            const pr = document.createElement('b'); pr.className = 'nova-pieza__precio'; pr.textContent = `${(p.variantes ?? []).filter((v) => Number(v.precio) > 0).length > 1 ? 'Desde ' : ''}${fmt(desde(p))}`;
            b.append(foto, n, pr);
            if (u > 0 && u <= 5 && p.tipo === 'tecnologia') { const q = document.createElement('i'); q.className = 'nova-pieza__quedan'; q.textContent = `Quedan ${u}`; b.append(q); }
            b.addEventListener('click', () => window.DCTienda?.abrirProducto(p.id));
            caja.append(b);
        });
        // Celular: justo después de los botones (se ve sin bajar tanto); PC: a lo ancho bajo la portada
        const acciones = $('.hero-dc__acciones');
        if (window.innerWidth < 900 && acciones) acciones.after(caja); else hero.append(caja);
        hero.classList.add('con-nova');
    }

    function buscador() {
        const campo = document.getElementById('searchInput');
        if (!campo) return;
        const nombres = visibles().slice(0, 40).map((p) => p.nombre.replace(/\s+\(.*\)$/, '').replace(/^Reloj Inteligente Smartwatch/i, 'Reloj').replace(/^Auriculares Inalámbricos/i, 'Audífonos').split(' ').slice(0, 3).join(' '));
        const mezcla = [...new Set([nombres[0], ...visibles().filter((p) => p.tipo === 'streaming').map((p) => p.nombre.split(' ').slice(0, 2).join(' '))].filter(Boolean))].slice(0, 6);
        if (!mezcla.length) return;
        let i = 0;
        const pinta = () => { if (document.activeElement !== campo && !campo.value) campo.placeholder = `Busca ${mezcla[i++ % mezcla.length]}…`; };
        pinta();
        if (!quieto) setInterval(pinta, 3200);
    }

    // Tarjetas con profundidad (se delega en el documento: sirve para las que se pintan después)
    if (puntero && !quieto) {
        let actual = null, cuadro = 0;
        const suelta = () => { if (actual) { actual.style.removeProperty('--rx'); actual.style.removeProperty('--ry'); actual.classList.remove('nova-activa'); actual = null; } };
        document.addEventListener('pointermove', (e) => {
            const t = e.target.closest?.('#product-grid article, .nav-regalo, .nova-pieza, .serv-card');
            if (t !== actual) { suelta(); actual = t ?? null; actual?.classList.add('nova-activa'); }
            if (!t || cuadro) return;
            cuadro = requestAnimationFrame(() => {
                cuadro = 0; if (!actual) return;
                const r = actual.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
                actual.style.setProperty('--ry', `${((x - 0.5) * 9).toFixed(2)}deg`); actual.style.setProperty('--rx', `${((0.5 - y) * 9).toFixed(2)}deg`);
                actual.style.setProperty('--nx', `${(x * 100).toFixed(1)}%`); actual.style.setProperty('--ny', `${(y * 100).toFixed(1)}%`);
            });
        }, { passive: true });
        document.addEventListener('pointerleave', suelta);
    }

    let n = 0;
    (function listo() { if ((window.DCTienda?.productos() ?? []).length) { vitrina(); buscador(); } else if (n++ < 80) setTimeout(listo, 150); })();
})();
