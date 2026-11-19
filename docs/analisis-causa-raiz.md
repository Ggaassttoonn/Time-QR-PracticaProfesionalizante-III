# Análisis de Causa Raíz (RCA)

> Time QR — Análisis de causas raíz sobre defectos técnicos relevantes y desvíos de proceso detectados en los Sprints 3–6.

Se aplica la técnica de los **5 Porqués** junto con acciones correctivas y preventivas para evitar recurrencia.

---

## 1. RCA de Proceso: Desfasaje entre el código (S4–S6) y `docs/backlog.md` + ausencia inicial de CI/Issues

### Problema observado
El código implementó funcionalidades completas de los Sprints 4, 5 y 6 (Docker, temas, calendario, pagos/billetera, catering, estacionamiento), pero `docs/backlog.md` permaneció congelado en "Sprint 3 — en curso", sin CI ni GitHub Issues para defectos hasta el cierre de S6.

### Análisis (5 Porqués)
1. **¿Por qué `docs/backlog.md` quedó desactualizado y no había CI ni Issues?**  
   Porque todo el esfuerzo de los Sprints 4–6 se concentró en programar nuevas funcionalidades y resolver entregas técnicas, dejando la actualización documental y de gestión para "el final".
2. **¿Por qué se dejó la gestión documental y de configuración para el final?**  
   Porque en modalidad individual se priorizó la velocidad de implementación directa sobre `main` sin compuertas automáticas entre sprints.
3. **¿Por qué no existía una compuerta que frenara el cierre de un sprint sin actualizar docs ni correr CI?**  
   Porque no estaba formalizada ni aplicada una **Definición de Terminado (DoD)** por historia y por sprint, ni había un workflow de GitHub Actions que validara cada push/PR.
4. **¿Por qué no se detectó el desvío al terminar el Sprint 4 o el Sprint 5?**  
   Porque no se realizaron retrospectivas formales al cierre de cada sprint; el seguimiento se apoyó solo en Dailies orientadas al avance del código.
5. **Causa raíz:**  
   Ausencia de una Definición de Terminado (DoD) vinculante y de automatización de verificación (CI + plantillas de Issues/PR) integrada al flujo diario de desarrollo.

### Acciones correctivas y preventivas
- **Correctiva:** actualización integral de `docs/backlog.md`, `docs/sprint-3.md`, `docs/decisiones.md` (12 ADRs), creación de `.github/workflows/ci.yml` y apertura/cierre de Issues `#71`–`#76`.
- **Preventiva:** institucionalización de `docs/definicion-de-terminado.md`, plantillas `.github/ISSUE_TEMPLATE/` y `.github/pull_request_template.md`, y `docs/gestion-configuracion.md`.

---

## 2. RCA Técnico A: `Defecto 5` (Issue `#75`) — Pruebas e2e ejecutando contra base de datos real en lugar de `FakePool`

> **Nota de seguimiento:** esta RCA describe el incidente y su corrección en ese momento (`DATABASE_ORM=false`). Después, el `FakePool` fue retirado y las e2e corren contra PostgreSQL 16 real con `E2E_DATABASE_URL` (ver ADR-005 en `decisiones.md`). El análisis de causa raíz sigue vigente.

### Problema observado
Al incorporar TypeORM en `DatabaseModule`, la suite de pruebas e2e (`npm run test:e2e -w backend`) comenzó a inicializar un `DataSource` real usando `DATABASE_URL` de `.env.local`, ejecutando migraciones y consultas contra la base remota (Neon) en lugar de usar `FakePool`.

### Análisis (5 Porqués)
1. **¿Por qué los tests e2e consultaban la base real?**  
   Porque `DatabaseModule.register()` registraba incondicionalmente `TypeOrmModule.forRootAsync(...)` y ejecutaba `runAutoMigrations` en `onModuleInit()`.
2. **¿Por qué la sobrescritura de `DATABASE_POOL` con `FakePool` en los tests no lo impidió?**  
   Porque TypeORM creaba su propio pool interno a partir de `DATABASE_URL` de `.env.local`, independiente del provider `DATABASE_POOL`.
