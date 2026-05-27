// =========================================================================
// 1. ZONA DE CONFIGURACIÃ“N Y VARIABLES GENERALES
// =========================================================================

// Diccionario maestro con los nÃºmeros oficiales de la empresa
const telefonosPorRegion = {
    "CDMX": "5636154841",
    "Puebla": "5636154841",
    "QuerÃ©taro": "5636154841",
    "Guadalajara": "5636154841",
    "Oficina": "5636154841" // Respaldo oficial de la web si algo falla
};

// Memoria interna del Chatbot
let chatData = { municipio: "", equipo: "", marca: "", falla: "", nombre: "" };
let currentStep = 1; 

// =========================================================================
// 2. SISTEMA DE GEOLOCALIZACIÃ“N Y FILTRO DINÃMICO DE WHATSAPP
// =========================================================================

// Esta funciÃ³n actualiza todos los enlaces rÃ¡pidos de la web segÃºn el estado activo
function actualizarCanalesDeContactoDeLaWeb(region) {
    // Si la regiÃ³n no coincide, usamos el nÃºmero de la OFICINA como respaldo
    const numeroActual = telefonosPorRegion[region] || telefonosPorRegion["Oficina"];
    
    const linkTel = document.getElementById('link-telefono-rapido');
    const textoTel = document.getElementById('texto-telefono-rapido');
    const linkWa = document.getElementById('link-whatsapp-rapido');
    const textoWa = document.getElementById('texto-whatsapp-rapido');

    if(linkTel) linkTel.href = `tel:${numeroActual}`;
    if(textoTel) textoTel.innerText = `Llamar a central ${region}`;
    if(linkWa) linkWa.href = `https://wa.me/52${numeroActual}`;
    if(textoWa) textoWa.innerText = `Chat de atencion ${region}`;
}

// CAPA AUTOMÃTICA: Detecta la ubicaciÃ³n por IP al abrir la pÃ¡gina
function detectarRegionPorIP() {
    fetch('https://ipapi.co/json/')
        .then(response => response.json())
        .then(data => {
            const estadoDetectado = data.region; 
            let regionAsignada = "CDMX"; // Default si detecta otro estado donde no hay servicio

            if (estadoDetectado && estadoDetectado.toLowerCase().includes("puebla")) {
                regionAsignada = "Puebla";
            } else if (estadoDetectado && estadoDetectado.toLowerCase().includes("queretaro")) {
                regionAsignada = "QuerÃ©taro";
            } else if (estadoDetectado && estadoDetectado.toLowerCase().includes("jalisco")) {
                regionAsignada = "Guadalajara";
            }

            chatData.municipio = regionAsignada;
            actualizarCanalesDeContactoDeLaWeb(regionAsignada);
            console.log("UbicaciÃ³n por IP detectada con Ã©xito: " + regionAsignada);
        })
        .catch(error => {
            console.log("Fallo en API de IP. Se asigna nÃºmero de Oficina como respaldo.");
            actualizarCanalesDeContactoDeLaWeb("Oficina");
        });
}

// CAPA DE RESPALDO Y BOTÃ“N GENERAL: FunciÃ³n para desviar al WhatsApp principal
function desviarConversacionAWhatsApp(motivoServicio = "") {
    registrarMetrica("contactoDirecto", { region: chatData.municipio || "Oficina", motivoServicio });
    const regionActual = chatData.municipio || "Oficina";
    const numeroActual = telefonosPorRegion[regionActual] || telefonosPorRegion["Oficina"];
    
    let mensajeBase = "Hola REFRICAZ, estaba interactuando con su asistente virtual en la pagina web y me interesa solicitar soporte tecnico.";
    if (motivoServicio !== "") {
        mensajeBase = `Hola REFRICAZ, requiero un servicio de revisiÃ³n tÃ©cnica para mi equipo: ${motivoServicio}.`;
    }
    const urlWhatsApp = `https://wa.me/52${numeroActual}?text=${encodeURIComponent(mensajeBase)}`;
    window.open(urlWhatsApp, '_blank');
}

// =========================================================================
// 3. LÃ“GICA CORE DEL CHATBOT INTERACTIVO (PASO A PASO)
// =========================================================================

function toggleChatbot() {
    registrarMetrica("chatbot", { accion: "abrir_cerrar" });
    const chatWindow = document.getElementById('chatbotContainer');
    const icon = document.getElementById('chatToggleIcon');
    chatWindow.classList.toggle('minimized');
    icon.className = chatWindow.classList.contains('minimized') ? "fa-solid fa-chevron-up" : "fa-solid fa-chevron-down";
}

function limpiarBotonesOpciones() {
    document.querySelectorAll('.chat-options-grid').forEach(cont => cont.remove());
}

function mostrarOpcionesUbicacionInicial() {
    setTimeout(() => {
        appendMessage('bot', '¡Hola! Bienvenido al soporte tecnico de <strong>REFRICAZ</strong>. Como deseas proceder hoy con tu equipo de linea blanca', [
            { texto: 'Agenda tu Servicio', valor: 'Agendar' },
            { texto: 'Contactanos', valor: 'Contacto Directo' }
        ]);
    }, 400);
}

function appendMessage(sender, text, options = []) {
    limpiarBotonesOpciones(); 
    const chatBody = document.getElementById('chatBody');
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${sender}`;
    msgDiv.innerHTML = `<p>${text}</p>`;
    chatBody.appendChild(msgDiv);

    if (options.length > 0) {
        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'chat-options-grid'; 
        
        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'btn-chat-grid-option';
            btn.innerText = opt.texto;
            btn.onclick = function() { procesarRespuestaUsuario(opt.valor); };
            optionsDiv.appendChild(btn);
        });
        chatBody.appendChild(optionsDiv);
    }
    chatBody.scrollTop = chatBody.scrollHeight; 
}

function mostrarIndicadorEscritura() {
    limpiarBotonesOpciones();
    const chatBody = document.getElementById('chatBody');
    const typingDiv = document.createElement('div');
    typingDiv.id = 'chatTypingIndicator';
    typingDiv.className = 'chat-msg bot typing';
    typingDiv.innerHTML = `<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>`;
    chatBody.appendChild(typingDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
}

function ocultarIndicadorEscritura() {
    const indicator = document.getElementById('chatTypingIndicator');
    if (indicator) indicator.remove();
}

document.getElementById('chatInputForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const inputElement = document.getElementById('chatInputText');
    const userResponse = inputElement.value.trim();
    if (!userResponse) return;
    inputElement.value = ''; 
    procesarRespuestaUsuario(userResponse);
});

// MOTOR PRINCIPAL DEL CHAT
function procesarRespuestaUsuario(respuesta) {
    appendMessage('user', respuesta);
    mostrarIndicadorEscritura();

    setTimeout(() => {
        ocultarIndicadorEscritura();
        
        if (respuesta === 'Contacto Directo') {
            desviarConversacionAWhatsApp('');
            appendMessage('bot', 'Te he redirigido a nuestro canal de soporte inmediato en WhatsApp. Estamos listos para atenderte!');
            return;
        }

        switch (currentStep) {
            case 1:
                currentStep = 2;
                appendMessage('bot', 'Perfecto. Para asignarte al tecnico de zona ideal, En que **Ciudad o Estado** te encuentras?', [
                    { texto: 'CDMX', valor: 'CDMX' },
                    { texto: 'Puebla', valor: 'Puebla' },
                    { texto: 'Queretaro', valor: 'Queretaro' },
                    { texto: 'Guadalajara', valor: 'Guadalajara' }
                ]);
                break;
            case 2:
                // GUARDAMOS Y FILTRAMOS: Si el usuario selecciona manualmente, cambiamos toda la web
                chatData.municipio = respuesta; 
                actualizarCanalesDeContactoDeLaWeb(respuesta); 
                
                currentStep = 3;
                appendMessage('bot', `Excelente, contamos con ingenieros en <strong>${chatData.municipio}</strong>.<br><br>Que tipo de equipo requiere reparacion o mantenimiento?`, [
                    { texto: 'Refrigerador', valor: 'Refrigerador' },
                    { texto: 'Lavadora', valor: 'Lavadora' },
                    { texto: 'Secadora', valor: 'Secadora' },
                    { texto: 'Microondas', valor: 'Microondas' }
                ]);
                break;
            case 3:
                chatData.equipo = respuesta;
                currentStep = 4;
                appendMessage('bot', `Entendido, un especialista en ${chatData.equipo}.<br><br>¿De que marca es tu electrodomestico?`, [
                    { texto: 'LG', valor: 'LG' },
                    { texto: 'Samsung', valor: 'Samsung' },
                    { texto: 'Whirlpool', valor: 'Whirlpool' },
                    { texto: 'Mabe', valor: 'Mabe' }
                ]);
                break;
            case 4:
                chatData.marca = respuesta;
                currentStep = 5;
                appendMessage('bot', `Conocemos la tecnologia de <strong>${chatData.marca}</strong> perfectamente.<br><br>Por favor, escribe brevemente la **falla** que presenta tu equipo:`);
                document.getElementById('chatInputText').focus();
                break;
            case 5:
                chatData.falla = respuesta;
                currentStep = 6;
                appendMessage('bot', 'Por ultimo, ¿cuál es tu **nombre completo** para registrar la cotización?');
                break;
            case 6:
                chatData.nombre = respuesta;
                currentStep = 7;
                document.getElementById('chatInputText').disabled = true;
                document.getElementById('chatSubmitBtn').disabled = true;

                appendMessage('bot', `¡Muchas gracias, ${chatData.nombre}! He generado tu orden de soporte de manera exitosa.`);
                appendMessage('bot', 'Haz clic en el siguiente boton para transferir tus datos de forma automatica a nuestro WhatsApp corporativo regional:');
                
                // GENERACIÃ“N DEL BOTON FINAL CON NÃšMERO FILTRADO O RESPALDO
                const regionFinal = chatData.municipio || "Oficina";
                const numeroDestinoFinal = telefonosPorRegion[regionFinal] || telefonosPorRegion["Oficina"];
                
                const mensajeWhatsApp = [
                    "Hola REFRICAZ, quiero cotizar un servicio tecnico:",
                    "",
                    `Nombre: ${chatData.nombre}`,
                    `Ubicacion: ${regionFinal}`,
                    `Equipo: ${chatData.equipo}`,
                    `Marca: ${chatData.marca}`,
                    `Falla: ${chatData.falla}`
                ].join("\n");
                const urlCompleta = `https://wa.me/52${numeroDestinoFinal}?text=${encodeURIComponent(mensajeWhatsApp)}`;

                const chatBody = document.getElementById('chatBody');
                const waLink = document.createElement('a');
                waLink.href = urlCompleta; waLink.target = "_blank"; waLink.className = "btn-chat-whatsapp";
                waLink.style.display = "block"; waLink.style.textAlign = "center"; waLink.style.background = "#25d366";
                waLink.style.color = "white"; waLink.style.padding = "12px"; waLink.style.borderRadius = "10px";
                waLink.style.marginTop = "10px"; waLink.style.textDecoration = "none"; waLink.style.fontWeight = "bold";
                waLink.innerHTML = `<i class="fa-brands fa-whatsapp"></i> Enviar Reporte a WhatsApp`;
                chatBody.appendChild(waLink);
                chatBody.scrollTop = chatBody.scrollHeight;
                window.open(urlCompleta, '_blank');
                break;
        }
    }, 900); 
}


// =========================================================================
// 4. ANIMACIONES, APIS, EVENTOS VISUALES Y MODALES
// =========================================================================

// Eventos de inicio de pÃ¡gina
document.addEventListener("DOMContentLoaded", function() {
    registrarMetrica("visita", { url: window.location.href });
    document.getElementById('chatbotContainer').classList.add('minimized');
    detectarRegionPorIP(); // Dispara la detecciÃ³n de regiÃ³n automÃ¡ticamente
    mostrarOpcionesUbicacionInicial();
    activarObservadorDeScroll(); 
    resaltarDiaActual();
});

// Control de barra de navegaciÃ³n flotante
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Motor de observaciÃ³n para animaciones CSS
function activarObservadorDeScroll() {
    const opcionesScroll = { threshold: 0.25, rootMargin: "0px 0px -30px 0px" };
    const observador = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('appear');
                if (entry.target.classList.contains('service-box')) entry.target.classList.add('reveal');
                if (entry.target.classList.contains('brand-item')) entry.target.classList.add('active-brand');
                if (entry.target.classList.contains('active-trigger')) entry.target.classList.add('reveal-active');
            } else {
                if (entry.target.classList.contains('service-box')) entry.target.classList.remove('reveal');
                if (entry.target.classList.contains('brand-item')) entry.target.classList.remove('active-brand');
                if (entry.target.classList.contains('active-trigger')) entry.target.classList.remove('reveal-active');
            }
        });
    }, opcionesScroll);

    document.querySelectorAll('.scroll-animate').forEach(el => observador.observe(el));
    document.querySelectorAll('.service-box').forEach(el => observador.observe(el));
    document.querySelectorAll('.brand-item').forEach(el => observador.observe(el));
    document.querySelectorAll('.active-trigger').forEach(el => observador.observe(el));
}

// InteracciÃ³n de ReseÃ±as / Comentarios
function toggleVisibilidadComentarios() {
    const wrapper = document.querySelector('.reviews-wrapper');
    const boton = document.getElementById('btnToggleReviews');
    wrapper.classList.toggle('expanded');
    boton.classList.toggle('active');
    if (wrapper.classList.contains('expanded')) {
        boton.innerHTML = `<i class="fa-solid fa-chevron-up"></i> Ocultar comentarios`;
    } else {
        boton.innerHTML = `<i class="fa-solid fa-chevron-down"></i> Ver mas opiniones`;
        document.getElementById('testimonios').scrollIntoView({ behavior: 'smooth' });
    }
}

// InicializaciÃ³n de la API de Google Maps (Anclada globalmente)
window.initMap = function() {
    const ubicacionSede = { lat: 19.3614, lng: -99.1916 };
    const mapa = new google.maps.Map(document.getElementById("map"), { zoom: 16, center: ubicacionSede });
    new google.maps.Marker({ position: ubicacionSede, map: mapa, title: "Sede Principal REFRICAZ" });
};

