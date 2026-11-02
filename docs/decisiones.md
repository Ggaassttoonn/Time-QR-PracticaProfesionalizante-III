# Registro de decisiones (ADR)

> Sprint 2 — Anteproyecto (II) · Time QR.
> Registro de las decisiones técnicas significativas: contexto, opciones y decisión.

## ADR-001 · Organización del monorepo (npm workspaces)

- **Contexto:** el proyecto necesita un frontend y un backend en un solo repositorio.
- **Decisión:** monorepo npm workspaces con `frontend/` (React + Vite) y `backend/` (Next.js API).
- **Alternativas consideradas:** servidores separados en repos, carpetas en un único servidor.

## ADR-002 · Persistencia PostgreSQL (Sprint 3)

- **Contexto:** el backend persiste en memoria (`_store.ts`). El modelo de S2 exige integridad, aforo, auditoría y sobrevida al restart.
- **Decisión:** PostgreSQL como SGBD. Tablas según `docs/modelo-de-datos.md`. Acceso por capa de datos en el backend Next.js (reemplaza los `Map` actuales).
- **Alternativas consideradas:** seguir en memoria (no cumple RF-19/RF-20 ni el restart); SQLite (simple, peor para el deploy Docker del docente); MongoDB (el dominio es relacional: aforo, FK, estados).
- **Consecuencia:** S3 incluye migraciones, variables `DATABASE_URL` y semillas de un usuario por rol.

## ADR-003 · Autenticación JWT + roles como enum

- **Contexto:** el login demo (`password = timeqr`, sesión en `localStorage`) no tiene roles ni expiración (RNF-01, RF-07).
- **Decisión:** JWT firmado (exp ≤ 60 min) en `Authorization: Bearer`. El rol es enum en `usuarios` (`admin` \| `organizer` \| `staff` \| `participant`), no una tabla `roles`.
- **Alternativas consideradas:** sesiones server-side (más estado que mantener); tabla `roles` (sobre-diseño: 4 valores fijos sin atributos).
- **Consecuencia:** middleware de autorización en cada route handler; el frontend solo oculta UI.

## ADR-004 · Token de entrada = UUID v4 en la URL

- **Contexto:** el QR debe ser único, no predecible y consultable sin login (RF-14, RF-16, RNF-02).
- **Decisión:** `entradas.token` UUID v4; el QR codifica `{origin}/entrada/{token}`. La consulta es pública; marcar usada exige JWT + rol.
- **Alternativas consideradas:** JWT como token de entrada (más pesado, difícil de revocar); IDs secuenciales (predecibles).

## ADR-005 · (próxima: ORM, CI, despliegue)

Registrar en S3–S6: ORM concreto, GitHub Actions, imagen Docker y estrategia de secretos.
