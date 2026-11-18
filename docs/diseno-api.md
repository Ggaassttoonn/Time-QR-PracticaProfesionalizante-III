# Diseño de la API

> Sprint 2 — Anteproyecto (II) · Time QR.
> Contrato REST/JSON versionable (RNF-10). Base URL de desarrollo: `http://localhost:3000`.
> El frontend consume `/api` vía proxy de Vite.

## Convenciones

| Tema | Decisión |
|---|---|
| Estilo | REST, JSON (`Content-Type: application/json`) |
| Prefijo | `/api` |
| IDs | UUID v4 en path params |
| Auth | JWT en cookies `httpOnly` (`token` y `refresh_token`) (RNF-01). Sin exposición de tokens en body JSON ni URLs |
| Errores | `{ "error": "mensaje legible" }` |
| Fechas | ISO-8601 UTC |
| Idempotencia | `POST .../usar` no vuelve a contar un acceso ya usado (RF-17) |

## Esquema de autenticación

```
┌──────────┐  POST /api/auth/login     ┌──────────┐
│ Cliente  │ ─────────────────────────►│ Backend  │
│          │  { email, password }      │          │
│          │ ◄─────────────────────────│          │
│          │  { token, user }          │          │
│          │                           │          │
│          │  Authorization: Bearer    │          │
│          │  GET /api/eventos ───────►│  valida  │
└──────────┘                           └──────────┘
```

**Flujos:**

1. **Email/contraseña (RF-02):** `POST /api/auth/login` → JWT + datos de usuario.
2. **Registro (RF-01):** `POST /api/auth/register` → crea cuenta `participant` e inicia sesión.
3. **Logout (RF-03):** el cliente descarta el token; `POST /api/auth/logout` lo invalida si hay denylist.
4. **QR-login (RF-06):**
   - PC: `POST /api/qr-login` → `{ id, approveUrl, expiresAt }`
   - PC: polling `GET /api/qr-login/:id` cada 1–2 s
   - Móvil: abre `GET /api/qr-login/:id/approve?token=`
   - Al pasar a `approved`, la PC recibe `user` y pide un JWT (o lo incluye en la respuesta).
5. **Recuperación (RF-05):** `POST /api/auth/forgot-password` (respuesta uniforme) y `POST /api/auth/reset-password`.

**Protección:** todo endpoint salvo los marcados **Público** exige JWT. El rol se valida en servidor (RF-07, RNF-04). Sin permiso → `403`. Token inválido/vencido → `401`.

**Códigos de estado usados:** `200` OK · `201` creado · `400` validación · `401` no autenticado · `403` sin permiso · `404` no existe · `409` conflicto (email/aforo) · `429` rate limit (RNF-03).

---

## Tabla de endpoints

Leyenda Auth: **Público** · **JWT**. Rol: el mínimo requerido (`*` = cualquier autenticado).

### Autenticación

| Método | Ruta | Auth | Rol | Request | Response | Códigos | RF |
|---|---|---|---|---|---|---|---|
| POST | `/api/auth/register` | Público | — | `{ email, password, nombre? }` | `{ user }` + cookies `httpOnly` | 201, 400, 409 | RF-01 |
| POST | `/api/auth/login` | Público | — | `{ email, password }` | `{ user }` + cookies `httpOnly` | 200, 400, 401, 429 | RF-02 |
| POST | `/api/auth/logout` | JWT | * | — | `{ ok: true }` | 200, 401 | RF-03 |
| GET | `/api/auth/me` | JWT | * | — | `{ user }` | 200, 401 | RF-02 |
| POST | `/api/auth/forgot-password` | Público | — | `{ email }` | `{ ok: true }` | 200 | RF-05 |
| POST | `/api/auth/reset-password` | Público | — | `{ token, password }` | `{ ok: true }` | 200, 400 | RF-05 |
| POST | `/api/qr-login` | Público | — | — | `{ id, status, expiresAt, approveUrl }` | 201 | RF-06 |
| GET | `/api/qr-login/:id` | Público | — | — | `{ id, status, expiresAt, user }` | 200, 404 | RF-06 |
| GET | `/api/qr-login/:id/approve` | Público | — | `?token=` | HTML de confirmación | 200 | RF-06 |

`user` = `{ id, email, name, rol }`.

