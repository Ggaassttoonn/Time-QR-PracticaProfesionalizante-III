# Plan de pruebas

> Estado: **suite automatizada de backend (Jest) + frontend (Vitest) y pipeline CI (GitHub Actions)** — actualizado en noviembre de 2026 para reflejar la evolución del proyecto posterior al Sprint 3 (Docker, temas visuales, calendario, entradas/billetera, pagos, catering, estacionamientos, QR unificado y estadísticas).

## Estrategia y plan

Niveles aplicados al monorepo (backend NestJS + frontend React/Vite):

| Nivel | Qué se prueba | Herramienta | Ubicación |
|---|---|---|---|
| Backend — Unitario | Servicios, helpers y guards: hashing, JWT, validaciones de negocio, transiciones de estado, roles, catering, estacionamientos, pagos, billetera, QR y stats | Jest + mocks de repositorio | `backend/src/**/*.spec.ts` |
| Backend — Integración / e2e | HTTP completo: routing, `ValidationPipe`, guards, filtro de errores, prefijo `/api`, cookies, eventos, entradas, catering, estacionamientos, QR y QR-login | Jest + supertest + PostgreSQL 16 real (`E2E_DATABASE_URL`) | `backend/test/**/*.e2e-spec.ts` |
| Frontend — Unitario / Componentes | Utilidades (`media`, `maps`), cliente HTTP y sesión (`client.js`), hooks (`useTheme`, `useAuth`) y componentes (`Brand`, `CheckoutResultView`, `EntranceView`) | Vitest + `@testing-library/react` + `jsdom` | `frontend/src/**/*.test.{js,jsx}` |

Decisiones de diseño:

- **Backend e2e contra PostgreSQL real:** los tests levantan el `AppModule` real contra una base local de pruebas (`E2E_DATABASE_URL`, cuyo nombre debe terminar en `_test`). `backend/test/support/real-db.ts` aplica las migraciones, vacía las tablas entre suites y rechaza cualquier URL que no sea local. Se ejecutan en serie (`--runInBand`) porque comparten la base.
- **Paridad entre test y producción en backend:** la configuración de la aplicación (CORS, cookies, `ValidationPipe`, `HttpExceptionFilter`, prefijo y assets estáticos) vive en `backend/src/config/setup-app.ts` y la usan tanto `main.ts` como los tests.
- **Aislamiento de artefactos y secretos:** las cookies se firman con un secreto propio de test; las pruebas de carga de imagen borran en su `afterAll` los archivos generados en `backend/uploads/`.
- **Aislamiento de la base de datos:** `backend/test/setup-env.ts` fija `DATABASE_URL` a la base de pruebas validada por `urlBaseDePruebas()`. Si la URL no es local o no termina en `_test`, la suite falla antes de conectarse, así que un `.env.local` con credenciales reales no puede tocar producción.
- **Frontend con Vitest + jsdom:** `frontend/vitest.config.js` reutiliza `frontend/vite.config.js` y ejecuta en `jsdom` con `frontend/src/test/setup.js` (`@testing-library/jest-dom/vitest` y `cleanup()` automático). Las llamadas HTTP a `/api/*` y la generación de canvas QR se mockean en los tests unitarios/de componentes para evitar dependencias de red o de servidor.
- **Despliegue en Docker:** `Dockerfile` empaqueta `backend/dist`, `backend/db` y `frontend/dist` sobre `node:20-alpine` con `npm ci --omit=dev`; `docker-compose.yml` orquesta `db` (`postgres:16-alpine` con migraciones en `/docker-entrypoint-initdb.d`) y `backend`.

Flujos críticos priorizados:
1. Autenticación (registro, login, refresh, Google OAuth, QR-login, roles).
2. Ciclo principal de eventos y entradas (crear → publicar → emitir/pagar → billetera → validar en puerta).
3. Servicios asociados al evento (catering, estacionamientos con control de cupos e ingreso/egreso QR, estadísticas y accesos).
4. Experiencia de usuario en frontend (tema claro/oscuro, validación de entrada por QR, retorno de checkout).

## Casos de prueba

Selección representativa por técnica de caja negra. La suite completa está en los archivos `.spec.ts`, `.e2e-spec.ts` y `.test.{js,jsx}`.

### Backend — Autenticación, usuarios, eventos, entradas y QR-login

