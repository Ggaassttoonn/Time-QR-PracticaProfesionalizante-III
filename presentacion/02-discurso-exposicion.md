# 02 · Discurso y Guion de Exposición del Código

> **Cómo usar este guion:** Está redactado en primera persona, con lenguaje natural y técnico a la vez. Dura entre **8 y 12 minutos** (si te piden algo más corto de 5 minutos, usá solo los **Bloques 1, 2, 4 y 7**).
> En cada bloque tenés marcado entre corchetes **`[Mostrar en VS Code: ...]`** qué archivo abrir mientras hablás para que la exposición sea dinámica.

---

## Bloque 1 · Apertura y Organización del Monorepo (1 min)

**`[Mostrar en VS Code: árbol de carpetas cerrado en la raíz + abrir package.json]`**

> *"Buenas tardes. Voy a presentar cómo está estructurado el código de **Time QR**, una plataforma web y PWA para la gestión integral de eventos, venta de entradas, servicios asociados —como catering y estacionamientos— y control de acceso en tiempo real mediante códigos QR.*
>
> *A nivel repositorio adopté una arquitectura de **Monorepo usando `npm workspaces`**, como se ve en el `package.json` de la raíz. El proyecto está dividido en dos grandes paquetes totalmente desacoplados:*
> * *Por un lado **`frontend/`**, que es una Single Page Application y PWA construida con **React 19 y Vite**.*
> * *Y por otro lado **`backend/`**, que es una API REST modular desarrollada en **NestJS con TypeScript, TypeORM y PostgreSQL 16**.*
>
> *Elegí este esquema de monorepo porque me permite mantener separadas las responsabilidades del cliente y del servidor, pero versionarlos juntos, ejecutar todas las pruebas y compilar todo el sistema para producción con un solo comando."*

---

## Bloque 2 · Arranque del Backend y Seguridad Global (1 min 30 s)

**`[Mostrar en VS Code: backend/src/main.ts y luego backend/src/config/setup-app.ts]`**

> *"Empezando por el servidor, el punto de entrada es `backend/src/main.ts`, que levanta la aplicación NestJS y delega toda la configuración transversal en `setupApp()` (`backend/src/config/setup-app.ts`). Separé `setupApp` del arranque para que las pruebas automatizadas End-to-End levanten exactamente la misma configuración real que corre en producción.*
>
> *Acá se configuran cuatro pilares importantes:*
> 1. *El prefijo global **`/api`** para todos los endpoints.*
> 2. *`cookieParser()`, porque **la sesión nunca viaja ni se guarda en `localStorage`**: los JWT de acceso y de refresco viajan en **cookies `httpOnly`**, inaccesibles desde JavaScript para proteger la aplicación contra ataques XSS.*
> 3. *Un **`ValidationPipe` global** con `whitelist: true` y `transform: true`, que valida todos los DTOs de entrada con `class-validator` antes de que toquen cualquier lógica de negocio.*
> 4. *Y finalmente `serveFrontend()`, que en producción sirve desde el propio contenedor de NestJS los archivos estáticos compilados de `frontend/dist` con fallback SPA, evitando tener que mantener un contenedor extra de Nginx y eliminando problemas de CORS."*

---

## Bloque 3 · Arquitectura Modular del Backend y Base de Datos (2 min)

**`[Mostrar en VS Code: backend/src/app.module.ts y backend/src/database/database.module.ts]`**

> *"Si pasamos a `app.module.ts`, se ve la **arquitectura modular** de NestJS. El dominio está dividido en **15 módulos cohesivos** para no mezclar responsabilidades: tenemos módulos de infraestructura como `DatabaseModule`, módulos de identidad (`AuthModule`, `UsersModule`, `QrLoginModule`), el núcleo operativo de eventos (`EventosModule`, `EntradasModule`, `QrModule`) y los módulos comerciales y complementarios (`PagosModule` con Mercado Pago, `BilleteraModule`, `CateringModule`, `EstacionamientosModule`, `StatsModule`, `GeoModule` y `AiModule`).*
>
> *En cuanto a la persistencia, en `database.module.ts` tenemos registradas las **11 entidades de dominio en TypeORM** con `synchronize: false`. Nunca dejamos que el ORM modifique tablas a ciegas: el esquema se gobierna con **migraciones SQL idempotentes** en `backend/db/migrations/`. Al arrancar el servidor, `onModuleInit()` ejecuta `runAutoMigrations()`, verifica la tabla `schema_migrations` y aplica automáticamente solo las migraciones pendientes."*

---

## Bloque 4 · Las 3 Capas de un Módulo y Control de Concurrencia (2 min 30 s)

**`[Mostrar en VS Code: backend/src/entradas/entradas.controller.ts -> entradas.service.ts -> entradas.repository.ts]`**

