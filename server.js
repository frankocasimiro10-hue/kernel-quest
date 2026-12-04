const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const { ROLES } = require('./roles');
const { WORLD } = require('./shared/constants');
const Physics = require('./shared/physics');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/shared', express.static(path.join(__dirname, 'shared')));
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = process.env.PORT || 3000;
const DB_NAME = process.env.DB_NAME || 'kernel_quest';

const ESCENARIOS = [
    { id: 'bg-bosque', nombre: '🌲 BOSQUE BINARIO' },
    { id: 'bg-castillo', nombre: '🏰 CASTILLO DEL KERNEL' },
    { id: 'bg-volcan', nombre: '🌋 VOLCÁN OVERCLOCK' },
    { id: 'bg-mazmorra', nombre: '💀 MAZMORRA ROOT' }
];

const CARGA_CONTRAATAQUE = { facil: 3, medio: 8, dificil: 15 };
const DURACION_TURNO_SEGUNDOS = 30;
const DURACION_INACTIVIDAD_SEGUNDOS = 90;
const COSTO_CURACION = 10;
const RECOMPENSA_VICTORIA = 25;

const PASIVAS_TIENDA = {
    filo_kernel: {
        nombre: 'Filo del Kernel',
        descripcion: '+10% de daño infligido durante el combate.',
        costo: 50
    },
    muro_firewall: {
        nombre: 'Muro Firewall',
        descripcion: 'Reduce en 8% el daño recibido.',
        costo: 50
    },
    cache_cron: {
        nombre: 'Caché Cron',
        descripcion: 'Recupera 4 HP al inicio de cada turno propio.',
        costo: 75
    }
};
const esPasivaTiendaValida = (id) => Object.prototype.hasOwnProperty.call(PASIVAS_TIENDA, id);

// Banco de respaldo local (30 preguntas: 10 Fácil, 10 Medio, 10 Difícil)
const PREGUNTAS_RESPALDO = {
    facil: [
        { pregunta: "¿Qué comando lista los archivos y carpetas del directorio actual en Linux?", opciones: ["cd", "ls", "pwd", "mkdir"], correcta: 1, explicacion: "'ls' lista el contenido del directorio." },
        { pregunta: "¿Qué comando muestra la ruta completa del directorio actual?", opciones: ["pwd", "whoami", "echo", "dir"], correcta: 0, explicacion: "'pwd' significa Print Working Directory." },
        { pregunta: "¿Qué comando se usa en Debian para actualizar la lista de paquetes?", opciones: ["apt upgrade", "apt update", "apt install", "apt clean"], correcta: 1, explicacion: "'apt update' sincroniza el índice de paquetes." },
        { pregunta: "¿Cuál es el usuario administrador con privilegios totales en Linux?", opciones: ["admin", "system", "root", "sudoer"], correcta: 2, explicacion: "'root' es el superusuario del sistema." },
        { pregunta: "¿Qué comando se usa para crear un nuevo directorio en Linux?", opciones: ["touch", "mkdir", "rm", "cp"], correcta: 1, explicacion: "'mkdir' crea carpetas nuevas." },
        { pregunta: "¿Qué comando muestra el contenido de un archivo de texto en la terminal?", opciones: ["cat", "mv", "cd", "ping"], correcta: 0, explicacion: "'cat' muestra el contenido de archivos en pantalla." },
        { pregunta: "¿Qué comando cambia de directorio en la terminal de Linux?", opciones: ["ls", "cd", "chmod", "ps"], correcta: 1, explicacion: "'cd' significa Change Directory." },
        { pregunta: "¿Qué comando elimina un archivo en Linux?", opciones: ["del", "erase", "rm", "rmdir"], correcta: 2, explicacion: "'rm' elimina archivos; con -r elimina carpetas." },
        { pregunta: "¿Qué comando limpia la pantalla de la terminal?", opciones: ["clean", "clear", "cls", "resetall"], correcta: 1, explicacion: "'clear' limpia el texto visible en la terminal." },
        { pregunta: "¿Qué comando muestra el nombre del usuario actual en sesión?", opciones: ["whoami", "hostname", "uname", "id -g"], correcta: 0, explicacion: "'whoami' imprime el usuario efectivo actual." }
    ],
    medio: [
        { pregunta: "¿Qué directorio almacena los archivos de configuración del sistema en Linux?", opciones: ["/bin", "/var", "/etc", "/tmp"], correcta: 2, explicacion: "/etc contiene los archivos de configuración del sistema." },
        { pregunta: "¿Qué comando muestra los procesos activos y uso de CPU en tiempo real?", opciones: ["top", "df -h", "ls -la", "chmod"], correcta: 0, explicacion: "'top' monitorea procesos y recursos en tiempo real." },
        { pregunta: "¿Qué permiso otorga rwx al dueño y solo lectura (r--) a grupo y otros?", opciones: ["chmod 777", "chmod 755", "chmod 744", "chmod 644"], correcta: 2, explicacion: "7 (rwx) dueño, 4 (r--) grupo, 4 (r--) otros." },
        { pregunta: "¿Cuál es la función principal del Kernel en un Sistema Operativo?", opciones: ["Compilar programas en C", "Gestionar el hardware y servir de puente con el software", "Navegar por internet", "Crear documentos de texto"], correcta: 1, explicacion: "El Kernel administra CPU, memoria y dispositivos E/S." },
        { pregunta: "¿Qué comando muestra el espacio libre y usado en los discos montados?", opciones: ["du -a", "df -h", "free -m", "lsblk -f"], correcta: 1, explicacion: "'df -h' muestra el espacio en disco en formato legible." },
        { pregunta: "¿Qué comando muestra la memoria RAM y Swap disponible?", opciones: ["free -h", "top -m", "meminfo", "ram -s"], correcta: 0, explicacion: "'free -h' muestra RAM y Swap." },
        { pregunta: "¿Qué gestor de paquetes de bajo nivel utiliza Debian para archivos .deb?", opciones: ["rpm", "pacman", "dpkg", "yum"], correcta: 2, explicacion: "'dpkg' gestiona paquetes .deb." },
        { pregunta: "¿Qué comando busca una palabra dentro de un archivo de texto?", opciones: ["find", "grep", "locate", "which"], correcta: 1, explicacion: "'grep' busca patrones de texto dentro de archivos." },
        { pregunta: "¿En qué directorio se guardan los logs del sistema en Debian?", opciones: ["/etc/logs", "/var/log", "/usr/log", "/home/logs"], correcta: 1, explicacion: "/var/log almacena los registros del sistema." },
        { pregunta: "¿Qué comando moderno muestra las interfaces y direcciones IP en Debian?", opciones: ["ip a", "netstat -i", "ping -a", "route -n"], correcta: 0, explicacion: "'ip a' muestra las interfaces y direcciones IP." }
    ],
    dificil: [
        { pregunta: "¿Qué es un 'Deadlock' (interbloqueo) en sistemas operativos?", opciones: ["Fallo eléctrico", "Dos o más procesos bloqueados esperando recursos mutuos", "Caché vacía", "Error de sintaxis en Bash"], correcta: 1, explicacion: "Los procesos quedan detenidos esperando recursos que retiene el otro." },
        { pregunta: "¿Qué algoritmo de planificación usa un 'quantum' de tiempo fijo circular?", opciones: ["FCFS", "SJF", "Round Robin", "Prioridad Estricta"], correcta: 2, explicacion: "Round Robin reparte CPU en intervalos iguales (quantums)." },
        { pregunta: "¿Qué diferencia clave tienen los Hilos (Threads) frente a los Procesos?", opciones: ["Comparten el mismo espacio de memoria del proceso padre", "No usan CPU", "Solo hay uno por proceso", "Usan más RAM que un proceso"], correcta: 0, explicacion: "Los hilos comparten código, datos y archivos del proceso padre." },
        { pregunta: "¿Qué señal envía 'kill -9 PID' a un proceso en Linux?", opciones: ["SIGTERM", "SIGKILL (terminación forzada inmediata)", "SIGSTOP", "SIGHUP"], correcta: 1, explicacion: "La señal 9 es SIGKILL y termina el proceso inmediatamente." },
        { pregunta: "¿Qué es una 'Condición de Carrera' (Race Condition)?", opciones: ["Benchmark de CPU", "Resultado dependiente del orden no controlado de hilos", "Ataque DDoS", "Carga de GRUB"], correcta: 1, explicacion: "Ocurre cuando hilos acceden a datos compartidos sin sincronización." },
        { pregunta: "¿Qué mecanismo de sincronización usa un contador para controlar recursos?", opciones: ["Pipe", "Semáforo", "Inodo", "Socket"], correcta: 1, explicacion: "Los semáforos coordinan acceso concurrente con wait/signal." },
        { pregunta: "¿Qué es la 'Paginación' en gestión de memoria?", opciones: ["Dividir memoria en bloques fijos llamados páginas y marcos", "Ordenar archivos", "Comprimir disco", "Ejecutar en segundo plano"], correcta: 0, explicacion: "La paginación evita fragmentación externa usando bloques fijos." },
        { pregunta: "¿Qué ocurre en un 'Page Fault' (Fallo de página)?", opciones: ["Se daña la RAM", "La página no está en RAM y el SO la trae del disco", "Se reinicia la red", "Se cierra la terminal"], correcta: 1, explicacion: "El SO carga la página faltante desde almacenamiento secundario." },
        { pregunta: "¿Qué comando gestiona servicios en Debian con systemd?", opciones: ["servicecfg", "systemctl", "initctl", "daemond"], correcta: 1, explicacion: "'systemctl' controla los servicios de systemd." },
        { pregunta: "¿Qué almacena un 'Inodo' (inode) en Linux (ext4)?", opciones: ["Solo el nombre del archivo", "Metadatos del archivo (permisos, dueño, tamaño, bloques)", "Historial Bash", "Contraseñas"], correcta: 1, explicacion: "El inodo guarda metadatos y punteros a bloques." }
    ]
};