| Caso | Técnica (caja negra) | Entradas | Resultado esperado | Estado |
|---|---|---|---|---|
| Login con credenciales válidas | Partición de equivalencia (dominio válido) | email y password de un usuario existente | 200 + `{ user }` en body y cookies `httpOnly` (`token`, `refresh_token`) | Cubierto |
| Login con password incorrecta | Partición de equivalencia | password que no corresponde | 401 `Credenciales invalidas` | Cubierto |
| Login con email inexistente | Partición de equivalencia | email no registrado | 401, mismo mensaje que el password incorrecto | Cubierto |
| Registro con email duplicado | Partición de equivalencia | email ya existente | 409 | Cubierto |
| Registro con password de 5 caracteres | Valor límite | `abcde` | 400 (mínimo 6 caracteres) | Cubierto |
| Registro con email mal formado | Partición de equivalencia | `no-es-un-email` | 400 | Cubierto |
| Login con espacios alrededor del email | Valor límite | `"  user@example.com  "` | 200 — el email se normaliza (trim) antes de validar | Cubierto |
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
| Emitir entrada de evento inexistente | Partición de equivalencia | UUID inexistente | 404 | Cubierto |
| Consultar entrada por token sin sesión | Partición por auth | token válido, sin JWT | 200 | Cubierto |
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

### Backend — Módulos agregados (Catering, Estacionamientos, Pagos, Billetera, QR y Stats)

| Caso | Técnica (caja negra) | Entradas | Resultado esperado | Estado |
|---|---|---|---|---|
| Crear ítem de catering como participant | Partición de equivalencia por rol | JWT de participant | 403 | Cubierto (`catering.e2e-spec.ts` / `catering.service.spec.ts`) |
| Crear/editar catering en evento ajeno como organizer | Partición por propiedad | `evento_id` de otro organizador | 403 | Cubierto (`catering.service.spec.ts`, `catering.e2e-spec.ts`) |
| Listar estacionamientos con `estado` inválido | Partición de equivalencia (dominio inválido) | `?estado=cualquiera` | 400 `Estado invalido` | Cubierto (`estacionamientos.e2e-spec.ts`) |
| Validar QR de estacionamiento (`ingreso` / `egreso`) | Transición de estados + regla de negocio | cupos llenos / vacíos | actualiza ocupación o rechaza 409 | Cubierto (`estacionamientos.service.spec.ts`, `estacionamientos.e2e-spec.ts`) |
| Iniciar pago y validar firma HMAC de webhook | Regla de negocio / seguridad | payload + `x-signature` válida vs inválida | procesa pago válido, rechaza firma inválida | Cubierto (`pagos.service.spec.ts`) |
| Obtener billetera del usuario autenticado | Partición por auth + agregación | JWT válido | entradas y servicios del usuario con URLs QR | Cubierto (`billetera.service.spec.ts`) |
| Escanear / verificar código QR unificado | Partición de equivalencia por prefijo/tipo | código de entrada, catering o estacionamiento | resuelve recurso correspondiente o 400/404 | Cubierto (`qr.service.spec.ts`, `qr.e2e-spec.ts`) |
| Consultar estadísticas y accesos de evento ajeno | Partición por rol + propiedad | `organizer` ajeno vs dueño/`admin` | 403 para ajeno, métricas para dueño/admin | Cubierto (`stats.service.spec.ts`) |

### Frontend (Vitest) y funcionalidades visuales / Docker

