# Retrospectiva del proyecto (Sprints 3–6)

> Time QR — Revisión ágil de proceso, producto y gestión (modalidad individual, con seguimiento diario en Dailies).

Esta retrospectiva consolida el cierre de los Sprints 3, 4, 5 y 6, contrastando lo planificado en el anteproyecto con lo efectivamente construido y las devoluciones de las cátedras de **Testing** y **Fundamentos de Ingeniería de Software II**.

---

## 1. Qué salió bien (Keep)

- **Ritmo constante en Dailies:** se sostuvo la participación diaria a lo largo de todo el proyecto, manteniendo visibilidad de avances y bloqueos.
- **Evolución real del producto:** el sistema superó el MVP mínimo e incorporó funcionalidades completas y útiles para el dominio real:
  - Arquitectura modular en NestJS (14 módulos) con frontend React 19 + Vite 8.
  - Temas visuales claro/oscuro (`useTheme`), calendario mensual (`CalendarioView`), mapa interactivo (`MapModal` + `GeoModule`).
  - Módulos de **Catering**, **Estacionamientos** (control de cupos e ingreso/egreso QR), **Pagos** (Mercado Pago + webhook HMAC), **Billetera** y **QR unificado**.
  - Empaquetado reproducible con `Dockerfile` y `docker-compose.yml`.
- **Estrategia de testing sin dependencias externas:** la implementación de `FakePool` en memoria (`backend/test/support/fake-pool.ts`) permitió alcanzar 451 pruebas en backend (214 unitarias + 237 e2e) y 32 en frontend (Vitest) ejecutables en segundos sin depender de PostgreSQL externo.
- **Trazabilidad de diseño de interfaz:** wireframes con capturas reales, mapa de navegación por rol y matriz vista × rol claros desde etapas tempranas.

---

## 2. Qué no salió tan bien / Qué mejorar (Problems)

1. **Desfasaje entre el código y la documentación de gestión (`docs/backlog.md`):**
   - Mientras el código avanzaba rápidamente en los Sprints 4, 5 y 6 (Docker, temas, calendario, tickets/billetera, catering, estacionamiento), `docs/backlog.md` quedó congelado con el Sprint 3 marcado "en curso".
2. **Circuito de gestión de configuración incompleto hasta el final de S6:**
   - Durante S3–S5 no se contó con pipeline de CI en GitHub Actions ni se trackearon formalmente los defectos en GitHub Issues; recién al recibir la devolución de Testing se implementó `.github/workflows/ci.yml` y se abrieron/cerraron los Issues `#71`–`#76`.
3. **Justificación insuficiente de decisiones arquitectónicas no convencionales:**
   - El uso de NestJS con SQL parametrizado a mano sobre `pg` (`DATABASE_POOL`) en lugar de un ORM tradicional se tomó por razones técnicas válidas (control de `FOR UPDATE`, `CHECK` constraints y `FakePool`), pero solo había 5 ADRs en `docs/decisiones.md` (y el ADR-005 era un marcador vacío).
4. **Falta de artefactos ágiles formales de cierre:**
   - No estaban documentadas explícitamente la Definición de Terminado (DoD), la retrospectiva ni el análisis de causa raíz de los defectos detectados.
5. **Linting en backend no bloqueante en CI:**
   - Aunque el frontend ejecuta `oxlint` en CI, el backend aún tiene warnings/errores de ESLint preexistentes que impiden sumar `npm run lint -w backend` como paso bloqueante.

---

## 3. Acciones concretas ejecutadas (Action Items)

| # | Acción | Responsable | Estado | Evidencia |
|---|---|---|---|---|
| A1 | Implementar pipeline CI en GitHub Actions para backend (Jest unit + e2e + build) y frontend (Vitest + oxlint + build) | Horacio Riquel | Hecho | `.github/workflows/ci.yml` (run `44419755108` en verde) |
| A2 | Registrar y cerrar los defectos detectados por pruebas como GitHub Issues | Horacio Riquel | Hecho | Issues `#71` a `#76` en `docs/pruebas.md` |
| A3 | Agregar plantillas estándar de Issues (bugs e historias) y Pull Requests | Horacio Riquel | Hecho | `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md` |
| A4 | Actualizar `docs/backlog.md` y `docs/sprint-3.md` con el cierre real de S3–S6 y todas las historias implementadas (US-01 a US-33) | Horacio Riquel | Hecho | `docs/backlog.md`, `docs/sprint-3.md` |
| A5 | Ampliar `docs/decisiones.md` de 5 a 12 ADRs justificando el stack SQL manual + TypeORM, `FakePool`, CI, Docker y módulos extendidos | Horacio Riquel | Hecho | `docs/decisiones.md` (ADR-001 a ADR-012) |
| A6 | Documentar formalmente la Definición de Terminado, la Retrospectiva, el Análisis de Causa Raíz y la Gestión de Configuración | Horacio Riquel | Hecho | `docs/definicion-de-terminado.md`, `retrospectiva.md`, `analisis-causa-raiz.md`, `gestion-configuracion.md` |
| A7 | Corregir warnings de ESLint en `backend/src/` para habilitar `npm run lint -w backend` en CI | Horacio Riquel | Pendiente (backlog técnico post-entrega) | `docs/pruebas.md` |
