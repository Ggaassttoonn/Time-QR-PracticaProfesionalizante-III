# Modelo de datos

> Sprint 2 — Anteproyecto (II) · Time QR.
> DER normalizado (3FN) y diccionario de datos derivados de los RF de `requerimientos.md`.
> Persistencia objetivo: **PostgreSQL**. Hoy el backend usa almacenamiento en memoria
> (`backend/app/api/**/_store.ts`); este modelo es el contrato para el Sprint 3.

## Convenciones

| Convención | Valor |
|---|---|
| Claves primarias | `uuid` (UUID v4) |
| Fechas | `timestamptz` (UTC) |
| Nombres | `snake_case`, plural para tablas (`catering` queda en singular: es un sustantivo massivo) |
| Borrado | Lógico en `usuarios.activo`; físico no se usa en el MVP |
| Moneda / pagos | Fuera de alcance (no hay tablas de cobro). `catering.precio` es un **precio de referencia** en pesos por persona, no un cobro |

## Diagrama entidad-relación

```mermaid
erDiagram
    USUARIOS ||--o{ EVENTOS : organiza
    USUARIOS ||--o{ ENTRADAS : titulariza
    EVENTOS ||--o{ ENTRADAS : emite
    ENTRADAS ||--o{ ACCESOS : registra
    USUARIOS ||--o{ ACCESOS : opera
    EVENTOS ||--o{ ACCESOS : audita
    USUARIOS ||--o{ SESIONES_QR : aprueba
    USUARIOS ||--o{ TOKENS_RECUPERACION : solicita
    EVENTOS ||--o{ CATERING : ofrece

    USUARIOS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar nombre
        enum rol
        boolean activo
        timestamptz created_at
        timestamptz updated_at
    }

    EVENTOS {
        uuid id PK
        uuid organizador_id FK
        varchar nombre
        text descripcion
        varchar lugar
        timestamptz fecha_hora
        int aforo
        varchar imagen_url
        enum estado
        timestamptz created_at
        timestamptz updated_at
    }

    ENTRADAS {
        uuid id PK
        uuid token UK
        uuid evento_id FK
        uuid titular_id FK
        enum status
        timestamptz created_at
        timestamptz expires_at
        timestamptz used_at
    }

    ACCESOS {
        uuid id PK
        uuid entrada_id FK
        uuid evento_id FK
        uuid operador_id FK
        enum resultado
        varchar detalle
        timestamptz created_at
    }

    SESIONES_QR {
        uuid id PK
        uuid token
        uuid usuario_id FK
        enum status
        timestamptz created_at
        timestamptz expires_at
    }

    TOKENS_RECUPERACION {
        uuid id PK
        uuid usuario_id FK
        varchar token UK
        boolean usado
        timestamptz expires_at
        timestamptz created_at
    }

    CATERING {
        uuid id PK
        uuid evento_id FK
        varchar categoria
        varchar nombre
        text descripcion
        numeric precio
        boolean activo
        timestamptz created_at
        timestamptz updated_at
    }
```

## Cardinalidades y reglas

| Relación | Cardinalidad | Regla de negocio |
|---|---|---|
| Usuario → Eventos | 1:N | Un organizador crea N eventos; `organizador_id` es el propietario (RF-09, RF-11). |
| Evento → Entradas | 1:N | No se emiten más entradas que el `aforo` (RF-13, RF-14). |
| Usuario → Entradas | 1:N | El titular es quien solicita la entrada (RF-14). |
| Entrada → Accesos | 1:N | Cada intento de validación o anulación deja un renglón (RF-19). |
| Usuario → Accesos | 1:N | El operador es admin, organizador o controlador (RF-17). |
| Usuario → Sesiones QR | 1:N | Sesión de login por QR, TTL 2 min (RF-06). |
| Usuario → Tokens recuperación | 1:N | Token de un solo uso para reset de contraseña (RF-05). |
| Evento → Catering | 1:N | Cada evento define su propio menú; el catálogo de `/catering` es la unión de todos. |

El **rol** vive como enumeración en `usuarios` (no hay tabla `roles`): los cuatro valores son fijos
(`admin`, `organizer`, `staff`, `participant`) y no tienen atributos propios (RF-07).

---

## Diccionario de datos

### Entidad: `usuarios`

Cuentas del sistema. RF-01, RF-02, RF-07, RF-08.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador único. |
| email | varchar(255) | Sí (UK) | Email único, normalizado a minúsculas. |
| password_hash | varchar(255) | Sí | Hash bcrypt/argon2. Nunca texto plano (RNF-01). |
| nombre | varchar(120) | Sí | Nombre visible. Por defecto el local-part del email. |
| rol | enum | Sí | `admin` \| `organizer` \| `staff` \| `participant`. Default: `participant`. |
| activo | boolean | Sí | `true` por defecto. Soft-delete / baja lógica. |
| created_at | timestamptz | Sí | Alta de la cuenta. |
| updated_at | timestamptz | Sí | Última modificación. |

