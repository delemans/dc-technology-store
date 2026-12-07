// herramientas/videos-diciembre-nuevos.mjs — Guiones nuevos (pedido del director el 01/12/2026): presentación del sistema,
// más Navidad, más promociones, instructivos/educativos y fin de año. Reglas: solo datos reales (precios y planes vigentes,
// cupón y combos consultados en la base), solo lo que hoy se puede vender, sin nombrar proveedores y sin prometer tiempos.
// Un video se arma solo si TODOS los productos que muestra están disponibles (si no, no sale en la lista).
import fs from 'node:fs';
import path from 'node:path';

export function guionesNuevos({ base, datos, estiloDe, imgs, minimo, deTipo, cupon, combos, DESTINO, RAIZ }) {
    const CAP = path.join(RAIZ, 'herramientas', 'salida', 'capturas');
    const cap = (n) => (fs.existsSync(path.join(CAP, `${n}.jpg`)) ? `/herramientas/salida/capturas/${n}.jpg` : null);
    const por = (id) => datos.find((x) => x.id === id);
    const cop = (v) => `$${Number(v).toLocaleString('es-CO')}`;
    const desde = (id) => { const x = por(id); return x ? cop(Math.min(...x.planes.map((v) => v.precio))) : null; };
    const plan = (id, re) => { const v = por(id)?.planes.find((p) => re.test(p.nombre)); return v ? cop(v.precio) : null; };
    const R = { gt5: 'reloj-inteligente-smartwatch-gt5-pro-en-acero-inoxidable', p13: 'reloj-inteligente-smartwatch-p13-de-lujo-en-acero-inoxidable', d16: 'reloj-inteligente-smartwatch-d16-con-auriculares-inalambricos-incorporados',
        cr8: 'diademas-inalambricas-cr-8-con-luces-r9s7x', a3s: 'diademas-gamer-a3s-alambrico', sp16: 'auriculares-inalambricos-de-gancho-sp16', m25: 'auriculares-inalambricos-m25-con-powerbank' };
    const hay = (...ids) => ids.every((i) => por(i));
    const frase = (texto, voz, sub, dur = 2.8) => ({ tipo: 'frase', texto, voz, dur, ...(sub ? { sub } : {}) });
    const cat = (etiqueta, titulo, ids, precio, voz, sub) => ({ tipo: 'categoria', etiqueta, titulo, imagenes: imgs(ids), precio, voz, dur: 3.6, ...(sub ? { sub } : {}) });
    const pasos = (titulo, lista, voz, dur = 5.6) => ({ tipo: 'pasos', titulo, pasos: lista, voz, dur });
    const movil = (titulo, captura, voz, sub, dur = 3.6) => ({ tipo: 'movil', titulo, imagen: cap(captura), voz, dur, ...(sub ? { sub } : {}) });
    const logo = (sub, voz) => ({ tipo: 'logo', sub, voz, dur: 3.2 });
    const cta = (texto, voz) => ({ tipo: 'cta', texto, voz, dur: 3 });
    // Presentación, instructivos y fin de año van con los colores de la marca (rojo DC sobre grafito)
    const MARCA = { ...estiloDe('medianoche'), acento: '#FF4B6E', fondo: 'radial-gradient(90% 55% at 82% 0%,#5A0A18 0%,#1A070C 45%,#07080D 100%)' };
    const P = 'Presentación 1080x1920', E = 'Educativos 1080x1920', N = 'Navidad 1080x1920', Q = 'Promociones video 1080x1920', Y = 'Fin de año 1080x1920';
    const V = (carpeta, tema, id, archivo, estilo, musica, diapos, si = true) => (si && diapos.every((d) => d && (d.tipo !== 'movil' || d.imagen) && (d.tipo !== 'categoria' || d.imagenes.length)) && !/null|undefined|Infinity|NaN/.test(JSON.stringify(diapos))
        ? [{ ...base, carpeta: path.join(DESTINO, carpeta), tema, nombre: tema, id, n: id, archivo: `${id}-${archivo}`, estilo: [P, E, Y].includes(carpeta) ? MARCA : estiloDe(estilo), musica, diapos }] : []);
    const combo2 = combos?.find((c) => c.min === 2)?.pct, combo3 = combos?.find((c) => c.min === 3)?.pct;
    const rev = desde('servicio-reparacion-repuestos'), man = desde('servicio-mantenimiento-computadores');
    return [
        /* ---------- Presentación del sistema (lanzamiento oficial: miércoles 9 de diciembre de 2026) ---------- */
        ...V(P, 'Presentación', 'P1', 'presentacion-del-sistema', 'medianoche', 'cine', [
            frase('Llega<br>la <em>nueva era</em>', 'Este miércoles nueve de diciembre llega la nueva era digital de DC Tecnology.', 'Lanzamiento · miércoles 9 de diciembre'),
            movil('Tu nueva <em>tienda</em>', 'inicio', 'Esta es tu nueva tienda: rápida, clara y hecha para tu celular.', 'www.dctecnology.xyz'),
            movil('Precios <em>claros</em>', 'catalogo', 'Ves el catálogo con precios claros y solo lo que está disponible.', 'Solo lo que hay'),
            movil('El regalo <em>perfecto</em>', 'regalos', 'Encuentras el regalo perfecto según la persona y tu presupuesto.', 'Elige persona y presupuesto'),
            movil('Todo <em>explicado</em>', 'ficha', 'Cada producto te muestra su garantía, sus unidades y su precio final.', 'Garantía y unidades a la vista'),
            movil('Tus <em>pedidos</em>', 'cuenta', 'Y revisas tus pedidos y tu garantía solo con tu WhatsApp.', 'Entras con tu WhatsApp'),
            logo('Bienvenido a la nueva era digital', 'Bienvenido a DC Tecnology.'),
            cta('Entra <em>hoy</em>', 'Entra hoy a dctecnology punto xyz.')]),
        ...V(P, 'Presentación', 'P2', 'asi-pides-por-whatsapp', 'bosque', 'ritmo', [
            frase('Pedir por <em>WhatsApp</em><br>ahora es así', 'Desde este miércoles nueve de diciembre, pedir por WhatsApp es así.', 'Lanzamiento · miércoles 9 de diciembre'),
            { tipo: 'chat', titulo: 'Escribe <em>menú</em>', dur: 5.6, voz: 'Escribes menú, y eliges con un número lo que necesitas.', mensajes: [['yo', 'Menú'], ['dc', '¿En qué te ayudo? Responde con un número:\n1️⃣ Catálogo y precios\n2️⃣ Promos y regalos 🎁\n3️⃣ Cómo comprar'], ['yo', '1']] },
            { tipo: 'chat', titulo: 'Elige y <em>paga</em>', dur: 5.4, voz: 'Eliges tu plan, pagas desde tu app y envías la captura.', mensajes: [['dc', `Max (HBO)\n1. Pantalla Estándar: ${plan('hbo-max', /est[aá]ndar 1 mes/i)}`], ['yo', '1'], ['dc', '¿Cómo quieres pagar?\n1️⃣ Nequi 2️⃣ Daviplata 3️⃣ Llave Bre-B']] },
            frase('Y te atiende<br>una <em>persona</em>', 'Y si prefieres, te atiende una persona.', 'Escribe asesor'),
            cta('Escríbenos <em>ya</em>', 'Escríbenos ya a DC Tecnology.')], hay('hbo-max')),
        ...V(P, 'Presentación', 'P3', 'que-hacemos-en-dc', 'rojo', 'ritmo', [
            logo('Lanzamiento · miércoles 9 de diciembre', 'Desde este miércoles nueve de diciembre, DC Tecnology es mucho más que una tienda.'),
            cat('Tecnología', 'Relojes y <em>audífonos</em>', [R.gt5, R.cr8, R.m25], `Desde ${minimo(deTipo('tecnologia'))}`, `Tecnología desde ${minimo(deTipo('tecnologia'))}, con envíos a todo el país.`, 'Envíos a todo el país'),
            cat('Plataformas', 'Series, música y <em>estudio</em>', ['hbo-max', 'spotify-premium', 'canva-pro'], `Desde ${minimo([...deTipo('streaming'), ...deTipo('licencias')])}`, `Plataformas desde ${minimo([...deTipo('streaming'), ...deTipo('licencias')])}, que llegan por WhatsApp.`, 'Llegan por WhatsApp'),
            cat('Servicio técnico', 'Tu PC <em>como nuevo</em>', ['servicio-mantenimiento-computadores', 'servicio-reparacion-repuestos'], `Revisión ${rev}`, `Servicio técnico para tu computador: revisión por ${rev}.`),
            pasos('Y tu <em>negocio</em>', [['🌐', 'Catálogo virtual', 'Con pedidos por WhatsApp'], ['🤖', 'Automatizaciones', 'Menos tareas a mano'], ['📊', 'Tableros', 'Tus números claros']], 'Y para tu negocio: catálogo virtual, automatizaciones y tableros con tus números.'),
            cta('Cotiza <em>hoy</em>', 'Cotiza hoy con DC Tecnology.')], hay(R.gt5, R.cr8, R.m25, 'hbo-max', 'spotify-premium', 'canva-pro')),
        // 03/12/2026 · Recorrido completo (inmersión): todas las pantallas reales del sistema, de la portada al soporte
        ...V(P, 'Presentación', 'P4', 'recorrido-por-dc-tecnology', 'medianoche', 'cine', [
            logo('Lanzamiento · miércoles 9 de diciembre', 'Este miércoles nueve de diciembre lanzamos el nuevo sistema de DC Tecnology. Te damos un recorrido.'),
            movil('La <em>portada</em>', 'inicio', 'Entras a dctecnology punto xyz desde tu celular, sin instalar nada.', 'www.dctecnology.xyz'),
            movil('El <em>catálogo</em>', 'catalogo', 'En el catálogo ves solo lo que está disponible hoy, con su precio final.', 'Precios finales'),
            movil('Ideas de <em>regalo</em>', 'regalos', '¿No sabes qué regalar? Eliges para quién es y cuánto quieres gastar.', 'Para quién y cuánto'),
            movil('Cada <em>detalle</em>', 'ficha', 'Cada producto te muestra qué incluye, su garantía y las unidades que quedan.', 'Garantía y unidades'),
            movil('Tu <em>carrito</em>', 'carrito', 'Juntas varias cosas en el carrito y ves el total antes de pagar.', 'Resumen, datos y pago'),
            pasos('Pagas desde <em>tu app</em>', [['💳', 'Nequi, Daviplata o Llave Bre-B', 'Sin tarjeta de crédito'], ['📸', 'Subes el comprobante', 'Ahí mismo, en la tienda'], ['💬', 'Te confirmamos', 'Por WhatsApp']], 'Pagas desde tu app con Nequi, Daviplata o Llave Bre-B, subes el comprobante y te confirmamos por WhatsApp.'),
            movil('Tus <em>pedidos</em>', 'cuenta', 'En pedidos revisas tus compras y tu garantía, solo con tu número de WhatsApp.', 'Sin contraseñas'),
            movil('Soporte <em>guiado</em>', 'soporte', 'Si algo falla, el soporte te guía paso a paso, y si no se arregla, te atiende una persona.', 'Producto, problema y solución'),
            movil('Servicio <em>técnico</em>', 'servicios', `Y para tu computador: revisión por ${rev}, que se descuenta si lo reparas.`, `Mantenimiento desde ${man}`),
            { tipo: 'chat', titulo: 'También por <em>WhatsApp</em>', dur: 5.4, voz: 'Y si prefieres WhatsApp, escribes menú y eliges con un número.', mensajes: [['yo', 'Menú'], ['dc', '¿En qué te ayudo? Responde con un número:\n1️⃣ Catálogo y precios\n2️⃣ Promos y regalos 🎁\n3️⃣ Cómo comprar'], ['yo', '2']] },
            frase('Todo en <em>un solo lugar</em>', 'Tecnología, plataformas y servicio técnico, todo en un solo lugar.', 'Tecnología · Plataformas · Servicio técnico'),
            cta('Entra <em>hoy</em>', 'Entra hoy a dctecnology punto xyz. Bienvenido a DC Tecnology.')], Boolean(rev && man)),

        /* ---------- Instructivos y educativos ---------- */
        ...V(E, 'Aprende', 'E1', 'como-comprar-paso-a-paso', 'bosque', 'campanas', [
            frase('Cómo comprar<br><em>paso a paso</em>', 'Te explico cómo comprar paso a paso.'),
            movil('1. <em>Entra</em>', 'catalogo', 'Primero: entra al catálogo y toca el producto que quieres.', 'www.dctecnology.xyz'),
            movil('2. <em>Elige</em>', 'ficha', 'Segundo: elige tu opción y toca continuar con la compra.', 'Tu opción y la cantidad'),
            movil('3. <em>Revisa</em>', 'carrito', 'Tercero: revisa tu carrito, el total y toca continuar.', 'Resumen, datos y pago'),
            pasos('4. <em>Paga</em>', [['💳', 'Desde tu app', 'Nequi, Daviplata o Llave Bre-B'], ['📸', 'Sube el comprobante', 'Ahí mismo, en la tienda'], ['✅', 'Espera la confirmación', 'Te escribimos por WhatsApp']], 'Cuarto: paga desde tu app y sube el comprobante ahí mismo. Te confirmamos por WhatsApp.'),
            movil('5. <em>Sigue</em> tu pedido', 'cuenta', 'Y en pedidos ves tu compra y tu garantía con tu número de WhatsApp.', 'Pedidos y garantía'),
            movil('¿Algo <em>falla</em>?', 'soporte', 'Si algo falla, entra a soporte: te guía paso a paso o te atiende una persona.', 'Soporte guiado'),
            cta('Así de <em>fácil</em>', 'Así de fácil es comprar en DC Tecnology.')]),
        ...V(E, 'Aprende', 'E2', 'pantalla-o-cuenta-completa', 'gamer', 'ritmo', [
            frase('¿Pantalla o<br><em>cuenta completa</em>?', '¿Pantalla o cuenta completa? Te lo explico.'),
            pasos('<em>Pantalla</em>', [['1️⃣', 'Un perfil para ti', 'Para ver en un dispositivo a la vez'], ['💰', 'Más económica', 'Pagas solo lo que usas']], 'Pantalla es un perfil para ti, para ver en un dispositivo a la vez. Es lo más económico.', 4.6),
            pasos('<em>Cuenta completa</em>', [['👨‍👩‍👧', 'Para la familia', 'Varios perfiles'], ['🔑', 'La cuenta entera', 'Para tu hogar']], 'Cuenta completa es la cuenta entera, con varios perfiles para la familia.', 4.6),
            frase('¿Dudas?<br><em>Pregúntanos</em>', 'Si tienes dudas, pregúntanos y te ayudamos a elegir.'),
            cta('Te <em>asesoramos</em>', 'Te asesoramos en DC Tecnology.')]),
        ...V(E, 'Aprende', 'E3', 'cuida-tu-pantalla', 'pino', 'campanas', [
            frase('Cuida tu <em>pantalla</em>', 'Tres consejos para cuidar tu pantalla.'),
            pasos('Haz <em>esto</em>', [['👤', 'Usa solo tu perfil', 'No cambies el nombre ni el PIN'], ['🔒', 'No cambies la clave', 'Ni el correo de la cuenta'], ['📵', 'No la compartas', 'Un dispositivo a la vez']], 'Usa solo tu perfil. No cambies la clave ni el correo. Y no la compartas.'),
            frase('¿Falla algo?<br><em>Repórtalo</em>', 'Si algo falla, repórtalo en soporte y te ayudamos.', 'Menú → Soporte'),
            cta('Con <em>garantía</em>', 'En DC Tecnology tienes garantía.')]),
        ...V(E, 'Aprende', 'E4', 'senales-de-que-tu-pc-necesita-mantenimiento', 'medianoche', 'cine', [
            frase('Tu PC te está<br><em>pidiendo ayuda</em>', 'Tu computador te está pidiendo ayuda.'),
            pasos('<em>Señales</em>', [['🐢', 'Está lento', 'Tarda en abrir todo'], ['🔥', 'Se calienta', 'El ventilador suena fuerte'], ['🔌', 'Se apaga solo', 'O se reinicia']], 'Si está lento, se calienta, suena fuerte o se apaga solo, necesita mantenimiento.'),
            frase(`Mantenimiento<br>desde <em>${man}</em>`, `El mantenimiento preventivo cuesta ${man}: limpieza y software.`, 'Limpieza y software'),
            cta('Agenda <em>tu cita</em>', 'Agenda tu cita con DC Tecnology.')], Boolean(man)),
        ...V(E, 'Aprende', 'E5', 'compra-segura-en-diciembre', 'rojo', 'cine', [
            frase('En diciembre<br>compra <em>seguro</em>', 'En diciembre compra seguro.'),
            pasos('Revisa <em>siempre</em>', [['🌐', 'La dirección', 'Escríbela tú en el navegador'], ['🔑', 'Tus claves', 'Nadie debe pedirte la del banco'], ['🧾', 'El comprobante', 'Guárdalo hasta recibir']], 'Escribe tú la dirección de la página. Nunca des la clave de tu banco. Y guarda tu comprobante.'),
            frase('Nuestra página es<br><em>dctecnology.xyz</em>', 'Nuestra página es dctecnology punto xyz.', 'WhatsApp 322 328 4622'),
            cta('Compra <em>tranquilo</em>', 'Compra tranquilo en DC Tecnology.')]),
        ...V(E, 'Aprende', 'E6', 'como-elegir-tu-reloj', 'dorado', 'campanas', [
            frase('¿Qué reloj<br><em>elegir</em>?', '¿Qué reloj inteligente elegir?'),
            cat('Para diario y deporte', 'GT5 Pro en <em>acero</em>', [R.gt5], desde(R.gt5), `Para diario y deporte, el GT5 Pro en acero: ${desde(R.gt5)}.`, 'Ritmo cardíaco, sueño y deporte'),
            cat('Para lucir', 'P13 de <em>lujo</em>', [R.p13], desde(R.p13), `Para lucir, el P13 de lujo: ${desde(R.p13)}.`, 'Diseño elegante en acero'),
            cat('2 en 1', 'D16 con <em>audífonos</em>', [R.d16], desde(R.d16), `Y si quieres dos en uno, el D16 con audífonos adentro: ${desde(R.d16)}.`, 'Los audífonos van dentro del reloj'),
            cta('Elige <em>el tuyo</em>', 'Elige el tuyo en DC Tecnology.')], hay(R.gt5, R.p13, R.d16)),
        ...V(E, 'Aprende', 'E7', 'que-incluye-la-revision', 'bosque', 'ritmo', [
            frase(`¿Qué incluye la<br>revisión de <em>${rev}</em>?`, `¿Qué incluye la revisión de ${rev}?`),
            pasos('La <em>revisión</em>', [['🔍', 'Revisamos la falla', 'Escritorio o portátil'], ['💬', 'Te explicamos', 'Qué tiene y cuánto cuesta'], ['🤝', 'Tú decides', 'Sin compromiso de reparar']], 'Revisamos la falla, te explicamos qué tiene y cuánto cuesta, y tú decides.'),
            frase('Si reparas,<br><em>se descuenta</em>', `Si decides reparar, los ${rev} se descuentan del valor de la reparación.`, `Los ${rev} bajan del total`),
            cta('Trae <em>tu equipo</em>', 'Trae tu equipo a DC Tecnology.')], Boolean(rev)),
        ...V(E, 'Aprende', 'E8', 'cuida-la-bateria-de-tu-portatil', 'gamer', 'campanas', [
            frase('Cuida la <em>batería</em><br>de tu portátil', 'Cuida la batería de tu portátil.'),
            pasos('3 <em>consejos</em>', [['🌡️', 'Aléjalo del calor', 'No lo uses sobre la cama'], ['🔋', 'No la lleves a cero', 'Cárgala antes del 20 %'], ['🧹', 'Límpialo', 'El polvo lo calienta']], 'Aléjalo del calor, no dejes que llegue a cero y mantenlo limpio: el polvo lo calienta.'),
            cta('¿Lo <em>revisamos</em>?', 'Si ya no dura, lo revisamos en DC Tecnology.')]),
        ...V(E, 'Aprende', 'E9', 'por-que-un-antivirus', 'medianoche', 'cine', [
            frase('¿Compras por <em>internet</em>?', '¿Compras por internet este diciembre?'),
            pasos('Protege <em>tu equipo</em>', [['🛡️', 'Páginas falsas', 'Te avisa antes de entrar'], ['📧', 'Archivos dañinos', 'Los detecta al abrirlos'], ['💻', '1 o 5 equipos', 'Licencia por un año']], 'Un antivirus te avisa de páginas falsas y detecta archivos dañinos.'),
            cat('Licencia de 1 año', 'McAfee <em>antivirus</em>', ['mcafee-antivirus'], `Desde ${desde('mcafee-antivirus')}`, `McAfee por un año desde ${desde('mcafee-antivirus')}.`, '1 o 5 equipos'),
            cta('Protégete <em>hoy</em>', 'Protégete hoy con DC Tecnology.')], hay('mcafee-antivirus')),
        ...V(E, 'Aprende', 'E10', 'que-ver-segun-tu-gusto', 'fiesta', 'ritmo', [
            frase('¿Qué plataforma<br>es <em>para ti</em>?', '¿Qué plataforma es para ti?'),
            cat('¿Anime?', 'Crunchyroll <em>Mega Fan</em>', ['crunchyroll'], desde('crunchyroll'), `Si te gusta el anime, Crunchyroll: ${desde('crunchyroll')}.`),
            cat('¿Doramas?', 'Viki <em>Rakuten</em>', ['viki-rakuten'], desde('viki-rakuten'), `Si amas los doramas, Viki: ${desde('viki-rakuten')}.`),
            cat('¿Series y películas?', 'Max y <em>Prime Video</em>', ['hbo-max', 'prime-video'], `Desde ${cop(Math.min(...[por('hbo-max'), por('prime-video')].filter(Boolean).flatMap((x) => x.planes.map((v) => v.precio))))}`, 'Para series y películas, Max o Prime Video.'),
            cat('¿Deportes en vivo?', 'DirecTV <em>Go</em>', ['directv-go'], desde('directv-go'), `Y para deportes en vivo, DirecTV Go: ${desde('directv-go')}.`),
            cta('Elige <em>la tuya</em>', 'Elige la tuya en DC Tecnology.')], hay('crunchyroll', 'viki-rakuten', 'hbo-max', 'prime-video', 'directv-go')),

        /* ---------- Navidad ---------- */
        ...V(N, 'Navidad', 'N1', 'llego-diciembre', 'rojo', 'campanas', [
            frase('¡Llegó <em>diciembre</em>!', '¡Llegó diciembre!'),
            frase('El mes de<br><em>regalar</em>', 'El mes de regalar, de compartir y de ver películas en familia.'),
            cat('Tecnología', 'Regalos que <em>sorprenden</em>', [R.gt5, R.cr8, R.m25], `Desde ${minimo(deTipo('tecnologia'))}`, `Tecnología desde ${minimo(deTipo('tecnologia'))}.`, 'Envíos a todo el país'),
            cta('Empieza <em>hoy</em>', 'Empieza tus compras hoy en DC Tecnology.')], hay(R.gt5, R.cr8, R.m25)),
        ...V(N, 'Navidad', 'N2', 'regalo-para-papa', 'bosque', 'campanas', [
            frase('Para <em>papá</em>', '¿No sabes qué regalarle a papá?'),
            cat('Elegante', 'Reloj <em>P13 de lujo</em>', [R.p13], desde(R.p13), `Un reloj P13 de lujo: ${desde(R.p13)}.`, 'En acero, para lucirlo el 24'),
            cat('Para ver el partido', 'DirecTV <em>Go</em>', ['directv-go'], desde('directv-go'), `O DirecTV Go para ver el partido: ${desde('directv-go')}.`),
            cta('Papá <em>feliz</em>', 'Papá feliz con DC Tecnology.')], hay(R.p13, 'directv-go')),
        ...V(N, 'Navidad', 'N3', 'regalo-para-mama', 'velitas', 'campanas', [
            frase('Para <em>mamá</em>', 'Este diciembre, consiente a mamá.'),
            cat('Para sus canciones', 'Diadema <em>CR-8</em>', [R.cr8], desde(R.cr8), `Con unas diademas inalámbricas: ${desde(R.cr8)}.`, 'Suaves y sin cables'),
            cat('Para sus novelas', 'Vix <em>Premium</em>', ['vix-premium'], desde('vix-premium'), `O con Vix Premium para sus novelas: ${desde('vix-premium')}.`, 'Contenido en español'),
            cta('Se lo <em>merece</em>', 'Se lo merece. DC Tecnology.')], hay(R.cr8, 'vix-premium')),
        ...V(N, 'Navidad', 'N4', 'regalo-para-el-gamer', 'gamer', 'ritmo', [
            frase('Para el <em>gamer</em>', 'Para el gamer de la casa.'),
            cat('Sonido envolvente', 'Diadema <em>A3S</em>', [R.a3s], desde(R.a3s), `La diadema A3S con micrófono: ${desde(R.a3s)}.`, 'Micrófono ajustable y cable trenzado'),
            cat('Y para su anime', 'Crunchyroll <em>Mega Fan</em>', ['crunchyroll'], desde('crunchyroll'), `Y Crunchyroll para su anime: ${desde('crunchyroll')}.`),
            cta('Regalo <em>legendario</em>', 'Un regalo legendario de DC Tecnology.')], hay(R.a3s, 'crunchyroll')),
        ...V(N, 'Navidad', 'N5', 'maraton-navidena', 'medianoche', 'cine', [
            frase('Maratón de<br><em>películas</em>', 'Cobija, chocolate y maratón de películas.'),
            cat('Escoge la tuya', 'Max, Prime y <em>Paramount</em>', ['hbo-max', 'prime-video', 'paramount-plus'], `Desde ${minimo(deTipo('streaming'))}`, `Plataformas desde ${minimo(deTipo('streaming'))}, y llegan por WhatsApp.`, 'Llegan por WhatsApp al validar tu pago'),
            cta('Pon las <em>palomitas</em>', 'Tú pon las palomitas. DC Tecnology.')], hay('hbo-max', 'prime-video', 'paramount-plus')),
        ...V(N, 'Navidad', 'N6', 'tu-musica-en-las-fiestas', 'fiesta', 'ritmo', [
            frase('Diciembre suena<br><em>mejor</em>', 'Diciembre suena mejor con tu música.'),
            cat('Sin anuncios', 'Spotify y <em>Deezer</em>', ['spotify-premium', 'deezer-premium'], `Desde ${cop(Math.min(...[por('spotify-premium'), por('deezer-premium')].filter(Boolean).flatMap((x) => x.planes.map((v) => v.precio))))}`, `Spotify o Deezer desde ${cop(Math.min(...[por('spotify-premium'), por('deezer-premium')].filter(Boolean).flatMap((x) => x.planes.map((v) => v.precio))))}, sin anuncios.`, 'Descarga para el viaje'),
            cat('Y para oírla', 'Audífonos <em>M25</em>', [R.m25], desde(R.m25), `Y los audífonos M25, con estuche que carga tu celular: ${desde(R.m25)}.`, 'El estuche es powerbank'),
            cta('Súbele <em>el volumen</em>', 'Súbele el volumen con DC Tecnology.')], hay('spotify-premium', 'deezer-premium', R.m25)),
        ...V(N, 'Navidad', 'N7', 'ultima-hora', 'rojo', 'cine', [
            frase('¿Última <em>hora</em>?', '¿Te cogió la noche con el regalo?'),
            frase('Lo digital<br><em>no viaja</em>', 'Lo digital no necesita envío: llega por WhatsApp.', 'Llega por WhatsApp al validar tu pago'),
            cat('Regala hoy', 'Series, música y <em>estudio</em>', ['hbo-max', 'spotify-premium', 'duolingo-super'], `Desde ${minimo([...deTipo('streaming'), ...deTipo('licencias')])}`, `Series, música o estudio desde ${minimo([...deTipo('streaming'), ...deTipo('licencias')])}.`),
            cta('Salvaste <em>la Navidad</em>', 'Salvaste la Navidad con DC Tecnology.')], hay('hbo-max', 'spotify-premium', 'duolingo-super')),

        /* ---------- Promociones (reales) ---------- */
        ...V(Q, 'Promoción', 'Q1', 'combo-de-plataformas', 'rojo', 'ritmo', [
            frase('Arma tu <em>combo</em>', 'Arma tu combo de plataformas.'),
            { tipo: 'cuenta', etiqueta: '2 plataformas', grande: `${combo2}%`, linea: 'de descuento', dur: 3.2, voz: `Llevas dos plataformas, ${combo2} por ciento de descuento.` },
            { tipo: 'cuenta', etiqueta: '3 o más', grande: `${combo3}%`, linea: 'de descuento', dur: 3.2, voz: `Llevas tres o más, ${combo3} por ciento.` },
            cat('Combínalas', 'Tú <em>eliges</em>', ['hbo-max', 'prime-video', 'crunchyroll'], `Desde ${minimo(deTipo('streaming'))} c/u`, 'Tú eliges cuáles.', 'El combo no se suma con el cupón'),
            cta('Arma <em>el tuyo</em>', 'Arma el tuyo en DC Tecnology.')], false && Boolean(combo2 && combo3) && hay('hbo-max', 'prime-video', 'crunchyroll')), // 03/12/2026: sin combos (wo-061)
        ...V(Q, 'Promoción', 'Q2', 'regalos-de-menos-de-20-mil', 'fiesta', 'ritmo', [
            frase('Regalos de menos<br>de <em>$20.000</em>', 'Regalos de menos de $20.000.'),
            cat('Para ver', 'Max, Vix y <em>Prime</em>', ['hbo-max', 'vix-premium', 'prime-video'], `Desde ${minimo(datos.filter((x) => ['hbo-max', 'vix-premium', 'prime-video'].includes(x.id)))}`, `Para ver: desde ${minimo(datos.filter((x) => ['hbo-max', 'vix-premium', 'prime-video'].includes(x.id)))}.`),
            cat('Para crear y aprender', 'Canva y <em>Duolingo</em>', ['canva-pro', 'duolingo-super'], `Desde ${minimo(datos.filter((x) => ['canva-pro', 'duolingo-super'].includes(x.id)))}`, `Para crear y aprender: desde ${minimo(datos.filter((x) => ['canva-pro', 'duolingo-super'].includes(x.id)))}.`),
            cta('Pídelos <em>hoy</em>', 'Pídelos hoy en DC Tecnology.')], hay('hbo-max', 'vix-premium', 'prime-video', 'canva-pro', 'duolingo-super')),
        ...V(Q, 'Promoción', 'Q3', 'la-revision-se-descuenta', 'bosque', 'ritmo', [
            frase('Tu revisión<br><em>se descuenta</em>', 'En DC Tecnology tu revisión se descuenta.'),
            { tipo: 'cuenta', etiqueta: 'Revisión', grande: rev, linea: 'y si reparas, se descuenta', dur: 3.6, voz: `Pagas ${rev} por la revisión, y si reparas, se descuentan.` },
            pasos('Así <em>funciona</em>', [['🔍', 'Revisamos tu equipo', 'Escritorio o portátil'], ['🧾', 'Te decimos qué tiene', 'Y cuánto cuesta repararlo'], ['🤝', 'Tú decides', `Si reparas, los ${rev} se descuentan`]], 'Revisamos tu equipo, te decimos qué tiene y cuánto cuesta, y tú decides. Si reparas, la revisión se descuenta.'),
            movil('Agenda <em>fácil</em>', 'servicios', `Agenda por WhatsApp. Y si es mantenimiento, desde ${man}.`, 'Servicio técnico'),
            cta('Agenda <em>hoy</em>', 'Agenda hoy con DC Tecnology.')], Boolean(rev && man)),
        ...V(Q, 'Promoción', 'Q4', 'pocas-unidades', 'dorado', 'cine', [
            frase('Pocas <em>unidades</em>', 'Quedan pocas unidades.'),
            cat(`Quedan ${por(R.gt5)?.quedan}`, 'GT5 Pro en <em>acero</em>', [R.gt5], desde(R.gt5), `Del reloj GT5 Pro quedan ${por(R.gt5)?.quedan}, a ${desde(R.gt5)}.`),
            cat(`Quedan ${por(R.m25)?.quedan}`, 'Audífonos <em>M25</em>', [R.m25], desde(R.m25), `De los audífonos M25 quedan ${por(R.m25)?.quedan}, a ${desde(R.m25)}.`),
            cta('Aparta <em>el tuyo</em>', 'Pide el tuyo en DC Tecnology.')], hay(R.gt5, R.m25) && por(R.gt5).quedan <= 5 && por(R.m25).quedan <= 5),

        /* ---------- Fin de año ---------- */
        ...V(Y, 'Fin de año', 'Y1', 'cierra-el-ano-con-tu-pc-al-dia', 'medianoche', 'cine', [
            frase('Cierra el año<br>con tu PC <em>al día</em>', 'Cierra el año con tu computador al día.'),
            pasos('<em>Mantenimiento</em>', [['🧹', 'Limpieza interna', 'Adiós polvo'], ['⚙️', 'Software al día', 'Más rápido'], ['🌡️', 'Cambio térmico', `Correctivo ${plan('servicio-mantenimiento-computadores', /correctivo/i)}`]], `Limpieza y software por ${man}, o con cambio térmico por ${plan('servicio-mantenimiento-computadores', /correctivo/i)}.`),
            cta('Agenda <em>ya</em>', 'Agenda ya con DC Tecnology.')], Boolean(man)),
        ...V(Y, 'Fin de año', 'Y2', 'tu-negocio-en-2027', 'fiesta', 'ritmo', [
            frase('En 2027 tu negocio<br>vende <em>solo</em>', 'En el 2027, pon tu negocio a vender en internet.'),
            pasos('Te lo <em>hacemos</em>', [['🌐', 'Catálogo virtual', 'Con tus productos y precios'], ['💬', 'Pedidos por WhatsApp', 'Ordenados y claros'], ['📊', 'Tus números', 'Ventas e inventario']], 'Te hacemos tu catálogo virtual, con pedidos por WhatsApp y tus números claros.'),
            cta('Cotiza <em>gratis</em>', 'Cotiza con DC Tecnology.')]).map((v) => ({ ...v, diapos: v.diapos.map((d) => (d.texto === 'Cotiza <em>gratis</em>' ? { ...d, texto: 'Pide tu <em>cotización</em>' } : d.texto?.includes('<em>solo</em>') ? { ...d, texto: 'Tu negocio<br>en <em>internet</em>', sub: 'Propósito 2027' } : d)) })),
        ...V(Y, 'Fin de año', 'Y3', 'gracias-2026', 'dorado', 'campanas', [
            frase('Gracias,<br><em>2026</em>', 'Gracias por este 2026.'),
            frase('Por cada mensaje<br>y cada <em>compra</em>', 'Gracias por cada mensaje y por cada compra.'),
            logo('Nos vemos en 2027', 'Nos vemos en el 2027, con DC Tecnology.')]),
        ...V(Y, 'Fin de año', 'Y4', 'propositos-2027', 'pino', 'ritmo', [
            frase('Propósitos <em>2027</em>', 'Tres propósitos para el 2027.'),
            cat('Aprender inglés', 'Duolingo <em>Super</em>', ['duolingo-super'], desde('duolingo-super'), `Aprender idiomas con Duolingo: ${desde('duolingo-super')}.`),
            cat('Hacer ejercicio', 'Audífonos <em>SP16</em>', [R.sp16], desde(R.sp16), `Hacer ejercicio con los audífonos de gancho: ${desde(R.sp16)}.`, 'Gancho firme para deporte'),
            cat('Crear contenido', 'Canva <em>Pro</em>', ['canva-pro'], desde('canva-pro'), `Y crear contenido con Canva Pro: ${desde('canva-pro')}.`),
            cta('Empieza <em>ya</em>', 'Empieza ya con DC Tecnology.')], hay('duolingo-super', R.sp16, 'canva-pro')),
    ];
}