| Caso | Técnica (caja negra) | Entradas | Resultado esperado | Estado |
|---|---|---|---|---|
| Inicializar tema desde `localStorage` o por defecto | Partición de equivalencia | `'light'` guardado vs sin clave | aplica `data-theme` en `<html>` y persiste | Cubierto (`useTheme.test.jsx`) |
| Alternar tema con `toggle()` | Transición de estados | estado `'dark'` → `toggle()` | cambia a `'light'` y actualiza `localStorage` | Cubierto (`useTheme.test.jsx`) |
| Login en `useAuth` con campos vacíos | Valor límite | email `""` | `formError = "Completá email y contraseña"`, no llama API | Cubierto (`useAuth.test.jsx`) |
| Login exitoso con `remember = true` | Partición de equivalencia | `"  ana@example.com  "` + password | normaliza email, guarda sesión y `timeqr_email` | Cubierto (`useAuth.test.jsx`) |
| Refresh automático y `AUTH_EXPIRED_EVENT` en `apiRequest` | Regla de negocio | respuesta 401 con sesión local | reintenta tras refresh exitoso; limpia sesión y emite evento si falla | Cubierto (`client.test.js`) |
| Envío de `FormData` en `apiRequest` | Partición de equivalencia | `body instanceof FormData` | omite `Content-Type: application/json` para preservar boundary | Cubierto (`client.test.js`) |
| Detección de URLs de YouTube, Vimeo, video y GIF | Partición de equivalencia | URLs válidas, inválidas, `null` | identifica tipo y genera URL embed correcta | Cubierto (`media.test.js`) |
| Construcción de consulta Maps solo desde `direccion` | Regla de negocio | `{ lugar, direccion }` vs `{ lugar }` | usa `direccion`, devuelve `""` si falta | Cubierto (`maps.test.js`) |
| Retorno de checkout sin `pagoId` vs pago aprobado | Partición de equivalencia | URL sin query vs `?pagoId=pago-1` aprobado | aviso a Mis Tickets / muestra QR y botón `Ver mi entrada` | Cubierto (`CheckoutResultView.test.jsx`) |
| Vista de entrada según rol (`participant` vs `staff`) | Partición de equivalencia por rol | token válido con distintos roles | `staff` ve botón `Marcar como usada`; `participant` no | Cubierto (`EntranceView.test.jsx`) |
| Calendario (`CalendarioView`) | Verificación manual | eventos publicados por fecha | grilla mensual, miniatura por evento y detalle | Pendiente de test automatizado |
| Build y arranque en Docker (`Dockerfile` + `docker-compose.yml`) | Smoke test de despliegue | `docker compose up --build` | `db` aplica migraciones y `backend` sirve API + SPA | Verificación manual (fuera de CI) |

## Suite automatizada

### Backend (Jest)

- **Ubicación:** `backend/src/**/*.spec.ts` (unitarios) y `backend/test/**/*.e2e-spec.ts` (e2e contra PostgreSQL real).
- **Suites unitarias en el repositorio:**
  - `src/auth/auth.service.spec.ts`
  - `src/auth/auth.controller.spec.ts`
  - `src/database/entities/entities.spec.ts`
  - `src/common/helpers/roles.helper.spec.ts`
  - `src/common/guards/roles.guard.spec.ts`
  - `src/eventos/eventos.service.spec.ts`
  - `src/entradas/entradas.service.spec.ts`
  - `src/qr-login/qr-login.service.spec.ts`
  - `src/users/users.service.spec.ts`
  - `src/catering/catering.service.spec.ts`
  - `src/estacionamientos/estacionamientos.service.spec.ts`
  - `src/stats/stats.service.spec.ts`
  - `src/qr/qr.service.spec.ts`
  - `src/billetera/billetera.service.spec.ts`
  - `src/pagos/pagos.service.spec.ts`
- **Suites e2e en el repositorio:**
  - `test/app.e2e-spec.ts`
  - `test/auth.e2e-spec.ts`
  - `test/usuarios.e2e-spec.ts`
  - `test/eventos.e2e-spec.ts`
  - `test/entradas.e2e-spec.ts`
  - `test/qr-login.e2e-spec.ts`
  - `test/catering.e2e-spec.ts`
  - `test/estacionamientos.e2e-spec.ts`
  - `test/qr.e2e-spec.ts`
  - `test/recuperacion.e2e-spec.ts`
- **Comandos:**

  ```bash
  npm test -w backend              # pruebas unitarias (Jest)
  npm run test:e2e -w backend      # pruebas e2e (Jest + supertest + PostgreSQL real, con E2E_DATABASE_URL)
  npm run build -w backend         # compilación TypeScript
  ```

### Frontend (Vitest)

- **Ubicación:** `frontend/src/**/*.test.{js,jsx}` (entorno `jsdom`, configuración en `frontend/vitest.config.js`).
- **Suites en el repositorio:**
  - `src/utils/media.test.js`
  - `src/utils/maps.test.js`
  - `src/api/client.test.js`
  - `src/hooks/useTheme.test.jsx`
  - `src/hooks/useAuth.test.jsx`
  - `src/components/Brand.test.jsx`
  - `src/components/CheckoutResultView.test.jsx`
  - `src/components/EntranceView.test.jsx`
  - `src/hooks/useEntradaQr.test.jsx`
  - `src/routes.test.js`
- **Comandos:**

  ```bash
  npm test -w frontend             # corrida única (vitest run)
  npm run test:watch -w frontend   # modo watch
  npm run lint -w frontend         # oxlint
  npm run build -w frontend        # vite build
  ```

  Desde la raíz del monorepo: `npm test` ejecuta `npm test -w backend && npm test -w frontend`.

### Pipeline CI (GitHub Actions)

