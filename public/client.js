const socket = io();
const legacySharedConstants = {
    WORLD: {
        tileSize: 16,
        scale: 1.5,
        logicalWidth: 800,
        logicalHeight: 440,
        width: 1200,
        height: 660,
        tickIntervalMs: 50
    },
    WALL: { x: 258, startY: 36, gateStartY: 180, gateEndY: 276, endY: 440 },
    WORLD_COLLIDERS: [],
    MOVEMENT: {
        step: 9,
        inputIntervalMs: 45,
        bounds: { minX: 36, maxX: 1164, minY: 45, maxY: 615 },
        hitbox: { width: 24, height: 18 }
    },
    ZONE_BOUNDARIES_X: [399, 801]
};
const sharedConstants = window.KernelQuestConstants || legacySharedConstants;
const Physics = window.KernelQuestPhysics || {
    normalizeInput(input) {
        return {
            dx: input && Number.isFinite(input.dx) ? Math.sign(input.dx) : 0,
            dy: input && Number.isFinite(input.dy) ? Math.sign(input.dy) : 0
        };
    },
    movePlayer(position, input) {
        const { dx, dy } = this.normalizeInput(input);
        const { bounds, step } = sharedConstants.MOVEMENT;
        return {
            x: Math.max(bounds.minX, Math.min(bounds.maxX, position.x + dx * step)),
            y: Math.max(bounds.minY, Math.min(bounds.maxY, position.y + dy * step))
        };
    }
};
if (!window.KernelQuestConstants || !window.KernelQuestPhysics) {
    console.warn('Módulos /shared no disponibles; usando compatibilidad local. Reinicia el servidor para activar la física compartida.');
}
const { WORLD, WALL, WORLD_COLLIDERS, MOVEMENT, ZONE_BOUNDARIES_X } = sharedConstants;
const ZONE_BOUNDARIES_LOGICAL = ZONE_BOUNDARIES_X.map(x => x / WORLD.scale);

// Generador de sprites pixel-art SVG por rama + Clase Oculta
function generarSpriteSVG(rama, c1 = '#adb5bd', c2 = '#ffd166') {
    const oculta = rama === 'oculta';
    const armor = oculta ? '#d9a83b' : c1;
    const accent = oculta ? '#75fff0' : c2;
    const outline = '#11131f';
    let equipo = '';
    let adorno = '';

    if (rama === 'arcana') {
        equipo = `<path d="M21 7v19m-2-17h4m-5 17h6" stroke="#563c2b" stroke-width="2"/><path d="m21 2 3 4-3 3-3-3z" fill="${accent}" stroke="${outline}"/>`;
        adorno = `<path d="m8 18 2-2 2 2-2 2z" fill="${accent}"/>`;
    } else if (rama === 'sagrada') {
        equipo = `<path d="M3 11 1 7l4 2 2 4m14-2 2-4-4 2-2 4" fill="#fff1bd" stroke="${outline}" stroke-width="1"/><path d="M18 10v15m-2-4h4" stroke="${accent}" stroke-width="2"/>`;
        adorno = `<path d="M9 1h6v1h-6zM11 0h2v4h-2z" fill="#fff1bd"/>`;
    } else if (rama === 'sigilo') {
        equipo = `<path d="m3 13 5 1-4 9-2-1 2-7-2 1zM21 13l-5 1 4 9 2-1-2-7 2 1z" fill="#e2ecf6" stroke="${outline}" stroke-width="1"/>`;
        adorno = `<path d="M7 17h2v4H7zm8 0h2v4h-2z" fill="#30394c"/>`;
    } else if (rama === 'hibrida') {
        equipo = `<path d="M20 13h3v7h-3z" fill="#9ba8b5" stroke="${outline}"/><path d="M21 15h1v2h-1zm-19-3h4v8H2z" fill="#6d7785" stroke="${outline}"/>`;
        adorno = `<path d="M8 17h2v2H8zm5 2h2v2h-2zm-4 3h5" stroke="${accent}" stroke-width="1.5"/>`;
    } else {
        equipo = `<path d="M21 5h2v16h-2z" fill="#dbe5ed" stroke="${outline}"/><path d="M19 11h6v2h-6z" fill="${accent}" stroke="${outline}"/><path d="M2 14h5v7H2z" fill="${accent}" stroke="${outline}"/><path d="M3 15h3v5H3z" fill="${armor}"/>`;
        adorno = `<path d="M8 17h8v2H8zm3 2h2v3h-2z" fill="${accent}"/>`;
    }

    if (oculta) {
        equipo = `<path d="M3 12c-3-6 2-10 7-8m4 0c5-2 10 2 7 8M2 8l3 2-3 2m20-4-3 2 3 2" fill="none" stroke="#75fff0" stroke-width="1.5"/>`;
        adorno = `<path d="m7 4 2-3 3 2 3-2 2 3v2H7z" fill="#ffd166" stroke="${outline}"/><path d="M11 2h2v2h-2z" fill="#fff8d6"/>`;
    }

    const alas = rama === 'sagrada'
        ? `<path d="M7 15 1 9l2 6-2 2 6 1m10-3 6-6-2 6 2 2-6 1" fill="#fff1bd" fill-opacity=".92" stroke="${outline}" stroke-width="1"/>`
        : '';
    const capa = rama === 'arcana' || rama === 'sigilo'
        ? `<path d="M7 13h10l3 12-8 5-9-5z" fill="${armor}" stroke="${outline}" stroke-width="1.5"/><path d="m8 16 4 3 4-3-2 10h-4z" fill="${accent}" fill-opacity=".78"/>`
        : `<path d="M7 14h10l3 10-4 6H8l-4-6z" fill="${armor}" stroke="${outline}" stroke-width="1.5"/>`;

    return `<svg viewBox="0 0 24 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
        <ellipse cx="12" cy="30" rx="8" ry="1.5" fill="#080b13" fill-opacity=".6"/>
        ${alas}
        ${equipo}
        ${capa}
        <path d="M6 15h3v9H6zm9 0h3v9h-3z" fill="${accent}" stroke="${outline}" stroke-width="1"/>
        <path d="M8 24h3v5H6v-2zm5 0h3l3 3v2h-6z" fill="#292c39" stroke="${outline}" stroke-width="1"/>
        <path d="M8 5h8v7H8z" fill="#e8b88b" stroke="${outline}" stroke-width="1"/>
        <path d="M7 4h10v3h-2v2h-2V7h-2v2H9V7H7z" fill="${rama === 'sigilo' ? '#25263b' : armor}" stroke="${outline}" stroke-width="1"/>
        <path d="M9 9h2v1H9zm5 0h2v1h-2z" fill="#17202b"/>
        <path d="M8 13h8v2H8zm2 3h4v2h-4z" fill="${accent}"/>
        ${adorno}
    </svg>`;
}

const pantallas = {
    login: document.getElementById('pantalla-login'),
    mundo: document.getElementById('pantalla-mundo'),
    combate: document.getElementById('pantalla-combate')
};

const socketStatus = document.getElementById('socket-status');
const chatError = document.getElementById('chat-error');

let CATALOGO_ROLES = {};
let ramaActual = 'marcial';
let rolSeleccionado = 'cuerpo_vajra';
let faccionSeleccionada = 'ALIANZA';
let miMenu = null;
let idsCombatientes = [];
let jugadoresEnMapa = [];
let objetivoCercano = null;
let npcCercano = null;
let enMapaActivo = false;
let dialogoActivo = false;
let espectandoCombate = false;
const ESCALA_MUNDO = WORLD.scale;
const ANCHO_MUNDO_LOGICO = WORLD.logicalWidth;
const ALTO_MUNDO_LOGICO = WORLD.logicalHeight;
const ANCHO_MUNDO = WORLD.width;
const ALTO_MUNDO = WORLD.height;
const INTERPOLACION_RETARDO_MS = WORLD.tickIntervalMs * 2;
const snapshotsMundo = [];

function estaEscribiendoTexto() {
    const activo = document.activeElement;
    if (!activo) return false;
    const tag = activo.tagName ? activo.tagName.toLowerCase() : '';
    return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(activo.isContentEditable);
}

// Guías y estaciones interactivas repartidas en zonas amplias
const GUIAS_MUNDO = [
    {
        id: 'ada',
        nombre: 'Ada · Guía',
        x: 155 * ESCALA_MUNDO,
        y: 255 * ESCALA_MUNDO,
        color: '#66fcf1',
        dialogo: '¡Bienvenido a Ciudad Alianza! Esta zona segura es amplia para que explores con calma. Pulsa E cerca de guías o estaciones para aprender, curarte o equiparte antes de avanzar al este.'
    },
    {
        id: 'terminal_linux',
        nombre: 'Terminal · Lab SO',
        x: 95 * ESCALA_MUNDO,
        y: 135 * ESCALA_MUNDO,
        color: '#00ff88',
        dialogo: 'Tip de Linux/SO: usa "ps aux" o "top" para inspeccionar procesos, "chmod" para permisos y "systemctl" en Debian para servicios. En combate, las preguntas difíciles cargan más contraataque si fallas.'
    },
    {
        id: 'nucleo',
        nombre: 'Núcleo · Vanguardia',
        x: 410 * ESCALA_MUNDO,
        y: 240 * ESCALA_MUNDO,
        color: '#ffd166',
        dialogo: 'Territorio Belicista: aquí los duelos son entre LA ALIANZA y RENEGADOS. Acércate a un rival de la facción contraria y pulsa E para retarlo. Más al este comienza la Zona de Caos (PvP libre).'
    },
    {
        id: 'cronista',
        nombre: 'Cronista · Caos',
        x: 685 * ESCALA_MUNDO,
        y: 235 * ESCALA_MUNDO,
        color: '#d49bff',
        dialogo: 'Zona de Caos (PvP libre): aquí puedes retar a cualquier jugador sin importar su facción y la probabilidad del Oráculo del Sistema sube al 65%. ¡Cuidado con quedarte sin HP!'
    }
];