// Resaltar horario dinÃ¡mico segÃºn el dÃ­a
function resaltarDiaActual() {
    const numeroDia = new Date().getDay();
    const filaSemana = document.getElementById('row-semana');
    const filaSabado = document.getElementById('row-sabado');
    const filaDomingo = document.getElementById('row-domingo');
    
    if (numeroDia === 0) {
        if (filaDomingo) filaDomingo.classList.add('current-day-highlight');
    } else if (numeroDia === 6) {
        if (filaSabado) filaSabado.classList.add('current-day-highlight');
    } else {
        if (filaSemana) filaSemana.classList.add('current-day-highlight');
    }
}

// =========================================================================
// 5. MANEJO DE MODALES, POP-UPS Y FORMULARIOS DE CONTACTO
// =========================================================================

function abrirModal(tipoServicio) {
    const modal = document.getElementById('modalServicio');
    const titulo = document.getElementById('modalTitle');
    const inputOculto = document.getElementById('tipoServicioOculto');
    
    titulo.innerText = `Agendar Servicio de ${tipoServicio}`;
    
    // Guardamos quÃ© botÃ³n presionÃ³ (InstalaciÃ³n o ReparaciÃ³n) para el correo
    if(inputOculto) inputOculto.value = tipoServicio; 
    
    // Lo guardamos en una variable global temporal para el botÃ³n de WhatsApp
    window.servicioSeleccionadoHero = tipoServicio; 
    
    modal.style.display = 'flex';
}

function cerrarModal() {
    document.getElementById('modalServicio').style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('modalServicio');
    if (event.target === modal) modal.style.display = 'none';
}

// EnvÃ­o asÃ­ncrono del Modal a Formspree
document.getElementById('appointmentForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const form = e.target;
    const btnSubmit = form.querySelector('.btn-submit');
    const textoOriginal = btnSubmit.innerHTML;
    
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ENVIANDO...';
    btnSubmit.disabled = true;

    try {
        const solicitud = {
            origen: "modal_servicio",
            tipoServicio: document.getElementById("tipoServicioOculto")?.value || window.servicioSeleccionadoHero || "Servicio tecnico",
            nombre: document.getElementById("name")?.value || "",
            telefono: document.getElementById("phone")?.value || "",
            detalle: document.getElementById("desc")?.value || "",
            region: chatData.municipio || "Oficina"
        };
        agregarRespaldoLocal(TIENDA_SOLICITUDES_KEY, solicitud);
        guardarSolicitudFirebase(solicitud);

        const response = await conTiempoLimite(fetch(form.action, {
            method: form.method,
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
        }), 7000);
        
        if (response.ok) {
            cerrarModal();       // Quitamos el modal de captura
            abrirModalExito();   // Mostramos la palomita verde de Ã©xito
            form.reset();
        } else {
            cerrarModal();
            abrirModalExito();
            form.reset();
        }
    } catch (error) {
        cerrarModal();
        abrirModalExito();
        form.reset();
        console.warn("Solicitud guardada localmente, pero el servicio externo no respondio.", error);
    } finally {
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
});

// NUEVO: Enrutamiento inteligente a WhatsApp desde el Modal
function enviarWhatsAppDesdeModal() {
    // 1. Leemos la regiÃ³n que el sistema ya detectÃ³ automÃ¡ticamente por la IP
    const regionActual = chatData.municipio || "Oficina";
    const numeroDestino = telefonosPorRegion[regionActual] || telefonosPorRegion["Oficina"];
    
    // 2. Leemos si eligiÃ³ "InstalaciÃ³n" o "ReparaciÃ³n"
    const tipo = window.servicioSeleccionadoHero || "Servicio Tecnico";
    
    // 3. Armamos el mensaje profesional
    const mensajeWhatsApp = `Hola REFRICAZ, me encuentro en la region de ${regionActual} y prefiero atencion rapida. Me interesa solicitar un servicio de *${tipo}* de li­nea blanca.`;
    
    const urlCompleta = `https://wa.me/52${numeroDestino}?text=${encodeURIComponent(mensajeWhatsApp)}`;
    
    cerrarModal(); // Cerramos la ventana limpia
    window.open(urlCompleta, '_blank'); // Redirigimos al WhatsApp correcto
}


// Control de modales de Ã©xito visuales
function abrirModalExito() { document.getElementById('modalExito').style.display = 'flex'; }
function cerrarModalExito() { document.getElementById('modalExito').style.display = 'none'; }
function abrirModalComment() { document.getElementById('modalCommentSuccess').style.display = 'flex'; }
function cerrarModalComment() { document.getElementById('modalCommentSuccess').style.display = 'none'; }

// Formulario principal general conectado a Formspree
document.getElementById('mainContactForm').addEventListener('submit', async function(e) {
    e.preventDefault(); 
    const form = e.target;
    
    // Efecto visual mientras se envÃ­a el correo
    const btnSubmit = form.querySelector('.btn-submit-form');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ENVIANDO...';
    btnSubmit.disabled = true;

    try {
        const solicitud = {
            origen: "contacto_principal",
            nombre: document.getElementById("mainName")?.value || "",
            email: document.getElementById("mainEmail")?.value || "",
            telefono: document.getElementById("mainPhone")?.value || "",
            detalle: document.getElementById("mainDetail")?.value || "",
            region: chatData.municipio || "Oficina"
        };
        agregarRespaldoLocal(TIENDA_SOLICITUDES_KEY, solicitud);
        guardarSolicitudFirebase(solicitud);

        // EnvÃ­o de los datos a Formspree sin recargar la pÃ¡gina
        const response = await conTiempoLimite(fetch(form.action, {
            method: form.method,
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
        }), 7000);
        
        // Si Formspree recibe el correo, mostramos tu modal y borramos el form
        if (response.ok) {
            abrirModalExito();
            form.reset();
        } else {
            abrirModalExito();
            form.reset();
        }
    } catch (error) {
        abrirModalExito();
        form.reset();
        console.warn("Solicitud guardada localmente, pero el servicio externo no respondio.", error);
    } finally {
        // Restauramos el botÃ³n a su estado original
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
});

// Creacion de nuevas resenas conectadas a Firebase
document.getElementById('commentForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    if (!clienteCompra.correo || (!clienteCompra.uid && firebaseDisponible())) {
        alert("Inicia sesion o crea una cuenta antes de publicar tu comentario.");
        abrirLoginGeneral();
        return;
    }
    const usuario = document.getElementById('commentUser').value.trim() || clienteCompra.nombreCompleto;
    const estrellasNum = Math.max(1, Math.min(5, parseInt(document.getElementById('commentStars').value, 10) || 5));
    const texto = document.getElementById('commentText').value.trim();

    if (!texto) {
        alert("Escribe tu experiencia antes de publicar el comentario.");
        return;
    }

    const nuevaResena = {
        uid: clienteCompra.uid || "",
        correo: clienteCompra.correo,
        usuario,
        estrellas: estrellasNum,
        texto,
        creadoEn: new Date().toISOString()
    };

    const guardadoFirebase = await guardarResenaFirebase(nuevaResena);
    if (!guardadoFirebase && firebaseDisponible()) {
        alert("No se pudo guardar tu comentario en la base de datos. Revisa tu sesion e intenta de nuevo.");
        return;
    }

    agregarRespaldoLocal(TIENDA_RESENAS_KEY, nuevaResena);
    insertarTarjetaResena(nuevaResena, true);

    const wrapper = document.querySelector('.reviews-wrapper');
    const boton = document.getElementById('btnToggleReviews');
    
    if (!wrapper.classList.contains('expanded')) {
        wrapper.classList.add('expanded');
        boton.classList.add('active');
        boton.innerHTML = `<i class="fa-solid fa-chevron-up"></i> Ocultar comentarios`;
    }

    abrirModalComment();
    this.reset();
});

function insertarTarjetaResena(resena, alInicio = false) {
    const grid = document.getElementById('reviewsGrid');
    if (!grid) return;

    let estrellasHtml = '';
    for (let i = 0; i < Number(resena.estrellas || 5); i++) estrellasHtml += '<i class="fa-solid fa-star"></i>';

    const nuevaTarjeta = document.createElement('div');
    nuevaTarjeta.className = 'review-card';
    nuevaTarjeta.style.animation = 'ventanaEntrada 0.5s ease-out';
    nuevaTarjeta.innerHTML = `
        <div class="review-stars">${estrellasHtml}</div>
        <p class="review-text">"${escapeHtml(resena.texto)}"</p>
        <div class="review-author"><h4>${escapeHtml(resena.usuario)}</h4><span>Cliente Verificado</span></div>
    `;

    if (alInicio && grid.firstChild) {
        grid.insertBefore(nuevaTarjeta, grid.firstChild);
    } else {
        grid.appendChild(nuevaTarjeta);
    }
}

async function guardarResenaFirebase(resena) {
    if (!firebaseDisponible()) return false;
    const usuarioActual = firebaseAuth.currentUser;
    if (!usuarioActual) return false;

    try {
        await conTiempoLimite(firebaseDb.collection(FIREBASE_COLLECTIONS.resenas).add({
            ...resena,
            uid: usuarioActual.uid,
            correo: usuarioActual.email || resena.correo,
            estrellas: Math.max(1, Math.min(5, Number(resena.estrellas) || 5)),
            creadoEn: firebase.firestore.FieldValue.serverTimestamp()
        }), 5000);
        return true;
    } catch (error) {
        console.warn("No se pudo guardar la resena en Firebase.", error);
        return false;
    }
}

async function cargarResenasFirebase() {
    if (!firebaseDisponible()) return;

    try {
        const snapshot = await firebaseDb.collection(FIREBASE_COLLECTIONS.resenas)
            .orderBy("creadoEn", "desc")
            .limit(10)
            .get();

        snapshot.docs.reverse().forEach(doc => insertarTarjetaResena(doc.data()));
    } catch (error) {
        console.warn("No se pudieron cargar resenas desde Firebase.", error);
    }
}

// =========================================================================
// 6. CONTROL INTERACTIVO DEL MENÃš HAMBURGUESA (MÃ“VIL)
// =========================================================================
document.addEventListener("DOMContentLoaded", function() {
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    
    if (menuToggle && navMenu) {
        // Evento principal: Abre o cierra la cortina al pulsar la hamburguesa
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation(); // Evita conflictos con clics externos
            navMenu.classList.toggle('active');
            
            // AnimaciÃ³n del icono: Cambia entre barras (â˜°) y equis (âœ•)
            const icon = menuToggle.querySelector('i');
            if (icon) {
                if (navMenu.classList.contains('active')) {
                    icon.className = "fa-solid fa-xmark";
                    menuToggle.style.transform = "rotate(90deg)";
                } else {
                    icon.className = "fa-solid fa-bars";
                    menuToggle.style.transform = "rotate(0deg)";
                }
            }
        });
        
        // Cierre inteligente: Si el usuario da clic en un enlace del menÃº, la cortina se cierra sola
        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', function() {
                navMenu.classList.remove('active');
                const icon = menuToggle.querySelector('i');
                if (icon) {
                    icon.className = "fa-solid fa-bars";
                    menuToggle.style.transform = "rotate(0deg)";
                }
            });
        });
        
        // Cerrar si el usuario da un toque fuera del menÃº desplegable
        document.addEventListener('click', function(e) {
            if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
                navMenu.classList.remove('active');
                const icon = menuToggle.querySelector('i');
                if (icon) {
                    icon.className = "fa-solid fa-bars";
                    menuToggle.style.transform = "rotate(0deg)";
                }
            }
        });
    }
});


// =========================================================================
// CONTROLADORES DE INTERFAZ INTELIGENTES PARA EL CATÃLOGO (FASE 2)
// =========================================================================

function mostrarCatalogoCompleto() {
    // 1. Buscamos de forma automÃ¡tica TODAS las secciones y el footer de la pÃ¡gina principal
    // (Buscamos todas las secciones excepto la que se llama #vista-catalogo, el footer y el contacto rÃ¡pido)
    const elementosLanding = document.querySelectorAll('body > section:not(#vista-catalogo), body > footer, .quick-contact-section');
    
    elementosLanding.forEach(function(elemento) {
        elemento.style.display = 'none'; // Escondemos todo lo de la landing page
    });

    // 2. Mostramos la pantalla del catÃ¡logo
    let catalogo = document.getElementById('vista-catalogo');
    if (catalogo) {
        catalogo.style.display = 'block';
    }

    // 3. Te mandamos hasta arriba de la pantalla de inmediato
    window.scrollTo(0, 0);
}

function regresarAlInicio() {
    // 1. Volvemos a seleccionar todo lo que habÃ­amos ocultado
    const elementosLanding = document.querySelectorAll('body > section:not(#vista-catalogo), body > footer, .quick-contact-section');
    
    elementosLanding.forEach(function(elemento) {
        elemento.style.display = ''; // Al dejarlo vacÃ­o '', recupera su diseÃ±o original (flex, grid, block) desde el CSS
    });

    // 2. Ocultamos la pantalla del catÃ¡logo
    let catalogo = document.getElementById('vista-catalogo');
    if (catalogo) {
        catalogo.style.display = 'none';
    }

    // 3. Regresamos arriba
    window.scrollTo(0, 0);
}

// =========================================================================
// SISTEMA DE COMPRAS - FASE 3 (LOGIN Y REGISTRO)
// =========================================================================

let productoAComprar = ""; // AquÃ­ guardaremos temporalmente lo que el usuario quiere

// 1. Esta funciÃ³n se activa al darle clic a "Comprar" en el catÃ¡logo
function intentarComprar(nombreProducto) {
    productoAComprar = nombreProducto;
    // Ponemos el nombre del producto en el texto del modal
    let textoProducto = document.getElementById('productoSeleccionadoTexto');
    if(textoProducto) textoProducto.innerText = nombreProducto;
    
    // Mostramos la ventana emergente
    let modalLogin = document.getElementById('modalLoginCompra');
    if(modalLogin) modalLogin.style.display = 'flex'; 
}

// 2. FunciÃ³n para cerrar la ventana si se arrepienten
function cerrarModalLogin() {
    let modalLogin = document.getElementById('modalLoginCompra');
    if(modalLogin) modalLogin.style.display = 'none';
    
    // Limpiamos los campos por si acaso
    if(document.getElementById('loginNombre')) document.getElementById('loginNombre').value = "";
    if(document.getElementById('loginApellido')) document.getElementById('loginApellido').value = "";
    if(document.getElementById('loginTelefono')) document.getElementById('loginTelefono').value = "";
    if(document.getElementById('loginCorreo')) document.getElementById('loginCorreo').value = "";
}

