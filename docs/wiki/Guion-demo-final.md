# Guion de la demo final

Recorrido de unos **15 minutos** que cuenta GymTrack como lo vive la gente del gimnasio: el instructor evalúa y arma la rutina, la deportista entrena con el celular y reserva, y el personal de deportes administra los horarios (GYMM-36).

> Completa la columna **Quién** con el nombre de cada integrante antes del ensayo. Cada bloque dice qué hacer en pantalla y la idea que tiene que quedar; no hace falta decirlo palabra por palabra.

## Antes de la demo

### Dónde se presenta

| Opción | Cuándo usarla |
| ------ | ------------- |
| **Modo demo en el portátil** (`pnpm demo`, ver [README](../../README.md#probar-la-app-en-un-minuto-modo-demo)) | La opción principal. No depende de Supabase ni de Render, y los datos son los del seed. |
| **Producción (Vercel + Render)** | Solo si el API de Render responde en `/api/health` el día anterior. Hoy depende del proyecto de Supabase. |
| **GitHub Codespaces** | Si el portátil falla. El puerto 5173 da una URL con HTTPS que también abre en un celular. |

### Dos pantallas

- **Celular (deportista):** Chrome en el portátil con DevTools en modo dispositivo (Pixel 7 o iPhone), o un celular real si se usa producción o Codespaces. Sesión de `deportista@gymtrack.test` (Daniela).
- **Computador (personal):** otra ventana de Chrome, en ventana de incógnito para que la sesión no se mezcle, con `instructor@gymtrack.test` (Iván). Para el bloque 6, `deportes@gymtrack.test` (Paula).

Todas las cuentas usan la contraseña `gymtrack-demo`.

### Datos de la demo en producción

Si se presenta en producción (Vercel + Render), el historial de los deportistas de prueba se carga con un botón, también desde el celular:

| Cuenta | Para mostrar |
| --- | --- |
| `deportista@gymtrack.test` (Daniela) | El guion: 3 evaluaciones y 8 sesiones del Día 1. |
| `deportista3@gymtrack.test` (Valentina) | Pérdida de peso y grasa: 4 evaluaciones (72,4 → 67,9 kg; cintura −5,5 cm) y 14 sesiones en circuito. |
| `deportista4@gymtrack.test` (Mateo) | Ganancia de fuerza: 4 evaluaciones (+3,9 kg, brazo +2,6 cm) y 18 sesiones en pirámide (sentadilla 60 → 85 kg). |
| `deportista5@gymtrack.test` (Laura) | Alguien que recién empieza: 2 evaluaciones y 4 sesiones. |

1. **Una sola vez:** en GitHub, *Settings → Secrets and variables → Actions → New repository secret*, crear `DATABASE_URL` con el mismo valor que tiene el API en Render (*Render → gymtrack-api → Environment*). Para crear también las cuentas de inicio de sesión de los deportistas nuevos: `DIRECT_URL` (pooler en modo sesión, puerto 5432), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `SEED_PASSWORD`.
2. **Actions → Cargar datos de la demo → Run workflow.** Tarda unos 2 minutos y se puede repetir sin duplicar nada.

### El día anterior

- [ ] Actualizar `main`, `pnpm install` y correr `pnpm demo` de principio a fin una vez.
- [ ] Hacer el ensayo completo con el cronómetro y anotar el tiempo de cada bloque.
- [ ] Revisar que el seed trae el historial de Daniela: **Progreso** con Sentadilla, Peso muerto y Hip thrust (8 sesiones, del 13 de octubre al 1 de diciembre) y **Ficha física** con 3 evaluaciones. Ya no hace falta entrenar antes para llenar Progreso.
- [ ] Grabar un video corto de cada bloque como plan B.
- [ ] Si se va a mostrar la instalación en un celular real, dejar la PWA instalada desde la URL con HTTPS (en Android: menú ⋮ → **Instalar app**; en iPhone, Safari: **Compartir → Agregar a inicio**).

### 30 minutos antes

- [ ] Abrir Docker Desktop y correr `pnpm demo`. Esperar a que http://localhost:5173/api/health responda `"status":"ok"`.
- [ ] Iniciar sesión en las dos ventanas y dejarlas en **Inicio** y en **Panel**.
- [ ] Cerrar cualquier sesión de entrenamiento abierta de Daniela (en **Entrenar**, si dice que hay una en curso, terminarla).
- [ ] Zoom del navegador al 125 % en la pantalla del personal para que se lea desde el fondo.
- [ ] Silenciar notificaciones del sistema.

Si el guion se ensaya varias veces con los mismos datos, la Ficha física y las rutinas anteriores se van llenando. Para volver al seed: `docker compose -f compose.demo.yaml down -v` y otra vez `pnpm demo`.

## El recorrido

### 0 · Apertura (1 min)

| Quién | Pantalla |
| ----- | -------- |
| | Ninguna, o la pantalla de inicio de sesión |

**La idea:** hoy la ficha de entrenamiento es un papel que el instructor llena a mano, nadie sabe cuánta gente hay en el gimnasio antes de ir y la cancha se aparta preguntando. GymTrack lleva todo eso al celular de la comunidad UNAL y al computador del personal.

### 1 · Entrar a la app (1 min) · GYMM-10, GYMM-18

| Quién | Pantalla |
| ----- | -------- |
| | Celular |

1. Mostrar el ícono de GymTrack en la pantalla de inicio del celular (o el modo dispositivo) y abrir la app: se ve a pantalla completa, sin barra del navegador.
2. Iniciar sesión con `deportista@gymtrack.test`.
3. En **Inicio**: el saludo, *Tu rutina de hoy*, el aforo del gimnasio y los accesos a Ficha física, Nutrición, Progreso y Catálogo.

**La idea:** es una PWA. Se instala desde el navegador sin pasar por una tienda de apps y la entrada usa el correo institucional (DT-05, DT-06).

### 2 · El instructor evalúa (2 min) · GYMM-13

| Quién | Pantalla |
| ----- | -------- |
| | Computador (Iván) |

1. **Panel → Evaluaciones**, buscar "Daniela" y abrirla. Se ven sus tres evaluaciones: 22 de septiembre, 20 de octubre y 24 de noviembre.
2. **Registrar evaluación**: Peso `61`, Talla `165`, Porcentaje de grasa `22`, Cintura `70`, Flexiones en 1 minuto `22`. **Guardar evaluación**.
3. Mostrar que la nueva queda arriba y que la anterior no cambió.
4. Opcional: escribir un peso imposible (por ejemplo `500`) para mostrar el mensaje de rango.

**La idea:** el historial nunca se modifica; cada evaluación es nueva y queda comparada con la anterior.

### 3 · La deportista ve el resultado (1 min) · GYMM-23, GYMM-25, GYMM-30

| Quién | Pantalla |
| ----- | -------- |
| | Celular |

1. **Ficha física**: la evaluación que acaba de registrar Iván.
2. **Nutrición**: calorías y macronutrientes recalculados con los 61 kg y el 22 % de grasa. Abrir *Cómo se calcula* y mostrar los tres pasos (Katch-McArdle, actividad y objetivo).

**La idea:** lo que registra el instructor le llega a la deportista al instante, y la app explica de dónde sale cada número (DT-07).

### 4 · El instructor asigna una rutina (2 min) · GYMM-12, GYMM-21, GYMM-22

| Quién | Pantalla |
| ----- | -------- |
| | Computador (Iván) |

1. **Panel → Rutinas**, abrir a Daniela: rutina vigente *Ficha de entrenamiento – 3 días*.
2. **Asignar rutina nueva → Copiar rutina vigente**. Nombre: `Fase 2`.
3. En el Día 1, cambiar las repeticiones de Sentadilla a `12-10-8-6` y el método a **Pirámide**. Agregar un ejercicio desde el catálogo.
4. **Asignar rutina**. La anterior pasa a *Rutinas anteriores*.
5. En el celular, abrir **Rutina**: ya aparece *Fase 2*.

**La idea:** la rutina sigue la ficha real del gimnasio (días, series, repeticiones, método y descanso; DT-12), pero el instructor ya no la vuelve a escribir cada mes.

### 5 · Entrenar con el celular (3 min) · GYMM-26, GYMM-43, GYMM-44, GYMM-45, GYMM-34, GYMM-35

| Quién | Pantalla |
| ----- | -------- |
| | Celular |

1. **Entrenar → Empezar a entrenar**. En Sentadilla se ve *La última vez: …* con las cargas del ensayo: la app propone esos valores.
2. Ajustar la carga y **Registrar serie 1**. La barra de progreso avanza.
3. **Sin conexión:** en DevTools, Network → *Offline* (en un celular real, modo avión). Registrar la serie 2. Aparece *Sin conexión con el servidor* y la serie queda guardada en el celular.
4. Volver a conectar: la serie se envía sola y el aviso desaparece.
5. **Terminar sesión → Sí, terminar sesión**.
6. **Progreso → Sentadilla**: la gráfica de carga sesión por sesión con la serie de hoy, y *Tus medidas* con las cuatro evaluaciones (las tres del seed y la de hoy). En el selector también están los tests de condición física.

**La idea:** en el gimnasio la señal va y viene, y ninguna serie se pierde ni se duplica (DT-14).

### 6 · Reservas y aforo en vivo (2,5 min) · GYMM-27, GYMM-28, GYMM-32, GYMM-33

| Quién | Pantalla |
| ----- | -------- |
| | Celular y computador |

1. Celular: **Reservas → Gimnasio**, reservar la franja en curso (se puede mientras no termine; DT-15).
2. Dejar a la vista, en el computador, **Inicio** en modo deportista (*Entrenar como deportista*) con el aforo del gimnasio.
3. Celular: **Registrar entrada**. En el computador el aforo sube a *1 persona dentro* sin recargar la página (WebSocket, DT-19). Luego **Registrar salida**.
4. Celular: **Reservas → Cancha sintética**, pasar a la semana siguiente y reservar una franja libre. Queda marcada como *Tuya*. Cancelarla: la franja queda libre al instante.

> El acceso y el aforo solo funcionan dentro del horario del gimnasio (lunes a viernes de 6:00 a 21:00, sábado de 8:00 a 13:00, hora de Colombia). Si la demo es fuera de ese horario, mostrar solo la reserva y explicar el aforo con el video del ensayo.

**La idea:** la persona sabe antes de salir si hay espacio, y el cupo se libera en cuanto alguien sale.

### 7 · El personal de deportes (1,5 min) · GYMM-20, GYMM-27, GYMM-47

| Quién | Pantalla |
| ----- | -------- |
| | Computador (Paula) |

1. Cerrar la sesión de Iván e iniciar con `deportes@gymtrack.test`. El panel solo muestra **Cupos** y **Cancha**.
2. **Cupos**: cambiar el cupo de una franja (por ejemplo de 30 a 20). Bajarlo no cancela las reservas que ya existen.
3. **Cancha**: deshabilitar una franja y mostrar en el celular que ya no aparece.
4. Escribir `/panel/rutinas` en la barra de direcciones: *No tienes permiso para ver esta pantalla*.

**La idea:** cada rol ve solo lo suyo, y el API lo valida aunque alguien escriba la URL a mano (DT-16).

### 8 · Cómo lo construimos (1,5 min) · GYMM-36

| Quién | Pantalla |
| ----- | -------- |
| | GitHub y la wiki |

- **Stack:** monorepo con pnpm, API en NestJS con Prisma y PostgreSQL, web en React con Vite como PWA (DT-01 a DT-04).
- **Proceso:** historias en Jira por sprint, una rama y un PR por historia, revisión de un compañero y PRs de menos de 400 líneas.
- **Calidad:** el CI de cada PR corre lint, tipos, pruebas unitarias del API y de la web, pruebas E2E del API y las pruebas E2E con Playwright en un celular emulado (DT-20). Mostrar un PR con todos los checks en verde.
- **Diseño:** un sistema de diseño propio, documentado en la wiki, revisado a 390 px en las 21 pantallas.

### 9 · Cierre (30 s)

Volver al celular, en **Inicio**. Resumir en una frase: la ficha, la rutina, el entrenamiento, las reservas y el aforo, en el bolsillo de cada deportista. Abrir preguntas.

## Si algo falla

| Problema | Qué hacer |
| -------- | --------- |
| `pnpm demo` no arranca | Revisar que Docker Desktop esté abierto. Si sigue, usar Codespaces o pasar al video. |
| Una pantalla muestra un error | Pulsar **Intentar de nuevo**. Si se repite, seguir con el bloque siguiente y mostrar el video del bloque. |
| *Empezar a entrenar* dice que ya hay una sesión | Terminar esa sesión y empezar otra. |
| No hay franjas para reservar hoy | Reservar en *Mañana* (gimnasio) o la semana siguiente (cancha). |
| El aforo no cambia | Recargar la pantalla del computador: la consulta HTTP muestra el valor aunque el WebSocket se haya cortado. |

## Preguntas que pueden hacer

- **¿Por qué una PWA y no una app nativa?** Un solo código para Android, iPhone y computador, se instala sin tienda y se actualiza sola (DT-03).
- **¿Cómo se conecta con las credenciales de la UNAL?** Por ahora se simulan con una tabla precargada; conectarlo al directorio real de la universidad es el siguiente paso (DT-06).
- **¿Qué pasa si dos personas reservan el último cupo a la vez?** El API bloquea la franja mientras cuenta las reservas, así que la segunda la encuentra llena (DT-15).
- **¿Las calorías son exactas?** Son una estimación con fórmulas generales y la app lo dice; no reemplazan a un profesional en nutrición (DT-07).
- **¿Qué falta?** Lo que quede en el backlog de Jira al cierre del Sprint 4.