const OBJETIVOS_INICIO = [
    { id: 'guias', texto: 'Habla con los guías y estaciones' },
    { id: 'tienda', texto: 'Revisa la tienda de pasivas' },
    { id: 'zonas', texto: 'Explora Belicista y Caos' },
    { id: 'ranking', texto: 'Consulta el ranking' }
];
const objetivosCompletados = new Set();
const guiasVisitados = new Set();
const zonasVisitadas = new Set();

function renderizarObjetivos() {
    const lista = document.getElementById('lista-objetivos');
    if (!lista) return;
    lista.replaceChildren();
    OBJETIVOS_INICIO.forEach(objetivo => {
        const item = document.createElement('li');
        const completado = objetivosCompletados.has(objetivo.id);
        item.className = completado ? 'objetivo-completado' : '';
        item.textContent = `${completado ? '✓' : '○'} ${objetivo.texto}`;
        lista.appendChild(item);
    });
    const prog = document.getElementById('objetivos-progreso');
    if (prog) prog.textContent = `${objetivosCompletados.size}/${OBJETIVOS_INICIO.length}`;

    const panel = document.getElementById('panel-guia-zonas');
    const contenido = document.getElementById('contenido-guia-zonas');
    const boton = document.getElementById('btn-toggle-guia');
    const completada = objetivosCompletados.size === OBJETIVOS_INICIO.length;
    panel.classList.toggle('guia-completada', completada);
    if (!completada) panel.classList.remove('guia-minimizada');
    boton.classList.toggle('oculto', !completada);
    contenido.hidden = panel.classList.contains('guia-minimizada');
    boton.textContent = contenido.hidden ? 'VER GUÍA' : 'MINIMIZAR';
    boton.setAttribute('aria-expanded', String(!contenido.hidden));
}

function completarObjetivo(id) {
    if (objetivosCompletados.has(id)) return;
    const completaAlFinalizar = objetivosCompletados.size + 1 === OBJETIVOS_INICIO.length;
    objetivosCompletados.add(id);
    if (completaAlFinalizar) document.getElementById('panel-guia-zonas').classList.add('guia-minimizada');
    renderizarObjetivos();
}

function alternarGuiaZonas() {
    const panel = document.getElementById('panel-guia-zonas');
    if (!panel.classList.contains('guia-completada')) return;
    panel.classList.toggle('guia-minimizada');
    renderizarObjetivos();
}

function reiniciarObjetivos() {
    objetivosCompletados.clear();
    guiasVisitados.clear();
    zonasVisitadas.clear();
    renderizarObjetivos();
}

function abrirDialogoNPC(id) {
    const guia = GUIAS_MUNDO.find(personaje => personaje.id === id);
    if (!guia || !enMapaActivo) return;
    dialogoActivo = true;
    Object.keys(teclas).forEach(k => { teclas[k] = false; });
    document.getElementById('dialogo-npc-nombre').textContent = guia.nombre;
    document.getElementById('dialogo-npc-texto').textContent = guia.dialogo;
    document.getElementById('modal-dialogo-npc').classList.remove('oculto');
    guiasVisitados.add(guia.id);
    if (guiasVisitados.size >= 3) completarObjetivo('guias');
}

window.abrirDialogoNPC = abrirDialogoNPC;

// ================= PANTALLA DE ACCESO (20 ROLES + LORE) =================
function mostrarPantalla(nombre) {
    Object.values(pantallas).forEach(p => p.classList.remove('activa'));
    pantallas[nombre].classList.add('activa');
    enMapaActivo = (nombre === 'mundo');
    if (!enMapaActivo) {
        Object.keys(teclas).forEach(k => { teclas[k] = false; });
    }
    document.querySelector('.dq-screen').classList.toggle('mundo-expandido', enMapaActivo);
    if (enMapaActivo) ajustarCanvasMapa();
}

function actualizarPanelLore(rolId) {
    const r = CATALOGO_ROLES[rolId];
    if (!r) return;
    document.getElementById('lore-titulo').textContent = `${r.icono} ${r.nombre.toUpperCase()}`;
    document.getElementById('lore-arquetipo').textContent = r.arquetipo.toUpperCase();
    document.getElementById('lore-texto').textContent = r.lore;
    document.getElementById('lore-pasiva').textContent =
        `★ Pasiva: ${r.pasiva.nombre} (${r.pasiva.desc}) · Despertar <25% HP: +20% ${r.posturaDespertar}`;
}

function renderizarGridRoles(rama) {
    const grid = document.getElementById('grid-roles');
    grid.innerHTML = '';
    const filtrados = Object.values(CATALOGO_ROLES).filter(r => r.rama === rama && !r.oculta);

    filtrados.forEach((r, idx) => {
        if (idx === 0 && !filtrados.some(x => x.id === rolSeleccionado)) {
            rolSeleccionado = r.id;
        }
        const btn = document.createElement('button');
        btn.className = `btn-rol ${r.id === rolSeleccionado ? 'activo' : ''}`;
        btn.innerHTML = `
            <div class="rol-sprite">${generarSpriteSVG(r.rama, r.color, r.color2)}</div>
            <strong>${r.nombre}</strong>
            <small>HP:${r.hpMax}<br>AF:${r.stats.atkFis} AM:${r.stats.atkMag}<br>DF:${r.stats.defFis} DM:${r.stats.defMag}</small>
        `;
        btn.onclick = () => {
            rolSeleccionado = r.id;
            renderizarGridRoles(rama);
            actualizarPanelLore(r.id);
        };
        grid.appendChild(btn);
    });
    actualizarPanelLore(rolSeleccionado);
}

document.querySelectorAll('.btn-fac').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.btn-fac').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        faccionSeleccionada = btn.dataset.faccion;
    });
});

document.querySelectorAll('.tab-rama').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab-rama').forEach(t => t.classList.remove('activo'));
        tab.classList.add('activo');
        ramaActual = tab.dataset.rama;
        renderizarGridRoles(ramaActual);
    });
});

document.getElementById('btn-unirse').addEventListener('click', () => {
    const nombre = document.getElementById('input-nombre').value.trim();
    if (!nombre) {
        document.getElementById('error-login').textContent = 'INGRESA UN ALIAS';
        return;
    }
    document.getElementById('error-login').textContent = '';
    socket.emit('entrarMundo', { nombre, faccion: faccionSeleccionada, rol: rolSeleccionado });
});

socket.on('catalogoRoles', (roles) => {
    CATALOGO_ROLES = roles;
    renderizarGridRoles(ramaActual);
});

socket.on('ingresoExitoso', (jugador) => {
    miMenu = jugador.menu;
    jugadoresEnMapa = [];
    snapshotsMundo.length = 0;
    Object.keys(posAnteriores).forEach(id => delete posAnteriores[id]);
    reiniciarObjetivos();
    mostrarPantalla('mundo');
    if (jugador.rol === 'sabio_fuente_unica') {
        mostrarAvisoMundo(`👑 ¡SUERTE 1%! Despertaste la Clase Oculta: ${jugador.rolNombre.toUpperCase()}!`);
    } else {
        mostrarAvisoMundo(`Bienvenido a Ciudad Alianza, ${jugador.nombre}. Explora las zonas y estaciones.`);
    }
});

// ================= MUNDO ABIERTO 2D (INDIE PIXEL-ART) =================
const canvas = document.getElementById('mapa-canvas');
canvas.width = WORLD.width;
canvas.height = WORLD.height;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let vistaAncho = 960;
let vistaAlto = 540;
let camaraX = 0;
let camaraY = 0;

function ajustarCanvasMapa() {
    const wrap = canvas.parentElement;
    const ancho = wrap ? Math.max(240, wrap.clientWidth) : 960;
    const pantallaCompacta = window.matchMedia('(max-width: 900px)').matches;
    const altoViewport = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const altoMinimo = pantallaCompacta ? (altoViewport < 500 ? 180 : 240) : 360;
    const altoMaximo = pantallaCompacta ? Math.max(altoMinimo, Math.round(altoViewport * 0.56)) : WORLD.height;
    const alto = wrap ? Math.max(altoMinimo, Math.min(WORLD.height, Math.round(ancho * 0.56), altoMaximo)) : 540;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    vistaAncho = ancho;
    vistaAlto = alto;
    canvas.style.height = `${alto}px`;
    canvas.width = Math.floor(ancho * dpr);
    canvas.height = Math.floor(alto * dpr);
    ctx.imageSmoothingEnabled = false;
}

window.addEventListener('resize', ajustarCanvasMapa);
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', ajustarCanvasMapa);
}
ajustarCanvasMapa();

const teclas = {};
const spriteCache = {};
const posAnteriores = {};

function limpiarTeclasJuego() {
    Object.keys(teclas).forEach(k => { teclas[k] = false; });
}

document.querySelectorAll('.control-direccion').forEach((boton) => {
    const direccion = boton.dataset.move;
    const soltar = (evento) => {
        teclas[direccion] = false;
        if (evento && boton.hasPointerCapture(evento.pointerId)) {
            boton.releasePointerCapture(evento.pointerId);
        }
    };

    boton.addEventListener('pointerdown', (evento) => {
        evento.preventDefault();
        if (!enMapaActivo || dialogoActivo) return;
        teclas[direccion] = true;
        boton.setPointerCapture(evento.pointerId);
    });
    boton.addEventListener('pointerup', soltar);
    boton.addEventListener('pointercancel', soltar);
    boton.addEventListener('lostpointercapture', () => {
        teclas[direccion] = false;
    });
});

document.addEventListener('focusin', () => {
    if (estaEscribiendoTexto()) limpiarTeclasJuego();
});

