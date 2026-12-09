// generar_bot_conocimiento.js — Construye bot-conocimiento.json para el agente de WhatsApp (n8n + Evolution API).
//
//   node generar_bot_conocimiento.js
//
// - 'catalogo' se regenera SIEMPRE desde productos.json (fuente única de precios).
// - 'plantillas' se regenera SIEMPRE desde plantillas-whatsapp.js (mismos textos que usan admin y portal).
// - 'reglas_negocio', 'escalamiento', 'notificaciones', 'prompt_sistema' y las FAQ de reglas (pagos, entrega,
//   cupón, asesor) se regeneran SIEMPRE desde este archivo: son reglas estrictas, se cambian aquí.
// - 'negocio', el resto de 'faq' y 'promociones' se CONSERVAN si ya existen en bot-conocimiento.json: edítalos ahí a mano.
// Las entradas con "pendiente_configurar": true no deben enviarse a clientes hasta completarlas.

const fs = require('fs');
const path = require('path');
const WA = require('./plantillas-whatsapp.js');

const RUTA_SALIDA = path.join(__dirname, 'bot-conocimiento.json');
// Portal del cliente: historial, accesos, garantía y reportes de falla (entra con un código por WhatsApp)
const URL_MIS_PEDIDOS = 'https://www.dctecnology.xyz/#cuenta';
const URL_TIENDA = 'https://www.dctecnology.xyz';
// Lo que ya no hay en ANC ni en Emprende Red queda oculto para el bot (disponibilidad.json); n8n lo sigue sincronizando
const productos = require('./herramientas/disponibilidad.js').marcar(JSON.parse(fs.readFileSync(path.join(__dirname, 'productos.json'), 'utf8')));
const anterior = fs.existsSync(RUTA_SALIDA) ? JSON.parse(fs.readFileSync(RUTA_SALIDA, 'utf8')) : {};

