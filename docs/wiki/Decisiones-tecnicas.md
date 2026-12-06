# Registro de decisiones técnicas

Cada decisión que afecta a todo el equipo queda aquí: qué se decidió, por qué y qué implica.

- **Si una decisión cambia:** no la borres. Márcala como *Reemplazada por DT-XX* y agrega la nueva al final.
- **Estados:**
  - **Aceptada:** ya está en el código.
  - **Propuesta:** falta que el equipo la confirme.
  - **Reemplazada:** otra decisión la cambió.

| # | Decisión | Estado | Fecha |
| - | -------- | ------ | ----- |
| DT-01 | Monorepo con pnpm workspaces | Aceptada | 2026-09-28 |
| DT-02 | Backend en NestJS con Swagger | Aceptada | 2026-09-29 |
| DT-03 | Frontend en React + Vite + Tailwind como PWA | Aceptada | 2026-09-29 |
| DT-04 | PostgreSQL en Supabase con Prisma como ORM | Aceptada | 2026-09-29 |
| DT-05 | Autenticación con Supabase Auth, validada en el backend | Aceptada | 2026-09-29 |
| DT-06 | Simulación de las credenciales UNAL con una tabla precargada | Aceptada (implementación en GYMM-9) | 2026-09-23 |
| DT-07 | Fórmulas nutricionales: Katch-McArdle y Mifflin-St Jeor | Aceptada (implementación en GYMM-25 y GYMM-30); factores de objetivo y macros en **propuesta**, pendientes de validar | 2026-09-29 |
| DT-08 | Despliegue en Render (API) y Vercel (web) | Aceptada | 2026-09-29 |
| DT-09 | Diseño en Claude Design en lugar de Figma | Aceptada | 2026-09-29 |
| DT-11 | Rediseño visual minimalista y app responsive | Aceptada | 2026-10-04 |
| DT-12 | Rutinas por días y catálogo de la ficha del gimnasio | Aceptada | 2026-10-18 |
| DT-13 | Horarios de la cancha en hora de Colombia | Propuesta | 2026-10-20 |
| DT-14 | Registro de series sin conexión e idempotente | Propuesta | 2026-11-04 |
| DT-15 | Reglas de la reserva de cupo en el gimnasio | Propuesta | 2026-11-10 |
| DT-16 | Permisos por rol y panel del personal | Propuesta | 2026-11-21 |
| DT-17 | Acceso y ocupación del gimnasio (GYMM-32) | Aceptada | 2026-12-01 |
| DT-18 | Gráficas de progreso con Recharts, calculadas en la web | Aceptada | 2026-11-25 |
| DT-19 | Aforo actual del gimnasio (GYMM-33) | Propuesta | 2026-12-01 |
| DT-20 | Pruebas E2E de la web con Playwright sobre el modo demo (GYMM-36) | Propuesta | 2026-12-01 |
| DT-21 | Endurecimiento de seguridad antes de la demo final (GYMM-36) | Propuesta | 2026-12-06 |

---

## DT-01 · Monorepo con pnpm workspaces

**Decisión:** un solo repositorio con `apps/api` (backend), `apps/web` (frontend) y `packages/shared` (código compartido, como las fórmulas nutricionales). Usamos pnpm 12 y Node 24.

**Por qué:**
- Un solo PR puede cambiar el API y la pantalla que lo usa.
- Hay un solo CI.
- Tipos y fórmulas se comparten sin publicar paquetes.

**Implica:**
- Los scripts de la raíz (`pnpm lint`, `pnpm test`…) corren en todos los paquetes.
- Node 24.9 o superior es obligatorio, porque Jest necesita cargar los paquetes ESM de NestJS 12. Está en `.nvmrc`.

## DT-02 · Backend en NestJS con Swagger

**Decisión:** NestJS 12 + TypeScript. Todas las rutas van bajo `/api`, Swagger se sirve en `/api/docs` y el estado de salud en `/api/health`.

**Por qué:**
- Tiene estructura por módulos y validación de DTOs.
- Genera documentación OpenAPI automática, que el frontend usa como contrato.

**Implica:**
- Cada endpoint va documentado con decoradores de Swagger (ver [Definition of Done](Definition-of-Done.md)).
- Las pruebas usan Jest; las e2e usan Supertest con `PrismaService` simulado.

## DT-03 · Frontend en React + Vite + Tailwind como PWA

**Decisión:**
- React 19, Vite 8 y Tailwind CSS 4.
- React Router para las rutas y TanStack Query para los datos del servidor.
- `vite-plugin-pwa` para que la app se pueda instalar en el celular.

**Por qué:** la app se usa en el celular dentro del gimnasio. Una PWA se instala sin pasar por tiendas y abre aunque la señal sea mala. TanStack Query maneja el caché, los reintentos y los estados de carga.

