# Stack tecnológico

> Sprint 2 — Anteproyecto (II) · Time QR.
> Elección libre del dispositivo. Cada pieza se justifica y se ata a un aprendizaje de la carrera.

## Backend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework / lenguaje | Next.js (Route Handlers) + TypeScript | 16.3.4 / ~5 |
| Runtime | Node.js | ≥ 18.18 |
| Base de datos | PostgreSQL (objetivo S3; hoy `_store.ts` en memoria) | 16 |
| ORM / acceso a datos | Capa de datos en Route Handlers (S3) | — |
| Auth | JWT Bearer (S3; hoy login demo) | — |
| Linter | ESLint (`eslint-config-next`) | ^9 |

## Frontend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework | React + Vite | React 19.2.8 / Vite 8 |
| Lenguaje | JavaScript (JSX) | — |
| CSS | CSS propio (`src/components/styles/`) | — |
| QR | `qrcode` | ^1.5.4 |
| Animación / scroll | GSAP, Lenis, imagesloaded | ^3.15 / ^1.3 / ^5 |
| Linter | oxlint | ^1.79 |

## Herramientas

| Herramienta | Uso |
|---|---|
| Git + GitHub | Control de versiones, issues, milestones, Projects, Discussions |
| npm workspaces + concurrently | Monorepo: `frontend/` + `backend/` |
| Vite proxy | `/api` → `http://localhost:3000` en desarrollo |
| Pruebas | Suite automatizada (S4–S6; comando único, cobertura ≥ 60 % en auth/entradas/validación) |
| GitHub Actions | CI (pendiente, S6) |
| Docker Compose | Despliegue en servidor del docente (pendiente, S6) |

## Requisitos del entorno de desarrollo

- Node.js ≥ 18.18
- npm ≥ 9
- Git
- Navegador actual (Chrome, Edge, Firefox o Safari)
- PostgreSQL 16 a partir del Sprint 3 (en S1–S2 no hace falta: persistencia en memoria)

## Justificación

| Elección | Por qué | Qué evidencia de la carrera |
|---|---|---|
| **React + Vite** | SPA rápida para login, panel y `/entrada/:token`. Hot reload y proxy `/api` evitan CORS. | Interfaces, componentes, consumo de API. |
| **CSS propio** | Control total del look (tema claro/oscuro, glass). Sin acoplar un kit que el docente no pide. | Maquetado y usabilidad (RNF-07, RNF-08). |
| **`qrcode`** | Genera el QR de la URL de la entrada en el cliente (RF-15). | Integración de librería sobre un contrato propio. |
| **Next.js Route Handlers + TypeScript** | API REST tipada, un solo runtime Node, fácil de dockerizar. Modo estricto → RNF-11. | Arquitectura por capas, API propia, POO/tipos. |
| **PostgreSQL** | Dominio relacional: aforo, FK, estados, auditoría. ADR-002. | Modelo de datos, integridad, SQL. |
| **JWT + roles en servidor** | Separación de responsabilidades (RF-07); la UI no es la seguridad (RNF-04). | Autenticación y autorización. |
| **npm workspaces** | Un repo, un `npm run dev` (ADR-001). | Gestión de proyecto y control de versiones. |
| **GitHub (issues, milestones, Projects)** | Obligatorio en el dispositivo: tablero Scrum. | Metodologías ágiles. |
| **Docker + Actions (S6)** | Un comando en el servidor del docente; evidencia de CI. | Despliegue e integración continua. |

Detalle de modelo, API y ADR: `modelo-de-datos.md`, `diseno-api.md`, `decisiones.md`.
