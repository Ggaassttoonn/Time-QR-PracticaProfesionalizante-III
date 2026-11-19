# Registro de decisiones de arquitectura (ADR)

> Time QR — Registro de decisiones técnicas y arquitectónicas significativas (Sprints 1–6).
> Cada ADR documenta el contexto, la decisión tomada, las alternativas evaluadas y las consecuencias reales en el repositorio.

---

## ADR-001 · Organización del monorepo (npm workspaces)

- **Contexto:** el proyecto necesita un frontend SPA y un backend API REST versionados juntos, con scripts compartidos para desarrollo local, testing, build y despliegue en un solo repositorio.
- **Decisión:** monorepo con **npm workspaces** (`package.json` raíz con `workspaces: ["frontend", "backend"]`), `concurrently` para levantar ambos servidores con `npm run dev` y proxy de Vite (`/api` → `http://localhost:3000`).
- **Alternativas consideradas:** repositorios separados para frontend y backend (duplica configuración de CI y complica la entrega única); servidor monolítico con vistas acopladas (limita el desacople SPA).
- **Consecuencia:** un único `npm install` y `npm test` en la raíz, y build unificado para Docker.

---

## ADR-002 · Persistencia PostgreSQL con TypeORM (acceso a datos) y SQL crudo solo para migraciones

- **Contexto:** el dominio exige integridad referencial estricta, control de aforo y cupos bajo concurrencia (entradas y estacionamientos), auditoría de accesos y migraciones reproducibles. Al iniciar el Sprint 3 se eligió un camino poco convencional: **NestJS con consultas SQL parametrizadas a mano sobre `pg` (`Pool`)** y migraciones SQL planas en `backend/db/migrations/`, en lugar de delegar toda la persistencia a un ORM desde el día 1.
- **Por qué se tomó ese camino (justificación del SQL manual sobre `pg`):**
  1. **Control exacto de concurrencia y locks:** operaciones críticas como emitir una entrada (`entradas.repository.ts`) o registrar ingreso/egreso de estacionamiento requieren transacciones explícitas (`BEGIN` / `COMMIT` / `ROLLBACK`), bloqueo pesimista `SELECT ... FOR UPDATE` y restricciones `CHECK` en PostgreSQL (código `23514`) sin depender de abstracciones opacas del ORM.
  2. **Transparencia y cero consultas N+1 ocultas:** cada repositorio (`*.repository.ts`) ejecuta SQL explícito con parámetros posicionales (`$1`, `$2`, ...) y `RETURNING *`, evitando hidrataciones innecesarias o joins implícitos costosos en endpoints de métricas y listados.
  3. **Testabilidad e2e sin base de datos externa:** al concentrar todo el acceso a datos en el token `DATABASE_POOL` (`pg.Pool`), las pruebas de integración/e2e pueden apuntar a una base PostgreSQL local de pruebas (`E2E_DATABASE_URL`, ver ADR-005).
  4. **Migraciones deterministas:** los archivos SQL en `backend/db/migrations/` corren tanto con `npm run db:migrate -w backend`, como al iniciar `DatabaseModule` (`runAutoMigrations`) y al inicializar el contenedor `db` en `/docker-entrypoint-initdb.d`.
- **Evolución posterior (incorporación de TypeORM):** en sprints posteriores se sumó `@nestjs/typeorm` (`ALL_ENTITIES` en `backend/src/database/entities/`) para modelar las entidades del dominio con sus relaciones (`@ManyToOne`, `@OneToMany`, `@JoinColumn`) y métodos de dominio (p. ej. `esGratuito()`), y migrando los repositorios a TypeORM (`Repository`, `QueryBuilder`, `DataSource.transaction`). `DATABASE_POOL` queda solo para las migraciones SQL.
- **Alternativas consideradas:** almacenamiento en memoria `_store.ts` (descartado en S3 por no persistir entre reinicios); Prisma o TypeORM exclusivo con `synchronize: true` (descartado por menor control sobre `FOR UPDATE`, `CHECK` constraints y control del SQL emitido).
- **Consecuencia:** mayor verbosidad en los repositorios SQL y necesidad de una base PostgreSQL local para correr los e2e, a cambio de probar el SQL real.