let bancoPreguntas = {
    facil: [...PREGUNTAS_RESPALDO.facil],
    medio: [...PREGUNTAS_RESPALDO.medio],
    dificil: [...PREGUNTAS_RESPALDO.dificil]
};

const LETRA_A_INDICE = { A: 0, B: 1, C: 2, D: 3 };

async function cargarPreguntasDesdeBD() {
    try {
        const [filas] = await db.query(
            'SELECT enunciado, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, dificultad, categoria FROM preguntas'
        );
        if (!Array.isArray(filas) || filas.length === 0) return;

        const agrupadas = { facil: [], medio: [], dificil: [] };
        for (const row of filas) {
            const nivel = ['facil', 'medio', 'dificil'].includes(String(row.dificultad).toLowerCase())
                ? String(row.dificultad).toLowerCase()
                : 'facil';

            const idxCorrecta = typeof row.respuesta_correcta === 'number'
                ? row.respuesta_correcta
                : (LETRA_A_INDICE[String(row.respuesta_correcta || '').trim().toUpperCase()] ?? 0);

            agrupadas[nivel].push({
                pregunta: row.enunciado,
                opciones: [row.opcion_a, row.opcion_b, row.opcion_c, row.opcion_d],
                correcta: idxCorrecta,
                explicacion: `Categoría: ${row.categoria || 'Sistemas Operativos'}.`
            });
        }

        for (const nivel of ['facil', 'medio', 'dificil']) {
            if (agrupadas[nivel].length > 0) {
                bancoPreguntas[nivel] = agrupadas[nivel];
            }
        }
        console.log(`📚 Preguntas cargadas desde MariaDB: ${filas.length} registros.`);
    } catch (err) {
        console.warn('⚠️ Usando banco de preguntas de respaldo:', err.message);
    }
}

async function asegurarUsuarioEnBD(username) {
    await db.query(
        `INSERT INTO usuarios (username, password_hash, puntos, victorias, derrotas)
         VALUES (?, 'guest_session', 0, 0, 0)
         ON DUPLICATE KEY UPDATE username = username`,
        [username]
    );
    const [rows] = await db.query('SELECT id FROM usuarios WHERE username = ?', [username]);
    return rows[0] ? rows[0].id : null;
}

async function registrarResultadoCombateEnBD(ganador, perdedor, puntosGanados = 25) {
    try {
        const ganadorId = ganador ? await asegurarUsuarioEnBD(ganador.nombre) : null;
        const perdedorId = perdedor ? await asegurarUsuarioEnBD(perdedor.nombre) : null;

        if (ganadorId) {
            await db.query(
                'UPDATE usuarios SET puntos = puntos + ?, victorias = victorias + 1 WHERE id = ?',
                [puntosGanados, ganadorId]
            );
        }
        if (perdedorId) {
            await db.query(
                'UPDATE usuarios SET derrotas = derrotas + 1 WHERE id = ?',
                [perdedorId]
            );
        }
        if (ganadorId) {
            await db.query(
                'INSERT INTO combates (jugador1_id, jugador2_id, ganador_id, puntos_ganados) VALUES (?, ?, ?, ?)',
                [ganadorId, perdedorId, ganadorId, puntosGanados]
            );
            const ganadorSocket = io.sockets.sockets.get(ganador.id);
            if (ganadorSocket) {
                const [rows] = await db.query('SELECT puntos FROM usuarios WHERE id = ?', [ganadorId]);
                if (rows[0]) {
                    ganador.puntos = rows[0].puntos;
                    ganadorSocket.emit('actualizarPuntos', ganador.puntos);
                }
            }
        }
    } catch (err) {
        console.error('❌ Error al guardar resultado de combate en MariaDB:', err.message);
    }
}

app.get('/api/ranking', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, username, puntos, victorias, derrotas FROM usuarios ORDER BY puntos DESC, victorias DESC LIMIT 10'
        );
        const conectados = new Set(Object.values(jugadoresMundo).map(j => j.nombre.toLowerCase()));
        res.json(rows.map(row => ({ ...row, conectado: conectados.has(row.username.toLowerCase()) })));
    } catch (err) {
        res.status(500).json({ error: 'No se pudo obtener el ranking' });
    }
});

const jugadoresMundo = {};
const salasCombate = {};
let esquemaVerificado = false;

async function asegurarEsquemaTienda() {
    if (esquemaVerificado) return;
    try {
        const [tablas] = await db.query(
            `SELECT TABLE_NAME FROM information_schema.TABLES
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'usuarios'`,
            [DB_NAME]
        );
        if (Array.isArray(tablas) && tablas.length === 0) {
            const error = new Error(`No existe la tabla usuarios en ${DB_NAME}.`);
            error.code = 'KQ_MISSING_USERS_TABLE';
            throw error;
        }

        const [columnas] = await db.query(
            `SELECT COLUMN_NAME FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'usuarios'`,
            [DB_NAME]
        );
        if (Array.isArray(columnas) && columnas.length > 0) {
            const nombresColumnas = new Set(columnas.map(c => c.COLUMN_NAME));
            if (!nombresColumnas.has('id') || !nombresColumnas.has('puntos')) {
                const error = new Error('Falta la clave id o la columna puntos en usuarios.');
                error.code = 'KQ_INCOMPLETE_USERS_TABLE';
                throw error;
            }
            if (!nombresColumnas.has('pasiva_equipada')) {
                await db.query('ALTER TABLE usuarios ADD COLUMN pasiva_equipada VARCHAR(40) NULL');
            }
        }

        await db.query(
            `CREATE TABLE IF NOT EXISTS usuario_pasivas (
                usuario_id INT NOT NULL,
                pasiva_id VARCHAR(40) NOT NULL,
                adquirida_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (usuario_id, pasiva_id),
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
            )`
        );
        esquemaVerificado = true;
    } catch (err) {
        if (err.code !== 'KQ_MISSING_USERS_TABLE' && err.code !== 'KQ_INCOMPLETE_USERS_TABLE') {
            await db.query('SELECT id, puntos, pasiva_equipada FROM usuarios LIMIT 1');
            await db.query('SELECT usuario_id, pasiva_id FROM usuario_pasivas LIMIT 1');
            esquemaVerificado = true;
            return;
        }
        throw err;
    }
}

function mensajeErrorTienda(err) {
    if (!err) return 'No se pudo cargar la tienda. Revisa MariaDB.';
    if (err.code === 'AUTH_SWITCH_PLUGIN_ERROR' || err.code === 'AUTH_PLUGIN_ERROR') {
        return 'El plugin de autenticación de MariaDB no es compatible con este conector. Configura contraseña estándar para el usuario de DB.';
    }
    if (err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ER_DBACCESS_DENIED_ERROR') {
        return 'MariaDB rechazó el acceso. Revisa DB_USER, DB_PASS y permisos en la base kernel_quest.';
    }
    if (err.code === 'ER_TABLEACCESS_DENIED_ERROR' || err.code === 'ER_SPECIFIC_ACCESS_DENIED_ERROR') {
        return 'Faltan permisos en MariaDB sobre usuarios o usuario_pasivas.';
    }
    if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT' || err.code === 'PROTOCOL_CONNECTION_LOST') {
        return 'No hay conexión con MariaDB. Verifica que el servicio mariadb esté activo.';
    }
    if (err.code === 'ER_BAD_DB_ERROR' || err.code === 'KQ_MISSING_USERS_TABLE' || err.code === 'ER_NO_SUCH_TABLE') {
        return 'Falta la base o tablas en MariaDB. Importa sql/database.sql y el ALTER TABLE de usuario_pasivas.';
    }
    if (err.code === 'KQ_INCOMPLETE_USERS_TABLE' || err.code === 'ER_BAD_FIELD_ERROR') {
        return 'Faltan columnas en usuarios o usuario_pasivas (revisa pasiva_equipada).';
    }
    return `No se pudo cargar la tienda (${err.code || 'DB_ERROR'}). Revisa los logs del servidor.`;
}