**Implica:**
- Estructura por funcionalidad: `src/features/<épica>/`.
- El service worker nunca guarda en caché `/api`.
- La app avisa cuando hay una versión nueva en lugar de recargarse sola.

## DT-04 · PostgreSQL en Supabase con Prisma como ORM

**Decisión:**
- La base de datos es PostgreSQL en Supabase: proyecto `gymtrack-unal`, región us-east-1, plan gratuito.
- Accedemos con Prisma 7 y el adaptador `@prisma/adapter-pg`.

**Por qué:**
- Supabase trae PostgreSQL administrado, Auth y Realtime sin montar servidores.
- Prisma nos da tipos generados y migraciones versionadas.

**Implica:**
- Hay dos conexiones:
  - `DATABASE_URL`: pooler en modo transacción, puerto 6543. La usa el API.
  - `DIRECT_URL`: puerto 5432. La usan las migraciones y el seed.
- Las reglas que Prisma no puede expresar van en SQL dentro de las migraciones. Son la exclusión de reservas de cancha solapadas, una rutina vigente por usuario y los `CHECK` de rangos. Están documentadas en `docs/modelo-de-datos.md`.
- Todas las tablas tienen RLS activado **sin políticas**: la API REST pública de Supabase no expone datos y todo pasa por NestJS.
- No se usa PostgreSQL local ni Docker para desarrollar (acordado en GYMM-16). El CI sí usa un PostgreSQL temporal para validar las migraciones.

## DT-05 · Autenticación con Supabase Auth, validada en el backend

**Decisión:**
- El frontend inicia sesión con Supabase Auth (correo y contraseña) y envía el token JWT en cada petición (`Authorization: Bearer …`).
- NestJS valida el token y consulta el rol del usuario en la tabla `usuario`.

**Por qué:**
- No guardamos contraseñas ni implementamos recuperación de cuenta nosotros.
- La sesión se mantiene en el celular, como pide GYMM-10.

