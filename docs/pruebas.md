# Plan de pruebas

> Estado: **primera suite automatizada del backend** (cierre del Sprint 3). Registra qué cubre, cómo ejecutar y el resultado de la última corrida local.

## Estrategia y plan

Niveles aplicados al backend (NestJS):

| Nivel | Qué se prueba | Herramienta | Ubicación |
|---|---|---|---|
| Unitario | Servicios y helpers: hashing, JWT, validaciones de negocio, transiciones de estado y helpers de roles | Jest + mocks de repositorio | `backend/src/**/*.spec.ts` |
| Integración / e2e | HTTP completo: routing, `ValidationPipe`, guards, filtro de errores, prefijo `/api` y cookies | Jest + supertest + `FakePool` | `backend/test/**/*.e2e-spec.ts` |

Decisiones de diseño:

- Los e2e levantan el `AppModule` real. Solo se sustituye `DATABASE_POOL` por
  `test/support/fake-pool.ts`, una implementación en memoria que interpreta el SQL
  emitido por los repositorios sobre `usuarios`, `eventos`, `entradas`, `accesos` y
  `sesiones_qr`. Ante cualquier consulta no reconocida falla de forma explícita, de
  modo que un cambio de esquema no pasa inadvertido.
- No hace falta PostgreSQL para correr las pruebas.
- La configuración de la aplicación (CORS, cookies, `ValidationPipe`,
  `HttpExceptionFilter`, prefijo y assets estáticos) se extrajo a
  `backend/src/config/setup-app.ts` y la usan tanto `main.ts` como los tests, para que
  no exista divergencia entre lo que se prueba y lo que se ejecuta.
- Las cookies se firman con un secreto propio de test, independiente de `JWT_SECRET`.
- Las pruebas de carga de imagen borran en su `afterAll` los archivos que generaron
  en `backend/uploads/`, sin tocar archivos previos.

Flujos críticos priorizados: autenticación (registro, login, sesión, roles) y la
operación principal (crear evento → publicar → emitir entrada → validar en puerta).

## Casos de prueba

Selección representativa por técnica de caja negra. La suite completa está en los
archivos `.spec.ts` y `.e2e-spec.ts`.

