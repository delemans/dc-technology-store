// herramientas/precios-margen.mjs — Regla ÚNICA de precio de venta para lo que surte ANC.
// 03/12/2026, decisión del director: se vende AL MISMO PRECIO de la tienda pública de ANC, «tal cual», para todo
// (plataformas, licencias y tecnología). Es transparente: su ganancia ($1.000–$2.000 por pantalla) sale del descuento
// que el proveedor le da al comprar, no de subir el precio. Como ese margen es pequeño, en plataformas NO hay combos ni
// cupón (supabase/wo-061-precios-anc.sql): ningún descuento puede comerse la ganancia.
// (Del 24/11 al 03/12/2026 la regla fue 12 % / $2.000 aun con 10 % de descuento.)
// La misma regla está en el flujo de n8n («Leer precios ANC»).
export const REGLA = { margen: 0, descuentoMax: 0, minimo: 0 };

export function precioVenta(costo) {
    const c = Number(costo);
    return c > 0 ? c : null;
}

// Diferencia frente al precio de ANC (con esta regla es 0: la ganancia la da el proveedor al comprar)
export function margenes(precio, costo, regla = REGLA) {
    const conDesc = Math.round(precio * (1 - regla.descuentoMax / 100));
    return { sin: precio - costo, sinPct: Math.round(((precio - costo) / precio) * 1000) / 10, con: conDesc - costo, conPct: Math.round(((conDesc - costo) / conDesc) * 1000) / 10 };
}
