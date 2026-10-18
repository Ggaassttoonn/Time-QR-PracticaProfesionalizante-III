# Backend Time QR

Backend del sistema **Time QR**, construido con **NestJS** y **PostgreSQL**. Expone la API REST consumida por el frontend (panel admin y flujo de entrada por QR).

## Tecnologías

- NestJS 11
- PostgreSQL (`pg`)
- JWT + bcryptjs (autenticación)
- class-validator / class-transformer (validación de DTOs)
- Multer (subida de imágenes de eventos)

## Estructura

```
src/
  auth/              # Login, registro, recuperación de contraseña, JWT
  users/             # Gestión de usuarios y roles
  eventos/           # CRUD de eventos, publicación/cancelación, imagen
  entradas/          # Emisión y validación de entradas (QR)
  qr-login/          # Login por QR (aprobación desde app)
  estacionamientos/  # Playas de estacionamiento y cupos
  catering/          # Catálogo de catering por evento
  stats/             # Estadísticas y accesos por evento
  time/              # Healthcheck / hora del servidor
  common/            # Guards, decorators, tipos, helpers, domain types
  config/            # Configuración de base de datos
  database/          # Módulo de base de datos (pool pg)
```

## Configuración

Crear `.env.local` en la raíz de `backend/`:

```ini
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_USER=timeqr
POSTGRES_PASSWORD=timeqr
POSTGRES_DB=timeqr
DATABASE_URL=postgresql://timeqr:timeqr@localhost:5433/timeqr
JWT_SECRET=dev-secret-cambiar-en-produccion-time-qr-2026
JWT_EXPIRES_IN=60m
PORT=3000
```

Levantar PostgreSQL (docker-compose en la raíz del proyecto):

```bash
docker compose up -d
```

## Scripts

```bash
npm install
npm run start:dev      # desarrollo con hot reload
npm run build          # compilación TypeScript
npm run start:prod     # producción (node dist/main)
npm run db:migrate     # migraciones + seed
npm run db:seed
npm run test           # tests unitarios (Jest)
npm run test:e2e       # tests end-to-end
npm run test:cov       # cobertura
npm run lint
```

## Autenticación y roles

- Autenticación por JWT (cookie/token). Guard global de JWT en rutas protegidas.
- Roles: `admin`, `organizer`, `participant` (y otros según seed).
- Endpoints de administración restringidos por rol (guards `RolesGuard`).

## API (prefijo `/api`)

### Auth (`/api/auth`)
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET  /api/auth/me`
- `POST /api/auth/logout`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

### Eventos (`/api/eventos`)
- `GET    /api/eventos`
- `POST   /api/eventos`
- `GET    /api/eventos/:id`
- `PATCH  /api/eventos/:id`
- `POST   /api/eventos/:id/publicar`
- `POST   /api/eventos/:id/cancelar`
- `POST   /api/eventos/:id/imagen`
- `DELETE /api/eventos/:id`

### Entradas (`/api`)
- `POST /api/eventos/:id/entradas`
- `GET  /api/entradas`
- `GET  /api/entrada/:token`
- `POST /api/entrada/:token/usar`
- `POST /api/entrada/:token/expirar`

### Estacionamientos (`/api`)
- `GET    /api/estacionamientos`
- `GET    /api/estacionamientos/:id`
- `POST   /api/estacionamientos`
- `PATCH  /api/estacionamientos/:id`
- `DELETE /api/estacionamientos/:id`

### Catering (`/api`)
- `GET    /api/eventos/:id/catering`
- `POST   /api/eventos/:id/catering`
- `GET    /api/catering`
- `PATCH  /api/catering/:id`
- `DELETE /api/catering/:id`

### Estadísticas (`/api`)
- `GET /api/eventos/:id/stats`
- `GET /api/eventos/:id/accesos`
- `GET /api/stats`

### QR Login (`/api/qr-login`)
- `POST /api/qr-login`
- `GET  /api/qr-login/:id`
- `GET  /api/qr-login/:id/approve`

### Usuarios (`/api/usuarios`)
- `GET   /api/usuarios`
- `PATCH /api/usuarios/:id`

### Sistema
- `GET /api/time`

## Base de datos

- Migraciones en `db/migrations/` (schema + seed).
- Script `scripts/migrate.mjs` aplica migraciones y carga seed.
- Pool de conexiones `pg` administrado por `DatabaseModule`.

## Tests

- Unitarios: `npm run test` (Jest, archivos `*.spec.ts` en `src/`).
- E2E: `npm run test:e2e` (carpeta `test/`).
- Cobertura: `npm run test:cov`.

## Convenciones

- Módulos NestJS por dominio (controller, service, repository, dto).
- Repositorios acceden a PostgreSQL vía pool inyectado.
- DTOs validados con `class-validator`.
- Errores HTTP mediante excepciones NestJS (`NotFoundException`, `BadRequestException`, etc.).
