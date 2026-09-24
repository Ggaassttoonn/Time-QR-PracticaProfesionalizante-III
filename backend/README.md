# Backend Time QR

Backend del sistema Time QR, migrado a **NestJS**.

## Tecnologías

- NestJS
- PostgreSQL (`pg`)
- JWT + bcrypt
- class-validator

## Estructura

```
src/
  auth/          # Login, registro, JWT
  users/         # Repositorio de usuarios
  eventos/       # Gestión de eventos
  entradas/      # Emisión y validación de entradas
  qr-login/      # Login por QR
  time/          # Healthcheck / hora del servidor
  common/        # Guards, decorators, tipos, helpers
  config/        # Configuración de base de datos
  database/      # Módulo de base de datos
```

## Configuración

Copiar/crear `.env.local` en la raíz de `backend/`:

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

## Scripts

```bash
# Instalar dependencias
npm install

# Desarrollo con hot reload
npm run start:dev

# Build
npm run build

# Producción
npm run start:prod

# Migraciones y seed (requiere PostgreSQL corriendo)
npm run db:migrate
npm run db:seed
```

## API

Todas las rutas están bajo el prefijo `/api`:

- `GET /api/time`
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/eventos`
- `POST /api/eventos`
- `GET /api/eventos/:id`
- `PATCH /api/eventos/:id`
- `POST /api/eventos/:id/publicar`
- `POST /api/eventos/:id/cancelar`
- `POST /api/eventos/:id/entradas`
- `GET /api/entradas`
- `GET /api/entrada/:token`
- `POST /api/entrada/:token/usar`
- `POST /api/entrada/:token/expirar`
- `POST /api/qr-login`
- `GET /api/qr-login/:id`
- `GET /api/qr-login/:id/approve`