> *"Todos los módulos del backend respetan estrictamente un **patrón en tres capas**: Controlador, Servicio y Repositorio. Lo muestro con el módulo más crítico del sistema, que es `entradas/`:*
>
> * *Primero, en **`entradas.controller.ts`**, la capa HTTP: acá solo se definen rutas, se validan parámetros como UUID v4 con `ParseUUIDPipe`, y se aplican los Guards de seguridad: **`JwtAuthGuard`** para autenticar la cookie y **`RolesGuard`** junto al decorador `@Roles(...)` para autorizar según si el usuario es `admin`, `organizer`, `staff` o `participant`. El controlador no toma decisiones de negocio.*
> * *Segundo, en **`entradas.service.ts`**, vive la **lógica de dominio**: verifica por ejemplo si el evento es gratuito o requiere pago previo, si el operador tiene permiso sobre ese evento específico o si el evento está cancelado, y traduce errores de dominio a códigos HTTP semánticos como `403 Forbidden` o `409 Conflict`.*
> * *Tercero, en **`entradas.repository.ts`**, está el acceso a datos con **TypeORM**. Acá resolví dos problemas reales de sistemas de entradas:*
>   1. ***Control de aforo bajo concurrencia:** en `crearConClient` abro una transacción atómica y leo el evento con bloqueo pesimista **`pessimistic_write` (`SELECT ... FOR UPDATE`)**. Si dos usuarios intentan comprar la última entrada al mismo milisegundo, PostgreSQL serializa las lecturas, descuenta el stock de forma segura e impide sobrevender.*
>   2. ***Validación idempotente en puerta:** en `marcarUsada`, también bloqueamos la fila de la entrada con `FOR UPDATE`. Si dos controles escanean el mismo QR a la vez, solo el primero marca la entrada como `usada` y el segundo recibe que ya fue utilizada, dejando ambos intentos auditados en la tabla `accesos`."*

---

## Bloque 5 · Estructura del Frontend: Más que Pasar Datos (2 min)

**`[Mostrar en VS Code: frontend/src/App.jsx, frontend/src/routes.js y frontend/src/api/client.js]`**

> *"Pasando ahora a la carpeta `frontend/src/`, el cliente no es simplemente un formulario pasivo que envía y recibe JSON: si bien **toda validación de seguridad definitiva ocurre en el backend**, el frontend asume responsabilidades técnicas que solo pueden ejecutarse en el navegador del dispositivo.*
>
> *Su estructura se apoya en cuatro niveles:*
> 1. ***Enrutamiento y control raíz (`routes.js` y `App.jsx`):** implementé un router SPA liviano sobre la `History API` del navegador. `routes.js` traduce de forma pura cada URL a su vista, y `App.jsx` coordina la sesión global, el tema visual y la protección de pantallas según el rol del usuario.*
> 2. ***Cliente HTTP con Renovación Silenciosa (`api/client.js`):** todas las llamadas pasan por `apiRequest()` con `credentials: 'include'`. Si el access token vence y el backend responde `401`, el cliente intercepta el error, llama una sola vez a `/api/auth/refresh` para rotar la cookie y **reintenta automáticamente la petición original** sin que el usuario pierda lo que estaba haciendo. Recién si el refresh expira, dispara el evento `AUTH_EXPIRED_EVENT` y redirige limpiamente al login.*
> 3. ***Custom Hooks (`src/hooks/`):** separan la lógica de estado de la interfaz, como `useAuth`, `useTheme` (con persistencia y animación mediante View Transitions API), `useEntradaQr` y `useQrLogin` (que coordina por polling y cuenta regresiva el inicio de sesión escaneando desde el celular)."*

---

## Bloque 6 · Integración de Hardware, Canvas y SDKs en las Vistas (1 min 30 s)

**`[Mostrar en VS Code: frontend/src/components/BilleteraView.jsx y CheckoutModal.jsx]`**

> *"En `src/components/` están las 10 vistas principales y los modales, donde el frontend interactúa directo con el hardware y con terceros:*
> * *En **`BilleteraView.jsx`** conviven las tarjetas digitales del participante y el **`OrganizerScanner`**: este componente accede a la cámara del celular mediante `WebRTC (getUserMedia)` y decodifica los cuadros de video en un `<canvas>` local usando `jsQR`, para que funcione incluso en navegadores móviles como Safari iOS que no tienen `BarcodeDetector` nativo.*
> * *En **`CheckoutModal.jsx`** integramos los **Bricks de Mercado Pago**: los datos sensibles de la tarjeta y el CVV se tokenizan en un iframe aislado directamente contra Mercado Pago, de modo que nuestro servidor jamás toca datos de tarjetas, cumpliendo buenas prácticas PCI, y solo procesa el token resultante.*
> * *Además, el frontend procesa y encuadra imágenes en `<canvas>` a JPEG `1280x720` antes de subirlas (`utils/frameImage.js`), renderiza mapas interactivos con **Leaflet** (`MapModal.jsx`), incluye búsqueda por voz con `Web Speech API` y registra un **Service Worker** (`public/sw.js`) para funcionar como PWA instalable."*

---

## Bloque 7 · Cierre: Testing, CI y Despliegue con Docker (1 min)

**`[Mostrar en VS Code: docker-compose.yml y Dockerfile]`**

> *"Para cerrar la arquitectura, todo este código está respaldado por pruebas automatizadas —Jest y Supertest contra PostgreSQL real en el backend, y Vitest en el frontend— que corren automáticamente en cada push mediante **GitHub Actions**.*
>
> *Y para el despliegue en el servidor, como se ve en `Dockerfile` y `docker-compose.yml`, empaquetamos todo en dos servicios: un contenedor `postgres:16-alpine` con volúmenes persistentes y el contenedor `time-qr-backend` sobre Node 20 Alpine, que con un único `docker compose up -d` levanta la base de datos, aplica las migraciones y deja sirviendo tanto la API como el frontend compilado.*
>
> *Con esto queda cubierto todo el recorrido de la estructura del código; quedo abierto a cualquier pregunta o a abrir el módulo que quieran revisar en detalle."*
