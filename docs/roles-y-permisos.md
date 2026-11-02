# Roles y permisos

> Sprint 1 — Anteproyecto (I) · Time QR.
> El sistema define al menos **dos roles con permisos diferenciados** (RNF de la cátedra); Time QR
> implementa **cuatro** para cubrir el ciclo completo de un evento.
> La autorización se valida **siempre en el servidor** (RF-07), no solo en la interfaz.

## 1. Roles de usuario

| Rol | Clave interna | Descripción | Permisos generales |
|---|---|---|---|
| **Administrador** | `admin` | Responsable general del sistema. | Acceso total: eventos, entradas, validaciones, usuarios y roles, estadísticas globales. |
| **Organizador** | `organizer` | Productor/responsable de un evento. | Gestiona **sus** eventos y entradas y ve las métricas de sus eventos; no administra usuarios ni roles. |
| **Controlador** | `staff` | Personal de puerta que valida accesos. | Verifica y marca entradas como usadas; consulta el estado; no crea ni edita eventos. |
| **Participante** | `participant` | Asistente al evento. | Obtiene y muestra su propia entrada con QR; no accede a gestión ni a datos de terceros. |

## 2. Matriz de permisos por módulo

`✓` = permitido · `—` = denegado · `△` = permitido solo sobre recursos propios.

| Módulo | Acción | Administrador | Organizador | Controlador | Participante |
|---|---|:---:|:---:|:---:|:---:|
| Autenticación | Registrarse / iniciar sesión / cerrar sesión | ✓ | ✓ | ✓ | ✓ |
| Autenticación | Iniciar sesión por QR | ✓ | ✓ | ✓ | ✓ |
| Usuarios y roles | Listar usuarios | ✓ | — | — | — |
| Usuarios y roles | Asignar / cambiar rol | ✓ | — | — | — |
| Eventos | Ver catálogo de eventos publicados | ✓ | ✓ | ✓ | ✓ |
| Eventos | Ver eventos borrador | ✓ | △ | — | — |
| Eventos | Crear evento | ✓ | ✓ | — | — |
| Eventos | Editar / cancelar evento | ✓ | △ | — | — |
| Eventos | Definir aforo y cupo | ✓ | △ | — | — |
| Entradas | Emitir / generar entrada con QR | ✓ | △ | — | △ |
| Entradas | Ver su propia entrada y QR | ✓ | ✓ | ✓ | △ |
| Entradas | Consultar estado de una entrada por token | ✓ | ✓ | ✓ | ✓ |
| Entradas | Listar y filtrar entradas | ✓ | △ | — | — |
| Control de acceso | Validar / marcar entrada como usada | ✓ | ✓ | ✓ | — |
| Control de acceso | Anular / expirar entrada | ✓ | △ | — | — |
| Control de acceso | Ver historial de accesos | ✓ | △ | △ | — |
| Catering | Ver el menú de un evento publicado | ✓ | ✓ | ✓ | ✓ |
| Catering | Ver el menú de un evento borrador / cancelado | ✓ | △ | — | — |
| Catering | Ver items inactivos de su propio evento | ✓ | △ | — | — |
| Catering | Ver el catálogo maestro (`/catering`) | ✓ | ✓ | ✓ | ✓ |
| Catering | Agregar / editar / desactivar / borrar items | ✓ | △ | — | — |
| Estadísticas | Ver panel y métricas | ✓ | △ | — | — |

> **△ (propios):** el organizador opera únicamente sobre los eventos que creó; el participante solo
> sobre sus propias entradas. Cualquier intento sobre un recurso ajeno devuelve **403**.

> **Catering:** la lectura hereda la visibilidad del evento al que pertenece el item y solo muestra
> los items `activo = true` a quien no gestiona ese evento. El catálogo de `/catering` aplica la misma
> regla, pero cruzada sobre todos los eventos. Detalle en `diseno-api.md`.

## 3. Reglas de autorización

1. **Validación en servidor:** cada endpoint verifica el rol del usuario autenticado antes de
   ejecutar la acción (RF-07). Un usuario que conozca la URL pero no tenga permiso recibe `403`.
2. **Menor privilegio:** un rol solo recibe los permisos que necesita para su tarea.
3. **Protección del administrador:** el administrador no puede quitarse a sí mismo el rol.
4. **Aislamiento de datos:** el organizador/controlador no puede ver datos de eventos ajenos salvo
   que sea administrador.
5. **Rutas protegidas en el frontend:** el frontend oculta o redirige según el rol, pero esto es
   solo experiencia de usuario; la seguridad real vive en el backend.

## 4. Relación con los requerimientos

- **RF-07 / RF-08** definen los roles y su asignación.
- **RF-17 / RF-18** reservan la validación de accesos a administrador, organizador y controlador.
- **RF-20 / RF-21** reservan el panel y el listado de entradas a administrador y organizador.

## 5. Estado actual y brecha

Hoy el login es de demostración (contraseña fija `timeqr`) y **no existe enforcement de roles**:
el panel admin es accesible desde la sesión sin distinción de rol. La implementación de esta matriz
se planifica en los sprints 3–4 junto con la autenticación real y la autorización por rol.

**Lo que sí está implementado hoy:** la autorización real por rol en el backend (JWT + `RolesGuard`
+ verificación de propiedad por servicio) cubre autenticación, usuarios, eventos, entradas, control de
acceso y catering. `GET /api/eventos/:id` y `GET /api/eventos/:id/catering` responden `403` a quien no
gestiona un evento no publicado; los endpoints de escritura de catering exigen rol
`admin`/`organizer` **y** propiedad del evento.
