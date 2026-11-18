# Registro de decisiones (ADR)

> Sprint 2 — Anteproyecto (II) · Time QR.
> Registro de las decisiones técnicas significativas: contexto, opciones y decisión.

## ADR-001 · Organización del monorepo (npm workspaces)

- **Contexto:** el proyecto necesita un frontend y un backend en un solo repositorio.
- **Decisión:** monorepo npm workspaces con `frontend/` (React + Vite) y `backend/` (NestJS + TypeScript).
- **Alternativas consideradas:** servidores separados en repos, carpetas en un único servidor.

## ADR-002 · Persistencia PostgreSQL + TypeORM

- **Contexto:** el dominio exige integridad referencial, control estricto de aforo, auditoría y persistencia durable.
- **Decisión:** PostgreSQL 16 como SGBD con migraciones SQL en `backend/db/migrations/`, combinado con **TypeORM** (`@nestjs/typeorm`) para modelar las entidades como clases con comportamiento propio y relaciones navegables (`@ManyToOne`, `@OneToMany`, `@JoinColumn`), manteniendo transacciones con bloqueo pesimista `FOR UPDATE` en operaciones críticas.
- **Alternativas consideradas:** almacenamiento en memoria (descartado por no sobrevivir reinicios); SQL crudo sin ORM (descartado porque no modela relaciones navegables como objetos).
- **Consecuencia:** migraciones versionadas, variables `DATABASE_URL`, seeds por rol y consultas combinadas sin N+1.

## ADR-003 · Autenticación JWT en cookies `httpOnly` + roles como enum

- **Contexto:** la sesión requiere protección frente a XSS (evitando `localStorage` y exposición de tokens en URL o body JSON) y autorización por rol en servidor (RNF-01, RF-07).
- **Decisión:** JWT firmado (`token` + `refresh_token` rotatorio) entregado exclusivamente mediante cookies `httpOnly` (`SameSite=Lax`). El rol es enum en `usuarios` (`admin` \| `organizer` \| `staff` \| `participant`), no una tabla `roles`.
- **Alternativas consideradas:** tokens en `localStorage` y `Authorization: Bearer` duplicado (descartado por riesgo XSS); tabla `roles` (sobre-diseño: 4 valores fijos sin atributos).
- **Consecuencia:** Passport `JwtStrategy` y `RolesGuard` en NestJS validan cada endpoint protegido; el frontend consulta `/api/auth/me` con `credentials: 'include'`.

## ADR-004 · Token de entrada = UUID v4 en la URL

- **Contexto:** el QR debe ser único, no predecible y consultable sin login (RF-14, RF-16, RNF-02).
- **Decisión:** `entradas.token` UUID v4; el QR codifica `{origin}/entrada/{token}`. La consulta es pública; marcar usada exige JWT + rol.
- **Alternativas consideradas:** JWT como token de entrada (más pesado, difícil de revocar); IDs secuenciales (predecibles).

## ADR-005 · (próxima: ORM, CI, despliegue)

Registrar en S3–S6: ORM concreto, GitHub Actions, imagen Docker y estrategia de secretos.