// 3. FunciÃ³n para validar los datos y pasar a la pantalla de pago (Checkout)
function procesarLogin() {
    let nombre = document.getElementById('loginNombre').value.trim();
    let apellido = document.getElementById('loginApellido').value.trim();
    let telefono = document.getElementById('loginTelefono').value.trim();
    let correo = document.getElementById('loginCorreo').value.trim();

    // Validamos que no deje campos vacÃ­os
    if (nombre === "" || apellido === "" || telefono === "" || correo === "") {
        alert("Por favor, completa todos los campos para poder continuar con tu compra.");
        return; 
    }

    // Inyectamos los datos del usuario en la pantalla de Checkout
    document.getElementById('checkoutProducto').innerText = productoAComprar;
    document.getElementById('checkoutNombre').innerText = nombre + " " + apellido;

    // Cerramos la ventana de Login y ocultamos el catÃ¡logo
    cerrarModalLogin();
    document.getElementById('vista-catalogo').style.display = 'none';
    
    // Mostramos la pantalla de Checkout
    document.getElementById('vista-checkout').style.display = 'block';
    window.scrollTo(0, 0);
}

// 4. Si el usuario quiere regresar al catÃ¡logo desde el Checkout
function regresarAlCatalogo() {
    document.getElementById('vista-checkout').style.display = 'none';
    document.getElementById('vista-catalogo').style.display = 'block';
    window.scrollTo(0, 0);
}

// 5. Â¡El paso final! Confirmar el pedido y enviar a WhatsApp
async function confirmarPedido() {
    // 1. Recopilamos los datos del pedido
    let nombre = document.getElementById('loginNombre').value.trim();
    let producto = productoAComprar;
    
    // Obtenemos quÃ© mÃ©todo de pago eligiÃ³
    let metodoPagoRadio = document.querySelector('input[name="metodoPago"]:checked').value;
    let textoPago = "";
    if (metodoPagoRadio === 'tarjeta') textoPago = "Tarjeta de CrÃ©dito / DÃ©bito";
    if (metodoPagoRadio === 'transferencia') textoPago = "Transferencia SPEI";
    if (metodoPagoRadio === 'efectivo') textoPago = "Pago en Efectivo";

    // 2. Armamos el mensaje para WhatsApp (Usamos %0A para los saltos de lÃ­nea)
    let mensaje = "¡Hola! He realizado un nuevo pedido en la tienda REFRICAZ.%0A%0A";
    mensaje += "ðŸ“¦ *Producto:* " + producto + "%0A";
    mensaje += "ðŸ‘¤ *A nombre de:* " + nombre + "%0A";
    mensaje += "ðŸ’³ *Metodo de pago:* " + textoPago + "%0A%0A";
    mensaje += "Quedo a la espera de la confirmacion. ¡Gracias!";

    // 3. Configura tu nÃºmero (AsegÃºrate de poner el cÃ³digo de paÃ­s, por ejemplo 52 para MÃ©xico)
    let numeroWhatsApp = "525636154841"; // <

    // 4. Abrimos WhatsApp en una pestaÃ±a nueva
    let urlWhatsApp = "https://wa.me/" + numeroWhatsApp + "?text=" + mensaje;
    window.open(urlWhatsApp, '_blank');

    // 5. Ocultamos el Checkout y mostramos el modal de Ã©xito
    document.getElementById('vista-checkout').style.display = 'none';
    document.getElementById('modalExito').style.display = 'flex';
    
    // 6. Devolvemos la pÃ¡gina principal por debajo a su estado normal
    const elementosLanding = document.querySelectorAll('body > section:not(#vista-catalogo):not(#vista-checkout), body > footer, .quick-contact-section');
    elementosLanding.forEach(function(elemento) {
        elemento.style.display = '';
    });
}

// =========================================================================
// 7. TIENDA DEMO: CATALOGO DINAMICO, CARRITO Y PANEL ADMIN
// =========================================================================

const TIENDA_PRODUCTOS_KEY = "refricaz_productos_demo";
const TIENDA_CARRITO_KEY = "refricaz_carrito_demo";
const TIENDA_CLIENTES_KEY = "refricaz_clientes_demo";
const ADMIN_SESSION_KEY = "refricaz_admin_autenticado";
const TIENDA_SOLICITUDES_KEY = "refricaz_solicitudes_respaldo";
const TIENDA_RESENAS_KEY = "refricaz_resenas_respaldo";
const TIENDA_PEDIDOS_KEY = "refricaz_pedidos_respaldo";
const TIENDA_METRICAS_KEY = "refricaz_metricas_respaldo";
const TIENDA_SESION_CLIENTE_KEY = "refricaz_sesion_cliente";
const ADMIN_DEMO_USER = "admin@refricaz.com";
const ADMIN_DEMO_PASSWORD = "refricaz2026";
const FIREBASE_COLLECTIONS = {
    productos: "productos",
    clientes: "clientes",
    pedidos: "pedidos",
    resenas: "resenas",
    solicitudes: "solicitudes",
    metricas: "metricas"
};
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyAH_XRaXyItYP2StmYN1eRoTMBGSiIqRpc",
    authDomain: "refricaz-250ea.firebaseapp.com",
    projectId: "refricaz-250ea",
    storageBucket: "refricaz-250ea.firebasestorage.app",
    messagingSenderId: "240333928156",
    appId: "1:240333928156:web:d3d8ff89b8c170d47c2619"
};

const TIENDA_PRODUCTOS_DEFAULT = [
    {
        id: "lavadora-whirlpool-20kg",
        nombre: "Lavadora Carga Frontal 20kg",
        marca: "Whirlpool",
        categoria: "lavadora",
        descripcion: "Tecnologia de alta eficiencia con multiples ciclos de lavado automatico.",
        precio: 12500,
        precioOferta: 10990,
        inventario: 4,
        imagen: "Imagenes/lavadora.png",
        especificaciones: [
            "Capacidad: 20kg",
            "Carga frontal",
            "Ciclos automaticos de alta eficiencia",
            "Ideal para familias grandes"
        ],
        visible: true,
        destacado: true
    },
    {
        id: "refrigerador-samsung-french-door",
        nombre: "Refrigerador French Door 22 pies",
        marca: "Samsung",
        categoria: "refrigerador",
        descripcion: "Sistema de enfriamiento envolvente y cajones con control de humedad.",
        precio: 18900,
        precioOferta: null,
        inventario: 2,
        imagen: "Imagenes/refrigerador.png",
        especificaciones: [
            "Capacidad: 22 pies",
            "Puertas tipo French Door",
            "Control de humedad en cajones",
            "Sistema de enfriamiento envolvente"
        ],
        visible: true,
        destacado: true
    },
    {
        id: "microondas-lg-neochef",
        nombre: "Horno de Microondas NeoChef",
        marca: "LG",
        categoria: "microondas",
        descripcion: "Tecnologia Smart Inverter para coccion y descongelacion uniforme.",
        precio: 3200,
        precioOferta: 2790,
        inventario: 8,
        imagen: "Imagenes/microondas.png",
        especificaciones: [
            "Tecnologia Smart Inverter",
            "Coccion uniforme",
            "Descongelacion rapida",
            "Diseno compacto para cocina"
        ],
        visible: true,
        destacado: true
    },
    {
        id: "centro-lavado-mabe-gas",
        nombre: "Centro de Lavado a Gas 20kg",
        marca: "Mabe",
        categoria: "centro-lavado",
        descripcion: "Optimiza tu espacio lavando y secando de manera simultanea.",
        precio: 22000,
        precioOferta: null,
        inventario: 0,
        imagen: "Imagenes/centro-lavado.png",
        especificaciones: [
            "Capacidad: 20kg",
            "Sistema a gas",
            "Lavado y secado en un solo equipo",
            "Diseno vertical para espacios reducidos"
        ],
        visible: true,
        destacado: true
    }
];

let tiendaProductos = [];
let carritoCompra = [];
let clienteCompra = { nombreCompleto: "", telefono: "", correo: "" };
let clientesDemo = [];
let modoClienteCompra = "login";
let adminAutenticado = false;
let firebaseAuth = null;
let firebaseDb = null;
let firebaseStorage = null;
let firebaseListo = false;
let unsubscribeProductosFirebase = null;
let unsubscribePerfilFirebase = null;
let adminPedidos = [];
let adminMetricas = [];

function normalizarRol(valor) {
    const rol = String(valor || "").trim().toLowerCase();
    return rol === "admin" || rol === "administrador" ? "admin" : "cliente";
}

function clienteEsAdmin(perfil = {}) {
    return normalizarRol(perfil.rol) === "admin" ||
        perfil.admin === true ||
        normalizarCorreo(perfil.correo) === normalizarCorreo(ADMIN_DEMO_USER);
}

function normalizarPerfilCliente(perfil = {}) {
    const correo = normalizarCorreo(perfil.correo || perfil.email || "");
    const rol = clienteEsAdmin({ ...perfil, correo }) ? "admin" : normalizarRol(perfil.rol);
    return {
        uid: perfil.uid || perfil.id || "",
        nombreCompleto: perfil.nombreCompleto || perfil.nombre || correo || "Cliente",
        telefono: perfil.telefono || "",
        correo,
        rol
    };
}

function actualizarEstadoAdmin(esAdmin) {
    adminAutenticado = Boolean(esAdmin);
    if (adminAutenticado) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    } else {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
    actualizarControlesAdminEnTienda();
}

function sincronizarClienteEnListaLocal(perfil) {
    const perfilNormalizado = normalizarPerfilCliente(perfil);
    if (!perfilNormalizado.correo) return perfilNormalizado;

    const indice = clientesDemo.findIndex(cliente =>
        (perfilNormalizado.uid && cliente.uid === perfilNormalizado.uid) ||
        normalizarCorreo(cliente.correo) === perfilNormalizado.correo
    );

    if (indice >= 0) {
        clientesDemo[indice] = { ...clientesDemo[indice], ...perfilNormalizado };
    } else {
        clientesDemo.push(perfilNormalizado);
    }

    guardarStorageSeguro(TIENDA_CLIENTES_KEY, clientesDemo);
    return perfilNormalizado;
}

function conTiempoLimite(promesa, milisegundos = 6500) {
    return Promise.race([
        promesa,
        new Promise((_, reject) => {
            setTimeout(() => reject(new Error("Tiempo de espera agotado")), milisegundos);
        })
    ]);
}

function agregarRespaldoLocal(clave, registro) {
    const lista = leerStorageSeguro(clave, []);
    lista.unshift({
        ...registro,
        guardadoLocalEn: new Date().toISOString()
    });
    guardarStorageSeguro(clave, lista.slice(0, 100));
}

