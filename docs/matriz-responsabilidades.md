# Matriz de responsabilidades

> Sprint 2 — Anteproyecto (II) · Time QR.
> El dispositivo pide **matriz de responsabilidades en equipos**. Time QR se cursa en
> **modalidad individual** (autor: Riquel Azula, Horacio Gastón). Esta matriz deja
> explícito quién hace qué: el estudiante cubre todos los roles de entrega; el docente
> evalúa.

## Equipo

| Persona | Rol en el proyecto |
|---|---|
| Riquel Azula, Horacio Gastón | Análisis, diseño, backend, frontend, pruebas, documentación y despliegue |
| Docente de PP III | Evaluación de rúbricas, servidor de despliegue, feedback de sprints |

## Leyenda RACI

| Letra | Significado |
|---|---|
| **R** | Responsible — ejecuta el trabajo |
| **A** | Accountable — responde por el resultado (una sola A por fila) |
| **C** | Consulted — se consulta (docente / rúbrica) |
| **I** | Informed — se informa (entrega del sprint) |

## Matriz por entregable

| Entregable | Estudiante | Docente |
|---|:---:|:---:|
| Fundamentación y RF/RNF (S1) | R / A | C / I |
| Roles y permisos (S1) | R / A | C / I |
| DER + diccionario (S2) | R / A | C / I |
| Diseño de API (S2) | R / A | C / I |
| Wireframes y navegación por rol (S2) | R / A | C / I |
| Product backlog y sprints (S2) | R / A | C / I |
| Persistencia PostgreSQL (S3) | R / A | I |
| Autenticación y JWT (S3) | R / A | I |
| Autorización por rol (S3) | R / A | I |
| CRUD de eventos (S4) | R / A | I |
| Emisión de entradas y QR (S4) | R / A | I |
| Validación en puerta (S5) | R / A | I |
| Panel de métricas (S5) | R / A | I |
| Suite de pruebas (S4–S6) | R / A | I |
| Docker + instalación (S6) | R / A | C |
| Despliegue en servidor del curso (S6) | R | A* |

\* El docente habilita el servidor; el estudiante ejecuta el procedimiento documentado en `instalacion.md`.

## Matriz por disciplina (auto-organización)

Aunque no hay división entre personas, el trabajo se parte por **disciplina** para no mezclar
compromisos dentro del sprint:

| Disciplina | S2 | S3 | S4 | S5 | S6 |
|---|---|---|---|---|---|
| Análisis / docs | R | R (actualizar RF) | R | R | R (instalación) |
| Backend / API | — | R | R | R | R (endurecer) |
| Frontend / UI | Wireframes | Login real | Eventos + QR | Puerta + panel | Pulido |
| Datos | DER | Migraciones | Semillas eventos | Consultas de métricas | Backup compose |
| Pruebas | — | Auth | Entradas | Validación | Cobertura + CI |
| DevOps | — | `.env` | — | — | Docker + Actions |

## Si el proyecto pasara a equipo

Plantilla lista para 3 integrantes (no aplica hoy):

| Entregable | Integrante A (backend) | Integrante B (frontend) | Integrante C (docs/QA) |
|---|:---:|:---:|:---:|
| API y persistencia | R / A | C | I |
| Vistas y navegación | C | R / A | I |
| Documentación y rúbricas | C | C | R / A |
| Pruebas | C | C | R / A |
| Integración / deploy | R | R | A |

## Comunicación y evidencia

- Issues + milestones de GitHub = tablero del sprint (`docs/backlog.md`).
- Cada sprint cierra con commit en `docs/` (estado de RF) y código en `main`.
- Decisiones de diseño en `docs/decisiones.md` (ADR).