async function obtenerEstadoTienda(jugador) {
    if (!jugador.usuarioId) {
        const err = new Error(jugador.errorConexionTienda || 'Cuenta sin vincular a MariaDB.');
        err.code = 'KQ_NO_USER_ID';
        throw err;
    }
    await asegurarEsquemaTienda();
    const [rows] = await db.query(
        'SELECT puntos, pasiva_equipada FROM usuarios WHERE id = ?',
        [jugador.usuarioId]
    );
    if (!rows[0]) throw new Error('No se encontró la cuenta del jugador.');
    const [pasivas] = await db.query(
        'SELECT pasiva_id FROM usuario_pasivas WHERE usuario_id = ?',
        [jugador.usuarioId]
    );
    return {
        puntos: rows[0].puntos,
        equipadas: rows[0].pasiva_equipada,
        compradas: pasivas.map(row => row.pasiva_id),
        catalogo: PASIVAS_TIENDA
    };
}

function emitirEstadoTienda(socket, jugador) {
    obtenerEstadoTienda(jugador)
        .then(estado => {
            jugador.puntos = estado.puntos;
            jugador.pasivaTienda = estado.equipadas;
            jugador.pasivasCompradas = estado.compradas;
            socket.emit('estadoTienda', estado);
        })
        .catch(err => {
            console.error('❌ Error al cargar la tienda:', err.code || 'ERROR', err.message);
            socket.emit('errorTienda', jugador.errorConexionTienda || mensajeErrorTienda(err));
        });
}