function registrarMetrica(tipo, datos = {}) {
    const metricas = leerStorageSeguro(TIENDA_METRICAS_KEY, {
        visitas: 0,
        chatbot: 0,
        contactoDirecto: 0,
        ventas: 0,
        eventos: []
    });

    if (tipo === "visita") metricas.visitas += 1;
    if (tipo === "chatbot") metricas.chatbot += 1;
    if (tipo === "contactoDirecto") metricas.contactoDirecto += 1;
    if (tipo === "venta") metricas.ventas += 1;

    metricas.eventos.unshift({
        tipo,
        datos,
        fecha: new Date().toISOString()
    });
    metricas.eventos = metricas.eventos.slice(0, 200);
    guardarStorageSeguro(TIENDA_METRICAS_KEY, metricas);

    if (firebaseDisponible()) {
        firebaseDb.collection(FIREBASE_COLLECTIONS.metricas).add({
            tipo,
            datos,
            creadoEn: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(error => console.warn("No se pudo guardar metrica en Firebase.", error));
    }
}

document.addEventListener("DOMContentLoaded", inicializarTiendaRefricaz);

async function inicializarTiendaRefricaz() {
    tiendaProductos = leerStorageSeguro(TIENDA_PRODUCTOS_KEY, TIENDA_PRODUCTOS_DEFAULT);
    carritoCompra = leerStorageSeguro(TIENDA_CARRITO_KEY, []);
    clientesDemo = leerStorageSeguro(TIENDA_CLIENTES_KEY, []);
    clienteCompra = normalizarPerfilCliente(leerStorageSeguro(TIENDA_SESION_CLIENTE_KEY, { nombreCompleto: "", telefono: "", correo: "" }));
    actualizarEstadoAdmin(clienteEsAdmin(clienteCompra));

    inicializarFirebaseRefricaz();
    if (firebaseListo) {
        observarSesionFirebase();
        if (firebaseAuth.currentUser) {
            await aplicarUsuarioFirebase(firebaseAuth.currentUser, { silencioso: true });
        }
        tiendaProductos = await cargarProductosFirebase();
        if (adminAutenticado) {
            await actualizarDashboardAdminDesdeFirebase();
        }
        await cargarResenasFirebase();
        suscribirProductosFirebase();
    }

    normalizarCarrito();
    renderizarTiendaCompleta();
    cambiarModoCliente("login");
    actualizarBotonSesionCliente();
    actualizarVisibilidadChatbot();
    actualizarControlesAdminEnTienda();

    const adminForm = document.getElementById("adminProductForm");
    if (adminForm) {
        adminForm.addEventListener("submit", guardarProductoDesdeAdmin);
    }

    document.querySelectorAll("[data-nav-link]").forEach(link => {
        link.addEventListener("click", navegarDesdeMenuPrincipal);
    });

    document.querySelectorAll('input[name="metodoPago"]').forEach(input => {
        input.addEventListener("change", actualizarFormularioPago);
    });

    const carritoOverlay = document.getElementById("carritoOverlay");
    if (carritoOverlay) {
        carritoOverlay.addEventListener("click", function(event) {
            if (event.target === carritoOverlay) toggleCarrito(false);
        });
    }

    const modalAgotado = document.getElementById("modalAgotado");
    if (modalAgotado) {
        modalAgotado.addEventListener("click", function(event) {
            if (event.target === modalAgotado) cerrarModalAgotado();
        });
    }

    window.addEventListener("hashchange", revisarHashAdmin);
    revisarHashAdmin();
}

function inicializarFirebaseRefricaz() {
    try {
        if (!window.firebase || !firebase.initializeApp) {
            console.warn("Firebase SDK no esta disponible. Se usara respaldo local.");
            return;
        }

        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
        }

        firebaseAuth = firebase.auth();
        firebaseDb = firebase.firestore();
        firebaseStorage = firebase.storage();
        firebaseListo = true;
    } catch (error) {
        firebaseListo = false;
        console.warn("No se pudo inicializar Firebase. Se usara respaldo local.", error);
    }
}

function firebaseDisponible() {
    return Boolean(firebaseListo && firebaseDb && firebaseAuth);
}

function storageDisponible() {
    return Boolean(firebaseListo && firebaseStorage);
}

function observarSesionFirebase() {
    if (!firebaseAuth || observarSesionFirebase.activo) return;
    observarSesionFirebase.activo = true;

    firebaseAuth.onAuthStateChanged(async usuario => {
        if (usuario) {
            await aplicarUsuarioFirebase(usuario, { silencioso: true });
            return;
        }

        detenerSuscripcionPerfilCliente();
        if (!clienteCompra.correo) actualizarEstadoAdmin(false);
    });
}

async function obtenerPerfilUsuarioFirebase(usuarioAuth) {
    if (!firebaseDisponible() || !usuarioAuth) return null;

    const ref = firebaseDb.collection(FIREBASE_COLLECTIONS.clientes).doc(usuarioAuth.uid);
    const doc = await conTiempoLimite(ref.get(), 7000);
    const datos = doc.exists ? doc.data() : {};
    const perfil = normalizarPerfilCliente({
        ...datos,
        uid: usuarioAuth.uid,
        nombreCompleto: datos.nombreCompleto || usuarioAuth.displayName || usuarioAuth.email,
        correo: datos.correo || usuarioAuth.email
    });

    if (!doc.exists) {
        await guardarClientePerfilFirebase(usuarioAuth, perfil);
    }

    return perfil;
}

async function aplicarUsuarioFirebase(usuarioAuth, opciones = {}) {
    try {
        const perfil = await obtenerPerfilUsuarioFirebase(usuarioAuth);
        if (!perfil) return null;

        clienteCompra = perfil;
        sincronizarClienteEnListaLocal(clienteCompra);
        guardarSesionCliente();
        actualizarEstadoAdmin(clienteEsAdmin(clienteCompra));
        iniciarSuscripcionPerfilCliente(usuarioAuth.uid);

        if (adminAutenticado) {
            await actualizarDashboardAdminDesdeFirebase();
        }

        return clienteCompra;
    } catch (error) {
        if (!opciones.silencioso) {
            alert("No pudimos cargar los datos de tu cuenta. Intenta de nuevo.");
        }
        console.warn("No se pudo aplicar la sesion Firebase.", error);
        return null;
    }
}

function iniciarSuscripcionPerfilCliente(uid) {
    if (!firebaseDisponible() || !uid) return;
    detenerSuscripcionPerfilCliente();

    unsubscribePerfilFirebase = firebaseDb.collection(FIREBASE_COLLECTIONS.clientes).doc(uid)
        .onSnapshot(doc => {
            if (!doc.exists) return;
            const perfilActualizado = normalizarPerfilCliente({ uid, ...doc.data() });
            clienteCompra = perfilActualizado;
            sincronizarClienteEnListaLocal(clienteCompra);
            guardarSesionCliente();
            actualizarEstadoAdmin(clienteEsAdmin(perfilActualizado));
            if (adminAutenticado) {
                actualizarDashboardAdminDesdeFirebase();
            } else if (document.getElementById("vista-admin")?.style.display !== "none") {
                regresarAlInicio();
            }
        }, error => {
            console.warn("No se pudo escuchar el perfil del usuario.", error);
        });
}

function detenerSuscripcionPerfilCliente() {
    if (typeof unsubscribePerfilFirebase === "function") {
        unsubscribePerfilFirebase();
        unsubscribePerfilFirebase = null;
    }
}

async function subirImagenProductoSiExiste(idProducto) {
    const inputArchivo = document.getElementById("adminImagenArchivo");
    const archivo = inputArchivo?.files?.[0];
    if (!archivo) return document.getElementById("adminImagen").value.trim();

    if (!storageDisponible()) {
        alert("Firebase Storage no esta disponible. Puedes pegar una URL de imagen en el campo Imagen.");
        return "";
    }

    const extension = archivo.name.split(".").pop() || "jpg";
    const ruta = `productos/${idProducto}-${Date.now()}.${extension}`;
    const ref = firebaseStorage.ref(ruta);
    const snapshot = await conTiempoLimite(ref.put(archivo, { contentType: archivo.type }), 20000);
    return await conTiempoLimite(snapshot.ref.getDownloadURL(), 10000);
}

async function cargarProductosFirebase() {
    if (!firebaseDisponible()) return leerStorageSeguro(TIENDA_PRODUCTOS_KEY, TIENDA_PRODUCTOS_DEFAULT);

    try {
        const snapshot = await firebaseDb.collection(FIREBASE_COLLECTIONS.productos).get();
        if (snapshot.empty) {
            const productosBase = leerStorageSeguro(TIENDA_PRODUCTOS_KEY, TIENDA_PRODUCTOS_DEFAULT);
            await guardarProductosInicialesFirebase(productosBase);
            return productosBase;
        }

        const productos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, productos);
        return productos;
    } catch (error) {
        console.warn("No se pudieron leer productos en Firebase.", error);
        mostrarToast("Firebase sin permisos de lectura, usando respaldo local");
        return leerStorageSeguro(TIENDA_PRODUCTOS_KEY, TIENDA_PRODUCTOS_DEFAULT);
    }
}

async function guardarProductosInicialesFirebase(productos) {
    if (!adminAutenticado) return;

    try {
        const batch = firebaseDb.batch();
        productos.forEach(producto => {
            const ref = firebaseDb.collection(FIREBASE_COLLECTIONS.productos).doc(producto.id);
            batch.set(ref, producto, { merge: true });
        });
        await batch.commit();
    } catch (error) {
        console.warn("No se pudo sembrar el catalogo inicial en Firebase.", error);
    }
}

function suscribirProductosFirebase() {
    if (!firebaseDisponible() || unsubscribeProductosFirebase) return;

    unsubscribeProductosFirebase = firebaseDb.collection(FIREBASE_COLLECTIONS.productos)
        .onSnapshot(snapshot => {
            if (snapshot.empty) return;
            tiendaProductos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, tiendaProductos);
            normalizarCarrito();
            renderizarTiendaCompleta();
        }, error => {
            console.warn("No se pudo mantener la sincronizacion de productos.", error);
        });
}

async function cargarClientesFirebase() {
    if (!firebaseDisponible() || !adminAutenticado) return clientesDemo;

    try {
        const snapshot = await firebaseDb.collection(FIREBASE_COLLECTIONS.clientes).get();
        clientesDemo = snapshot.docs.map(doc => normalizarPerfilCliente({ id: doc.id, uid: doc.id, ...doc.data() }));
        guardarStorageSeguro(TIENDA_CLIENTES_KEY, clientesDemo);
        return clientesDemo;
    } catch (error) {
        console.warn("No se pudieron leer clientes en Firebase.", error);
        return clientesDemo;
    }
}

async function cargarPedidosFirebase() {
    adminPedidos = leerStorageSeguro(TIENDA_PEDIDOS_KEY, []);
    if (!firebaseDisponible() || !adminAutenticado) return adminPedidos;

    try {
        const snapshot = await firebaseDb.collection(FIREBASE_COLLECTIONS.pedidos)
            .orderBy("creadoEn", "desc")
            .limit(60)
            .get();

        adminPedidos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return adminPedidos;
    } catch (error) {
        console.warn("No se pudieron leer ventas en Firebase.", error);
        return adminPedidos;
    }
}

async function cargarMetricasFirebase() {
    adminMetricas = [];
    if (!firebaseDisponible() || !adminAutenticado) return adminMetricas;

    try {
        const snapshot = await firebaseDb.collection(FIREBASE_COLLECTIONS.metricas)
            .orderBy("creadoEn", "desc")
            .limit(250)
            .get();

        adminMetricas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return adminMetricas;
    } catch (error) {
        console.warn("No se pudieron leer metricas en Firebase.", error);
        return adminMetricas;
    }
}

async function actualizarDashboardAdminDesdeFirebase() {
    if (!adminAutenticado) return;

    await Promise.all([
        cargarClientesFirebase(),
        cargarPedidosFirebase(),
        cargarMetricasFirebase()
    ]);

    renderizarEstadisticasAdmin();
    renderizarTablaVentasAdmin();
    renderizarUsuariosAdmin();
}

async function guardarClientePerfilFirebase(usuarioAuth, perfil) {
    if (!firebaseDisponible() || !usuarioAuth) return;

    const perfilNormalizado = normalizarPerfilCliente({
        ...perfil,
        uid: usuarioAuth.uid,
        correo: usuarioAuth.email || perfil.correo
    });

    await firebaseDb.collection(FIREBASE_COLLECTIONS.clientes).doc(usuarioAuth.uid).set({
        uid: usuarioAuth.uid,
        nombreCompleto: perfilNormalizado.nombreCompleto,
        telefono: perfilNormalizado.telefono,
        correo: perfilNormalizado.correo,
        rol: perfilNormalizado.rol,
        actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
}

async function guardarProductoFirebase(producto) {
    if (!firebaseDisponible() || !adminAutenticado) return false;

    try {
        await firebaseDb.collection(FIREBASE_COLLECTIONS.productos).doc(producto.id).set({
            ...producto,
            actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        return true;
    } catch (error) {
        console.warn("No se pudo guardar producto en Firebase.", error);
        mostrarToast("Producto guardado localmente. Revisa reglas de Firebase.");
        return false;
    }
}

async function eliminarProductoFirebase(idProducto) {
    if (!firebaseDisponible() || !adminAutenticado) return false;

    try {
        await firebaseDb.collection(FIREBASE_COLLECTIONS.productos).doc(idProducto).delete();
        return true;
    } catch (error) {
        console.warn("No se pudo eliminar producto en Firebase.", error);
        mostrarToast("Producto eliminado localmente. Revisa reglas de Firebase.");
        return false;
    }
}

async function guardarPedidoFirebase(pedido) {
    if (!firebaseDisponible()) return false;

    try {
        await conTiempoLimite(firebaseDb.collection(FIREBASE_COLLECTIONS.pedidos).add({
            ...pedido,
            creadoEn: firebase.firestore.FieldValue.serverTimestamp()
        }), 6000);
        return true;
    } catch (error) {
        console.warn("No se pudo registrar pedido en Firebase.", error);
        mostrarToast("Pedido enviado por WhatsApp. Firebase no permitio guardar.");
        return false;
    }
}

function normalizarTelefonoWhatsApp(telefono) {
    const digitos = String(telefono || "").replace(/\D/g, "");
    if (!digitos) return "";
    if (digitos.startsWith("52")) return digitos;
    return `52${digitos}`;
}

function crearTextoTicket(pedido) {
    const lineas = pedido.items.map(item =>
        `- ${item.nombre} x ${item.cantidad}: ${formatearPrecio(item.subtotal)}`
    );
    return [
        "Ticket de compra REFRICAZ",
        "",
        `Folio: ${pedido.folio}`,
        `Cliente: ${pedido.cliente.nombreCompleto}`,
        `Telefono: ${pedido.cliente.telefono}`,
        `Correo: ${pedido.cliente.correo}`,
        `Metodo de pago: ${pedido.metodoPago}`,
        "",
        "Productos:",
        ...lineas,
        "",
        `Total: ${formatearPrecio(pedido.total)}`,
        "",
        "Gracias por tu compra. El equipo de REFRICAZ dara seguimiento a tu pedido."
    ].join("\n");
}

function mostrarTicketCliente(pedido) {
    const modal = document.getElementById("modalExito");
    const contenido = modal?.querySelector(".modal-success-content");
    if (!modal || !contenido) return;

    const ticket = crearTextoTicket(pedido);
    const correo = encodeURIComponent(pedido.cliente.correo || "");
    const asunto = encodeURIComponent(`Ticket REFRICAZ ${pedido.folio}`);
    const cuerpo = encodeURIComponent(ticket);
    const telefono = normalizarTelefonoWhatsApp(pedido.cliente.telefono);

    contenido.innerHTML = `
        <i class="fa-solid fa-circle-check success-icon"></i>
        <h3>Pedido registrado</h3>
        <p>Generamos el ticket de compra. Puedes enviarlo al correo y WhatsApp del cliente.</p>
        <div class="ticket-actions">
            <a class="ticket-mail" href="mailto:${correo}?subject=${asunto}&body=${cuerpo}">
                <i class="fa-solid fa-envelope"></i> Enviar correo
            </a>
            <a class="ticket-wa" target="_blank" href="https://wa.me/${telefono}?text=${cuerpo}">
                <i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp
            </a>
        </div>
        <button type="button" class="btn-success-close" onclick="cerrarModalExito()">Cerrar</button>
    `;
    modal.style.display = "flex";
}

async function enviarTicketPorCorreo(pedido) {
    try {
        const response = await conTiempoLimite(fetch("/api/sendTicket", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                to: pedido.cliente.correo,
                subject: `Ticket de compra REFRICAZ ${pedido.folio}`,
                ticket: crearTextoTicket(pedido),
                pedido
            })
        }), 10000);

        if (!response.ok) {
            throw new Error(`Funcion respondio ${response.status}`);
        }
        return true;
    } catch (error) {
        console.warn("No se pudo enviar ticket automatico por correo. En hosting con Functions revisa variables SMTP.", error);
        return false;
    }
}

async function guardarSolicitudFirebase(solicitud) {
    if (!firebaseDisponible()) return false;

    try {
        await conTiempoLimite(firebaseDb.collection(FIREBASE_COLLECTIONS.solicitudes).add({
            ...solicitud,
            creadoEn: firebase.firestore.FieldValue.serverTimestamp()
        }), 5000);
        return true;
    } catch (error) {
        console.warn("No se pudo registrar la solicitud en Firebase.", error);
        return false;
    }
}

async function guardarInventarioDespuesDePedido(itemsPedido = carritoCompra) {
    if (!firebaseDisponible()) return false;

    try {
        const batch = firebaseDb.batch();
        itemsPedido.forEach(item => {
            const producto = obtenerProductoPorId(item.id);
            if (!producto) return;
            const nuevoInventario = Math.max(0, Number(producto.inventario) - Number(item.cantidad));
            const vendidosActuales = Number(producto.vendidos) || 0;
            const ref = firebaseDb.collection(FIREBASE_COLLECTIONS.productos).doc(producto.id);
            batch.update(ref, {
                inventario: nuevoInventario,
                vendidos: vendidosActuales + Number(item.cantidad),
                actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
            });
            producto.inventario = nuevoInventario;
            producto.vendidos = vendidosActuales + Number(item.cantidad);
        });
        await conTiempoLimite(batch.commit(), 6000);
        guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, tiendaProductos);
        return true;
    } catch (error) {
        console.warn("No se pudo actualizar inventario en Firebase.", error);
        return false;
    }
}

