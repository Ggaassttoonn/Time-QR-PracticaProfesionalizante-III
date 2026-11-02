# Diseño de la interfaz

> Sprint 2 — Anteproyecto (II) · Time QR.
> Wireframes de las vistas del MVP y mapa de navegación **por rol**.
> Referencias visuales ya existentes: `frontend/public/Diseños/` y las vistas implementadas
> (`LoginView`, `DashboardView`, `EntranceView`).

Principios (RNF-07, RNF-08):

- Mobile-first desde 360 px; el flujo de validación en ≤ 3 pasos.
- Feedback visual (carga / éxito / error) inmediato.
- El frontend **oculta** rutas según el rol; la seguridad real está en la API (RF-07).
- Tema claro/oscuro ya presente en el prototipo.

## Rutas de la SPA

| Ruta | Vista | Roles |
|---|---|---|
| `/` | Login / registro / QR-login | Público |
| `/dashboard` | Panel y métricas | admin, organizer |
| `/eventos` | Catálogo / gestión de eventos | todos (acciones según rol) |
| `/eventos/nuevo` | Alta de evento | admin, organizer |
| `/eventos/:id` | Detalle del evento + catering del evento | todos (borrador solo dueño/admin) |
| `/eventos/:id/editar` | Edición | admin, organizer△ |
| `/catering` | Catálogo maestro de catering | todos |
| `/entradas` | Listado y filtros | admin, organizer△ |
| `/entrada/:token` | Estado de la entrada + QR | Público (validar: staff/organizer/admin) |
| `/usuarios` | Listado y cambio de rol | admin |
| `/escanear` | Validación en puerta | admin, organizer, staff |

---

## Wireframes de las vistas principales

### 1. Login · `/`

Referencia: `frontend/public/Diseños/app-login-timeqr.png` y `LoginView.jsx`.

```
┌─────────────────────────────────────────────────────────┐
│  TIME QR                              [claro/oscuro]    │
│                                                         │
│  [ Iniciar sesión ]   [ QR Code ]                       │
│                                                         │
│  Email          [ tu@email.com          ]               │
│  Contraseña     [ ••••••••          (ojo)]              │
│  [ ] Recordarme              ¿Olvidaste tu contraseña?  │
│                                                         │
│  ─────────────── o ───────────────                      │
│  ¿No tenés cuenta?  Registrate gratis                   │
│                                      ┌───────────────┐  │
│                                      │  panel visual │  │
│                                      └───────────────┘  │
└─────────────────────────────────────────────────────────┘
```

Notas: RF-02, RF-04, RF-05, RF-06. El botón **QR Code** abre el modal de sesión QR (TTL 2 min + polling). **Registrate gratis** cambia el formulario a alta (email, contraseña ≥ 8, confirmación) — RF-01.

### 2. Dashboard · `/dashboard`

Referencia: `DashboardView.jsx` (nav: Panel, Eventos, Entradas, Admins).

```
┌─────────────────────────────────────────────────────────┐
│  [Panel] [Eventos] [Entradas] [Admins*]   [tema] [salir]│
│                                                         │
│  Panel admin · {nombre} · {rol}                         │
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │ Emitidas │ │Escaneados│ │ Eventos  │ │Asistencia│    │
│  │   128    │ │    96    │ │  activos │ │   75 %   │    │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
│                                                         │
│  Próximos eventos (cards)     [+ Nuevo evento]          │
└─────────────────────────────────────────────────────────┘
```

\* **Admins** solo visible para `admin`. Métricas desde datos reales (RF-20), no hardcode.

### 3. Eventos · `/eventos` y alta `/eventos/nuevo`