---

## ADR-003 · Autenticación JWT en cookies `httpOnly` + roles como enum

- **Contexto:** la sesión requiere protección frente a XSS (evitando `localStorage` y exposición de tokens en URL o body JSON) y autorización por rol en servidor (RNF-01, RF-07).
- **Decisión:** JWT firmado (`token` + `refresh_token` rotatorio) entregado mediante cookies `httpOnly` (`SameSite=Lax`). El rol es un enum en la tabla `usuarios` (`admin` | `organizer` | `staff` | `participant`), validado en NestJS con `JwtAuthGuard` + `RolesGuard` y el decorador `@Roles(...)`.
- **Alternativas consideradas:** guardar tokens en `localStorage` con header `Authorization: Bearer` (descartado por riesgo XSS); tabla separada `roles` con M:N (sobre-diseño para 4 roles fijos sin atributos propios).
- **Consecuencia:** el frontend consulta `/api/auth/me` con `credentials: 'include'` y `apiRequest` maneja la renovación automática ante `401` emitiendo `AUTH_EXPIRED_EVENT` si el refresh falla.

---

## ADR-004 · Token de entrada = UUID v4 en la URL

- **Contexto:** el QR de entrada debe ser único, no predecible y consultable públicamente sin iniciar sesión (RF-14, RF-16, RNF-02), mientras que su validación/consumo debe requerir autenticación y rol (`staff`, `organizer` o `admin`).
- **Decisión:** `entradas.token` es UUID v4; el QR codifica `{origin}/entrada/{token}`. `GET /api/entrada/:token` es público y `POST /api/entrada/:token/usar` exige JWT + rol autorizado, con comportamiento idempotente.
- **Alternativas consideradas:** JWT embebido en el QR (más largo, difícil de revocar o expirar manualmente); IDs numéricos secuenciales (predecibles y enumerables).
- **Consecuencia:** QR compacto y fácil de escanear incluso en pantallas pequeñas, con estado siempre consultado en tiempo real contra PostgreSQL.

---

## ADR-005 · Estrategia de pruebas e2e contra PostgreSQL real (reemplaza la versión con `FakePool`)

- **Contexto:** ejecutar pruebas e2e contra una instancia real de PostgreSQL (local o Neon) acopla el CI a credenciales externas, introduce latencia y arriesga contaminar datos reales si existe un `.env.local` configurado.
- **Decisión:**
  - En backend e2e (`backend/test/`), `setup-env.ts` fija `DATABASE_URL` a la base de pruebas local (`E2E_DATABASE_URL`, validada por `real-db.ts`) y levanta el `AppModule` real con la configuracion compartida de `setup-app.ts`. Las suites corren en serie (`--runInBand`). Para correrlas: `docker run -d --name timeqr-verify -e POSTGRES_PASSWORD=verify -p 55432:5432 postgres:16-alpine`, crear la base `timeqr_test` y ejecutar `E2E_DATABASE_URL=postgres://postgres:verify@localhost:55432/timeqr_test npm run test:e2e -w backend`. En CI, la job de backend levanta un servicio `postgres:16`.
  - En frontend, `Vitest` + `@testing-library/react` + `jsdom` (`frontend/vitest.config.js`) prueba utilidades, cliente HTTP, hooks y vistas críticas mockeando `/api/*` y canvas QR.
- **Alternativas consideradas:** levantar PostgreSQL en Docker para cada corrida de tests (más lento y complejo en entornos locales Windows); mockear servicios enteros en e2e (pierde cobertura de `ValidationPipe`, guards, routing y SQL).
- **Consecuencia:** 451 pruebas en backend (214 unitarias + 237 e2e) y 32 en frontend se ejecutan en segundos sin red ni BD externa.

---

## ADR-006 · Pipeline de Integración Continua con GitHub Actions

