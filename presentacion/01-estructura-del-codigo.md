# 01 · Estructura del Código y Arquitectura del Sistema

Este documento sirve como **lámina técnica de presentación** para explicar cómo está construido **Time QR** de punta a punta.

---

## 1. Organización General: Monorepo con `npm workspaces`

Todo el sistema vive en un único repositorio gestionado con **npm workspaces** ([package.json](../package.json)), lo que permite instalar dependencias, correr tests y compilar ambos proyectos desde la raíz con un solo comando, manteniendo **separación estricta de responsabilidades** entre cliente y servidor.

```text
Time-QR-PracticaProfesionalizante-III/
├── package.json                 # Raíz del Monorepo (workspaces: ["frontend", "backend"])
├── frontend/                    # Cliente SPA / PWA (React 19 + Vite 8)
│   ├── index.html               # Shell HTML + SDKs de Google GSI y Mercado Pago
│   ├── public/                  # Service Worker (sw.js), manifiesto PWA e íconos
│   └── src/
│       ├── main.jsx             # Punto de montaje de React y registro del Service Worker
│       ├── App.jsx              # Orquestador raíz (sesión, tema, router y guardas visuales)
│       ├── routes.js            # Mapeo puro de URL -> Vista activa (History API)
│       ├── api/client.js        # Cliente HTTP centralizado (cookies httpOnly + Silent Refresh)
│       ├── hooks/               # Estado reutilizable (useAuth, useTheme, useEntradaQr, useQrLogin)
│       ├── components/          # 10 Vistas (*View.jsx), modales, navegación y estilos CSS
│       └── utils/               # Procesamiento canvas (frameImage), geolocalización (maps), stores
├── backend/                     # Servidor API REST Modular (NestJS 11 + TypeScript)
│   ├── db/migrations/           # Migraciones SQL idempotentes y ordenadas + seeds iniciales
│   ├── scripts/migrate.mjs      # Ejecutor manual de migraciones por CLI
│   ├── test/                    # Suite de pruebas de integración / E2E contra PostgreSQL real
│   └── src/
│       ├── main.ts              # Bootstrap del servidor HTTP
│       ├── app.module.ts        # Módulo raíz que ensambla los 15 módulos del sistema
│       ├── config/setup-app.ts  # Pipes globales, CORS, cookies, prefijo /api y servidor SPA
│       ├── common/              # Guards (JWT y Roles), decoradores, filtros HTTP y tipos
│       ├── database/            # Conexión TypeORM, las 11 entidades y auto-migrador al arranque
│       └── <modulos>/           # Módulos de negocio (auth, eventos, entradas, pagos, qr, etc.)
├── docs/                        # Documentación de Ingeniería de Software (RF, DER, ADRs, Pruebas)
├── .github/workflows/ci.yml     # Pipeline CI en GitHub Actions (tests, lint y build en paralelo)
├── Dockerfile                   # Imagen liviana de producción (~300 MB en Node 20 Alpine)
└── docker-compose.yml           # Orquestación productiva: PostgreSQL 16 + App unificada
```

---

## 2. Diagrama de Arquitectura Global

```mermaid
flowchart LR
    subgraph Cliente["Navegador (Frontend React 19 + PWA)"]
        UI["Vistas y Modales\n(*View.jsx / *Modal.jsx)"]
        HW["APIs de Hardware y Canvas\n(Cámara jsQR, GPS, Voz, QR PNG)"]
        HOOKS["Custom Hooks\n(useAuth, useTheme, useQrLogin)"]
        API_CLIENT["Cliente HTTP\n(api/client.js + Auto-Refresh 401)"]
        SW["Service Worker\n(public/sw.js - Caché Offline)"]
        UI --> HW
        UI --> HOOKS
        HOOKS --> API_CLIENT
    end

    subgraph Externos["Servicios Externos"]
        MP["Mercado Pago\n(Bricks Tokenización + Webhooks HMAC)"]
        GOOGLE["Google OAuth 2.0\n(GSI Popup / Redirect)"]
        OSM["OpenStreetMap / Nominatim\n(Tiles Leaflet + Geocoding)"]
    end

    subgraph Servidor["Backend (NestJS 11 + TypeScript)"]
        SETUP["setupApp()\nValidationPipe · CookieParser · /api"]
        GUARDS["Seguridad\nJwtAuthGuard + RolesGuard"]
        SERVICES["Capa de Servicios\n(Reglas de Negocio)"]
        REPOS["Repositorios TypeORM\n(Transacciones + FOR UPDATE)"]
        SETUP --> GUARDS --> SERVICES --> REPOS
    end

    subgraph Datos["Persistencia"]
        PG[("PostgreSQL 16\n11 Entidades + Migraciones SQL")]
    end

    API_CLIENT <-->|"JSON + Cookies httpOnly"| SETUP
    UI <-->|"Tokenización Tarjeta (PCI)"| MP
    SERVICES <-->|"Preferencias / Cobros / Webhook"| MP
    UI <-->|"Popup OAuth"| GOOGLE
    SERVICES <-->|"Validación Token"| GOOGLE
    UI <-->|"Mapas"| OSM
    SERVICES <-->|"Proxy Geocode"| OSM
    REPOS <-->|"TypeORM"| PG
```