function mezclar(arr) {
    const copia = [...arr];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

function randomPregunta(sala, nivel) {
    const fuente = bancoPreguntas[nivel] && bancoPreguntas[nivel].length > 0
        ? bancoPreguntas[nivel]
        : PREGUNTAS_RESPALDO[nivel];

    if (!sala.baraja[nivel] || sala.baraja[nivel].length === 0) {
        sala.baraja[nivel] = mezclar(fuente);
    }
    return sala.baraja[nivel].pop();
}

function limpiarTimerSala(sala) {
    if (sala && sala.timerPregunta) {
        clearInterval(sala.timerPregunta);
        sala.timerPregunta = null;
        io.to(sala.salaId).emit('faseTimer', null);
    }
}

function marcarActividad(sala, jugadorId) {
    sala.ultimaActividad[jugadorId] = Date.now();
}

function iniciarTimerTurnoSala(sala, callbackTimeout, tipo = 'accion') {
    if (!sala || sala.estado === 'fin' || salasCombate[sala.salaId] !== sala) return;
    limpiarTimerSala(sala);
    sala.tiempoRestante = DURACION_TURNO_SEGUNDOS;
    sala.tipoTimer = tipo;
    io.to(sala.salaId).emit('faseTimer', { tipo, jugadorId: sala.jugadores[sala.turnoIndex].id });
    io.to(sala.salaId).emit('tickTiempo', sala.tiempoRestante);
    sala.timerPregunta = setInterval(() => {
        sala.tiempoRestante--;
        io.to(sala.salaId).emit('tickTiempo', sala.tiempoRestante);
        if (sala.tiempoRestante <= 0) {
            limpiarTimerSala(sala);
            callbackTimeout();
        }
    }, 1000);
}

function resetearEstadosCombate(j) {
    const r = ROLES[j.rol];
    j.stats = { ...r.stats };
    j.contraataque = 0;
    j.despertarUsado = false;
    j.despertarTurnos = 0;
    j.tienePasiva = false;
    j.buffAtk = false;
    j.sobrevoltaje = false;
    j.escudoCuantico = false;
    j.buffDefTurnos = 0;
    j.debuffAtkTurnos = 0;
    j.debuffDefTurnos = 0;
    j.debuffVulnTurnos = 0;
    j.debuffRolTurnos = 0;
    j.throttlingTurnos = 0;
    j.corrupcionTurnos = 0;
    j.venenoTurnos = 0;
}

function crearInstanciaCombate(j1, j2, zonaId) {
    const salaId = `duelo_${j1.id}_${j2.id}_${Date.now()}`;
    j1.enCombate = true;
    j2.enCombate = true;
    j1.salaCombate = salaId;
    j2.salaCombate = salaId;

    resetearEstadosCombate(j1);
    resetearEstadosCombate(j2);

    const escenario = ESCENARIOS[Math.floor(Math.random() * ESCENARIOS.length)];
    const sala = {
        salaId,
        zonaId,
        escenario,
        jugadores: [j1, j2],
        turnoIndex: Math.random() < 0.5 ? 0 : 1,
        estado: 'eligiendo',
        accionPendiente: null,
        preguntaActual: null,
        contraataqueInfo: null,
        timerPregunta: null,
        timerInactividad: null,
        ultimaActividad: { [j1.id]: Date.now(), [j2.id]: Date.now() },
        tiempoRestante: 0,
        baraja: { facil: [], medio: [], dificil: [] },
        espectadores: new Set()
    };

    salasCombate[salaId] = sala;

    const s1 = io.sockets.sockets.get(j1.id);
    const s2 = io.sockets.sockets.get(j2.id);
    if (s1) s1.join(salaId);
    if (s2) s2.join(salaId);

    sala.timerInactividad = setInterval(() => {
        if (sala.estado === 'fin' || salasCombate[sala.salaId] !== sala) return;
        const ahora = Date.now();
        let jugadorMasInactivo = null;
        for (const jugador of sala.jugadores) {
            const restante = Math.max(0, DURACION_INACTIVIDAD_SEGUNDOS - Math.floor((ahora - sala.ultimaActividad[jugador.id]) / 1000));
            if (restante === 0) {
                const rival = sala.jugadores.find(p => p.id !== jugador.id);
                cerrarCombate(sala, rival, jugador, `${jugador.nombre} perdió por inactividad.`);
                return;
            }
            if (!jugadorMasInactivo || restante < jugadorMasInactivo.segundos) {
                jugadorMasInactivo = { jugadorId: jugador.id, nombre: jugador.nombre, segundos: restante };
            }
        }
        if (jugadorMasInactivo) io.to(sala.salaId).emit('tickInactividad', jugadorMasInactivo);
    }, 1000);

    prepararTurnoSala(sala, `⚔️ ¡DUELO INICIADO en ${escenario.nombre}!`);
}

function emitirEstadoSala(sala, log = '') {
    io.to(sala.salaId).emit('estadoCombate', {
        estado: sala.estado,
        jugadores: sala.jugadores.map(mapearJugadorCombate),
        turnoDe: sala.jugadores[sala.turnoIndex].id,
        escenario: sala.escenario,
        log
    });
}

function mapearJugadorCombate(jugador) {
    return {
        id: jugador.id,
        nombre: jugador.nombre,
        icono: jugador.icono,
        rolNombre: jugador.rolNombre,
        rama: jugador.rama,
        color: jugador.color,
        color2: jugador.color2,
        hp: jugador.hp,
        hpMax: jugador.hpMax,
        contraataque: jugador.contraataque,
        stats: { ...jugador.stats },
        despertarTurnos: jugador.despertarTurnos,
        tienePasiva: jugador.tienePasiva,
        pasivaInfo: jugador.pasivaInfo ? { nombre: jugador.pasivaInfo.nombre } : null,
        pasivaTienda: jugador.pasivaTienda,
        buffAtk: jugador.buffAtk,
        sobrevoltaje: jugador.sobrevoltaje,
        escudoCuantico: jugador.escudoCuantico,
        buffDefTurnos: jugador.buffDefTurnos,
        debuffAtkTurnos: jugador.debuffAtkTurnos,
        throttlingTurnos: jugador.throttlingTurnos,
        debuffDefTurnos: jugador.debuffDefTurnos,
        debuffVulnTurnos: jugador.debuffVulnTurnos,
        corrupcionTurnos: jugador.corrupcionTurnos,
        venenoTurnos: jugador.venenoTurnos,
        debuffRolTurnos: jugador.debuffRolTurnos,
        menu: jugador.menu
    };
}

function verificarDespertar(defensor) {
    if (defensor.hp > 0 && (defensor.hp / defensor.hpMax) < 0.25 && !defensor.despertarUsado) {
        defensor.despertarUsado = true;
        defensor.despertarTurnos = 2;
        const postura = ROLES[defensor.rol].posturaDespertar;
        return ` 🔥 ¡DESPERTAR AL BORDE DE LA MUERTE! ${defensor.nombre} activa +20% ${postura} (2T).`;
    }
    return '';
}

function aplicarEfectoAleatorio(activo, oponente) {
    if (Math.random() > 0.30) return '';
    const roll = Math.floor(Math.random() * 6);
    if (roll === 0) {
        activo.sobrevoltaje = true;
        return ' ⚡ [EXTRA] ¡Sobrevoltaje (+20% próx. golpe)!';
    } else if (roll === 1) {
        const c = Math.min(activo.hpMax - activo.hp, 10);
        activo.hp += c;
        return ` 💾 [EXTRA] ¡Caché L1 (+${c} HP)!`;
    } else if (roll === 2) {
        activo.escudoCuantico = true;
        return ' 🔷 [EXTRA] ¡Escudo Cuántico (-10 daño próx. golpe)!';
    } else if (roll === 3) {
        oponente.throttlingTurnos = 2;
        return ` 🌡️ [EXTRA] ¡Throttling a ${oponente.nombre} (-20% ATK, 2T)!`;
    } else if (roll === 4) {
        oponente.hp = Math.max(1, oponente.hp - 8);
        return ` ⚡ [EXTRA] ¡Cortocircuito (-8 HP a ${oponente.nombre})!`;
    } else {
        oponente.corrupcionTurnos = 2;
        return ` 👾 [EXTRA] ¡Corrupción (+15% daño recibido, 2T)!`;
    }
}

function calcularDano(atacante, defensor, tipoDaño, multiplicador = 1.0, perforar = false) {
    const atk = tipoDaño === 'magico' ? atacante.stats.atkMag : atacante.stats.atkFis;
    let def = tipoDaño === 'magico' ? defensor.stats.defMag : defensor.stats.defFis;

    if (perforar) def = Math.round(def * 0.45);
    if (defensor.debuffDefTurnos > 0) def = Math.max(0, Math.round(def * 0.60));

    let bruto = atk * multiplicador;
    if (atacante.pasivaTienda === 'filo_kernel') bruto *= 1.10;
    if (atacante.buffAtk) { bruto *= 1.40; atacante.buffAtk = false; }
    if (atacante.sobrevoltaje) { bruto *= 1.20; atacante.sobrevoltaje = false; }
    if (atacante.despertarTurnos > 0 && ROLES[atacante.rol].posturaDespertar === 'ATAQUE') bruto *= 1.20;
    if (atacante.debuffAtkTurnos > 0) bruto *= 0.65;
    if (atacante.throttlingTurnos > 0) bruto *= 0.80;
    if (atacante.debuffRolTurnos > 0 && ['santo_espada', 'berserker_carmesi', 'paladin_divino', 'disruptor_arcano', 'francotirador_espiritual', 'caballero_runico'].includes(atacante.rol)) {
        bruto *= 0.70;
    }

    let dano = bruto - (def * 0.55);

    if (defensor.buffDefTurnos > 0) dano *= 0.60;
    if (defensor.pasivaTienda === 'muro_firewall') dano *= 0.92;
    if (defensor.despertarTurnos > 0 && ROLES[defensor.rol].posturaDespertar === 'DEFENSA') dano *= 0.80;
    if (defensor.debuffVulnTurnos > 0) dano *= 1.25;
    if (defensor.corrupcionTurnos > 0) dano *= 1.15;
    if (defensor.debuffRolTurnos > 0 && defensor.rol === 'sabio_fuente_unica') dano *= 1.10;
    if (defensor.debuffRolTurnos > 0 && ['mago_elemental', 'maestro_evasion', 'ilusionista_psionico', 'caballero_no_muerto', 'asesino_sombras', 'cazador_sangre', 'fantasma_sin_nombre', 'inquisidor_crepuscular'].includes(defensor.rol)) {
        dano *= 1.20;
    }
    if (defensor.debuffRolTurnos > 0 && ['cuerpo_vajra', 'ciborg_runico'].includes(defensor.rol)) dano += 6;
    if (defensor.escudoCuantico) { dano -= 10; defensor.escudoCuantico = false; }

    return Math.max(5, Math.round(dano));
}

function reducirContadores(j) {
    if (j.buffDefTurnos > 0) j.buffDefTurnos--;
    if (j.debuffAtkTurnos > 0) j.debuffAtkTurnos--;
    if (j.debuffDefTurnos > 0) j.debuffDefTurnos--;
    if (j.debuffVulnTurnos > 0) j.debuffVulnTurnos--;
    if (j.debuffRolTurnos > 0) j.debuffRolTurnos--;
    if (j.throttlingTurnos > 0) j.throttlingTurnos--;
    if (j.corrupcionTurnos > 0) j.corrupcionTurnos--;
    if (j.despertarTurnos > 0) j.despertarTurnos--;
}

function cerrarCombate(sala, ganador, perdedor, motivoExtra = '') {
    if (!sala || sala.estado === 'fin' || salasCombate[sala.salaId] !== sala) return false;
    limpiarTimerSala(sala);
    if (sala.timerInactividad) {
        clearInterval(sala.timerInactividad);
        sala.timerInactividad = null;
    }
    sala.estado = 'fin';

    registrarResultadoCombateEnBD(ganador, perdedor, RECOMPENSA_VICTORIA);

    io.to(sala.salaId).emit('finDuelo', {
        ganador: ganador.nombre,
        rol: ROLES[ganador.rol].nombre,
        motivo: motivoExtra
    });

    setTimeout(() => {
        if (perdedor && jugadoresMundo[perdedor.id]) {
            perdedor.enCombate = false;
            perdedor.salaCombate = null;
            perdedor.x = 120 + Math.floor(Math.random() * 220);
            perdedor.y = 140 + Math.floor(Math.random() * 380);
            perdedor.zonaId = 1;
            perdedor.hp = Math.max(1, Math.round(perdedor.hpMax * 0.5));
            const sp = io.sockets.sockets.get(perdedor.id);
            if (sp) {
                sp.leave(sala.salaId);
                sp.emit('volverAlMapa', 'Caíste en combate. Reapareces en Ciudad Alianza con 50% HP.');
            }
        }
        if (ganador && jugadoresMundo[ganador.id]) {
            ganador.enCombate = false;
            ganador.salaCombate = null;
            const sg = io.sockets.sockets.get(ganador.id);
            if (sg) {
                sg.leave(sala.salaId);
                sg.emit('volverAlMapa', `🏆 ¡Victoria! Regresas al mapa como vencedor.`);
            }
        }
        sala.espectadores.forEach(espectadorId => {
            const espectador = io.sockets.sockets.get(espectadorId);
            if (espectador) {
                espectador.leave(sala.salaId);
                espectador.data.salaEspectada = null;
                espectador.emit('volverAlMapa', 'El combate que estabas viendo terminó.');
            }
        });
        sala.espectadores.clear();
        delete salasCombate[sala.salaId];
    }, 3000);
    return true;
}

function prepararTurnoSala(sala, mensajePrevio = '') {
    if (!sala || sala.estado === 'fin' || salasCombate[sala.salaId] !== sala) return;
    limpiarTimerSala(sala);
    const activo = sala.jugadores[sala.turnoIndex];
    const oponente = sala.jugadores[1 - sala.turnoIndex];
    let logs = mensajePrevio ? [mensajePrevio] : [];

    if (activo.tienePasiva && activo.rol === 'clerigo_purificador') {
        const curado = Math.min(activo.hpMax - activo.hp, 8);
        activo.hp += curado;
        if (curado > 0) logs.push(`✨ Regeneración Cron: +${curado} HP.`);
    }
    if (activo.pasivaTienda === 'cache_cron') {
        const curado = Math.min(activo.hpMax - activo.hp, 4);
        activo.hp += curado;
        if (curado > 0) logs.push(`💾 Caché Cron: +${curado} HP.`);
    }
    if (activo.debuffRolTurnos > 0 && ['clerigo_purificador', 'tejedor_vacio', 'nigromante_cripta', 'tecnomante'].includes(activo.rol)) {
        activo.hp = Math.max(1, activo.hp - 6);
        logs.push(`☣️ Desgaste de rol: ${activo.nombre} pierde 6 HP.`);
    }
    if (activo.venenoTurnos > 0) {
        activo.hp = Math.max(0, activo.hp - 9);
        activo.venenoTurnos--;
        logs.push(`☠️ Veneno/Desgaste: ${activo.nombre} pierde 9 HP.`);
        if (activo.hp <= 0) {
            emitirEstadoSala(sala, logs.join(' '));
            cerrarCombate(sala, oponente, activo);
            return;
        }
    }

    const probOraculo = sala.zonaId === 3 ? 0.65 : 0.40;
    if (!activo.tienePasiva && Math.random() < probOraculo) {
        sala.estado = 'evento_pasiva';
        emitirEstadoSala(sala, logs.join(' ') + ` 🌟 ¡Oráculo del Sistema ante ${activo.nombre}!`);
        io.to(activo.id).emit('eventoPasiva', {
            pasiva: ROLES[activo.rol].pasiva,
            debuff: ROLES[activo.rol].debuffFallo
        });
        iniciarTimerTurnoSala(sala, () => {
            if (!sala || sala.estado !== 'evento_pasiva') return;
            sala.estado = 'eligiendo';
            emitirEstadoSala(sala, `⏰ ${activo.nombre} no respondió al Oráculo. Elige tu acción.`);
            iniciarTimerTurnoSala(sala, () => finalizarTurnoSala(sala, `⏰ ${activo.nombre} perdió su turno por inactividad.`));
        }, 'oraculo');
    } else {
        sala.estado = 'eligiendo';
        emitirEstadoSala(sala, logs.join(' ') + ` ▶ Turno de ${activo.nombre}.`);
        iniciarTimerTurnoSala(sala, () => finalizarTurnoSala(sala, `⏰ ${activo.nombre} perdió su turno por no elegir una acción.`));
    }
}

function finalizarTurnoSala(sala, log, explicacion = null, efecto = null) {
    if (!sala || sala.estado === 'fin' || salasCombate[sala.salaId] !== sala) return;
    limpiarTimerSala(sala);
    const activo = sala.jugadores[sala.turnoIndex];
    const oponente = sala.jugadores[1 - sala.turnoIndex];

    reducirContadores(activo);
    io.to(sala.salaId).emit('resultadoAccion', {
        log,
        explicacion,
        jugadores: sala.jugadores.map(mapearJugadorCombate),
        efecto
    });

    if (oponente.hp <= 0 || activo.hp <= 0) {
        const ganador = oponente.hp <= 0 ? activo : oponente;
        const perdedor = ganador === activo ? oponente : activo;
        setTimeout(() => cerrarCombate(sala, ganador, perdedor), 1800);
        return;
    }

    setTimeout(() => {
        if (!salasCombate[sala.salaId]) return;
        sala.turnoIndex = 1 - sala.turnoIndex;
        prepararTurnoSala(sala);
    }, explicacion ? 2800 : 1600);
}

function procesarContraataqueSala(sala, idx, porTiempo = false) {
    if (sala.estado !== 'contraataque' || !sala.contraataqueInfo) return;
    limpiarTimerSala(sala);

    const defensor = sala.jugadores[sala.contraataqueInfo.defensorIdx];
    const atacanteOriginal = sala.jugadores[1 - sala.contraataqueInfo.defensorIdx];
    const esCorrecta = (!porTiempo && idx === sala.preguntaActual.correcta);

    let log = '';
    let efecto = {
        tipo: 'fallo',
        animacion: 'fallo',
        actorId: defensor.id,
        objetivoId: defensor.id,
        texto: '❌ CONTRA FALLIDO'
    };

    if (esCorrecta) {
        const tipo = ROLES[defensor.rol].tipoBasico;
        const mult = sala.contraataqueInfo.completo ? 1.35 : 0.65;
        const dano = calcularDano(defensor, atacanteOriginal, tipo, mult);
        atacanteOriginal.hp = Math.max(0, atacanteOriginal.hp - dano);

        const etiqueta = sala.contraataqueInfo.completo ? 'CONTRAATAQUE TOTAL (100%)' : 'CONTRAATAQUE PARCIAL';
        log = `⚡ ¡${defensor.nombre} ejecuta ${etiqueta} e inflige ${dano} de daño!`;
        log += verificarDespertar(atacanteOriginal);
        efecto = {
            tipo: 'ataque',
            animacion: 'contraataque',
            actorId: defensor.id,
            objetivoId: atacanteOriginal.id,
            texto: `⚡ -${dano} HP`
        };
    } else {
        log = `❌ ${defensor.nombre} falló el contraataque.`;
    }

    sala.contraataqueInfo = null;
    finalizarTurnoSala(sala, log, sala.preguntaActual.explicacion, efecto);
}

function procesarRespuestaSala(sala, idx, porTiempo = false) {
    if (sala.estado !== 'respondiendo') return;
    limpiarTimerSala(sala);

    const activo = sala.jugadores[sala.turnoIndex];
    const oponente = sala.jugadores[1 - sala.turnoIndex];
    const esCorrecta = (!porTiempo && idx === sala.preguntaActual.correcta);

    if (sala.accionPendiente.tipo === 'pasiva') {
        if (esCorrecta) {
            activo.tienePasiva = true;
            const rId = activo.rol;
            if (rId === 'sabio_fuente_unica') { activo.stats.atkFis += 6; activo.stats.atkMag += 6; }
            else if (['cuerpo_vajra', 'ciborg_runico'].includes(rId)) { activo.stats.defFis += 4; activo.stats.defMag += 4; }
            else if (['mago_elemental', 'tejedor_vacio', 'nigromante_cripta'].includes(rId)) activo.stats.atkMag += 5;
            else if (rId === 'disruptor_arcano') activo.stats.defMag += 5;
            else if (['ilusionista_psionico', 'inquisidor_crepuscular'].includes(rId)) { activo.stats.atkMag += 4; activo.stats.defMag += 3; }
            else if (rId === 'tecnomante') { activo.stats.atkMag += 4; activo.stats.atkFis += 3; }
            else if (rId === 'caballero_runico') { activo.stats.atkFis += 3; activo.stats.atkMag += 3; }
            else if (rId === 'paladin_divino') { activo.stats.defFis += 4; activo.stats.atkFis += 3; }
            else if (rId === 'cazador_sangre') { activo.stats.atkFis += 4; activo.stats.defFis += 3; }
            else if (rId !== 'clerigo_purificador' && rId !== 'maestro_evasion') activo.stats.atkFis += 5;

            sala.estado = 'eligiendo';
            io.to(sala.salaId).emit('efectoVisual', {
                tipo: 'buff',
                animacion: 'pasiva',
                actorId: activo.id,
                objetivoId: activo.id,
                texto: `★ ${ROLES[rId].pasiva.nombre}`
            });
            emitirEstadoSala(sala, `🌟 ¡CORRECTO! ${activo.nombre} obtiene [${ROLES[rId].pasiva.nombre}]. Elige tu acción.`);
        } else {
            activo.debuffRolTurnos = 2;
            sala.estado = 'eligiendo';
            const motivo = porTiempo ? '⏰ ¡TIEMPO!' : '💀 ¡FALLÓ!';
            io.to(sala.salaId).emit('efectoVisual', {
                tipo: 'debuff',
                animacion: 'debuff-ataque',
                actorId: activo.id,
                objetivoId: activo.id,
                texto: `☣️ ${ROLES[activo.rol].debuffFallo.nombre}`
            });
            emitirEstadoSala(sala, `${motivo} ${activo.nombre} sufre [${ROLES[activo.rol].debuffFallo.nombre}] (2T). Elige tu acción.`);
        }
        return;
    }

    const hab = sala.accionPendiente.hab;

    if (!esCorrecta) {
        let carga = CARGA_CONTRAATAQUE[hab.dificultad] || 8;
        if (oponente.tienePasiva && oponente.rol === 'maestro_evasion') carga += 10;
        oponente.contraataque = Math.min(100, oponente.contraataque + carga);

        const esCompleto = oponente.contraataque >= 100;
        const activaParcial = !esCompleto && (Math.random() * 100 < oponente.contraataque);

        if (esCompleto || activaParcial) {
            if (esCompleto) oponente.contraataque = 0;
            sala.estado = 'contraataque';
            sala.contraataqueInfo = { defensorIdx: 1 - sala.turnoIndex, completo: esCompleto };

            const tituloContra = esCompleto ? '🔥 ¡CONTRAATAQUE TOTAL (100%)!' : '⚡ ¡CONTRAATAQUE PARCIAL!';
            io.to(sala.salaId).emit('resultadoAccion', {
                log: `❌ ${activo.nombre} falló ${hab.nombre}. ${oponente.nombre} (+${carga}%) ¡ACTIVA ${tituloContra}!`,
                explicacion: null,
                jugadores: sala.jugadores.map(mapearJugadorCombate),
                efecto: {
                    tipo: 'buff',
                    animacion: 'contraataque-cargado',
                    actorId: oponente.id,
                    objetivoId: oponente.id,
                    texto: esCompleto ? '🔥 CONTRA 100%' : '⚡ CONTRAATAQUE'
                }
            });

            io.to(oponente.id).emit('mostrarPregunta', {
                titulo: tituloContra,
                dificultad: hab.dificultad.toUpperCase(),
                pregunta: sala.preguntaActual.pregunta,
                opciones: sala.preguntaActual.opciones,
                conTiempo: true
            });
            io.to(activo.id).emit('oponenteOcupado', `⚡ ${oponente.nombre} está ejecutando un CONTRAATAQUE...`);
            iniciarTimerTurnoSala(sala, () => procesarContraataqueSala(sala, -1, true), 'contraataque');
            return;
        }

        const motivo = porTiempo ? '⏰ ¡Tiempo agotado!' : '❌ Falló';
        finalizarTurnoSala(
            sala,
            `${motivo} ${activo.nombre} falló ${hab.nombre}. ${oponente.nombre} +${carga}% contraataque (${oponente.contraataque}%).`,
            sala.preguntaActual.explicacion,
            {
                tipo: 'fallo',
                animacion: 'fallo',
                actorId: activo.id,
                objetivoId: activo.id,
                texto: '❌ FALLO'
            }
        );
        return;
    }

    let log = '';
    let efecto = {
        tipo: 'buff',
        animacion: 'pasiva',
        actorId: activo.id,
        objetivoId: activo.id,
        texto: '✨ ÉXITO'
    };

    if (hab.tipo === 'ataque' || hab.tipo === 'perforar') {
        const dano = calcularDano(activo, oponente, hab.dañoTipo, hab.mult, hab.tipo === 'perforar');
        oponente.hp = Math.max(0, oponente.hp - dano);
        log = `💥 ¡${activo.nombre} usa ${hab.nombre}${hab.tipo === 'perforar' ? ' (PERFORA)' : ''} e inflige ${dano} de daño!`;
        log += verificarDespertar(oponente);
        efecto = {
            tipo: 'ataque',
            animacion: hab.tipo === 'perforar'
                ? 'perforacion'
                : (hab.dañoTipo === 'magico' ? 'ataque-magico' : 'ataque-fisico'),
            actorId: activo.id,
            objetivoId: oponente.id,
            texto: `-${dano} HP`
        };
    } else if (hab.tipo === 'robo_vida') {
        const dano = calcularDano(activo, oponente, hab.dañoTipo, hab.mult);
        oponente.hp = Math.max(0, oponente.hp - dano);
        const curado = Math.min(activo.hpMax - activo.hp, Math.round(dano * 0.55));
        activo.hp += curado;
        log = `🩸 ¡${activo.nombre} usa ${hab.nombre}: ${dano} daño y absorbe +${curado} HP!`;
        log += verificarDespertar(oponente);
        efecto = {
            tipo: 'ataque',
            animacion: 'robo-vida',
            actorId: activo.id,
            objetivoId: oponente.id,
            texto: `-${dano} / +${curado}`
        };
    } else if (hab.tipo === 'buff_atk') {
        activo.buffAtk = true;
        log = `⚡ ¡${activo.nombre} activa ${hab.nombre}! (+40% daño próx. golpe).`;
        efecto = { tipo: 'buff', animacion: 'buff-ataque', actorId: activo.id, objetivoId: activo.id, texto: '⚡ ATK +40%' };
    } else if (hab.tipo === 'buff_def') {
        activo.buffDefTurnos = 2;
        log = `🛡️ ¡${activo.nombre} levanta ${hab.nombre}! (-40% daño recibido, 2T).`;
        efecto = { tipo: 'buff', animacion: 'buff-defensa', actorId: activo.id, objetivoId: activo.id, texto: '🛡️ DEF +40%' };
    } else if (hab.tipo === 'cura') {
        const curado = Math.min(activo.hpMax - activo.hp, hab.cura);
        activo.hp += curado;
        log = `💚 ¡${activo.nombre} usa ${hab.nombre} y recupera ${curado} HP!`;
        efecto = { tipo: 'cura', animacion: 'curacion', actorId: activo.id, objetivoId: activo.id, texto: `+${curado} HP` };
    } else if (hab.tipo === 'cura_def') {
        const curado = Math.min(activo.hpMax - activo.hp, hab.cura);
        activo.hp += curado;
        activo.buffDefTurnos = 2;
        log = `🛡️ ¡${activo.nombre} usa ${hab.nombre}: +${curado} HP y Escudo (-40% daño)!`;
        efecto = { tipo: 'cura', animacion: 'curacion-defensa', actorId: activo.id, objetivoId: activo.id, texto: `+${curado} HP 🛡️` };
    } else if (hab.tipo === 'cura_buff') {
        const curado = Math.min(activo.hpMax - activo.hp, hab.cura);
        activo.hp += curado;
        activo.buffAtk = true;
        log = `✨ ¡${activo.nombre} usa ${hab.nombre}: +${curado} HP y +40% próx. ataque!`;
        efecto = { tipo: 'cura', animacion: 'curacion-ataque', actorId: activo.id, objetivoId: activo.id, texto: `+${curado} HP ⚡` };
    } else if (hab.tipo === 'debuff_atk') {
        oponente.debuffAtkTurnos = 2;
        log = `🌀 ¡${activo.nombre} aplica ${hab.nombre}! Ataque rival -35% (2T).`;
        efecto = { tipo: 'debuff', animacion: 'debuff-ataque', actorId: activo.id, objetivoId: oponente.id, texto: '🌀 ATK -35%' };
    } else if (hab.tipo === 'debuff_def') {
        oponente.debuffDefTurnos = 2;
        log = `🔻 ¡${activo.nombre} aplica ${hab.nombre}! Defensas rivales -40% (2T).`;
        efecto = { tipo: 'debuff', animacion: 'debuff-defensa', actorId: activo.id, objetivoId: oponente.id, texto: '🔻 DEF -40%' };
    } else if (hab.tipo === 'debuff_vuln') {
        oponente.debuffVulnTurnos = 2;
        log = `🎯 ¡${activo.nombre} aplica ${hab.nombre}! Rival vulnerable (+25% daño, 2T).`;
        efecto = { tipo: 'debuff', animacion: 'vulnerabilidad', actorId: activo.id, objetivoId: oponente.id, texto: '🎯 VULNERABLE' };
    } else if (hab.tipo === 'veneno') {
        oponente.venenoTurnos = 3;
        log = `☠️ ¡${activo.nombre} aplica ${hab.nombre}! Rival pierde 9 HP por 3 turnos.`;
        efecto = { tipo: 'debuff', animacion: 'veneno', actorId: activo.id, objetivoId: oponente.id, texto: '☠️ VENENO (3T)' };
    } else if (hab.tipo === 'purgar') {
        oponente.buffAtk = false;
        oponente.buffDefTurnos = 0;
        oponente.sobrevoltaje = false;
        oponente.escudoCuantico = false;
        log = `✨ ¡${activo.nombre} usa ${hab.nombre} y PURGA los buffs activos de ${oponente.nombre}!`;
        efecto = { tipo: 'buff', animacion: 'purga', actorId: activo.id, objetivoId: oponente.id, texto: '✨ BUFFS PURGADOS' };
    }

    log += aplicarEfectoAleatorio(activo, oponente);
    finalizarTurnoSala(sala, log, sala.preguntaActual.explicacion, efecto);
}

setInterval(() => {
    const lista = Object.values(jugadoresMundo).map(j => ({
        id: j.id,
        nombre: j.nombre,
        faccion: j.faccion,
        rol: j.rol,
        rolNombre: j.rolNombre,
        rama: j.rama,
        icono: j.icono,
        color: j.color,
        puntos: j.puntos,
        x: j.x,
        y: j.y,
        zonaId: j.zonaId,
        hp: j.hp,
        hpMax: j.hpMax,
        enCombate: j.enCombate
    }));
    io.emit('estadoMundo', lista);
}, WORLD.tickIntervalMs);

io.on('connection', (socket) => {
    socket.emit('catalogoRoles', ROLES);

    socket.on('entrarMundo', async ({ nombre, faccion, rol }) => {
        let rolValido = (ROLES[rol] && !ROLES[rol].oculta) ? rol : 'paladin_divino';
        let esClaseOculta = false;

        if (Math.random() < 0.01) {
            rolValido = 'sabio_fuente_unica';
            esClaseOculta = true;
        }

        const r = ROLES[rolValido];
        const facValida = faccion === 'RENEGADOS' ? 'RENEGADOS' : 'ALIANZA';
        const nombreLimpio = (nombre || '').trim().substring(0, 12) || `Heroe${Math.floor(Math.random() * 99)}`;

        let usuarioId = null;
        let errorConexionTienda = null;
        try {
            await asegurarEsquemaTienda();
            usuarioId = await asegurarUsuarioEnBD(nombreLimpio);
        } catch (err) {
            console.error('❌ No se pudo preparar la cuenta/tienda en MariaDB:', err.code || 'ERROR', err.message);
            errorConexionTienda = mensajeErrorTienda(err);
        }

        let puntos = 0;
        let pasivaTienda = null;
        let pasivasCompradas = [];
        if (usuarioId) {
            try {
                const [perfil] = await db.query(
                    'SELECT puntos, pasiva_equipada FROM usuarios WHERE id = ?',
                    [usuarioId]
                );
                const [pasivas] = await db.query(
                    'SELECT pasiva_id FROM usuario_pasivas WHERE usuario_id = ?',
                    [usuarioId]
                );
                puntos = perfil[0] ? perfil[0].puntos : 0;
                pasivaTienda = perfil[0] ? perfil[0].pasiva_equipada : null;
                pasivasCompradas = pasivas.map(row => row.pasiva_id);
            } catch (err) {
                console.error('❌ Error al cargar la cartera del jugador:', err.code || 'ERROR', err.message);
                errorConexionTienda = mensajeErrorTienda(err);
            }
        } else if (!errorConexionTienda) {
            errorConexionTienda = 'No se pudo vincular tu cuenta con MariaDB.';
        }

        const jugador = {
            id: socket.id,
            usuarioId,
            nombre: nombreLimpio,
            faccion: facValida,
            rol: rolValido,
            rolNombre: r.nombre,
            rama: r.rama,
            icono: r.icono,
            color: r.color,
            color2: r.color2,
            hpMax: r.hpMax,
            hp: r.hpMax,
            puntos,
            pasivaTienda,
            pasivasCompradas,
            errorConexionTienda,
            stats: { ...r.stats },
            menu: r.menu,
            pasivaInfo: r.pasiva,
            x: 110 + Math.floor(Math.random() * 240),
            y: 120 + Math.floor(Math.random() * 420),
            zonaId: 1,
            enCombate: false,
            salaCombate: null
        };
        resetearEstadosCombate(jugador);
        jugadoresMundo[socket.id] = jugador;

        socket.emit('ingresoExitoso', jugador);
        if (errorConexionTienda) socket.emit('avisoMundo', `⚠️ Tienda/BD: ${errorConexionTienda}`);

        if (esClaseOculta) {
            io.emit('avisoMundo', `👑 ¡EVENTO 1%! ${jugador.nombre} ha despertado la Clase Oculta: SABIO DE LA FUENTE ÚNICA!`);
        }
    });

    socket.on('mover', ({ dx, dy }) => {
        const j = jugadoresMundo[socket.id];
        if (!j || j.enCombate) return;

        const siguiente = Physics.movePlayer(j, { dx, dy });
        j.x = siguiente.x;
        j.y = siguiente.y;
        j.zonaId = Physics.getZoneId(siguiente.x);
    });

    socket.on('descansar', () => {
        const j = jugadoresMundo[socket.id];
        if (!j || j.enCombate || j.zonaId !== 1) return;
        if (j.curando) return;
        if (j.hp >= j.hpMax) {
            socket.emit('avisoMundo', 'Ya tienes la vida completa.');
            return;
        }
        if (!j.usuarioId) {
            socket.emit('avisoMundo', j.errorConexionTienda || 'No se pudo consultar tu saldo en MariaDB.');
            return;
        }
        j.curando = true;
        db.query(
            'UPDATE usuarios SET puntos = puntos - ? WHERE id = ? AND puntos >= ?',
            [COSTO_CURACION, j.usuarioId, COSTO_CURACION]
        ).then(async ([result]) => {
            if (result.affectedRows === 0) {
                socket.emit('avisoMundo', `Necesitas ${COSTO_CURACION} puntos para curarte.`);
                return;
            }
            const [rows] = await db.query('SELECT puntos FROM usuarios WHERE id = ?', [j.usuarioId]);
            if (!rows[0]) return;
            j.hp = j.hpMax;
            j.puntos = rows[0].puntos;
            socket.emit('actualizarPuntos', j.puntos);
            socket.emit('avisoMundo', `💚 Curación completa por ${COSTO_CURACION} puntos.`);
        }).catch(err => {
            console.error('❌ Error al cobrar la curación:', err.message);
            socket.emit('avisoMundo', 'No se pudo completar la curación. Inténtalo de nuevo.');
        }).finally(() => {
            j.curando = false;
        });
    });

    socket.on('retarJugador', (objetivoId) => {
        const retador = jugadoresMundo[socket.id];
        const objetivo = jugadoresMundo[objetivoId];
        if (!retador || !objetivo || retador.id === objetivo.id) return;
        if (retador.enCombate || objetivo.enCombate) {
            socket.emit('avisoMundo', '⚠️ Ese jugador ya está en combate.');
            return;
        }
        if (retador.zonaId === 1 || objetivo.zonaId === 1) {
            socket.emit('avisoMundo', '🛡️ Ciudad Alianza es Zona Segura (PvP desactivado).');
            return;
        }
        if (retador.zonaId === 2 && retador.faccion === objetivo.faccion) {
            socket.emit('avisoMundo', '🤝 En Territorio Belicista solo puedes retar a la facción rival.');
            return;
        }

        const dist = Math.hypot(retador.x - objetivo.x, retador.y - objetivo.y);
        if (dist > 150) {
            socket.emit('avisoMundo', '⚠️ Acércate más para iniciar el combate.');
            return;
        }

        crearInstanciaCombate(retador, objetivo, retador.zonaId);
    });

    socket.on('listarCombates', () => {
        const jugador = jugadoresMundo[socket.id];
        if (!jugador || jugador.enCombate) {
            socket.emit('errorEspectador', 'Solo puedes elegir un combate desde el mapa.');
            return;
        }
        const combates = Object.values(salasCombate)
            .filter(sala => sala.estado !== 'fin')
            .map(sala => ({
                id: sala.salaId,
                jugadores: sala.jugadores.map(j => j.nombre),
                escenario: sala.escenario.nombre
            }));
        socket.emit('combatesActivos', combates);
    });

    socket.on('espectarCombate', (salaId, acknowledge) => {
        const responder = (ok, mensaje) => {
            if (typeof acknowledge === 'function') acknowledge({ ok, mensaje });
        };
        const jugador = jugadoresMundo[socket.id];
        const sala = typeof salaId === 'string' ? salasCombate[salaId] : null;
        if (!jugador || jugador.enCombate) {
            responder(false, 'No puedes entrar como espectador desde un combate activo.');
            return;
        }
        if (!sala || sala.estado === 'fin') {
            responder(false, 'Ese combate ya terminó. Actualiza la lista.');
            return;
        }

        if (socket.data.salaEspectada) {
            const salaAnterior = salasCombate[socket.data.salaEspectada];
            if (salaAnterior) salaAnterior.espectadores.delete(socket.id);
            socket.leave(socket.data.salaEspectada);
        }
        socket.data.salaEspectada = sala.salaId;
        sala.espectadores.add(socket.id);
        socket.join(sala.salaId);
        socket.emit('estadoCombate', {
            estado: sala.estado,
            jugadores: sala.jugadores.map(mapearJugadorCombate),
            turnoDe: sala.jugadores[sala.turnoIndex].id,
            escenario: sala.escenario,
            log: '👁️ Estás viendo este combate como espectador.'
        });
        responder(true, 'Entraste al combate como espectador.');
    });

    socket.on('salirEspectador', () => {
        const salaId = socket.data.salaEspectada;
        if (!salaId) return;
        const sala = salasCombate[salaId];
        if (sala) sala.espectadores.delete(socket.id);
        socket.leave(salaId);
        socket.data.salaEspectada = null;
        socket.emit('volverAlMapa', 'Has salido del modo espectador.');
    });

    socket.on('reaccion', (mensaje) => {
        const j = jugadoresMundo[socket.id];
        const salaId = j && (j.salaCombate || socket.data.salaEspectada);
        const sala = salaId && salasCombate[salaId];
        if (!j || !sala || sala.estado === 'fin') return;
        if (j.salaCombate) marcarActividad(sala, j.id);
        io.to(salaId).emit('mostrarReaccion', {
            autor: j.nombre,
            texto: String(mensaje || '').substring(0, 24)
        });
    });

    socket.on('abrirTienda', () => {
        const jugador = jugadoresMundo[socket.id];
        if (jugador && !jugador.enCombate) emitirEstadoTienda(socket, jugador);
    });

    socket.on('comprarPasiva', async (pasivaId) => {
        const jugador = jugadoresMundo[socket.id];
        const pasiva = PASIVAS_TIENDA[pasivaId];
        if (!jugador || jugador.enCombate || !esPasivaTiendaValida(pasivaId)) return;
        if (!jugador.usuarioId) {
            socket.emit('errorTienda', jugador.errorConexionTienda || 'No se pudo cargar tu cuenta. Verifica MariaDB.');
            return;
        }

        let connection;
        try {
            await asegurarEsquemaTienda();
            connection = await db.getConnection();
            await connection.beginTransaction();
            const [usuarios] = await connection.query(
                'SELECT puntos FROM usuarios WHERE id = ? FOR UPDATE',
                [jugador.usuarioId]
            );
            if (!usuarios[0]) throw new Error('No se encontró la cuenta.');
            const [compradas] = await connection.query(
                'SELECT pasiva_id FROM usuario_pasivas WHERE usuario_id = ? AND pasiva_id = ?',
                [jugador.usuarioId, pasivaId]
            );
            if (compradas.length > 0) throw new Error('Ya tienes esta pasiva.');
            if (usuarios[0].puntos < pasiva.costo) throw new Error('No tienes puntos suficientes.');

            await connection.query('UPDATE usuarios SET puntos = puntos - ? WHERE id = ?', [pasiva.costo, jugador.usuarioId]);
            await connection.query(
                'INSERT INTO usuario_pasivas (usuario_id, pasiva_id) VALUES (?, ?)',
                [jugador.usuarioId, pasivaId]
            );
            await connection.commit();
            emitirEstadoTienda(socket, jugador);
        } catch (err) {
            if (connection) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error('❌ Error al revertir la compra de pasiva:', rollbackError.message);
                }
            }
            if (err.message !== 'Ya tienes esta pasiva.' && err.message !== 'No tienes puntos suficientes.') {
                console.error('❌ Error al comprar pasiva:', err.code || 'ERROR', err.message);
                socket.emit('errorTienda', mensajeErrorTienda(err));
            } else {
                socket.emit('errorTienda', err.message);
            }
        } finally {
            if (connection) connection.release();
        }
    });

    socket.on('equiparPasiva', async (pasivaId) => {
        const jugador = jugadoresMundo[socket.id];
        if (!jugador || jugador.enCombate || (pasivaId !== null && !esPasivaTiendaValida(pasivaId))) return;
        if (!jugador.usuarioId) {
            socket.emit('errorTienda', jugador.errorConexionTienda || 'No se pudo cargar tu cuenta. Verifica MariaDB.');
            return;
        }
        try {
            await asegurarEsquemaTienda();
            if (pasivaId !== null) {
                const [compradas] = await db.query(
                    'SELECT pasiva_id FROM usuario_pasivas WHERE usuario_id = ? AND pasiva_id = ?',
                    [jugador.usuarioId, pasivaId]
                );
                if (compradas.length === 0) {
                    socket.emit('errorTienda', 'Primero debes comprar esa pasiva.');
                    return;
                }
            }
            await db.query('UPDATE usuarios SET pasiva_equipada = ? WHERE id = ?', [pasivaId, jugador.usuarioId]);
            jugador.pasivaTienda = pasivaId;
            emitirEstadoTienda(socket, jugador);
        } catch (err) {
            console.error('❌ Error al equipar pasiva:', err.code || 'ERROR', err.message);
            socket.emit('errorTienda', mensajeErrorTienda(err));
        }
    });

    socket.on('enviarChat', (payload, acknowledge) => {
        const responder = (ok, mensaje) => {
            if (typeof acknowledge === 'function') acknowledge({ ok, mensaje });
        };
        const jugador = jugadoresMundo[socket.id];
        if (!jugador) {
            const mensaje = 'Entra al mundo antes de usar el chat.';
            socket.emit('errorChat', mensaje);
            responder(false, mensaje);
            return;
        }
        const { texto, canal } = payload && typeof payload === 'object' ? payload : {};
        const contenido = String(texto || '').trim().slice(0, 160);
        if (!contenido) {
            responder(false, 'Escribe un mensaje antes de enviarlo.');
            return;
        }
        if (canal !== 'mundo' && canal !== 'combate') {
            const mensaje = 'El canal seleccionado no es válido.';
            socket.emit('errorChat', mensaje);
            responder(false, mensaje);
            return;
        }
        const ahora = Date.now();
        if (ahora - (socket.data.ultimoChat || 0) < 700) {
            const mensaje = 'Espera un momento antes de enviar otro mensaje.';
            socket.emit('errorChat', mensaje);
            responder(false, mensaje);
            return;
        }
        if (canal === 'combate') {
            const salaId = jugador.salaCombate || socket.data.salaEspectada;
            const sala = salaId && salasCombate[salaId];
            if (!sala || sala.estado === 'fin') {
                const error = 'El chat de combate solo está disponible durante un duelo activo o como espectador.';
                socket.emit('errorChat', error);
                responder(false, error);
                return;
            }
            if (jugador.salaCombate) marcarActividad(sala, jugador.id);
        }
        socket.data.ultimoChat = ahora;
        const mensaje = { autor: jugador.nombre, texto: contenido, hora: ahora };
        if (canal === 'combate') {
            const salaId = jugador.salaCombate || socket.data.salaEspectada;
            io.to(salaId).emit('mensajeChat', { ...mensaje, canal });
        } else {
            io.emit('mensajeChat', { ...mensaje, canal: 'mundo' });
        }
        responder(true, 'Mensaje enviado.');
    });

    socket.on('retirarse', (acknowledge) => {
        const responder = (ok, mensaje) => {
            if (typeof acknowledge === 'function') acknowledge({ ok, mensaje });
        };
        const jugador = jugadoresMundo[socket.id];
        if (!jugador || !jugador.salaCombate) {
            responder(false, 'No estás en un combate activo.');
            return;
        }
        const sala = salasCombate[jugador.salaCombate];
        if (!sala || sala.estado === 'fin') {
            responder(false, 'El combate ya terminó.');
            return;
        }
        marcarActividad(sala, jugador.id);
        const rival = sala.jugadores.find(p => p.id !== jugador.id);
        if (!rival || !cerrarCombate(sala, rival, jugador, `${jugador.nombre} se retiró y registra una derrota.`)) {
            responder(false, 'No se pudo completar la retirada. El combate ya pudo haber terminado.');
            return;
        }
        responder(true, 'Retirada registrada como derrota.');
    });

    socket.on('decisionPasiva', (aceptar) => {
        const j = jugadoresMundo[socket.id];
        if (!j || !j.salaCombate) return;
        const sala = salasCombate[j.salaCombate];
        if (!sala || sala.estado !== 'evento_pasiva') return;
        const activo = sala.jugadores[sala.turnoIndex];
        if (activo.id !== socket.id) return;
        marcarActividad(sala, socket.id);
        limpiarTimerSala(sala);

        if (!aceptar) {
            sala.estado = 'eligiendo';
            emitirEstadoSala(sala, `${activo.nombre} saltó el reto del Oráculo. Elige tu acción.`);
            iniciarTimerTurnoSala(sala, () => finalizarTurnoSala(sala, `⏰ ${activo.nombre} perdió su turno por no elegir una acción.`));
            return;
        }

        sala.accionPendiente = { tipo: 'pasiva', nivel: 'medio' };
        sala.preguntaActual = randomPregunta(sala, 'medio');
        sala.estado = 'respondiendo';

        socket.emit('mostrarPregunta', {
            titulo: `🌟 PASIVA (${ROLES[activo.rol].pasiva.nombre})`,
            dificultad: 'MEDIO',
            pregunta: sala.preguntaActual.pregunta,
            opciones: sala.preguntaActual.opciones,
            conTiempo: true
        });
        socket.to(sala.salaId).emit('oponenteOcupado', `${activo.nombre} aceptó el Reto de Pasiva (30s)...`);
        iniciarTimerTurnoSala(sala, () => procesarRespuestaSala(sala, -1, true), 'pregunta');
    });

    socket.on('ejecutarOpcion', ({ categoria, indice }) => {
        const j = jugadoresMundo[socket.id];
        if (!j || !j.salaCombate) return;
        const sala = salasCombate[j.salaCombate];
        if (!sala || sala.estado !== 'eligiendo') return;
        const activo = sala.jugadores[sala.turnoIndex];
        const oponente = sala.jugadores[1 - sala.turnoIndex];
        if (activo.id !== socket.id) return;

        const lista = ROLES[activo.rol].menu[categoria];
        if (!lista || !lista[indice]) return;
        const hab = lista[indice];
        marcarActividad(sala, socket.id);
        limpiarTimerSala(sala);

        if (hab.libre) {
            const dano = calcularDano(activo, oponente, hab.dañoTipo, hab.mult);
            oponente.hp = Math.max(0, oponente.hp - dano);
            let log = `⚔️ ${activo.nombre} usa ${hab.nombre} (${hab.dañoTipo}) e inflige ${dano} de daño.`;
            log += verificarDespertar(oponente);
            finalizarTurnoSala(sala, log, null, {
                tipo: 'ataque',
                animacion: hab.dañoTipo === 'magico' ? 'ataque-magico' : 'ataque-fisico',
                actorId: activo.id,
                objetivoId: oponente.id,
                texto: `-${dano} HP`
            });
            return;
        }

        sala.accionPendiente = { tipo: 'habilidad', categoria, hab };
        sala.preguntaActual = randomPregunta(sala, hab.dificultad);
        sala.estado = 'respondiendo';

        socket.emit('mostrarPregunta', {
            titulo: hab.nombre,
            dificultad: hab.dificultad.toUpperCase(),
            pregunta: sala.preguntaActual.pregunta,
            opciones: sala.preguntaActual.opciones,
            conTiempo: true
        });
        socket.to(sala.salaId).emit('oponenteOcupado', `${activo.nombre} prepara ${hab.nombre} [${hab.dificultad.toUpperCase()}]...`);

        iniciarTimerTurnoSala(sala, () => procesarRespuestaSala(sala, -1, true), 'pregunta');
    });

    socket.on('responder', (idx) => {
        const j = jugadoresMundo[socket.id];
        if (!j || !j.salaCombate) return;
        const sala = salasCombate[j.salaCombate];
        if (!sala) return;

        if (sala.estado === 'contraataque' && sala.contraataqueInfo) {
            const defensor = sala.jugadores[sala.contraataqueInfo.defensorIdx];
            if (defensor.id === socket.id) {
                marcarActividad(sala, socket.id);
                procesarContraataqueSala(sala, idx, false);
            }
            return;
        }

        const activo = sala.jugadores[sala.turnoIndex];
        if (sala.estado === 'respondiendo' && activo.id === socket.id) {
            marcarActividad(sala, socket.id);
            procesarRespuestaSala(sala, idx, false);
        }
    });

    socket.on('disconnect', () => {
        const salaEspectada = socket.data.salaEspectada;
        if (salaEspectada && salasCombate[salaEspectada]) {
            salasCombate[salaEspectada].espectadores.delete(socket.id);
        }
        const j = jugadoresMundo[socket.id];
        if (!j) return;

        if (j.salaCombate && salasCombate[j.salaCombate]) {
            const sala = salasCombate[j.salaCombate];
            const rival = sala.jugadores.find(p => p.id !== socket.id);
            if (rival) cerrarCombate(sala, rival, j, `${j.nombre} se desconectó del duelo.`);
        }
        delete jugadoresMundo[socket.id];
    });
});

Promise.all([
    cargarPreguntasDesdeBD(),
    asegurarEsquemaTienda()
        .then(() => console.log('🛒 Conexión y esquema de MariaDB para la tienda verificados.'))
        .catch(err => console.error('❌ No se pudo verificar el esquema de la tienda:', err.code || 'ERROR', err.message))
]).finally(() => {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`Kernel Quest: Debian Cronicles activo en http://localhost:${PORT}`);
    });
});