- **Contexto:** sin validación automática en cada push o pull request, los errores de compilación, lint o regresiones en contratos HTTP pasaban inadvertidos hasta etapas tardías.
- **Decisión:** configurar `.github/workflows/ci.yml` con disparo en `push` y `pull_request` sobre `main` y `master`, dividido en dos jobs paralelos sobre `ubuntu-latest` (Node 22):
  - `backend`: `npm install` → `npm test -w backend` → `npm run test:e2e -w backend` → `npm run build -w backend`.
  - `frontend`: `npm install` → `npm test -w frontend` → `npm run lint -w frontend` (`oxlint`) → `npm run build -w frontend`.
- **Alternativas consideradas:** usar `npm ci` (descartado porque un bug conocido de npm omite bindings nativos opcionales de Linux para `rolldown`, `oxlint` y `lightningcss` cuando el `package-lock.json` se generó en Windows); correr CI solo manualmente antes de entregar (pierde feedback continuo).
- **Consecuencia:** cada cambio queda verificado automáticamente antes de integrarse a `main`.

---

## ADR-007 · Empaquetado y despliegue unificado con Docker y Docker Compose

- **Contexto:** el sistema debe levantarse con un único comando en el servidor del curso o máquina de evaluación, incluyendo base de datos PostgreSQL 16, backend NestJS y frontend compilado.
- **Decisión:** `Dockerfile` sobre `node:20-alpine` compilando frontend y backend e instalando dependencias de producción (`npm ci --omit=dev`), junto a `docker-compose.yml` con dos servicios: `db` (`postgres:16-alpine` con migraciones montadas en `/docker-entrypoint-initdb.d`) y `backend` (NestJS sirviendo la API bajo `/api` y los assets estáticos de `frontend/dist` en el puerto configurado `APP_PORT:3000`).
- **Alternativas consideradas:** contenedor separado con Nginx para el frontend (añade otro servicio y configuración de proxy innecesaria para el alcance del proyecto); instalación manual de Node + Postgres en el host (propensa a diferencias de versión).
- **Consecuencia:** un único `docker-compose up -d --build` deja la aplicación completa operativa con persistencia en volúmenes (`time-qr-postgres` y `time-qr-uploads`).

---

## ADR-008 · Frontend React 19 + Vite 8 con CSS propio y sistema de temas (`useTheme`)

- **Contexto:** se necesitaba una interfaz ágil para 9+ pantallas (incluyendo escáner QR, calendario, billetera, mapas y panel de métricas) con soporte de tema claro/oscuro y sin sobrecarga de bundle.
- **Decisión:** React 19 + Vite 8 en JavaScript (JSX), estilos propios en `frontend/src/components/styles/` (`god.css`) y hook `useTheme` que persiste la preferencia en `localStorage` y aplica el atributo `data-theme` sobre `<html>`. Para capacidades puntuales se integraron librerías enfocadas: `qrcode`, `jsqr`, `leaflet`, `gsap` y `lenis`.
- **Alternativas consideradas:** adoptar Tailwind CSS o una librería de componentes pesada como Material UI (aumenta la curva de personalización visual para el diseño glass/temas y agrega dependencias innecesarias).
- **Consecuencia:** control total sobre variables CSS de tema claro/oscuro y bundle liviano, a costa de mantener estilos propios por vista.

---

## ADR-009 · Autenticación extendida: refresh rotatorio, QR-login y Google OAuth 2.0

