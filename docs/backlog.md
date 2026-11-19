# Product backlog y planificación de sprints

> Time QR — Sprints 1 a 6 cerrados (actualizado a noviembre de 2026).
> Historias de usuario trazadas a RF/RNF y a la implementación real del repositorio. Estimación en puntos Fibonacci.
> Prioridad: **Must** = MVP (S3–S5) · **Should** = continuidad · **Could** = mejora e integraciones extendidas.

## Épicas

| Épica | Objetivo | RF / RNF |
|---|---|---|
| E1 Autenticación | Registro, login, logout, recordar, QR-login, reset, Google OAuth | RF-01 a RF-06, RNF-01, RNF-03 |
| E2 Autorización | Roles en servidor y UI | RF-07, RF-08, RNF-04 |
| E3 Eventos | CRUD, estados, aforo, calendario, mapas | RF-09 a RF-13 |
| E4 Entradas, Billetera y QR | Emisión, visualización, consulta, pagos y billetera unificada | RF-14 a RF-16, RNF-02 |
| E5 Control de acceso | Validar entrada/QR unificado, anular, historial | RF-17 a RF-19 |
| E6 Métricas y servicios | Panel con datos reales, catering, estacionamientos | RF-20, RF-21 |
| E7 Calidad, UX y entrega | Pruebas, temas, Docker, CI, gestión de configuración y docs vivas | RNF-07, RNF-08, RNF-11 a RNF-16 |

---

## Product backlog

Formato: **como** \<rol\> **quiero** \<acción\> **para** \<valor\>. Criterio de aceptación = el del RF + [Definición de Terminado](definicion-de-terminado.md).