---

## 3. Estructura Interna del Backend (`backend/src/`)

El backend está construido con **NestJS + TypeScript**, aplicando **Inyección de Dependencias**, **Programación Orientada a Objetos** y una **arquitectura en capas** idéntica en todos los dominios:

```mermaid
flowchart TD
    REQ["Petición HTTP (/api/...)"] --> PIPE["1. Config Global y Pipes\n(setup-app.ts: cookieParser, ValidationPipe, ParseUUIDPipe)"]
    PIPE --> GUARD["2. Guards de Seguridad\n(JwtAuthGuard verifica cookie httpOnly · RolesGuard valida @Roles)"]
    GUARD --> CTRL["3. Controller (*.controller.ts)\nRecibe DTOs tipados, extrae @CurrentUser() y delega sin lógica de negocio"]
    CTRL --> SVC["4. Service (*.service.ts)\nEjecuta reglas del dominio, permisos de propiedad y traduce errores a HTTP (403/404/409)"]
    SVC --> REPO["5. Repository (*.repository.ts)\nConsultas TypeORM sin N+1, transacciones atómicas y bloqueo pesimista FOR UPDATE"]
    REPO --> ENT["6. Entities (database/entities/*.entity.ts)\n11 clases de dominio mapeadas a tablas PostgreSQL con métodos propios"]
```

### Los 15 Módulos registrados en `AppModule` ([app.module.ts](../backend/src/app.module.ts))

1. **Infraestructura y transversales:**
   * `ConfigModule`: carga variables de entorno globales (`.env.local` / `.env`).
   * `DatabaseModule`: configura TypeORM con las **11 entidades** ([entities/index.ts](../backend/src/database/entities/index.ts)) y ejecuta `runAutoMigrations()` al iniciar el servidor.
   * `TimeModule`: endpoint de salud y sincronización horaria (`/api/time`).
2. **Identidad, Seguridad y Acceso:**
   * `AuthModule`: login tradicional (`bcryptjs`), cookies `httpOnly` (`token` + `refresh_token` rotatorio), recupero de contraseña y Google OAuth 2.0.
   * `UsersModule`: gestión administrativa de usuarios y cambio de roles (`admin`, `organizer`, `staff`, `participant`).
   * `QrLoginModule`: inicio de sesión cruzado PC ↔ Celular con sesiones temporales de 2 minutos y aprobación atómica de un solo uso.
3. **Núcleo de Eventos y Acreditación:**
   * `EventosModule`: CRUD de eventos, estados (`borrador`, `publicado`, `cancelado`) y subida autenticada de imágenes/portadas (`/api/uploads`).
   * `EntradasModule`: emisión de entradas con UUID v4, control estricto de aforo, consulta pública y validación idempotente en puerta con auditoría en tabla `accesos`.
   * `QrModule`: motor unificado de generación, verificación y escaneo que distingue automáticamente entradas, tickets de catering y pases de estacionamiento.
4. **Comercio y Servicios Complementarios:**
   * `PagosModule`: integración con Mercado Pago, cobro con tarjetas tokenizadas, tarjetas guardadas, reembolsos y validación criptográfica HMAC (`x-signature`) en webhooks.
   * `BilleteraModule`: agrega en una sola consulta todos los tickets activos e históricos del participante.
   * `CateringModule` y `EstacionamientosModule`: catálogos adicionales por evento, selección de plazas/menús y validación de consumo por QR.
   * `StatsModule`, `GeoModule` y `AiModule`: métricas de asistencia por evento, geocodificación sin bloqueos CORS y asistente inteligente.

---

## 4. Estructura Interna del Frontend (`frontend/src/`)

El frontend evita frameworks pesados de ruteo o estado global innecesarios y se organiza en **5 piezas claras**:

