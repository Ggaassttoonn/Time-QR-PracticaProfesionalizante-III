# Time QR · Documentación técnica

Índice de la documentación del Proyecto Integrador Final (Parte B — Práctica Profesionalizante III).

## Documentos

| Archivo | Contenido | Estado |
|---|---|---|
| [anteproyecto.md](anteproyecto.md) | Anteproyecto — Entrega 1 | Completado (S2) |
| [relevamiento.md](relevamiento.md) | Entrevistas simuladas, minutas y trazabilidad a RF | Completado (S1) |
| [fundamentacion.md](fundamentacion.md) | Problema, usuarios, alcance y valor esperado | Completado (S1) |
| [requerimientos.md](requerimientos.md) | Requerimientos funcionales (RF) y no funcionales (RNF) | Completado (S1) |
| [roles-y-permisos.md](roles-y-permisos.md) | Roles de usuario y permisos | Completado (S1) |
| [modelo-de-datos.md](modelo-de-datos.md) | DER y diccionario de datos | Completado (S2) |
| [diseno-api.md](diseno-api.md) | Diseño de la API (endpoints, métodos, auth) | Completado (S2) |
| [diseno-interfaz.md](diseno-interfaz.md) | Wireframes y mapa de navegación por rol | Completado (S2) |
| [backlog.md](backlog.md) | Product backlog (US-01 a US-33), cierre de sprints 1–6 e incidencias | Completado (S6) |
| [definicion-de-terminado.md](definicion-de-terminado.md) | Definición de Terminado (DoD) por historia, sprint y entrega | Completado (S6) |
| [retrospectiva.md](retrospectiva.md) | Retrospectiva ágil de Sprints 3–6 y plan de acción | Completado (S6) |
| [analisis-causa-raiz.md](analisis-causa-raiz.md) | Análisis de Causa Raíz (5 Porqués) de defectos y desvíos | Completado (S6) |
| [gestion-configuracion.md](gestion-configuracion.md) | Gestión de configuración, CI (GitHub Actions) y GitHub Issues | Completado (S6) |
| [matriz-responsabilidades.md](matriz-responsabilidades.md) | Matriz RACI (modalidad individual) | Completado (S2) |
| [stack.md](stack.md) | Stack tecnológico real y justificación | Completado (S6) |
| [decisiones.md](decisiones.md) | Registro de decisiones de arquitectura (ADR-001 a ADR-014) | Completado (S6) |
| [instalacion.md](instalacion.md) | Instalación local y despliegue con Docker Compose | Completado (S6) |
| [mapa-del-proyecto.md](mapa-del-proyecto.md) | Mapa rápido del proyecto para VS Code y examen (migraciones, vistas, botones y módulos) | Completado |
| [pruebas.md](pruebas.md) | Plan de pruebas, suite automatizada (Jest + Vitest), CI e Issues `#71`–`#76` | Completado (S6) |
| [historia-del-proyecto.md](historia-del-proyecto.md) | Cronología del desarrollo, metodología y evolución del repositorio | Completado |

## Estado de avance

- **Sprint 1 — Anteproyecto (I):** relevamiento, fundamentación, RF/RNF, roles. Cerrado.
- **Sprint 2 — Anteproyecto (II) + Entrega 1:** modelo, API, interfaz, backlog, stack, anteproyecto. Cerrado.
- **Sprint 3 — Cimientos (persistencia + auth):** PostgreSQL, JWT `httpOnly`, guards de rol, `/api/time`. Cerrado (`docs/sprint-3.md`).
- **Sprint 4 — Eventos + entradas + QR + calendario + temas:** CRUD eventos, emisión/consulta QR, QR-login, calendario, tema claro/oscuro. Cerrado.
- **Sprint 5 — Puerta + panel + catering + estacionamientos + geo:** validación idempotente, QR unificado, aforo, dashboard, catering, estacionamientos y mapas. Cerrado.
- **Sprint 6 — Pagos, billetera, Docker, CI, calidad y entrega:** Mercado Pago, billetera, Google OAuth, reset password, Docker Compose, GitHub Actions CI, Issues `#71`–`#76`, DoD, retrospectiva y RCA. Cerrado.