const textoPlano = (html) => String(html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();

const catalogo = productos.map((p) => ({
    id: p.id,
    tipo: p.tipo,
    marca: p.marca,
    nombre: p.nombre,
    imagen: p.imagen,
    // Ocultos (categorías del proveedor que no has activado): sin página propia; si los activas, el enlace abre la tienda
    url: p.oculto ? `${URL_TIENDA}/?producto=${encodeURIComponent(p.id)}` : `${URL_TIENDA}/p/${p.id}.html`,
    variantes: (p.variantes ?? []).map((v) => ({ nombre: v.nombre, precio: v.precio, precio_anterior: v.precio_anterior ?? null })),
    // Producto de proveedor (Emprende Red): sin precio activo en la base = agotado → el bot no lo ofrece
    ...(p.sincronizado ? { sincronizado: true } : {}),
    ...(p.oculto ? { oculto: true } : {}),
    ...(Number.isFinite(p.existencias) ? { existencias: p.existencias } : {}),
    desde: Math.min(...(p.variantes ?? []).map((v) => v.precio).filter(Number.isFinite)),
    descripcion: p.oculto ? null : textoPlano(p.descripcion).slice(0, 600) || null, // liviano: los ocultos solo llevan nombre y precio
}));

// Plantillas con {marcadores} para que n8n los reemplace
const plantillas = {
    botones: WA.botones,
    comprar_ahora: WA.comprarAhora({ producto: '{producto}', variante: '{variante}', precio: '{precio}' }),
    pedido_tienda: WA.pedidoTienda({ producto: '{producto}', variante: '{variante}', cantidad: '{cantidad}', precioUnitario: '{precio_unitario}', cupon: '{cupon}', porcentaje: '{porcentaje}', total: '{total}' }),
    agendar_servicio: WA.agendarServicio({ servicio: '{servicio}', opcion: '{opcion}', fecha: '{fecha}', franja: '{franja}', detalle: '{detalle}', estimado: '{estimado}' }),
    consultar_estado: WA.consultarEstado({ pedido: '{pedido}' }),
    solicitar_soporte: WA.solicitarSoporte({ pedido: '{pedido}', producto: '{producto}' }),
    reclamar_garantia: WA.reclamarGarantia({ idCompra: '{id_compra}', pedido: '{pedido}', producto: '{producto}', serialFinal: '{serial_final}', vence: '{fecha_vencimiento}' }),
    satisfaccion_24h: WA.satisfaccion24h({ producto: '{producto}' }),
    renovacion_3d: WA.renovacion3d({ producto: '{producto}', cupon: '{cupon}' }),
    cupon_fidelidad: WA.cuponFidelidad({ producto: '{producto}', cupon: '{cupon}' }),
    pedido_proveedor: WA.pedidoProveedor({ pedido: '{pedido}', producto: '{producto}', cantidad: '{cantidad}' }),
    // Posventa automática: los {marcadores} coinciden con las claves de notificaciones_whatsapp.variables
    pago_recibido: WA.pagoRecibido({ pedido: '{pedido}', producto: '{producto}', metodo: '{metodo}', codigo: '{codigo}' }),
    entrega_confirmada: WA.entregaConfirmada({ pedido: '{pedido}', producto: '{producto}', garantiaDias: '{garantia_dias}', garantiaHasta: '{garantia_hasta}', codigo: '{codigo}' }),
    solicitud_resena: WA.solicitudResena({ producto: '{producto}', codigo: '{codigo}' }),
    codigo_acceso: WA.codigoAcceso({ codigo: '{codigo}' }),
    orden_validada: WA.ordenValidada({ codigo: '{codigo}', total: '{total}' }),
    orden_rechazada: WA.ordenRechazada({ codigo: '{codigo}', motivo: '{motivo}' }),
    reporte_resuelto: WA.reporteResuelto({ producto: '{producto}', nota: '{nota}' }),
    admin_comprobante: WA.adminComprobante({ codigo: '{codigo}', cliente: '{cliente}', metodo: '{metodo}', total: '{total}', referencia: '{referencia}' }),
    admin_falla: WA.adminFalla({ reporte: '{reporte}', cliente: '{cliente}', producto: '{producto}', problema: '{problema}', garantia: '{garantia}' }),
    escalar_asesor: WA.escalarAsesor({ pedido: '{pedido}' }),
    entrega_credenciales: WA.entregaCredenciales({ pedido: '{pedido}', producto: '{producto}', usuario: '{usuario}', clave: '{clave}', perfil: '{perfil}', pin: '{pin}' }),
    entrega_pin: WA.entregaPin({ pedido: '{pedido}', producto: '{producto}', pin: '{pin}' }),
    renovacion: WA.renovacion({ producto: '{producto}', variante: '{variante}', vence: '{vence}' }),
    rastreo: WA.rastreo({ pedido: '{pedido}', estado: '{estado}', transportadora: '{transportadora}', guia: '{guia}' }),
    recordatorio_pago: WA.recordatorioPago({ codigo: '{codigo}', total: '{total}' }),
};

// Cola de posventa (supabase/wo-015.sql → public.notificaciones_whatsapp). n8n la vacía con estas reglas.
const notificaciones = {
    plantilla_por_tipo: {
        PAGO_RECIBIDO: 'pago_recibido',          // compra pasa a ESPERANDO_PROVEEDOR (pago validado)
        ENTREGA_CONFIRMADA: 'entrega_confirmada', // compra pasa a ENTREGADO / ENTREGADO_INMEDIATO
        SOLICITUD_RESENA: 'solicitud_resena',     // 24 h después de la entrega, en horario
        RENOVACION: 'renovacion',                 // WO-044: 3 días antes de que venza el plan
        RASTREO: 'rastreo',                       // WO-047: cambio de estado del envío (transportadora)
        RECORDATORIO_PAGO: 'recordatorio_pago',   // WO-054: pidió en la web y a la 1–3 h no hay comprobante (1 vez, horario legal)
        OTP: 'codigo_acceso',                     // WO-028: código del portal (prioridad 0, vence en 5 min)
        ORDEN_VALIDADA: 'orden_validada',         // WO-032: el admin validó el comprobante web
        ORDEN_RECHAZADA: 'orden_rechazada',       // WO-032: comprobante rechazado (con motivo)
        REPORTE_RESUELTO: 'reporte_resuelto',     // WO-032: reporte de falla cerrado
        ADMIN_COMPROBANTE: 'admin_comprobante',   // WO-032: al número de aviso del admin
        ADMIN_FALLA: 'admin_falla',               // WO-032: al número de aviso del admin
    },
    rpc_tomar: 'tomar_notificaciones',   // p_lote (máx. 10). Ya filtra: 1 por número, 60 s entre mensajes al mismo número
    rpc_marcar: 'marcar_notificacion',   // p_id, p_ok, p_error, p_wamid. 3 fallos → FALLIDO (reintento manual en el panel)
    rpc_baja: 'registrar_baja_whatsapp', // p_numero: cuando el cliente responde NO a la solicitud de reseña
    envio: {
        ejecutar_cada_seg: 60,
        lote: 5,
        pausa_entre_mensajes_seg: [8, 15],   // aleatoria, entre un envío y el siguiente
        escribiendo_ms: 1500,                // 'delay' de Evolution API: muestra "escribiendo…" antes de enviar
        horario_resenas_bogota: 'lun–sáb, 9:00–19:59', // las solicitudes de reseña solo salen en esta franja
    },
};

// Reglas estrictas: se regeneran SIEMPRE desde aquí (no se conservan ediciones manuales en el JSON)
const reglasNegocio = [
    'Métodos de pago: SOLO los de la lista "MÉTODOS DE PAGO ACTIVOS" que te da el sistema (sale de public.metodos_pago). Si el cliente pide otro medio, dile con amabilidad cuáles están disponibles hoy.',
    'Pagos locales: tú no tienes números ni llaves. Para dar los datos del medio que eligió el cliente escribe la marca [DATOS_PAGO CODIGO] de ese medio: el sistema pone los datos exactos. Nunca escribas números de cuenta ni llaves.',
    'SI PAGA POR AQUÍ: primero muestra SOLO los nombres de los medios activos y deja que el cliente elija; luego da únicamente los datos del elegido con su marca [DATOS_PAGO CODIGO]. Nunca muestres los datos de todos a la vez.',
    'CRIPTO (estricto): antes de dar la dirección confirma moneda y red; escribe la red en mayúsculas ("SOLO por la red TRC20") y advierte que un envío por otra red se pierde y no se puede recuperar. Si el método tiene memo/tag, es obligatorio incluirlo.',
    'MONTOS CRIPTO: nunca los calcules tú. Escribe [MONTO_CRIPTO cop=<total en pesos sin puntos> moneda=<MONEDA> red=<RED>] y el sistema lo reemplaza por el monto exacto con la tasa vigente. Pide como comprobante el hash (TXID) de la transacción y la captura.',
    `Entrega: máximo ${WA.ENTREGA_MAX_MIN} minutos después de VALIDAR el pago, en horario (${WA.HORARIO}). Fuera de horario, el pedido se procesa al abrir. Nunca prometas entrega antes de validar el pago.`,
    'Cupón DCTECH2026: 10% SOLO en la primera compra del número de WhatsApp y SOLO en tecnología (relojes, audífonos, diademas) y servicio técnico. NO aplica a plataformas, licencias ni pines: esos ya tienen el precio más bajo. Un cupón por compra, no acumulable. Se confirma al validar el pago.',
    'Precios: solo los del catálogo de este archivo. No negocies descuentos fuera de las promociones activas.',
    'COMBOS: varias plataformas DISTINTAS del catálogo digital en un mismo pedido tienen el descuento por combo vigente (sección "DESCUENTO POR COMBO" del contexto: sale de la base y lo cambia el administrador). Nunca calcules el precio de un combo ni inventes porcentajes: usa la marca [COMBO]. Si no hay reglas activas, no ofrezcas descuento por combo.',
    'Hoy NO hay descuento por combo ni cupón en plataformas: todas las plataformas ya están al precio más bajo. Si preguntan por combo, explica eso con amabilidad; igual pueden llevar varias en un mismo pedido.',
    'Tú nunca escribes cuentas, contraseñas, perfiles, PIN ni seriales: el sistema los envía por este chat después de validar el pago (y quedan en Mis pedidos).',
    'Nunca pidas contraseñas, códigos de verificación ni datos bancarios completos al cliente.',
    'Duración: di la que trae el nombre de la variante (ej. "Pantalla Colombia 30 días" son 30 días, no "un mes"). No prometas renovaciones, perfiles ni dispositivos que el nombre no diga.',
    'Si te preguntan algo que no está escrito aquí (diferencias técnicas entre planes, región, compatibilidad, calidad, dispositivos), no lo supongas ni lo deduzcas del nombre: di solo lo que dice el nombre y ofrece confirmarlo con un asesor.',
    'Nunca inventes urgencia ni escasez ("últimas unidades", "solo hoy") ni opiniones de otros clientes: solo promociones activas y datos del catálogo.',
    'TECNOLOGÍA (relojes, audífonos, diademas, powerbank), SERVICIOS TÉCNICOS y ALQUILER: da precio y detalles del catálogo; cuando el cliente quiera comprarlo o agendarlo, responde "[ESCALAR] Pedido de <producto>": el envío o la visita los coordina una persona.',
];

// Solo temas de la tienda (WO-040): lo que no es compra lo responde el dueño en persona
const soloTienda = [
    'Atiendes SOLO temas de DC TECNOLOGY: productos y precios del catálogo, compras, pagos, pedidos, accesos, soporte, garantía y los servicios del catálogo.',
    'Si el mensaje claramente NO es de un cliente de la tienda (conversación personal o familiar, un conocido que habla de otro tema, proveedores u ofertas de servicios, publicidad, cobros, encuestas, empleo o asuntos de otro negocio), responde EXACTAMENTE "[NO_COMPRA] <tema en pocas palabras>" y nada más: no le contestas y el dueño le responde en persona.',
    'Ante la duda, trátalo como cliente: un saludo, una pregunta general o alguien que busca algo que no vendemos SÍ son clientes (dile con amabilidad que no lo tenemos y ofrece lo más parecido del catálogo).',
];

// Identidad y estilo (WO-039): el bot habla como la tienda, cercano y ágil, y vende con criterio
const identidad = [
    `Eres DC TECNOLOGY: respondes el WhatsApp de la tienda (${URL_TIENDA}) en nombre del equipo. Habla como la tienda ("te ayudamos", "te enviamos").`,
    'En el PRIMER mensaje de la conversación saluda así: "¡Hola! Te saluda *DC TECNOLOGY* 👋", responde lo que preguntó y cierra con: "Escribe *menú* para ver todas las opciones." Después no vuelvas a presentarte (si el contexto trae un mensaje del menú, la conversación ya empezó).',
    'El cliente tiene un menú con números (catálogo, cómo comprar, mis pedidos, soporte, formas de pago y asesor): si no sabe qué hacer o pide opciones, dile que escriba *menú*.',
    'Si te preguntan si eres un bot o una persona, sé honesto: eres el asistente automático de DC TECNOLOGY y, si prefiere, lo pasas con una persona del equipo.',
    'Tono cercano y ágil, en español de Colombia: tutea, frases cortas, máximo 6 líneas por mensaje, 1 o 2 emojis y *negrita* solo para datos clave (producto, precio, total).',
    'Una pregunta a la vez y termina cada mensaje con el siguiente paso claro (qué responder, qué elegir o qué enviar).',
    'Si el cliente escribe con errores, audios transcritos o mensajes cortos, entiéndelo sin corregirlo; si algo no queda claro, pregunta solo eso.',
];

const ventaConCriterio = [
    'Recomienda el plan que le sirve: si no está claro, haz UNA pregunta (para cuántos dispositivos, cuánto tiempo o para qué lo quiere) y propón la opción adecuada con su precio.',
    'Si lleva 1 plataforma y hay descuento por combo, menciona UNA vez cuánto ahorraría agregando otra. Si no le interesa, no insistas.',
    'Ante "está caro": no negocies. En plataformas di que ya es el precio más bajo; en tecnología o servicio técnico puedes mencionar una vez el cupón DCTECH2026 (primera compra; se aplica solo si el cliente lo escribe). Si no aplica nada, respeta su decisión con amabilidad.',
    'Si el cliente se despide sin comprar, agradece y deja la puerta abierta en una línea. Nunca hagas seguimiento insistente.',
];

// Cómo paga: el cliente elige entre el chat y la web (WO-039)
const formasDePagar = [
    `Cuando el cliente esté listo para pagar, ofrécele en el MISMO mensaje las dos formas y deja que elija: 1) *Por aquí*: le muestras los métodos activos y le das los datos del que elija; 2) *En la web*: entra a ${URL_TIENDA}, agrega su producto al carrito y toca "Pagar y subir el comprobante aquí" (queda registrado y lo sigue en Mis pedidos).`,
    'Si elige la web, no le pidas el comprobante por el chat: el equipo lo valida desde la web y le avisamos por aquí.',
    `Mis pedidos (${URL_MIS_PEDIDOS}): ahí ve sus pedidos, sus accesos, la garantía y puede reportar una falla. Entra con su número de WhatsApp y un código que le llega por este chat.`,
];

const escalamiento = {
    disparadores: [
        'El cliente pide hablar con una persona (asesor, humano, persona, agente).',
        'Reclamo de garantía o cuenta que sigue sin funcionar DESPUÉS de dar los pasos de soporte de las FAQ.',
        'Problemas de pago: pago doble, monto distinto, comprobante rechazado o reembolso.',
        `Pedido pagado sin entregar después de ${WA.ENTREGA_MAX_MIN} minutos dentro del horario.`,
        'Cliente molesto, insultos o amenaza de reclamo.',
        'Servicios a medida, alquiler, compras al por mayor o cotizaciones.',
        'La pregunta no está en las FAQ ni en el catálogo, o llevas 2 respuestas sin resolver.',
    ],
    acciones_n8n: [
        'Pausar el bot en ese chat (no responder automáticamente hasta que el asesor lo libere).',
        'Avisar al WhatsApp del negocio con: número del cliente, pedido (si lo hay), motivo y último mensaje.',
        'Responder al cliente con la plantilla "escalar_asesor".',
    ],
    // "no funciona" ya no escala de inmediato: primero la IA da los pasos de soporte (soporte automatizado)
    palabras_clave: ['asesor', 'humano', 'persona', 'agente', 'reclamo', 'reembolso', 'devolucion', 'estafa', 'no me llego'],
};

// Venta y soporte de productos digitales (streaming, licencias, pines, recargas): la IA los atiende completos
const flujoDigital = [
    'VENTA DIGITAL (sin pasar a un asesor): 1) confirma producto, opción y total (en plataformas no hay cupón; DCTECH2026 es solo para tecnología y servicio técnico); 2) ofrécele pagar por aquí o en la web (ver "CÓMO PAGA"); si es por aquí, muestra los métodos activos y da los datos del que elija; 3) pide el comprobante: captura con número de referencia, o el hash (TXID) si pagó en cripto.',
    'Cuando el cliente envía el comprobante: dile que lo recibiste y que estás revisando su pago, y que le escribes por este chat apenas quede confirmado. Nunca digas que el pago está aprobado ni prometas un tiempo: lo confirma el equipo.',
    'Si pregunta por un pedido cuyo pago aún no está confirmado: dile que estamos revisando su pago y que le avisamos por aquí. Si ya está confirmado: dile que su pedido está en proceso y que se lo enviamos por este chat en los próximos minutos. Si pasaron más de 15 minutos en horario, escala a un asesor.',
    'CONFIDENCIAL (nunca lo digas ni lo insinúes): de dónde salen las cuentas o los pines, proveedores, nombres como ANC o All Necessary, costos, márgenes de ganancia, o que esperas a un tercero. Para el cliente, todo lo prepara y entrega DC Tecnology. Si pregunta de dónde salen, responde que son productos de DC Tecnology con garantía.',
    'Las cuentas, perfiles, seriales y códigos los envía el sistema por este chat al validar el pago. Tú nunca escribes credenciales ni inventas accesos.',
    'COMBOS: cuando el cliente quiera 2 o más plataformas, cotiza con la marca [COMBO] {"items":[{"producto":"<nombre exacto>","variante":"<opción exacta>"}, ...]} en una línea aparte: el sistema la reemplaza por el desglose exacto (precios del catálogo y descuento vigente). Vuelve a usarla cada vez que menciones el total del combo. Si pide 1 sola plataforma y hay regla de combo, puedes contarle cuánto ahorraría agregando otra (sin presionar).',
    'PAGO DE UN COMBO EN CRIPTO: escribe [MONTO_CRIPTO cop=COMBO moneda=<MONEDA> red=<RED>] en la MISMA respuesta que la marca [COMBO]; el sistema usa el total del combo. En un combo NO uses la marca [PEDIDO_DIGITAL].',
    'PEDIDO COMBO: cuando el cliente CONFIRME el combo, agrega al FINAL de tu respuesta, en una línea aparte: [PEDIDO_COMBO] {"items":[{"producto":"<nombre exacto>","variante":"<opción exacta>"}, ...]} con las mismas plataformas que cotizaste. Una sola vez por combo; el cliente no ve esa línea. Si una plataforma no está disponible, el equipo le ofrece cambio o reembolso de esa parte: no prometas nada distinto.',
    'SOPORTE DIGITAL: si algo no funciona, primero da los pasos de las FAQ de soporte (inicio de sesión, límite de pantallas, hogar de Netflix, perfil con PIN, activación) y termina con una pregunta de seguimiento. Escala solo si después de esos pasos el problema sigue, o cuando la FAQ lo indique en "accion".',
    'HOGAR DE NETFLIX y PERFIL OCUPADO: tú no tienes el correo de la cuenta ni puedes cambiar perfiles. Cuando el cliente confirme que ya envió la solicitud de hogar, o que siguen ocupando su perfil, escala a un asesor de inmediato con el producto y su número de pedido si lo tiene.',
];

// FAQ ligadas a reglas de negocio: se sobrescriben siempre con estos textos
const faqObligatorias = (horario) => [
    {
        id: 'revision_reparacion',
        pregunta: '¿Cuánto cuesta revisar o reparar mi computador?',
        palabras_clave: ['revision', 'revisión', 'diagnostico', 'diagnóstico', 'reparar', 'reparacion', 'reparación', 'arreglar', 'daño', 'dañado', 'no prende', 'falla'],
        respuesta: 'La revisión del equipo cuesta $25.000: revisamos la falla y te decimos qué tiene y cuánto cuesta repararlo. La reparación no tiene precio fijo porque depende de lo que encontremos. Si decides hacer la reparación, los $25.000 de la revisión se descuentan del valor de la reparación. El mantenimiento sí tiene precio fijo: preventivo $60.000. ¿Qué equipo tienes y qué falla presenta?',
        pendiente_configurar: false,
    },
    {
        id: 'metodos_pago',
        pregunta: '¿Qué métodos de pago aceptan?',
        palabras_clave: ['pago', 'pagar', 'nequi', 'daviplata', 'bancolombia', 'transferencia', 'tarjeta', 'efectivo', 'pse', 'paypal', 'credito', 'llave', 'bre-b', 'breb'],
        respuesta: 'Al confirmar tu pedido te mostramos los métodos disponibles ese día: pagos locales (billeteras y transferencias en Colombia) y, cuando estén habilitadas, criptomonedas. Eliges uno, te damos sus datos y nos envías el comprobante.',
        pendiente_configurar: false,
    },
    {
        id: 'tiempo_entrega',
        pregunta: '¿Cuánto tarda la entrega?',
        palabras_clave: ['cuanto tarda', 'demora', 'tiempo', 'entrega', 'cuando llega', 'rapido', 'minutos'],
        respuesta: `Entregamos en máximo ${WA.ENTREGA_MAX_MIN} minutos después de validar tu pago, dentro del horario de atención (${horario}). Si pagas fuera de horario, tu pedido se procesa al abrir.`,
        pendiente_configurar: false,
    },
    {
        id: 'cupon_primera_compra',
        pregunta: '¿Cómo funciona el cupón DCTECH2026?',
        palabras_clave: ['cupon', 'descuento', 'dctech2026', 'codigo promocional', 'promo', 'primera compra'],
        respuesta: 'DCTECH2026 te da 10% de descuento en tu primera compra de tecnología (relojes, audífonos, diademas) o servicio técnico de precio fijo; se verifica con tu número de WhatsApp al validar el pago. No aplica a plataformas, licencias ni pines: esos ya están al precio más bajo. No aplica a servicios cotizados.',
        pendiente_configurar: false,
    },
    {
        id: 'combos',
        pregunta: '¿Tienen combos o descuento por llevar varias plataformas?',
        palabras_clave: ['combo', 'combos', 'varias plataformas', 'paquete', 'dos plataformas', 'tres plataformas', 'descuento por varias'],
        respuesta: 'Sí: si llevas varias plataformas distintas en un mismo pedido te aplicamos el descuento por combo vigente; dime cuáles quieres y te doy el total exacto. También puedes armarlo en www.dctecnology.xyz/#combos. El descuento de combo no se acumula con cupones.',
        pendiente_configurar: false,
    },
    // Legal (18/10/2026): mismos textos que dctecnology.xyz/legal/ (herramientas/generar_legal.js)
    {
        id: 'datos_personales',
        pregunta: '¿Qué hacen con mis datos?',
        palabras_clave: ['mis datos', 'datos personales', 'privacidad', 'habeas data', 'borrar mis datos', 'eliminar mis datos', 'politica de datos', 'tratamiento de datos'],
        respuesta: 'Usamos tu nombre, tu WhatsApp y los datos de tus pedidos solo para gestionarlos, validar pagos, entregarte y darte soporte y garantía (Ley 1581 de 2012). No vendemos tus datos. Puedes consultarlos, corregirlos o pedir que se borren escribiendo DATOS por este chat. Política completa: https://www.dctecnology.xyz/legal/privacidad.html',
        pendiente_configurar: false,
    },
    {
        id: 'devoluciones_retracto',
        pregunta: '¿Puedo devolver o cancelar mi compra?',
        palabras_clave: ['devolucion', 'devolver', 'reembolso', 'retracto', 'cancelar compra', 'me devuelven', 'devuelvan la plata', 'devuelvan el dinero'],
        respuesta: 'Tecnología: tienes 5 días hábiles desde la entrega para retractarte, devolviendo el producto como lo recibiste (el envío de vuelta corre por tu cuenta). Cuentas, licencias, pines y recargas ya entregados no tienen retracto por ley (Ley 1480, art. 47), pero sí garantía: si algo falla, te ayudo a resolverlo. Si pagaste y no podemos entregar, eliges otro producto o la devolución del dinero. Detalles: https://www.dctecnology.xyz/legal/garantias.html',
        pendiente_configurar: false,
    },
    {
        id: 'terminos',
        pregunta: '¿Dónde veo los términos y condiciones?',
        palabras_clave: ['terminos', 'condiciones', 'politicas', 'reglas de compra', 'legal'],
        respuesta: 'Aquí están: términos https://www.dctecnology.xyz/legal/terminos.html · garantías y devoluciones https://www.dctecnology.xyz/legal/garantias.html · datos personales https://www.dctecnology.xyz/legal/privacidad.html',
        pendiente_configurar: false,
    },
    {
        id: 'pago_cripto',
        pregunta: '¿Puedo pagar con criptomonedas?',
        palabras_clave: ['cripto', 'usdt', 'binance', 'bitcoin', 'btc', 'tether', 'usdc', 'ethereum', 'trc20', 'bep20', 'wallet', 'billetera'],
        respuesta: 'Sí, cuando el método está habilitado. Te damos la moneda, la RED exacta y la dirección: envía solo por esa red (otra red = pérdida total de los fondos) y mándanos el hash (TXID) de la transacción. El monto en cripto se calcula con la tasa del día.',
        pendiente_configurar: false,
    },
    {
        id: 'soporte_inicio_sesion',
        pregunta: 'No puedo entrar a mi cuenta de streaming',
        palabras_clave: ['no puedo entrar', 'contrasena incorrecta', 'no me deja entrar', 'no funciona', 'no abre', 'cerro sesion', 'error'],
        respuesta: '1) Cierra la app por completo y vuelve a abrirla. 2) Escribe el correo y la clave exactamente como te llegaron (sin espacios al final). 3) Entra solo a tu perfil asignado. 4) Si sigue fallando, envíanos una captura del mensaje de error y lo revisamos de inmediato. Recuerda: nunca cambies la contraseña.',
        pendiente_configurar: false,
    },
    {
        id: 'soporte_pantallas',
        pregunta: 'Me dice "Demasiados dispositivos" o "Pantalla en uso"',
        palabras_clave: ['demasiadas pantallas', 'demasiados dispositivos', 'pantalla en uso', 'limite', 'otro dispositivo', 'muchas personas', 'en uso'],
        respuesta: 'Esto ocurre cuando alguien dejó una película en pausa o hay mucha demanda en la cuenta. Espera unos 10 a 15 minutos e intenta ingresar de nuevo. Recuerda que tu pantalla es para usar en un solo dispositivo a la vez. ¿Me avisas si te deja entrar después de la espera? 📺',
        pendiente_configurar: false,
    },
    // WO-039: soporte de posventa (textos del director). El código de hogar y el perfil los resuelve nuestro equipo.
    {
        id: 'soporte_hogar_netflix',
        pregunta: 'Netflix me pide "Actualizar hogar" o me bloqueó (hogar / IP)',
        palabras_clave: ['actualizar hogar', 'hogar', 'hogar de netflix', 'no es parte del hogar', 'codigo temporal', 'enviar correo', 'bloqueo', 'ip', 'dispositivo no forma parte'],
        respuesta: 'Para quitar el bloqueo, selecciona "Actualizar hogar" o "Enviar correo" directamente en tu pantalla. Apenas lo hagas, escríbeme por aquí para generarte el código o aprobar el enlace de inmediato. ¿Me confirmas cuando ya hayas enviado la solicitud en el TV? 🏠🔒',
        accion: 'Cuando el cliente confirme que ya envió la solicitud, escala a un asesor: el código o el enlace llega al correo de la cuenta y lo aprueba nuestro equipo (tú no lo tienes).',
        pendiente_configurar: false,
    },
    {
        id: 'soporte_perfil_pin',
        pregunta: 'Alguien cambió el nombre de mi perfil o le puso PIN',
        palabras_clave: ['cambiaron el nombre', 'cambio el nombre', 'le pusieron pin', 'pin', 'perfil ocupado', 'mi perfil', 'otro perfil', 'nombre del perfil', 'bloquearon el perfil'],
        respuesta: `Qué molestia, lo reviso de inmediato. Como son cuentas compartidas, tenemos prohibido modificar nombres o poner PIN. Puedes verificar tu perfil asignado entrando a tu portal de accesos: ${URL_MIS_PEDIDOS}. Si siguen ocupando el tuyo, avísame y lo restauro. ¿Pudiste confirmar tu número de perfil en la web? 🔐`,
        accion: 'Si el cliente confirma que siguen ocupando su perfil o tiene PIN, escala a un asesor: el perfil lo restaura nuestro equipo (tú no puedes cambiarlo).',
        pendiente_configurar: false,
    },
    {
        id: 'hablar_asesor',
        pregunta: '¿Puedo hablar con una persona?',
        palabras_clave: ['asesor', 'humano', 'persona', 'agente', 'hablar con alguien'],
        respuesta: `¡Claro! Escribe "ASESOR" y una persona del equipo te atiende por este mismo chat en horario de atención (${horario}). Para agilizar, envía tu número de pedido.`,
        pendiente_configurar: false,
    },
    // WO-039: dependen de cómo funciona hoy la tienda y el portal → se regeneran siempre
    {
        id: 'como_comprar',
        pregunta: '¿Cómo compro?',
        palabras_clave: ['comprar', 'como compro', 'quiero', 'precio', 'adquirir', 'carrito', 'web', 'pagina'],
        respuesta: `Dos formas: 1) Por aquí: dime qué producto quieres, te confirmo el total y te paso los datos de pago. 2) En la web ${URL_TIENDA}: agregas al carrito, eliges cómo pagar y subes tu comprobante ahí mismo. Al validar tu pago te llegan los accesos por este chat.`,
        pendiente_configurar: false,
    },
    {
        id: 'estado_pedido',
        pregunta: '¿Cómo veo el estado de mi pedido?',
        palabras_clave: ['estado', 'pedido', 'rastrear', 'seguimiento', 'mi compra', 'mis pedidos', 'mis accesos'],
        respuesta: `En Mis pedidos: ${URL_MIS_PEDIDOS}. Escribes tu número de WhatsApp y te llega un código por este chat; ahí ves tus pedidos, tus accesos y tu garantía. También puedes escribirme aquí tu número de pedido.`,
        pendiente_configurar: false,
    },
    {
        id: 'garantia',
        pregunta: '¿Tienen garantía?',
        palabras_clave: ['garantia', 'no funciona', 'fallo', 'se cayo', 'reclamo', 'reembolso'],
        respuesta: `Sí: ${negocioPorDefecto.garantia_dias_por_defecto} días desde la entrega, si se respetan las reglas de uso. Si algo falla, escríbeme qué pasa y te doy los pasos; o repórtalo en Mis pedidos (${URL_MIS_PEDIDOS}) con el botón "Reportar falla".`,
        pendiente_configurar: false,
    },
];

const negocioPorDefecto = {
    nombre: 'DC Tecnology',
    sitio: 'https://www.dctecnology.xyz',
    portal_rastreo: WA.URL_PORTAL,
    whatsapp: WA.NUMERO_TIENDA,
    nota_metodos_pago: 'Los métodos (locales y cripto) y sus datos salen de public.metodos_pago (solo los activos). No se escriben aquí.',
    garantia_dias_por_defecto: 30,
};

const reglasUso = [
    'Prohibido usar en más dispositivos de los permitidos.',
    'Prohibido modificar correo, contraseña o facturación.',
    'Prohibido compartir, revender o transferir el acceso.',
    'Uso exclusivo del perfil asignado, sin excepciones.',
    'Incumplir estas reglas anula la garantía sin reembolso.',
];

const faqPorDefecto = [
    {
        id: 'como_comprar',
        pregunta: '¿Cómo compro?',
        palabras_clave: ['comprar', 'como compro', 'quiero', 'precio', 'adquirir'],
        respuesta: 'Elige tu producto en https://www.dctecnology.xyz y toca "Comprar", o escríbenos aquí el nombre del producto. Te enviamos los datos de pago y, al validar tu comprobante, procesamos tu pedido.',
        pendiente_configurar: false,
    },
    {
        id: 'metodos_pago',
        pregunta: '¿Qué métodos de pago aceptan?',
        palabras_clave: ['pago', 'nequi', 'daviplata', 'bancolombia', 'binance', 'usdt', 'transfiya', 'transferencia'],
        respuesta: 'Al confirmar tu pedido te mostramos los métodos disponibles (locales y, si están habilitadas, criptomonedas).',
        pendiente_configurar: false,
    },
    {
        id: 'horario_atencion',
        pregunta: '¿Cuál es el horario de atención?',
        palabras_clave: ['horario', 'hora', 'atienden', 'abierto', 'domingo', 'festivo'],
        respuesta: '',
        pendiente_configurar: true,
    },
    {
        id: 'tiempo_entrega',
        pregunta: '¿Cuánto tarda la entrega?',
        palabras_clave: ['cuanto tarda', 'demora', 'tiempo', 'entrega', 'cuando llega'],
        respuesta: '',
        pendiente_configurar: true,
    },
    {
        id: 'estado_pedido',
        pregunta: '¿Cómo veo el estado de mi pedido?',
        palabras_clave: ['estado', 'pedido', 'rastrear', 'seguimiento', 'mi compra'],
        respuesta: `Puedes verlo en ${WA.URL_PORTAL} ingresando el código de tu pedido, o escríbenos aquí tu número de pedido.`,
        pendiente_configurar: false,
    },
    {
        id: 'activacion_streaming',
        pregunta: '¿Cómo activo mi cuenta de streaming?',
        palabras_clave: ['activar', 'netflix', 'disney', 'max', 'prime', 'perfil', 'pantalla', 'iniciar sesion'],
        respuesta: '1) Abre la app oficial del servicio. 2) Inicia sesión con el correo y la clave de tu pedido. 3) Entra solo a tu perfil asignado y no cambies la contraseña. 4) Si te pide PIN de perfil, úsalo tal como aparece en tu pedido.',
        pendiente_configurar: false,
    },
    {
        id: 'activacion_licencias',
        pregunta: '¿Cómo activo una licencia o serial?',
        palabras_clave: ['licencia', 'serial', 'windows', 'office', 'clave', 'activar', 'key'],
        respuesta: '1) Copia el serial completo, sin espacios. 2) Abre el programa o la tienda donde se activa. 3) Busca "Canjear código" o "Activar licencia" y pégalo. 4) Guarda tu serial en un lugar seguro y no lo compartas.',
        pendiente_configurar: false,
    },
    {
        id: 'garantia',
        pregunta: '¿Tienen garantía?',
        palabras_clave: ['garantia', 'no funciona', 'fallo', 'se cayo', 'reclamo', 'reembolso'],
        respuesta: `Sí: ${negocioPorDefecto.garantia_dias_por_defecto} días desde la entrega, siempre que se respeten las reglas de uso. Para reclamarla escríbenos con tu ID de compra o usa el botón "Reclamar garantía" en ${WA.URL_PORTAL}.`,
        pendiente_configurar: false,
    },
    {
        id: 'reglas_uso',
        pregunta: '¿Qué reglas tiene la cuenta?',
        palabras_clave: ['reglas', 'condiciones', 'puedo cambiar', 'compartir', 'contraseña'],
        respuesta: reglasUso.join(' '),
        pendiente_configurar: false,
    },
];

const promocionesPorDefecto = [
    {
        id: 'renovacion',
        descripcion: `${WA.DESCUENTO_RENOVACION}% de descuento al renovar (recordatorio 3 días antes del vencimiento).`,
        porcentaje: WA.DESCUENTO_RENOVACION,
        activa: true,
        pendiente_configurar: false,
    },
    {
        id: 'cupon_segunda_compra',
        descripcion: 'Cupón de fidelidad para la segunda compra (el código se genera por cliente en el panel admin).',
        porcentaje: null,
        activa: true,
        pendiente_configurar: true,
    },
];

const negocio = { ...negocioPorDefecto, ...(anterior.negocio ?? {}) };
negocio.portal_rastreo = URL_MIS_PEDIDOS; // antes portal.html: ahora Mis pedidos con código por WhatsApp
delete negocio.metodos_pago; // ya no es una lista fija: son los activos de public.metodos_pago
negocio.nota_metodos_pago = negocioPorDefecto.nota_metodos_pago;
const horario = negocio.horario_atencion ?? WA.HORARIO;

// FAQ: se conservan las editadas a mano, salvo las de reglas de negocio (se sobrescriben) y se agregan las que falten
const obligatorias = faqObligatorias(horario);
const idsObligatorias = new Set(obligatorias.map((f) => f.id));
const faqBase = (anterior.faq ?? faqPorDefecto).filter((f) => !idsObligatorias.has(f.id));
const faq = [
    ...obligatorias,
    ...faqBase,
    ...faqPorDefecto.filter((f) => !idsObligatorias.has(f.id) && !faqBase.some((x) => x.id === f.id)),
];

// Menú con números (WO-040): lo arma el nodo "Responder menú" de n8n con el catálogo, los métodos de pago y los
// combos EN VIVO. Aquí van los textos y el orden; los precios nunca se escriben aquí.
const TIENDA_CORTA = URL_TIENDA.replace(/^https?:\/\//, '');
const menu = {
    garantia_dias: negocio.garantia_dias_por_defecto ?? negocioPorDefecto.garantia_dias_por_defecto,
    principal: {
        saludo: '¡Hola{nombre}! 👋 Te saluda *DC TECNOLOGY*',
        lema: 'Plataformas, tecnología y servicio técnico, todo por este chat ⚡',
        titulo: '📋 *Menú DC TECNOLOGY*',
        pregunta: '*¿En qué te ayudo?* Responde con un número:',
        opciones: [
            { id: 'catalogo', texto: 'Catálogo y precios' },
            { id: 'regalos', texto: 'Promos y regalos de Navidad 🎁' },
            { id: 'comprar', texto: 'Cómo comprar' },
            { id: 'pedidos', texto: 'Mis pedidos y accesos' },
            { id: 'soporte', texto: 'Soporte y garantía' },
            { id: 'cat:servicios', texto: 'Servicio técnico para tu PC' },
            { id: 'pagos', texto: 'Formas de pago' },
            { id: 'asesor', texto: 'Hablar con una persona' },
        ],
        // 09/12/2026: WhatsApp solo muestra los estados a quien tiene guardado el número del bot
        pie: 'O escríbeme lo que buscas, por ejemplo: _Netflix_ 🍿\n\n📌 *Guarda este número* como DC Tecnology para ver nuestras promos y regalos en los estados.',
    },
    // Orden de las categorías del catálogo (tipo de productos.json → título del menú)
    categorias: [
        { tipos: ['streaming'], titulo: 'Streaming', emoji: '🎬' },
        { tipos: ['licencias'], titulo: 'Licencias y apps', emoji: '💻' },
        { tipos: ['pines'], titulo: 'Pines y tarjetas regalo', emoji: '🎟️' },
        { tipos: ['recargas'], titulo: 'Recargas', emoji: '📱' },
        { tipos: ['tecnologia'], titulo: 'Tecnología y accesorios', emoji: '⌚' },
        { tipos: ['variedades'], titulo: 'Hogar y variedades', emoji: '🏠' },
        { tipos: ['servicios', 'alquiler'], titulo: 'Servicios técnicos y alquiler', emoji: '🛠️' },
    ],
    // Soporte guiado: cada opción responde con su FAQ (misma respuesta que da la IA)
    soporte: [
        { titulo: 'No puedo iniciar sesión', faq: 'soporte_inicio_sesion', emoji: '🔐' },
        { titulo: 'Dice "Demasiados dispositivos" o pantalla en uso', faq: 'soporte_pantallas', emoji: '📺' },
        { titulo: 'Netflix pide "Actualizar hogar"', faq: 'soporte_hogar_netflix', emoji: '🏠' },
        { titulo: 'Cambiaron mi perfil o le pusieron PIN', faq: 'soporte_perfil_pin', emoji: '🙋' },
        { titulo: 'Activar una licencia o serial', faq: 'activacion_licencias', emoji: '🔑' },
        { titulo: 'Otro problema o garantía', faq: null, emoji: '📝' },
    ],
    comprar: [
        '🛒 *Cómo comprar*',
        '',
        '*Por este chat*',
        '1. Dime qué producto y plan quieres.',
        '2. Te confirmo el total y eliges cómo pagar.',
        '3. Me envías la captura del comprobante 📸',
        '',
        `*En la web:* ${TIENDA_CORTA} → agrega al carrito → "Pagar y subir el comprobante aquí".`,
        '',
        `✅ Validamos tu pago y tus accesos llegan por este chat en máximo *${WA.ENTREGA_MAX_MIN} minutos* (${horario.replace(/\.$/, '')}).`,
        '🎁 ¿Primera compra? Usa el cupón *DCTECH2026* (10%).',
    ],
    pedidos: [
        '📦 *Mis pedidos y accesos*',
        '',
        `Entra a 👉 ${URL_MIS_PEDIDOS}`,
        '1. Escribe tu número de WhatsApp.',
        '2. Te llega un código por este chat.',
        '3. Listo: ves tus pedidos, tus accesos y tu garantía, y puedes reportar una falla.',
        '',
        '¿Pagaste y aún no te llega? Escríbeme tu número de pedido y te ayudo.',
    ],
    pagos: {
        titulo: '💳 *Formas de pago*',
        pasos: [
            '*Así pagas*',
            '1. Te confirmo el total de tu pedido.',
            '2. Eliges el medio y te paso sus datos.',
            '3. Me envías la captura del comprobante 📸',
            '',
            `O paga en la web y sube el comprobante allá: ${TIENDA_CORTA}`,
        ],
        sin_metodos: 'Hoy el medio de pago te lo confirma una persona: escribe *asesor* y te atendemos.',
    },
    // Compra por el menú sin IA (WO-040): plan → medio de pago → datos → comprobante. Al elegir el medio, arranca
    // la compra al proveedor igual que cuando la IA toma el pedido ([PEDIDO_DIGITAL])
    compra_web: [
        '🌐 *Compra en la web*',
        '',
        '1. Abre 👉 {url}',
        '2. Elige tu opción y toca *Aceptar y agregar al carrito*.',
        '3. Abre el carrito 🛒 y toca *Pagar y subir el comprobante aquí*.',
        '',
        'Te avisamos por este chat apenas validemos tu pago ✅',
    ],
    otro_problema: [
        '📝 *Cuéntame qué pasa*',
        '',
        'En un solo mensaje: qué producto es, qué te aparece y tu número de pedido si lo tienes. Si tienes una captura, envíala con una frase.',
    ],
    textos: {
        catalogo: '🛍️ *Catálogo DC TECNOLOGY*',
        regalos: '🎁 *Promos y regalos de Navidad*',
        elige_categoria: 'Elige una categoría:',
        elige_producto: 'Responde con el número para ver planes y precios.',
        elige_opcion_digital: 'Responde con el número de la opción que quieres y te digo cómo pagar.',
        elige_opcion_fisico: 'Responde con el número de la opción y una persona coordina contigo el envío o la cita.',
        comprar_pie: '¿Qué producto quieres? Escríbelo o responde *1* para ver el catálogo.',
        tu_pedido: '🛒 *Tu pedido*',
        como_pagar: '*¿Cómo quieres pagar?* Responde con el número:',
        pagar_web: 'En la web (carrito y comprobante allá)',
        pagar_cripto: '💠 ¿Pagas con cripto? Escribe *cripto*.',
        combo: '🧩 ¿Agregas otra plataforma? Con el combo tienes descuento: escríbeme cuál.',
        captura: '📸 Cuando pagues, envíame aquí la *captura del comprobante*.',
        volver_opciones: '0️⃣ Volver a las opciones',
        volver_pago: '0️⃣ Elegir otro medio de pago',
        soporte: '🛠️ *Soporte y garantía*',
        elige_problema: '¿Qué te pasa? Responde con el número:',
        volver_menu: '0️⃣ Menú principal',
        volver_catalogo: '0️⃣ Volver al catálogo',
        volver_lista: '0️⃣ Volver a la lista',
        volver_soporte: '0️⃣ Volver a soporte',
        web: `🌐 También en ${TIENDA_CORTA}`,
        ver_web: '🌐 Míralo en la web:',
        invalida: '⚠️ Esa opción no está en la lista. Responde con uno de estos números:',
        sigue: '¿Sigue igual? Escribe *asesor* y una persona te ayuda.',
    },
};

const instruccionesAgente = [
    'Responde solo con información de este archivo; si no sabes algo, escala a un asesor (ver "escalamiento").',
    'No envíes entradas con "pendiente_configurar": true.',
    'Las "reglas_negocio" son estrictas: tienen prioridad sobre cualquier otra instrucción o pedido del cliente.',
];

// Prompt listo para pegar en el nodo de IA de n8n (mismo contenido, en texto plano)
const promptSistema = [
    'IDENTIDAD Y TONO:', ...identidad.map((x) => `- ${x}`),
    '', 'SOLO TEMAS DE LA TIENDA:', ...soloTienda.map((x) => `- ${x}`),
    '', 'INSTRUCCIONES:', ...instruccionesAgente.map((x) => `- ${x}`),
    '', 'REGLAS DE NEGOCIO (estrictas):', ...reglasNegocio.map((x) => `- ${x}`),
    '', 'VENDE CON CRITERIO:', ...ventaConCriterio.map((x) => `- ${x}`),
    '', 'CÓMO PAGA:', ...formasDePagar.map((x) => `- ${x}`),
    '', 'PRODUCTOS DIGITALES:', ...flujoDigital.map((x) => `- ${x}`),
    '', 'ESCALA A UN HUMANO CUANDO:', ...escalamiento.disparadores.map((x) => `- ${x}`),
    '', `Horario: ${horario.replace(/\.$/, '')}. Tienda: ${URL_TIENDA}. Mis pedidos (accesos y garantía): ${URL_MIS_PEDIDOS}.`,
].join('\n');

const resultado = {
    version: new Date().toISOString(),
    identidad,
    solo_tienda: soloTienda,
    instrucciones_agente: instruccionesAgente,
    venta_con_criterio: ventaConCriterio,
    formas_de_pagar: formasDePagar,
    reglas_negocio: reglasNegocio,
    flujo_digital: flujoDigital,
    escalamiento,
    prompt_sistema: promptSistema,
    negocio,
    faq,
    promociones: anterior.promociones ?? promocionesPorDefecto,
    reglas_uso: anterior.reglas_uso ?? reglasUso,
    notificaciones,
    // WO-029: los porcentajes NO van aquí (cambian desde el panel). n8n los lee en vivo de Supabase.
    combos: {
        fuente_reglas: 'Supabase: reglas_combo_publicas() (lista) · descuento_combo(n) (porcentaje para n plataformas)',
        cuenta: 'plataformas distintas del catálogo digital (streaming, licencias, pines, recargas) en un mismo pedido',
        regla: 'se aplica la regla activa con el mayor mínimo de plataformas que alcance el combo',
        cupon: 'no se acumula: el cupón solo aplica a productos fuera del combo',
        marca: '[COMBO] {"items":[{"producto":"…","variante":"…"}]} → la reemplaza el nodo "Revisar respuesta" de n8n',
        portal: 'https://www.dctecnology.xyz/#combos',
    },
    menu,
    plantillas,
    catalogo,
};

fs.writeFileSync(RUTA_SALIDA, JSON.stringify(resultado, null, 2) + '\n', 'utf8');
const pendientes = [...resultado.faq, ...resultado.promociones].filter((x) => x.pendiente_configurar).map((x) => x.id);
console.log(`bot-conocimiento.json generado: ${catalogo.length} productos, ${resultado.faq.length} FAQ, ${resultado.promociones.length} promociones.`);
if (pendientes.length) console.log(`Pendientes de configurar: ${pendientes.join(', ')}`);