### Usuarios y roles

| Método | Ruta | Auth | Rol | Request | Response | Códigos | RF |
|---|---|---|---|---|---|---|---|
| GET | `/api/usuarios` | JWT | admin | `?rol=` | `{ usuarios: [] }` | 200, 403 | RF-08 |
| PATCH | `/api/usuarios/:id` | JWT | admin | `{ rol }` | `{ user }` | 200, 400, 403, 404 | RF-08 |

### Eventos

| Método | Ruta | Auth | Rol | Request | Response | Códigos | RF |
|---|---|---|---|---|---|---|---|
| GET | `/api/eventos` | JWT | * | `?estado=` | `{ eventos: [] }` | 200 | RF-10 |
| GET | `/api/eventos/:id` | JWT | * | — | `{ evento }` | 200, 404 | RF-10 |
| POST | `/api/eventos` | JWT | admin, organizer | ver body abajo | `{ evento }` | 201, 400, 403 | RF-09 |
| PATCH | `/api/eventos/:id` | JWT | admin, organizer△ | mismos campos | `{ evento }` | 200, 400, 403, 404 | RF-11 |
| POST | `/api/eventos/:id/publicar` | JWT | admin, organizer△ | — | `{ evento }` | 200, 403, 404 | RF-12 |
| POST | `/api/eventos/:id/cancelar` | JWT | admin, organizer△ | — | `{ evento }` | 200, 403, 404 | RF-12 |

△ = solo el propietario, salvo admin.

**Body de alta/edición:** `{ nombre, descripcion?, lugar, fecha_hora, aforo, imagen_url? }`.

`GET /api/eventos` para participante/staff/público autenticado lista solo `publicado`. El organizador ve además sus `borrador`. El admin ve todos.

### Entradas y QR

| Método | Ruta | Auth | Rol | Request | Response | Códigos | RF |
|---|---|---|---|---|---|---|---|
| POST | `/api/eventos/:id/entradas` | JWT | * (titular) | — | `{ entrada }` | 201, 403, 404, 409 | RF-14 |
| GET | `/api/entrada/:token` | Público | — | — | `{ entrada }` | 200, 404 | RF-16 |
| POST | `/api/entrada/:token/usar` | JWT | admin, organizer, staff | — | `{ entrada }` | 200, 403, 404 | RF-17 |
| POST | `/api/entrada/:token/expirar` | JWT | admin, organizer△ | — | `{ entrada }` | 200, 403, 404 | RF-18 |
| GET | `/api/entradas` | JWT | admin, organizer△ | `?evento_id=&status=` | `{ entradas, stats }` | 200, 403 | RF-21 |

`entrada` = `{ id, token, status, evento_id, eventName, titular_id, createdAt, expiresAt, usedAt }`.

El QR en el cliente representa la URL `{origin}/entrada/{token}` (RF-15). No se genera en el servidor.

### Catering

| Método | Ruta | Auth | Rol | Request | Response | Códigos |
|---|---|---|---|---|---|---|
| GET | `/api/eventos/:id/catering` | JWT | * | — | `{ catering: [] }` | 200, 403, 404 |
| POST | `/api/eventos/:id/catering` | JWT | admin, organizer△ | ver body abajo | `{ catering }` | 201, 400, 403, 404 |
| GET | `/api/catering` | JWT | * | `?evento_id=&categoria=` | `{ catering: [] }` | 200, 403 |
| PATCH | `/api/catering/:id` | JWT | admin, organizer△ | campos parciales | `{ catering }` | 200, 400, 403, 404 |
| DELETE | `/api/catering/:id` | JWT | admin, organizer△ | — | `{ id }` | 200, 403, 404 |

△ = solo el propietario del evento, salvo admin.

**Body de alta:** `{ categoria, nombre, descripcion?, precio, activo? }`. `PATCH` acepta los mismos campos, todos opcionales.

`catering` = `{ id, evento_id, categoria, nombre, descripcion, precio, activo, created_at, updated_at }`. `precio` es un precio de referencia en pesos por persona; **no hay cobro ni tabla de pagos** (ver `modelo-de-datos.md`).

**Visibilidad.** Cada item pertenece a un evento y hereda su regla de lectura, más el flag `activo`:

