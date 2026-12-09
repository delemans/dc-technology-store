// Estrellas en Google (09/12/2026): solo reseñas reales y verificadas; sin reseñas, sin estrellas (cero datos inventados)
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const m = require('../../herramientas/resenas-seo.js');
const ok = (c, msg) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${msg}`); if (!c) process.exitCode = 1; };

const productos = [
    { id: 'netflix', nombre: 'Netflix' },
    { id: 'netflix-premium', nombre: 'Netflix Premium 4K' },
    { id: 'disney-plus', nombre: 'Disney+' },
];
ok(JSON.stringify(m.datosResenas(undefined)) === '{}' && JSON.stringify(m.datosResenas([])) === '{}', 'sin reseñas no se marca aggregateRating ni review');
ok(m.productoDeResena('Netflix - Pantalla Colombia 30 días', productos) === 'netflix', 'la referencia de la compra encuentra el producto');
ok(m.productoDeResena('netflix-premium', productos) === 'netflix-premium', 'gana el nombre más largo (Premium antes que Netflix)');
ok(m.productoDeResena('VAR-123', productos) === null && m.productoDeResena('', productos) === null, 'lo que no coincide con ningún producto no se usa');

const g = m.agruparResenas([
    { calificacion: 5, comentario: 'Rápido', nombre_publico: 'Ana', producto: 'Netflix Pantalla', created_at: '2026-12-01T10:00:00Z' },
    { calificacion: 4, comentario: null, nombre_publico: 'Luis', producto: 'netflix', created_at: '2026-12-05T10:00:00Z' },
    { calificacion: 9, producto: 'netflix' },
    { calificacion: 5, producto: 'algo raro' },
], productos);
ok(g.get('netflix')?.length === 2 && g.size === 1, 'agrupa por producto y descarta calificaciones fuera de 1–5');
const d = m.datosResenas(g.get('netflix'));
ok(d.aggregateRating.ratingValue === 4.5 && d.aggregateRating.reviewCount === 2, 'promedio y conteo reales');
ok(d.review[0].author.name === 'Luis' && d.review[0].datePublished === '2026-12-05' && !('reviewBody' in d.review[0]), 'reseñas más recientes primero, sin comentario vacío');
