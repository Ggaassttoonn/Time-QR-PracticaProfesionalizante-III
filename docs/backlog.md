# Product backlog y planificación de sprints

> Sprint 2 — Anteproyecto (II) · Time QR.
> Historias de usuario trazadas a RF/RNF. Estimación en puntos Fibonacci.
> Prioridad: **Must** = MVP (S3–S5) · **Should** = continuidad · **Could** = mejora.

## Épicas

| Épica | Objetivo | RF / RNF |
|---|---|---|
| E1 Autenticación | Registro, login, logout, recordar, QR-login, reset | RF-01 a RF-06, RNF-01, RNF-03 |
| E2 Autorización | Roles en servidor y UI | RF-07, RF-08, RNF-04 |
| E3 Eventos | CRUD, estados, aforo | RF-09 a RF-13 |
| E4 Entradas y QR | Emisión, visualización, consulta | RF-14 a RF-16, RNF-02 |
| E5 Control de acceso | Validar, anular, historial | RF-17 a RF-19 |
| E6 Métricas | Panel con datos reales | RF-20, RF-21 |
| E7 Calidad y entrega | Pruebas, Docker, CI, docs vivas | RNF-11 a RNF-16 |

---

## Product backlog

Formato: **como** \<rol\> **quiero** \<acción\> **para** \<valor\>. Criterio de aceptación = el del RF.

| ID | Historia | Épica | Puntos | Prioridad | Sprint | RF |
|---|---|---|---:|---|---|---|
| US-01 | Como visitante quiero registrarme con email y contraseña para obtener una cuenta de participante | E1 | 5 | Must | S3 | RF-01 |
| US-02 | Como usuario quiero iniciar sesión con email y contraseña para acceder a mi rol | E1 | 5 | Must | S3 | RF-02 |
| US-03 | Como usuario autenticado quiero cerrar sesión para proteger mi cuenta | E1 | 2 | Must | S3 | RF-03 |
| US-04 | Como usuario quiero marcar "Recordarme" para precargar mi email | E1 | 1 | Should | S3 | RF-04 |
| US-05 | Como usuario quiero recuperar mi contraseña por email para volver a entrar | E1 | 5 | Should | S6 | RF-05 |
| US-06 | Como usuario quiero aprobar el login desde el celular (QR) para entrar sin tipear | E1 | 5 | Must | S4 | RF-06 |
| US-07 | Como sistema quiero validar el rol en cada endpoint para impedir acciones no autorizadas | E2 | 8 | Must | S3 | RF-07 |
| US-08 | Como administrador quiero cambiar el rol de un usuario para asignar organizadores y staff | E2 | 3 | Should | S5 | RF-08 |
| US-09 | Como organizador quiero crear un evento con nombre, fecha, lugar y aforo | E3 | 5 | Must | S4 | RF-09 |
| US-10 | Como usuario quiero listar y ver el detalle de eventos publicados | E3 | 3 | Must | S4 | RF-10 |
| US-11 | Como organizador dueño quiero editar mi evento | E3 | 3 | Must | S4 | RF-11 |
| US-12 | Como organizador quiero publicar o cancelar un evento | E3 | 3 | Should | S5 | RF-12 |
| US-13 | Como organizador quiero que el aforo bloquee emisiones extra | E3 | 3 | Should | S5 | RF-13 |
| US-14 | Como participante quiero generar una entrada con token único | E4 | 5 | Must | S4 | RF-14 |
| US-15 | Como participante quiero ver el QR y la URL de mi entrada | E4 | 3 | Must | S4 | RF-15 |
| US-16 | Como cualquiera quiero consultar el estado de una entrada por token | E4 | 2 | Must | S4 | RF-16 |
| US-17 | Como controlador quiero marcar una entrada válida como usada, una sola vez | E5 | 5 | Must | S5 | RF-17 |
| US-18 | Como organizador quiero expirar una entrada manualmente | E5 | 2 | Should | S5 | RF-18 |
| US-19 | Como organizador quiero ver el historial de validaciones de mi evento | E5 | 5 | Should | S5 | RF-19 |
| US-20 | Como admin/organizador quiero un panel con emitidas, escaneos y % asistencia reales | E6 | 5 | Must | S5 | RF-20 |
| US-21 | Como admin/organizador quiero filtrar entradas por evento y estado | E6 | 3 | Should | S5 | RF-21 |
| US-22 | Como desarrollador quiero persistir el modelo en PostgreSQL (reemplazar `_store.ts`) | E7 | 8 | Must | S3 | modelo |
| US-23 | Como desarrollador quiero pruebas automatizadas de auth, entradas y validación | E7 | 8 | Must | S4–S6 | RNF-12 |
| US-24 | Como docente quiero instalar el sistema con Docker en el servidor del curso | E7 | 5 | Must | S6 | RNF-14 |
| US-25 | Como operador quiero un `/api/time` de diagnóstico | E7 | 1 | Must | S3 | RNF-16 |

**Total Must:** 65 pts · **Should:** 25 pts · **Could (fuera de tabla, backlog futuro):** pagos, email de entrada, export CSV, app nativa.

