# 04 · Guía y Discurso Cronometrado de Defensa Oral (30 Minutos)

> **Proyecto Integrador Final:** Time QR · **Práctica Profesionalizante III (Parte B)**
> **Estudiante:** Riquel Azula, Horacio Gastón · **Docente:** Prof. Hibrich, Sergio Fabián · **IES «René Favaloro»**
> **Objetivo:** Cubrir una defensa oral y práctica de **30 minutos exactos** alineada a los criterios *Distinguido – Sobresaliente (9–10)* de la **Rúbrica 6** (Carpeta de Campo, Demostración en vivo en el servidor del docente, Decisiones técnicas, Testing/CI, Docker y Reflexión final).

---

## Mapa General de Tiempos (Control Rápido de 30 Minutos)

| Reloj | Duración | Bloque | Qué mostrar en pantalla |
|---|---|---|---|
| **00:00 – 03:30** | 3 min 30 s | **Bloque 1:** Apertura, Carpeta de Campo, Problema y Valor | Carpeta de Campo en Word (Portada/Índice) + Home de Time QR |
| **03:30 – 07:30** | 4 min 00 s | **Bloque 2:** Proceso Ágil (6 Sprints), Evolución y Autocrítica | GitHub Repo / Releases / `docs/backlog.md` y `retrospectiva.md` |
| **07:30 – 16:30** | **9 min 00 s** | **Bloque 3:** Demostración Funcional en Vivo (4 Roles + QR) | Navegador en `http://149.34.224.89:8087` (Normal + Incógnito) |
| **16:30 – 22:30** | 6 min 00 s | **Bloque 4:** Arquitectura Full-Stack y Decisiones en Código | VS Code (`setup-app.ts`, `app.module.ts`, `entradas.repository.ts`, `client.js`) |
| **22:30 – 26:00** | 3 min 30 s | **Bloque 5:** Testing Automatizado (511 tests), Issues y CI | VS Code (`.github/workflows/ci.yml`, `docs/pruebas.md`) + GitHub Actions |
| **26:00 – 28:30** | 2 min 30 s | **Bloque 6:** Despliegue Docker bajo límite de 1,5 GB | VS Code (`Dockerfile`, `docker-compose.yml`) + `/api/time` |
| **28:30 – 30:00** | 1 min 30 s | **Bloque 7:** Reflexión Final, Integración de la Carrera y Cierre | Dashboard de Time QR en pantalla + apertura a preguntas |

---

## Checklist de Preparación (10 minutos antes de entrar)

1. **Navegador principal (Zoom 110 %):**
   - Pestaña 1: `http://149.34.224.89:8087` (Login limpio).
   - Pestaña 2: `http://149.34.224.89:8087/api/time`.
   - Pestaña 3: Repositorio GitHub en pestañas **Actions** (verde) e **Issues** cerrados (`#71`–`#77`).
2. **Ventana de incógnito lista** en `http://149.34.224.89:8087` (así mantenés al **Organizador** en la ventana normal y al **Participante / Staff** en incógnito sin desloguear).
3. **Carpeta de Campo abierta en Word** en la Portada.
4. **VS Code con 8 pestañas abiertas en orden:**
   `package.json` → `backend/src/config/setup-app.ts` → `backend/src/app.module.ts` → `backend/src/entradas/entradas.controller.ts` → `backend/src/entradas/entradas.repository.ts` → `frontend/src/api/client.js` → `.github/workflows/ci.yml` → `docker-compose.yml`.
5. **Usuarios semilla a mano:**
   - `admin@timeqr.app` / `admin123`
   - `organizer@timeqr.app` / `organizer123`
   - `staff@timeqr.app` / `staff123`
   - `participant@timeqr.app` / `participant123`

---

## BLOQUE 1 · Apertura, Carpeta de Campo, Problema y Propuesta de Valor (00:00 – 03:30)

**`[EN PANTALLA: Portada e Índice de la Carpeta de Campo en Word (30 s) → luego http://149.34.224.89:8087]`**

