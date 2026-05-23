// =========================================================================
// 1. ZONA DE CONFIGURACIÓN Y VARIABLES GENERALES
// =========================================================================

// Diccionario maestro con los números oficiales de la empresa
const telefonosPorRegion = {
    "CDMX": "5560838761",
    "Puebla": "2224475927",
    "Querétaro": "4461029556",
    "Guadalajara": "3312273063",
    "Oficina": "5512728352" // Respaldo oficial de la web si algo falla
};

// Memoria interna del Chatbot
let chatData = { municipio: "", equipo: "", marca: "", falla: "", nombre: "" };
let currentStep = 1; 

// =========================================================================
// 2. SISTEMA DE GEOLOCALIZACIÓN Y FILTRO DINÁMICO DE WHATSAPP
// =========================================================================

// Esta función actualiza todos los enlaces rápidos de la web según el estado activo
function actualizarCanalesDeContactoDeLaWeb(region) {
    // Si la región no coincide, usamos el número de la OFICINA como respaldo
    const numeroActual = telefonosPorRegion[region] || telefonosPorRegion["Oficina"];
    
    const linkTel = document.getElementById('link-telefono-rapido');
    const textoTel = document.getElementById('texto-telefono-rapido');
    const linkWa = document.getElementById('link-whatsapp-rapido');
    const textoWa = document.getElementById('texto-whatsapp-rapido');

    if(linkTel) linkTel.href = `tel:${numeroActual}`;
    if(textoTel) textoTel.innerText = `Llamar a central ${region}`;
    if(linkWa) linkWa.href = `https://wa.me/52${numeroActual}`;
    if(textoWa) textoWa.innerText = `Chat de atención ${region}`;
}

// CAPA AUTOMÁTICA: Detecta la ubicación por IP al abrir la página
function detectarRegionPorIP() {
    fetch('https://ipapi.co/json/')
        .then(response => response.json())
        .then(data => {
            const estadoDetectado = data.region; 
            let regionAsignada = "CDMX"; // Default si detecta otro estado donde no hay servicio

            if (estadoDetectado && estadoDetectado.toLowerCase().includes("puebla")) {
                regionAsignada = "Puebla";
            } else if (estadoDetectado && estadoDetectado.toLowerCase().includes("queretaro")) {
                regionAsignada = "Querétaro";
            } else if (estadoDetectado && estadoDetectado.toLowerCase().includes("jalisco")) {
                regionAsignada = "Guadalajara";
            }

            chatData.municipio = regionAsignada;
            actualizarCanalesDeContactoDeLaWeb(regionAsignada);
            console.log("Ubicación por IP detectada con éxito: " + regionAsignada);
        })
        .catch(error => {
            console.log("Fallo en API de IP. Se asigna número de Oficina como respaldo.");
            actualizarCanalesDeContactoDeLaWeb("Oficina");
        });
}

// CAPA DE RESPALDO Y BOTÓN GENERAL: Función para desviar al WhatsApp principal
function desviarConversacionAWhatsApp(motivoServicio = "") {
    const regionActual = chatData.municipio || "Oficina";
    const numeroActual = telefonosPorRegion[regionActual] || telefonosPorRegion["Oficina"];
    
    let mensajeBase = "Hola REFRICAZ, estaba interactuando con su asistente virtual en la página web y me interesa solicitar soporte técnico.";
    if (motivoServicio !== "") {
        mensajeBase = `Hola REFRICAZ, requiero un servicio de revisión técnica para mi equipo: ${motivoServicio}.`;
    }
    const urlWhatsApp = `https://wa.me/52${numeroActual}?text=${encodeURIComponent(mensajeBase)}`;
    window.open(urlWhatsApp, '_blank');
}

// =========================================================================
// 3. LÓGICA CORE DEL CHATBOT INTERACTIVO (PASO A PASO)
// =========================================================================