| Capa en `frontend/src/` | Archivos principales | Responsabilidad técnica |
|---|---|---|
| **1. Arranque y PWA** | [main.jsx](../frontend/src/main.jsx), [public/sw.js](../frontend/public/sw.js) | Monta React en `#root` y registra el Service Worker en producción para soporte offline del shell HTML y caché de assets estáticos. |
| **2. Router y Control Raíz** | [App.jsx](../frontend/src/App.jsx), [routes.js](../frontend/src/routes.js) | `getRoute()` es una función pura sobre `window.location`. `App.jsx` maneja navegación SPA (`History API`), restaura sesión al montar, escucha expiración de token (`AUTH_EXPIRED_EVENT`) y protege vistas por rol. |
| **3. Cliente HTTP e Interceptor** | [api/client.js](../frontend/src/api/client.js) | Centraliza `fetch` con `credentials: 'include'`. Nunca guarda tokens en `localStorage`; si recibe un `401`, ejecuta `refreshAccessToken()` en segundo plano y reintenta la petición original de forma transparente. |
| **4. Custom Hooks** | [useAuth.js](../frontend/src/hooks/useAuth.js), [useTheme.js](../frontend/src/hooks/useTheme.js), [useEntradaQr.js](../frontend/src/hooks/useEntradaQr.js), [useQrLogin.js](../frontend/src/hooks/useQrLogin.js) | Encapsulan lógica compleja fuera del JSX: ciclo de autenticación, tema claro/oscuro con *View Transitions API*, dibujo de QR en cliente y *polling* con cuenta regresiva del login por QR. |
| **5. Vistas, Modales y Hardware** | `components/*View.jsx`, `CheckoutModal.jsx`, `MapModal.jsx`, `utils/frameImage.js` | Renderizan las 10 pantallas del sistema e integran cámara (`getUserMedia` + `jsQR`), micrófono (`SpeechRecognition`), GPS (`navigator.geolocation`), mapas `Leaflet`, recorte de imágenes en `<canvas>` y Bricks PCI de Mercado Pago. |

---

## 5. Recorrido de un Caso Real en el Código (De Punta a Punta)

Para demostrar cómo colaboran todas las carpetas, este es el camino exacto en el código cuando **se valida una entrada QR en la puerta del evento**:

1. **Escaneo en el navegador:** El organizador/staff abre el lector en [BilleteraView.jsx](../frontend/src/components/BilleteraView.jsx). `OrganizerScanner` lee la cámara, decodifica la imagen con `jsQR` en un `<canvas>` local y llama a `verificarCodigoQr` / `escanearCodigoQr` (o desde `/entrada/:token` en [EntranceView.jsx](../frontend/src/components/EntranceView.jsx) llama a `usarEntrada(token)` en [api/client.js](../frontend/src/api/client.js)).
2. **Entrada al Backend y Seguridad:** La petición `POST /api/entrada/:token/usar` llega a [entradas.controller.ts](../backend/src/entradas/entradas.controller.ts).
   * `ParseUUIDPipe` verifica que `:token` sea un UUID v4 válido (si no, corta con `400`).
   * `JwtAuthGuard` ([jwt-auth.guard.ts](../backend/src/common/guards/jwt-auth.guard.ts)) valida la firma del JWT en la cookie `httpOnly`.
   * `RolesGuard` ([roles.guard.ts](../backend/src/common/guards/roles.guard.ts)) comprueba que el usuario tenga rol `admin`, `organizer` o `staff`.
3. **Reglas de Negocio:** `EntradasService.usar()` ([entradas.service.ts](../backend/src/entradas/entradas.service.ts)) verifica que la entrada y el evento existan, que el evento no esté cancelado (`evento.estaCancelado()`) y que el operador tenga permiso sobre ese evento (`user.puedeValidarEntradas(...)`).
4. **Transacción Atómica y Concurrencia:** `EntradasRepository.marcarUsada()` ([entradas.repository.ts](../backend/src/entradas/entradas.repository.ts)) abre una transacción TypeORM (`dataSource.transaction`) y bloquea la fila de la entrada en PostgreSQL con **`pessimistic_write` (`SELECT ... FOR UPDATE`)**:
   * Si estaba válida y en fecha, pasa a `status = 'usada'`, sella `used_at = NOW()` y registra el ingreso en la tabla de auditoría `accesos`.
   * Si otro control en otra puerta intentó escanearla al mismo tiempo, espera el lock, ve que ya figura `usada`, **no duplica el ingreso** (operación idempotente) y deja constancia del intento repetido en `accesos`.

---

## 6. Calidad, CI y Despliegue Unificado

* **Pruebas automatizadas:** Suite unitaria y E2E en backend con **Jest + Supertest** contra PostgreSQL real (`backend/test/`), y pruebas de componentes/hooks/rutas en frontend con **Vitest + Testing Library** (`frontend/`).
* **Integración Continua:** [.github/workflows/ci.yml](../.github/workflows/ci.yml) corre tests, linter (`eslint` / `oxlint`) y build de ambos workspaces en paralelo en cada `push` o `pull_request`.
* **Contenedor Único de Aplicación:** En producción ([Dockerfile](../Dockerfile) + [docker-compose.yml](../docker-compose.yml)), NestJS sirve tanto la API bajo `/api/*` como los archivos estáticos compilados de `frontend/dist` ([setup-app.ts](../backend/src/config/setup-app.ts)), eliminando problemas de CORS y reduciendo la imagen final a ~300 MB.