> *"Buenas tardes profesores, miembros de la mesa examinadora. Mi nombre es **Horacio Gastón Riquel Azula** y vengo a presentar y defender mi Proyecto Integrador Final de la Tecnicatura Superior en Desarrollo de Software, desarrollado de forma **individual** en el marco de la Parte B de **Práctica Profesionalizante III**.*
>
> *Antes de entrar al sistema, hago entrega formal de mi **Carpeta de Campo Individual** completa en sus diez secciones reglamentarias —desde la ficha técnica, el anteproyecto aprobado, el backlog de los seis sprints y la bitácora cronológica de las sesiones, hasta el registro de las 511 pruebas automatizadas, el despliegue productivo y la reflexión final—.*
>
> *El producto que diseñé y construí se llama **Time QR**. ¿De qué **problema concreto** nace? Cuando relevé cómo se organizan hoy los **eventos pequeños y medianos** —recitales independientes, ferias, conferencias, torneos o muestras—, encontré siempre el mismo cuello de botella: la gestión está **fragmentada** entre planillas de Excel, comprobantes por mensaje y listas impresas en papel.*
>
> *En la puerta del evento eso provoca **cinco problemas graves**: primero, **filas y demoras** buscando nombres a mano; segundo, **fraude por reutilización**, porque una misma captura de pantalla o PDF fotocopiado se reenvía y entra por dos puertas distintas; tercero, **ceguera operativa**, ya que el organizador no sabe en tiempo real cuánta gente ingresó realmente ni cuánto cupo le queda; cuarto, **falta total de auditoría** sobre quién validó cada acceso y a qué hora; y quinto, **desconexión con los cobros y servicios adicionales** como gastronomía o estacionamiento.*
>
> ***Time QR** resuelve ese ciclo completo en una sola **aplicación web full-stack y PWA** conectada a una API REST propia y desplegada hoy en el servidor de la cátedra. Para reflejar la operatoria real de un evento, el sistema modela **cuatro roles con permisos estrictamente diferenciados** y verificados en el servidor:*
> - *El **Participante**, que explora eventos en catálogo, calendario o mapa, obtiene entradas gratuitas o las paga con **Mercado Pago**, contrata catering o estacionamiento, y lleva todos sus códigos QR en una billetera digital unificada llamada Mis Tickets.*
> - *El **Organizador**, que crea, edita y publica sus propios eventos, configura aforo, precios y servicios, y sigue en vivo las métricas de ventas y asistencia.*
> - *El **Controlador o Staff de puerta**, que desde un único escáner de cámara valida entradas, tickets de catering o pases de estacionamiento en menos de un segundo y de manera **idempotente**, impidiendo cualquier doble ingreso.*
> - *Y el **Administrador**, que gobierna usuarios, asigna roles y audita la plataforma completa."*

---

## BLOQUE 2 · Proceso de Ingeniería y Gestión Ágil: Los 6 Sprints (03:30 – 07:30)

**`[EN PANTALLA: GitHub Repo (Releases v0.1.0 a v1.2.0, Milestones/Issues) y docs/backlog.md]`**