function leerStorageSeguro(clave, respaldo) {
    try {
        const valor = localStorage.getItem(clave);
        return valor ? JSON.parse(valor) : JSON.parse(JSON.stringify(respaldo));
    } catch (error) {
        return JSON.parse(JSON.stringify(respaldo));
    }
}

function guardarStorageSeguro(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch (error) {
        console.warn("No se pudo guardar en localStorage", error);
    }
}

function guardarSesionCliente() {
    clienteCompra = normalizarPerfilCliente(clienteCompra);
    guardarStorageSeguro(TIENDA_SESION_CLIENTE_KEY, clienteCompra);
    actualizarBotonSesionCliente();
}

function cerrarSesionCliente() {
    detenerSuscripcionPerfilCliente();
    clienteCompra = { nombreCompleto: "", telefono: "", correo: "" };
    localStorage.removeItem(TIENDA_SESION_CLIENTE_KEY);
    actualizarEstadoAdmin(false);
    if (firebaseAuth?.currentUser) {
        firebaseAuth.signOut().catch(error => console.warn("No se pudo cerrar sesion Firebase.", error));
    }
    actualizarBotonSesionCliente();
    mostrarToast("Sesion de cliente cerrada");
}

function actualizarBotonSesionCliente() {
    const boton = document.querySelector(".btn-user-access");
    if (!boton) return;

    if (clienteCompra.correo) {
        const nombre = clienteCompra.nombreCompleto.split(" ")[0] || "Cliente";
        boton.innerHTML = `<i class="fa-solid fa-user-check"></i> ${escapeHtml(nombre)} / Salir`;
        boton.onclick = cerrarSesionCliente;
        const nombreComentario = document.getElementById("commentUser");
        if (nombreComentario && !nombreComentario.value) {
            nombreComentario.value = clienteCompra.nombreCompleto;
        }
    } else {
        boton.innerHTML = '<i class="fa-solid fa-user"></i> Iniciar sesion';
        boton.onclick = abrirLoginGeneral;
    }
}

function mostrarToast(mensaje, tipo = "info") {
    let toast = document.getElementById("appToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "appToast";
        toast.className = "app-toast";
        document.body.appendChild(toast);
    }

    toast.className = `app-toast ${tipo}`;
    toast.innerText = mensaje;
    toast.classList.add("visible");
    clearTimeout(window.toastTimerRefricaz);
    window.toastTimerRefricaz = setTimeout(() => {
        toast.classList.remove("visible");
    }, 2300);
}

function renderizarTiendaCompleta() {
    actualizarOpcionesDeFiltros();
    renderizarVentasCarousel();
    renderizarCatalogo();
    renderizarCarrito();
    renderizarAdminProductos();
    renderizarEstadisticasAdmin();
    renderizarTablaVentasAdmin();
    renderizarUsuariosAdmin();
}

function navegarDesdeMenuPrincipal(event) {
    event.preventDefault();
    const hash = event.currentTarget.getAttribute("href");
    regresarAlInicio();
    setTimeout(() => {
        const destino = document.querySelector(hash);
        if (destino) destino.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
}

function formatearPrecio(valor) {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        maximumFractionDigits: 0
    }).format(Number(valor) || 0);
}