```
┌─────────────────────────────────────────────────────────┐
│  Eventos                    Filtro: [Todos ▾]  [+ Nuevo]│
│                                                         │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐                  │
│  │ img     │  │ img     │  │ img     │                  │
│  │ Rock    │  │ Tech    │  │ Feria   │                  │
│  │ 12 mar  │  │ 27 mar  │  │ 10 abr  │                  │
│  │ Publicado│  │ Borrador│  │  80/100 │                  │
│  └─────────┘  └─────────┘  └─────────┘                  │
└─────────────────────────────────────────────────────────┘

Alta / edición
┌─────────────────────────────────────────────────────────┐
│  Nuevo evento                                    [✕]    │
│  Nombre *        [____________________]                 │
│  Lugar *         [____________________]                 │
│  Fecha y hora *  [____/__/__  __:__  ]  (futura)        │
│  Aforo *         [ 100 ]  (> 0)                         │
│  Descripción     [____________________]                 │
│  Imagen          [ elegir archivo    ]                  │
│  [ Cancelar ]  [ Guardar borrador ]  [ Publicar ]       │
└─────────────────────────────────────────────────────────┘
```

RF-09 a RF-13. El participante solo ve publicados y un CTA **Generar mi entrada**. El organizador ve sus borradores.

### 4. Detalle de evento · `/eventos/:id`

Referencia: `EventoDetailView.jsx`. Se entra al tocar la tarjeta del evento en el panel, o con
**Ver detalle del evento** desde el preview del panel y desde cada card de `/catering`.

Carga `GET /api/eventos/:id` y `GET /api/eventos/:id/catering` en paralelo.

```
┌─────────────────────────────────────────────────────────┐
│  ‹ Volver a eventos                                    │
│                                                         │
│  [Publicado]  Festival de Verano                        │
│                                                         │
│  Lugar    Predio Costa Sur                              │
│  Fecha    sábado, 21 de marzo de 2026, 20:00           │
│  Aforo    250 personas                                  │
│                                                         │
│  Descripción del evento…              ┌─────────────┐   │
│                                       │   imagen    │   │
│  Catering de este evento              └─────────────┘   │
│  4 items · estimado $ 16.200 por persona                │
│                                                         │
│  [ + Agregar catering ]  [ Recargar ]     ← solo dueño  │
│  ┌───────────────────────────────────────────────────┐  │
│  │ Categoría [ Entradas ▾ ]  Nombre [___________ ]   │  │
│  │ Descripción [_________]  Precio [ 3500 ]          │  │
│  │ [ Cancelar ]  [ Agregar ]                          │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌─────────┐  │
│  │ Entradas  │ │  Platos   │ │ Bebidas   │ │ Postres │  │
│  │ Empanadas │ │ Milanesas │ │ Cerveza   │ │  Flan   │  │
│  │ $ 3.500   │ │ $ 4.500   │ │ $ 6.000   │ │ $ 2.200 │  │
│  │[Desactivar│ │[Desactivar│ │[Desactivar│ │         │  │
│  │ [Borrar]] │ │ [Borrar]] │ │ [Borrar]] │ │         │  │
│  └───────────┘ └───────────┘ └───────────┘ └─────────┘  │
└─────────────────────────────────────────────────────────┘
```

El estimado suma el `precio` de los items activos: es un precio de referencia por persona, no un cobro.

Quien no gestiona el evento (staff, participante, organizador ajeno) ve los mismos cards pero **sin**
botones de agregar, desactivar ni borrar, y sin los items `activo = false`.

### 5. Catering · `/catering`

Referencia: `CateringView.jsx`. Catálogo maestro: la unión de todos los items de todos los eventos,
según los mismos permisos de lectura. Filtra por el backend con `?categoria=` y `?evento_id=`.