> *"Antes de hacer la demostración en vivo, quiero resumir **cómo se gestionó la ingeniería del proyecto**, porque Time QR no se escribió de un día para el otro: es el resultado de **seis sprints de dos semanas con metodología Scrum**, más una etapa dedicada de endurecimiento de calidad, totalizando **156 commits, 33 historias de usuario cerradas (126 puntos Fibonacci), 50 issues en GitHub, 14 registros de decisiones de arquitectura (ADRs) y 5 releases versionados**.*
>
> *En los **Sprints 1 y 2** no empecé por el backend a ciegas: hice el relevamiento mediante cuatro entrevistas estructuradas por perfil, especifiqué **21 requerimientos funcionales y 16 no funcionales medibles**, normalicé el modelo de datos en **Tercera Forma Normal**, definí todo el contrato de la API REST y armé un primer prototipo visual con identidad propia en modo oscuro glassmorphism. Eso cerró la **Entrega 1** con el release `v0.1.0` y fue clave: casi toda la estructura que planifiqué en septiembre se sostuvo hasta diciembre sin retrabajo estructural.*
>
> *En el **Sprint 3** levanté los cimientos reales: migré al backend modular en **NestJS 11 con TypeScript estricto y PostgreSQL 16**, eliminé cualquier almacenamiento en memoria e implementé autenticación con **JWT en cookies `httpOnly`** y autorización por rol.*
>
> *Durante los **Sprints 4 y 5** adopté una disciplina que me dio muchísimo resultado: **construcción vertical de un módulo completo por vez** —base de datos, repositorio, servicio, controlador, vista en React y pruebas—. Así completé eventos, entradas con QR, login por QR, temas claro/oscuro, calendario, mapas con Leaflet, validación idempotente en puerta, catering y estacionamientos, llegando a la demostración preliminar de la **Entrega 2** (`v0.2.0`).*
>
> *En el **Sprint 6** el producto dio el salto a producción: integré cobros reales con **Mercado Pago y webhooks firmados con HMAC**, reembolsos, login con **Google OAuth 2.0**, contenerización con **Docker Compose** y despliegue en el puerto **8087** del servidor de la cátedra (`v1.0.0`).*
>
> *Y quiero destacar una **autocrítica importante de proceso** que documenté en mi Retrospectiva y en el **Análisis de Causa Raíz con la técnica de los 5 Porqués**: al trabajar en modalidad individual, entre los Sprints 4 y 5 prioricé avanzar rápido en código y dejé desactualizado el `backlog.md` y el circuito formal de CI e Issues. A partir de las devoluciones de esta cátedra y de la articulación con Programación III, Testing e Ingeniería de Software II, tomé acción correctiva profunda: institucionalicé una **Definición de Terminado (DoD)** en tres niveles, migré toda la capa de datos a **TypeORM**, llevé la suite a **511 pruebas automatizadas corriendo en GitHub Actions** y tracé cada defecto en los Issues `#71` al `#77`."*

---

## BLOQUE 3 · Demostración Funcional en Vivo en Producción (07:30 – 16:30 · 9 min)

### Paso 3.1 — Salud, Login, Temas y Cookies `httpOnly` (07:30 – 09:00)
**`[EN PANTALLA: /api/time → Login en http://149.34.224.89:8087 → Tema claro/oscuro → Modal QR-Login → Login como organizer@timeqr.app → DevTools Application/Cookies 10 s]`**

> *"Pasemos ahora a ver **Time QR funcionando en vivo en el entorno de producción** del servidor de la cátedra, en el puerto **8087**. Acá vemos primero el endpoint de diagnóstico `/api/time` respondiendo en tiempo real desde el contenedor NestJS.*
>
> *En la pantalla de acceso tenemos tres vías de autenticación unificadas: formulario tradicional con email y contraseña hasheada con `bcrypt`, login federado con **Google OAuth 2.0**, y este botón de **QR-Login**, que genera una sesión temporal en PostgreSQL con vencimiento de 2 minutos para aprobar el acceso desde el celular sin tipear la clave en una computadora ajena. También podemos alternar en cualquier momento entre **tema oscuro y tema claro** con persistencia local.*
>
> *Voy a ingresar primero con el rol de **Organizador** (`organizer@timeqr.app`). Y fíjense un detalle clave de seguridad si abro un segundo las herramientas del navegador: en `localStorage` solo guardo datos públicos no sensibles para hidratar rápido el nombre y el rol en la interfaz, pero **jamás guardo el JWT ahí**. Los tokens reales viajan exclusivamente en **cookies `httpOnly`** (`token` y `refresh_token`), inaccesibles desde JavaScript para bloquear robo de sesión por ataques XSS."*

### Paso 3.2 — Flujo del Organizador: Eventos, Mapas, Servicios y Aislamiento (09:00 – 11:30)
**`[EN PANTALLA: Dashboard Organizador → Calendario → Mapa Leaflet → Modal Crear/Editar Evento propio]`**