**Implica:**
- `usuario.id` es el mismo UUID que `auth.users.id` de Supabase.
- El rol (`DEPORTISTA`, `INSTRUCTOR`, `PERSONAL_DEPORTES`, `ADMIN`) vive en `usuario.rol`. También se copia en `app_metadata.rol` del token, pero **la fuente de verdad es la tabla**.
- **Cómo funciona (GYMM-10):**
  - En el API, un guard global (`apps/api/src/auth/auth.guard.ts`) exige un token válido en todas las rutas salvo las `@Publico()`.
  - El guard verifica la firma, el emisor (`<SUPABASE_URL>/auth/v1`), la audiencia `authenticated` y la expiración.
  - Luego carga el perfil de `usuario` y aplica `@Permisos(...)` ([DT-16](#dt-16--permisos-por-rol-y-panel-del-personal)).
  - Un perfil inexistente o inactivo responde 403.
- **Claves de firma:**
  - Si el proyecto usa claves asimétricas (ES256/RS256), el API las toma del JWKS público (`/auth/v1/.well-known/jwks.json`), sin compartir secretos.
  - Si aún usa el secreto heredado (HS256), hay que definir `SUPABASE_JWT_SECRET`.
- **En la web:**
  - `SesionProvider` guarda la sesión en el navegador (persistente y con renovación automática), pasa el token a `apiFetch` y carga el perfil con `GET /api/auth/yo`.
  - `RutaProtegida` manda al login a quien no tiene sesión y acepta `permiso` (o `personal`) para restringir pantallas ([DT-16](#dt-16--permisos-por-rol-y-panel-del-personal)).
- La clave `service_role` de Supabase solo se usa en el backend y en el seed, nunca en el frontend ni en el repositorio.

## DT-06 · Simulación de las credenciales UNAL con una tabla precargada

**Decisión:** no nos integramos con los sistemas de la Universidad. Usamos una tabla precargada con los usuarios que el gimnasio ya tiene (documento, correo, nombre).
- Solo se aceptan correos `@unal.edu.co`.
- Si el documento o el correo está en la tabla precargada, sus datos se asocian a la cuenta nueva.
- El rol por defecto es `DEPORTISTA`.

**Por qué:** no hay acceso a los servicios de identidad de la UNAL durante el proyecto. La tabla nos deja probar el flujo real de registro.

**Implica:**
- La integración real queda documentada como trabajo futuro con el área de TI.
- La tabla precargada y la validación del dominio todavía **no están en el esquema ni en el código de `main`**. Deben entrar con GYMM-9, con su migración.
- Los usuarios de prueba del seed usan `@gymtrack.test` a propósito, para no chocar con correos reales.

## DT-07 · Fórmulas nutricionales

**Decisión (aceptada):**
- Si el usuario tiene % de grasa registrado, la tasa metabólica basal (TMB) se calcula con **Katch-McArdle**.
- Si no lo tiene, se calcula con **Mifflin-St Jeor**.
- Luego se multiplica por el factor de actividad y se ajusta según el objetivo.

**Katch-McArdle:**

```
masa magra (kg) = peso × (1 − %grasa / 100)
TMB = 370 + 21,6 × masa magra
```

**Mifflin-St Jeor:**

```
hombres:  TMB = 10 × peso + 6,25 × talla(cm) − 5 × edad + 5
mujeres:  TMB = 10 × peso + 6,25 × talla(cm) − 5 × edad − 161
```

**Factor de actividad:**

| Nivel | Factor |
| ----- | ------ |
| sedentario | 1,2 |
| ligero | 1,375 |
| moderado | 1,55 |
| alto | 1,725 |
| muy alto | 1,9 |

**Ajuste por objetivo y macronutrientes (propuesta, para validar con un profesional en nutrición):**

| Objetivo | Calorías | Proteína | Grasas | Carbohidratos |
| -------- | -------- | -------- | ------ | ------------- |
| Mantener | ×1,00 | 1,6 g/kg | 25 % de las kcal | el resto |
| Ganar masa muscular | +10 % | 2,0 g/kg | 25 % | el resto |
| Perder grasa | −20 % | 2,2 g/kg | 25 % | el resto |

Ejemplo, con la deportista del seed: 62,5 kg, 24,5 % de grasa, actividad moderada y objetivo ganar masa muscular.
- TMB = 370 + 21,6 × 47,19 = 1.389 kcal.
- Con actividad moderada: × 1,55 = 2.153 kcal.
- Con el ajuste por objetivo: + 10 % ≈ **2.370 kcal**.
- Macros: 125 g de proteína, 66 g de grasas y 319 g de carbohidratos. Son los valores que aparecen en los wireframes.

**Implica:**
- Las fórmulas van en `packages/shared` con pruebas unitarias (GYMM-25 y GYMM-30).
- Mifflin-St Jeor necesita el sexo y la fecha de nacimiento. Si faltan, la app pide completar el perfil en lugar de adivinar.
- La pantalla siempre muestra el aviso: el cálculo no reemplaza la valoración de un profesional en nutrición.

**Cómo quedó en el código (GYMM-25):**
- `packages/shared/src/nutricion.ts` tiene las fórmulas, los factores de actividad y de objetivo, y `datosFaltantes`. Los factores de objetivo (×1,00, +10 %, −20 %) son los de la tabla de arriba y siguen **pendientes de validar** con un profesional en nutrición: si cambian, se cambian solo ahí y en sus pruebas.
- `GET /api/perfil/requerimiento-calorico` calcula el del usuario del token:
  - Peso, talla y % de grasa salen de su **evaluación más reciente**.
  - Edad (desde la fecha de nacimiento), sexo y objetivo salen del **perfil**.
  - El nivel de actividad sale del perfil; si la persona no lo ha elegido, se usa el que anotó el instructor en la evaluación.
  - Si falta algo responde **422** con `faltantes` (p. ej. `["sexo", "objetivo"]`) y un mensaje que los nombra. Con % de grasa no se piden talla, edad ni sexo, porque Katch-McArdle no los usa.
- Las kcal se redondean al entero solo al final. Por eso el ejemplo de arriba da 2.369 kcal (TMB 1.389, gasto con actividad 2.153).
- La pantalla Nutrición muestra el resultado y cómo se llegó a él (fórmula, factor de actividad y ajuste por objetivo), para que la persona entienda de dónde sale el número.

**Macronutrientes (GYMM-30):**
- `distribuirMacronutrientes` (en el mismo archivo) reparte las kcal del día con la tabla de arriba:
  - Proteína: g por kilo según el objetivo, en `PROTEINA_G_POR_KG`.
  - Grasas: 25 % de las kcal, en `FRACCION_GRASAS`.
  - Carbohidratos: lo que queda.
- Usa 4 kcal por gramo de proteína y de carbohidratos, y 9 kcal por gramo de grasa. Los gramos se redondean al entero.
- El ejemplo de arriba da 125 g de proteína, 66 g de grasas y 319 g de carbohidratos (21 %, 25 % y 54 %).
- Si la proteína y las grasas ya pasan de las calorías (muy poco probable), los carbohidratos quedan en 0 en lugar de ser negativos.
- El API los devuelve en `macronutrientes`, en la misma respuesta de `GET /api/perfil/requerimiento-calorico`. Así se recalculan con el mismo peso y objetivo, y la pantalla los vuelve a pedir al guardar el perfil.
- **Pendiente:** validar con un profesional en nutrición los g de proteína por objetivo y el 25 % de grasas, igual que los factores de objetivo. El equipo no lo ha hecho todavía (retrospectiva del Sprint 2, acción 6).

## DT-08 · Despliegue en Render (API) y Vercel (web)

**Decisión:**
- **API:** Render, plan gratuito, definido en `render.yaml`. Verifica `/api/health` en cada despliegue.
- **Web:** Vercel, con Root Directory `apps/web`. Crea una vista previa por cada PR.

**Por qué:** los dos tienen plan gratuito, despliegan solos desde `main` y se configuran como código.

**Implica:**
- En el plan gratuito, Render apaga el API tras 15 minutos sin uso, así que la primera petición tarda unos segundos.
- Las variables de entorno de producción se configuran en cada plataforma, nunca en el repo.
- El build no confía en los `postinstall`. El cliente de Prisma (`apps/api/src/generated/`) y `packages/shared/dist` no se suben al repo; se crean al instalar. Pero cuando Render o Vercel reutilizan la caché de `node_modules`, `pnpm install` responde que ya está al día y no los vuelve a crear. Por eso `render.yaml` corre `db:generate` y compila `api...`, y `vercel.json` compila `web...`: el `...` de pnpm compila primero los paquetes del workspace de los que dependen.

## DT-09 · Diseño en Claude Design en lugar de Figma

**Decisión:** los wireframes de GYMM-17 y el sistema de diseño (paleta, tipografía, componentes base) se hicieron en Claude Design.

**Por qué:** así el sistema de diseño salió de los mismos tokens del frontend, y diseño y código no se desalinean.

**Implica:**
- Los colores y las fuentes se cambian primero en `apps/web/src/index.css` y después se actualiza el sistema de diseño.
- Los enlaces son privados hasta que se comparten desde el menú Share.

## DT-10 · Modo demo local con un simulador de Supabase Auth

**Decisión:** `pnpm demo` (`scripts/demo/`) levanta la app completa sin el proyecto de Supabase:
- PostgreSQL local, en Docker o en Codespaces (`.devcontainer/`).
- Un simulador mínimo de Supabase Auth que firma tokens HS256 con un secreto público de la demo. El API ya los acepta por la vía del secreto heredado (DT-05).
- La web reenvía `/api` y `/auth/v1` para que todo funcione desde un solo puerto.

**Por qué:** probar un PR o mostrar el avance exigía las credenciales de la base compartida. Además, cada prueba ensuciaba los datos que usa todo el equipo.

**Implica:**
- La demo no reemplaza probar contra Supabase antes de desplegar: el simulador implementa solo el inicio de sesión con contraseña, la renovación y el cierre de sesión.
- Si la web empieza a usar otra función de Supabase Auth (p. ej. recuperar contraseña), hay que agregarla al simulador o la demo fallará en esa pantalla.
- El secreto y la contraseña de la demo son públicos a propósito. El script se niega a correr contra una URL de Supabase.

## DT-11 · Rediseño visual minimalista y app responsive

**Decisión:**
- Paleta en blanco y negro con un solo acento: el verde del logo de la universidad (`#94B43B`). Se usa para Entrenar y para lo que la persona eligió, siempre con texto negro encima (el blanco no alcanza el contraste mínimo).
- Tipografía Archivo (variable, con eje de ancho) en lugar de Barlow. Los titulares son estrechos, gruesos y en mayúsculas (utilidad `titular` de `index.css`); el texto va a ancho normal.
- La app es responsive, con tres tamaños de referencia (prefijos de Tailwind):
  - Celular (menos de 768 px): una columna y barra de navegación abajo.
  - Tableta (`md:`, desde 768 px): más ancho y listas en dos columnas; la barra sigue abajo.
  - Computador (`lg:`, desde 1024 px): barra superior con el logo de la universidad.
  - El manifest de la PWA ya no fija la orientación vertical.
- Ícono de la PWA: GYMTRACK en blanco sobre negro (`apps/web/public/logo.svg`, con las letras convertidas a trazos). Dentro de la app se usa el logo de la Universidad Nacional (`apps/web/src/assets/logo-unal.webp`).

**Por qué:** el equipo pidió un estilo minimalista y profesional, al estilo de las apps de Nike o Adidas, y que la app también sirva en computador.

**Implica:**
- El sistema de diseño en Claude Design se rehízo con los tokens nuevos (DT-09). El enlace está en el [inicio de la wiki](Home.md).
- Los campos de formulario conservan un borde fino con contraste 3:1 para que se distingan del fondo.
- El uso del logo de la universidad debe seguir su manual de identidad visual.
- Cada pantalla se prueba a 390 px (celular), 768 px (tableta) y 1280 px (computador).

## DT-12 · Rutinas por días y catálogo de la ficha del gimnasio

**Decisión:**
- Cada ejercicio de una rutina lleva un `dia` (1 a 7) y la rutina se arma por días (Día 1, Día 2…), igual que la ficha de entrenamiento personalizado del Centro de Acondicionamiento: el número que el instructor escribe junto a cada ejercicio es el día en que se hace ("3-1" = días 3 y 1).
- Un ejercicio puede repetirse en días distintos, pero no dos veces el mismo día.
- El catálogo del seed son los 71 ejercicios de la ficha, con sus nombres. Las zonas de la ficha se asignan al grupo muscular más cercano: Muslo → cuádriceps o isquiotibiales, Cadera → glúteos.
- "Cuerpo completo" ya no se ofrece en los filtros ni al crear ejercicios; sigue en la base solo por ejercicios antiguos.
- Al asignar una rutina nueva, la anterior deja de estar vigente en la misma transacción (GYMM-21).

**Por qué:** que la app lleve las mismas rutinas que el gimnasio ya usa en papel.

**Implica:**
- Los días van seguidos desde el 1: el API rechaza una rutina con huecos (p. ej. días 1 y 3 sin el 2).
- Los ejercicios del catálogo de prueba anterior quedan desactivados, no borrados.
- Algunos ejercicios con nombre propio del gimnasio (Voladora, Copa, Cabina pecho…) no tienen descripción: la escribe un instructor desde el catálogo.

## DT-13 · Horarios de la cancha en hora de Colombia

**Decisión:**
- Las franjas (`franja_cancha.hora_inicio`/`hora_fin`, tipo `time`) son horas de Colombia: "14:00" son las 2 p. m. en Manizales.
- Colombia está en UTC−5 todo el año (no tiene horario de verano), así que el API convierte con un desfase fijo de 5 horas, sin librerías de zonas horarias. Las funciones están en `apps/api/src/cancha/cancha.horario.ts`.
- La semana va de lunes a domingo y se calcula con la fecha de Colombia, no la del servidor: el domingo a las 10 p. m. sigue siendo la misma semana aunque en UTC ya sea lunes.
- Las fechas del calendario viajan entre el API y la web como texto `AAAA-MM-DD`, sin zona, para que el navegador no las corra un día.
- Una franja está **reservada** si alguna reserva confirmada se cruza con ella, aunque sea en parte, y **pasada** si ya empezó (GYMM-20).

**Por qué:** el servidor de Render y la base de Supabase corren en UTC; sin fijar la zona, una franja de las 8 p. m. caería en el día siguiente.

**Implica:**
- **La base de datos debe estar en UTC.** El adaptador `@prisma/adapter-pg` lee los `timestamptz` sin tener en cuenta el desfase de la sesión: con una base en `America/Bogota`, las reservas se leen corridas 5 horas. Supabase, el PostgreSQL de Docker de la demo y el del CI ya están en UTC; si alguien usa un PostgreSQL local propio, debe ejecutar `ALTER DATABASE <base> SET timezone TO 'UTC'`.
- GYMM-28 (reservar) debe guardar `inicio` y `fin` con la misma conversión (`instanteEnColombia`).
- Si algún día hay sedes en otra zona horaria, el desfase fijo se reemplaza por una zona IANA por cancha.


## DT-14 · Registro de series sin conexión e idempotente

**Decisión:**
- Registrar una serie es `PUT /api/sesiones/:id/series` con el ejercicio y el número de serie. La fila es única por (sesión, ejercicio, número): enviarla otra vez la corrige y no la duplica (GYMM-26).
- En la web, cada serie entra primero a una cola en `localStorage` (`gymtrack:entrenar:pendientes`) y luego se envía. Si no hay señal, el servidor no responde o la sesión de Supabase se está renovando, queda en la cola y se reintenta al volver la conexión (`online`), cada 15 segundos y al abrir la pantalla otra vez. Si el API la rechaza (por ejemplo, la sesión ya terminó), sale de la cola y se muestra el motivo (GYMM-45).
- La cola vive en `features/entrenamiento/useRegistroSeries.ts` y usa `apiFetch` directamente, no una mutación de TanStack Query: TanStack no guarda las mutaciones pendientes si se cierra la app.
- Una persona tiene una sola sesión abierta (índice único parcial `sesion_una_abierta_por_usuario`). "Empezar a entrenar" devuelve la abierta si ya existe.
- Una sesión abierta hace más de 6 horas se da por terminada en la hora de su última serie la próxima vez que se consulta.

**Por qué:** en el gimnasio la señal va y viene, y una serie perdida obliga a la persona a recordarla y escribirla otra vez.

**Implica:**
- Para terminar la sesión no puede haber series en la cola: así ninguna llega a una sesión cerrada.
- La precarga (`GET /api/sesiones/precarga`, GYMM-43) solo usa sesiones terminadas, así que las series de la sesión en curso no se precargan a sí mismas.
- El día de la rutina que se está entrenando no se guarda en la base: lo recuerda el navegador, y en otro celular se deduce de los ejercicios ya registrados.

## DT-15 · Reglas de la reserva de cupo en el gimnasio

**Decisión:**
- Se reserva desde hoy hasta 6 días adelante (7 días contando hoy), en hora de Colombia como la cancha (DT-13).
- Una franja se puede reservar mientras no haya terminado: quien llega a las 6:20 aún puede apartar la franja de 6:00 a 7:00. Cancelar solo se puede antes de que empiece.
- Cada persona tiene a lo sumo un cupo por franja y fecha (índice único parcial `reserva_gimnasio_usuario_franja_fecha_confirmada`).
- Al reservar, la franja se bloquea con `SELECT … FOR UPDATE` dentro de una transacción mientras se cuentan sus reservas: si dos personas piden el último cupo a la vez, la segunda encuentra la franja llena.
- El personal de deportes cambia el cupo de cada franja (`PATCH /api/gimnasio/franjas/:id`). Bajarlo no cancela reservas ya hechas; solo impide nuevas hasta que haya espacio.

**Por qué:** que reservar sirva para llegar con espacio asegurado sin que nadie aparte cupos con semanas de anticipación (GYMM-27).

**Implica:**
- El check-in (GYMM-32) puede usar la reserva del día para dejar entrar a quien la tiene.
- Si el gimnasio quiere otro plazo, se cambia `DIAS_PARA_RESERVAR` en `apps/api/src/gimnasio/gimnasio.service.ts`.

## DT-16 · Permisos por rol y panel del personal

**Decisión:**
- Los accesos se definen por **permisos**, no por roles fijos (GYMM-47). Hay cinco: `GESTIONAR_RUTINAS`, `REGISTRAR_EVALUACIONES`, `GESTIONAR_EJERCICIOS`, `GESTIONAR_CUPOS_GIMNASIO` y `GESTIONAR_CANCHA`.
- Cada rol tiene un conjunto de permisos en `PERMISOS_POR_ROL` (`packages/shared/src/permisos.ts`), que comparten el API y la web:

  | Rol | Permisos |
  | --- | -------- |
  | `DEPORTISTA` | Ninguno |
  | `INSTRUCTOR` | Todos |
  | `PERSONAL_DEPORTES` | `GESTIONAR_CUPOS_GIMNASIO`, `GESTIONAR_CANCHA` |
  | `ADMIN` | Todos |

- En el API, las rutas se restringen con `@Permisos(...)`: el `AuthGuard` lee el rol de la tabla `usuario` (DT-05) y exige **al menos uno** de los permisos listados. Las reglas de los servicios (cancelar reservas ajenas, ver de quién es una franja de la cancha, ver ejercicios desactivados) usan `tienePermiso(rol, permiso)`.
- `GET /api/auth/yo` devuelve los `permisos` del usuario: la web no los calcula por su cuenta.
- En la web hay **dos modos en la misma app**:
  - **Modo deportista** (`AppLayout`): Inicio, Rutina, Entrenar, Reservas y Perfil, sin accesos del personal. El catálogo de `/ejercicios` es solo de lectura.
  - **Panel del personal** (`/panel`, `PanelLayout`): solo para quien tiene al menos un permiso. Cada sección (`/panel/rutinas`, `/panel/evaluaciones`, `/panel/ejercicios`, `/panel/gimnasio`, `/panel/cancha`) exige su permiso con `RutaProtegida permiso="…"`, y la navegación se arma con los permisos que manda `GET /api/auth/yo` (`features/panel/secciones.ts`).
  - "Entrenar como deportista" e "Ir a mi panel" cambian de modo. **Cambiar de modo no cambia permisos**: solo qué se muestra. El último modo se guarda en `localStorage` (`gymtrack:modo`).
  - Al iniciar sesión se respeta la pantalla pedida; si no hay ninguna, se abre el último modo guardado y, la primera vez, el panel para el personal e Inicio para el deportista. Si el perfil no carga (sin conexión), se abre el modo deportista para que el instructor pueda entrenar (DT-14); las rutas del panel siguen bloqueadas porque no se pueden comprobar los permisos.
  - Las rutas viejas (`/rutinas`, `/evaluaciones`, `/ejercicios/nuevo`, `/reservas/cancha/franjas`…) redirigen a su equivalente en `/panel`.

**Por qué:**
- En el gimnasio de la UNAL el instructor también hace lo del personal de deportes (cupos del gimnasio y horario de la cancha). Con roles fijos había que tocar cada endpoint y cada pantalla para reflejarlo.
- Las pantallas del personal estaban mezcladas con las del deportista (filas en Inicio, botones de franjas en las reservas, crear y editar en el catálogo). Separarlas fue la recomendación del profesor tras la presentación.
- Queremos que la app se pueda adaptar a otros gimnasios.

**Implica:**
- **Para adaptar la app a otro gimnasio se cambia `PERMISOS_POR_ROL`**, y nada más: ni pantallas ni endpoints. Un permiso nuevo sí exige agregarlo a `PERMISOS` y usarlo donde corresponda.
- Los roles siguen en la base (`usuario.rol`); no hay tabla de permisos ni cambios de esquema. Gestionar usuarios y roles queda fuera de esta decisión.
- El decorador `@Roles` desaparece: ninguna ruta pide un rol.
- Con GYMM-47 el instructor ya puede configurar los cupos del gimnasio, el horario de la cancha y cancelar reservas ajenas.
- Excepción acordada: cancelar reservas ajenas de la cancha se sigue haciendo desde la pantalla Cancha (`/reservas/cancha`), donde está la semana con las reservas. Solo lo ve quien tiene `GESTIONAR_CANCHA`, también en el modo deportista.

## DT-17 · Acceso y ocupación del gimnasio (GYMM-32)

Una reserva confirmada admite una entrada durante su franja en hora de Colombia. El cierre libera el cupo para otra persona y conserva la reserva como historial. La persona puede reservar otra franja para volver a entrar.

El API revisa los accesos vencidos cada 30 segundos y guarda como salida la hora de fin de la franja. La consulta de aforo excluye accesos vencidos desde esa hora, incluso mientras la actualización está pendiente. Al reiniciar, el API recupera los cierres pendientes en el siguiente ciclo.

## DT-18 · Gráficas de progreso con Recharts, calculadas en la web

**Decisión:**
- Las gráficas de progreso usan **Recharts** (GYMM-34), como pedía la historia.
- La evolución de un ejercicio (carga máxima y volumen total por sesión) se calcula en la web con `evolucionPorSesion` (`packages/shared/src/progreso.ts`) a partir de `GET /api/progreso/ejercicios/:id`, que ya trae todas las series. No hay endpoint nuevo.
- **Volumen total** = suma de repeticiones × carga de cada serie de la sesión (con series iguales, series × repeticiones × carga), redondeado a un decimal.
- La gráfica se carga con `lazy`: Recharts queda en un archivo aparte (≈ 400 kB) que solo se descarga al abrir un histórico.

**Por qué:**
- El histórico ya entrega los datos; calcularlos otra vez en el API duplicaría la consulta sin ganar nada. Al estar en `shared`, el API puede reutilizar la misma función si algún día la necesita.
- Recharts funciona con componentes de React y deja dar estilo con los tokens del sistema de diseño (`var(--color-negro)`).

**Implica:**
- GYMM-35 (evolución de medidas corporales) usa el mismo componente, `GraficaEvolucion`, con las series que arma `seriesDeMedidas` (`features/progreso/medidas.ts`) a partir de `GET /api/perfil/evaluaciones`: peso, porcentaje de grasa, perímetros y pliegues. Los tests físicos no se grafican porque no son medidas corporales.
- Un ejercicio sin carga (peso corporal) no tiene gráfica de kilos: la pantalla lo explica y remite a las repeticiones.

## DT-19 · Aforo actual del gimnasio (GYMM-33)

Una persona cuenta si tiene un acceso abierto y su reserva confirmada está dentro de su franja. La franja usa hora de Colombia e incluye el inicio hasta antes del fin. El mismo criterio se usa en el registro de acceso y en la consulta de aforo.

El cupo de referencia es el mayor de las franjas en curso que estén habilitadas o conserven reservas vigentes. Las franjas comparten el mismo gimnasio. Se muestra ocupación baja por debajo del 50 %, media desde el 50 % y alta desde el 80 %. Fuera de horario, el nivel y el cupo son nulos.

El WebSocket autenticado utiliza `/api/gimnasio/aforo/ws` sobre el puerto del API. El primer mensaje contiene el JWT de Supabase Auth y la conexión vence con ese token. Cada instancia consulta PostgreSQL al conectar y cada cinco segundos mientras haya espectadores. Se transmite únicamente el agregado, lo que mantiene la lectura coherente entre instancias y al finalizar una franja sin depender del temporizador de check-out. La consulta HTTP permite mostrar el aforo si se interrumpe la conexión.

## DT-20 · Pruebas E2E de la web con Playwright sobre el modo demo (GYMM-36)

**Decisión:** los flujos principales de la web se prueban de punta a punta con Playwright, en `apps/web/e2e/`, contra la app completa que levanta `pnpm demo`: PostgreSQL, el simulador de auth, el API y la web. Se corren con `pnpm test:e2e:web` y en el job **Pruebas E2E de la web** del CI.

**Por qué:**
- La demo ya arma todo sin credenciales ni Supabase, con usuarios y rutina de prueba sembrados.
- Las pruebas de Vitest simulan el API; estas comprueban que web, API y base de datos funcionan juntos.

**Implica:**
- Corren en un celular emulado (Pixel 7, Chromium), primero el celular como el resto de la app.
- Comparten la base de la demo: corren una a la vez y dejan los datos como estaban (terminan la sesión, cancelan la reserva).
- Los archivos se llaman `*.e2e.ts` para que Vitest no los tome. El script no se llama `test:e2e` para que el job de pruebas del API no intente levantar la demo.
- En local se necesita Docker (o `DEMO_DATABASE_URL`) como para `pnpm demo`. Si la demo ya está corriendo, Playwright la reutiliza.
- En el CI la demo se levanta en un paso aparte y Playwright la reutiliza: en Linux, Playwright no logra cerrar los procesos que lanza la demo y el job se queda colgado.

## DT-21 · Endurecimiento de seguridad antes de la demo final (GYMM-36)

**Decisión:**
- **Dependencias:** se corrigen las vulnerabilidades de `pnpm audit` que llegan a producción subiendo versiones directas, sin `pnpm.overrides`: NestJS 12.6.3 (trae express 5.3.0, multer 2.5.0, body-parser 2.4.0 y qs 6.17.1) y react-router 8.5.3. No se suben versiones mayores de NestJS, React, Vite ni Prisma.
- **Límite de peticiones** con `@nestjs/throttler`, por IP y en la memoria del proceso: 300 peticiones por minuto sumando todas las rutas, y 20 por minuto para crear y cancelar reservas del gimnasio y de la cancha. Al pasarse responde `429` con un mensaje en español. `GET /api/health` queda fuera (Render lo usa para verificar el despliegue) y el WebSocket del aforo no pasa por los guards de Nest. Su guard va antes que el de autenticación, así también frena las peticiones sin sesión.
- **IP real:** Express confía en un proxy (`trust proxy` = `TRUST_PROXY`, por defecto 1) y toma la IP del cliente que agrega el proxy de Render en `X-Forwarded-For`.
- **Swagger** solo se publica fuera de producción (`NODE_ENV !== 'production'`): en desarrollo, en `pnpm demo` y en las pruebas.
- **CORS:** en producción, si `CORS_ORIGINS` está vacía, el API arranca y escribe una advertencia en el log. No se detiene el arranque para no tumbar el despliegue.
- **Cabeceras:** el API usa helmet; en producción su CSP no permite cargar nada (`default-src 'none'`), porque solo responde JSON. La web declara en `apps/web/vercel.json` `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, `Strict-Transport-Security` y una Content-Security-Policy.
- **CSP de la web:** `script-src 'self'` (el build no tiene scripts en línea), `style-src 'self' 'unsafe-inline'` (estilos en línea de Recharts y de las barras de progreso), `img-src 'self' data: blob:`, `font-src 'self' data:`, `worker-src 'self'` (service worker de la PWA) y `connect-src` con el API en Render por `https://` y `wss://` y Supabase Auth.
- **CSP en modo solo reporte** (`Content-Security-Policy-Report-Only`) por ahora. Con las mismas cabeceras servidas en local sobre la demo, la app no tuvo violaciones. Pero la vista previa de Vercel exige iniciar sesión en Vercel y no se pudo revisar ahí. En este modo el navegador solo avisa en la consola. Cuando la vista previa no muestre avisos, se cambia la clave a `Content-Security-Policy`.

**Por qué:**
- El límite es por minuto y no más bajo porque en el campus mucha gente sale a internet por la misma IP pública: con 100 peticiones por minuto, un salón usando la app al tiempo durante la demo podía recibir `429`. Cada variable permite ajustarlo en Render sin cambiar código.
- Con un contador por IP compartido entre rutas, el límite general significa lo que dice. `@nestjs/throttler` por defecto lleva un contador por ruta.
- Los contadores en memoria bastan para la única instancia del plan gratuito de Render. Con varias instancias habría que llevarlos a un almacenamiento compartido (p. ej. Redis).

**Implica:**
- Si cambia la URL del API en Render o el proyecto de Supabase, hay que actualizar la CSP de `apps/web/vercel.json`.
- Render no documenta cuántos proxies hay delante del servicio. Si los logs muestran que todas las peticiones llegan con la misma IP, hay que ajustar `TRUST_PROXY`.
- Quedan fuera de este cambio las vulnerabilidades de herramientas de desarrollo (CLI de Prisma, jest, vitest, eslint, Nest CLI); no llegan al código que corre en producción.