function obtenerSpriteImagen(p) {
    const clave = p.rol || p.rama;
    if (spriteCache[clave]) return spriteCache[clave];

    const infoRol = CATALOGO_ROLES[p.rol];
    const c1 = (infoRol && infoRol.color) || p.color || '#adb5bd';
    const c2 = (infoRol && infoRol.color2) || '#ffd166';
    const svgStr = generarSpriteSVG(p.rama, c1, c2);

    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    spriteCache[clave] = img;
    return img;
}

const mapaBaseCanvas = document.createElement('canvas');
mapaBaseCanvas.width = ANCHO_MUNDO_LOGICO;
mapaBaseCanvas.height = ALTO_MUNDO_LOGICO;
const bCtx = mapaBaseCanvas.getContext('2d');
bCtx.imageSmoothingEnabled = false;

function generarMapaBase() {
    const T = WORLD.tileSize;
    const hash = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;

    // 1. Suelo base por bioma (Tiles 16x16) con textura y sombras de profundidad
    for (let y = 0; y < ALTO_MUNDO_LOGICO; y += T) {
        for (let x = 0; x < ANCHO_MUNDO_LOGICO; x += T) {
            const r = hash(x, y);
            if (x < ZONE_BOUNDARIES_LOGICAL[0]) {
                bCtx.fillStyle = r > 0.72 ? '#235c3f' : (r > 0.36 ? '#1c4c34' : '#163e2a');
                bCtx.fillRect(x, y, T, T);
                bCtx.fillStyle = 'rgba(134, 239, 172, 0.2)';
                bCtx.fillRect(x + 2 + Math.floor(hash(x + 9, y + 13) * 10), y + 3 + Math.floor(hash(x + 17, y + 5) * 9), 2, 4);
                bCtx.fillRect(x + 8, y + 9, 2, 3);
                bCtx.fillStyle = 'rgba(5, 24, 18, 0.25)';
                bCtx.fillRect(x + 3 + Math.floor(hash(x + 29, y + 2) * 10), y + 3 + Math.floor(hash(x + 2, y + 31) * 10), 3, 2);
                if (r > 0.87) {
                    bCtx.fillStyle = r > 0.95 ? '#ffd166' : '#38b000';
                    bCtx.fillRect(x + 4, y + 6, 3, 3);
                    bCtx.fillRect(x + 6, y + 4, 2, 2);
                }
            } else if (x < ZONE_BOUNDARIES_LOGICAL[1]) {
                bCtx.fillStyle = r > 0.72 ? '#3c3249' : (r > 0.36 ? '#31293d' : '#272031');
                bCtx.fillRect(x, y, T, T);
                bCtx.fillStyle = 'rgba(203, 213, 225, 0.12)';
                bCtx.fillRect(x + 1, y + 1, 14, 1);
                bCtx.fillRect(x + 1, y + 1, 1, 14);
                bCtx.fillStyle = 'rgba(8, 7, 16, 0.32)';
                bCtx.fillRect(x + 1, y + 14, 15, 2);
                if (r > 0.81) {
                    bCtx.fillStyle = '#5c4d6b';
                    bCtx.fillRect(x + 5, y + 5, 6, 2);
                    bCtx.fillStyle = '#17131f';
                    bCtx.fillRect(x + 8, y + 7, 2, 3);
                }
            } else {
                bCtx.fillStyle = r > 0.72 ? '#38151d' : (r > 0.36 ? '#2a1016' : '#1f0b10');
                bCtx.fillRect(x, y, T, T);
                bCtx.fillStyle = 'rgba(251, 113, 133, 0.14)';
                bCtx.fillRect(x + 2, y + 2, 3, 2);
                bCtx.fillStyle = 'rgba(8, 4, 9, 0.38)';
                bCtx.fillRect(x + 1, y + 13, 14, 2);
                if (r > 0.87) {
                    bCtx.fillStyle = '#6e1d2e';
                    bCtx.fillRect(x + 3, y + 8, 6, 2);
                    bCtx.fillStyle = '#ff7b00';
                    bCtx.fillRect(x + 5, y + 8, 2, 1);
                }
            }
        }
    }

    // 2. Camino empedrado principal conectando las 3 zonas
    for (let x = 28; x < ANCHO_MUNDO_LOGICO - 32; x += 10) {
        const yCamino = 215 + Math.sin(x * 0.015) * 14;
        const detalle = hash(x, Math.round(yCamino));
        const caminoSombra = x < ZONE_BOUNDARIES_LOGICAL[0]
            ? '#0d1916'
            : (x < ZONE_BOUNDARIES_LOGICAL[1] ? '#141019' : '#12080e');
        const losaBase = x < ZONE_BOUNDARIES_LOGICAL[0]
            ? '#64748b'
            : (x < ZONE_BOUNDARIES_LOGICAL[1] ? '#5c504d' : '#4e2e36');
        const losaLuz = x < ZONE_BOUNDARIES_LOGICAL[0]
            ? '#94a3b8'
            : (x < ZONE_BOUNDARIES_LOGICAL[1] ? '#857365' : '#784954');
        bCtx.fillStyle = caminoSombra;
        bCtx.fillRect(x - 1, yCamino - 20, 12, 40);
        bCtx.fillStyle = losaBase;
        bCtx.fillRect(x, yCamino - 18, 10, 36);
        bCtx.fillStyle = losaLuz;
        bCtx.fillRect(x + 1, yCamino - 16, 4 + Math.floor(detalle * 3), 10);
        bCtx.fillRect(x + 2, yCamino + 2, 5, 7);
        bCtx.fillStyle = 'rgba(7, 8, 14, 0.38)';
        bCtx.fillRect(x + 1, yCamino - 4, 9, 2);
        bCtx.fillRect(x + 6, yCamino + 6, 3, 9);
    }

    // 3. Plaza ampliada de Ciudad Alianza + Casas + Árboles + Laboratorio
    bCtx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    bCtx.fillRect(69, 159, 130, 130);
    bCtx.fillStyle = '#434c5e';
    bCtx.fillRect(65, 155, 130, 130);
    bCtx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    for (let x = 69; x < 195; x += WORLD.tileSize) bCtx.fillRect(x, 157, 1, 126);
    for (let y = 161; y < 285; y += WORLD.tileSize) bCtx.fillRect(67, y, 126, 1);
    bCtx.strokeStyle = '#7dd3fc';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(65, 155, 130, 130);

    const dibujarCasa = (cx, cy, techo = '#3b82f6', marco = '#1d4ed8') => {
        bCtx.fillStyle = 'rgba(0,0,0,0.45)'; bCtx.fillRect(cx + 4, cy + 35, 50, 8);
        bCtx.fillStyle = '#94a3b8'; bCtx.fillRect(cx + 2, cy + 14, 48, 24);
        bCtx.fillStyle = '#e2e8f0'; bCtx.fillRect(cx, cy + 14, 48, 23);
        bCtx.fillStyle = techo; bCtx.fillRect(cx - 4, cy, 56, 12);
        bCtx.fillStyle = marco; bCtx.fillRect(cx - 4, cy + 12, 56, 4);
        bCtx.fillStyle = '#7c2d12'; bCtx.fillRect(cx + 18, cy + 24, 12, 14);
        bCtx.fillStyle = '#fef08a'; bCtx.fillRect(cx + 6, cy + 20, 8, 8);
        bCtx.fillRect(cx + 34, cy + 20, 8, 8);
    };
    dibujarCasa(32, 48, '#3b82f6', '#1d4ed8');
    dibujarCasa(155, 48, '#0ea5e9', '#0369a1');
    dibujarCasa(40, 344, '#22c55e', '#15803d');

    const dibujarArbol = (ax, ay, muerto = false) => {
        bCtx.fillStyle = 'rgba(0,0,0,0.4)'; bCtx.fillRect(ax - 9, ay + 11, 20, 6);
        bCtx.fillStyle = muerto ? '#3b2828' : '#5c3a21'; bCtx.fillRect(ax - 3, ay, 6, 14);
        if (!muerto) {
            bCtx.fillStyle = '#14532d'; bCtx.fillRect(ax - 13, ay - 14, 26, 16);
            bCtx.fillStyle = '#22c55e'; bCtx.fillRect(ax - 10, ay - 18, 20, 12);
            bCtx.fillStyle = '#86efac'; bCtx.fillRect(ax - 6, ay - 20, 12, 5);
        } else {
            bCtx.fillStyle = '#5c2b2b';
            bCtx.fillRect(ax - 10, ay - 8, 8, 3);
            bCtx.fillRect(ax + 2, ay - 12, 8, 3);
        }
    };
    [[20, 145], [24, 290], [212, 125], [218, 325], [150, 388]].forEach(([x, y]) => dibujarArbol(x, y, false));
    [[575, 85], [610, 360], [740, 100], [750, 340]].forEach(([x, y]) => dibujarArbol(x, y, true));

    // Muralla con portón entre Ciudad Alianza y Territorio Belicista
    for (let y = WALL.startY; y < WALL.endY; y += WORLD.tileSize) {
        if (y >= WALL.gateStartY && y < WALL.gateEndY) continue;
        bCtx.fillStyle = '#273142'; bCtx.fillRect(WALL.x, y + 2, WORLD.tileSize, 15);
        bCtx.fillStyle = '#64748b'; bCtx.fillRect(WALL.x + 2, y, 12, 15);
        bCtx.fillStyle = '#cbd5e1'; bCtx.fillRect(WALL.x + 4, y + 2, 4, 5);
    }

    // 4. Arena táctica con emblema central en Territorio Belicista
    bCtx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(300, 120, 200, 200);
    bCtx.strokeStyle = 'rgba(255, 209, 102, 0.16)';
    bCtx.beginPath();
    bCtx.arc(400, 220, 56, 0, Math.PI * 2);
    bCtx.stroke();

    const dibujarPilar = (px, py) => {
        bCtx.fillStyle = 'rgba(0,0,0,0.45)'; bCtx.fillRect(px + 2, py + 20, 18, 6);
        bCtx.fillStyle = '#6b7280'; bCtx.fillRect(px, py, 16, 22);
        bCtx.fillStyle = '#cbd5e1'; bCtx.fillRect(px + 2, py + 2, 5, 16);
        bCtx.fillStyle = '#e2e8f0'; bCtx.fillRect(px - 2, py - 2, 20, 4);
    };
    dibujarPilar(320, 88);
    dibujarPilar(455, 98);
    dibujarPilar(335, 330);
    dibujarPilar(475, 318);

    // Grietas de energía en Zona de Caos
    bCtx.strokeStyle = '#ff0055';
    bCtx.lineWidth = 4;
    bCtx.shadowColor = '#ff1744';
    bCtx.shadowBlur = 8;
    bCtx.beginPath();
    bCtx.moveTo(560, 140); bCtx.lineTo(595, 160); bCtx.lineTo(615, 145);
    bCtx.moveTo(640, 320); bCtx.lineTo(675, 295); bCtx.lineTo(710, 310);
    bCtx.stroke();
    bCtx.shadowBlur = 0;

    // Frontera Zona de Caos
    bCtx.strokeStyle = 'rgba(255, 77, 109, 0.45)';
    bCtx.setLineDash([6, 6]);
    bCtx.beginPath();
    bCtx.moveTo(ZONE_BOUNDARIES_LOGICAL[1], 36);
    bCtx.lineTo(ZONE_BOUNDARIES_LOGICAL[1], ALTO_MUNDO_LOGICO);
    bCtx.stroke();
    bCtx.setLineDash([]);
}
generarMapaBase();