```
┌─────────────────────────────────────────────────────────┐
│  Catering                                               │
│  Catálogo maestro — cada evento ofrece su propia        │
│  selección                                             │
│                                                         │
│  ┌────────┐ ┌────────┐ ┌────────┐                      │
│  │  Items │ │Categor.│ │ Eventos│                      │
│  │   14   │ │   6    │ │   5    │                      │
│  └────────┘ └────────┘ └────────┘                      │
│                                                         │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐              │
│  │ Entradas  │ │  Platos   │ │ Bebidas   │              │
│  │ Empanadas │ │ Milanesas │ │ Cerveza   │              │
│  │ $ 3.500   │ │ $ 4.500   │ │ $ 6.000   │              │
│  │[Ver evento]│[Ver evento]│[Ver evento]│              │
│  └───────────┘ └───────────┘ └───────────┘              │
└─────────────────────────────────────────────────────────┘
```

Cada card lleva **Ver evento** → `/eventos/:id`. El catálogo es de consulta: la edición de un item
siempre se hace desde el detalle de su evento.

### 6. Entrada / QR · `/entrada/:token`

Referencia: `EntranceView.jsx`. Estados: `loading` · `valida` · `usada` · `expirada` · `no-existe` · `error`.

```
┌────────────────────────────────────────┐
│  ●  Entrada válida                     │
│                                        │
│  Concierto demo Time QR                │
│  Titular: ana@timeqr.app               │
│                                        │
│  ┌──────────────┐                      │
│  │   QR code    │  URL /entrada/{tok}  │
│  └──────────────┘                      │
│                                        │
│  [ Marcar como usada ]  ← solo staff / │
│                           organizer /  │
│                           admin        │
└────────────────────────────────────────┘
```

RF-15, RF-16, RF-17. El participante ve el QR; el controlador confirma el acceso. Segunda validación: mensaje **ya fue usada**, sin volver a contar.

### 7. Validación en puerta · `/escanear`

```
┌────────────────────────────────────────┐
│  Control de acceso                     │
│  Evento: [ Rock Show           ▾ ]     │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │     cámara / pegar token         │  │
│  └──────────────────────────────────┘  │
│                                        │
│  Último: VÁLIDA → usada  21:04  (vos)  │
│  Historial de la sesión                │
└────────────────────────────────────────┘
```

Flujo en 3 pasos: elegir evento → escanear/abrir QR → confirmar. RF-17, RF-19.

### 8. Entradas (gestión) · `/entradas`

```
┌─────────────────────────────────────────────────────────┐
│  Entradas    Evento [todos ▾]  Estado [todos ▾]         │
│                                                         │
│  Token (corto)  Evento     Titular    Estado   Acciones │
│  7f3c…          Rock Show  ana@…      válida   [Expirar]│
│  12ab…          Rock Show  luis@…     usada    —        │
└─────────────────────────────────────────────────────────┘
```

RF-18, RF-21. **Expirar** solo admin / organizador dueño.

### 9. Usuarios · `/usuarios` (solo admin)

```
┌─────────────────────────────────────────────────────────┐
│  Usuarios                                               │
│  Email              Nombre    Rol            Acciones   │
│  gaston@…           Gastón    admin          —          │
│  ana@…              Ana       organizer  [cambiar rol ▾]│
│  portero@…          Juan      staff      [cambiar rol ▾]│
└─────────────────────────────────────────────────────────┘
```

RF-08. El admin no puede quitarse su propio rol.

---

## Mapa de navegación por rol

### Administrador (`admin`)

```mermaid
flowchart TD
    L[Login / QR-login] --> D[Dashboard / métricas globales]
    D --> E[Eventos: CRUD de todos]
    D --> T[Entradas: listar / filtrar / expirar]
    D --> U[Usuarios y roles]
    D --> S[Escanear / validar]
    E --> DET[Detalle de evento]
    DET --> EMI[Emitir entrada]
    EMI --> QR["/entrada/:token"]
    S --> QR
    D --> OUT[Cerrar sesión]
```

### Organizador (`organizer`)

```mermaid
flowchart TD
    L[Login] --> D[Dashboard de SUS eventos]
    D --> E[Eventos propios: alta / editar / publicar / cancelar]
    D --> T[Entradas de SUS eventos]
    D --> S[Escanear en SUS eventos]
    E --> DET[Detalle]
    DET --> EMI[Emitir entrada]
    EMI --> QR["/entrada/:token"]
    D --> OUT[Cerrar sesión]
```