> *"Como **Organizador** accedo a mi panel operativo. Noten que en la barra superior **no aparece la sección de Usuarios** —que es exclusiva del Administrador—, y si intentara pegarle por URL o por API a `GET /api/usuarios` o editar un evento de otro productor, el backend me rechaza con `403 Forbidden`.*
>
> *Acá podemos explorar los eventos tanto en tarjetas como en la grilla de **Calendario mensual**, o abrir su ubicación exacta en un **mapa interactivo con Leaflet y OpenStreetMap**, donde las búsquedas geográficas pasan por un proxy propio en el backend (`GeoModule`) para evitar bloqueos CORS.*
>
> *Cuando el organizador crea o edita un evento, define nombre, fecha futura obligatoria, lugar, **aforo máximo**, precio —gratuito o pago—, sube una portada o video/GIF —donde el frontend encuadra y comprime la imagen en un `<canvas>` a 1280×720 antes de enviarla—, y habilita si ese evento ofrece **menú de Catering** y **lotes de Estacionamiento** con cupos controlados. Todo evento nace por regla de negocio en estado `borrador` y recién cuando el organizador lo **publica** queda disponible."*

### Paso 3.3 — Flujo del Participante: Compra/Emisión y Billetera «Mis Tickets» (11:30 – 14:00)
**`[EN PANTALLA: Ventana Incógnito → Login participant@timeqr.app → Emitir/Comprar entrada → Mis Tickets → Mostrar QR y copiar URL /entrada/:token]`**

> *"Abramos ahora una ventana independiente e ingresemos como **Participante** (`participant@timeqr.app`). El participante solo ve eventos en estado `publicado`; nunca ve borradores ajenos ni controles administrativos.*
>
> *Al elegir un evento, si es gratuito puede emitir su entrada en un clic, y si es pago se abre la integración con **Mercado Pago**: los datos de tarjeta se tokenizan dentro de iframes seguros cumpliendo buenas prácticas PCI —nuestro servidor jamás toca números de tarjeta ni CVV— y la acreditación definitiva se valida con firma criptográfica **HMAC** en el webhook. Además, el sistema valida disponibilidad real de cupos para catering y estacionamiento.*
>
> *Una vez obtenida la entrada, el participante entra a su billetera unificada, **Mis Tickets**, donde tiene separados sus tickets activos de su historial. Fíjense en este código QR: por decisión de arquitectura (`ADR-004`), **adentro del QR no metemos datos personales ni un JWT gigante**; codificamos únicamente la URL con un **token UUID v4 aleatorio de 122 bits de entropía**. Eso hace que el QR tenga baja densidad, se lea instantáneamente en cualquier pantalla y permita revocar, expirar o reembolsar la entrada en tiempo real en PostgreSQL."*

### Paso 3.4 — Flujo del Staff en Puerta: Doble Escaneo (Idempotencia) y Métricas (14:00 – 16:30)
**`[EN PANTALLA: En Incógnito entrar como staff@timeqr.app → Validar la entrada recién creada (1.ª vez: aceptada/usada) → Validar el MISMO QR por 2.ª vez (aviso: ya fue usada) → Volver a ventana del Organizador y mostrar actualización de métricas]`**

> *"Llegamos al momento de la verdad: la puerta del evento. Ingreso ahora con el tercer rol, **Controlador o Staff** (`staff@timeqr.app`). Este rol aplica menor privilegio: no crea eventos ni toca usuarios; su herramienta es el **lector QR unificado**, que usa la cámara mediante WebRTC y decodifica en `<canvas>` con `jsQR` para funcionar incluso en Safari de iPhone, distinguiendo automáticamente entradas, catering o estacionamiento.*
>
> *Validemos en vivo la entrada que acabamos de generar: en la **primera lectura**, el servidor abre una transacción, bloquea la fila, verifica que está `válida` y en fecha, la pasa a estado **`usada`** sellando `used_at` y confirma el ingreso en menos de un segundo.*
>
> *¿Y qué pasa si treinta segundos después otro asistente intenta entrar por otra puerta con una captura de pantalla de este mismo QR? Hagamos la **segunda validación sobre el mismo token**: el sistema responde de manera **idempotente** informando que **la entrada ya fue utilizada**, bloquea el reingreso y **no duplica el conteo de asistencia**, dejando asentado el intento repetido en la tabla de auditoría `accesos` con fecha, hora y operador.*
>
> *Si volvemos ahora a la pestaña del **Organizador** y refrescamos el panel, vemos cómo impactó instantáneamente en las métricas reales calculadas desde PostgreSQL: entradas emitidas, QR escaneados y porcentaje exacto de asistencia."*

