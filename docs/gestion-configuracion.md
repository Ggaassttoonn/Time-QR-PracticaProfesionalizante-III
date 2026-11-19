# Gestión de Configuración y Trazabilidad

> Time QR — Circuito completo de gestión de configuración (Unidad 2: control de versiones, CI, gestión de incidencias y entornos).

---

## 1. Control de versiones (Git + GitHub)

- **Repositorio:** `https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III`
- **Rama principal:** `main` (código estable, compilable y verificado por CI).
- **Flujo de trabajo:**
  1. Cada historia de usuario o defecto parte de un **GitHub Issue** con etiqueta de épica y milestone del sprint.
  2. El desarrollo se realiza en ramas o commits trazables al Issue correspondiente.
  3. Toda integración hacia `main` ejecuta automáticamente el pipeline de CI (`.github/workflows/ci.yml`).

---

## 2. Integración Continua (CI — GitHub Actions)

- **Workflow:** [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)
- **Disparadores:** `push` y `pull_request` sobre `main` y `master`.
- **Jobs paralelos (runner `ubuntu-latest`, Node 22):**
  - **`backend` (`Backend (Jest + Build)`):**
    1. `npm install --no-audit --no-fund`
    2. `npm test -w backend` (pruebas unitarias Jest)
    3. `npm run test:e2e -w backend` (pruebas e2e Jest + Supertest contra PostgreSQL real vía `E2E_DATABASE_URL`)
    4. `npm run build -w backend` (compilación TypeScript)
  - **`frontend` (`Frontend (Vitest + Lint + Build)`):**
    1. `npm install --no-audit --no-fund`
    2. `npm test -w frontend` (Vitest + `@testing-library/react` + `jsdom`)
    3. `npm run lint -w frontend` (`oxlint`)
    4. `npm run build -w frontend` (Vite build)
- **Evidencia de ejecución:** run `44419755108` (commit `d01326f`) finalizado en verde (451 pruebas backend + 32 pruebas frontend).

---

## 3. Gestión de incidencias y cambios (GitHub Issues & Templates)

Para cerrar el circuito entre pruebas, defectos y código:

- **Plantillas estandarizadas:**
  - [`.github/ISSUE_TEMPLATE/bug_report.md`](../.github/ISSUE_TEMPLATE/bug_report.md) — reporte de defectos con pasos de reproducción, comportamiento esperado/actual, módulo afectado y análisis de causa raíz.
  - [`.github/ISSUE_TEMPLATE/user_story.md`](../.github/ISSUE_TEMPLATE/user_story.md) — historia de usuario con épica, estimación Fibonacci, RF/RNF y checklist de DoD.
  - [`.github/pull_request_template.md`](../.github/pull_request_template.md) — checklist de PR alineado a `docs/definicion-de-terminado.md`.
- **Issues registrados y cerrados en el repositorio:**
  - `#77` — BUG-01: login con `Failed to fetch` por CORS en desarrollo (orígenes localhost/127.0.0.1 y mensaje de red en `apiRequest`).
  - `#71` — POST de acción devolvían `201` en lugar de `200` (`@HttpCode(200)`).
  - `#72` — Email validado antes de `trim()` en login/registro (`@Transform`).
  - `#73` — `POST /api/eventos/:id/entradas` devolvía `500` con evento inexistente (`NotFoundException` 404).
  - `#74` — `GET /api/entrada/:token` exigía JWT siendo pública (guard por ruta).
  - `#75` — `DatabaseModule` conectando a base real en e2e tras sumar TypeORM (`DATABASE_ORM=false`).
  - `#76` — Rol `staff` bloqueado con `403` al validar QR en entradas, catering y estacionamientos.

---

## 4. Gestión de entornos, secretos y artefactos

- **Plantilla de variables:** `.env.example` versionada en Git; archivos `.env.local` excluidos por `.gitignore`.
- **Base de datos versionada:** migraciones SQL incrementales en `backend/db/migrations/` (`001_schema.sql`, `002_seed.sql`, etc.).
- **Empaquetado reproducible:** `Dockerfile` (`node:20-alpine`) y `docker-compose.yml` (`db` + `backend` sirviendo API y SPA compilado) garantizan paridad entre desarrollo, CI y despliegue.