| ID | Historia | Épica | Puntos | Prioridad | Sprint | RF / Alcance | Estado |
|---|---|---|---:|---|---|---|---|
| US-01 | Como visitante quiero registrarme con email y contraseña para obtener una cuenta de participante | E1 | 5 | Must | S3 | RF-01 | Hecho |
| US-02 | Como usuario quiero iniciar sesión con email y contraseña para acceder a mi rol | E1 | 5 | Must | S3 | RF-02 | Hecho |
| US-03 | Como usuario autenticado quiero cerrar sesión para proteger mi cuenta | E1 | 2 | Must | S3 | RF-03 | Hecho |
| US-04 | Como usuario quiero marcar "Recordarme" para precargar mi email | E1 | 1 | Should | S3 | RF-04 | Hecho |
| US-05 | Como usuario quiero recuperar mi contraseña por email para volver a entrar | E1 | 5 | Should | S6 | RF-05 | Hecho |
| US-06 | Como usuario quiero aprobar el login desde el celular (QR) para entrar sin tipear | E1 | 5 | Must | S4 | RF-06 | Hecho |
| US-07 | Como sistema quiero validar el rol en cada endpoint para impedir acciones no autorizadas | E2 | 8 | Must | S3 | RF-07 | Hecho |
| US-08 | Como administrador quiero cambiar el rol de un usuario para asignar organizadores y staff | E2 | 3 | Should | S5 | RF-08 | Hecho |
| US-09 | Como organizador quiero crear un evento con nombre, fecha, lugar y aforo | E3 | 5 | Must | S4 | RF-09 | Hecho |
| US-10 | Como usuario quiero listar y ver el detalle de eventos publicados | E3 | 3 | Must | S4 | RF-10 | Hecho |
| US-11 | Como organizador dueño quiero editar mi evento | E3 | 3 | Must | S4 | RF-11 | Hecho |
| US-12 | Como organizador quiero publicar o cancelar un evento | E3 | 3 | Should | S5 | RF-12 | Hecho |
| US-13 | Como organizador quiero que el aforo bloquee emisiones extra | E3 | 3 | Should | S5 | RF-13 | Hecho |
| US-14 | Como participante quiero generar una entrada con token único | E4 | 5 | Must | S4 | RF-14 | Hecho |
| US-15 | Como participante quiero ver el QR y la URL de mi entrada | E4 | 3 | Must | S4 | RF-15 | Hecho |
| US-16 | Como cualquiera quiero consultar el estado de una entrada por token | E4 | 2 | Must | S4 | RF-16 | Hecho |
| US-17 | Como controlador quiero marcar una entrada válida como usada, una sola vez | E5 | 5 | Must | S5 | RF-17 | Hecho |
| US-18 | Como organizador quiero expirar una entrada manualmente | E5 | 2 | Should | S5 | RF-18 | Hecho |
| US-19 | Como organizador quiero ver el historial de validaciones de mi evento | E5 | 5 | Should | S5 | RF-19 | Hecho |
| US-20 | Como admin/organizador quiero un panel con emitidas, escaneos y % asistencia reales | E6 | 5 | Must | S5 | RF-20 | Hecho |
| US-21 | Como admin/organizador quiero filtrar entradas por evento y estado | E6 | 3 | Should | S5 | RF-21 | Hecho |
| US-22 | Como desarrollador quiero persistir el modelo en PostgreSQL (reemplazar `_store.ts`) | E7 | 8 | Must | S3 | modelo | Hecho |
| US-23 | Como desarrollador quiero pruebas automatizadas de auth, entradas, módulos y frontend | E7 | 8 | Must | S4–S6 | RNF-12 | Hecho |
| US-24 | Como docente quiero instalar el sistema con Docker en el servidor del curso | E7 | 5 | Must | S6 | RNF-14 | Hecho |
| US-25 | Como operador quiero un `/api/time` de diagnóstico | E7 | 1 | Must | S3 | RNF-16 | Hecho |
| US-26 | Como usuario quiero alternar entre tema claro y oscuro con persistencia local | E7 | 2 | Should | S4 | RNF-07, RNF-08 | Hecho |
| US-27 | Como usuario quiero visualizar los eventos publicados en un calendario mensual y ver su ubicación en mapa | E3 | 5 | Could | S4–S5 | Calendario + Geo (`CalendarioView`, `MapModal`) | Hecho |
| US-28 | Como participante quiero comprar entradas pagas (Mercado Pago) y ver mis tickets y servicios en una billetera unificada | E4 | 8 | Could | S6 | `PagosModule`, `BilleteraModule`, `BilleteraView` | Hecho |
| US-29 | Como organizador/participante quiero gestionar y adquirir ítems de catering por evento | E6 | 5 | Could | S5–S6 | `CateringModule`, `CateringView` | Hecho |
| US-30 | Como organizador/staff/participante quiero gestionar estacionamientos con cupos e ingreso/egreso por QR | E6 | 5 | Could | S5–S6 | `EstacionamientosModule`, `EstacionamientosView` | Hecho |
| US-31 | Como controlador quiero escanear cualquier QR (entrada, catering o estacionamiento) desde un lector unificado | E5 | 3 | Should | S5–S6 | `QrModule` | Hecho |
| US-32 | Como usuario quiero iniciar sesión con Google OAuth 2.0 como alternativa al formulario | E1 | 3 | Could | S6 | `AuthModule` (Google OAuth) | Hecho |
| US-33 | Como equipo/docente quiero pipeline CI en GitHub Actions y trazabilidad de defectos en GitHub Issues | E7 | 5 | Must | S6 | `.github/workflows/ci.yml`, Issues `#71`–`#76` | Hecho |

**Resumen:** 33 historias implementadas y cerradas en S3–S6 (65 pts Must iniciales + 25 pts Should + 36 pts de alcance extendido implementado en S4–S6).

---

## Planificación y cierre de sprints

Cada sprint = 2 semanas. Ver criterios transversales en [Definición de Terminado (DoD)](definicion-de-terminado.md), retrospectiva en [Retrospectiva](retrospectiva.md) y trazabilidad de configuración en [Gestión de configuración](gestion-configuracion.md).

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

### Sprint 3 — Cimientos (persistencia + auth) · cerrado