---

## BLOQUE 4 · Arquitectura Full-Stack y Decisiones en el Código (16:30 – 22:30 · 6 min)

### 4.1 — Monorepo y Configuración Compartida (16:30 – 18:00)
**`[EN PANTALLA — VS Code: package.json → backend/src/config/setup-app.ts]`**

> *"Pasemos ahora a **VS Code** para fundamentar las decisiones técnicas en el código.*
>
> *A nivel repositorio adopté un **monorepo con `npm workspaces`** (`ADR-001`), dividido en `frontend/` con **React 19 y Vite 8**, y `backend/` con **NestJS 11, TypeScript estricto, TypeORM y PostgreSQL 16**.*
>
> *En el arranque del servidor tomé una decisión clave para la calidad de las pruebas: toda la configuración HTTP transversal está extraída en `setupApp()` dentro de `backend/src/config/setup-app.ts`, para que la suite End-to-End levante **exactamente los mismos pipes, cookies, filtros y prefijos que corren en producción**. Acá se configuran el prefijo `/api`, `cookieParser()`, el `ValidationPipe` global con `whitelist: true` y `transform: true`, y el servidor estático de producción."*

### 4.2 — Los 15 Módulos, TypeORM y Concurrencia con `SELECT ... FOR UPDATE` (18:00 – 20:30)
**`[EN PANTALLA — VS Code: app.module.ts → entradas.controller.ts → entradas.repository.ts (crearConClient y marcarUsada)]`**

> *"En `app.module.ts` apliqué **POO, principios SOLID e inyección de dependencias** dividiendo el dominio en **15 módulos cohesivos**. En persistencia (`ADR-002` y `ADR-014`) tenemos **11 entidades TypeORM** con **`synchronize: false`**: el esquema jamás se altera solo, sino mediante **24 migraciones SQL idempotentes** controladas automáticamente al iniciar contra la tabla `schema_migrations`.*
>
> *Cada módulo respeta **tres capas**, como vemos en `entradas/`: el **Controlador** valida UUIDs y aplica `JwtAuthGuard` y `RolesGuard`; el **Servicio** aplica reglas de negocio; y en `entradas.repository.ts` resolví los dos problemas críticos de concurrencia:*
> 1. *En `crearConClient()`: si queda una última entrada y dos usuarios compran al mismo milisegundo, leemos el evento dentro de una transacción con bloqueo pesimista **`pessimistic_write` (`SELECT ... FOR UPDATE`)**. La segunda petición espera el lock, luego ve `entradas_disponibles = 0` y recibe `409 Conflict`, respaldado además por un `CHECK (>= 0)` en PostgreSQL. Es imposible sobrevender.*
> 2. *En `marcarUsada()`: bloqueamos de igual forma la fila de la entrada al escanear en puerta, garantizando validación atómica, **idempotente** y auditada en `accesos`."*

### 4.3 — Frontend React 19 y Renovación Silenciosa de JWT (20:30 – 22:30)
**`[EN PANTALLA — VS Code: frontend/src/api/client.js (líneas 43 a 110)]`**

> *"En `frontend/src/api/client.js` todas las llamadas usan `credentials: 'include'`. Acá implementé **Renovación Silenciosa (`Silent Refresh`, `ADR-009`)**: si el access token vence y el servidor devuelve `401`, el cliente intercepta el error, llama una sola vez a `/api/auth/refresh` para rotar las cookies y **reintenta automáticamente la petición original** sin que el usuario pierda su trabajo. Además, en el QR-Login (`ADR-013`) movimos el secreto de aprobación al **fragmento `#token=` y a un header HTTP**, evitando que quede grabado en logs de servidores o proxies."*

