# Anteproyecto — Time QR

> **Entrega 1** · viernes 18/09/2026 · Sprint 2.
> Proyecto Integrador Final — Práctica Profesionalizante III (Parte B).
> Autor: **Riquel Azula, Horacio Gastón** · Modalidad: **individual**.
> Docente: Hibrich, Sergio Fabián · IES René Favaloro.

Este documento es el anteproyecto. El detalle vive en `docs/`; acá va la síntesis que se entrega a aprobación.

## 1. Identificación

| Campo | Valor |
|---|---|
| Título | Time QR — control de acceso a eventos con entradas QR |
| Problema | Ingreso con papel/listas: filas, fraude, sin datos de asistencia |
| Stack | React + Vite (frontend) · Next.js + TypeScript (API) · PostgreSQL (S3) |
| Repo | https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III |

## 2. Fundamentación

Eventos chicos y medianos controlan la puerta con papel. Eso genera demoras, entradas reutilizadas y cero métricas. Time QR digitaliza emisión y validación: QR único, un solo uso, panel con asistencia real.

Usuarios: administrador, organizador, controlador (staff) y participante.

**Incluye:** auth, roles, eventos, entradas QR, validación en puerta, métricas e historial.

**No incluye:** pagos, app nativa, envío por email/WhatsApp, geolocalización, BI.

Detalle: `fundamentacion.md` · origen: `relevamiento.md`.

## 3. Requerimientos

21 RF (RF-01 a RF-21) en 6 módulos y 16 RNF medibles (seguridad, rendimiento, usabilidad, compatibilidad, mantenibilidad, despliegue). Cada RF tiene actor, disparador, reglas, criterio de aceptación, prioridad y objetivo.

**MVP (Alta, S3–S5):** RF-01, 02, 03, 06, 07, 09, 10, 11, 14, 15, 16, 17, 20.

Detalle: `requerimientos.md`.

## 4. Roles y permisos

Cuatro roles (`admin`, `organizer`, `staff`, `participant`). Autorización siempre en servidor (403 si el rol no alcanza). Matriz acción × rol en `roles-y-permisos.md`.

## 5. Modelo de datos

DER 3FN (Mermaid) + diccionario. Entidades: `usuarios`, `eventos`, `entradas`, `accesos`, `sesiones_qr`, `tokens_recuperacion`. Persistencia objetivo: PostgreSQL (hoy memoria). ADR-002.

Detalle: `modelo-de-datos.md`.

## 6. Diseño de la API

REST/JSON, JWT Bearer, tabla de endpoints con método, ruta, auth, rol y RF. Consulta de entrada pública; marcar usada exige JWT + rol. Códigos 200/201/400/401/403/404/409/429.

Detalle: `diseno-api.md`.

## 7. Interfaz

Wireframes: login, dashboard, eventos, entrada/QR, escanear, listado, usuarios. Mapas de navegación por rol + matriz vista × rol. Capturas en `frontend/public/Diseños/`.

Detalle: `diseno-interfaz.md`.

## 8. Stack

React 19 + Vite 8 + CSS propio + `qrcode`. Next.js 16 Route Handlers + TypeScript. PostgreSQL 16 en S3. GitHub para Scrum. Docker y Actions en S6.

Detalle: `stack.md` · ADR: `decisiones.md`.

## 9. Product backlog y sprints 3–6

Historias US-01 a US-25, Fibonacci, Must/Should, trazadas a RF. Plan:

| Sprint | Período | Objetivo | Entregable |
|---|---|---|---|
| 3 | 21/09 – 05/10 | Persistencia + auth | PostgreSQL, JWT, roles, `/api/time` |
| 4 | 05/10 – 19/10 | Eventos + entradas + QR | CRUD eventos, emitir QR, tests auth/emisión |
| 5 | 19/10 – 02/11 | Puerta + panel | Validar, aforo, métricas reales, Entrega 2 |
| 6 | 02/11 – 16/11 | Calidad y entrega | Tests ≥ 60 %, Docker, CI, Entrega 3 (13/11 freeze) |

Detalle: `backlog.md`. Modalidad individual: `matriz-responsabilidades.md`.

## 10. Estado del repositorio (punto de partida)

Login demo, panel de métricas de demostración, `/entrada/:token` contra memoria, QR-login demo. Falta persistencia, JWT real y CRUD de eventos (S3–S5).

## 11. Pedido de aprobación

Se solicita la aprobación de este anteproyecto (Entrega 1). Devolución del docente: 22/09–25/09.
