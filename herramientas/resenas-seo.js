'use strict';
// Estrellas en Google (09/12/2026): aggregateRating y review SOLO con reseñas REALES y verificadas de la tienda
// (RPC resenas_publicas: compra entregada + últimos 4 dígitos del WhatsApp). Cero reseñas → cero estrellas.
// Las reseñas de Google Maps NO se marcan aquí: Google prohíbe repetirlas como datos estructurados del sitio.

const normal = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// La reseña trae «producto» = referencia de la compra o id de la variante. Se asigna al producto cuyo id o nombre
// aparece en ese texto (el más largo gana: «Netflix Premium» antes que «Netflix»). Si no coincide con ninguno, no se usa.
function productoDeResena(texto, productos) {
    const t = ` ${normal(texto)} `;
    if (!t.trim()) return null;
    let mejor = null;
    let largo = 0;
    for (const p of productos) {
        for (const clave of [normal(p.id), normal(p.nombre)]) {
            if (clave.length >= 3 && t.includes(` ${clave} `) && clave.length > largo) { mejor = p.id; largo = clave.length; }
        }
    }
    return mejor;
}

function agruparResenas(resenas, productos) {
    const por = new Map();
    for (const r of resenas ?? []) {
        const n = Number(r?.calificacion);
        if (!Number.isInteger(n) || n < 1 || n > 5) continue;
        const id = productoDeResena(r.producto, productos);
        if (!id) continue;
        if (!por.has(id)) por.set(id, []);
        por.get(id).push(r);
    }
    return por;
}

// Fragmento para el Product: nada si no hay reseñas
function datosResenas(lista) {
    if (!lista?.length) return {};
    const suma = lista.reduce((s, r) => s + Number(r.calificacion), 0);
    const recientes = [...lista].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5);
    return {
        aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round((suma / lista.length) * 10) / 10, reviewCount: lista.length, bestRating: 5, worstRating: 1 },
        review: recientes.map((r) => ({
            '@type': 'Review',
            reviewRating: { '@type': 'Rating', ratingValue: Number(r.calificacion), bestRating: 5, worstRating: 1 },
            author: { '@type': 'Person', name: String(r.nombre_publico || 'Cliente verificado').slice(0, 40) },
            ...(r.created_at ? { datePublished: String(r.created_at).slice(0, 10) } : {}),
            ...(r.comentario ? { reviewBody: String(r.comentario).slice(0, 500) } : {}),
        })),
    };
}

module.exports = { productoDeResena, agruparResenas, datosResenas, normal };