const particulas = Array.from({ length: 55 }, () => ({
    x: Math.random() * ANCHO_MUNDO_LOGICO,
    y: 40 + Math.random() * (ALTO_MUNDO_LOGICO - 50),
    vx: (Math.random() - 0.5) * 0.4,
    vy: -0.2 - Math.random() * 0.4,
    size: Math.random() > 0.5 ? 3 : 2,
    alpha: Math.random()
}));

window.addEventListener('keydown', (e) => {
    if (estaEscribiendoTexto()) {
        limpiarTeclasJuego();
        if (e.key === 'Escape' && document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }
        return;
    }
    if (e.key === 'Escape' && dialogoActivo) {
        window.cerrarModal('modal-dialogo-npc');
        return;
    }
    if (!enMapaActivo || dialogoActivo) return;
    const k = e.key.toLowerCase();
    teclas[k] = true;
    if (k === 'q' && !e.repeat && npcCercano) {
        abrirDialogoNPC(npcCercano.id);
    } else if (k === 'e' && !e.repeat && objetivoCercano) {
        socket.emit('retarJugador', objetivoCercano.id);
    }
});

window.addEventListener('keyup', (e) => {
    teclas[e.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
    limpiarTeclasJuego();
});

setInterval(() => {
    if (!enMapaActivo || dialogoActivo || estaEscribiendoTexto()) return;
    let dx = 0, dy = 0;
    if (teclas['w'] || teclas['arrowup']) dy -= 1;
    if (teclas['s'] || teclas['arrowdown']) dy += 1;
    if (teclas['a'] || teclas['arrowleft']) dx -= 1;
    if (teclas['d'] || teclas['arrowright']) dx += 1;
    const intent = Physics.normalizeInput({ dx, dy });
    if (intent.dx === 0 && intent.dy === 0) return;
    const yo = jugadoresEnMapa.find(p => p.id === socket.id);
    if (yo) {
        const siguiente = Physics.movePlayer(yo, intent, WORLD_COLLIDERS);
        if (siguiente.x === yo.x && siguiente.y === yo.y) return;
    }
    socket.emit('mover', intent);
}, MOVEMENT.inputIntervalMs);

window.descansarZonaSegura = () => socket.emit('descansar');
window.abrirTienda = () => {
    document.getElementById('modal-tienda').classList.remove('oculto');
    document.getElementById('tienda-mensaje').textContent = 'Cargando pasivas...';
    document.getElementById('tienda-lista').replaceChildren();
    socket.emit('abrirTienda');
};
window.abrirRanking = async () => {
    const modal = document.getElementById('modal-ranking');
    const lista = document.getElementById('ranking-lista');
    const mensaje = document.getElementById('ranking-mensaje');
    modal.classList.remove('oculto');
    lista.replaceChildren();
    mensaje.textContent = 'Cargando clasificación...';
    try {
        const respuesta = await fetch('/api/ranking', { cache: 'no-store' });
        if (!respuesta.ok) throw new Error('No se pudo consultar el ranking.');
        completarObjetivo('ranking');
        const jugadores = await respuesta.json();
        if (!Array.isArray(jugadores) || jugadores.length === 0) {
            mensaje.textContent = 'Aún no hay jugadores en el ranking.';
            return;
        }
        const maxPuntos = Math.max(1, ...jugadores.map(j => Number(j.puntos) || 0));
        jugadores.forEach((jugador, index) => {
            const item = document.createElement('li');
            item.className = 'ranking-item';
            item.style.animationDelay = `${index * 55}ms`;

            const posicion = document.createElement('span');
            posicion.className = 'ranking-posicion';
            posicion.textContent = ['🥇', '🥈', '🥉'][index] || `#${index + 1}`;

            const identidad = document.createElement('span');
            identidad.className = 'ranking-identidad';
            const nombre = document.createElement('strong');
            nombre.className = 'ranking-nombre';
            nombre.textContent = jugador.username;
            identidad.appendChild(nombre);
            const datos = document.createElement('small');
            datos.className = 'ranking-datos';
            datos.textContent = `✅ ${jugador.victorias} victorias   ❌ ${jugador.derrotas} derrotas`;
            identidad.appendChild(datos);
            const estadoConn = document.createElement('small');
            estadoConn.className = jugador.conectado ? 'ranking-online' : 'ranking-offline';
            estadoConn.textContent = jugador.conectado ? '● EN LÍNEA' : '○ DESCONECTADO';
            identidad.appendChild(estadoConn);

            const puntos = document.createElement('span');
            puntos.className = 'ranking-puntos';
            puntos.textContent = `⭐ ${jugador.puntos} pts`;
            const progreso = document.createElement('span');
            progreso.className = 'ranking-progreso';
            progreso.style.width = `${Math.max(3, (Number(jugador.puntos) / maxPuntos) * 100)}%`;
            puntos.appendChild(progreso);

            item.append(posicion, identidad, puntos);
            lista.appendChild(item);
        });
        mensaje.textContent = 'El saldo refleja los puntos ganados menos las compras y curaciones.';
    } catch (error) {
        mensaje.textContent = error.message || 'Error al cargar el ranking.';
    }
};
window.abrirEspectador = () => {
    const modal = document.getElementById('modal-espectador');
    document.getElementById('combates-lista').replaceChildren();
    document.getElementById('espectador-mensaje').textContent = 'Buscando combates...';
    modal.classList.remove('oculto');
    socket.emit('listarCombates');
};
window.salirEspectador = () => socket.emit('salirEspectador');
socket.on('combatesActivos', (combates) => {
    const lista = document.getElementById('combates-lista');
    const mensaje = document.getElementById('espectador-mensaje');
    lista.replaceChildren();
    if (!combates.length) {
        mensaje.textContent = 'No hay combates activos en este momento.';
        return;
    }

    mensaje.textContent = 'Elige un combate para verlo y participar en el chat.';
    combates.forEach((combate) => {
        const fila = document.createElement('div');
        fila.className = 'combate-espectador';
        const detalle = document.createElement('span');
        detalle.textContent = `${combate.jugadores.join(' vs ')} · ${combate.escenario}`;
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'dq-cmd-mini';
        boton.textContent = 'VER';
        boton.addEventListener('click', () => {
            boton.disabled = true;
            socket.timeout(5000).emit('espectarCombate', combate.id, (error, respuesta) => {
                boton.disabled = false;
                if (error || !respuesta || !respuesta.ok) {
                    mensaje.textContent = error
                        ? 'No se pudo confirmar la entrada al combate. Inténtalo otra vez.'
                        : respuesta.mensaje;
                } else {
                    modal.classList.add('oculto');
                }
            });
        });
        fila.append(detalle, boton);
        lista.appendChild(fila);
    });
});
socket.on('errorEspectador', (mensaje) => {
    document.getElementById('espectador-mensaje').textContent = mensaje;
});
window.cerrarModal = (id) => {
    document.getElementById(id).classList.add('oculto');
    if (id === 'modal-dialogo-npc') dialogoActivo = false;
};
window.alternarChat = () => document.getElementById('chat-panel').classList.toggle('oculto');
window.retirarseCombate = () => {
    const boton = document.querySelector('.btn-retirarse');
    const log = document.getElementById('log-dq');
    if (!socket.connected) {
        log.textContent = 'Sin conexión con el servidor. No se pudo enviar la retirada.';
        return;
    }
    if (window.confirm('¿Retirarte del combate? Se registrará como derrota.')) {
        if (boton) boton.disabled = true;
        log.textContent = 'Enviando retirada al servidor...';
        socket.timeout(5000).emit('retirarse', (error, respuesta) => {
            if (error || !respuesta || !respuesta.ok) {
                if (boton) boton.disabled = false;
                if (!pantallas.combate.classList.contains('activa')) return;
                log.textContent = error
                    ? 'El servidor no confirmó la retirada. Revisa la conexión e inténtalo de nuevo.'
                    : respuesta.mensaje;
            }
        });
    }
};
window.retarCercano = () => {
    if (objetivoCercano) socket.emit('retarJugador', objetivoCercano.id);
};
window.hablarConNPC = () => {
    if (npcCercano) abrirDialogoNPC(npcCercano.id);
};

function renderizarTienda(estado) {
    const lista = document.getElementById('tienda-lista');
    lista.replaceChildren();
    document.getElementById('tienda-puntos').textContent = `⭐ Puntos: ${estado.puntos}`;
    document.getElementById('tienda-mensaje').textContent = 'Compra pasivas permanentes y equipa una antes del duelo.';

    Object.entries(estado.catalogo).forEach(([id, pasiva]) => {
        const comprada = estado.compradas.includes(id);
        const equipada = estado.equipadas === id;
        const tarjeta = document.createElement('div');
        tarjeta.className = `pasiva-tienda${equipada ? ' pasiva-equipada' : ''}`;

        const info = document.createElement('div');
        info.className = 'pasiva-info';
        const nombre = document.createElement('strong');
        nombre.className = 'pasiva-nombre';
        nombre.textContent = `${equipada ? '★ ' : ''}${pasiva.nombre}`;
        const descripcion = document.createElement('p');
        descripcion.className = 'pasiva-descripcion';
        descripcion.textContent = pasiva.descripcion;
        info.append(nombre, descripcion);

        const accion = document.createElement('div');
        accion.className = 'pasiva-accion';
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'dq-cmd-mini';
        if (equipada) {
            boton.textContent = 'EQUIPADA';
            boton.disabled = true;
        } else if (comprada) {
            boton.textContent = 'EQUIPAR';
            boton.addEventListener('click', () => socket.emit('equiparPasiva', id));
        } else {
            boton.textContent = `COMPRAR · ${pasiva.costo} pts`;
            boton.disabled = estado.puntos < pasiva.costo;
            boton.addEventListener('click', () => socket.emit('comprarPasiva', id));
        }
        accion.appendChild(boton);
        tarjeta.append(info, accion);
        lista.appendChild(tarjeta);
    });
}

document.getElementById('chat-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.getElementById('chat-input');
    const boton = event.currentTarget.querySelector('button[type="submit"]');
    const texto = input.value.trim();
    if (!texto) return;
    if (!socket.connected) {
        if (chatError) chatError.textContent = 'Sin conexión con el servidor. El mensaje no se envió.';
        return;
    }
    boton.disabled = true;
    if (chatError) chatError.textContent = '';
    socket.timeout(5000).emit(
        'enviarChat',
        { texto, canal: document.getElementById('chat-canal').value },
        (error, respuesta) => {
            boton.disabled = false;
            if (error) {
                if (chatError) chatError.textContent = 'El servidor no confirmó el mensaje. Revisa la conexión Socket.IO.';
                return;
            }
            if (!respuesta || !respuesta.ok) {
                if (chatError) chatError.textContent = respuesta ? respuesta.mensaje : 'No se pudo enviar el mensaje.';
                return;
            }
            if (input.value.trim() === texto) input.value = '';
        }
    );
});