function toggleChatbot() {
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
        appendMessage('bot', '¡Hola! Bienvenido al soporte técnico de <strong>REFRICAZ</strong>. ¿Cómo deseas proceder hoy con tu equipo de línea blanca?', [
            { texto: '📅 Agenda tu Servicio', valor: 'Agendar' },
            { texto: '💬 Contáctanos', valor: 'Contacto Directo' }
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
            appendMessage('bot', 'Te he redirigido a nuestro canal de soporte inmediato en WhatsApp. ¡Estamos listos para atenderte!');
            return;
        }

        switch (currentStep) {
            case 1:
                currentStep = 2;
                appendMessage('bot', '📍 Perfecto. Para asignarte al técnico de zona ideal, ¿en qué **Ciudad o Estado** te encuentras?', [
                    { texto: 'CDMX', valor: 'CDMX' },
                    { texto: 'Puebla', valor: 'Puebla' },
                    { texto: 'Querétaro', valor: 'Querétaro' },
                    { texto: 'Guadalajara', valor: 'Guadalajara' }
                ]);
                break;
            case 2:
                // GUARDAMOS Y FILTRAMOS: Si el usuario selecciona manualmente, cambiamos toda la web
                chatData.municipio = respuesta; 
                actualizarCanalesDeContactoDeLaWeb(respuesta); 
                
                currentStep = 3;
                appendMessage('bot', `Excelente, contamos con ingenieros en <strong>${chatData.municipio}</strong>.<br><br>¿Qué tipo de equipo requiere reparación o mantenimiento?`, [
                    { texto: '❄️ Refrigerador', valor: 'Refrigerador' },
                    { texto: '🧺 Lavadora', valor: 'Lavadora' },
                    { texto: '🔥 Secadora', valor: 'Secadora' },
                    { texto: '⚙️ Microondas', valor: 'Microondas' }
                ]);
                break;
            case 3:
                chatData.equipo = respuesta;
                currentStep = 4;
                appendMessage('bot', `Entendido, un especialista en ${chatData.equipo}. 🛠️<br><br>¿De qué marca es tu electrodoméstico?`, [
                    { texto: 'LG', valor: 'LG' },
                    { texto: 'Samsung', valor: 'Samsung' },
                    { texto: 'Whirlpool', valor: 'Whirlpool' },
                    { texto: 'Mabe', valor: 'Mabe' }
                ]);
                break;
            case 4:
                chatData.marca = respuesta;
                currentStep = 5;
                appendMessage('bot', `Conocemos la tecnología de <strong>${chatData.marca}</strong> perfectamente. 📝<br><br>Por favor, escribe brevemente la **falla** que presenta tu equipo:`);
                document.getElementById('chatInputText').focus();
                break;
            case 5:
                chatData.falla = respuesta;
                currentStep = 6;
                appendMessage('bot', 'Por último, ¿cuál es tu **nombre completo** para registrar la cotización?');
                break;
            case 6:
                chatData.nombre = respuesta;
                currentStep = 7;
                document.getElementById('chatInputText').disabled = true;
                document.getElementById('chatSubmitBtn').disabled = true;

                appendMessage('bot', `¡Muchas gracias, ${chatData.nombre}! He generado tu orden de soporte de manera exitosa.`);
                appendMessage('bot', 'Haz clic en el siguiente botón para transferir tus datos de forma automática a nuestro WhatsApp corporativo regional:');
                
                // GENERACIÓN DEL BOTÓN FINAL CON NÚMERO FILTRADO O RESPALDO
                const regionFinal = chatData.municipio || "Oficina";
                const numeroDestinoFinal = telefonosPorRegion[regionFinal] || telefonosPorRegion["Oficina"];
                
                const mensajeWhatsApp = `Hola REFRICAZ, quiero cotizar un servicio técnico:%0A%0A• *Nombre:* ${chatData.nombre}%0A• *Ubicación:* ${regionFinal}%0A• *Equipo:* ${chatData.equipo}%0A• *Marca:* ${chatData.marca}%0A• *Falla:* ${chatData.falla}`;
                const urlCompleta = `https://wa.me/52${numeroDestinoFinal}?text=${mensajeWhatsApp}`;

                const chatBody = document.getElementById('chatBody');
                const waLink = document.createElement('a');
                waLink.href = urlCompleta; waLink.target = "_blank"; waLink.className = "btn-chat-whatsapp";
                waLink.style.display = "block"; waLink.style.textAlign = "center"; waLink.style.background = "#25d366";
                waLink.style.color = "white"; waLink.style.padding = "12px"; waLink.style.borderRadius = "10px";
                waLink.style.marginTop = "10px"; waLink.style.textDecoration = "none"; waLink.style.fontWeight = "bold";
                waLink.innerHTML = `<i class="fa-brands fa-whatsapp"></i> Enviar Reporte a WhatsApp`;
                chatBody.appendChild(waLink);
                chatBody.scrollTop = chatBody.scrollHeight;
                break;
        }
    }, 900); 
}


// =========================================================================
// 4. ANIMACIONES, APIS, EVENTOS VISUALES Y MODALES
// =========================================================================

