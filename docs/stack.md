# Stack tecnológico

## Backend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework / lenguaje | Next.js (Route Handlers) + TypeScript | 16.3.4 / ~5 |
| Base de datos | PostgreSQL (objetivo S3; hoy `_store.ts` en memoria) | 16 |
| ORM / acceso a datos | Capa de datos en Route Handlers (a implementar S3) | — |
| Linter | ESLint (eslint-config-next) | ^9 |

## Frontend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework | React + Vite | React 19.2.8 / Vite 6 |
| Lenguaje | JavaScript (JSX) | — |
| Framework CSS | CSS propio (`src/components/styles/`) | — |
| Linter | oxlint (`.oxlintrc.json`) | — |

## Herramientas

| Herramienta | Uso |
|---|---|
| npm workspaces + concurrently | Monorepo: frontend + backend |
| Git + GitHub | Control de versiones, issues, milestones, kanban |
| Vite proxy | `/api` → `http://localhost:3000` en desarrollo |
| GitHub Actions | Integración continua (pendiente, S6) |
| Docker | Despliegue en servidor del docente (pendiente, S6) |

## Requisitos del entorno de desarrollo

- Node.js ≥ 18.18
- npm ≥ 9

## Justificación

- **React + Vite:** SPA rápida para login, panel y vista de entrada; el proxy `/api` evita CORS en desarrollo. Evidencia el trabajo de interfaces de la carrera.
- **Next.js Route Handlers + TypeScript:** API REST tipada, un runtime Node conocido, fácil de dockerizar. El modo estricto cubre RNF-11.
- **PostgreSQL:** el dominio es relacional (aforo, FK, estados, auditoría). Decisión ADR-002; se materializa en S3.
- **npm workspaces:** un solo repo y un solo `npm run dev` para frontend y backend (ADR-001).
- **JWT + roles en servidor:** separación de responsabilidades (RF-07) y seguridad no delegada al cliente (RNF-04).

Detalle de modelo y API: `modelo-de-datos.md`, `diseno-api.md`, `decisiones.md`.