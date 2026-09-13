# Requerimientos del sistema

> Sprint 1 — Anteproyecto (I) · Time QR.
> Criterio mínimo: **≥ 12 RF numerados (RF-NN) agrupados por módulo**. Cada RF incluye actor,
> disparador/precondición, reglas y validaciones, resultado esperado (criterio de aceptación
> observable), prioridad y trazabilidad al objetivo.

## Objetivos del sistema (trazabilidad)

| Obj. | Objetivo |
|---|---|
| O1 | Digitalizar la emisión de entradas y el acceso a los eventos. |
| O2 | Verificar cada acceso en el momento y evitar el uso fraudulento (reutilización). |
| O3 | Proveer métricas de asistencia reales para la toma de decisiones. |
| O4 | Separar responsabilidades mediante roles y permisos diferenciados. |
| O5 | Dejar trazabilidad/auditoría de cada validación de entrada. |

Prioridad: **Alta** = necesario para el MVP (sprints 3–5) · **Media** = deseable · **Baja** = mejora futura.

---

## RF · Módulo 1 — Autenticación y cuentas

| ID | Requerimiento | Actor | Disparador / precondición | Reglas y validaciones | Criterio de aceptación | Prioridad | Obj. |
|---|---|---|---|---|---|---|---|
| RF-01 | Registro de usuario | Participante | Accede a "Registrate gratis" | Email único y con formato válido; contraseña ≥ 8 caracteres; contraseña almacenada hasheada | Un email nuevo crea la cuenta y permite iniciar sesión; un email repetido devuelve error 409 | Alta | O4 |
| RF-02 | Inicio de sesión con email y contraseña | Todos | Usuario no autenticado envía el formulario de login | Email y contraseña obligatorios; credenciales verificadas en el servidor; error genérico "credenciales inválidas" (no revelar cuál campo falló) | Con credenciales válidas se obtiene sesión/token y acceso; con inválidas, 401 y mensaje genérico | Alta | O1 |
| RF-03 | Cerrar sesión | Todos | Usuario autenticado pulsa "Cerrar sesión" | Se invalida la sesión/token en el cliente y el servidor | El usuario vuelve al login y no puede acceder a rutas protegidas | Alta | O4 |
| RF-04 | Recordar usuario en el equipo | Todos | Marca "Recordarme" al iniciar sesión | Solo persiste el email (nunca la contraseña); al desmarcar y salir se borra | Al reabrir la app el email aparece precargado si se marcó la opción | Media | O1 |
| RF-05 | Recuperación de contraseña | Todos | Pulsa "¿Olvidaste tu contraseña?" e ingresa su email | Genera token temporal de un solo uso con vencimiento; respuesta uniforme exista o no la cuenta | El enlace con token válido permite definir nueva contraseña; un token vencido/ya usado es rechazado | Media | O1 |
| RF-06 | Inicio de sesión por QR | Participante | Desde la compu pulsa "QR Code"; se genera sesión QR | Sesión con estado pendiente/aprobada/expirada y TTL de 2 minutos; se aprueba con token válido desde el móvil; la compu consulta el estado periódicamente | Al aprobar el QR, la compu inicia sesión automáticamente; si pasa el TTL, la sesión queda expirada | Media | O1 |

## RF · Módulo 2 — Roles y permisos

| ID | Requerimiento | Actor | Disparador / precondición | Reglas y validaciones | Criterio de aceptación | Prioridad | Obj. |
|---|---|---|---|---|---|---|---|
| RF-07 | Definir roles con permisos diferenciados | Administrador | Alta/configuración de un usuario | Roles: administrador, organizador, controlador, participante; cada endpoint valida el rol en el servidor (nunca solo en el cliente) | Un usuario sin permiso recibe 403 al invocar una acción no autorizada, aunque conociera la URL | Alta | O4 |
| RF-08 | Asignar y modificar el rol de un usuario | Administrador | Edita un usuario | Solo el administrador cambia roles; no puede quitarse a sí mismo el rol de administrador | El cambio de rol se refleja en los permisos de inmediato | Media | O4 |

## RF · Módulo 3 — Eventos