// Eventos de inicio de página
document.addEventListener("DOMContentLoaded", function() {
    document.getElementById('chatbotContainer').classList.add('minimized');
    detectarRegionPorIP(); // Dispara la detección de región automáticamente
    mostrarOpcionesUbicacionInicial();
    activarObservadorDeScroll(); 
    resaltarDiaActual();
});

// Control de barra de navegación flotante
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Motor de observación para animaciones CSS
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

// Interacción de Reseñas / Comentarios
function toggleVisibilidadComentarios() {
    const wrapper = document.querySelector('.reviews-wrapper');
    const boton = document.getElementById('btnToggleReviews');
    wrapper.classList.toggle('expanded');
    boton.classList.toggle('active');
    if (wrapper.classList.contains('expanded')) {
        boton.innerHTML = `<i class="fa-solid fa-chevron-up"></i> Ocultar comentarios`;
    } else {
        boton.innerHTML = `<i class="fa-solid fa-chevron-down"></i> Ver más opiniones`;
        document.getElementById('testimonios').scrollIntoView({ behavior: 'smooth' });
    }
}

// Inicialización de la API de Google Maps (Anclada globalmente)
window.initMap = function() {
    const ubicacionSede = { lat: 19.3614, lng: -99.1916 };
    const mapa = new google.maps.Map(document.getElementById("map"), { zoom: 16, center: ubicacionSede });
    new google.maps.Marker({ position: ubicacionSede, map: mapa, title: "Sede Principal REFRICAZ" });
};

// Resaltar horario dinámico según el día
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
    
    // Guardamos qué botón presionó (Instalación o Reparación) para el correo
    if(inputOculto) inputOculto.value = tipoServicio; 
    
    // Lo guardamos en una variable global temporal para el botón de WhatsApp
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

// Envío asíncrono del Modal a Formspree
document.getElementById('appointmentForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const form = e.target;
    const btnSubmit = form.querySelector('.btn-submit');
    const textoOriginal = btnSubmit.innerHTML;
    
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ENVIANDO...';
    btnSubmit.disabled = true;

    try {
        const response = await fetch(form.action, {
            method: form.method,
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
        });
        
        if (response.ok) {
            cerrarModal();       // Quitamos el modal de captura
            abrirModalExito();   // Mostramos la palomita verde de éxito
            form.reset();
        } else {
            alert("Hubo un error al enviar tu solicitud. Inténtalo de nuevo.");
        }
    } catch (error) {
        alert("Error de red. Verifica tu conexión a internet.");
    } finally {
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
});

// NUEVO: Enrutamiento inteligente a WhatsApp desde el Modal
function enviarWhatsAppDesdeModal() {
    // 1. Leemos la región que el sistema ya detectó automáticamente por la IP
    const regionActual = chatData.municipio || "Oficina";
    const numeroDestino = telefonosPorRegion[regionActual] || telefonosPorRegion["Oficina"];
    
    // 2. Leemos si eligió "Instalación" o "Reparación"
    const tipo = window.servicioSeleccionadoHero || "Servicio Técnico";
    
    // 3. Armamos el mensaje profesional
    const mensajeWhatsApp = `Hola REFRICAZ, me encuentro en la región de ${regionActual} y prefiero atención rápida. Me interesa solicitar un servicio de *${tipo}* de línea blanca.`;
    
    const urlCompleta = `https://wa.me/52${numeroDestino}?text=${encodeURIComponent(mensajeWhatsApp)}`;
    
    cerrarModal(); // Cerramos la ventana limpia
    window.open(urlCompleta, '_blank'); // Redirigimos al WhatsApp correcto
}


// Control de modales de éxito visuales
function abrirModalExito() { document.getElementById('modalExito').style.display = 'flex'; }
function cerrarModalExito() { document.getElementById('modalExito').style.display = 'none'; }
function abrirModalComment() { document.getElementById('modalCommentSuccess').style.display = 'flex'; }
function cerrarModalComment() { document.getElementById('modalCommentSuccess').style.display = 'none'; }