| Rol | Lectura |
|---|---|
| admin | Todos los items, de cualquier estado de evento, activos e inactivos |
| organizer△ | Items de sus propios eventos (cualquier estado, activos e inactivos) + items **activos** de eventos publicados de terceros |
| staff / participant | Solo items **activos** de eventos **publicados** |

Un item con `activo = false` queda fuera del menú del evento sin perder su carga: el owner lo sigue viendo para poder reactivarlo, el resto no. La escritura (`POST`, `PATCH`, `DELETE`) es exclusiva del owner del evento y del admin.

`GET /api/eventos/:id` y `GET /api/eventos/:id/catering` son las dos fuentes de `/eventos/:id`: la vista de detalle carga ambas en paralelo.

### Control de acceso y métricas

| Método | Ruta | Auth | Rol | Request | Response | Códigos | RF |
|---|---|---|---|---|---|---|---|
| GET | `/api/eventos/:id/accesos` | JWT | admin, organizer△, staff△ | — | `{ accesos: [] }` | 200, 403, 404 | RF-19 |
| GET | `/api/eventos/:id/stats` | JWT | admin, organizer△ | — | `{ emitidas, usadas, expiradas, validas, asistenciaPct }` | 200, 403 | RF-20 |
| GET | `/api/stats` | JWT | admin | — | stats globales + eventos activos | 200, 403 | RF-20 |
| GET | `/api/time` | Público | — | — | `{ service, datetime, timestamp, timezone }` | 200 | RNF-16 |

---

## Ejemplos

### Login

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "ana@timeqr.app", "password": "secreto12" }
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": "…", "email": "ana@timeqr.app", "name": "ana", "rol": "organizer" }
}
```

Credenciales inválidas → `401 { "error": "Credenciales inválidas" }` (mensaje genérico, RF-02).

### Emitir entrada

```http
POST /api/eventos/3c9e…/entradas
Authorization: Bearer eyJ…
```

```json
{
  "id": "a1b2…",
  "token": "7f3c-4e21-9aa0-…",
  "status": "valida",
  "evento_id": "3c9e…",
  "eventName": "Rock Show",
  "titular_id": "9aa0…",
  "createdAt": 1774000000000,
  "expiresAt": 1774086400000,
  "usedAt": null
}
```

Aforo completo → `409 { "error": "El evento alcanzó el aforo" }`.

### Validar en puerta

```http
POST /api/entrada/7f3c-4e21-9aa0-…/usar
Authorization: Bearer eyJ…
```

Primera vez (`valida`) → `200` con `status: "usada"`.
Segunda vez → `200` con `status: "usada"` y el cliente muestra "ya fue usada" (idempotente, RF-17).
Token inexistente → `404`.
Rol `participant` → `403`.

### Error de autorización

```json
{ "error": "No autorizado" }
```

`401` si falta o venció el JWT · `403` si el rol no alcanza.

---

## Estado actual vs. contrato objetivo

| Endpoint actual | Estado | Brecha Sprint 3–5 |
|---|---|---|
| `POST /api/auth/login` | Demo: cualquier email + password `timeqr`. Sin JWT ni roles | Auth real, hash, JWT, RF-01/02/07 |
| `POST /api/entrada` | Crea entrada demo sin evento ni titular | Reemplazar por `POST /api/eventos/:id/entradas` |
| `GET /api/entrada/:token` | Implementado (memoria) | Persistir en PostgreSQL |
| `POST /api/entrada/:token/usar` | Implementado, sin auth | Exigir JWT + rol staff/organizer/admin |
| `POST /api/entrada/:token/expirar` | Implementado, sin auth | Exigir JWT + rol |
| `GET /api/entradas` | Listado + stats en memoria | Filtros por evento/estado + auth |
| `POST/GET /api/qr-login…` | Implementado (memoria, usuario fijo) | Vincular a usuario real |
| `GET /api/time` | Implementado | Sin cambios |
| Eventos, usuarios, accesos, stats por evento | No existen | Alta en S3–S5 |
| `/api/eventos/:id/catering`, `/api/catering` | Implementados con JWT, roles y PostgreSQL | Sin brecha |

Los endpoints actuales se mantienen como base; se endurecen (auth/roles) y se agregan los de eventos/usuarios sin romper el flujo `/entrada/:token` ya usado por el frontend.