---

## BLOQUE 5 · Testing Automatizado (511 Pruebas), Issues y CI (22:30 – 26:00)

**`[EN PANTALLA: .github/workflows/ci.yml en VS Code → Pestaña GitHub Actions e Issues #71–#77 en navegador]`**

> *"Toda esta arquitectura está respaldada en `docs/pruebas.md` por **511 pruebas automatizadas pasando en verde**: **227 unitarias en backend con Jest**, **47 en frontend con Vitest y Testing Library**, y **237 pruebas End-to-End con Supertest contra PostgreSQL 16 real**.*
>
> *Un hito técnico clave (`ADR-005`) fue retirar el doble en memoria `FakePool` que usé al principio y pasar las pruebas E2E a un motor **PostgreSQL 16 real**, protegido por `real-db.ts` para exigir bases locales terminadas en `_test`.*
>
> *Aplicando **técnicas de caja negra** —particiones de equivalencia, valores límite, transiciones de estado e idempotencia— detectamos y cerramos **siete defectos en GitHub Issues (`#71` al `#77`)**: por ejemplo, la normalización `trim()` previa a validar emails en el `#72`, o los permisos del rol `staff` en catering y estacionamiento en el `#76`, dejando cada uno cubierto por su test de regresión.*
>
> *Y en cada `push` o `pull_request`, **GitHub Actions** (`.github/workflows/ci.yml`) levanta Ubuntu con Node 22 y un servicio PostgreSQL 16 real, corre las 511 pruebas, ejecuta `ESLint`, `Prettier` y `oxlint`, y verifica que el build compile limpio antes de aprobar."*

---

## BLOQUE 6 · Contenerización Docker bajo Restricción de 1,5 GB (26:00 – 28:30)

**`[EN PANTALLA — VS Code: docker-compose.yml y Dockerfile]`**

> *"Para desplegar en el servidor Linux de la cátedra tuve que diseñar para una restricción real (`ADR-007`): **un cupo máximo de 1,5 GB de disco**. Lo resolví con cuatro decisiones en `Dockerfile` y `docker-compose.yml`:*
> 1. ***Un solo contenedor de aplicación (`time-qr-backend`)** sobre `node:20-alpine` sirve tanto `/api/*` como el estático `frontend/dist` en el puerto **8087** detrás de Nginx, ahorrando un contenedor extra y eliminando problemas de CORS.*
> 2. ***Dependencias solo de producción (`npm ci --omit=dev`)**, reduciendo la imagen de 465 MB a **302 MB**.*
> 3. ***PostgreSQL 16 afinado (`shared_buffers=64MB`)** con volúmenes persistentes y **rotación automática de logs a 20 MB** para no agotar disco.*
> 4. ***Despliegue en un comando (`docker compose up -d --build`)** con auto-migraciones al iniciar y política `restart: unless-stopped`."*

---

## BLOQUE 7 · Reflexión Personal, Integración de la Carrera y Cierre (28:30 – 30:00)

**`[EN PANTALLA: Dashboard de Time QR en http://149.34.224.89:8087]`**

> *"Para cerrar estos treinta minutos: construir **Time QR** me permitió integrar en un producto real los tres años de la Tecnicatura en el Instituto René Favaloro —POO, SOLID y componentes reactivos de **Programación**; modelado 3FN y transacciones concurrentes de **Base de Datos**; Scrum, ADRs y análisis de causa raíz de **Ingeniería de Software**; automatización de caja negra y CI de **Testing**; y contenedores Linux, redes y autonomía profesional de **Arquitectura y Prácticas Profesionalizantes**—.*
>
> *Me llevo como aprendizaje central que un software profesional no termina cuando compila en local, sino cuando es seguro, resiste concurrencia, está verificado por integración continua, corre estable bajo restricciones reales de servidor y cuenta con documentación clara para quien lo audita o mantiene.*
>
> *Muchas gracias por el acompañamiento durante los seis sprints; quedo a disposición de la mesa para cualquier pregunta o para abrir el módulo que deseen revisar."*
