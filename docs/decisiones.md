# Registro de decisiones (ADR)

Registro de las decisiones técnicas significativas del proyecto: contexto, opciones consideradas y decisión tomada.

## ADR-001 · Organización del monorepo (npm workspaces)

- **Contexto:** el proyecto necesita un frontend y un backend en un solo repositorio.
- **Decisión:** monorepo npm workspaces con `frontend/` (React + Vite) y `backend/` (Next.js API).
- **Alternativas consideradas:** servidores separados en repos, carpetas en un único servidor.

## ADR-002 · (próxima: modelo de datos / persistencia S3)

_(Registrar aquí las decisiones a medida que se toman: stack, ORM, autenticación, CI, despliegue, etc.)