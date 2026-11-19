# Sprint 3 — Cimientos (persistencia + auth)

> Estado: **cerrado** · objetivo cumplido: backend real con PostgreSQL, JWT, roles y primeros endpoints (migrados posteriormente a la arquitectura modular de NestJS en `backend/src/`).

## Entregables

| Entregable | Archivo / ruta |
|---|---|
| Configuracion de BD y Docker Compose | `docker-compose.yml`, `.env.example` |
| Migraciones y semilla SQL | `backend/db/migrations/001_schema.sql`, `002_seed.sql` |
| Script de migracion manual | `backend/scripts/migrate.mjs`, `backend/package.json` |
| Capa de acceso a datos | `backend/src/config/database.ts`, `backend/src/database/`, `backend/src/*/*.repository.ts` |
| Auth (JWT, bcrypt, guards, estrategias) | `backend/src/auth/`, `backend/src/common/guards/` |
| Endpoints de autenticacion | `backend/src/auth/auth.controller.ts` (`/api/auth/{login,register,logout,me,refresh}`) |
| Endpoints de eventos | `backend/src/eventos/eventos.controller.ts` (`/api/eventos/**`) |
| Endpoints de entradas | `backend/src/entradas/entradas.controller.ts` (`/api/entrada/**`, `/api/entradas`) |
| QR-login persistente | `backend/src/qr-login/qr-login.controller.ts` (`/api/qr-login/**`) |
| Diagnostico | `backend/src/time/time.controller.ts` (`/api/time`) |

## Dependencias agregadas

- `pg` — driver PostgreSQL.
- `bcryptjs` — hash de contrasenas.
- `jsonwebtoken` / `passport-jwt` — tokens JWT y estrategia Passport.
- `uuid` — utilidad para UUID (aunque PostgreSQL genera la mayoria con `gen_random_uuid`).
- `dotenv` — carga de variables para scripts de migración (`backend/scripts/migrate.mjs`).

## Usuarios de prueba

| Rol | Email | Contrasena |
|---|---|---|
| admin | `admin@timeqr.app` | `admin123` |
| organizer | `organizer@timeqr.app` | `organizer123` |
| staff | `staff@timeqr.app` | `staff123` |
| participant | `participant@timeqr.app` | `participant123` |

## Inicio rapido

1. Copiar `.env.example` a `.env.local`.
2. Levantar PostgreSQL:
   ```bash
   docker-compose up -d
   ```
3. Correr migraciones y seed:
   ```bash
   npm run db:migrate -w backend
   ```
4. Iniciar backend:
   ```bash
   npm run dev:backend
   ```

## Notas

- Los `_store.ts` en memoria fueron reemplazados por repositorios PostgreSQL en NestJS (`backend/src/*/*.repository.ts`).
- Los tokens JWT (`token` y `refresh_token`) se entregan exclusivamente en cookies `httpOnly`, sin exponerse en el cuerpo de la respuesta ni en `localStorage`.
- La autorizacion por rol se aplica en cada endpoint protegido.
- QR-login ahora vincula la sesion a un usuario real mediante `auth_token`.
- Recuperacion de contrasena (tokens_recuperacion) queda para el Sprint 6 (US-05); no se crea tabla ni repositorio muerto en este sprint.

## Pruebas realizadas

- `GET /api/time` responde correctamente.
- `POST /api/auth/login` devuelve JWT y datos de usuario para los 4 roles.
- `POST /api/auth/register` crea cuenta participant con hash de contrasena.
- `POST /api/eventos` solo admin/organizer.
- `POST /api/eventos/:id/publicar` cambia estado a publicado.
- `POST /api/eventos/:id/entradas` respeta aforo (409 al superarlo).
- `POST /api/entrada/:token/usar` marca como usada e idempotente.
- `GET /api/entrada/:token` publico.
- Participant recibe 403 al intentar crear evento.
- Entrada vencida por `expires_at` se marca como `expirada` al intentar usarla.
- Intervalos SQL (`ttlHours`, `ttlMinutes`) se pasan por parametros, sin interpolacion.