| Historia | Notas | Estado |
|---|---|---|
| US-22 | PostgreSQL + migraciones SQL + capa de datos (`pg` Pool); baja `_store.ts` | Hecho |
| US-01, US-02, US-03, US-04 | Registro, login JWT (`httpOnly`), logout, recordar | Hecho |
| US-07 | Guards `JwtAuthGuard` y `RolesGuard` en todos los endpoints protegidos | Hecho |
| US-25 | Endpoint de diagnóstico `/api/time` | Hecho |
| — | Semilla SQL `002_seed.sql`: 1 usuario por rol para pruebas | Hecho |

**DoD:** login real; 401/403 según matriz; datos sobreviven un restart. **Documentación:** `docs/sprint-3.md`.

### Sprint 4 — Eventos + entradas + QR + calendario + temas · cerrado

| Historia | Notas | Estado |
|---|---|---|
| US-09, US-10, US-11 | CRUD eventos (`EventosModule`: alta, listado, detalle, edición, carga de imagen) | Hecho |
| US-14, US-15, US-16 | Emitir entrada, mostrar QR, consultar estado por token público | Hecho |
| US-06 | QR-login persistente atado a usuario real (`QrLoginModule`, `QrApproveView`) | Hecho |
| US-26 | Sistema de temas claro/oscuro (`useTheme`, atributo `data-theme`, persistencia en `localStorage`) | Hecho |
| US-27 (parte 1) | Calendario mensual de eventos (`CalendarioView`) | Hecho |
| US-23 (inicio) | Tests unitarios y e2e de auth, eventos, emisión/consulta y QR-login | Hecho |

**DoD:** un participante genera QR de un evento publicado; `/entrada/:token` refleja estado persistido; calendario y tema claro/oscuro operativos.

### Sprint 5 — Puerta + panel + catering + estacionamientos + geo · cerrado

| Historia | Notas | Estado |
|---|---|---|
| US-17, US-31 | Validar en puerta de forma idempotente y lector QR unificado (`QrModule`) | Hecho |
| US-12, US-13 | Publicar/cancelar evento + control estricto de aforo (`FOR UPDATE` + `CHECK`) | Hecho |
| US-18, US-19 | Expirar entrada manualmente + historial de accesos | Hecho |
| US-20, US-21 | Dashboard con métricas reales (`StatsModule`, `DashboardView`) y filtros por evento/estado | Hecho |
| US-08 | Cambio de rol por admin (`UsersModule`, `UsuariosView`) | Hecho |
| US-29, US-30 | Catering (`CateringModule`, `CateringView`) y Estacionamientos (`EstacionamientosModule`, `EstacionamientosView`) | Hecho |
| US-27 (cierre) | Geolocalización y modal de mapa (`GeoModule`, `MapModal` con `leaflet`) | Hecho |
| US-23 (ampliar) | Tests de validación, aforo, catering, estacionamientos, QR y stats | Hecho |

**DoD:** segundo escaneo no cuenta; panel coincide con la base; staff no crea eventos; cupos de estacionamiento y catering validados en servidor.

### Sprint 6 — Pagos, billetera, Docker, CI, calidad y entrega · cerrado

| Historia | Notas | Estado |
|---|---|---|
| US-05 | Recuperación de contraseña (`test/recuperacion.e2e-spec.ts`) | Hecho |
| US-32 | Login federado con Google OAuth 2.0 | Hecho |
| US-28 | Pagos con Mercado Pago + webhook HMAC (`PagosModule`, `CheckoutResultView`) y billetera de tickets/servicios (`BilleteraModule`, `BilleteraView`) | Hecho |
| — | Asistente AI (`AiModule`) y entidades TypeORM (`ALL_ENTITIES` en `DatabaseModule`) | Hecho |
| US-23 (cierre) | 451 pruebas backend (214 unitarias + 237 e2e contra PostgreSQL real) + 32 pruebas frontend (8 archivos Vitest) | Hecho |
| US-24 | `Dockerfile` (`node:20-alpine`) + `docker-compose.yml` (`db` + `backend` sirviendo SPA) + `docs/instalacion.md` | Hecho |
| US-33 | CI en GitHub Actions (`.github/workflows/ci.yml`), cierre de defectos en GitHub Issues (`#71`–`#76`), plantillas `.github/`, DoD, retrospectiva y RCA | Hecho |