| ID | Requerimiento | Actor | Disparador / precondición | Reglas y validaciones | Criterio de aceptación | Prioridad | Obj. |
|---|---|---|---|---|---|---|---|
| RF-09 | Crear evento | Organizador / Administrador | "Nuevo evento" | Nombre obligatorio; fecha/hora futura; lugar obligatorio; aforo > 0; descripción e imagen opcionales | El evento se crea y aparece en el listado del organizador | Alta | O1 |
| RF-10 | Listar y consultar eventos | Todos (según rol) | Acceso al catálogo o al detalle | Muestra eventos publicados; el organizador ve además sus borradores; se indica estado y fecha | El catálogo muestra los eventos publicados y el detalle abre con su información completa | Alta | O1 |
| RF-11 | Editar evento | Organizador propietario / Administrador | "Editar" sobre un evento propio | Solo el propietario o un administrador; valida los mismos campos que el alta; registra fecha de modificación | Los cambios quedan guardados y visibles; otro organizador recibe 403 | Alta | O1 |
| RF-12 | Publicar o cancelar evento | Organizador propietario / Administrador | Cambia el estado del evento | Estados: borrador → publicado → cancelado; un evento cancelado no permite emitir nuevas entradas | El evento publicado es visible al público; el cancelado se marca y bloquea nuevas emisiones | Media | O1 |
| RF-13 | Definir aforo y cupo | Organizador / Administrador | Crea o edita un evento | Aforo entero > 0; no se emiten entradas por encima del aforo disponible | Al alcanzar el aforo, la emisión de nuevas entradas se rechaza con mensaje claro | Media | O1 |

## RF · Módulo 4 — Entradas y QR

| ID | Requerimiento | Actor | Disparador / precondición | Reglas y validaciones | Criterio de aceptación | Prioridad | Obj. |
|---|---|---|---|---|---|---|---|
| RF-14 | Emitir entrada con QR | Participante / Organizador | "Generar mi entrada" sobre un evento disponible | Genera token único (no predecible, UUID v4); estado inicial `válida`; vencimiento por defecto 24 h; una entrada pertenece a un evento y a un titular | Se crea la entrada y se devuelve su token y datos; no puede existir el mismo token dos veces | Alta | O1 |
| RF-15 | Mostrar el QR y el enlace de la entrada | Participante | Entrada emitida | El QR representa la URL `/entrada/:token`; se muestra también el texto de la URL | El QR se renderiza y, al escanearlo con el celular, abre la vista de la entrada | Alta | O1 |
| RF-16 | Consultar el estado de una entrada por token | Público / Controlador | Se accede a `/entrada/:token` | Estados posibles: `válida`, `usada`, `expirada`; token inexistente → 404 | La vista indica correctamente el estado de la entrada consultada | Alta | O2 |

## RF · Módulo 5 — Control de acceso (validación en puerta)

| ID | Requerimiento | Actor | Disparador / precondición | Reglas y validaciones | Criterio de aceptación | Prioridad | Obj. |
|---|---|---|---|---|---|---|---|
| RF-17 | Validar/marcar una entrada como usada | Controlador | Escanea el QR de una entrada `válida` y confirma | Una entrada `usada` no puede volver a usarse; una `expirada` no se acepta; si dos validaciones llegan juntas, solo una prospera (idempotente) | Al confirmar, la entrada pasa a `usada`; un segundo intento informa "ya fue usada" y no vuelve a contar el acceso | Alta | O2 |
| RF-18 | Anular/expirar una entrada manualmente | Organizador / Administrador | Acción "Expirar" sobre una entrada | Solo roles autorizados; deja la entrada en estado `expirada` | La entrada queda inutilizable y no permite el acceso | Media | O2 |
| RF-19 | Registrar el historial de accesos | Sistema | Cada validación o anulación | Guarda entrada, evento, fecha/hora, operador y resultado (aceptada / rechazada / usada / expirada) | El historial lista cada validación con su resultado y permite auditar quién validó y cuándo | Media | O5 |

## RF · Módulo 6 — Panel de administración y métricas

