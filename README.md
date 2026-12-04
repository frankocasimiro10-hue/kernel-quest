# Kernel Quest: Debian Cronicles — Mundo 2D & Combate de Sistemas Operativos

Videojuego multijugador en tiempo real con mundo 2D y duelos PvP por turnos impulsados por preguntas de **Sistemas Operativos y Linux**, desplegado sobre **Debian** con **Node.js**, **Socket.io** y **MariaDB**.

---

## 📑 Tabla de contenidos
1. [Descripción del proyecto](#descripción-del-proyecto)
2. [Características principales](#características-principales)
3. [Controles del juego](#controles-del-juego)
4. [Tecnologías utilizadas](#tecnologías-utilizadas)
5. [Requisitos previos](#requisitos-previos)
6. [Guía de instalación paso a paso](#guía-de-instalación-paso-a-paso)
7. [Credenciales de acceso](#credenciales-de-acceso)
8. [Configuración del sistema](#configuración-del-sistema)
9. [Arquitectura y análisis del código](#arquitectura-y-análisis-del-código)
10. [Estructura del proyecto](#estructura-del-proyecto)
11. [Base de datos](#base-de-datos)
12. [Reglas de negocio](#reglas-de-negocio)
13. [Solución de problemas](#solución-de-problemas)
14. [Historial de versiones](#historial-de-versiones)
15. [Autores](#autores)

---

## 📝 Descripción del proyecto
**Kernel Quest: Debian Cronicles** es una aplicación web interactiva diseñada para el curso de **Fundamentos de Sistemas Operativos**. Los jugadores ingresan a un mundo 2D dividido por zonas, eligen una facción y un rol de combate, y se enfrentan en duelos estratégicos donde cada habilidad especial requiere responder correctamente preguntas sobre Linux, gestión de procesos, memoria, concurrencia y administración de sistemas.

---

## ✨ Características principales
- **Mundo 2D multijugador en tiempo real** sincronizado a 20 FPS mediante WebSockets (`Socket.io`).
- **20 roles jugables** distribuidos en 5 ramas (Marcial, Arcana, Sagrada, Sigilo e Híbrida) más **1 clase oculta** con 1% de probabilidad de aparición (*Sabio de la Fuente Única*).
- **Sistema de combate táctico por turnos** con 4 escenarios aleatorios, ataques físicos/mágicos, buffs, debuffs, pasivas del Oráculo, despertar al borde de la muerte (<25% HP) y barra de contraataque.
- **Banco de preguntas** almacenado en MariaDB y clasificado por dificultad (`facil`, `medio`, `dificil`): el esquema incluye 5 preguntas de ejemplo, el seed variado contiene 400 filas y el servidor conserva 30 preguntas de respaldo local.
- **Temporizadores de combate:** 30 segundos para elegir o ejecutar una acción y derrota tras 90 segundos sin actividad.
- **Ranking animado** con saldo de puntos, victorias, derrotas y presencia en línea.
- **Chat global y de combate** con selección de canal y emojis.
- **Tienda de pasivas:** compra y equipa una mejora permanente con puntos de victoria; la curación completa en zona segura cuesta 10 puntos.
- **Mundo ampliado y misión de inicio:** mundo lógico de 1200×660, cámara adaptable, minimapa, cuatro NPC/estaciones con diálogos de orientación, comandos Linux y reglas PvP, y objetivos para conocer las zonas, la tienda y el ranking.
- **Interfaz adaptable a móviles:** cruceta táctil, HUD reordenado para pantallas pequeñas y guía de zonas minimizada al completar los cuatro objetivos, con opción para volver a abrirla.
- **Efectos visuales de combate** diferenciados para ataques, curaciones, mejoras, debilitaciones, veneno, purga, contraataques y fallos.
- **Persistencia** de puntuación, pasivas y resultados de combate mediante MariaDB.

---

## 🕹️ Controles del juego
- **WASD o flechas:** mover al personaje por el mundo.
- **Q:** hablar con una guía/estación cercana.
- **E:** retar al jugador cercano cuando sea válido.
- **Móviles:** usa la cruceta táctil en pantalla para moverte y los botones del HUD para las acciones disponibles.
- **Botones del panel del mundo:** abrir tienda y ranking, curarse en Ciudad Alianza o ver combates activos como espectador. Los espectadores pueden reaccionar y usar el chat del combate.
- **Guía de zonas:** al completar los cuatro objetivos, se minimiza para liberar espacio; pulsa **VER GUÍA** para desplegarla de nuevo.

---

## 🛠️ Tecnologías utilizadas
- **Sistema Operativo / Servidor:** Debian Linux (VirtualBox, SSH en puerto `2222`).
- **Backend:** Node.js, Express, Socket.io, `dotenv`, `cors`.
- **Base de Datos:** MariaDB Server + conector `mysql2/promise` (Pool de conexiones).
- **Frontend:** HTML5, CSS3 y JavaScript (cliente 2D en carpeta `public/`).
- **Herramientas de despliegue y control:** Git, GitHub, PuTTY y WinSCP.

---

## 📋 Requisitos previos
Antes de instalar el proyecto, asegúrate de contar con:
- **Node.js** (v18 o superior) y **npm**.
- **MariaDB Server** instalado y en ejecución.
- **Git** instalado.
- Acceso al puerto **3000** (o reenvío de puertos configurado en VirtualBox: anfitrión `3000` → invitado `3000`).

---

## 🚀 Guía de instalación paso a paso

### 1. Clonar el repositorio
```bash
git clone https://github.com/frankocasimiro10-hue/kernel-quest.git
cd kernel-quest
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Crear la base de datos y el usuario en MariaDB
```bash
sudo mariadb -e "CREATE DATABASE IF NOT EXISTS kernel_quest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE USER IF NOT EXISTS 'kernel_user'@'localhost' IDENTIFIED BY 'tu_password_aqui'; GRANT ALL PRIVILEGES ON kernel_quest.* TO 'kernel_user'@'localhost'; FLUSH PRIVILEGES;"
```

### 4. Importar el esquema y las preguntas
```bash
sudo mariadb < sql/database.sql
mariadb -u kernel_user -p < sql/preguntas_variadas.sql
```

`database.sql` crea las tablas y agrega 5 preguntas de ejemplo. `preguntas_variadas.sql` carga 400 filas y ejecuta `TRUNCATE TABLE preguntas`; haz una copia de seguridad si ya tienes preguntas que quieras conservar. El generador que produce ese archivo es `node scripts/generar_preguntas.js`.

**Aviso:** la revisión encontró valores `undefined` en el seed actual por un desajuste en los últimos casos del generador. Corrige el generador y valida el SQL antes de importar el seed.

### 5. Configurar variables de entorno
Copia la plantilla `.env.example` a `.env` y coloca tus credenciales reales:
```bash
cp .env.example .env
nano .env
```

Al iniciar, el servidor comprueba la conexión a MariaDB y prepara las estructuras de la tienda: agrega `usuarios.pasiva_equipada` si falta y crea `usuario_pasivas` si aún no existe. El usuario configurado necesita permisos `ALTER` y `CREATE` sobre `kernel_quest`. Si falta la tabla principal `usuarios`, importa `sql/database.sql`.

### 6. Iniciar el servidor
```bash
node server.js
```
Este comando inicia el juego en la máquina donde se ejecuta. Para probarlo localmente desde VS Code, abre **http://127.0.0.1:3000**. Para entrar a la instancia desplegada en Debian, no inicies otra copia local: usa el túnel SSH descrito en [Credenciales de acceso](#credenciales-de-acceso).

---

## 🔐 Credenciales de acceso
Las credenciales reales no se guardan en este README ni en el repositorio. `.env` está excluido en `.gitignore`.

### Acceso a la aplicación alojada en Debian mediante túnel SSH
El túnel conecta el puerto local de tu computadora con el puerto `3000` del servidor Node.js en Debian. En Windows, abre PowerShell y ejecuta:

```powershell
ssh -N -L 3000:127.0.0.1:3000 -p 2222 sistema@127.0.0.1
```

Esta configuración asume que VirtualBox reenvía el puerto anfitrión `2222` al puerto SSH `22` de Debian y que `node server.js` está activo en la VM escuchando en el puerto `3000`. Mantén esa ventana abierta y visita **http://127.0.0.1:3000**. Aunque la dirección del navegador usa `127.0.0.1`, el túnel lleva la conexión al servidor Debian; no inicia ni utiliza el servidor local de VS Code.

Si el puerto local `3000` ya está ocupado, usa otro puerto local, por ejemplo:

```powershell
ssh -N -L 3001:127.0.0.1:3000 -p 2222 sistema@127.0.0.1
```

En ese caso abre **http://127.0.0.1:3001**. Si Debian no está en una VM local, sustituye `127.0.0.1` después de `@` por la dirección del servidor SSH y usa el puerto SSH que corresponda.

- **Acceso SSH documentado:** usuario `sistema`, puerto anfitrión `2222`; autentícate con la contraseña o clave SSH que se configuró para ese usuario. No hay una contraseña predeterminada en el proyecto.
- **Acceso al juego:** no requiere cuenta ni contraseña; se ingresa con alias, facción y rol.
- **API de ranking por el túnel:** `http://127.0.0.1:3000/api/ranking` (o el puerto local elegido, como `3001`).
- **MariaDB:** `kernel_user` y su contraseña son credenciales internas de la aplicación, configuradas en `.env`; no son credenciales SSH ni de inicio de sesión del juego.

---

## ⚙️ Configuración del sistema
El proyecto utiliza un archivo `.env` en la raíz con las siguientes variables. `DB_PORT` es opcional; si no se define, se usa `3306`.

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=kernel_user
DB_PASS=tu_password_aqui
DB_NAME=kernel_quest
PORT=3000
```

Para dejar el servidor ejecutándose en segundo plano en Debian:
```bash
nohup node server.js > app.log 2>&1 &
```

---

## 🧩 Arquitectura y análisis del código
- **`server.js`:** Express sirve `public/` y los módulos compartidos en `/shared/`, publica el ranking en `/api/ranking` y mantiene el estado multijugador con Socket.IO. Sincroniza posiciones cada 50 ms y usa la física compartida para validar movimiento y zonas; conserva retos, combate, preguntas, tienda y persistencia.
- **`shared/constants.js` y `shared/physics.js`:** Contrato común entre Node.js y navegador para tamaño de tile, dimensiones/escala del mapa, límites de zona, colisión AABB de la muralla/portón y movimiento dentro del mapa.
- **`roles.js`:** Catálogo de 20 roles (4 por rama: Marcial, Arcana, Sagrada, Sigilo e Híbrida) y una clase oculta. Cada rol define estadísticas, lore, pasiva, debuff y menús de ataque, apoyo y debuff.
- **`db.js`:** Pool `mysql2/promise` configurado con `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS` y `DB_NAME`.
- **`public/index.html`:** Estructura las pantallas de selección, mundo y combate, más los modales de diálogo, tienda y ranking y el chat.
- **`public/client.js`:** Gestiona roles, sprites SVG, canvas y cámara que sigue al jugador, minimapa, controles táctiles, interacciones con NPC/estaciones, objetivos de bienvenida y guía minimizable, tienda, ranking, chat y efectos de combate.
- **Renderizado/red del cliente:** Conserva `imageSmoothingEnabled = false`, ordena entidades por Y, interpola posiciones remotas entre snapshots y desactiva el movimiento/interacción del juego cuando el foco está en un campo de texto.
- **`public/style.css`:** Tema pixel-art adaptable; organiza HUD, mapa, panel de objetivos, arena, efectos visuales, modales y chat para distintas pantallas.
- **`sql/database.sql`:** Esquema inicial de usuarios, pasivas, preguntas y combates, además de 5 preguntas de muestra.
- **`scripts/generar_preguntas.js`:** Construye el seed SQL a partir de preguntas base y variaciones sobre permisos, comandos, conceptos de sistemas operativos y casos prácticos.

### Revisión del seed de preguntas
El archivo `sql/preguntas_variadas.sql` contiene 400 filas y empieza con `TRUNCATE TABLE preguntas`, por lo que reemplaza el banco previo al importarlo. La revisión del código encontró un desajuste en los últimos tres casos de `ESCENARIOS_PRACTICOS`: usan la propiedad `ans`, pero el generador lee `a`. El seed actual incluye respuestas `undefined` y distractores de relleno en esas preguntas y algunas adyacentes. Corrige el generador y valida el SQL antes de regenerar o cargar ese seed en una base con datos que quieras conservar.

La conexión a MariaDB del servidor Debian no pudo validarse durante la revisión: respondió `AUTH_SWITCH_PLUGIN_ERROR` (`auth_gssapi_client`). Esto apunta a un método de autenticación incompatible con `mysql2`, no confirma un fallo del esquema. Consulta la solución de problemas para configurar una cuenta de aplicación con autenticación por contraseña.

---

## 📁 Estructura del proyecto
```text
kernel-quest/
├── docs/
│   └── Arquitectura_Juego_2D_PixelArt_Multijugador.docx
├── shared/
│   ├── constants.js               # Geometría, zonas y parámetros comunes
│   └── physics.js                 # Movimiento, límites y colisiones AABB
├── public/
│   ├── client.js                  # Cliente: mundo, combate, chat, tienda y ranking
│   ├── index.html                 # Pantallas y modales
│   ├── style.css                  # Estilos adaptables pixel-art
│   └── logo.svg                   # Identidad visual
├── scripts/
│   └── generar_preguntas.js       # Generador del seed SQL variado
├── sql/
│   ├── database.sql               # Esquema y preguntas de ejemplo
│   └── preguntas_variadas.sql    # Seed de 400 filas (reemplaza preguntas existentes)
├── .env.example                   # Plantilla de variables de entorno
├── .gitignore                     # Excluye node_modules y .env
├── db.js                          # Pool de conexión a MariaDB
├── package-lock.json              # Versiones resueltas de dependencias
├── package.json                   # Dependencias y metadatos de Node.js
├── roles.js                       # Catálogo de clases y habilidades
├── server.js                      # Servidor Express + Socket.io + lógica del juego
└── README.md                      # Documentación principal
```

---

## 🗄️ Base de datos
La base de datos **`kernel_quest`** en MariaDB utiliza 4 tablas:

| Tabla | Descripción | Campos clave |
| :--- | :--- | :--- |
| **`usuarios`** | Alias y estadísticas; `puntos` es la puntuación del ranking y el saldo gastable | `id`, `username`, `puntos`, `pasiva_equipada`, `victorias`, `derrotas` |
| **`usuario_pasivas`** | Pasivas compradas permanentemente por los jugadores | `usuario_id`, `pasiva_id`, `adquirida_en` |
| **`preguntas`** | Preguntas de muestra y banco de preguntas del juego | `id`, `enunciado`, `opcion_a..d`, `respuesta_correcta`, `dificultad`, `categoria` |
| **`combates`** | Historial de duelos finalizados | `id`, `jugador1_id`, `jugador2_id`, `ganador_id`, `puntos_ganados` |

---

## 📜 Reglas de negocio
1. **Zonas del mapa:**
   - **Zona 1 (Ciudad Alianza):** Zona segura; el PvP está desactivado. La curación completa cuesta 10 puntos.
   - **Zona 2 (Territorio Belicista):** Solo se permite retar a jugadores de la facción contraria (*La Alianza* vs *Renegados*).
   - **Zona 3 (Zona de Caos):** PvP libre entre cualquier jugador. El Oráculo aparece con 40% de probabilidad en las zonas 1–2 y 65% en la zona 3.
2. **Duelos y preguntas:** Las habilidades especiales requieren responder correctamente una pregunta acorde a su dificultad (`facil`, `medio` o `dificil`). Fallar carga la barra de contraataque del rival.
3. **Tiempo:** Cada fase de acción o respuesta dura hasta **30 segundos**. Si un jugador pasa **90 segundos** sin actuar, pierde por inactividad. Agotar el tiempo de una fase consume el turno.
4. **Puntuación:** Al finalizar un combate, el ganador suma **+25 puntos** y **+1 victoria**; el perdedor registra **+1 derrota** y reaparece en Ciudad Alianza con el 50% de HP. Retirarse también registra una derrota.
5. **Tienda y curación:** Los puntos compran pasivas permanentes (Filo del Kernel: 50; Muro Firewall: 50; Caché Cron: 75). Se equipa una pasiva antes del duelo. Curarse al máximo en Ciudad Alianza cuesta **10 puntos**; los gastos descuentan el saldo que aparece en el ranking.
6. **Clase Oculta:** Al ingresar al mundo existe un **1% de probabilidad** de despertar automáticamente la clase *Sabio de la Fuente Única*.
7. **Exploración guiada:** Hay cuatro guías/estaciones: Ada, Terminal · Lab SO, Núcleo y Cronista. La misión tiene cuatro objetivos; hablar con tres guías/estaciones completa el primero. Los otros objetivos se completan al revisar la tienda, consultar el ranking y visitar ambas zonas PvP. El progreso se guarda solo en el cliente y se reinicia al volver a entrar al mundo.

---

## 🔧 Solución de problemas
- **`Error: Access denied for user 'root'@'localhost'`:** Verifica que el archivo `.env` exista y tenga configurado `DB_USER=kernel_user` y la contraseña correcta de MariaDB.
- **No carga la tienda en Debian:** Revisa el log de `node server.js` para distinguir conexión, credenciales, base inexistente o esquema/permisos. Comprueba MariaDB y las tablas con:
  ```bash
  sudo systemctl status mariadb
  mariadb -u kernel_user -p kernel_quest -e "SELECT 1; SHOW COLUMNS FROM usuarios LIKE 'pasiva_equipada'; SHOW TABLES LIKE 'usuario_pasivas';"
  ```
  Confirma que `.env` tenga `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASS`. La cuenta necesita permisos `ALTER` y `CREATE` para la migración automática; si `usuarios` no existe, importa `sql/database.sql`.
- **El log muestra `AUTH_SWITCH_PLUGIN_ERROR` o `auth_gssapi_client`:** el usuario de MariaDB está configurado con GSSAPI, que `mysql2` no admite. No uses `root`; crea o convierte una cuenta dedicada con autenticación por contraseña y configura sus credenciales en `.env`:
  ```sql
  CREATE USER IF NOT EXISTS 'kernel_user'@'localhost'
    IDENTIFIED BY 'CAMBIA_ESTA_CLAVE';
  ALTER USER 'kernel_user'@'localhost'
    IDENTIFIED VIA mysql_native_password USING PASSWORD('CAMBIA_ESTA_CLAVE');
  GRANT ALL PRIVILEGES ON kernel_quest.* TO 'kernel_user'@'localhost';
  FLUSH PRIVILEGES;
  ```
  Usa la misma contraseña en `DB_PASS` y reinicia `node server.js`.
- **El navegador no carga `http://localhost:3000`:** Confirma que `node server.js` esté activo en Debian y que el reenvío de puertos en VirtualBox (`3000 -> 3000`) esté habilitado.
- **El túnel SSH no conecta:** Comprueba que VirtualBox reenvíe el puerto anfitrión `2222` al puerto `22` de Debian, que el usuario SSH sea correcto y que el servicio SSH esté activo. No desactives la verificación de la clave del servidor; verifica la huella del host antes de aceptarla.
- **La selección de personajes no carga o `/shared/` responde 404:** La VM puede estar sirviendo una copia anterior del proyecto. Sincroniza `server.js`, `public/client.js`, `public/index.html` y `shared/` en Debian, reinicia Node y confirma que `/shared/constants.js` y `/shared/physics.js` respondan correctamente.
- **No se carga el banco de preguntas:** Comprueba el conteo en MariaDB con:
  ```bash
  mariadb -u kernel_user -p kernel_quest -e "SELECT COUNT(*) FROM preguntas;"
  ```
- Con el esquema inicial se esperan 5 preguntas de ejemplo; el seed variado tiene 400 filas, pero debe corregirse y validarse antes de importarlo.
- **Puerto 3000 ocupado:** Cambia `PORT` en `.env` y reinicia el servidor.

---

## 🏷️ Historial de versiones

Estos hitos resumen la evolución funcional documentada del proyecto; no representan necesariamente fechas de publicación ni versiones desplegadas en Debian.

### v1.0 — Base jugable
- Servidor web y comunicación multijugador en tiempo real.
- Selección de alias, facción y rol; cinco ramas con 20 roles y una clase oculta.
- Mundo dividido en zonas y reglas iniciales de movimiento y PvP.

### v1.1 — Combate y progresión
- Duelos por turnos con preguntas de Sistemas Operativos, habilidades, temporizadores y contraataques.
- Puntos, victorias/derrotas, ranking, chat y persistencia de resultados.
- Tienda de pasivas y curación en la zona segura, respaldadas por MariaDB.

### v1.2 — Exploración guiada
- Ampliación del mundo, cámara adaptable y minimapa.
- NPC y estaciones con diálogos de orientación sobre el mundo, Linux y las reglas de combate.
- Objetivos de bienvenida para explorar zonas e interactuar con la tienda y el ranking.

### v1.3 — Simulación compartida
- Constantes y reglas de movimiento, límites, zonas y colisiones compartidas entre servidor y cliente en `shared/`.
- Renderizado pixel-art sin suavizado, orden de dibujo por eje Y e interpolación de jugadores remotos.
- Bloqueo de controles de juego cuando el foco está en campos de texto y respaldo para conservar la selección si no se cargan los módulos compartidos.
- La versión del repositorio debe sincronizarse con Debian para que estos cambios estén disponibles en el servidor desplegado.

### v1.4 — Adaptación móvil y combate (actual)
- Cruceta táctil y HUD adaptable a móviles; la guía de zonas se minimiza automáticamente al completar todos sus objetivos y puede volver a desplegarse.
- Chat y reacciones disponibles para espectadores de combates, con acceso al chat integrado en las interfaces del mapa y del combate.
- Efectos visuales diferenciados según la acción de combate y reasignación de teclas: **Q** para dialogar y **E** para retar.

## 👥 Autores
- **Franco Antony Casimiro Coronado** — Desarrollo, integración de base de datos y despliegue en Debian ([@frankocasimiro10-hue](https://github.com/frankocasimiro10-hue))
- **Ramos Arzapalo Josepth Cesar** — Diseño de lore, narrativa y personajes