| Caso | Técnica (caja negra) | Entradas | Resultado esperado | Estado |
|---|---|---|---|---|
| Login con credenciales válidas | Partición de equivalencia (dominio válido) | email y password de un usuario existente | 201 + JWT en body y cookie `httpOnly` | Cubierto (Defecto 1 por el código) |
| Login con password incorrecta | Partición de equivalencia | password que no corresponde | 401 `Credenciales invalidas` | Cubierto |
| Login con email inexistente | Partición de equivalencia | email no registrado | 401, mismo mensaje que el password incorrecto | Cubierto |
| Registro con email duplicado | Partición de equivalencia | email ya existente | 409 | Cubierto |
| Registro con password de 5 caracteres | Valor límite | `abcde` | 400 (mínimo 6 caracteres) | Cubierto |
| Registro con email mal formado | Partición de equivalencia | `no-es-un-email` | 400 | Cubierto |
| Login con espacios alrededor del email | Valor límite | `"  user@example.com  "` | 400 — contradice la normalización documentada | Cubierto (Defecto 2) |
| Registro con campo adicional no permitido | Valor límite | `nombre`, `nombre_completo` y `role` | 201, se ignoran los campos desconocidos (`whitelist`) | Cubierto |
| Acceso a `GET /api/usuarios` como participant | Partición de equivalencia por rol | JWT de participant | 403 | Cubierto |
| Cambio de rol a un valor inexistente | Partición de equivalencia | `{ "rol": "superusuario" }` | 400 `Rol invalido` | Cubierto |
| Cambio de rol válido | Partición de equivalencia | cada uno de los 4 roles | 200 + usuario actualizado sin `password_hash` | Cubierto |
| Cambio de rol sobre usuario inexistente | Partición de equivalencia | UUID inexistente | 404 | Cubierto |
| Crear evento con aforo 0, negativo o no entero | Valor límite | `0`, `-1`, `2.5` | 400 | Cubierto |
| Crear evento con fecha en el pasado | Valor límite | `2020-01-01T10:00:00Z` | 400 | Cubierto |
| Crear evento con `fecha_hora` no ISO-8601 | Partición de equivalencia | `31/12/2030 18:00` | 400 | Cubierto |
| Crear evento enviando `estado: "publicado"` | Valor límite | estado forzado por el cliente | 201 siempre en `borrador` | Cubierto |
| Lista de eventos como participant | Partición por rol + visibilidad | eventos publicados y borradores ajenos | solo publicados | Cubierto |
| Lista de eventos como organizer | Partición por rol + visibilidad | evento propio en borrador | publicados + borrador propio | Cubierto |
| Publicar un evento ya publicado | Partición de estados | estado `publicado` | 400 | Cubierto |
| Cancelar un evento en borrador | Partición de estados | estado `borrador` | 400 | Cubierto |
| Editar un evento de otro organizador | Partición por propiedad | UUID ajeno | 403 | Cubierto |
| Carga de imagen con extensión no permitida | Valor límite | `documento.txt` | 400 `Solo se permiten imágenes` | Cubierto |
| Carga de imagen sin archivo | Partición de equivalencia | body vacío | 400 `Debe enviar un archivo de imagen` | Cubierto |
| Carga de imagen válida | Partición de equivalencia | PNG de 1 byte válido | 201 + `imagen_url` con patrón `\d+-[a-f0-9]{12}.png` | Cubierto |
| Borrar evento con entradas emitidas | Regla de negocio | evento con entradas | 400 | Cubierto |
| Emitir entrada de evento en borrador | Regla de negocio | evento no publicado | 403 | Cubierto |
| Emitir entradas hasta agotar el aforo | Valor límite | aforo 2, tres emisiones | 201, 201, 409 | Cubierto |
| Reemitir entrada al mismo titular | Regla de negocio | misma persona dos veces | 201 y el aforo no se duplica | Cubierto |
| Emitir entrada de evento inexistente | Partición de equivalencia | UUID inexistente | 404 — hoy responde 500 | Cubierto (Defecto 3) |
| Consultar entrada por token sin sesión | Partición por auth | token válido, sin JWT | 200 — hoy responde 401 | Cubierto (Defecto 4) |
| Validar la misma entrada dos veces | Idempotencia (RF-17) | segundo `POST .../usar` | 200, estado `usada`, sin doble conteo de asistencia | Cubierto |
| Validar entrada de participant | Partición por rol | JWT de participant | 403 | Cubierto |
| Validar entrada vencida por fecha | Regla de negocio | `expires_at` en el pasado | 409, queda `expirada` | Cubierto |
| Expirar entrada de otro organizador | Partición por propiedad | evento ajeno | 403 | Cubierto |
| Listar entradas sin filtro de evento como admin | Partición por rol | admin | 200 sin `stats` | Cubierto |
| Listar entradas de un evento ajeno como organizer | Partición por propiedad | evento ajeno | 403 | Cubierto |
| Filtro de entradas por `status` | Partición de equivalencia | `usada`, `valida` | solo las entradas con ese estado | Cubierto |
| Crear sesión QR sin autenticación | Partición por auth | POST sin JWT | 201 + `approveUrl` con token, sin exponerlo en el body | Cubierto |
| Aprobar sesión QR sin `auth_token` | Partición por auth | query sin `auth_token` | 401 | Cubierto |
| Aprobar sesión QR con `auth_token` inválido | Partición de equivalencia | token corrupto | 401 | Cubierto |
| Aprobar sesión QR con token de sesión ajeno | Partición de equivalencia | `?token=` que no corresponde | HTML de error `Codigo invalido o expirado` | Cubierto |
| Aprobar dos veces la misma sesión | Idempotencia | segundo approve | HTML de error, no re-aprueba | Cubierto |
| Sesión QR vencida por TTL | Valor límite | `expires_at` en el pasado | `status: "expired"` y `user: null` | Cubierto |
| Ruta inexistente | Partición de equivalencia | `GET /api/no-existe` | 404 con `{ error }` | Cubierto |
| Endpoint público sin body | Partición de equivalencia | `GET /api/time` | 200 con `service`, `datetime`, `timestamp`, `timezone` | Cubierto |

## Suite automatizada

- **Cubre:** los 23 endpoints implementados del backend (`/api/time`, autenticación,
  usuarios, eventos, entradas y QR-login) más los guards y helpers de roles.
- **Comandos:** desde `backend/`

  ```bash
  npm test              # 94 pruebas unitarias
  npm run test:e2e      # 135 pruebas e2e
  npm run test:e2e -- eventos.e2e   # una sola suite
  npm run lint
  npm run build
  ```