document.querySelectorAll('.chat-emojis button').forEach((boton) => {
    boton.addEventListener('click', () => {
        const input = document.getElementById('chat-input');
        const emoji = boton.dataset.emoji;
        const inicio = input.selectionStart ?? input.value.length;
        const fin = input.selectionEnd ?? input.value.length;
        input.value = `${input.value.slice(0, inicio)}${emoji}${input.value.slice(fin)}`.slice(0, 160);
        input.focus();
        const posicion = inicio + emoji.length;
        input.setSelectionRange(posicion, posicion);
    });
});

let avisoTimeout = null;
function mostrarAvisoMundo(txt) {
    const el = document.getElementById('aviso-mundo');
    el.textContent = txt;
    el.classList.remove('oculto');
    clearTimeout(avisoTimeout);
    avisoTimeout = setTimeout(() => el.classList.add('oculto'), 3800);
}

socket.on('avisoMundo', mostrarAvisoMundo);
socket.on('volverAlMapa', (msg) => {
    const volverDeEspectador = espectandoCombate;
    espectandoCombate = false;
    mostrarPantalla('mundo');
    if (volverDeEspectador) {
        document.getElementById('chat-canal').value = 'mundo';
        document.getElementById('chat-panel').classList.add('oculto');
    }
    mostrarAvisoMundo(msg);
});

