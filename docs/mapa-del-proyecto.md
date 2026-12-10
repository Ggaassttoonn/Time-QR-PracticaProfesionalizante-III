# Mapa del Proyecto (Guía Rápida para VS Code y Examen)

Este documento resume **dónde está cada elemento** del monorepo **Time QR** para ubicar rápido migraciones, vistas, botones, lógica de negocio y configuración durante el examen.

---

## 1. Estructura general del monorepo

```text
Time-QR-PracticaProfesionalizante-III/
├── .vscode/                 # Configuración de VS Code (oculta dist/ y node_modules/)
├── backend/                 # API REST modular en NestJS + TypeScript + PostgreSQL
│   ├── db/migrations/       # Scripts SQL de tablas y datos iniciales (seed)
│   ├── scripts/             # Script manual de migraciones (migrate.mjs)
│   └── src/                 # Módulos del servidor (controllers, services, repos)
├── frontend/                # SPA en React + Vite
│   ├── index.html           # HTML raíz (Tailwind CDN, FontAwesome, Google GSI, MercadoPago)
│   └── src/                 # Vistas, componentes, hooks, cliente API y rutas
├── docs/                    # Documentación técnica del proyecto
├── Dockerfile               # Imagen de producción (backend + frontend/dist)
├── docker-compose.yml       # Orquestación de PostgreSQL (db) y backend (puerto 8087)
├── .env.example             # Plantilla de variables de entorno
└── package.json             # Workspaces npm ("frontend" y "backend")
```

---

## 2. Base de datos y migraciones

- **Archivos SQL de migración**: `backend/db/migrations/*.sql` (24 migraciones ordenadas numéricamente).
- **Cómo se ejecutan automáticamente**: al iniciar el backend, `DatabaseModule.onModuleInit()` ([database.module.ts](../backend/src/database/database.module.ts)) llama a `runAutoMigrations()` ([auto-migrate.ts](../backend/src/database/auto-migrate.ts)), que crea la tabla `schema_migrations` y aplica solo las migraciones nuevas en orden.
- **Cómo se ejecutan manualmente**: mediante [migrate.mjs](../backend/scripts/migrate.mjs) con `npm run db:migrate -w backend`.
- **Docker**: [docker-compose.yml](../docker-compose.yml) monta `./backend/db/migrations` en `/docker-entrypoint-initdb.d` del contenedor `time-qr-db` (`postgres:16-alpine`).

---

## 3. Frontend: Rutas, Vistas, Botones y Estilos (`frontend/src/`)

### Punto de entrada y enrutamiento
- **Arranque de React**: [main.jsx](../frontend/src/main.jsx) monta `<App />` y registra el Service Worker en producción.
- **Definición de rutas**: [routes.js](../frontend/src/routes.js) (`getRoute`) traduce la URL del navegador (`/dashboard`, `/catering`, `/billetera`, `/entradas`, `/estacionamientos`, `/calendario`, `/usuarios`, `/entrada/:token`, `/qr-login/:id`, `/checkout/success|failure|pending`) al nombre de vista correspondiente.
- **Controlador principal de vistas**: [App.jsx](../frontend/src/App.jsx) gestiona sesión (`useAuth`), tema (`useTheme`), expiración de JWT (`AUTH_EXPIRED_EVENT`) y renderiza la vista activa.

### Vistas principales (`frontend/src/components/*View.jsx`)
| Vista | Archivo | Qué hace |
|---|---|---|
| Login / Registro / Recupero | [LoginView.jsx](../frontend/src/components/LoginView.jsx) | Formulario de acceso, registro, olvido de contraseña, botón de Google y QR-login |
| Panel principal y Eventos | [DashboardView.jsx](../frontend/src/components/DashboardView.jsx) | Listado/gestión de eventos, creación, publicación, imágenes y estadísticas |
| Billetera / Mis Tickets | `BilleteraView.jsx` | Entradas emitidas y estado de tickets del usuario |
| Catering | `CateringView.jsx` | Gestión y validación QR de servicios de catering |
| Estacionamientos | `EstacionamientosView.jsx` | Playas/lugares de estacionamiento, pagos y validación QR |
| Calendario | `CalendarioView.jsx` | Vista de calendario de eventos |
| Usuarios (solo `admin`) | `UsuariosView.jsx` | Administración de usuarios y roles |
| Validación de Entrada | `EntranceView.jsx` | Vista pública/puerta para `/entrada/:token` |
| Aprobación QR Login | `QrApproveView.jsx` | Aprobación de inicio de sesión escaneando QR |
| Resultado de Checkout | `CheckoutResultView.jsx` | Pantalla de retorno de Mercado Pago (`success`, `failure`, `pending`) |

