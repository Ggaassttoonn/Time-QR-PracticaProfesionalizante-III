# Stack tecnológico

> Time QR — Stack real implementado en el repositorio.

## Backend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework / lenguaje | NestJS + TypeScript | ^11.0.1 / ^5.7.3 |
| Runtime | Node.js | ≥ 18.18 |
| Base de datos | PostgreSQL | 16 |
| ORM / acceso a datos | TypeORM (`@nestjs/typeorm`) + `pg` (patrón Repository + entidades con comportamiento y relaciones navegables) | ^0.3.20 / ^8.14.0 |
| Auth | Passport + JWT (`passport-jwt`, `jsonwebtoken`, `bcryptjs`) en cookies `httpOnly` (`token` y `refresh_token`) + Google OAuth 2.0 | ^0.7.0 / ^9.0.2 |
| Validación | `class-validator` + `class-transformer` (`ValidationPipe`) | ^0.14.1 |
| Linter | ESLint (`typescript-eslint`) + Prettier | ^9.18.0 |
| Tests | Jest + Supertest + `@nestjs/testing` | ^29.7.0 / ^7.0.0 |

## Frontend

| Componente | Tecnología | Versión |
|---|---|---|
| Framework | React + Vite | React 19.2.8 / Vite 8 |
| Lenguaje | JavaScript (JSX) | — |
| CSS | CSS propio (`src/components/styles/`) | — |
| QR / Mapas | `qrcode`, `jsqr`, `leaflet` | ^1.5.4 / ^1.4.0 / ^1.9.4 |
| Animación / scroll | GSAP, Lenis, imagesloaded | ^3.15 / ^1.3 / ^5 |
| Linter | oxlint | ^1.79 |

## Herramientas

| Herramienta | Uso |
|---|---|
| Git + GitHub | Control de versiones, issues, milestones, Projects |
| npm workspaces + concurrently | Monorepo: `frontend/` + `backend/` |
| Vite proxy | `/api` → `http://localhost:3000` en desarrollo |
| Pruebas | Suite automatizada Jest + Supertest (`npm test -w backend`) |
| Docker Compose | Despliegue multi-servicio (`db` PostgreSQL 16 + `backend` NestJS + `frontend` compilado) |

## Requisitos del entorno de desarrollo

- Node.js ≥ 18.18
- npm ≥ 9
- Git
- PostgreSQL 16 (local o vía `docker-compose up -d db`)
- Navegador actual (Chrome, Edge, Firefox o Safari)

## Justificación

| Elección | Por qué | Qué evidencia de la carrera |
|---|---|---|
| **React + Vite** | SPA rápida para login, panel, billetera y `/entrada/:token`. Hot reload y proxy `/api` evitan CORS. | Interfaces, componentes, hooks propios, consumo de API. |
| **CSS propio** | Control total del look (tema claro/oscuro, glass). | Maquetado y usabilidad (RNF-07, RNF-08). |
| **`qrcode` / `jsqr`** | Generación y lectura de QR en cliente y servidor (RF-15). | Integración de librerías sobre contrato propio. |
| **NestJS + TypeScript** | Arquitectura modular estricta (14 módulos), inyección de dependencias nativa, Guards, Pipes y Estrategias. | POO, patrones Repository y Strategy, API REST. |
| **TypeORM + PostgreSQL** | Entidades de dominio ricas con comportamiento propio y relaciones navegables (`@ManyToOne`, `@OneToMany`), más integridad referencial y transacciones `FOR UPDATE`. | ORM, modelo relacional, consultas sin N+1, SQL. |
| **JWT en cookies `httpOnly` + roles** | Sesión protegida contra XSS (sin tokens en `localStorage`, body JSON ni URLs); autorización por rol en servidor (RF-07, RNF-04). | Autenticación, autorización y seguridad web. |
| **npm workspaces** | Un repo, un `npm run dev` (ADR-001). | Gestión de proyecto y control de versiones. |
| **Docker Compose** | Un comando para levantar base de datos y aplicación en el servidor del docente. | Despliegue e integración continua. |

Detalle de modelo, API y ADR: `modelo-de-datos.md`, `diseno-api.md`, `decisiones.md`.