function dibujarMinimapa(yo, jugadoresRenderizados = jugadoresEnMapa) {
    const w = 136;
    const h = 76;
    const x = 12;
    const y = 34;
    const anchoInterior = w - 2;
    const fronteraZona1 = anchoInterior * ZONE_BOUNDARIES_X[0] / WORLD.width;
    const fronteraZona2 = anchoInterior * ZONE_BOUNDARIES_X[1] / WORLD.width;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 13, 24, 0.84)';
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
    ctx.fillRect(x + 1, y + 1, fronteraZona1, h - 2);
    ctx.fillStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.fillRect(x + 1 + fronteraZona1, y + 1, fronteraZona2 - fronteraZona1, h - 2);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
    ctx.fillRect(x + 1 + fronteraZona2, y + 1, anchoInterior - fronteraZona2, h - 2);

    const sx = (w - 8) / ANCHO_MUNDO;
    const sy = (h - 8) / ALTO_MUNDO;

    GUIAS_MUNDO.forEach(g => {
        ctx.fillStyle = g.color || '#66fcf1';
        ctx.fillRect(x + 4 + g.x * sx - 1.5, y + 4 + g.y * sy - 1.5, 3, 3);
    });

    jugadoresRenderizados.forEach(p => {
        const esYo = yo && p.id === yo.id;
        ctx.fillStyle = esYo ? '#ffd700' : (p.faccion === 'ALIANZA' ? '#38bdf8' : '#fb7185');
        ctx.beginPath();
        ctx.arc(x + 4 + p.x * sx, y + 4 + p.y * sy, esYo ? 3.5 : 2.3, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
}

function obtenerJugadoresInterpolados(tiempo) {
    if (snapshotsMundo.length === 0) return jugadoresEnMapa;

    const tiempoRender = tiempo - INTERPOLACION_RETARDO_MS;
    let anterior = null;
    let siguiente = null;
    for (const snapshot of snapshotsMundo) {
        if (snapshot.recibidoEn <= tiempoRender) anterior = snapshot;
        if (snapshot.recibidoEn >= tiempoRender) {
            siguiente = snapshot;
            break;
        }
    }

    if (!anterior || !siguiente || anterior === siguiente) {
        return (siguiente || snapshotsMundo[snapshotsMundo.length - 1]).jugadores;
    }

    const duracion = siguiente.recibidoEn - anterior.recibidoEn;
    if (duracion <= 0) return siguiente.jugadores;
    const progreso = Math.max(0, Math.min(1, (tiempoRender - anterior.recibidoEn) / duracion));
    const posicionesAnteriores = new Map(anterior.jugadores.map(j => [j.id, j]));

    return siguiente.jugadores.map(jugador => {
        if (jugador.id === socket.id) return jugador;
        const previo = posicionesAnteriores.get(jugador.id);
        if (!previo) return jugador;
        return {
            ...jugador,
            x: previo.x + (jugador.x - previo.x) * progreso,
            y: previo.y + (jugador.y - previo.y) * progreso
        };
    });
}

function dibujarMapa(tiempo = 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const dpr = canvas.width / Math.max(1, vistaAncho);
    const yo = jugadoresEnMapa.find(p => p.id === socket.id);
    const jugadoresRenderizados = obtenerJugadoresInterpolados(tiempo);

    // Si la pantalla es más ancha que el mapa escalado, centramos; si es más estrecha, seguimos al jugador
    if (vistaAncho >= ANCHO_MUNDO) {
        camaraX = (vistaAncho - ANCHO_MUNDO) / 2;
    } else if (yo) {
        const objetivoX = yo.x - vistaAncho / 2;
        camaraX = -Math.max(0, Math.min(ANCHO_MUNDO - vistaAncho, objetivoX));
    }

    if (vistaAlto >= ALTO_MUNDO) {
        camaraY = (vistaAlto - ALTO_MUNDO) / 2;
    } else if (yo) {
        const objetivoY = yo.y - vistaAlto / 2;
        camaraY = -Math.max(0, Math.min(ALTO_MUNDO - vistaAlto, objetivoY));
    }

    ctx.setTransform(dpr * ESCALA_MUNDO, 0, 0, dpr * ESCALA_MUNDO, dpr * camaraX, dpr * camaraY);

    ctx.drawImage(mapaBaseCanvas, 0, 0);

    const pulso = Math.sin(tiempo * 0.004);

    // Fuente curativa en Ciudad Alianza
    const gradFuente = ctx.createRadialGradient(130, 220, 4, 130, 220, 36 + pulso * 4);
    gradFuente.addColorStop(0, 'rgba(102, 252, 241, 0.58)');
    gradFuente.addColorStop(1, 'rgba(102, 252, 241, 0)');
    ctx.fillStyle = gradFuente;
    ctx.beginPath(); ctx.arc(130, 220, 40, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#94a3b8'; ctx.fillRect(116, 208, 28, 24);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(120, 212, 20, 16);
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(126, 214 + Math.round(pulso * 2), 8, 6);

    // Antorchas en Territorio Belicista
    const antorchas = [[286, 175], [286, 260], [400, 140], [400, 300]];
    antorchas.forEach(([tx, ty], i) => {
        const flama = Math.sin(tiempo * 0.012 + i) * 3;
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, 28 + flama);
        g.addColorStop(0, 'rgba(255, 160, 40, 0.58)');
        g.addColorStop(1, 'rgba(255, 100, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(tx, ty, 30, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#5c3a21'; ctx.fillRect(tx - 2, ty, 4, 10);
        ctx.fillStyle = '#ff6b00'; ctx.fillRect(tx - 3, ty - 5, 6, 6);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(tx - 1, ty - 4, 3, 4);
    });

    // Portal en Zona de Caos
    const gPortal = ctx.createRadialGradient(735, 220, 6, 735, 220, 44 + pulso * 6);
    gPortal.addColorStop(0, 'rgba(180, 40, 255, 0.88)');
    gPortal.addColorStop(0.5, 'rgba(255, 0, 85, 0.42)');
    gPortal.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gPortal;
    ctx.beginPath(); ctx.arc(735, 220, 50, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0aaff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(735, 220, 14, 24, 0, 0, Math.PI * 2); ctx.stroke();

    // Interacciones y dibujo de entidades ordenados por su coordenada Y
    objetivoCercano = null;
    npcCercano = null;
    let distanciaNPC = Infinity;
    GUIAS_MUNDO.forEach(guia => {
        const distancia = yo ? Math.hypot(yo.x - guia.x, yo.y - guia.y) : Infinity;
        if (distancia <= 135 && distancia < distanciaNPC) {
            npcCercano = guia;
            distanciaNPC = distancia;
        }
    });

    const entidadesOrdenadas = [
        ...GUIAS_MUNDO.map(guia => ({ tipo: 'guia', y: guia.y, guia })),
        ...jugadoresRenderizados.map(jugador => ({ tipo: 'jugador', y: jugador.y, jugador }))
    ].sort((a, b) => a.y - b.y);
    let distRivalMin = 142.5;

    entidadesOrdenadas.forEach(entidad => {
        if (entidad.tipo === 'guia') {
            const guia = entidad.guia;
            const x = guia.x / ESCALA_MUNDO;
            const y = guia.y / ESCALA_MUNDO;
            const distancia = yo ? Math.hypot(yo.x - guia.x, yo.y - guia.y) : Infinity;

            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath(); ctx.ellipse(x, y + 15, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#202638';
            ctx.fillRect(x - 9, y - 9, 18, 23);
            ctx.fillStyle = guia.color;
            ctx.fillRect(x - 8, y - 8, 16, 11);
            ctx.fillStyle = '#f1c7a5';
            ctx.fillRect(x - 5, y - 18, 10, 10);
            ctx.fillStyle = '#22202d';
            ctx.fillRect(x - 6, y - 20, 12, 4);
            ctx.fillStyle = '#fff';
            ctx.font = '6px "Press Start 2P"';
            ctx.textAlign = 'center';
            ctx.fillText(guia.nombre, x, y - 25);
            if (distancia <= 135) {
                ctx.strokeStyle = guia === npcCercano ? '#ffd700' : 'rgba(255, 215, 0, 0.55)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(x, y, 22 + pulso * 2, 0, Math.PI * 2); ctx.stroke();
            }
            return;
        }

        const p = entidad.jugador;
        const prev = posAnteriores[p.id] || { x: p.x, y: p.y };
        const moviendo = Math.hypot(p.x - prev.x, p.y - prev.y) > 0.5;
        posAnteriores[p.id] = { x: p.x, y: p.y };
        const bob = moviendo ? Math.abs(Math.sin(tiempo * 0.02)) * 4 : Math.sin(tiempo * 0.005) * 1.2;
        const x = p.x / ESCALA_MUNDO;
        const y = p.y / ESCALA_MUNDO;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(x, y + 16, 13, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = p.faccion === 'ALIANZA' ? 'rgba(76, 201, 240, 0.85)' : 'rgba(255, 77, 109, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 15, 16, 6, 0, 0, Math.PI * 2);
        ctx.stroke();

        const img = obtenerSpriteImagen(p);
        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, x - 18, y - 38 - bob, 36, 48);
        } else {
            ctx.fillStyle = p.color || '#66fcf1';
            ctx.fillRect(x - 10, y - 12, 20, 28);
        }

        const hpPct = Math.max(0, p.hp / p.hpMax);
        ctx.fillStyle = '#000';
        ctx.fillRect(x - 16, y - 42 - bob, 32, 4);
        ctx.fillStyle = hpPct <= 0.25 ? '#ff3333' : (hpPct <= 0.55 ? '#ffd700' : '#00ff66');
        ctx.fillRect(x - 15, y - 41 - bob, Math.round(30 * hpPct), 2);

        ctx.font = '8px "Press Start 2P"';
        ctx.textAlign = 'center';
        const etiqueta = `${p.enCombate ? '⚔️ ' : ''}${p.nombre}`;
        ctx.fillStyle = '#000';
        ctx.fillText(etiqueta, x + 1, y - 48 - bob);
        ctx.fillStyle = p.id === socket.id ? '#ffd700' : '#ffffff';
        ctx.fillText(etiqueta, x, y - 49 - bob);

        if (yo && p.id !== yo.id && !yo.enCombate && !p.enCombate && yo.zonaId !== 1 && p.zonaId !== 1) {
            const esValido = (yo.zonaId === 3) || (yo.zonaId === 2 && yo.faccion !== p.faccion);
            const dist = Math.hypot(yo.x - p.x, yo.y - p.y);
            if (esValido && dist <= distRivalMin) {
                distRivalMin = dist;
                objetivoCercano = p;
                ctx.strokeStyle = '#ff3333';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(x, y, 26 + pulso * 3, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    });

    // Partículas ambientales
    particulas.forEach(pt => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.y < 36) { pt.y = ALTO_MUNDO_LOGICO - 5; pt.x = Math.random() * ANCHO_MUNDO_LOGICO; }
        if (pt.x < 0) pt.x = ANCHO_MUNDO_LOGICO;
        if (pt.x > ANCHO_MUNDO_LOGICO) pt.x = 0;

        if (pt.x < ZONE_BOUNDARIES_LOGICAL[0]) ctx.fillStyle = 'rgba(150, 255, 180, 0.65)';
        else if (pt.x < ZONE_BOUNDARIES_LOGICAL[1]) ctx.fillStyle = 'rgba(255, 170, 60, 0.6)';
        else ctx.fillStyle = 'rgba(220, 80, 255, 0.7)';
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    });

    // Etiquetas de zona
    const etiquetasZona = [
        { txt: 'CIUDAD ALIANZA', x: ZONE_BOUNDARIES_LOGICAL[0] / 2, col: '#00ff88' },
        { txt: 'TERRITORIO BELICISTA', x: (ZONE_BOUNDARIES_LOGICAL[0] + ZONE_BOUNDARIES_LOGICAL[1]) / 2, col: '#ffd700' },
        { txt: 'ZONA DE CAOS (PVP)', x: (ANCHO_MUNDO_LOGICO + ZONE_BOUNDARIES_LOGICAL[1]) / 2, col: '#ff4d6d' }
    ];
    ctx.font = '9px "Press Start 2P"';
    ctx.textAlign = 'center';
    etiquetasZona.forEach(z => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
        ctx.fillRect(z.x - 105, 8, 210, 20);
        ctx.fillStyle = z.col;
        ctx.fillText(z.txt, z.x, 22);
    });

    // HUD de pantalla (sin scroll de cámara)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dibujarMinimapa(yo, jugadoresRenderizados);

    if (yo) {
        if (yo.zonaId === 2 || yo.zonaId === 3) {
            zonasVisitadas.add(yo.zonaId);
            if (zonasVisitadas.has(2) && zonasVisitadas.has(3)) completarObjetivo('zonas');
        }
        document.getElementById('hud-identidad').textContent = `${yo.icono} ${yo.nombre} (${yo.rolNombre})`;
        document.getElementById('hud-faccion').textContent = yo.faccion;
        const nombresZona = { 1: '🏰 CIUDAD ALIANZA (SEGURA)', 2: '⚔️ TERRITORIO BELICISTA', 3: '💀 ZONA DE CAOS (PVP LIBRE)' };
        document.getElementById('hud-zona').textContent = nombresZona[yo.zonaId];
        document.getElementById('hud-hp').textContent = `HP: ${yo.hp}/${yo.hpMax}`;
        document.getElementById('hud-puntos').textContent = `⭐ ${yo.puntos || 0} pts`;
        document.getElementById('hud-online').textContent = `👥 ${jugadoresEnMapa.length}`;

        document.getElementById('btn-descansar').classList.toggle('oculto', yo.zonaId !== 1);
        const btnHablar = document.getElementById('btn-hablar');
        if (npcCercano && !yo.enCombate) {
            btnHablar.classList.remove('oculto');
            btnHablar.textContent = `💬 HABLAR CON ${npcCercano.nombre.split(' · ')[0]} (Q)`;
        } else {
            btnHablar.classList.add('oculto');
        }
        const btnRetar = document.getElementById('btn-retar');
        if (objetivoCercano && !yo.enCombate) {
            btnRetar.classList.remove('oculto');
            btnRetar.textContent = `⚔️ RETAR A ${objetivoCercano.nombre} (E)`;
        } else {
            btnRetar.classList.add('oculto');
        }
    }

    requestAnimationFrame(dibujarMapa);
}
requestAnimationFrame(dibujarMapa);

socket.on('estadoMundo', (lista) => {
    jugadoresEnMapa = lista;
    snapshotsMundo.push({ recibidoEn: performance.now(), jugadores: lista });
    if (snapshotsMundo.length > 6) snapshotsMundo.shift();
});

socket.on('estadoTienda', (estado) => {
    renderizarTienda(estado);
    completarObjetivo('tienda');
});
socket.on('errorTienda', (mensaje) => {
    document.getElementById('tienda-mensaje').textContent = mensaje;
});
socket.on('actualizarPuntos', (puntos) => {
    const yo = jugadoresEnMapa.find(j => j.id === socket.id);
    if (yo) yo.puntos = puntos;
    document.getElementById('tienda-puntos').textContent = `⭐ Puntos: ${puntos}`;
});

function agregarMensajeChat(mensaje) {
    const contenedor = document.getElementById('chat-mensajes');
    const linea = document.createElement('div');
    linea.className = `chat-linea${mensaje.canal === 'combate' ? ' chat-linea-combate' : ''}`;
    const autor = document.createElement('strong');
    autor.textContent = mensaje.autor;
    const hora = document.createElement('small');
    hora.textContent = new Date(mensaje.hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const texto = document.createElement('span');
    texto.textContent = ` ${mensaje.texto}`;
    linea.append(autor, hora, document.createElement('br'), texto);
    contenedor.appendChild(linea);
    while (contenedor.children.length > 60) contenedor.firstElementChild.remove();
    contenedor.scrollTop = contenedor.scrollHeight;
}

socket.on('mensajeChat', agregarMensajeChat);
socket.on('errorChat', (mensaje) => {
    if (!chatError) return;
    chatError.textContent = mensaje;
    setTimeout(() => {
        if (chatError.textContent === mensaje) chatError.textContent = '';
    }, 3500);
});

socket.on('connect', () => {
    if (socketStatus) {
        socketStatus.textContent = 'En línea';
        socketStatus.classList.remove('socket-status-offline');
    }
    if (chatError && chatError.textContent.startsWith('Conexión con el servidor')) chatError.textContent = '';
});
socket.on('disconnect', () => {
    if (socketStatus) {
        socketStatus.textContent = 'Reconectando…';
        socketStatus.classList.add('socket-status-offline');
    }
    if (chatError) chatError.textContent = 'Conexión con el servidor perdida. Reconectando…';
});
socket.on('connect_error', () => {
    if (socketStatus) {
        socketStatus.textContent = 'Sin conexión';
        socketStatus.classList.add('socket-status-offline');
    }
    if (chatError) chatError.textContent = 'No se pudo conectar al servidor. Revisa la conexión Socket.IO.';
});

// ================= COMBATE POR TURNOS =================
const pregTimer = document.getElementById('preg-timer');
const escenarioBox = document.getElementById('escenario-box');
const escenarioNombre = document.getElementById('escenario-nombre');
const textoFlotante = document.getElementById('texto-flotante');
const globoReaccion = document.getElementById('globo-reaccion');
const vfxAnimaciones = document.getElementById('vfx-animaciones');
const menuComandos = document.getElementById('menu-comandos');
const submenuComandos = document.getElementById('submenu-comandos');
const tituloSubmenu = document.getElementById('titulo-submenu');
const gridSubmenu = document.getElementById('grid-submenu');
let timeoutReaccion = null;

function claseDificultad(dif) {
    if (dif === 'facil') return 'tag-facil';
    if (dif === 'dificil') return 'tag-dificil';
    return 'tag-medio';
}

window.abrirSubmenu = (categoria) => {
    if (!miMenu || !miMenu[categoria]) return;
    const titulos = { ataque: '⚔️ ATACAR', apoyo: '💚 CURAR / PROTEGER', debuff: '🌀 DEBUFF' };
    tituloSubmenu.textContent = titulos[categoria];
    gridSubmenu.innerHTML = '';

    miMenu[categoria].forEach((op, idx) => {
        const btn = document.createElement('button');
        btn.className = 'dq-cmd';
        let etiqueta = op.libre
            ? `<span class="tag-libre">LIBRE</span>`
            : `<span class="${claseDificultad(op.dificultad)}">${op.esBuffDebuff ? '30s · ' : ''}${op.dificultad.toUpperCase()}</span>`;
        btn.innerHTML = `▶ ${op.nombre} ${etiqueta}`;
        btn.onclick = () => {
            submenuComandos.classList.add('oculto');
            socket.emit('ejecutarOpcion', { categoria, indice: idx });
        };
        gridSubmenu.appendChild(btn);
    });

    menuComandos.classList.add('oculto');
    submenuComandos.classList.remove('oculto');
};

window.volverMenuPrincipal = () => {
    submenuComandos.classList.add('oculto');
    menuComandos.classList.remove('oculto');
};

window.responderPasiva = (aceptar) => {
    document.getElementById('panel-pasiva').classList.add('oculto');
    socket.emit('decisionPasiva', aceptar);
};

window.enviarReaccion = (texto) => socket.emit('reaccion', texto);

function reproducirEfecto(efecto) {
    if (!efecto) return;
    textoFlotante.className = 'texto-flotante';
    void textoFlotante.offsetWidth;
    textoFlotante.textContent = efecto.texto;
    textoFlotante.classList.add(`flotante-${efecto.tipo}`);

    const efectosVisuales = {
        'ataque-fisico': { icono: '⚔️', visual: 'vfx-corte', panel: 'vfx-panel-golpe', arena: 'anim-hit' },
        'ataque-magico': { icono: '✴️', visual: 'vfx-magia', panel: 'vfx-panel-golpe', arena: 'anim-magico' },
        perforacion: { icono: '➤', visual: 'vfx-perforacion', panel: 'vfx-panel-golpe', arena: 'anim-hit' },
        'robo-vida': {
            icono: '🩸',
            visual: 'vfx-robo-vida',
            panel: 'vfx-panel-golpe',
            actorPanel: 'vfx-panel-curacion',
            arena: 'anim-debuff'
        },
        'buff-ataque': { icono: '⚡', visual: 'vfx-buff-ataque', panel: 'vfx-panel-buff', arena: 'anim-buff' },
        'buff-defensa': { icono: '🛡️', visual: 'vfx-escudo', panel: 'vfx-panel-escudo', arena: 'anim-buff' },
        curacion: { icono: '✚', visual: 'vfx-curacion', panel: 'vfx-panel-curacion', arena: 'anim-cura' },
        'curacion-defensa': { icono: '💚', visual: 'vfx-curacion-escudo', panel: 'vfx-panel-curacion', arena: 'anim-cura' },
        'curacion-ataque': { icono: '✨', visual: 'vfx-curacion-buff', panel: 'vfx-panel-buff', arena: 'anim-cura' },
        'debuff-ataque': { icono: '🌀', visual: 'vfx-debuff-ataque', panel: 'vfx-panel-debuff', arena: 'anim-debuff' },
        'debuff-defensa': { icono: '🔻', visual: 'vfx-debuff-defensa', panel: 'vfx-panel-debuff', arena: 'anim-debuff' },
        vulnerabilidad: { icono: '🎯', visual: 'vfx-vulnerabilidad', panel: 'vfx-panel-debuff', arena: 'anim-debuff' },
        veneno: { icono: '☠️', visual: 'vfx-veneno', panel: 'vfx-panel-veneno', arena: 'anim-debuff' },
        purga: { icono: '🌟', visual: 'vfx-purga', panel: 'vfx-panel-purga', arena: 'anim-purga' },
        contraataque: { icono: '⚡', visual: 'vfx-contraataque', panel: 'vfx-panel-golpe', arena: 'anim-hit' },
        'contraataque-cargado': { icono: '⚡', visual: 'vfx-carga', panel: 'vfx-panel-buff', arena: 'anim-buff' },
        fallo: { icono: '✖', visual: 'vfx-fallo', panel: 'vfx-panel-fallo', arena: 'anim-fallo' },
        pasiva: { icono: '★', visual: 'vfx-pasiva', panel: 'vfx-panel-buff', arena: 'anim-buff' }
    };
    const animacionPorTipo = {
        ataque: 'ataque-fisico',
        cura: 'curacion',
        buff: 'pasiva',
        debuff: 'debuff-ataque',
        fallo: 'fallo'
    };
    const visual = efectosVisuales[efecto.animacion]
        || efectosVisuales[animacionPorTipo[efecto.tipo]]
        || efectosVisuales.fallo;
    const clasesArena = [
        'anim-hit', 'anim-cura', 'anim-buff', 'anim-debuff', 'anim-magico', 'anim-fallo', 'anim-purga'
    ];
    escenarioBox.classList.remove(...clasesArena);
    void escenarioBox.offsetWidth;
    escenarioBox.classList.add(visual.arena);
    setTimeout(() => escenarioBox.classList.remove(visual.arena), 900);

    const indiceObjetivo = idsCombatientes.indexOf(efecto.objetivoId || efecto.actorId);
    if (indiceObjetivo >= 0) {
        const panel = document.getElementById(`box-j${indiceObjetivo + 1}`);
        const clasesPanel = [
            'vfx-panel-golpe', 'vfx-panel-curacion', 'vfx-panel-buff', 'vfx-panel-escudo',
            'vfx-panel-debuff', 'vfx-panel-veneno', 'vfx-panel-purga', 'vfx-panel-fallo'
        ];
        panel.classList.remove(...clasesPanel);
        void panel.offsetWidth;
        panel.classList.add(visual.panel);
        setTimeout(() => panel.classList.remove(visual.panel), 900);
    }
    if (visual.actorPanel && efecto.actorId !== efecto.objetivoId) {
        const indiceActor = idsCombatientes.indexOf(efecto.actorId);
        if (indiceActor >= 0) {
            const panelActor = document.getElementById(`box-j${indiceActor + 1}`);
            panelActor.classList.remove(visual.actorPanel);
            void panelActor.offsetWidth;
            panelActor.classList.add(visual.actorPanel);
            setTimeout(() => panelActor.classList.remove(visual.actorPanel), 900);
        }
    }

    const iconoAnimado = document.createElement('span');
    iconoAnimado.className = `vfx-visual ${visual.visual}`;
    iconoAnimado.textContent = visual.icono;
    vfxAnimaciones.appendChild(iconoAnimado);
    iconoAnimado.addEventListener('animationend', () => iconoAnimado.remove(), { once: true });
    setTimeout(() => iconoAnimado.remove(), 1500);
}

function crearTag(texto, claseExtra) {
    const span = document.createElement('span');
    span.className = `mini-tag ${claseExtra}`;
    span.textContent = texto;
    return span;
}

function renderizarEstadosCombate(jugadores, turnoDe) {
    idsCombatientes = jugadores.map(jugador => jugador.id);
    jugadores.forEach((j, idx) => {
        const n = idx + 1;
        const esYo = j.id === socket.id;
        document.getElementById(`titulo-j${n}`).textContent = `${j.icono} ${j.nombre}${esYo ? ' (TÚ)' : ''}`;
        document.getElementById(`hp-j${n}`).textContent = `${j.hp}/${j.hpMax}`;

        const pct = (j.hp / j.hpMax) * 100;
        const bar = document.getElementById(`bar-j${n}`);
        bar.style.width = `${pct}%`;
        bar.style.background = pct <= 25 ? '#ff3333' : (pct <= 55 ? '#ffd700' : '#00ff66');

        const contraPct = j.contraataque || 0;
        document.getElementById(`contra-txt-j${n}`).textContent = `${contraPct}%`;
        document.getElementById(`contra-bar-j${n}`).style.width = `${contraPct}%`;

        document.getElementById(`stats-j${n}`).textContent =
            `AF:${j.stats.atkFis} AM:${j.stats.atkMag} DF:${j.stats.defFis} DM:${j.stats.defMag}`;
        document.getElementById(`box-j${n}`).classList.toggle('turno-activo', j.id === turnoDe);

        const tags = document.getElementById(`tags-j${n}`);
        tags.replaceChildren();
        if (j.despertarTurnos > 0) tags.appendChild(crearTag(`🔥DESPERTAR(${j.despertarTurnos})`, 'tag-despertar'));
        if (j.tienePasiva && j.pasivaInfo) tags.appendChild(crearTag(`★ ${j.pasivaInfo.nombre}`, 'tag-pasiva'));
        if (j.pasivaTienda) tags.appendChild(crearTag(`🛒 ${j.pasivaTienda.replace(/_/g, ' ').toUpperCase()}`, 'tag-pasiva'));
        if (j.buffAtk) tags.appendChild(crearTag('ATK+40%', 'tag-buff'));
        if (j.sobrevoltaje) tags.appendChild(crearTag('⚡+20%', 'tag-buff'));
        if (j.escudoCuantico) tags.appendChild(crearTag('🔷CUÁNTICO', 'tag-buff'));
        if (j.buffDefTurnos > 0) tags.appendChild(crearTag(`DEF+40%(${j.buffDefTurnos})`, 'tag-buff'));
        if (j.debuffAtkTurnos > 0) tags.appendChild(crearTag(`ATK-35%(${j.debuffAtkTurnos})`, 'tag-debuff'));
        if (j.throttlingTurnos > 0) tags.appendChild(crearTag(`🌡️THROT(${j.throttlingTurnos})`, 'tag-debuff'));
        if (j.debuffDefTurnos > 0) tags.appendChild(crearTag(`DEF-40%(${j.debuffDefTurnos})`, 'tag-debuff'));
        if (j.debuffVulnTurnos > 0) tags.appendChild(crearTag(`VULN(${j.debuffVulnTurnos})`, 'tag-debuff'));
        if (j.corrupcionTurnos > 0) tags.appendChild(crearTag(`👾CORR(${j.corrupcionTurnos})`, 'tag-debuff'));
        if (j.venenoTurnos > 0) tags.appendChild(crearTag(`☠️(${j.venenoTurnos})`, 'tag-debuff'));
        if (j.debuffRolTurnos > 0) tags.appendChild(crearTag(`DEBUFF(${j.debuffRolTurnos})`, 'tag-debuff'));

        if (!esYo) {
            document.getElementById('sprite-rival').innerHTML = generarSpriteSVG(j.rama, j.color, j.color2);
            document.getElementById('nombre-rival').textContent = `${j.nombre} · ${j.rolNombre.toUpperCase()}`;
        } else {
            miMenu = j.menu;
        }
    });
}

socket.on('estadoCombate', (datos) => {
    espectandoCombate = !datos.jugadores.some(jugador => jugador.id === socket.id);
    mostrarPantalla('combate');
    document.getElementById('estado-espectador').classList.toggle('oculto', !espectandoCombate);
    document.getElementById('btn-salir-espectador').classList.toggle('oculto', !espectandoCombate);
    document.querySelector('.btn-retirarse').classList.toggle('oculto', espectandoCombate);
    if (espectandoCombate) {
        document.getElementById('chat-canal').value = 'combate';
        document.getElementById('chat-panel').classList.remove('oculto');
    }
    if (datos.escenario) {
        escenarioBox.classList.remove('bg-bosque', 'bg-castillo', 'bg-volcan', 'bg-mazmorra');
        escenarioBox.classList.add(datos.escenario.id);
        escenarioNombre.textContent = datos.escenario.nombre;
    }
    renderizarEstadosCombate(datos.jugadores, datos.turnoDe);
    document.getElementById('timer-fase').textContent = espectandoCombate
        ? 'Modo espectador'
        : (datos.turnoDe === socket.id ? 'Tu turno' : 'Turno rival');
    if (datos.log) document.getElementById('log-dq').textContent = datos.log;

    document.getElementById('panel-pregunta').classList.add('oculto');
    submenuComandos.classList.add('oculto');
    pregTimer.classList.add('oculto');

    if (espectandoCombate) {
        menuComandos.classList.add('oculto');
        document.getElementById('panel-pasiva').classList.add('oculto');
        document.getElementById('panel-pregunta').classList.add('oculto');
    } else if (datos.estado === 'eligiendo' && datos.turnoDe === socket.id) {
        menuComandos.classList.remove('oculto');
        document.getElementById('panel-pasiva').classList.add('oculto');
    } else if (datos.estado !== 'evento_pasiva') {
        menuComandos.classList.add('oculto');
        document.getElementById('panel-pasiva').classList.add('oculto');
    }
});

socket.on('eventoPasiva', (info) => {
    if (espectandoCombate) return;
    menuComandos.classList.add('oculto');
    submenuComandos.classList.add('oculto');
    document.getElementById('panel-pasiva').classList.remove('oculto');
    document.getElementById('desc-pasiva').textContent =
        `Si aciertas en 30s ganas [${info.pasiva.nombre}: ${info.pasiva.desc}]. Si fallas sufres [${info.debuff.nombre}].`;
});

socket.on('mostrarPregunta', (datos) => {
    if (espectandoCombate) return;
    document.getElementById('panel-pregunta').classList.remove('oculto');
    document.getElementById('preg-titulo').textContent = datos.titulo;
    document.getElementById('preg-dif').textContent = datos.dificultad;
    document.getElementById('preg-texto').textContent = datos.pregunta;

    if (datos.conTiempo) {
        pregTimer.classList.remove('oculto');
        pregTimer.textContent = '⏱️ 30s';
    } else {
        pregTimer.classList.add('oculto');
    }

    const cont = document.getElementById('preg-opciones');
    cont.innerHTML = '';
    datos.opciones.forEach((op, idx) => {
        const btn = document.createElement('button');
        btn.className = 'btn-opcion';
        btn.textContent = `${idx + 1}. ${op}`;
        btn.onclick = () => {
            document.querySelectorAll('.btn-opcion').forEach(b => { b.disabled = true; });
            socket.emit('responder', idx);
        };
        cont.appendChild(btn);
    });
});

socket.on('faseTimer', (datos) => {
    if (!datos) {
        document.getElementById('timer-fase').textContent = 'Resolviendo turno...';
        document.getElementById('timer-turno').textContent = '—';
        return;
    }
    const fases = { accion: 'Elegir acción', pregunta: 'Responder pregunta', contraataque: 'Contraataque', oraculo: 'Decidir pasiva' };
    const propio = datos.jugadorId === socket.id;
    document.getElementById('timer-fase').textContent = espectandoCombate
        ? `Espectando · ${fases[datos.tipo] || 'Combate'}`
        : `${propio ? 'Tu turno' : 'Turno rival'} · ${fases[datos.tipo] || 'Combate'}`;
});
socket.on('tickTiempo', (seg) => {
    pregTimer.textContent = `⏱️ ${seg}s`;
    document.getElementById('timer-turno').textContent = `${seg}s`;
    document.getElementById('timer-turno').classList.toggle('timer-urgente', seg <= 10);
});
socket.on('tickInactividad', (datos) => {
    const contador = document.getElementById('timer-inactividad');
    const jugador = espectandoCombate ? (datos.nombre || '—') : (datos.jugadorId === socket.id ? 'Tú' : (datos.nombre || '—'));
    document.getElementById('timer-inactivo-jugador').textContent = jugador;
    contador.textContent = `${datos.segundos}s`;
    contador.classList.toggle('timer-urgente', datos.segundos <= 20);
});
socket.on('oponenteOcupado', (msg) => { document.getElementById('log-dq').textContent = msg; });
socket.on('efectoVisual', reproducirEfecto);

socket.on('mostrarReaccion', (datos) => {
    globoReaccion.textContent = `${datos.autor}: ${datos.texto}`;
    globoReaccion.classList.remove('oculto');
    clearTimeout(timeoutReaccion);
    timeoutReaccion = setTimeout(() => globoReaccion.classList.add('oculto'), 3000);
});

socket.on('resultadoAccion', (datos) => {
    document.getElementById('panel-pregunta').classList.add('oculto');
    menuComandos.classList.add('oculto');
    submenuComandos.classList.add('oculto');
    pregTimer.classList.add('oculto');
    renderizarEstadosCombate(datos.jugadores, null);
    reproducirEfecto(datos.efecto);

    let texto = datos.log;
    if (datos.explicacion) texto += ` | 💡 ${datos.explicacion}`;
    document.getElementById('log-dq').textContent = texto;
});

socket.on('finDuelo', (datos) => {
    document.getElementById('timer-fase').textContent = 'Combate finalizado';
    document.getElementById('timer-turno').textContent = '—';
    document.getElementById('timer-inactivo-jugador').textContent = '—';
    document.getElementById('timer-inactividad').textContent = '—';
    document.getElementById('log-dq').textContent =
        `🏆 ¡${datos.ganador} (${datos.rol}) GANA EL DUELO! ${datos.motivo || ''} Volviendo al mapa...`;
});