| ID | Requerimiento | Actor | Disparador / precondición | Reglas y validaciones | Criterio de aceptación | Prioridad | Obj. |
|---|---|---|---|---|---|---|---|
| RF-20 | Panel con estadísticas del evento | Administrador / Organizador | Acceso a "Panel"/dashboard | Muestra entradas emitidas, QR escaneados, eventos activos y porcentaje de asistencia, calculados desde datos reales | Los valores coinciden con las entradas y accesos registrados para el período consultado | Alta | O3 |
| RF-21 | Listar y filtrar entradas | Administrador / Organizador | Acceso a "Entradas" | Lista por evento y estado (`válida`/`usada`/`expirada`); paginación o límite razonable | Se pueden filtrar las entradas por evento y estado y el resultado es consistente | Media | O3 |

> **MVP sugerido (sprints 3–5, prioridad Alta):** RF-01, RF-02, RF-03, RF-06, RF-07, RF-09, RF-10,
> RF-11, RF-14, RF-15, RF-16, RF-17 y RF-20. El resto se planifica como continuidad en los sprints
> siguientes o mejoras futuras.

---

## Requerimientos no funcionales (RNF)

Numerados por categoría, concretos y medibles (métrica + valor objetivo).

| ID | Categoría | Requerimiento | Métrica / valor objetivo |
|---|---|---|---|
| RNF-01 | Seguridad | Credenciales protegidas y transporte seguro | Contraseñas hasheadas (bcrypt/argon2); nunca en texto plano; HTTPS obligatorio en producción; token de sesión (JWT) con expiración ≤ 60 min |
| RNF-02 | Seguridad | Tokens de entrada no predecibles e irrepetibles | Tokens generados con UUID v4 (≥ 122 bits); sin colisiones; TTL configurable (por defecto 24 h) |
| RNF-03 | Seguridad | Protección del login ante fuerza bruta | Máximo 5 intentos fallidos por minuto por email/IP; bloqueo temporal con aviso |
| RNF-04 | Seguridad | Autorización verificada en el servidor | 100 % de los endpoints protegidos validan rol; sin autorización solo en el cliente |
| RNF-05 | Rendimiento | Respuesta de la API | Latencia p95 ≤ 500 ms en endpoints CRUD; validación de un QR ≤ 1 s |
| RNF-06 | Rendimiento | Carga concurrente mínima | Soportar 200 usuarios concurrentes y 100 validaciones de QR por minuto sin degradación perceptible |
| RNF-07 | Usabilidad | Interfaz responsiva y clara | Renderiza desde 360 px de ancho; flujo de validación en ≤ 3 pasos; feedback visual (carga/éxito/error) en ≤ 100 ms |
| RNF-08 | Usabilidad | Accesibilidad | Contraste de texto conforme WCAG 2.1 AA; navegación por teclado en formularios; etiquetas accesibles en controles |
| RNF-09 | Compatibilidad | Navegadores y dispositivos | Últimas 2 versiones de Chrome, Edge, Firefox y Safari; correcto en Android e iOS actuales |
| RNF-10 | Compatibilidad | Contrato de API estable | API REST/JSON documentada, versionable y consumible por cualquier cliente (web/móvil) |
| RNF-11 | Mantenibilidad | Arquitectura y calidad de código | Arquitectura por capas (rutas/controladores, servicios/lógica, acceso a datos); linting sin errores; TypeScript en modo estricto en el backend |
| RNF-12 | Mantenibilidad | Pruebas automatizadas | Cobertura ≥ 60 % de los módulos críticos (auth, entradas, validación); suite ejecutable con un solo comando |
| RNF-13 | Mantenibilidad | Documentación viva | Toda decisión y módulo documentados en `docs/`; cada sprint actualiza el estado de los RF |
| RNF-14 | Despliegue | Empaquetado reproducible | `Dockerfile` + `docker-compose.yml` (frontend + backend + base de datos); despliegue en el servidor del docente con un comando |
| RNF-15 | Despliegue | Configuración por entorno | Puertos, credenciales y URLs por variables de entorno; sin secretos hardcodeados en el repositorio |
| RNF-16 | Disponibilidad | Diagnóstico del servicio | Endpoint de estado (`/api/time`) que responde en < 200 ms y permite monitorear la aplicación |