// Formulario principal general conectado a Formspree
document.getElementById('mainContactForm').addEventListener('submit', async function(e) {
    e.preventDefault(); 
    const form = e.target;
    
    // Efecto visual mientras se envía el correo
    const btnSubmit = form.querySelector('.btn-submit-form');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ENVIANDO...';
    btnSubmit.disabled = true;

    try {
        // Envío de los datos a Formspree sin recargar la página
        const response = await fetch(form.action, {
            method: form.method,
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
        });
        
        // Si Formspree recibe el correo, mostramos tu modal y borramos el form
        if (response.ok) {
            abrirModalExito();
            form.reset();
        } else {
            alert("Hubo un error en el servidor al enviar tu solicitud. Inténtalo de nuevo.");
        }
    } catch (error) {
        alert("Error de red. Verifica tu conexión a internet.");
    } finally {
        // Restauramos el botón a su estado original
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
});

// Creación de nuevas reseñas simuladas
document.getElementById('commentForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const usuario = document.getElementById('commentUser').value;
    const estrellasNum = parseInt(document.getElementById('commentStars').value);
    const texto = document.getElementById('commentText').value;

    let estrellasHtml = '';
    for(let i = 0; i < estrellasNum; i++) estrellasHtml += '<i class="fa-solid fa-star"></i>';

    const nuevaTarjeta = document.createElement('div');
    nuevaTarjeta.className = 'review-card';
    nuevaTarjeta.style.animation = 'ventanaEntrada 0.5s ease-out';
    nuevaTarjeta.innerHTML = `
        <div class="review-stars">${estrellasHtml}</div>
        <p class="review-text">"${texto}"</p>
        <div class="review-author"><h4>${usuario}</h4><span>Cliente Verificado</span></div>
    `;

    const grid = document.getElementById('reviewsGrid');
    grid.insertBefore(nuevaTarjeta, grid.firstChild);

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

// =========================================================================
// 6. CONTROL INTERACTIVO DEL MENÚ ANVORGUESA (MÓVIL)
// =========================================================================
document.addEventListener("DOMContentLoaded", function() {
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    
    if (menuToggle && navMenu) {
        // Evento principal: Abre o cierra la cortina al pulsar la hamburguesa
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation(); // Evita conflictos con clics externos
            navMenu.classList.toggle('active');
            
            // Animación del icono: Cambia entre barras (☰) y equis (✕)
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
        
        // Cierre inteligente: Si el usuario da clic en un enlace del menú, la cortina se cierra sola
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
        
        // Cerrar si el usuario da un toque fuera del menú desplegable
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
// CONTROLADORES DE INTERFAZ INTELIGENTES PARA EL CATÁLOGO (FASE 2)
// =========================================================================

function mostrarCatalogoCompleto() {
    // 1. Buscamos de forma automática TODAS las secciones y el footer de la página principal
    // (Buscamos todas las secciones excepto la que se llama #vista-catalogo, el footer y el contacto rápido)
    const elementosLanding = document.querySelectorAll('body > section:not(#vista-catalogo), body > footer, .quick-contact-section');
    
    elementosLanding.forEach(function(elemento) {
        elemento.style.display = 'none'; // Escondemos todo lo de la landing page
    });

    // 2. Mostramos la pantalla del catálogo
    let catalogo = document.getElementById('vista-catalogo');
    if (catalogo) {
        catalogo.style.display = 'block';
    }

    // 3. Te mandamos hasta arriba de la pantalla de inmediato
    window.scrollTo(0, 0);
}

function regresarAlInicio() {
    // 1. Volvemos a seleccionar todo lo que habíamos ocultado
    const elementosLanding = document.querySelectorAll('body > section:not(#vista-catalogo), body > footer, .quick-contact-section');
    
    elementosLanding.forEach(function(elemento) {
        elemento.style.display = ''; // Al dejarlo vacío '', recupera su diseño original (flex, grid, block) desde el CSS
    });

    // 2. Ocultamos la pantalla del catálogo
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

let productoAComprar = ""; // Aquí guardaremos temporalmente lo que el usuario quiere

// 1. Esta función se activa al darle clic a "Comprar" en el catálogo
function intentarComprar(nombreProducto) {
    productoAComprar = nombreProducto;
    // Ponemos el nombre del producto en el texto del modal
    let textoProducto = document.getElementById('productoSeleccionadoTexto');
    if(textoProducto) textoProducto.innerText = nombreProducto;
    
    // Mostramos la ventana emergente
    let modalLogin = document.getElementById('modalLoginCompra');
    if(modalLogin) modalLogin.style.display = 'flex'; 
}

// 2. Función para cerrar la ventana si se arrepienten
function cerrarModalLogin() {
    let modalLogin = document.getElementById('modalLoginCompra');
    if(modalLogin) modalLogin.style.display = 'none';
    
    // Limpiamos los campos por si acaso
    if(document.getElementById('loginNombre')) document.getElementById('loginNombre').value = "";
    if(document.getElementById('loginApellido')) document.getElementById('loginApellido').value = "";
    if(document.getElementById('loginTelefono')) document.getElementById('loginTelefono').value = "";
    if(document.getElementById('loginCorreo')) document.getElementById('loginCorreo').value = "";
}

// 3. Función para validar los datos y pasar a la pantalla de pago (Checkout)
function procesarLogin() {
    let nombre = document.getElementById('loginNombre').value.trim();
    let apellido = document.getElementById('loginApellido').value.trim();
    let telefono = document.getElementById('loginTelefono').value.trim();
    let correo = document.getElementById('loginCorreo').value.trim();

    // Validamos que no deje campos vacíos
    if (nombre === "" || apellido === "" || telefono === "" || correo === "") {
        alert("Por favor, completa todos los campos para poder continuar con tu compra.");
        return; 
    }

    // Inyectamos los datos del usuario en la pantalla de Checkout
    document.getElementById('checkoutProducto').innerText = productoAComprar;
    document.getElementById('checkoutNombre').innerText = nombre + " " + apellido;

    // Cerramos la ventana de Login y ocultamos el catálogo
    cerrarModalLogin();
    document.getElementById('vista-catalogo').style.display = 'none';
    
    // Mostramos la pantalla de Checkout
    document.getElementById('vista-checkout').style.display = 'block';
    window.scrollTo(0, 0);
}

// 4. Si el usuario quiere regresar al catálogo desde el Checkout
function regresarAlCatalogo() {
    document.getElementById('vista-checkout').style.display = 'none';
    document.getElementById('vista-catalogo').style.display = 'block';
    window.scrollTo(0, 0);
}

// 5. ¡El paso final! Confirmar el pedido y enviar a WhatsApp
function confirmarPedido() {
    // 1. Recopilamos los datos del pedido
    let nombre = document.getElementById('loginNombre').value.trim();
    let producto = productoAComprar;
    
    // Obtenemos qué método de pago eligió
    let metodoPagoRadio = document.querySelector('input[name="metodoPago"]:checked').value;
    let textoPago = "";
    if (metodoPagoRadio === 'tarjeta') textoPago = "Tarjeta de Crédito / Débito";
    if (metodoPagoRadio === 'transferencia') textoPago = "Transferencia SPEI";
    if (metodoPagoRadio === 'efectivo') textoPago = "Pago en Efectivo";

    // 2. Armamos el mensaje para WhatsApp (Usamos %0A para los saltos de línea)
    let mensaje = "¡Hola! He realizado un nuevo pedido en la tienda REFRICAZ.%0A%0A";
    mensaje += "📦 *Producto:* " + producto + "%0A";
    mensaje += "👤 *A nombre de:* " + nombre + "%0A";
    mensaje += "💳 *Método de pago:* " + textoPago + "%0A%0A";
    mensaje += "Quedo a la espera de la confirmación. ¡Gracias!";

    // 3. Configura tu número (Asegúrate de poner el código de país, por ejemplo 52 para México)
    let numeroWhatsApp = "525548415403"; // <

    // 4. Abrimos WhatsApp en una pestaña nueva
    let urlWhatsApp = "https://wa.me/" + numeroWhatsApp + "?text=" + mensaje;
    window.open(urlWhatsApp, '_blank');

    // 5. Ocultamos el Checkout y mostramos el modal de éxito
    document.getElementById('vista-checkout').style.display = 'none';
    document.getElementById('modalExito').style.display = 'flex';
    
    // 6. Devolvemos la página principal por debajo a su estado normal
    const elementosLanding = document.querySelectorAll('body > section:not(#vista-catalogo):not(#vista-checkout), body > footer, .quick-contact-section');
    elementosLanding.forEach(function(elemento) {
        elemento.style.display = '';
    });

    // ==========================================
// CONFIGURACIÓN E INICIALIZACIÓN DE FIREBASE
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyBtUsiWTDr32o9rPKNZtA4LpqR1Er8VWWo",
  authDomain: "refricaz-db.firebaseapp.com",
  projectId: "refricaz-db",
  storageBucket: "refricaz-db.firebasestorage.app",
  messagingSenderId: "1070593957208",
  appId: "1:1070593957208:web:7a82b6de1fe6d34f36992d"
};

// Inicializar Firebase en el entorno global
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Elementos del DOM para la Autenticación
let esLogin = true; 
const modalAuth = document.getElementById('modalAuth');
const btnAuth = document.getElementById('btnAuth');
const closeAuth = document.getElementById('closeAuth');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const btnSubmitAuth = document.getElementById('btnSubmitAuth');
const toggleAuthText = document.getElementById('toggleAuthText');
const btnAdmin = document.getElementById('btnAdmin');
const userEmailSpan = document.getElementById('userEmail');

// Mostrar / Ocultar Modal o Cerrar Sesión
btnAuth.addEventListener('click', (e) => {
    e.preventDefault();
    if (auth.currentUser) {
        // Si el usuario ya está logueado, el botón sirve para cerrar sesión
        auth.signOut().then(() => {
            alert("Sesión cerrada correctamente");
        });
    } else {
        // Si no está logueado, abre el modal
        modalAuth.style.display = 'flex';
    }
});

closeAuth.addEventListener('click', () => {
    modalAuth.style.display = 'none';
});

// Intercambiar el formulario entre Login y Registro
toggleAuthText.addEventListener('click', () => {
    esLogin = !esLogin;
    if (esLogin) {
        authTitle.innerText = "Iniciar Sesión";
        btnSubmitAuth.innerText = "Ingresar";
        btnSubmitAuth.style.background = "#2ecc71";
        toggleAuthText.innerText = "¿No tienes cuenta? Regístrate aquí";
    } else {
        authTitle.innerText = "Registrarse";
        btnSubmitAuth.innerText = "Crear Cuenta";
        btnSubmitAuth.style.background = "#3498db";
        toggleAuthText.innerText = "¿Ya tienes cuenta? Inicia sesión aquí";
    }
});

// Procesar el formulario (Login o Registro)
authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;

    if (esLogin) {
        // --- PROCESO DE LOGIN ---
        auth.signInWithEmailAndPassword(email, password)
            .then(() => {
                modalAuth.style.display = 'none';
                authForm.reset();
            })
            .catch(error => {
                alert("Error al iniciar sesión: " + error.message);
            });
    } else {

        // Enlazamos el botón por su ID desde JavaScript
document.getElementById('btnEjecutarLogin').addEventListener('click', () => {
    console.log("El botón ha sido presionado correctamente");

    // Aquí adentro mandas a llamar tu función de Firebase
    // Por ejemplo: registrarUsuarioConFirebase();
});
        // --- PROCESO DE REGISTRO ---
        auth.createUserWithEmailAndPassword(email, password)
            .then((resultado) => {
                // Al registrarse, guardamos sus datos en Firestore con rol 'cliente' por defecto
                return db.collection('usuarios').doc(resultado.user.uid).set({
                    correo: email,
                    rol: 'cliente'
                });
            })
            .then(() => {
                modalAuth.style.display = 'none';
                authForm.reset();
                alert("¡Cuenta creada exitosamente!");
            })
            .catch(error => {
                alert("Error en el registro: " + error.message);
            });
    }
});

// OBSERVADOR DEL ESTADO DE LA SESIÓN (Monitorea si hay un usuario activo)
auth.onAuthStateChanged(user => {
    if (user) {
        // Usuario conectado
        btnAuth.innerText = "Cerrar Sesión";
        userEmailSpan.innerText = user.email;
        userEmailSpan.style.display = 'inline';
        
        // Consultar la base de datos para verificar el rol del usuario
        db.collection('usuarios').doc(user.uid).get().then(doc => {
            if (doc.exists && doc.data().rol === 'admin') {
                // Si es ADMIN, mostramos el botón exclusivo
                btnAdmin.style.display = 'inline';
                configurarVistasAdmin(true);
            } else {
                btnAdmin.style.display = 'none';
                configurarVistasAdmin(false);
            }
        });
    } else {
        // Usuario desconectado
        btnAuth.innerText = "Iniciar Sesión";
        userEmailSpan.style.display = 'none';
        btnAdmin.style.display = 'none';
        configurarVistasAdmin(false);
    }
});

// Función para habilitar o deshabilitar cosas de administrador en la interfaz
function configurarVistasAdmin(esAdmin) {
    if (esAdmin) {
        console.log("Modo Administrador Activo. Aquí puedes habilitar opciones superiores.");
        // Ejemplo: Si tienes un botón para añadir productos, podrías hacer:
        // document.getElementById('btn-anadir-producto').style.display = 'block';
    } else {
        // Ocultar las opciones si no es admin
    }
}
}