- **Archivo:** `.github/workflows/ci.yml`
- **Disparadores:** `push` y `pull_request` sobre `main` y `master`.
- **Jobs:**
  - `backend`: `npm install` → `npm test -w backend` → `npm run test:e2e -w backend` → `npm run build -w backend`.
  - `frontend`: `npm install` → `npm test -w frontend` → `npm run lint -w frontend` → `npm run build -w frontend`.
  - Se usa `npm install` (no `npm ci`) para que el runner Linux resuelva los bindings nativos opcionales. Además, `frontend/package.json` declara como `optionalDependencies` los binarios Linux de `rolldown`, `oxlint` y `lightningcss`, porque `npm ci` los omite por un bug conocido de npm con dependencias opcionales por plataforma.
- **Última corrida unitaria (2026-11-19):** backend Jest 227 pruebas en 16 suites, 227 aprobadas; frontend Vitest 47 pruebas en 10 archivos, 47 aprobadas, 0 fallidas.
- **Última corrida completa con e2e (2026-11-18, Node v22.15.0 / npm 10.9.2):** 451 pruebas backend en verde (214 unitarias + 237 e2e), 0 fallidas. Los e2e no se volvieron a correr el 2026-11-19 porque requieren PostgreSQL de pruebas. Los e2e corren contra una base PostgreSQL 16 local de pruebas (`E2E_DATABASE_URL`, nombre que termina en `_test`); nunca usan credenciales de produccion.
- **Pipeline en GitHub Actions:** run `44419755108` (commit `d01326f`) finalizado en verde, con los jobs `Backend (Jest + Build)` y `Frontend (Vitest + Lint + Build)`. Los warnings de `oxlint` y el aviso de deprecación de Node 20 en las acciones no bloquean el pipeline.
- **Histórico base (Sprint 3, 2026-09-30):** 229 pruebas backend (94 unitarias + 135 e2e), 229 aprobadas, 0 fallidas.

## Defectos registrados

Detectados al escribir las pruebas. Cada defecto tenía una prueba que fijaba el comportamiento incorrecto; al corregirse, esa prueba se actualizó para fijar el comportamiento esperado por el contrato de `docs/diseno-api.md`.

| ID | GitHub Issue | Descripción | Estado |
|---|---|---|---|
| Defecto 1 | #71 | Los POST de acción responden 201 en lugar de 200. Afectaba a `/api/auth/login`, `/api/auth/logout`, `/api/eventos/:id/publicar`, `/api/eventos/:id/cancelar`, `/api/entrada/:token/usar` y `/api/entrada/:token/expirar`. | Resuelto en código (`@HttpCode(200)`) — issue abierto y cerrado |
| Defecto 2 | #72 | El email se validaba antes de aplicar `trim()`. `POST /api/auth/login` y `/register` rechazaban con 400 valores como `"  user@example.com  "`, aunque la normalización está documentada. | Resuelto en código (`@Transform` en el DTO) — issue abierto y cerrado |
| Defecto 3 | #73 | `POST /api/eventos/:id/entradas` respondía 500 si el evento no existía. El repositorio lanza `EVENTO_NO_ENCONTRADO` y el servicio no lo traducía. El contrato pide 404. | Resuelto en código (`NotFoundException` en `entradas.service.ts`) — issue abierto y cerrado |
| Defecto 4 | #74 | `GET /api/entrada/:token` exigía JWT aunque el contrato la define como pública. El guard se aplicaba a toda la clase `EntradasController`. | Resuelto en código (guard por ruta) — issue abierto y cerrado |
| Defecto 5 | #75 | Tras incorporar TypeORM, `DatabaseModule` inicializaba un `DataSource` real con `DATABASE_URL` de `.env.local`: los e2e ejecutaban migraciones y consultas contra la base de Neon en lugar de usar el `FakePool`. | Resuelto con `DATABASE_ORM=false` y `backend/test/setup-env.ts` — issue abierto y cerrado. Histórico: luego se retiró el `FakePool` (ver ADR-005) |
| Defecto 6 | #76 | El rol `staff` recibía 403 al validar entradas, catering y estacionamientos en puerta, porque los guards y servicios restrictaban esas acciones a `admin`/`organizer`. | Resuelto ampliando `@Roles` y `hasRole` a `staff` — issue abierto y cerrado |

## Pendientes

- Ampliar la cobertura de Vitest hacia vistas complejas (`CalendarioView`, `CateringView`, `EstacionamientosView`, `BilleteraView`, `DashboardView`).
- Corregir los errores/warnings preexistentes de ESLint en archivos de producción del backend para poder sumar `npm run lint -w backend` como paso bloqueante en CI.