No accede a `/usuarios` ni a eventos ajenos (403).

### Controlador (`staff`)

```mermaid
flowchart TD
    L[Login] --> C[Catálogo de eventos publicados]
    C --> S[Escanear / validar]
    S --> QR["/entrada/:token  +  Marcar usada"]
    S --> H[Historial de SUS validaciones]
    L --> OUT[Cerrar sesión]
```

Sin alta de eventos, sin panel de métricas, sin listado global de entradas.

### Participante (`participant`)

```mermaid
flowchart TD
    L[Login / Registro] --> C[Catálogo de eventos publicados]
    C --> DET[Detalle]
    DET --> EMI[Generar mi entrada]
    EMI --> QR["Mostrar QR y URL"]
    QR --> OUT[Cerrar sesión]
```

No ve el botón **Marcar como usada**. Solo sus propias entradas.

### Público (no autenticado)

```mermaid
flowchart LR
    L[Login / Registro / QR-login] --> QR["GET /entrada/:token  solo consulta de estado"]
```

---

## Matriz vista × rol

`✓` visible y operable · `△` solo recursos propios · `○` solo consulta · `—` oculto + 403 en API.

| Vista | admin | organizer | staff | participant | público |
|---|:---:|:---:|:---:|:---:|:---:|
| Login / registro / QR-login | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dashboard | ✓ | △ | — | — | — |
| Eventos (catálogo) | ✓ | ✓ | ○ | ○ | — |
| Nuevo / editar evento | ✓ | △ | — | — | — |
| `/eventos/:id` detalle | ✓ | △ | ○ | ○ | — |
| `/catering` catálogo maestro | ✓ | ✓ | ○ | ○ | — |
| Agregar / editar items de catering | ✓ | △ | — | — | — |
| Emitir entrada | ✓ | △ | — | △ | — |
| `/entrada/:token` consultar | ✓ | ✓ | ✓ | ✓ | ✓ |
| Marcar usada | ✓ | ✓ | ✓ | — | — |
| Expirar entrada | ✓ | △ | — | — | — |
| Listado de entradas | ✓ | △ | — | — | — |
| Escanear | ✓ | △ | ✓ | — | — |
| Usuarios y roles | ✓ | — | — | — | — |

## Capturas en `frontend/public/Diseños/`

Referencias visuales del prototipo usadas para los wireframes:

| Archivo | Uso |
|---|---|
| `app-login-timeqr.png` | Login |
| `Captura de pantalla 2026-09-08 192032.png` | Dashboard / panel |
| `Captura de pantalla 2026-09-08 195047.png` | Variante de panel |
| `2026-09-09_21-31-24_Lumina.gif` | Brand / motion |
| `footer.jpg` | Pie de dashboard |
| Resto de `.jpg` | Moodboard de eventos / estética |

## Estado del prototipo (Sprint 2)

| Vista | En el código hoy | Anteproyecto |
|---|---|---|
| Login | Implementada (sesión localStorage, password demo) | Se conecta a JWT + registro + QR-login real |
| Dashboard | Implementada (métricas de demostración, nav Eventos/Entradas/Admins sin ruta) | Métricas reales + rutas por rol |
| `/entrada/:token` | Implementada contra API en memoria | Se mantiene; se suma auth al **usar** |
| Eventos CRUD, escanear, usuarios | No existen | Se construyen en S3–S5 según estos wireframes |
| `/eventos/:id` | Implementada (`EventoDetailView.jsx`) contra `GET /api/eventos/:id` | Se le suma emitir entradas y editar el evento |
| `/catering` | Implementada (`CateringView.jsx`) contra `GET /api/catering` | Selección de ítems por evento (tabla `eventos_catering`) |
