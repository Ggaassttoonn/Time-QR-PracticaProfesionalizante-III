# Instalación y despliegue

> Procedimiento de desarrollo local y despliegue con Docker Compose para Time QR.

## Requisitos

- Node.js ≥ 18.18
- npm ≥ 9
- Git
- PostgreSQL 16 (local o mediante Docker)

## Instalación (desarrollo)

```bash
git clone https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III.git
cd Time-QR-PracticaProfesionalizante-III
npm install
```

Copiar variables de entorno:

```bash
cp .env.example .env.local
cp .env.example backend/.env.local
```

Levantar PostgreSQL y aplicar migraciones:

```bash
docker-compose up -d db
npm run db:migrate -w backend
```

Levantar ambos servidores:

```bash
npm run dev
```

| App | URL |
|---|---|
| Frontend (Vite) | http://localhost:5173 |
| Backend (NestJS) | http://localhost:3000 |
| Diagnóstico | http://localhost:3000/api/time |

El frontend llama al backend por `/api` (proxy de Vite). No hace falta configurar CORS en local.

Por separado:

```bash
npm run dev:frontend
npm run dev:backend
```

## Variables de entorno

Nunca se commitean secretos. Plantilla: `.env.example`.

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL (`postgresql://timeqr:timeqr@localhost:5433/timeqr`) |
| `JWT_SECRET` | Firma de tokens JWT |
| `JWT_EXPIRES_IN` | Duración del access token (ej. `60m`) |
| `PORT` | Puerto del backend NestJS (default `3000`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth 2.0 con Google (opcional) |
| `MP_MODE` / `MP_ACCESS_TOKEN` / `MP_PUBLIC_KEY` | Integración Mercado Pago (`sandbox` por defecto) |

## Usuarios de prueba por rol (seed `002_seed.sql`)

| Rol | Email | Contraseña de desarrollo |
|---|---|---|
| admin | `admin@timeqr.app` | `admin123` |
| organizer | `organizer@timeqr.app` | `organizer123` |
| staff | `staff@timeqr.app` | `staff123` |
| participant | `participant@timeqr.app` | `participant123` |

## Despliegue (Docker)

El repositorio incluye `Dockerfile` y `docker-compose.yml` con PostgreSQL 16 y el backend NestJS sirviendo también el build estático del frontend:

```bash
npm run build
docker-compose up -d --build
```

Checklist post-despliegue: `GET /api/time`, login por rol, emitir entrada, consultar billetera y validar entrada en puerta.

## Build

```bash
npm run build
npm start
```