### Botones, modales y componentes reutilizables
- **Barra de navegación y botones de menú**: `AdminNav.jsx` + arreglo `NAV` en [DashboardView.jsx](../frontend/src/components/DashboardView.jsx).
- **Botones de Login / Google / QR**: dentro de [LoginView.jsx](../frontend/src/components/LoginView.jsx).
- **Modales**: `EditEventoModal.jsx` (editar evento), `CheckoutModal.jsx` (pagos / Mercado Pago), `LocationPickerModal.jsx` y `MapModal.jsx` (mapas con Leaflet).
- **Tarjetas de servicios**: `EventServicesCards.jsx`.
- **Estilos CSS**: carpeta `frontend/src/components/styles/` (`shared.css`, `login.css`, `dashboard.css`, `premium.css`, `god.css`, `modal-bass.css`, `repeating.css`).
- **Lógica compartida**:
  - Cliente HTTP (`fetch` con cookies `httpOnly` y manejo de `401`): `frontend/src/api/client.js`.
  - Hooks de estado: `frontend/src/hooks/` (`useAuth.js`, `useTheme.js`, `useEntradaQr.js`, `useQrLogin.js`, `useParallax.js`).

---

## 4. Backend: Arquitectura Modular en NestJS (`backend/src/`)

El punto de registro de todos los módulos es [app.module.ts](../backend/src/app.module.ts). Cada dominio sigue el patrón en capas:
`Controller` (endpoints HTTP y rutas) → `Service` (reglas de negocio) → `Repository` (consultas a PostgreSQL/TypeORM) → `Entity` / `DTO`.

| Módulo | Carpeta | Responsabilidad principal |
|---|---|---|
| Base de datos | `backend/src/database/` | Pool `pg`, TypeORM y auto-migraciones ([database.module.ts](../backend/src/database/database.module.ts)) |
| Autenticación | `backend/src/auth/` | Login, registro, JWT en cookies `httpOnly`, refresh token, reset password y Google OAuth ([auth.controller.ts](../backend/src/auth/auth.controller.ts), [auth.service.ts](../backend/src/auth/auth.service.ts)) |
| Usuarios | `backend/src/users/` | Listado y edición de usuarios/roles (`/api/usuarios`) |
| Eventos | `backend/src/eventos/` | CRUD de eventos, publicar/cancelar y subida de imágenes (`/api/eventos`) |
| Entradas | `backend/src/entradas/` | Emisión, consulta, expiración y validación en puerta (`/api/entradas`, `/api/entrada/:token`) |
| QR y QR Login | `backend/src/qr/`, `backend/src/qr-login/` | Generación/verificación QR e inicio de sesión por QR |
| Pagos y Billetera | `backend/src/pagos/`, `backend/src/billetera/` | Checkout Mercado Pago, webhooks, tarjetas y billetera |
| Catering y Estacionamientos | `backend/src/catering/`, `backend/src/estacionamientos/` | Servicios asociados al evento y validación QR |
| Estadísticas, Geo, IA, Hora | `stats/`, `geo/`, `ai/`, `time/` | Métricas, búsqueda geográfica, chat IA y `/api/time` |

---

## 5. Despliegue y Docker

- **Build de producción**: `npm run build` compila `frontend/dist` y `backend/dist` ([package.json](../package.json)).
- **Contenedor único de app**: [Dockerfile](../Dockerfile) copia `backend/dist`, `backend/db` y `frontend/dist` (NestJS sirve tanto `/api/*` como los archivos estáticos del frontend).
- **Orquestación**: [docker-compose.yml](../docker-compose.yml) levanta `time-qr-db` (PostgreSQL 16) y `time-qr-backend` exponiendo `${APP_PORT:-8087}:3000`.