- **Contexto:** además del login tradicional por email/contraseña (RF-02), el proyecto requería acceso rápido desde escritorio aprobando con el celular (RF-06) y login federado para reducir fricción de registro.
- **Decisión:**
  - **Refresh token rotatorio:** renovación transparente en `frontend/src/api/client.js` ante respuestas `401`.
  - **QR-login persistente (`QrLoginModule`):** sesión temporal en PostgreSQL vinculada a un usuario real mediante `auth_token` de un solo uso y TTL acotado (`QrApproveView`).
  - **Google OAuth 2.0:** flujo opcional configurable por variables de entorno (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`), retornando al frontend con cookie `httpOnly` o `?google_error=` si falla.
- **Alternativas consideradas:** mantener QR-login solo en memoria (no funciona con múltiples instancias o reinicios); exigir siempre registro manual (mayor fricción para participantes).
- **Consecuencia:** múltiples vías de acceso unificadas bajo el mismo esquema de cookies `httpOnly` y roles.

---

## ADR-010 · Extensión del dominio: Pagos (Mercado Pago + webhook HMAC), Billetera y QR unificado

- **Contexto:** al evolucionar el producto más allá del MVP gratuito inicial, surgieron eventos pagos, compra de servicios adicionales y la necesidad de que el participante reúna todos sus códigos en un solo lugar y el staff escanee con un único lector.
- **Decisión:**
  - **`PagosModule` + `CheckoutResultView`:** integración con Mercado Pago (`MP_MODE=sandbox` por defecto) y verificación de firma HMAC (`x-signature`) en webhooks antes de acreditar entradas o servicios.
  - **`BilleteraModule` + `BilleteraView`:** vista unificada de entradas y servicios adquiridos por el usuario autenticado con sus respectivos QR.
  - **`QrModule`:** endpoint unificado de escaneo y verificación que distingue por prefijo/tipo entre entrada de evento, ticket de catering y pase de estacionamiento.
- **Alternativas consideradas:** mantener endpoints de validación separados en frontend para cada tipo de QR (obliga al staff en puerta a cambiar de pantalla según lo que muestre el asistente).
- **Consecuencia:** el controlador de acceso usa un flujo único de escaneo, mientras la lógica de negocio y cupos queda encapsulada en cada módulo.

---

## ADR-011 · Módulos complementarios de eventos: Catering, Estacionamientos, Calendario, Geo y AI

- **Contexto:** durante los Sprints 4–6 el alcance real del sistema se amplió para cubrir servicios operativos completos de un evento.
- **Decisión:** implementar módulos independientes en NestJS (`CateringModule`, `EstacionamientosModule`, `StatsModule`, `GeoModule`, `AiModule`) y sus vistas/componentes correspondientes en frontend (`CateringView`, `EstacionamientosView`, `CalendarioView`, `MapModal`), manteniendo cada dominio desacoplado por módulo y controlado por flags de evento (`tiene_catering`, `tiene_estacionamiento`) y permisos por rol/propiedad.
- **Alternativas consideradas:** sobrecargar `EventosModule` con lógica de catering, estacionamientos y estadísticas (violaría cohesión modular y dificultaría el testing unitario).
- **Consecuencia:** arquitectura modular limpia (14 módulos en `AppModule`), con tests unitarios y e2e propios para cada módulo crítico.

---

## ADR-012 · Gestión de configuración y trazabilidad de incidencias en GitHub

- **Contexto:** en la devolución de Testing e Ingeniería de Software II se señaló la falta de cierre del circuito de gestión de configuración (tracking formal de defectos en GitHub Issues y plantillas estandarizadas).
- **Decisión:**
  - Registrar y cerrar cada defecto detectado por las pruebas como **GitHub Issue** referenciado en `docs/pruebas.md` y `docs/backlog.md` (Issues `#71` a `#77`, todos cerrados).
  - Incorporar plantillas en `.github/ISSUE_TEMPLATE/` (`bug_report.md`, `user_story.md`) y `.github/pull_request_template.md`.
  - Mantener secretos fuera del repositorio mediante `.env.example` y documentar el circuito completo en `docs/gestion-configuracion.md` y `docs/definicion-de-terminado.md`.
- **Alternativas consideradas:** registrar bugs únicamente en una tabla markdown local (se desincroniza del código y no deja trazabilidad de commits/PRs).
- **Consecuencia:** trazabilidad completa entre historia/defecto → issue → commit/PR → corrida de CI → documentación.

## ADR-013 · Referencia polimórfica en pagos y token del QR-login fuera de la URL de consulta

- **Contexto:** en la devolución de Programación III se señaló que `pagos.referencia_id` no tiene clave foránea ni índice, y que el token del QR-login viaja en la URL.
- **Decisión 1: `pagos.referencia_id` es texto sin FK a propósito.** Un pago apunta a distintos tipos de ítem según `concepto`: un evento (UUID), un catálogo de catering o estacionamiento (UUID) o un lote de estacionamiento (`lugar-z9`, que no es UUID). Una FK no puede cubrir esos destinos, así que la integridad se garantiza en la capa de servicios: el `referencia_id` se toma de un evento o de un catálogo ya validado (`pagos.service.ts`) y la billetera ignora los valores que no son UUID válidos (`isUuid`). No se agrega índice porque ninguna consulta filtra por `referencia_id`; las búsquedas se hacen por `pagos.id`, `usuario_id` y `evento_id`, que sí están indexados.
- **Decisión 2: el token del QR-login viaja en el fragmento (`#token=`) del link de aprobación.** El QR codifica `.../api/qr-login/:id/approve#token=...`. El navegador no envía el fragmento al servidor, así que el token no queda en logs, en el header `Referer` ni en la query string. `GET .../approve` solo sirve una página que lee el token del hash, borra el fragmento del historial y aprueba con `POST` (token en el body, JWT del aprobador por cookie o Bearer). Las protecciones restantes son: vence a los 2 minutos (`TTL_MINUTES`), la sesión se aprueba una sola vez (`status = 'pending'` en una consulta atómica), y el JWT de la sesión nunca va en la URL: la PC lo recibe por cookie httpOnly. El estado y la imagen del QR se consultan con el header `x-qr-login-token`.
- **Compatibilidad:** `qr.service.ts` acepta `#token=` y `?token=` al escanear, por si algún QR de la versión anterior sigue en circulación. Los QR viven 2 minutos, así que no hay migración de datos.
- **Alternativas consideradas:** agregar un índice sobre `referencia_id` (descartado: sin consultas que lo usen, solo costo de escritura); dejar el token en la query string (descartado: queda en logs del servidor y en el historial).
- **Consecuencia:** cualquier cambio en el uso de `referencia_id` en un filtro o JOIN debe volver a evaluar este ADR y agregar índice o FK según corresponda.

## ADR-014 · Migraciones SQL reejecutables con registro, y acceso a datos solo por TypeORM

- **Contexto:** en la devolución de Programación III se señaló el uso de un ORM; en la revisión posterior se encontró que el runner de migraciones marcaba como aplicadas, sin ejecutarlas, las migraciones de una base sin registro (`schema_migrations`). Eso dejó columnas faltantes en una base de desarrollo y, por error, en la base de producción (ver el incidente de la sesión de migraciones, commit `98402ff`).
- **Decisión 1: el runner ejecuta todas las migraciones pendientes.** `backend/src/database/auto-migrate.ts` registra cada archivo en `schema_migrations` después de ejecutarlo. Si la tabla no existe, ejecuta todos los archivos. Esto es seguro porque todas las migraciones son reejecutables: usan `IF NOT EXISTS`, guardas `WHERE NOT EXISTS` / `ON CONFLICT` en los seeds, y bloques `DO` condicionales. La prueba `migraciones-base-existente.e2e-spec.ts` cubre el caso de una base desactualizada sin registro.
- **Decisión 2: el acceso a datos de la aplicación es solo TypeORM.** No hay SQL crudo fuera de `auto-migrate.ts`. Las consultas se hacen con `Repository`, `QueryBuilder` y `DataSource.transaction`, con locking pesimista (`FOR UPDATE`) donde hace falta.
- **Decisión 3: la migración 099 quedó como no-op.** Agregaba `fk_pagos_evento` (`ON DELETE SET NULL`) e `idx_pagos_evento_id`, duplicando la FK `pagos_evento_id_fkey` (`ON DELETE RESTRICT`, migración 010) y el índice `idx_pagos_evento` (migración 010). Ahora las bases nuevas no tienen objetos duplicados. Las bases que la ejecutaron antes conservan esos objetos y deben corregirse a mano.
- **Consecuencia:** una migración nueva debe ser reejecutable. Si no puede serlo, hay que documentarlo en su encabezado y revisar este ADR.