function escapeHtml(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function slugify(texto) {
    return String(texto || "producto")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "producto";
}

function productoTieneOferta(producto) {
    const precio = Number(producto.precio) || 0;
    const oferta = Number(producto.precioOferta) || 0;
    return oferta > 0 && oferta < precio;
}

function obtenerPrecioFinal(producto) {
    return productoTieneOferta(producto) ? Number(producto.precioOferta) : Number(producto.precio || 0);
}

function obtenerProductoPorId(id) {
    return tiendaProductos.find(producto => producto.id === id);
}

function obtenerProductosVisibles() {
    return tiendaProductos.filter(producto => producto.visible !== false);
}

function actualizarOpcionesDeFiltros() {
    const filtroMarca = document.getElementById("filterMarca");
    if (!filtroMarca) return;

    const marcaActual = filtroMarca.value || "todas";
    const marcas = [...new Set(tiendaProductos.map(producto => producto.marca).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b));

    filtroMarca.innerHTML = '<option value="todas">Todas las Marcas</option>' +
        marcas.map(marca => `<option value="${escapeHtml(marca.toLowerCase())}">${escapeHtml(marca)}</option>`).join("");

    filtroMarca.value = marcas.some(marca => marca.toLowerCase() === marcaActual) ? marcaActual : "todas";
}

function renderizarVentasCarousel() {
    const carousel = document.getElementById("ventasCarousel");
    if (!carousel) return;

    const productos = obtenerProductosVisibles()
        .filter(producto => producto.destacado !== false)
        .slice(0, 8);

    carousel.innerHTML = productos.map(producto => {
        const agotado = Number(producto.inventario) <= 0;
        return `
            <button type="button" class="product-card ${agotado ? "is-sold-out" : ""}" onclick="seleccionarProductoCatalogo('${producto.id}')">
                <div class="product-image-wrap compact">
                    <img src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}" onerror="this.onerror=null;this.src='Imagenes/refrigerador.png';">
                    ${agotado ? '<span class="stock-badge sold">Agotado</span>' : productoTieneOferta(producto) ? '<span class="stock-badge offer">Oferta</span>' : ""}
                </div>
                <div class="product-info">
                    <span class="brand-tag">${escapeHtml(producto.marca)}</span>
                    <h3>${escapeHtml(producto.nombre)}</h3>
                    <p class="price">${formatearPrecio(obtenerPrecioFinal(producto))}</p>
                </div>
            </button>
        `;
    }).join("");
}

function filtrarProductos() {
    renderizarCatalogo();
}

function renderizarCatalogo() {
    const grid = document.getElementById("gridProductos");
    if (!grid) return;

    const busqueda = (document.getElementById("searchProduct")?.value || "").toLowerCase().trim();
    const equipo = document.getElementById("filterEquipo")?.value || "todos";
    const marca = document.getElementById("filterMarca")?.value || "todas";

    const productosFiltrados = obtenerProductosVisibles().filter(producto => {
        const textoProducto = `${producto.nombre} ${producto.marca} ${producto.categoria} ${producto.descripcion}`.toLowerCase();
        const coincideBusqueda = !busqueda || textoProducto.includes(busqueda);
        const coincideEquipo = equipo === "todos" || producto.categoria === equipo;
        const coincideMarca = marca === "todas" || String(producto.marca).toLowerCase() === marca;
        return coincideBusqueda && coincideEquipo && coincideMarca;
    });

    grid.innerHTML = productosFiltrados.map(renderizarTarjetaProducto).join("");

    const emptyState = document.getElementById("catalogEmptyState");
    if (emptyState) emptyState.style.display = productosFiltrados.length ? "none" : "block";
}

function renderizarTarjetaProducto(producto) {
    const agotado = Number(producto.inventario) <= 0;
    const oferta = productoTieneOferta(producto);
    const precioFinal = obtenerPrecioFinal(producto);

    return `
        <article class="product-shop-card ${agotado ? "is-sold-out" : ""}" data-equipo="${escapeHtml(producto.categoria)}" data-marca="${escapeHtml(String(producto.marca).toLowerCase())}">
            <button type="button" onclick="seleccionarProductoCatalogo('${producto.id}')" class="product-detail-link" aria-label="Ver detalle de ${escapeHtml(producto.nombre)}">
            <div class="product-image-wrap">
                <img src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}" onerror="this.onerror=null;this.src='Imagenes/refrigerador.png';">
                ${agotado ? '<span class="stock-badge sold">Agotado</span>' : oferta ? '<span class="stock-badge offer">Oferta</span>' : ""}
            </div>
            </button>
            <span class="brand-tag">${escapeHtml(producto.marca)}</span>
            <button type="button" onclick="seleccionarProductoCatalogo('${producto.id}')" class="product-title-button">
                <h3>${escapeHtml(producto.nombre)}</h3>
            </button>
            <p class="product-description">${escapeHtml(producto.descripcion)}</p>
            <div class="stock-line ${agotado ? "sold" : ""}">
                <i class="fa-solid ${agotado ? "fa-circle-xmark" : "fa-box"}"></i>
                ${agotado ? "Sin inventario" : `${Number(producto.inventario)} disponibles`}
            </div>
            <div class="price-stack">
                ${oferta ? `<span class="old-price">${formatearPrecio(producto.precio)}</span>` : ""}
                <span class="price">${formatearPrecio(precioFinal)}</span>
            </div>
            <div class="product-card-actions">
                <button type="button" onclick="agregarAlCarrito('${producto.id}')" class="btn-icon-action" ${agotado ? "disabled" : ""}>
                    <i class="fa-solid fa-cart-plus"></i>
                    Agregar
                </button>
                <button type="button" onclick="comprarAhora('${producto.id}')" class="btn btn-primary btn-buy-card" ${agotado ? "disabled" : ""}>
                    Comprar
                </button>
            </div>
        </article>
    `;
}

function obtenerEspecificacionesProducto(producto) {
    if (Array.isArray(producto.especificaciones) && producto.especificaciones.length) {
        return producto.especificaciones.filter(Boolean);
    }

    return [
        `Marca: ${producto.marca}`,
        `Categoria: ${producto.categoria}`,
        `Inventario disponible: ${Number(producto.inventario) || 0}`,
        productoTieneOferta(producto) ? "Producto con oferta activa" : "Precio regular"
    ];
}

function seleccionarProductoCatalogo(idProducto) {
    const producto = obtenerProductoPorId(idProducto);
    if (!producto) return;

    if (Number(producto.inventario) <= 0) {
        abrirModalAgotado(idProducto);
        return;
    }

    verDetalleProducto(idProducto);
}

function abrirModalAgotado(idProducto) {
    const producto = obtenerProductoPorId(idProducto);
    const modal = document.getElementById("modalAgotado");
    const contenido = document.getElementById("agotadoContenido");
    if (!producto || !modal || !contenido) return;

    let relacionados = obtenerProductosVisibles()
        .filter(item => item.id !== producto.id && item.categoria === producto.categoria)
        .sort((a, b) => (Number(b.inventario) > 0) - (Number(a.inventario) > 0))
        .slice(0, 4);
    const sonMismaCategoria = relacionados.length > 0;

    if (!relacionados.length) {
        relacionados = obtenerProductosVisibles()
            .filter(item => item.id !== producto.id && Number(item.inventario) > 0)
            .slice(0, 4);
    }

    contenido.innerHTML = `
        <div class="soldout-header">
            <i class="fa-solid fa-circle-exclamation"></i>
            <span>Temporalmente agotado</span>
            <h3>${escapeHtml(producto.nombre)}</h3>
            <p>Este producto no cuenta con inventario por el momento. Puedes revisar opciones relacionadas del mismo tipo de equipo.</p>
        </div>
        <div class="related-products">
            <h4>${sonMismaCategoria ? "Productos relacionados" : "Alternativas disponibles"}</h4>
            ${relacionados.length ? `
                <div class="related-grid">
                    ${relacionados.map(item => `
                        <button type="button" class="related-card ${Number(item.inventario) <= 0 ? "is-sold-out" : ""}" onclick="cerrarModalAgotado(); seleccionarProductoCatalogo('${item.id}')">
                            <img src="${escapeHtml(item.imagen)}" alt="${escapeHtml(item.nombre)}" onerror="this.onerror=null;this.src='Imagenes/refrigerador.png';">
                            <span>${escapeHtml(item.marca)}</span>
                            <strong>${escapeHtml(item.nombre)}</strong>
                            <small>${Number(item.inventario) <= 0 ? "Agotado" : formatearPrecio(obtenerPrecioFinal(item))}</small>
                        </button>
                    `).join("")}
                </div>
            ` : '<p class="no-related">Por ahora no hay productos relacionados en esta categoria.</p>'}
        </div>
    `;

    modal.style.display = "flex";
}

function cerrarModalAgotado() {
    const modal = document.getElementById("modalAgotado");
    if (modal) modal.style.display = "none";
}

function verDetalleProducto(idProducto) {
    const producto = obtenerProductoPorId(idProducto);
    const contenedor = document.getElementById("productoDetalleContenido");
    if (!producto || !contenedor) return;

    const agotado = Number(producto.inventario) <= 0;
    const oferta = productoTieneOferta(producto);
    const especificaciones = obtenerEspecificacionesProducto(producto);

    contenedor.innerHTML = `
        <div class="product-detail-media ${agotado ? "is-sold-out" : ""}">
            <img src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}" onerror="this.onerror=null;this.src='Imagenes/refrigerador.png';">
            ${agotado ? '<span class="stock-badge sold">Agotado</span>' : oferta ? '<span class="stock-badge offer">Oferta</span>' : ""}
        </div>
        <div class="product-detail-info">
            <span class="brand-tag">${escapeHtml(producto.marca)}</span>
            <h2>${escapeHtml(producto.nombre)}</h2>
            <p>${escapeHtml(producto.descripcion)}</p>
            <div class="price-stack detail-price">
                ${oferta ? `<span class="old-price">${formatearPrecio(producto.precio)}</span>` : ""}
                <span class="price">${formatearPrecio(obtenerPrecioFinal(producto))}</span>
            </div>
            <div class="stock-line ${agotado ? "sold" : ""}">
                <i class="fa-solid ${agotado ? "fa-circle-xmark" : "fa-box"}"></i>
                ${agotado ? "Sin inventario disponible" : `${Number(producto.inventario)} piezas disponibles`}
            </div>
            <div class="product-specs">
                <h3>Especificaciones</h3>
                <ul>
                    ${especificaciones.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
            </div>
            <div class="product-detail-actions">
                <button type="button" onclick="agregarAlCarrito('${producto.id}')" class="btn-icon-action" ${agotado ? "disabled" : ""}>
                    <i class="fa-solid fa-cart-plus"></i> Agregar al carrito
                </button>
                <button type="button" onclick="comprarAhora('${producto.id}')" class="btn btn-primary" ${agotado ? "disabled" : ""}>
                    Comprar ahora
                </button>
            </div>
        </div>
    `;

    mostrarVistaEspecial("vista-producto");
}

function agregarAlCarrito(idProducto, cantidad = 1, abrirPanel = true) {
    const producto = obtenerProductoPorId(idProducto);
    if (!producto || producto.visible === false) return false;

    const inventario = Number(producto.inventario) || 0;
    if (inventario <= 0) {
        abrirModalAgotado(idProducto);
        return false;
    }

    const itemActual = carritoCompra.find(item => item.id === idProducto);
    const cantidadActual = itemActual ? Number(itemActual.cantidad) : 0;
    const nuevaCantidad = Math.min(cantidadActual + Number(cantidad || 1), inventario);

    if (itemActual) {
        if (cantidadActual >= inventario) {
            alert("Ya agregaste todo el inventario disponible de este producto.");
            return false;
        }
        itemActual.cantidad = nuevaCantidad;
    } else {
        carritoCompra.push({ id: idProducto, cantidad: Math.max(1, nuevaCantidad) });
    }

    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
    renderizarCarrito();
    mostrarToast("Producto agregado al carrito", "success");
    if (abrirPanel) toggleCarrito(true);
    return true;
}

function comprarAhora(idProducto) {
    const agregado = agregarAlCarrito(idProducto, 1, false);
    if (agregado) abrirLoginParaCarrito();
}

function intentarComprar(productoReferencia) {
    const producto = tiendaProductos.find(item =>
        item.id === productoReferencia ||
        item.nombre === productoReferencia ||
        `${item.nombre} ${item.marca}`.toLowerCase().includes(String(productoReferencia).toLowerCase())
    );

    if (producto) comprarAhora(producto.id);
}

function normalizarCarrito() {
    carritoCompra = carritoCompra
        .map(item => {
            const producto = obtenerProductoPorId(item.id);
            if (!producto) return null;
            const inventario = Number(producto.inventario) || 0;
            const cantidad = Math.min(Math.max(Number(item.cantidad) || 1, 1), inventario);
            return inventario > 0 ? { id: item.id, cantidad } : null;
        })
        .filter(Boolean);
    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
}

function renderizarCarrito() {
    normalizarCarrito();

    const contador = document.getElementById("carrito-contador");
    const itemsContainer = document.getElementById("carritoItems");
    const totalContainer = document.getElementById("carrito-total");
    const totalCantidad = carritoCompra.reduce((total, item) => total + Number(item.cantidad), 0);
    const totalPedido = calcularTotalCarrito();

    if (contador) contador.innerText = totalCantidad;
    if (totalContainer) totalContainer.innerText = formatearPrecio(totalPedido);

    const btnCheckout = document.querySelector(".btn-cart-checkout");
    if (btnCheckout) btnCheckout.disabled = carritoCompra.length === 0;

    if (!itemsContainer) return;

    if (carritoCompra.length === 0) {
        itemsContainer.innerHTML = `
            <div class="cart-empty">
                <i class="fa-solid fa-cart-shopping"></i>
                <p>Tu carrito esta vacio.</p>
            </div>
        `;
        return;
    }

    itemsContainer.innerHTML = carritoCompra.map(item => {
        const producto = obtenerProductoPorId(item.id);
        const subtotal = obtenerPrecioFinal(producto) * item.cantidad;
        return `
            <div class="cart-item">
                <button type="button" onclick="abrirDetalleDesdeCarrito('${item.id}')" class="cart-product-link" aria-label="Ver ${escapeHtml(producto.nombre)}">
                    <img src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}" onerror="this.onerror=null;this.src='Imagenes/refrigerador.png';">
                </button>
                <div class="cart-item-info">
                    <button type="button" onclick="abrirDetalleDesdeCarrito('${item.id}')" class="cart-title-link">
                        <h4>${escapeHtml(producto.nombre)}</h4>
                    </button>
                    <span>${escapeHtml(producto.marca)} &middot; ${formatearPrecio(obtenerPrecioFinal(producto))}</span>
                    <button type="button" onclick="abrirDetalleDesdeCarrito('${item.id}')" class="cart-view-details">Ver detalles y especificaciones</button>
                    <strong>${formatearPrecio(subtotal)}</strong>
                    <div class="cart-qty-controls">
                        <button type="button" onclick="cambiarCantidadCarrito('${item.id}', -1)" aria-label="Restar"><i class="fa-solid fa-minus"></i></button>
                        <span>${item.cantidad}</span>
                        <button type="button" onclick="cambiarCantidadCarrito('${item.id}', 1)" aria-label="Sumar"><i class="fa-solid fa-plus"></i></button>
                        <button type="button" onclick="quitarDelCarrito('${item.id}')" class="cart-remove" aria-label="Quitar"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

function calcularTotalCarrito() {
    return carritoCompra.reduce((total, item) => {
        const producto = obtenerProductoPorId(item.id);
        return producto ? total + obtenerPrecioFinal(producto) * Number(item.cantidad) : total;
    }, 0);
}

function cambiarCantidadCarrito(idProducto, cambio) {
    const item = carritoCompra.find(producto => producto.id === idProducto);
    const producto = obtenerProductoPorId(idProducto);
    if (!item || !producto) return;

    item.cantidad = Math.max(1, Math.min(Number(item.cantidad) + cambio, Number(producto.inventario) || 1));
    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
    renderizarCarrito();
}

function quitarDelCarrito(idProducto) {
    carritoCompra = carritoCompra.filter(item => item.id !== idProducto);
    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
    renderizarCarrito();
    mostrarToast("Producto retirado del carrito");
}

function vaciarCarrito(confirmar = true) {
    if (confirmar && carritoCompra.length && !confirm("Quieres vaciar todo el carrito?")) return;
    carritoCompra = [];
    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
    renderizarCarrito();
    mostrarToast("Carrito vaciado");
}

function toggleCarrito(forzarEstado) {
    const overlay = document.getElementById("carritoOverlay");
    if (!overlay) return;

    const estaAbierto = overlay.style.display === "flex";
    const abrir = typeof forzarEstado === "boolean" ? forzarEstado : !estaAbierto;
    overlay.style.display = abrir ? "flex" : "none";
    if (abrir) renderizarCarrito();
}

function abrirDetalleDesdeCarrito(idProducto) {
    toggleCarrito(false);
    verDetalleProducto(idProducto);
}

function abrirLoginParaCarrito() {
    if (carritoCompra.length === 0) {
        alert("Agrega al menos un producto al carrito para continuar.");
        return;
    }

    const totalPiezas = carritoCompra.reduce((total, item) => total + Number(item.cantidad), 0);
    const textoProducto = document.getElementById("productoSeleccionadoTexto");
    if (textoProducto) {
        textoProducto.innerText = `${totalPiezas} producto(s) - ${formatearPrecio(calcularTotalCarrito())}`;
    }

    toggleCarrito(false);
    cambiarModoCliente("login");
    const modalLogin = document.getElementById("modalLoginCompra");
    if (modalLogin) modalLogin.style.display = "flex";
    actualizarVisibilidadChatbot();
}

function cerrarModalLogin(limpiar = true) {
    const modalLogin = document.getElementById("modalLoginCompra");
    if (modalLogin) modalLogin.style.display = "none";
    actualizarVisibilidadChatbot();

    if (!limpiar) return;
    ["loginNombre", "loginApellido", "loginTelefono", "loginCorreo", "loginPassword", "loginCorreoExistente", "loginPasswordExistente"].forEach(id => {
        const campo = document.getElementById(id);
        if (campo) campo.value = "";
    });
    cambiarModoCliente("login");
}

function cambiarModoCliente(modo) {
    modoClienteCompra = modo === "registro" ? "registro" : "login";

    const loginCampos = document.getElementById("clienteLoginCampos");
    const registroCampos = document.getElementById("clienteRegistroCampos");
    const tabLogin = document.getElementById("tabClienteLogin");
    const tabRegistro = document.getElementById("tabClienteRegistro");
    const titulo = document.getElementById("clienteAuthTitulo");
    const boton = document.getElementById("btnClienteAuth");

    if (loginCampos) loginCampos.style.display = modoClienteCompra === "login" ? "flex" : "none";
    if (registroCampos) registroCampos.style.display = modoClienteCompra === "registro" ? "flex" : "none";
    if (tabLogin) tabLogin.classList.toggle("active", modoClienteCompra === "login");
    if (tabRegistro) tabRegistro.classList.toggle("active", modoClienteCompra === "registro");
    if (titulo) {
        const titulos = {
            login: "Iniciar Sesion",
            registro: "Crear cuenta"
        };
        titulo.innerText = titulos[modoClienteCompra];
    }
    if (boton) {
        const accion = carritoCompra.length ? " y pagar" : "";
        const textos = {
            login: `Iniciar sesion${accion}`,
            registro: `Crear cuenta${accion}`
        };
        boton.innerHTML = `${textos[modoClienteCompra]} <i class="fa-solid fa-arrow-right"></i>`;
    }
}

function normalizarCorreo(valor) {
    return String(valor || "").trim().toLowerCase();
}

function correoValido(correo) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function correoClienteExiste(correo) {
    const correoNormalizado = normalizarCorreo(correo);
    return clientesDemo.some(cliente => normalizarCorreo(cliente.correo) === correoNormalizado);
}

function abrirLoginGeneral() {
    if (adminAutenticado) {
        mostrarVistaEspecial("vista-admin");
        return;
    }

    cambiarModoCliente("login");
    const textoProducto = document.getElementById("productoSeleccionadoTexto");
    if (textoProducto) textoProducto.innerText = "acceso a tu cuenta";
    const modalLogin = document.getElementById("modalLoginCompra");
    if (modalLogin) modalLogin.style.display = "flex";
    actualizarVisibilidadChatbot();
}

async function procesarLogin() {
    if (modoClienteCompra === "login") {
        const correo = normalizarCorreo(document.getElementById("loginCorreoExistente").value);
        const password = document.getElementById("loginPasswordExistente").value.trim();

        if (correo === "" || password === "") {
            alert("Ingresa tu correo y contrasena para iniciar sesion.");
            return;
        }

        if (!correoValido(correo)) {
            alert("Ingresa un correo valido.");
            return;
        }

        const clienteExistente = await autenticarCliente(correo, password);
        if (!clienteExistente) {
            alert("No encontramos ese correo. Puedes crear una cuenta para continuar.");
            cambiarModoCliente("registro");
            document.getElementById("loginCorreo").value = correo;
            return;
        }

        clienteCompra = sincronizarClienteEnListaLocal(clienteExistente);
        guardarSesionCliente();
        actualizarEstadoAdmin(clienteEsAdmin(clienteCompra));
        if (clienteCompra.uid) iniciarSuscripcionPerfilCliente(clienteCompra.uid);

        mostrarToast("Sesion iniciada", "success");
        renderizarCheckout();
        cerrarModalLogin(true);
        if (carritoCompra.length) {
            mostrarVistaEspecial("vista-checkout");
        } else if (adminAutenticado) {
            mostrarVistaEspecial("vista-admin");
        } else {
            mostrarCatalogoCompleto();
        }
        return;
    }

    const nombre = document.getElementById("loginNombre").value.trim();
    const apellido = document.getElementById("loginApellido").value.trim();
    const telefono = document.getElementById("loginTelefono").value.trim();
    const correo = normalizarCorreo(document.getElementById("loginCorreo").value);
    const password = document.getElementById("loginPassword").value.trim();

    if (nombre === "" || apellido === "" || telefono === "" || correo === "" || password === "") {
        alert("Por favor, completa todos los campos para crear tu usuario.");
        return;
    }

    if (!correoValido(correo)) {
        alert("Ingresa un correo valido para crear tu cuenta.");
        return;
    }

    if (correoClienteExiste(correo)) {
        alert("Ese correo ya esta registrado. Inicia sesion para continuar.");
        cambiarModoCliente("login");
        document.getElementById("loginCorreoExistente").value = correo;
        return;
    }

    clienteCompra = normalizarPerfilCliente({
        nombreCompleto: `${nombre} ${apellido}`,
        telefono,
        correo,
        rol: "cliente"
    });

    const registroOk = await registrarCliente(correo, password, clienteCompra);
    if (!registroOk) return;

    guardarSesionCliente();
    actualizarEstadoAdmin(clienteEsAdmin(clienteCompra));
    mostrarToast("Cuenta creada correctamente", "success");
    renderizarCheckout();
    cerrarModalLogin(true);
    if (carritoCompra.length) {
        mostrarVistaEspecial("vista-checkout");
    } else {
        mostrarCatalogoCompleto();
    }
}

async function autenticarCliente(correo, password) {
    if (firebaseDisponible()) {
        try {
            const credencial = await conTiempoLimite(firebaseAuth.signInWithEmailAndPassword(correo, password), 9000);
            return await obtenerPerfilUsuarioFirebase(credencial.user);
        } catch (error) {
            console.warn("Login Firebase fallido.", error);
        }
    }

    const clienteLocal = clientesDemo.find(cliente => normalizarCorreo(cliente.correo) === correo && cliente.password === password);
    if (!clienteLocal && correo === normalizarCorreo(ADMIN_DEMO_USER) && password === ADMIN_DEMO_PASSWORD) {
        return normalizarPerfilCliente({
            nombreCompleto: "Administrador REFRICAZ",
            telefono: "",
            correo,
            rol: "admin"
        });
    }
    return clienteLocal ? normalizarPerfilCliente(clienteLocal) : null;
}

async function registrarCliente(correo, password, perfil) {
    if (password.length < 6) {
        alert("La contrasena debe tener al menos 6 caracteres.");
        return false;
    }

    if (firebaseDisponible()) {
        try {
            const credencial = await conTiempoLimite(firebaseAuth.createUserWithEmailAndPassword(correo, password), 9000);
            await credencial.user.updateProfile({ displayName: perfil.nombreCompleto });
            await guardarClientePerfilFirebase(credencial.user, perfil);
            clienteCompra = sincronizarClienteEnListaLocal({ uid: credencial.user.uid, ...perfil });
            iniciarSuscripcionPerfilCliente(credencial.user.uid);
            return true;
        } catch (error) {
            if (error.code === "auth/email-already-in-use") {
                alert("Ese correo ya esta registrado. Inicia sesion para continuar.");
                return false;
            }
            console.warn("Registro Firebase fallido.", error);
            mostrarToast("Cuenta creada en respaldo local. Activa Email/Password en Firebase.", "success");
        }
    }

    clienteCompra = normalizarPerfilCliente(perfil);
    const perfilLocal = sincronizarClienteEnListaLocal(clienteCompra);
    const indiceLocal = clientesDemo.findIndex(cliente => normalizarCorreo(cliente.correo) === perfilLocal.correo);
    if (indiceLocal >= 0) {
        clientesDemo[indiceLocal].password = password;
        guardarStorageSeguro(TIENDA_CLIENTES_KEY, clientesDemo);
    }
    return true;
}

function renderizarCheckout() {
    const resumen = document.getElementById("checkoutResumen");
    const total = document.getElementById("checkoutTotal");
    const nombre = document.getElementById("checkoutNombre");

    if (nombre) nombre.innerText = clienteCompra.nombreCompleto;
    if (total) total.innerText = formatearPrecio(calcularTotalCarrito());
    if (!resumen) return;

    resumen.innerHTML = carritoCompra.map(item => {
        const producto = obtenerProductoPorId(item.id);
        return `
            <div class="checkout-item">
                <span>${escapeHtml(producto.nombre)} x ${item.cantidad}</span>
                <strong>${formatearPrecio(obtenerPrecioFinal(producto) * item.cantidad)}</strong>
            </div>
        `;
    }).join("");
    actualizarFormularioPago();
}

function regresarAlCatalogo() {
    mostrarVistaEspecial("vista-catalogo");
}

function actualizarFormularioPago() {
    const metodo = document.querySelector('input[name="metodoPago"]:checked')?.value || "tarjeta";
    const datosTarjeta = document.getElementById("datosTarjeta");
    if (datosTarjeta) datosTarjeta.style.display = metodo === "tarjeta" ? "block" : "none";
}

function validarDatosTarjeta() {
    const titular = document.getElementById("tarjetaTitular")?.value.trim() || "";
    const numero = document.getElementById("tarjetaNumero")?.value.replace(/\D/g, "") || "";
    const vencimiento = document.getElementById("tarjetaVencimiento")?.value.trim() || "";
    const cvv = document.getElementById("tarjetaCvv")?.value.replace(/\D/g, "") || "";

    if (!titular || numero.length < 15 || !/^\d{2}\/\d{2}$/.test(vencimiento) || cvv.length < 3) {
        alert("Completa los datos de tarjeta para continuar con el pago.");
        return false;
    }

    return true;
}

async function confirmarPedido() {
    const botonConfirmar = document.querySelector('#vista-checkout button[onclick="confirmarPedido()"]');
    const textoBotonOriginal = botonConfirmar?.innerHTML;
    if (botonConfirmar) {
        botonConfirmar.disabled = true;
        botonConfirmar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Procesando pedido...';
    }

    if (carritoCompra.length === 0) {
        alert("Tu carrito esta vacio.");
        mostrarVistaEspecial("vista-catalogo");
        if (botonConfirmar) {
            botonConfirmar.disabled = false;
            botonConfirmar.innerHTML = textoBotonOriginal;
        }
        return;
    }

    const metodoPagoRadio = document.querySelector('input[name="metodoPago"]:checked')?.value || "tarjeta";
    if (metodoPagoRadio === "tarjeta" && !validarDatosTarjeta()) {
        if (botonConfirmar) {
            botonConfirmar.disabled = false;
            botonConfirmar.innerHTML = textoBotonOriginal;
        }
        return;
    }

    const textosPago = {
        tarjeta: "Tarjeta de credito / debito",
        transferencia: "Transferencia SPEI",
        efectivo: "Pago en efectivo al recibir"
    };

    const pedidoItems = carritoCompra.map(item => {
        const producto = obtenerProductoPorId(item.id);
        return {
            id: producto.id,
            nombre: producto.nombre,
            marca: producto.marca,
            cantidad: Number(item.cantidad),
            precioUnitario: obtenerPrecioFinal(producto),
            subtotal: obtenerPrecioFinal(producto) * Number(item.cantidad)
        };
    });
    const lineasProductos = pedidoItems.map(item => `- ${item.nombre} x ${item.cantidad}: ${formatearPrecio(item.subtotal)}`);
    const totalPedido = calcularTotalCarrito();

    const pedido = {
        folio: `REF-${Date.now()}`,
        cliente: clienteCompra,
        items: pedidoItems,
        metodoPago: textosPago[metodoPagoRadio],
        total: totalPedido,
        estado: "pendiente_whatsapp"
    };

    agregarRespaldoLocal(TIENDA_PEDIDOS_KEY, pedido);
    registrarMetrica("venta", { total: totalPedido, folio: pedido.folio });

    const mensaje = [
        "Hola REFRICAZ, hice un nuevo pedido desde la tienda web.",
        "",
        `Nombre: ${clienteCompra.nombreCompleto}`,
        `Telefono: ${clienteCompra.telefono}`,
        `Correo: ${clienteCompra.correo}`,
        `Metodo de pago: ${textosPago[metodoPagoRadio]}`,
        metodoPagoRadio === "tarjeta" ? "Tarjeta: datos capturados en la pagina demo, pendiente de pasarela real." : "",
        "",
        "Productos:",
        ...lineasProductos,
        "",
        `Total: ${formatearPrecio(totalPedido)}`,
        "",
        "Quedo a la espera de la confirmacion. Gracias."
    ].join("\n");

    vaciarCarrito(false);
    regresarAlInicio();
    mostrarTicketCliente(pedido);

    const numeroWhatsApp = "525636154841";
    window.open(`https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensaje)}`, "_blank");

    Promise.allSettled([
        guardarPedidoFirebase(pedido),
        guardarInventarioDespuesDePedido(pedido.items),
        enviarTicketPorCorreo(pedido)
    ]).then(() => renderizarTiendaCompleta());
}

function obtenerElementosLanding() {
    return document.querySelectorAll("body > section:not(#vista-catalogo):not(#vista-producto):not(#vista-checkout):not(#vista-admin), body > footer, .quick-contact-section");
}

function ocultarVistasEspeciales() {
    ["vista-catalogo", "vista-producto", "vista-checkout", "vista-admin"].forEach(id => {
        const vista = document.getElementById(id);
        if (vista) vista.style.display = "none";
    });
}

function mostrarVistaEspecial(idVista) {
    obtenerElementosLanding().forEach(elemento => {
        elemento.style.display = "none";
    });

    ocultarVistasEspeciales();
    const vista = document.getElementById(idVista);
    if (vista) vista.style.display = "block";

    document.body.classList.toggle("admin-mode", idVista === "vista-admin");
    document.body.classList.toggle("store-mode", idVista === "vista-catalogo" || idVista === "vista-producto" || idVista === "vista-checkout");
    if (idVista === "vista-catalogo") renderizarCatalogo();
    if (idVista === "vista-admin") {
        if (!adminAutenticado) {
            regresarAlInicio();
            abrirLoginGeneral();
            mostrarToast("Inicia sesion con una cuenta autorizada");
            return;
        }
        renderizarAdminProductos();
        renderizarEstadisticasAdmin();
        renderizarTablaVentasAdmin();
        renderizarUsuariosAdmin();
        actualizarDashboardAdminDesdeFirebase();
    }
    actualizarControlesAdminEnTienda();
    actualizarVisibilidadChatbot();
    window.scrollTo(0, 0);
}

function mostrarCatalogoCompleto() {
    mostrarVistaEspecial("vista-catalogo");
}

function regresarAlInicio() {
    obtenerElementosLanding().forEach(elemento => {
        elemento.style.display = "";
    });
    ocultarVistasEspeciales();
    document.body.classList.remove("admin-mode", "store-mode");
    toggleCarrito(false);
    actualizarControlesAdminEnTienda();
    actualizarVisibilidadChatbot();
    window.scrollTo(0, 0);
}

function mostrarPanelAdmin() {
    if (!adminAutenticado) {
        mostrarToast("Inicia sesion con una cuenta autorizada");
        abrirLoginGeneral();
        return;
    }
    mostrarVistaEspecial("vista-admin");
}

function abrirAccesoAdmin() {
    cambiarModoCliente("login");
    const textoProducto = document.getElementById("productoSeleccionadoTexto");
    if (textoProducto) textoProducto.innerText = "acceso a tu cuenta";
    const modalLogin = document.getElementById("modalLoginCompra");
    if (modalLogin) modalLogin.style.display = "flex";
    actualizarVisibilidadChatbot();
    setTimeout(() => document.getElementById("loginCorreoExistente")?.focus(), 50);
}

function cerrarAccesoAdmin() {
    cerrarModalLogin();
}

function cerrarSesionAdmin() {
    cerrarSesionCliente();
}

function revisarHashAdmin() {
    if (window.location.hash === "#admin") {
        abrirAccesoAdmin();
    }
}

function actualizarVisibilidadChatbot() {
    const chatbot = document.getElementById("chatbotContainer");
    if (!chatbot) return;

    const catalogoVisible = document.getElementById("vista-catalogo")?.style.display !== "none";
    const productoVisible = document.getElementById("vista-producto")?.style.display !== "none";
    const checkoutVisible = document.getElementById("vista-checkout")?.style.display !== "none";
    const adminVisible = document.getElementById("vista-admin")?.style.display !== "none";
    const authVisible = document.getElementById("modalLoginCompra")?.style.display === "flex";
    const ocultar = catalogoVisible || productoVisible || checkoutVisible || adminVisible || authVisible;

    chatbot.style.display = ocultar ? "none" : "flex";
}

function actualizarControlesAdminEnTienda() {
    const botonAdminCatalogo = document.getElementById("btnVolverAdminCatalogo");
    if (botonAdminCatalogo) {
        botonAdminCatalogo.style.display = adminAutenticado ? "inline-flex" : "none";
    }
    const botonNavAdmin = document.getElementById("btnNavAdmin");
    if (botonNavAdmin) {
        botonNavAdmin.style.display = adminAutenticado ? "inline-flex" : "none";
    }
}

async function guardarProductoDesdeAdmin(event) {
    event.preventDefault();
    if (!adminAutenticado) {
        mostrarToast("No tienes permisos para guardar productos");
        return;
    }

    const botonGuardar = event.submitter || document.querySelector("#adminProductForm .btn-admin-save");
    const textoBotonOriginal = botonGuardar?.innerHTML;
    if (botonGuardar) {
        botonGuardar.disabled = true;
        botonGuardar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';
    }

    const idActual = document.getElementById("adminProductoId").value;
    const nombre = document.getElementById("adminNombre").value.trim();
    const idProducto = idActual || `${slugify(nombre)}-${Date.now()}`;
    const marca = document.getElementById("adminMarca").value.trim();
    const categoria = document.getElementById("adminCategoria").value;
    let imagen = document.getElementById("adminImagen").value.trim();
    const descripcion = document.getElementById("adminDescripcion").value.trim();
    const especificaciones = document.getElementById("adminEspecificaciones").value
        .split("\n")
        .map(item => item.trim())
        .filter(Boolean);
    const precio = Number(document.getElementById("adminPrecio").value) || 0;
    const precioOfertaCampo = document.getElementById("adminPrecioOferta").value;
    const precioOferta = precioOfertaCampo === "" ? null : Number(precioOfertaCampo);
    const inventario = Number(document.getElementById("adminInventario").value) || 0;
    const visible = document.getElementById("adminVisible").checked;
    const destacado = document.getElementById("adminDestacado").checked;

    const archivoImagen = document.getElementById("adminImagenArchivo")?.files?.[0];
    if (archivoImagen) {
        try {
            imagen = await subirImagenProductoSiExiste(idProducto);
        } catch (error) {
            console.warn("No se pudo subir imagen a Storage.", error);
            alert("No se pudo subir la imagen. Revisa Firebase Storage o pega una URL valida.");
            if (botonGuardar) {
                botonGuardar.disabled = false;
                botonGuardar.innerHTML = textoBotonOriginal;
            }
            return;
        }
    }

    if (!imagen) {
        alert("Agrega una imagen: puedes subir archivo o pegar una URL.");
        if (botonGuardar) {
            botonGuardar.disabled = false;
            botonGuardar.innerHTML = textoBotonOriginal;
        }
        return;
    }

    const producto = {
        id: idProducto,
        nombre,
        marca,
        categoria,
        descripcion,
        especificaciones,
        precio,
        precioOferta,
        inventario,
        imagen,
        visible,
        destacado,
        vendidos: Number(obtenerProductoPorId(idActual)?.vendidos) || 0
    };

    const indice = tiendaProductos.findIndex(item => item.id === producto.id);
    if (indice >= 0) {
        tiendaProductos[indice] = producto;
    } else {
        tiendaProductos.push(producto);
    }

    guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, tiendaProductos);
    limpiarFormularioAdmin();
    renderizarTiendaCompleta();
    mostrarToast("Producto guardado en catalogo", "success");

    guardarProductoFirebase(producto).then(guardado => {
        if (guardado) mostrarToast("Producto sincronizado con Firestore", "success");
    }).finally(() => {
        if (botonGuardar) {
            botonGuardar.disabled = false;
            botonGuardar.innerHTML = textoBotonOriginal;
        }
    });
}

function limpiarFormularioAdmin() {
    const form = document.getElementById("adminProductForm");
    if (form) form.reset();

    const id = document.getElementById("adminProductoId");
    const visible = document.getElementById("adminVisible");
    const destacado = document.getElementById("adminDestacado");
    const titulo = document.getElementById("adminFormTitle");

    if (id) id.value = "";
    if (visible) visible.checked = true;
    if (destacado) destacado.checked = true;
    if (titulo) titulo.innerText = "Agregar producto";
    const imagenArchivo = document.getElementById("adminImagenArchivo");
    if (imagenArchivo) imagenArchivo.value = "";
}

function renderizarAdminProductos() {
    const lista = document.getElementById("adminProductsList");
    const contador = document.getElementById("adminProductCount");
    if (contador) contador.innerText = `${tiendaProductos.length} productos`;
    if (!lista) return;

    lista.innerHTML = tiendaProductos.map(producto => {
        const agotado = Number(producto.inventario) <= 0;
        const estado = producto.visible === false ? "Oculto" : agotado ? "Agotado" : "Visible";
        return `
            <article class="admin-product-row">
                <img src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}" onerror="this.onerror=null;this.src='Imagenes/refrigerador.png';">
                <div class="admin-product-main">
                    <div>
                        <h4>${escapeHtml(producto.nombre)}</h4>
                        <p>${escapeHtml(producto.marca)} &middot; ${escapeHtml(producto.categoria)}</p>
                    </div>
                    <div class="admin-product-tags">
                        <span class="${producto.visible === false ? "tag-muted" : agotado ? "tag-danger" : "tag-ok"}">${estado}</span>
                        ${productoTieneOferta(producto) ? '<span class="tag-offer">Oferta</span>' : ""}
                        <span>${formatearPrecio(obtenerPrecioFinal(producto))}</span>
                        <span>${Number(producto.inventario)} pzas</span>
                        <span>${Number(producto.vendidos) || 0} vendidos</span>
                    </div>
                </div>
                <div class="admin-row-actions">
                    <button type="button" onclick="editarProductoAdmin('${producto.id}')"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" onclick="alternarVisibilidadProducto('${producto.id}')">
                        <i class="fa-solid ${producto.visible === false ? "fa-eye" : "fa-eye-slash"}"></i>
                    </button>
                    <button type="button" onclick="eliminarProductoAdmin('${producto.id}')" class="danger"><i class="fa-solid fa-trash"></i></button>
                </div>
            </article>
        `;
    }).join("");
}

function renderizarEstadisticasAdmin() {
    const pedidosLocales = leerStorageSeguro(TIENDA_PEDIDOS_KEY, []);
    const pedidos = adminPedidos.length ? adminPedidos : pedidosLocales;
    const metricasLocales = leerStorageSeguro(TIENDA_METRICAS_KEY, {
        visitas: 0,
        chatbot: 0,
        contactoDirecto: 0,
        ventas: 0,
        eventos: []
    });
    const totalVentas = pedidos.reduce((total, pedido) => total + (Number(pedido.total) || 0), 0);
    const clientesUnicos = new Set([
        ...clientesDemo.map(cliente => normalizarCorreo(cliente.correo)).filter(Boolean),
        ...pedidos.map(pedido => normalizarCorreo(pedido.cliente?.correo)).filter(Boolean)
    ]);
    const metricasRemotas = adminMetricas.length ? adminMetricas : null;

    const valores = {
        ventas: pedidos.length,
        clientes: clientesUnicos.size,
        chatbot: metricasRemotas ? metricasRemotas.filter(item => item.tipo === "chatbot").length : Number(metricasLocales.chatbot) || 0,
        contacto: metricasRemotas ? metricasRemotas.filter(item => item.tipo === "contactoDirecto").length : Number(metricasLocales.contactoDirecto) || 0,
        visitas: metricasRemotas ? metricasRemotas.filter(item => item.tipo === "visita").length : Number(metricasLocales.visitas) || 0
    };

    const asignarTexto = (id, texto) => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.innerText = texto;
    };

    asignarTexto("statVentasTotal", formatearPrecio(totalVentas));
    asignarTexto("statPedidosTotal", `${pedidos.length} pedidos`);
    asignarTexto("statClientesTotal", clientesUnicos.size);
    asignarTexto("statChatbotTotal", valores.chatbot);
    asignarTexto("statContactoTotal", valores.contacto);
    asignarTexto("statVisitasTotal", valores.visitas);

    const chart = document.getElementById("adminStatsChart");
    if (!chart) return;

    const maximo = Math.max(...Object.values(valores), 1);
    const filas = [
        ["Ventas", valores.ventas],
        ["Clientes", valores.clientes],
        ["Chatbot", valores.chatbot],
        ["Contacto", valores.contacto],
        ["Visitas", valores.visitas]
    ];

    chart.innerHTML = filas.map(([etiqueta, valor]) => `
        <div class="bar-row">
            <span>${etiqueta}</span>
            <div class="bar-track">
                <div class="bar-fill" style="width: ${Math.max(4, (valor / maximo) * 100)}%;"></div>
            </div>
            <strong>${valor}</strong>
        </div>
    `).join("");
}

function formatearFechaAdmin(valor) {
    if (!valor) return "";
    const fecha = typeof valor.toDate === "function"
        ? valor.toDate()
        : valor.seconds
            ? new Date(valor.seconds * 1000)
            : new Date(valor);

    if (Number.isNaN(fecha.getTime())) return "";
    return fecha.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

function obtenerPedidosAdmin() {
    return adminPedidos.length ? adminPedidos : leerStorageSeguro(TIENDA_PEDIDOS_KEY, []);
}

function renderizarTablaVentasAdmin() {
    const cuerpo = document.getElementById("adminSalesTableBody");
    const contador = document.getElementById("adminSalesCount");
    if (!cuerpo) return;

    const pedidos = obtenerPedidosAdmin();
    if (contador) contador.innerText = `${pedidos.length} venta${pedidos.length === 1 ? "" : "s"}`;

    if (!pedidos.length) {
        cuerpo.innerHTML = `
            <tr>
                <td colspan="5" class="admin-empty-cell">Todavia no hay ventas registradas.</td>
            </tr>
        `;
        return;
    }

    cuerpo.innerHTML = pedidos.map(pedido => {
        const cliente = pedido.cliente || {};
        const productos = Array.isArray(pedido.items) && pedido.items.length
            ? pedido.items.map(item => `${escapeHtml(item.nombre || "Producto")} x ${Number(item.cantidad) || 1}`).join("<br>")
            : "Pedido sin detalle";
        const fecha = formatearFechaAdmin(pedido.creadoEn || pedido.fecha || pedido.guardadoLocalEn);
        const estado = pedido.estado || "pendiente";

        return `
            <tr>
                <td>
                    <strong>${escapeHtml(pedido.folio || pedido.id || "Venta")}</strong>
                    ${fecha ? `<small>${escapeHtml(fecha)}</small>` : ""}
                </td>
                <td>
                    <strong>${escapeHtml(cliente.nombreCompleto || "Cliente")}</strong>
                    <small>${escapeHtml(cliente.correo || "")}</small>
                </td>
                <td>${productos}</td>
                <td><strong>${formatearPrecio(pedido.total)}</strong></td>
                <td><span class="admin-status-pill">${escapeHtml(estado.replace(/_/g, " "))}</span></td>
            </tr>
        `;
    }).join("");
}

function obtenerClaveUsuarioAdmin(usuario) {
    return usuario.uid || usuario.id || usuario.correo;
}

function renderizarUsuariosAdmin() {
    const lista = document.getElementById("adminUsersList");
    const contador = document.getElementById("adminUsersCount");
    if (!lista) return;

    const usuarios = [...clientesDemo]
        .map(normalizarPerfilCliente)
        .filter(usuario => usuario.correo)
        .sort((a, b) => {
            if (normalizarRol(a.rol) !== normalizarRol(b.rol)) return normalizarRol(a.rol) === "admin" ? -1 : 1;
            return a.nombreCompleto.localeCompare(b.nombreCompleto);
        });

    if (contador) contador.innerText = `${usuarios.length} usuario${usuarios.length === 1 ? "" : "s"}`;

    if (!usuarios.length) {
        lista.innerHTML = '<div class="admin-empty-state">No hay usuarios registrados todavia.</div>';
        return;
    }

    lista.innerHTML = usuarios.map(usuario => {
        const clave = obtenerClaveUsuarioAdmin(usuario);
        const rol = normalizarRol(usuario.rol);
        return `
            <article class="admin-user-row">
                <div class="admin-user-avatar">${escapeHtml((usuario.nombreCompleto || usuario.correo).charAt(0).toUpperCase())}</div>
                <div class="admin-user-main">
                    <strong>${escapeHtml(usuario.nombreCompleto || "Cliente")}</strong>
                    <span>${escapeHtml(usuario.correo)}</span>
                </div>
                <select class="admin-role-select" data-user-key="${escapeHtml(clave)}" onchange="actualizarRolUsuarioAdmin(this.dataset.userKey, this.value)">
                    <option value="cliente" ${rol === "cliente" ? "selected" : ""}>Cliente</option>
                    <option value="admin" ${rol === "admin" ? "selected" : ""}>Admin</option>
                </select>
            </article>
        `;
    }).join("");
}

async function actualizarRolUsuarioAdmin(claveUsuario, rolNuevo) {
    if (!adminAutenticado) {
        mostrarToast("No tienes permisos para cambiar roles");
        return;
    }

    const rol = normalizarRol(rolNuevo);
    const usuario = clientesDemo.find(item => String(obtenerClaveUsuarioAdmin(item)) === String(claveUsuario));
    if (!usuario) return;

    usuario.rol = rol;
    guardarStorageSeguro(TIENDA_CLIENTES_KEY, clientesDemo);

    if (firebaseDisponible() && usuario.uid) {
        try {
            await firebaseDb.collection(FIREBASE_COLLECTIONS.clientes).doc(usuario.uid).set({
                rol,
                actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            mostrarToast("Rol actualizado", "success");
        } catch (error) {
            console.warn("No se pudo actualizar el rol en Firebase.", error);
            mostrarToast("Rol actualizado solo en respaldo local");
        }
    } else {
        mostrarToast("Rol actualizado en respaldo local", "success");
    }

    if (String(obtenerClaveUsuarioAdmin(clienteCompra)) === String(claveUsuario)) {
        clienteCompra.rol = rol;
        guardarSesionCliente();
        actualizarEstadoAdmin(clienteEsAdmin(clienteCompra));
        if (!adminAutenticado) regresarAlInicio();
    }

    renderizarUsuariosAdmin();
    renderizarEstadisticasAdmin();
}

function editarProductoAdmin(idProducto) {
    const producto = obtenerProductoPorId(idProducto);
    if (!producto) return;

    document.getElementById("adminProductoId").value = producto.id;
    document.getElementById("adminNombre").value = producto.nombre;
    document.getElementById("adminMarca").value = producto.marca;
    document.getElementById("adminCategoria").value = producto.categoria;
    document.getElementById("adminImagen").value = producto.imagen;
    const imagenArchivo = document.getElementById("adminImagenArchivo");
    if (imagenArchivo) imagenArchivo.value = "";
    document.getElementById("adminDescripcion").value = producto.descripcion;
    document.getElementById("adminEspecificaciones").value = obtenerEspecificacionesProducto(producto).join("\n");
    document.getElementById("adminPrecio").value = producto.precio;
    document.getElementById("adminPrecioOferta").value = producto.precioOferta || "";
    document.getElementById("adminInventario").value = producto.inventario;
    document.getElementById("adminVisible").checked = producto.visible !== false;
    document.getElementById("adminDestacado").checked = producto.destacado !== false;
    document.getElementById("adminFormTitle").innerText = "Editar producto";
    document.getElementById("vista-admin").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function alternarVisibilidadProducto(idProducto) {
    if (!adminAutenticado) return;

    const producto = obtenerProductoPorId(idProducto);
    if (!producto) return;
    producto.visible = producto.visible === false;
    guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, tiendaProductos);
    await guardarProductoFirebase(producto);
    renderizarTiendaCompleta();
}

async function eliminarProductoAdmin(idProducto) {
    if (!adminAutenticado) return;

    const producto = obtenerProductoPorId(idProducto);
    if (!producto) return;
    if (!confirm(`Eliminar "${producto.nombre}" del catalogo?`)) return;

    tiendaProductos = tiendaProductos.filter(item => item.id !== idProducto);
    carritoCompra = carritoCompra.filter(item => item.id !== idProducto);
    guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, tiendaProductos);
    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
    await eliminarProductoFirebase(idProducto);
    renderizarTiendaCompleta();
}

async function reiniciarCatalogoDemo() {
    if (!adminAutenticado) return;

    if (!confirm("Restaurar los productos de demostracion y vaciar el carrito?")) return;
    tiendaProductos = JSON.parse(JSON.stringify(TIENDA_PRODUCTOS_DEFAULT));
    carritoCompra = [];
    guardarStorageSeguro(TIENDA_PRODUCTOS_KEY, tiendaProductos);
    guardarStorageSeguro(TIENDA_CARRITO_KEY, carritoCompra);
    await guardarProductosInicialesFirebase(tiendaProductos);
    limpiarFormularioAdmin();
    renderizarTiendaCompleta();
}

Object.assign(window, {
    abrirModal,
    cerrarModal,
    enviarWhatsAppDesdeModal,
    cerrarModalExito,
    cerrarModalComment,
    toggleChatbot,
    procesarRespuestaUsuario,
    mostrarCatalogoCompleto,
    regresarAlInicio,
    filtrarProductos,
    seleccionarProductoCatalogo,
    cerrarModalAgotado,
    verDetalleProducto,
    agregarAlCarrito,
    comprarAhora,
    intentarComprar,
    cambiarCantidadCarrito,
    quitarDelCarrito,
    vaciarCarrito,
    toggleCarrito,
    abrirDetalleDesdeCarrito,
    abrirLoginParaCarrito,
    cerrarModalLogin,
    cambiarModoCliente,
    abrirLoginGeneral,
    procesarLogin,
    regresarAlCatalogo,
    actualizarFormularioPago,
    confirmarPedido,
    mostrarPanelAdmin,
    abrirAccesoAdmin,
    cerrarAccesoAdmin,
    cerrarSesionAdmin,
    guardarProductoDesdeAdmin,
    limpiarFormularioAdmin,
    editarProductoAdmin,
    actualizarRolUsuarioAdmin,
    alternarVisibilidadProducto,
    eliminarProductoAdmin,
    reiniciarCatalogoDemo
});