**Índices:** UK `email`. Índice `rol` para listados de administración.

**Reglas:** el administrador no puede quitarse a sí mismo el rol (RF-08). Email con formato válido.

### Entidad: `eventos`

Eventos gestionados por un organizador. RF-09 a RF-13.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador único. |
| organizador_id | uuid | Sí (FK → usuarios.id) | Propietario del evento. |
| nombre | varchar(160) | Sí | Nombre público. |
| descripcion | text | No | Texto libre. |
| lugar | varchar(200) | Sí | Ubicación. |
| fecha_hora | timestamptz | Sí | Fecha y hora de inicio; debe ser futura al crear. |
| aforo | integer | Sí | Cupo máximo. Check: `aforo > 0`. |
| imagen_url | varchar(500) | No | Imagen de portada. |
| estado | enum | Sí | `borrador` \| `publicado` \| `cancelado`. Default: `borrador`. |
| created_at | timestamptz | Sí | Alta. |
| updated_at | timestamptz | Sí | Última edición (RF-11). |

**Índices:** `organizador_id`; compuesto `(estado, fecha_hora)` para el catálogo.

**Reglas:** transiciones `borrador → publicado → cancelado`. Un evento `cancelado` no emite entradas (RF-12). Solo el propietario o un admin editan (RF-11).

### Entidad: `entradas`

Entrada digital con token QR. RF-14 a RF-18.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador interno. |
| token | uuid | Sí (UK) | Token público no predecible (UUID v4). Es lo que lleva el QR (RNF-02). |
| evento_id | uuid | Sí (FK → eventos.id) | Evento al que pertenece. |
| titular_id | uuid | Sí (FK → usuarios.id) | Dueño de la entrada. |
| status | enum | Sí | `valida` \| `usada` \| `expirada`. Default: `valida`. |
| created_at | timestamptz | Sí | Emisión. |
| expires_at | timestamptz | Sí | Vencimiento. Default: `created_at + 24 h`. |
| used_at | timestamptz | No | Momento en que se marcó `usada`. |

**Índices:** UK `token`; compuesto `(evento_id, status)`; `titular_id`.

**Reglas:**

- Token único; no se reutiliza (RF-14).
- No emitir si `COUNT(entradas del evento) >= aforo` (RF-13).
- `valida → usada` solo una vez, de forma idempotente (RF-17).
- `valida → expirada` por TTL o anulación manual (RF-18).
- Evento debe estar `publicado` para emitir.

### Entidad: `catering`

Menú que ofrece **un** evento. No se comparte entre eventos: cada uno define su propia selección y `/catering` es el catálogo maestro.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador único. |
| evento_id | uuid | Sí (FK → eventos.id) | Evento al que pertenece el item. |
| categoria | varchar(60) | Sí | `Entradas` \| `Platos` \| `Bebidas` \| `Postres` \| `Transporte` \| `Otro`. |
| nombre | varchar(160) | Sí | Nombre del producto o servicio. |
| descripcion | text | No | Detalle libre. |
| precio | numeric(12,2) | Sí | Precio de referencia **por persona**, en pesos. Check: `precio >= 0`. Default: `0`. |
| activo | boolean | Sí | `true` por defecto. Si es `false` el item queda fuera del menú publicado. |
| created_at | timestamptz | Sí | Alta. |
| updated_at | timestamptz | Sí | Última edición. |

**Índices:** `evento_id`; compuesto `(evento_id, activo)`.

**Reglas:**

- Solo el propietario del evento o un admin escriben; el resto solo lee (RF-07).
- La lectura hereda la visibilidad del evento: evento `publicado` para todos, cualquier estado para el owner y el admin.
- Un item `activo = false` solo lo ve quien gestiona el evento (para poder reactivarlo).
- Se puede cargar catering en un evento `borrador`; no requiere `publicado`.
- `precio` es informativo: no hay cobro, ni reservas, ni tabla de pagos.

### Entidad: `accesos`

Historial / auditoría de cada intento de validación o anulación. RF-19, O5.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador del registro. |
| entrada_id | uuid | Sí (FK → entradas.id) | Entrada involucrada. |
| evento_id | uuid | Sí (FK → eventos.id) | Desnormalizado para consultar por evento sin join extra. |
| operador_id | uuid | Sí (FK → usuarios.id) | Quién ejecutó la acción. |
| resultado | enum | Sí | `aceptada` \| `rechazada` \| `usada` \| `expirada`. |
| detalle | varchar(240) | No | Motivo breve (p. ej. "ya fue usada"). |
| created_at | timestamptz | Sí | Fecha/hora del intento. |

