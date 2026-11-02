# Instalación y despliegue

> Entrega 1 (Sprint 2): procedimiento de **desarrollo local**.
> El empaquetado Docker y el despliegue en el servidor del docente se cierran en el Sprint 6 (RNF-14).

## Requisitos

- Node.js ≥ 18.18
- npm ≥ 9
- Git
- (Desde S3) PostgreSQL 16

## Instalación (desarrollo)

```bash
git clone https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III.git
cd Time-QR-PracticaProfesionalizante-III
npm install
npm run dev
```

| App | URL |
|---|---|
| Frontend (Vite) | http://localhost:5173 |
| Backend (Next.js) | http://localhost:3000 |
| Diagnóstico | http://localhost:3000/api/time |

El frontend llama al backend por `/api` (proxy de Vite). No hace falta configurar CORS en local.

Por separado:

```bash
npm run dev:frontend
npm run dev:backend
```

## Variables de entorno

Hoy no hay secretos: el login es de demostración (`password = timeqr`) y los datos viven en memoria.

A partir de S3 (ADR-002 / RNF-15):

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL |
| `JWT_SECRET` | Firma de tokens |
| `PORT` | Puerto del backend (default 3000) |

Nunca se commitean secretos. Plantilla: `.env.example` (S3).

## Usuarios de prueba por rol

Hasta S3 el login no distingue roles. Semilla prevista:

| Rol | Email (propuesto) |
|---|---|
| admin | `admin@timeqr.app` |
| organizer | `orga@timeqr.app` |
| staff | `staff@timeqr.app` |
| participant | `ana@timeqr.app` |

Contraseña de desarrollo: se documenta en S3 junto con el seeder. No usar en producción.

## Despliegue (Docker) — Sprint 6

- `Dockerfile` + `docker-compose.yml` (frontend + backend + PostgreSQL)
- Un comando para levantar el stack en el servidor del docente
- Checklist post-despliegue: `/api/time`, login por rol, emitir y validar una entrada

Pendiente de implementación. Este archivo se actualiza cuando exista el compose.

## Build

```bash
npm run build
npm start
```