**DoD:** un comando levanta frontend + backend + DB; el docente entra con cada rol; CI en verde; defectos e historias trazados; documentación ágil y técnica completa.

---

## Incidencias / bugs

| ID | GitHub Issue | Descripción | Épica | Estado | Notas |
|---|---|---|---|---|---|
| BUG-01 | `#77` | Login fallaba con "Failed to fetch" cuando el frontend corría en un puerto distinto a 5173 (CORS) | E1 | Cerrado | Se permite cualquier origen localhost/127.0.0.1 en dev; mensaje de red mejorado en `apiRequest` (issue registrado al cierre de S6) |
| Defecto 1 | `#71` | Los POST de acción respondían 201 en lugar de 200 (`/api/auth/login`, `/logout`, `/eventos/:id/publicar`, `/cancelar`, `/entrada/:token/usar`, `/expirar`) | E1/E3/E5 | Cerrado | Resuelto con `@HttpCode(200)` — ver `docs/pruebas.md` |
| Defecto 2 | `#72` | El email se validaba antes de aplicar `trim()` en login y registro | E1 | Cerrado | Resuelto con `@Transform` en DTO |
| Defecto 3 | `#73` | `POST /api/eventos/:id/entradas` respondía 500 si el evento no existía | E4 | Cerrado | Traducción de `EVENTO_NO_ENCONTRADO` a `NotFoundException` (404) |
| Defecto 4 | `#74` | `GET /api/entrada/:token` exigía JWT cuando el contrato la define pública | E4 | Cerrado | Guard movido a nivel de ruta en `EntradasController` |
| Defecto 5 | `#75` | Tras incorporar TypeORM, `DatabaseModule` conectaba a `DATABASE_URL` real durante los e2e en lugar de usar `FakePool` | E7 | Cerrado | Resuelto con `DATABASE_ORM=false` en `backend/test/setup-env.ts` (ver [RCA](analisis-causa-raiz.md)). Histórico: luego se retiró el `FakePool` y la suite usa PostgreSQL real (ADR-005) |
| Defecto 6 | `#76` | El rol `staff` recibía 403 al validar entradas, catering y estacionamientos en puerta | E2/E5 | Cerrado | Ampliación de `@Roles` y `hasRole` a `staff` |

---

## Tablero (columnas)

`Backlog → Sprint actual → En curso → En revisión → Hecho`

Una historia o defecto = una issue de GitHub (plantillas en `.github/ISSUE_TEMPLATE/`), etiqueta de épica (`e1-auth` … `e7-calidad`) y milestone `Sprint N`.

## Riesgos del plan (seguimiento al cierre)

| Riesgo | Impacto | Mitigación aplicada | Resultado |
|---|---|---|---|
| Auth + persistencia se extienden en S3 | Retrasa eventos | Semilla SQL y login mínimo el día 1 de S3 | Mitigado — S3 cerrado a tiempo |
| QR-login acoplado al usuario real | S4 | Flujo persistente en PostgreSQL con `auth_token` | Mitigado — implementado en S4 |
| Alcance de UI (todas las vistas) | S5 saturado | Priorizar escanear + dashboard y luego vistas extendidas | Mitigado — 9+ vistas operativas |
| Modalidad individual + expansión de alcance | Desfasaje entre código y `docs/` en S4–S6 | Cierre formal en S6 con CI, Issues `#71`–`#76`, DoD, RCA y retrospectiva | Detectado y corregido en S6 |

## Trazabilidad rápida RF → sprint

| RF | Sprint | Historia |
|---|---|---|
| RF-01, 02, 03, 04, 07 | S3 | US-01, 02, 03, 04, 07 |
| RF-06, 09, 10, 11, 14, 15, 16 | S4 | US-06, 09–11, 14–16, US-26 |
| RF-08, 12, 13, 17–21 | S5 | US-08, 12, 13, 17–21, US-27, US-29, US-30, US-31 |
| RF-05, RNF-12, RNF-14 | S6 | US-05, US-23, US-24, US-28, US-32, US-33 |