MVP (Must, S3–S5): US-01, 02, 03, 06, 07, 09, 10, 11, 14, 15, 16, 17, 20, 22, 23, 25.

---

## Planificación de sprints

Cada sprint = 2 semanas. Definición de terminado: código en `main`, RF cubiertos, `docs/` actualizado, lint sin errores.

### Sprint 1 — Anteproyecto (I) · cerrado

| Entregable | Estado |
|---|---|
| Fundamentación, RF/RNF (≥ 12), roles y permisos | Hecho |
| Relevamiento (entrevistas simuladas) | Hecho |
| `docs/fundamentacion.md`, `requerimientos.md`, `roles-y-permisos.md`, `relevamiento.md` | Hecho |

### Sprint 2 — Anteproyecto (II) · cerrado

| Entregable | Estado |
|---|---|
| Modelo de datos (DER + diccionario) | Hecho · `modelo-de-datos.md` |
| Diseño de la API | Hecho · `diseno-api.md` |
| Wireframes y mapa de navegación por rol | Hecho · `diseno-interfaz.md` |
| Product backlog y sprints 3–6 | Hecho · este documento |
| Matriz de responsabilidades | Hecho · `matriz-responsabilidades.md` |
| Stack, instalación inicial, ADR | Hecho · `stack.md`, `instalacion.md`, `decisiones.md` |
| Anteproyecto (Entrega 1) | Hecho · `anteproyecto.md` |

### Sprint 3 — Cimientos (persistencia + auth) · en curso

| Historia | Notas | Estado |
|---|---|---|
| US-22 | PostgreSQL + capa de datos; baja `_store.ts` | Hecho |
| US-01, US-02, US-03, US-04 | Registro, login JWT, logout, recordar | Hecho |
| US-07 | Middleware de rol en todos los endpoints protegidos | Hecho |
| US-25 | Conservar `/api/time` | Hecho |
| — | Semilla: 1 usuario por rol para pruebas | Hecho |

**DoD:** login real; 401/403 según matriz; datos sobreviven un restart.

**Documentación:** `docs/sprint-3.md`.

### Sprint 4 — Eventos + entradas + QR

| Historia | Notas |
|---|---|
| US-09, US-10, US-11 | CRUD eventos (alta, listado, detalle, edición) |
| US-14, US-15, US-16 | Emitir, mostrar QR, consultar por token |
| US-06 | QR-login atado a usuario real |
| US-23 (inicio) | Tests de auth y de emisión/consulta |

**DoD:** un participante genera QR de un evento publicado; `/entrada/:token` refleja estado persistido.

### Sprint 5 — Puerta + panel

| Historia | Notas |
|---|---|
| US-17 | Validar en puerta, idempotente |
| US-12, US-13 | Publicar/cancelar + cupo |
| US-18, US-19 | Expirar + historial |
| US-20, US-21 | Dashboard con números reales y filtros |
| US-08 | Cambio de rol (admin) |
| US-23 (ampliar) | Tests de validación y aforo |

**DoD:** segundo escaneo no cuenta; panel coincide con la base; staff no crea eventos.

### Sprint 6 — Entrega

| Historia | Notas |
|---|---|
| US-05 | Recuperación de contraseña (si hay tiempo) |
| US-23 (cierre) | Cobertura ≥ 60 % módulos críticos |
| US-24 | `Dockerfile` + `docker-compose.yml` + `docs/instalacion.md` |
| — | CI (GitHub Actions), pulido UI, usuarios de prueba por rol |

**DoD:** un comando levanta frontend + backend + DB; el docente entra con cada rol.

---

## Incidencias / bugs

| ID | Descripción | Épica | Estado | Notas |
|---|---|---|---|---|
| BUG-01 | Login fallaba con "Failed to fetch" cuando el frontend corría en un puerto distinto a 5173 (CORS) | E1 | Hecho | Se permite cualquier origen localhost/127.0.0.1 en dev; mensaje de red mejorado en `apiRequest` |

## Tablero (columnas)

`Backlog → Sprint actual → En curso → En revisión → Hecho`

Una historia = una issue de GitHub, etiqueta de épica (`e1-auth` … `e7-calidad`) y milestone `Sprint N`.

## Riesgos del plan

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Auth + persistencia se extienden en S3 | Retrasa eventos | Semilla SQL y login mínimo el día 1 de S3 |
| QR-login acoplado al usuario real | S4 | Mantener el flujo demo y reemplazar el email fijo |
| Alcance de UI (todas las vistas) | S5 saturado | Priorizar escanear + dashboard; usuarios/roles como Should |
| Modalidad individual | Cuello de botella | Cortes Must/Should estrictos; no abrir Could |

## Trazabilidad rápida RF → sprint

| RF | Sprint | Historia |
|---|---|---|
| RF-01, 02, 03, 04, 07 | S3 | US-01, 02, 03, 04, 07 |
| RF-06, 09, 10, 11, 14, 15, 16 | S4 | US-06, 09–11, 14–16 |
| RF-08, 12, 13, 17–21 | S5 | US-08, 12, 13, 17–21 |
| RF-05 | S6 | US-05 |
