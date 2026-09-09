# Stack tecnológico

## Backend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework / lenguaje | Next.js (Route Handlers) + TypeScript | 16.3.4 / ~5 |
| Base de datos | _(a definir en S3)_ | — |
| ORM / acceso a datos | _(a definir — hoy usa `_store.ts` en memoria)_ | — |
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

_(Completar: por qué se eligió este stack y qué aprendizajes de la carrera se evidencian con cada elección.)