- **Última corrida local:** 2026-09-30, Node v22.15.0, npm 10.9.2 — 229 pruebas,
  229 aprobadas, 0 fallidas.

  | Suite | Pruebas | Resultado |
  |---|---|---|
  | `src/auth/auth.service.spec.ts` | 14 | 14 ok |
  | `src/common/helpers/roles.helper.spec.ts` | 9 | 9 ok |
  | `src/common/guards/roles.guard.spec.ts` | 5 | 5 ok |
  | `src/eventos/eventos.service.spec.ts` | 30 | 30 ok |
  | `src/entradas/entradas.service.spec.ts` | 23 | 23 ok |
  | `src/qr-login/qr-login.service.spec.ts` | 10 | 10 ok |
  | `src/users/users.service.spec.ts` | 3 | 3 ok |
  | `test/app.e2e-spec.ts` | 3 | 3 ok |
  | `test/auth.e2e-spec.ts` | 25 | 25 ok |
  | `test/usuarios.e2e-spec.ts` | 10 | 10 ok |
  | `test/eventos.e2e-spec.ts` | 49 | 49 ok |
  | `test/entradas.e2e-spec.ts` | 31 | 31 ok |
  | `test/qr-login.e2e-spec.ts` | 17 | 17 ok |

- **Última corrida CI:** no existe todavía. No hay pipeline configurado en el
  repositorio; la corrida registrada es manual.

Estado de las verificaciones adicionales:

| Comando | Resultado | Detalle |
|---|---|---|
| `npm run build` | correcto | `tsc` sin errores; los tests quedan fuera del `dist` |
| `npm run lint` | 7 errores preexistentes | Todos en archivos de producción no modificados por esta suite: `login.dto.ts` (import sin usar), `jwt.strategy.ts`, `jwt-auth.guard.ts` y `entradas.repository.ts` (valores `any` sin tipar). 1 warning en `main.ts`. Los 15 archivos de test lisan sin errores. |

Nota: para que ESLint pudiera analizar los tests se agregó `backend/tsconfig.spec.json`
y se mengarahon `parserOptions.project` en `backend/eslint.config.mjs`, porque
`tsconfig.json` excluye `**/*.spec.ts` y `test/`. Las reglas `no-unsafe-*` quedan
desactivadas solo para archivos de test, porque supertest tipa `response.body` como
`any` y `FakePool` debe cumplir el contrato asíncrono de `Pool`.

## Defectos registrados

Detectados al escribir las pruebas. Cada uno tiene al menos una prueba que fija el
comportamiento actual, de modo que se va a avisar cuando se corrija.

| Issue | Descripción | Estado |
|---|---|---|
| Defecto 1 | Los POST de acción responden 201 en lugar de 200. Afecta a `/api/auth/login`, `/api/auth/logout`, `/api/eventos/:id/publicar`, `/api/eventos/:id/cancelar`, `/api/entrada/:token/usar` y `/api/entrada/:token/expirar`. Es el valor por defecto de Nest para `POST`; el contrato de `docs/diseno-api.md` pide 200. | Abierto |
| Defecto 2 | El email se valida antes de aplicar `trim()`. `POST /api/auth/login` y `/register` rechazan con 400 valores como `"  user@example.com  "`, aunque la normalización está documentada. El `ValidationPipe` global actúa antes de que el controller pueda recortar. | Abierto |
| Defecto 3 | `POST /api/eventos/:id/entradas` responde 500 si el evento no existe. El repositorio lanza `EVENTO_NO_ENCONTRADO` y el servicio solo traduce `AFORO_COMPLETO` y `EVENTO_NO_PUBLICADO`, así que el error escapa al filtro global. El contrato pide 404. | Abierto |
| Defecto 4 | `GET /api/entrada/:token` exige JWT aunque el contrato la define como pública. El guard se aplica a toda la clase `EntradasController`. Impacto funcional: `frontend/src/components/EntranceView.jsx` consulta esa ruta con un `fetch` sin credenciales, por lo que el escaneo de un QR anónimo devuelve 401 en lugar de mostrar la entrada. | Abierto |

## Pendientes

- Sin cobertura automatizada del frontend (componentes, hooks y servicios).
- Endpoints del contrato que aún no están implementados, por lo que no tienen pruebas:
  `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` (RF-05),
  `GET /api/eventos/:id/accesos` (RF-19), `GET /api/eventos/:id/stats` y
  `GET /api/stats` (RF-20).
- El frontend sigue llamando a la API demo anterior (`POST /api/entrada`,
  `GET /api/entrada/:token` y `POST /api/entrada/:token/usar` sin autenticación), así
  que hay que alinearlo con los endpoints reales.
- No hay ejecución en CI ni umbral de cobertura configurado.