3. **¿Por qué los tests e2e cargaban `.env.local` con credenciales reales?**  
   Porque `ConfigModule.forRoot({ envFilePath: ['.env.local', '.env'] })` en `AppModule` lee `.env.local` si existe en el directorio de trabajo.
4. **¿Por qué no falló inmediatamente en el entorno local?**  
   Porque la base remota estaba accesible y respondía con éxito, ocultando el acoplamiento hasta que se revisó el aislamiento de la suite.
5. **Causa raíz:**  
   Falta de un interruptor explícito de entorno para desactivar la inicialización del ORM en pruebas e2e y falta de aislamiento de variables de entorno en el bootstrap de Jest e2e.

### Acciones correctivas y preventivas
- **Correctiva:** incorporación de la bandera `DATABASE_ORM=false` en `backend/test/setup-env.ts` y verificación en `DatabaseModule.register()` y `onModuleInit()` para omitir `TypeOrmModule` y `runAutoMigrations` en e2e.
- **Preventiva:** documentar explícitamente en `docs/pruebas.md` y `ADR-005` el aislamiento obligatorio de `FakePool` y ejecutar la suite e2e en CI sin variables de base de datos reales.

---

## 3. RCA Técnico B: `Defecto 6` (Issue `#76`) — Rol `staff` bloqueado con `403` al validar QR

### Problema observado
Los usuarios con rol `staff` (controladores de puerta) recibían `403 Forbidden` al intentar validar entradas, consumos de catering o ingresos/egresos de estacionamiento.

### Análisis (5 Porqués)
1. **¿Por qué `staff` recibía `403`?**  
   Porque los decoradores `@Roles(...)` en los controladores y las validaciones `hasRole(...)` en servicios restringían esos endpoints a `admin` y `organizer`.
2. **¿Por qué se restringieron solo a `admin` y `organizer`?**  
   Porque al crear los módulos nuevos (`CateringModule`, `EstacionamientosModule`) se copió la guardia de gestión de eventos (donde `staff` efectivamente no tiene permiso).
3. **¿Por qué no se detectó al implementar el módulo?**  
   Porque las pruebas iniciales verificaron el camino feliz con usuario `organizer` o `admin` y el caso negativo con `participant`, omitiendo la partición de equivalencia para el rol `staff`.
4. **Causa raíz:**  
   Omisión de la matriz completa de roles (4 roles: `admin`, `organizer`, `staff`, `participant`) en los casos de prueba iniciales de los módulos de validación en puerta.

### Acciones correctivas y preventivas
- **Correctiva:** actualización de `@Roles` y `hasRole` para habilitar a `staff` en validación de entradas, catering y estacionamientos (Issue `#76`).
- **Preventiva:** exigir en `docs/definicion-de-terminado.md` pruebas de autorización cubriendo los 4 roles definidos en `docs/roles-y-permisos.md`.

---

## 4. RCA Técnico C: `Defecto 1` (`#71`) y `Defecto 2` (`#72`) — Desvíos de contrato HTTP (201 vs 200 y `trim()` en email)

### Resumen del análisis
- **Problema:** endpoints `POST` de acción (`/login`, `/logout`, `/publicar`, `/cancelar`, `/usar`, `/expirar`) devolvían `201 Created` por defecto de NestJS en lugar de `200 OK`, y el login/registro rechazaba emails con espacios laterales (`"  user@example.com  "`) porque `class-validator` corría antes que la normalización.
- **Causa raíz:** comportamiento por defecto del framework (`@Post()` → 201 y orden de pipes de validación) no contrastado contra el contrato de `docs/diseno-api.md` hasta escribir las pruebas e2e de caja negra.
- **Acción:** agregado de `@HttpCode(200)` en rutas de acción (`#71`), `@Transform(({ value }) => value?.trim())` en DTOs (`#72`), y pruebas e2e permanentes que fijan el contrato en CI.
