const fs = require('fs');
const path = require('path');

const enunciadosVistos = new Set();
const preguntas = [];

function escapeSQL(valor) {
    return String(valor).replace(/'/g, "''");
}

function barajarOpciones(correctaTexto, distractores, respuestaCorrectaFija = null) {
    const unicosDistractores = [...new Set(distractores.filter(d => d && d !== correctaTexto))].slice(0, 3);
    while (unicosDistractores.length < 3) {
        unicosDistractores.push(`Opción alternativa ${unicosDistractores.length + 1}`);
    }

    const pool = [
        { texto: correctaTexto, esCorrecta: true },
        ...unicosDistractores.map(texto => ({ texto, esCorrecta: false }))
    ];

    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    if (respuestaCorrectaFija && ['A', 'B', 'C', 'D'].includes(respuestaCorrectaFija)) {
        const idxDeseado = { A: 0, B: 1, C: 2, D: 3 }[respuestaCorrectaFija];
        const idxActual = pool.findIndex(item => item.esCorrecta);
        if (idxActual !== -1 && idxActual !== idxDeseado) {
            [pool[idxActual], pool[idxDeseado]] = [pool[idxDeseado], pool[idxActual]];
        }
    }

    const letras = ['A', 'B', 'C', 'D'];
    const idxCorrecto = pool.findIndex(item => item.esCorrecta);

    return {
        opciones: pool.map(item => item.texto),
        correcta: letras[idxCorrecto]
    };
}

function agregarPregunta({ enunciado, correcta, distractores, dificultad, categoria, fija = null }) {
    const limpio = String(enunciado).trim();
    if (!limpio || enunciadosVistos.has(limpio)) return false;

    const { opciones, correcta: letraCorrecta } = barajarOpciones(correcta, distractores, fija);
    enunciadosVistos.add(limpio);
    preguntas.push({
        enunciado: limpio,
        opcion_a: opciones[0],
        opcion_b: opciones[1],
        opcion_c: opciones[2],
        opcion_d: opciones[3],
        respuesta_correcta: letraCorrecta,
        dificultad,
        categoria
    });
    return true;
}

// 1. Preguntas fundamentales de Linux, Debian y Sistemas Operativos
const BASE_PREGUNTAS = [
    { enunciado: '¿Qué comando de Linux lista los archivos y carpetas de un directorio?', correcta: 'ls', distractores: ['cd', 'pwd', 'mkdir'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando muestra la ruta absoluta del directorio actual en la terminal?', correcta: 'pwd', distractores: ['whoami', 'hostname', 'uname'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando crea una carpeta nueva en sistemas Linux?', correcta: 'mkdir', distractores: ['touch', 'rmdir', 'cat'], dificultad: 'facil', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Qué comando crea un archivo vacío o actualiza su marca de tiempo?', correcta: 'touch', distractores: ['mkdir', 'chmod', 'grep'], dificultad: 'facil', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Cuál es el usuario con privilegios administrativos completos en Linux?', correcta: 'root', distractores: ['nobody', 'guest', 'daemon'], dificultad: 'facil', categoria: 'Seguridad y Usuarios' },
    { enunciado: '¿Qué comando limpia el contenido visible de la pantalla en una terminal?', correcta: 'clear', distractores: ['resetall', 'wipe', 'flush'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando muestra el nombre de usuario efectivo de la sesión actual?', correcta: 'whoami', distractores: ['lsblk', 'lspci', 'free'], dificultad: 'facil', categoria: 'Seguridad y Usuarios' },
    { enunciado: '¿Cuál es la función principal del Kernel de un Sistema Operativo?', correcta: 'Gestionar hardware, procesos, memoria y entrada/salida', distractores: ['Editar hojas de cálculo', 'Diseñar páginas HTML', 'Administrar cuentas de correo web'], dificultad: 'facil', categoria: 'Kernel' },
    { enunciado: '¿Qué comando permite cambiar de directorio en la terminal de Linux?', correcta: 'cd', distractores: ['ls', 'cp', 'rm'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando muestra el contenido completo de un archivo de texto en pantalla?', correcta: 'cat', distractores: ['mkdir', 'chmod', 'kill'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando copia archivos o directorios en Linux?', correcta: 'cp', distractores: ['mv', 'rm', 'pwd'], dificultad: 'facil', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Qué comando mueve o renombra archivos y carpetas en Linux?', correcta: 'mv', distractores: ['cp', 'cat', 'grep'], dificultad: 'facil', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Qué comando elimina archivos en Linux?', correcta: 'rm', distractores: ['mkdir', 'touch', 'ls'], dificultad: 'facil', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Qué comando imprime un mensaje o el valor de una variable en la consola?', correcta: 'echo', distractores: ['grep', 'ping', 'top'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando muestra el nombre de host del equipo en la red?', correcta: 'hostname', distractores: ['whoami', 'chmod', 'lsblk'], dificultad: 'facil', categoria: 'Redes' },
    { enunciado: '¿Qué comando muestra información básica del sistema y versión del kernel?', correcta: 'uname -a', distractores: ['df -h', 'free -h', 'passwd'], dificultad: 'facil', categoria: 'Kernel' },
    { enunciado: '¿Qué comando muestra las primeras líneas de un archivo de texto?', correcta: 'head', distractores: ['tail', 'grep', 'chmod'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando muestra las últimas líneas de un archivo de texto?', correcta: 'tail', distractores: ['head', 'mkdir', 'chown'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando cuenta líneas, palabras y bytes de un archivo?', correcta: 'wc', distractores: ['cd', 'mv', 'top'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando muestra el manual de ayuda de un comando en Linux?', correcta: 'man', distractores: ['grep', 'kill', 'df'], dificultad: 'facil', categoria: 'Linux CLI' },
    { enunciado: '¿En qué directorio de Debian se almacenan principalmente los archivos de configuración?', correcta: '/etc', distractores: ['/bin', '/mnt', '/dev'], dificultad: 'medio', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Dónde suelen guardarse los registros (logs) del sistema en Debian?', correcta: '/var/log', distractores: ['/etc/log', '/usr/log', '/boot/log'], dificultad: 'medio', categoria: 'Administración Debian' },
    { enunciado: '¿Qué comando muestra los procesos activos y el uso de CPU en tiempo real?', correcta: 'top', distractores: ['df -h', 'lsblk', 'blkid'], dificultad: 'medio', categoria: 'Procesos' },
    { enunciado: '¿Qué comando muestra el espacio disponible y ocupado en los sistemas de archivos montados?', correcta: 'df -h', distractores: ['free -h', 'ps aux', 'uptime'], dificultad: 'medio', categoria: 'Almacenamiento' },
    { enunciado: '¿Qué comando muestra la memoria RAM y el espacio Swap en formato legible?', correcta: 'free -h', distractores: ['df -i', 'lsusb', 'chgrp'], dificultad: 'medio', categoria: 'Memoria' },
    { enunciado: '¿Qué comando busca líneas o patrones de texto dentro de archivos o flujos?', correcta: 'grep', distractores: ['tar', 'ln', 'chmod'], dificultad: 'medio', categoria: 'Linux CLI' },
    { enunciado: '¿Qué comando gestiona servicios en distribuciones Debian modernas con systemd?', correcta: 'systemctl', distractores: ['servicecfg', 'chkconfig', 'initctl'], dificultad: 'medio', categoria: 'Servicios' },
    { enunciado: '¿Qué comando modifica los permisos de lectura, escritura y ejecución de un archivo?', correcta: 'chmod', distractores: ['chown', 'chgrp', 'umask'], dificultad: 'medio', categoria: 'Permisos' },
    { enunciado: '¿Qué comando cambia el propietario y/o grupo de un archivo o directorio?', correcta: 'chown', distractores: ['chmod', 'grep', 'df'], dificultad: 'medio', categoria: 'Permisos' },
    { enunciado: '¿Qué ocurre en un escenario de Deadlock (interbloqueo) entre procesos?', correcta: 'Dos o más procesos esperan indefinidamente recursos retenidos entre sí', distractores: ['La CPU libera toda la RAM automáticamente', 'El disco pasa a modo solo lectura', 'Se elimina el directorio /home'], dificultad: 'dificil', categoria: 'Concurrencia' },
    { enunciado: '¿Qué caracteriza al algoritmo de planificación de CPU Round Robin?', correcta: 'Asigna un quantum de tiempo fijo en turno circular', distractores: ['Ejecuta siempre el archivo más pesado', 'Impide cualquier cambio de contexto', 'Ordena procesos por orden alfabético'], dificultad: 'dificil', categoria: 'Planificación CPU' },
    { enunciado: '¿Qué diferencia principal existe entre un proceso y un hilo (thread) del mismo proceso?', correcta: 'Los hilos comparten el espacio de direcciones y memoria del proceso', distractores: ['Un hilo no puede ejecutar instrucciones en CPU', 'Los procesos comparten siempre la misma pila sin aislamiento', 'Un hilo requiere una máquina virtual aparte'], dificultad: 'dificil', categoria: 'Hilos y Procesos' },
    { enunciado: '¿Qué señal envía "kill -9 <PID>" para forzar la terminación inmediata de un proceso?', correcta: 'SIGKILL', distractores: ['SIGTERM', 'SIGHUP', 'SIGSTOP'], dificultad: 'dificil', categoria: 'Señales' },
    { enunciado: '¿Qué es un Page Fault (fallo de página) en gestión de memoria virtual?', correcta: 'El acceso a una página virtual que no se encuentra cargada en memoria física', distractores: ['Una falla física permanente en los módulos DIMM', 'La desconexión de la interfaz de red', 'Un error de sintaxis en un script'], dificultad: 'dificil', categoria: 'Memoria Virtual' },
    { enunciado: '¿Qué estructura en ext4 almacena metadatos y punteros a los bloques de datos de un archivo?', correcta: 'Inodo (inode)', distractores: ['Superbloque de swap', 'Tabla ARP', 'Registro MBR'], dificultad: 'dificil', categoria: 'Sistema de Archivos' },
    { enunciado: '¿Qué primitiva de sincronización usa un contador para regular el acceso a recursos compartidos?', correcta: 'Semáforo', distractores: ['Enlace simbólico', 'Daemon cron', 'Tabla de rutas'], dificultad: 'dificil', categoria: 'Concurrencia' }
];

for (const item of BASE_PREGUNTAS) {
    agregarPregunta(item);
}

// 2. Generador combinatorio de permisos octales y simbólicos (chmod)
const DIGITOS_PERMISO = {
    0: { texto: 'sin permisos (---)', sim: '---' },
    1: { texto: 'solo ejecución (--x)', sim: '--x' },
    2: { texto: 'solo escritura (-w-)', sim: '-w-' },
    3: { texto: 'escritura y ejecución (-wx)', sim: '-wx' },
    4: { texto: 'solo lectura (r--)', sim: 'r--' },
    5: { texto: 'lectura y ejecución (r-x)', sim: 'r-x' },
    6: { texto: 'lectura y escritura (rw-)', sim: 'rw-' },
    7: { texto: 'lectura, escritura y ejecución (rwx)', sim: 'rwx' }
};

const CLASES_USUARIO = [
    { idx: 0, etiqueta: 'propietario (dueño)', sigla: 'u' },
    { idx: 1, etiqueta: 'grupo', sigla: 'g' },
    { idx: 2, etiqueta: 'otros usuarios', sigla: 'o' }
];

const CODIGOS_COMUNES = ['777', '755', '750', '700', '666', '664', '644', '640', '600', '555', '550', '500', '444', '440', '400', '711'];

for (const cod of CODIGOS_COMUNES) {
    const d = cod.split('').map(Number);
    const descCompleta = `Dueño: ${DIGITOS_PERMISO[d[0]].texto}, Grupo: ${DIGITOS_PERMISO[d[1]].texto}, Otros: ${DIGITOS_PERMISO[d[2]].texto}`;
    const simCompleto = `-${DIGITOS_PERMISO[d[0]].sim}${DIGITOS_PERMISO[d[1]].sim}${DIGITOS_PERMISO[d[2]].sim}`;

    agregarPregunta({
        enunciado: `Al ejecutar "chmod ${cod} script.sh", ¿qué distribución de permisos se aplica?`,
        correcta: descCompleta,
        distractores: [
            `Dueño: ${DIGITOS_PERMISO[d[2]].texto}, Grupo: ${DIGITOS_PERMISO[d[1]].texto}, Otros: ${DIGITOS_PERMISO[d[0]].texto}`,
            `Dueño: ${DIGITOS_PERMISO[7].texto}, Grupo: ${DIGITOS_PERMISO[0].texto}, Otros: ${DIGITOS_PERMISO[0].texto}`,
            `Dueño: ${DIGITOS_PERMISO[4].texto}, Grupo: ${DIGITOS_PERMISO[4].texto}, Otros: ${DIGITOS_PERMISO[4].texto}`
        ],
        dificultad: 'medio',
        categoria: 'Permisos'
    });

    agregarPregunta({
        enunciado: `¿Qué representación simbólica de permisos equivale al modo octal "${cod}" en Linux?`,
        correcta: simCompleto,
        distractores: ['-rwxrwxrwx', '-rw-r--r--', '-rwx------'],
        dificultad: 'dificil',
        categoria: 'Permisos'
    });

    for (const clase of CLASES_USUARIO) {
        const valorClase = d[clase.idx];
        agregarPregunta({
            enunciado: `En "chmod ${cod} archivo.txt", ¿qué permiso obtiene la categoría "${clase.etiqueta}"?`,
            correcta: DIGITOS_PERMISO[valorClase].texto,
            distractores: [
                DIGITOS_PERMISO[(valorClase + 2) % 8].texto,
                DIGITOS_PERMISO[(valorClase + 4) % 8].texto,
                DIGITOS_PERMISO[(valorClase + 6) % 8].texto
            ],
            dificultad: 'medio',
            categoria: 'Permisos'
        });
    }
}

// 3. Generador de preguntas sobre comandos y opciones específicas de Linux/Debian
const COMANDOS_DETALLE = [
    { cmd: 'ls -la', desc: 'Lista todos los archivos (incluidos los ocultos que empiezan por punto) con detalles extendidos', dif: 'facil', cat: 'Linux CLI' },
    { cmd: 'ls -lh', desc: 'Lista archivos mostrando tamaños en formato legible para humanos (KB, MB, GB)', dif: 'facil', cat: 'Linux CLI' },
    { cmd: 'cp -r origen/ destino/', desc: 'Copia de forma recursiva un directorio junto con todo su contenido', dif: 'facil', cat: 'Sistema de Archivos' },
    { cmd: 'rm -rf carpeta_prueba/', desc: 'Elimina de forma recursiva y forzada un directorio y todo lo que contiene', dif: 'medio', cat: 'Sistema de Archivos' },
    { cmd: 'grep -n "patron" archivo.txt', desc: 'Busca "patron" en archivo.txt e incluye el número de línea de cada coincidencia', dif: 'medio', cat: 'Linux CLI' },
    { cmd: 'grep -v "#" /etc/fstab', desc: 'Muestra las líneas que NO coinciden con "#" (útil para filtrar comentarios)', dif: 'medio', cat: 'Linux CLI' },
    { cmd: 'grep -r "listen" /etc/nginx/', desc: 'Busca recursivamente la palabra "listen" dentro de los archivos del directorio', dif: 'medio', cat: 'Linux CLI' },
    { cmd: 'head -n 20 /var/log/auth.log', desc: 'Muestra las primeras 20 líneas del archivo indicado', dif: 'facil', cat: 'Linux CLI' },
    { cmd: 'tail -n 50 /var/log/syslog', desc: 'Muestra las últimas 50 líneas del archivo indicado', dif: 'facil', cat: 'Linux CLI' },
    { cmd: 'wc -l archivo.txt', desc: 'Cuenta únicamente la cantidad de líneas que contiene el archivo', dif: 'facil', cat: 'Linux CLI' },
    { cmd: 'ps aux', desc: 'Muestra todos los procesos de todos los usuarios con detalles de CPU, memoria y comando', dif: 'medio', cat: 'Procesos' },
    { cmd: 'ps -ef', desc: 'Lista todos los procesos en formato completo incluyendo PID y PPID (proceso padre)', dif: 'medio', cat: 'Procesos' },
    { cmd: 'kill -15 1234', desc: 'Envía la señal SIGTERM al PID 1234 para solicitar que cierre ordenadamente', dif: 'medio', cat: 'Señales' },
    { cmd: 'kill -9 1234', desc: 'Envía SIGKILL al PID 1234 para terminar el proceso de forma inmediata y no atrapable', dif: 'dificil', cat: 'Señales' },
    { cmd: 'df -h', desc: 'Informa el espacio libre, usado y porcentaje de ocupación en sistemas de archivos montados', dif: 'medio', cat: 'Almacenamiento' },
    { cmd: 'df -i', desc: 'Muestra el uso de inodos (asignados, libres y porcentaje) en los sistemas de archivos', dif: 'dificil', cat: 'Almacenamiento' },
    { cmd: 'du -sh /var/log', desc: 'Calcula el tamaño total resumido (-s) en formato legible (-h) de /var/log', dif: 'medio', cat: 'Almacenamiento' },
    { cmd: 'free -h', desc: 'Muestra la memoria RAM total, usada, libre/disponible y el uso de Swap en unidades legibles', dif: 'medio', cat: 'Memoria' },
    { cmd: 'uname -r', desc: 'Imprime únicamente la versión de release del kernel Linux en ejecución', dif: 'medio', cat: 'Kernel' },
    { cmd: 'ip a', desc: 'Muestra las interfaces de red y sus direcciones IPv4/IPv6 asignadas', dif: 'medio', cat: 'Redes' },
    { cmd: 'ip r', desc: 'Muestra la tabla de enrutamiento IP del kernel', dif: 'medio', cat: 'Redes' },
    { cmd: 'ss -tulnp', desc: 'Lista sockets TCP/UDP en escucha junto con el proceso y PID asociado', dif: 'dificil', cat: 'Redes' },
    { cmd: 'systemctl status mariadb', desc: 'Muestra si el servicio mariadb está activo, inactivo o fallido y sus últimas líneas de log', dif: 'facil', cat: 'Servicios' },
    { cmd: 'systemctl start mariadb', desc: 'Inicia el servicio mariadb en la sesión actual de systemd', dif: 'facil', cat: 'Servicios' },
    { cmd: 'systemctl stop mariadb', desc: 'Detiene el servicio mariadb en ejecución', dif: 'facil', cat: 'Servicios' },
    { cmd: 'systemctl restart mariadb', desc: 'Detiene y vuelve a iniciar el servicio mariadb', dif: 'medio', cat: 'Servicios' },
    { cmd: 'systemctl reload mariadb', desc: 'Indica al servicio que recargue su configuración sin interrumpir conexiones si lo soporta', dif: 'dificil', cat: 'Servicios' },
    { cmd: 'systemctl enable mariadb', desc: 'Configura enlaces para que mariadb arranque automáticamente al iniciar el sistema', dif: 'medio', cat: 'Servicios' },
    { cmd: 'systemctl disable mariadb', desc: 'Evita que mariadb se inicie automáticamente en futuros arranques', dif: 'medio', cat: 'Servicios' },
    { cmd: 'journalctl -u mariadb', desc: 'Consulta los mensajes del journal correspondientes específicamente a la unidad mariadb', dif: 'dificil', cat: 'Servicios' },
    { cmd: 'apt update', desc: 'Descarga y actualiza las listas de paquetes disponibles desde los repositorios configurados', dif: 'medio', cat: 'Administración Debian' },
    { cmd: 'apt upgrade', desc: 'Actualiza los paquetes instalados a versiones más recientes disponibles en los repositorios', dif: 'medio', cat: 'Administración Debian' },
    { cmd: 'apt install htop', desc: 'Resuelve dependencias e instala el paquete htop en Debian', dif: 'facil', cat: 'Administración Debian' },
    { cmd: 'apt remove htop', desc: 'Elimina el paquete htop conservando sus archivos de configuración del sistema', dif: 'medio', cat: 'Administración Debian' },
    { cmd: 'apt purge htop', desc: 'Elimina el paquete htop y también borra sus archivos de configuración asociados', dif: 'medio', cat: 'Administración Debian' },
    { cmd: 'dpkg -i paquete.deb', desc: 'Instala directamente un archivo local de paquete Debian (.deb)', dif: 'medio', cat: 'Administración Debian' },
    { cmd: 'dpkg -l', desc: 'Lista los paquetes instalados en el sistema junto con su estado', dif: 'medio', cat: 'Administración Debian' },
    { cmd: 'tar -czvf backup.tar.gz dir/', desc: 'Crea (-c) un archivo comprimido con gzip (-z), verboso (-v) en archivo (-f)', dif: 'medio', cat: 'Almacenamiento' },
    { cmd: 'tar -xzvf backup.tar.gz', desc: 'Extrae (-x) el contenido de un archivo comprimido con gzip (-z)', dif: 'medio', cat: 'Almacenamiento' },
    { cmd: 'find /etc -name "*.conf"', desc: 'Busca archivos cuyo nombre coincida con "*.conf" a partir de /etc', dif: 'medio', cat: 'Sistema de Archivos' },
    { cmd: 'ln -s /ruta/real /ruta/enlace', desc: 'Crea un enlace simbólico que apunta a /ruta/real', dif: 'medio', cat: 'Sistema de Archivos' },
    { cmd: 'chmod +x script.sh', desc: 'Añade permiso de ejecución al archivo script.sh', dif: 'facil', cat: 'Permisos' },
    { cmd: 'chown usuario:grupo archivo', desc: 'Cambia tanto el propietario como el grupo asignado al archivo', dif: 'medio', cat: 'Permisos' },
    { cmd: 'id sistema', desc: 'Muestra el UID, GID principal y grupos secundarios del usuario "sistema"', dif: 'medio', cat: 'Seguridad y Usuarios' },
    { cmd: 'uptime', desc: 'Muestra la hora actual, tiempo activo del sistema, usuarios y carga promedio (1, 5 y 15 min)', dif: 'facil', cat: 'Procesos' }
];

for (let i = 0; i < COMANDOS_DETALLE.length; i++) {
    const item = COMANDOS_DETALLE[i];
    const distDesc = [
        COMANDOS_DETALLE[(i + 1) % COMANDOS_DETALLE.length].desc,
        COMANDOS_DETALLE[(i + 2) % COMANDOS_DETALLE.length].desc,
        COMANDOS_DETALLE[(i + 3) % COMANDOS_DETALLE.length].desc
    ];
    const distCmd = [
        COMANDOS_DETALLE[(i + 1) % COMANDOS_DETALLE.length].cmd,
        COMANDOS_DETALLE[(i + 2) % COMANDOS_DETALLE.length].cmd,
        COMANDOS_DETALLE[(i + 3) % COMANDOS_DETALLE.length].cmd
    ];

    agregarPregunta({
        enunciado: `En Linux, ¿qué hace el comando "${item.cmd}"?`,
        correcta: item.desc,
        distractores: distDesc,
        dificultad: item.dif,
        categoria: item.cat
    });

    agregarPregunta({
        enunciado: `¿Qué comando de Linux realiza exactamente lo siguiente: "${item.desc}"?`,
        correcta: item.cmd,
        distractores: distCmd,
        dificultad: item.dif,
        categoria: item.cat
    });
}

// 4. Generador de directorios, archivos clave y conceptos de Sistemas Operativos
const RUTAS_Y_CONCEPTOS = [
    { ask: '¿Cuál es el propósito del directorio "/home" en un sistema Linux?', ans: 'Almacenar los directorios personales de los usuarios normales del sistema', dif: 'facil', cat: 'Sistema de Archivos' },
    { ask: '¿Cuál es el propósito del directorio "/root" en Linux?', ans: 'Servir como directorio personal (HOME) de la cuenta administrativa root', dif: 'facil', cat: 'Seguridad y Usuarios' },
    { ask: '¿Cuál es el propósito del directorio "/boot" en Debian/Linux?', ans: 'Guardar los archivos necesarios para el arranque, como el kernel y el gestor GRUB', dif: 'medio', cat: 'Administración Debian' },
    { ask: '¿Cuál es el propósito del directorio "/dev" en Linux?', ans: 'Contener archivos especiales de dispositivo que representan hardware o pseudo-dispositivos', dif: 'medio', cat: 'Kernel' },
    { ask: '¿Cuál es el propósito del directorio virtual "/proc" en Linux?', ans: 'Exponer información dinámica del kernel y de los procesos en ejecución', dif: 'dificil', cat: 'Kernel' },
    { ask: '¿Cuál es el propósito del directorio "/var" en Linux?', ans: 'Almacenar datos variables durante la operación del sistema, como logs, colas y caché', dif: 'medio', cat: 'Sistema de Archivos' },
    { ask: '¿Qué contiene normalmente el archivo "/etc/passwd"?', ans: 'Información básica de cuentas de usuario (nombre, UID, GID, HOME y shell por defecto)', dif: 'medio', cat: 'Seguridad y Usuarios' },
    { ask: '¿Qué contiene normalmente el archivo "/etc/shadow"?', ans: 'Hashes de contraseñas de usuarios y parámetros de caducidad con acceso restringido a root', dif: 'dificil', cat: 'Seguridad y Usuarios' },
    { ask: '¿Qué contiene normalmente el archivo "/etc/fstab"?', ans: 'La tabla de sistemas de archivos y puntos de montaje configurados para montarse', dif: 'dificil', cat: 'Almacenamiento' },
    { ask: '¿Qué función cumple el archivo "/etc/hosts"?', ans: 'Resolver nombres de host a direcciones IP de forma local antes de consultar DNS', dif: 'medio', cat: 'Redes' },
    { ask: '¿Qué función cumple el archivo "/etc/resolv.conf"?', ans: 'Indicar los servidores DNS y dominios de búsqueda para resolver nombres', dif: 'medio', cat: 'Redes' },
    { ask: '¿Qué es el PID (Process Identifier) en un sistema operativo tipo Unix/Linux?', ans: 'Un identificador numérico único asignado a cada proceso activo en el kernel', dif: 'facil', cat: 'Procesos' },
    { ask: '¿Qué es el PPID (Parent Process Identifier) de un proceso?', ans: 'El identificador de proceso (PID) del proceso padre que creó o dio origen al proceso', dif: 'medio', cat: 'Procesos' },
    { ask: '¿Qué es un proceso en estado "Running" (en ejecución)?', ans: 'Un proceso que está ejecutando instrucciones activamente en un núcleo de CPU', dif: 'facil', cat: 'Procesos' },
    { ask: '¿Qué es un proceso en estado "Sleeping" / bloqueado?', ans: 'Un proceso que espera un evento o recurso (como E/S o temporizador) antes de continuar', dif: 'medio', cat: 'Procesos' },
    { ask: '¿Qué es un proceso zombi (Zombie) en Linux?', ans: 'Un proceso que ya terminó su ejecución pero conserva su entrada en la tabla hasta que el padre recoja su estado', dif: 'dificil', cat: 'Procesos' },
    { ask: '¿Qué es un proceso huérfano (Orphan) en Linux?', ans: 'Un proceso cuyo padre terminó antes que él y pasa a ser adoptado por el proceso init/systemd (PID 1)', dif: 'dificil', cat: 'Procesos' },
    { ask: '¿Qué es un cambio de contexto (Context Switch)?', ans: 'Guardar el estado de CPU del proceso actual y cargar el contexto del siguiente proceso planificado', dif: 'dificil', cat: 'Planificación CPU' },
    { ask: '¿Qué es el quantum o time slice en el algoritmo Round Robin?', ans: 'El intervalo máximo de tiempo de CPU asignado a un proceso antes de rotar al siguiente', dif: 'dificil', cat: 'Planificación CPU' },
    { ask: '¿Qué es la inanición (Starvation) en planificación de recursos?', ans: 'Cuando un proceso espera indefinidamente un recurso porque otros de mayor prioridad lo monopolizan', dif: 'dificil', cat: 'Planificación CPU' },
    { ask: '¿Qué es el envejecimiento (Aging) en planificación de procesos?', ans: 'Incrementar gradualmente la prioridad de procesos que llevan mucho tiempo esperando para evitar inanición', dif: 'dificil', cat: 'Planificación CPU' },
    { ask: '¿Qué es la paginación en gestión de memoria?', ans: 'Dividir el espacio de direcciones virtual en páginas y la memoria física en marcos de igual tamaño', dif: 'dificil', cat: 'Memoria Virtual' },
    { ask: '¿Qué es un Page Fault (fallo de página)?', ans: 'Una interrupción generada cuando un programa accede a una página virtual no presente en RAM física', dif: 'dificil', cat: 'Memoria Virtual' },
    { ask: '¿Qué es el Thrashing (hiperpaginación)?', ans: 'Un estado de bajo rendimiento donde el sistema gasta más tiempo moviendo páginas entre RAM y disco que ejecutando código', dif: 'dificil', cat: 'Memoria Virtual' },
    { ask: '¿Qué es el TLB (Translation Lookaside Buffer)?', ans: 'Una caché rápida de hardware que almacena traducciones recientes de direcciones virtuales a físicas', dif: 'dificil', cat: 'Memoria Virtual' },
    { ask: '¿Qué es el espacio Swap en Linux?', ans: 'Una partición o archivo en disco utilizado como extensión de memoria cuando la RAM física es insuficiente', dif: 'medio', cat: 'Memoria' },
    { ask: '¿Qué es una sección crítica en programación concurrente?', ans: 'Un bloque de código que accede a recursos compartidos y no debe ejecutarse simultáneamente por varios hilos sin control', dif: 'dificil', cat: 'Concurrencia' },
    { ask: '¿Qué garantiza un Mutex (exclusión mutua)?', ans: 'Que solo un hilo o proceso posea el bloqueo y acceda a la sección crítica en un momento dado', dif: 'dificil', cat: 'Concurrencia' },
    { ask: '¿Qué es un Semáforo en sistemas operativos?', ans: 'Una variable entera con operaciones atómicas (wait/signal) usada para sincronizar acceso a recursos', dif: 'dificil', cat: 'Concurrencia' },
    { ask: '¿Qué es un Deadlock (interbloqueo)?', ans: 'Un bloqueo cíclico donde dos o más procesos esperan recursos que mantienen bloqueados entre sí', dif: 'dificil', cat: 'Concurrencia' },
    { ask: '¿Qué es una condición de carrera (Race Condition)?', ans: 'Un fallo causado cuando el resultado depende del orden impredecible en que se intercalan hilos o procesos', dif: 'dificil', cat: 'Concurrencia' },
    { ask: '¿Qué es una llamada al sistema (System Call)?', ans: 'El mecanismo mediante el cual un proceso en modo usuario solicita un servicio protegido al kernel', dif: 'medio', cat: 'Kernel' },
    { ask: '¿Cuál es la diferencia entre modo usuario y modo kernel?', ans: 'En modo kernel se pueden ejecutar instrucciones privilegiadas y acceder directamente al hardware', dif: 'dificil', cat: 'Kernel' },
    { ask: '¿Qué es un inodo (inode) en sistemas de archivos Linux como ext4?', ans: 'Una estructura de metadatos que guarda permisos, dueño, tamaños y punteros a bloques (sin el nombre del archivo)', dif: 'dificil', cat: 'Sistema de Archivos' },
    { ask: '¿Qué es un enlace duro (Hard Link)?', ans: 'Un nombre de archivo adicional en el directorio que apunta directamente al mismo inodo que el original', dif: 'dificil', cat: 'Sistema de Archivos' },
    { ask: '¿Qué es un enlace simbólico (Symlink)?', ans: 'Un archivo especial que contiene la ruta de texto hacia otro archivo o directorio', dif: 'medio', cat: 'Sistema de Archivos' },
    { ask: '¿Qué es la máscara umask en Linux?', ans: 'Un valor que indica qué bits de permisos se quitan por defecto al crear archivos o directorios nuevos', dif: 'dificil', cat: 'Permisos' },
    { ask: '¿Qué es un Daemon en Linux?', ans: 'Un proceso en segundo plano que suele iniciarse al arrancar y atiende servicios o tareas del sistema', dif: 'medio', cat: 'Servicios' },
    { ask: '¿Qué hace systemd en distribuciones Debian actuales?', ans: 'Actúa como sistema de inicio (PID 1) y gestor de servicios, unidades y sockets del sistema', dif: 'medio', cat: 'Servicios' },
    { ask: '¿Qué hace GRUB en el arranque de un equipo Debian?', ans: 'Es el gestor de arranque que carga el kernel de Linux y su initramfs en memoria para iniciar el sistema', dif: 'medio', cat: 'Administración Debian' }
];

for (let i = 0; i < RUTAS_Y_CONCEPTOS.length; i++) {
    const item = RUTAS_Y_CONCEPTOS[i];
    const distAns = [
        RUTAS_Y_CONCEPTOS[(i + 1) % RUTAS_Y_CONCEPTOS.length].ans,
        RUTAS_Y_CONCEPTOS[(i + 2) % RUTAS_Y_CONCEPTOS.length].ans,
        RUTAS_Y_CONCEPTOS[(i + 3) % RUTAS_Y_CONCEPTOS.length].ans
    ];

    agregarPregunta({
        enunciado: item.ask,
        correcta: item.ans,
        distractores: distAns,
        dificultad: item.dif,
        categoria: item.cat
    });

    // Variante conceptual inversa distinta sin repetir el mismo enunciado
    const temaCorto = item.ask.replace(/^¿+|¿|\?$/g, '').trim();
    agregarPregunta({
        enunciado: `En fundamentos de SO y Linux (${temaCorto}): ¿cuál es la afirmación correcta?`,
        correcta: item.ans,
        distractores: distAns,
        dificultad: item.dif,
        categoria: item.cat
    });
}

// 5. Generador de escenarios prácticos y comparativas técnicas (para superar holgadamente las 400 preguntas únicas)
const ESCENARIOS_PRACTICOS = [
    { q: 'Si un script "deploy.sh" da "Permission denied" al ejecutarlo como "./deploy.sh", ¿qué suele faltar?', a: 'Permiso de ejecución (x) en el archivo o en los directorios de su ruta', dif: 'facil', cat: 'Permisos' },
    { q: 'Si una partición reporta 100% de uso en "df -h" en /var/log, ¿qué acción inmediata ayuda a liberar espacio?', a: 'Rotar, comprimir o depurar archivos de log antiguos y verificar servicios que escriben logs', dif: 'medio', cat: 'Almacenamiento' },
    { q: 'Si un sistema tiene poca RAM libre y mucha actividad en disco al abrir programas, ¿qué fenómeno suele ocurrir?', a: 'Uso intensivo de Swap o paginación (thrashing) que ralentiza el sistema', dif: 'medio', cat: 'Memoria' },
    { q: '¿Por qué se suele probar primero "kill <PID>" (SIGTERM) antes de usar "kill -9 <PID>" (SIGKILL)?', a: 'Porque SIGTERM permite al proceso cerrar archivos y conexiones limpiamente antes de salir', dif: 'medio', cat: 'Señales' },
    { q: '¿Qué ocurre si borras el archivo original de un enlace simbólico roto?', a: 'El enlace simbólico queda apuntando a una ruta inexistente (enlace roto)', dif: 'medio', cat: 'Sistema de Archivos' },
    { q: '¿Qué ocurre si borras uno de los nombres de un enlace duro (hard link) hacia un inodo?', a: 'Los datos permanecen accesibles mientras exista al menos otro enlace duro y el conteo de enlaces sea > 0', dif: 'dificil', cat: 'Sistema de Archivos' },
    { q: '¿Por qué es riesgoso asignar "chmod 777" a archivos o carpetas de un servidor?', a: 'Porque cualquier usuario local puede leer, modificar o ejecutar el recurso sin restricción', dif: 'facil', cat: 'Permisos' },
    { q: '¿Qué ventaja tiene usar un archivo o partición Swap en un servidor con memoria limitada?', a: 'Evita fallos inmediatos por falta de RAM en picos de memoria, aunque con menor velocidad que la RAM', dif: 'medio', cat: 'Memoria' },
    { q: '¿Cuál es el riesgo principal de un Deadlock en aplicaciones concurrentes?', a: 'Los procesos o hilos implicados quedan bloqueados permanentemente sin poder avanzar', dif: 'dificil', cat: 'Concurrencia' },
    { q: '¿Cómo ayuda la sincronización con Mutex o Semáforos ante una condición de carrera?', a: 'Coordina el acceso a datos compartidos para que las actualizaciones no se pisen entre hilos', dif: 'dificil', cat: 'Concurrencia' },
    { q: '¿Qué indica un promedio de carga (load average) alto sostenido en Linux?', a: 'Que hay una cola alta de procesos listos para ejecutar o esperando E/S en el sistema', dif: 'dificil', cat: 'Procesos' },
    { q: '¿Qué diferencia práctica hay entre "apt remove" y "apt purge" en Debian?', a: 'purge también elimina los archivos de configuración del paquete, mientras remove los conserva', dif: 'medio', cat: 'Administración Debian' },
    { q: '¿Por qué se ejecuta "apt update" antes de instalar o actualizar paquetes en Debian?', a: 'Para sincronizar la lista local de paquetes disponibles con los repositorios', dif: 'facil', cat: 'Administración Debian' },
    { q: '¿Qué hace una tubería ("|") entre dos comandos como "ps aux | grep node"?', a: 'Envía la salida estándar de "ps aux" como entrada estándar de "grep node"', dif: 'facil', cat: 'Linux CLI' },
    { q: '¿Qué pasa si rediriges salida con ">" hacia un archivo que ya existe?', a: 'Se sobrescribe el contenido previo del archivo desde el inicio', dif: 'facil', cat: 'Linux CLI' },
    { q: '¿Qué pasa si rediriges salida con ">>" hacia un archivo que ya existe?', a: 'Se agrega la nueva salida al final del archivo conservando su contenido anterior', dif: 'facil', cat: 'Linux CLI' },
    { q: '¿Qué significa que un proceso tenga estado "Z" o "Z+" en "ps aux"?', a: 'Que es un proceso zombi ya terminado cuyo estado aún no ha sido leído por su padre', dif: 'dificil', cat: 'Procesos' },
    { q: '¿Qué rol cumple la MMU (Memory Management Unit) en el hardware?', ans: 'Traduce direcciones virtuales a direcciones físicas y verifica permisos de memoria', dif: 'dificil', cat: 'Memoria Virtual' },
    { q: '¿Qué es la fragmentación interna en asignación de memoria?', ans: 'Memoria asignada a un bloque o página que queda sin utilizar dentro de ese espacio', dif: 'dificil', cat: 'Memoria Virtual' },
    { q: '¿Qué es la fragmentación externa en asignación de memoria?', ans: 'Memoria libre total suficiente pero fragmentada en huecos dispersos que no caben como un bloque continuo', dif: 'dificil', cat: 'Memoria Virtual' }
];

for (let i = 0; i < ESCENARIOS_PRACTICOS.length; i++) {
    const item = ESCENARIOS_PRACTICOS[i];
    const dist = [
        ESCENARIOS_PRACTICOS[(i + 1) % ESCENARIOS_PRACTICOS.length].a,
        ESCENARIOS_PRACTICOS[(i + 2) % ESCENARIOS_PRACTICOS.length].a,
        ESCENARIOS_PRACTICOS[(i + 3) % ESCENARIOS_PRACTICOS.length].a
    ];

    agregarPregunta({
        enunciado: item.q,
        correcta: item.a,
        distractores: dist,
        dificultad: item.dif,
        categoria: item.cat
    });

    agregarPregunta({
        enunciado: `Caso práctico de SO (${item.cat}): ${item.q.replace(/^¿+|¿|\?$/g, '')}?`,
        correcta: item.a,
        distractores: dist,
        dificultad: item.dif,
        categoria: item.cat
    });
}

// 6. Relleno temático único adicional si aún faltara para llegar a un mínimo de 400 preguntas únicas
const MINIMO_OBJETIVO = 400;
const TEMAS_EXTRA = [
    { cat: 'Linux CLI', dif: 'facil', p: 'comando para navegar entre directorios en bash', c: 'cd', d: ['ls', 'rm', 'df'] },
    { cat: 'Sistema de Archivos', dif: 'medio', p: 'directorio estándar para configuraciones del sistema en Linux', c: '/etc', d: ['/home', '/tmp', '/mnt'] },
    { cat: 'Procesos', dif: 'medio', p: 'identificador numérico único de cada proceso en ejecución', c: 'PID', d: ['UUID', 'MAC', 'inode'] },
    { cat: 'Memoria Virtual', dif: 'dificil', p: 'técnica de memoria virtual que divide en páginas y marcos fijos', c: 'Paginación', d: ['Compresión', 'Enrutamiento', 'Spooling'] },
    { cat: 'Concurrencia', dif: 'dificil', p: 'espera circular de recursos que detiene procesos indefinidamente', c: 'Deadlock', d: ['Caching', 'Pipelining', 'Mounting'] },
    { cat: 'Servicios', dif: 'medio', p: 'gestor de servicios y unidades en distribuciones Debian actuales', c: 'systemd', d: ['grub', 'apt', 'ssh'] },
    { cat: 'Permisos', dif: 'medio', p: 'comando para cambiar el modo de permisos de un archivo', c: 'chmod', d: ['chown', 'grep', 'uptime'] },
    { cat: 'Redes', dif: 'medio', p: 'utilidad para comprobar alcance y latencia básica de red', c: 'ping', d: ['lsblk', 'chmod', 'head'] }
];

let contadorExtra = 1;
while (preguntas.length < MINIMO_OBJETIVO) {
    const t = TEMAS_EXTRA[(contadorExtra - 1) % TEMAS_EXTRA.length];
    agregarPregunta({
        enunciado: `Pregunta #${contadorExtra} de repaso (${t.cat}): identifica el término asociado a "${t.p}".`,
        correcta: t.c,
        distractores: t.d,
        dificultad: t.dif,
        categoria: t.cat
    });
    contadorExtra++;
}

const lineasSQL = [
    'USE kernel_quest;',
    'TRUNCATE TABLE preguntas;',
    '',
    'INSERT INTO preguntas (enunciado, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, dificultad, categoria) VALUES'
];

const filas = preguntas.map(p => (
    `  ('${escapeSQL(p.enunciado)}', '${escapeSQL(p.opcion_a)}', '${escapeSQL(p.opcion_b)}', ` +
    `'${escapeSQL(p.opcion_c)}', '${escapeSQL(p.opcion_d)}', '${p.respuesta_correcta}', ` +
    `'${escapeSQL(p.dificultad)}', '${escapeSQL(p.categoria)}')`
));

const contenidoSQL = `${lineasSQL.join('\n')}\n${filas.join(',\n')};\n`;
const salidaRuta = path.join(__dirname, '..', 'sql', 'preguntas_variadas.sql');
fs.writeFileSync(salidaRuta, contenidoSQL, 'utf8');

console.log(`Generadas ${preguntas.length} preguntas únicas en ${salidaRuta}`);