**Índices:** `(evento_id, created_at DESC)`; `entrada_id`; `operador_id`.

**Reglas:** se inserta un renglón en cada `usar` / `expirar`, haya o no cambio de estado (trazabilidad completa).

### Entidad: `sesiones_qr`

Login alternativo por QR desde el celular. RF-06.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador de la sesión. |
| token | uuid | Sí | Token de aprobación (va en la URL del QR). |
| usuario_id | uuid | No (FK → usuarios.id) | Se completa al aprobar. |
| status | enum | Sí | `pending` \| `approved` \| `expired`. |
| created_at | timestamptz | Sí | Alta. |
| expires_at | timestamptz | Sí | TTL 2 minutos. |

**Índices:** `status`; barrido periódico de vencidas.

**Reglas:** aprobar solo con `token` coincidente y `status = pending`. La computadora hace polling de `GET /api/qr-login/:id`.

### Entidad: `tokens_recuperacion`

Reset de contraseña. RF-05.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | uuid | Sí (PK) | Identificador. |
| usuario_id | uuid | Sí (FK → usuarios.id) | Cuenta a recuperar. |
| token | varchar(64) | Sí (UK) | Token opaco de un solo uso. |
| usado | boolean | Sí | Default `false`. |
| expires_at | timestamptz | Sí | Vencimiento (p. ej. 30 min). |
| created_at | timestamptz | Sí | Alta. |

**Reglas:** respuesta uniforme exista o no el email (no enumerar cuentas). Un token usado o vencido se rechaza.

---

## Enumeraciones

| Nombre | Valores | Uso |
|---|---|---|
| `rol` | `admin`, `organizer`, `staff`, `participant` | `usuarios.rol` |
| `evento_estado` | `borrador`, `publicado`, `cancelado` | `eventos.estado` |
| `entrada_status` | `valida`, `usada`, `expirada` | `entradas.status` |
| `acceso_resultado` | `aceptada`, `rechazada`, `usada`, `expirada` | `accesos.resultado` |
| `sesion_qr_status` | `pending`, `approved`, `expired` | `sesiones_qr.status` |

## Integridad referencial

Todas las FK con `ON DELETE RESTRICT` (no se borra un usuario/evento con historial).
Excepción: `sesiones_qr.usuario_id` y `tokens_recuperacion` pueden `ON DELETE CASCADE`.
Segunda excepción: `catering.evento_id` es `ON DELETE CASCADE`. El catering es configuración del
evento, no historial: si se elimina un evento, su menú deja de tener sentido y se va con él
(el borrado de eventos ya está bloqueado si existen `entradas`, que sí son historial).

## Métricas derivadas (no son tablas)

Se calculan por consulta (RF-20), no se persisten:

| Métrica | Origen |
|---|---|
| Entradas emitidas | `COUNT(entradas)` filtrado por evento / período |
| QR escaneados (accesos aceptados) | `COUNT(accesos WHERE resultado = 'aceptada')` |
| Eventos activos | `COUNT(eventos WHERE estado = 'publicado' AND fecha_hora >= now())` |
| % asistencia | `usadas / emitidas * 100` por evento |

## Mapeo al código actual (Sprint 2)

| Modelo objetivo | Código actual |
|---|---|
| `entradas` | `backend/app/api/entrada/_store.ts` (`Entrada`, Map en memoria) |
| `sesiones_qr` | `backend/app/api/qr-login/_store.ts` (`QrSession`) |
| `usuarios` | No existe. Login demo con contraseña fija `timeqr` |
| `eventos` | Mock en `frontend/src/data/eventos.js` (sin persistencia) |
| `accesos` | No existe |
| `tokens_recuperacion` | No existe |
| `catering` | No existía en el modelo; hoy `backend/db/migrations/004_catering.sql` + `backend/src/catering/` |

La migración a PostgreSQL (y el reemplazo de `_store.ts`) se ejecuta en el Sprint 3. Ver ADR-002 y ADR-003 en `decisiones.md`.

El esquema real se construye con los `.sql` de `backend/db/migrations/` (`001_schema.sql`,
`002_seed.sql`, `003_demo_eventos.sql`, `004_catering.sql`, `005_catering_demo.sql`), que se aplican
con `npm run db:migrate -w backend`. Cada migración es idempotente porque **no hay tabla de control**:
se reejecutan todas en orden en cada corrida.
