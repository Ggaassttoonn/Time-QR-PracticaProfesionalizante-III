# Guía de la carpeta `backend/test/` (Pruebas de Integración y Extremo a Extremo)

## ¿Qué hace esta carpeta?
Contiene la suite **e2e (end-to-end)** ejecutada con **Jest + Supertest** contra una instancia real de **PostgreSQL 16** (`E2E_DATABASE_URL`, cuyo nombre debe terminar en `_test`). Levanta el `AppModule` real con la misma configuración de `setup-app.ts` usada en producción (`npm run test:e2e -w backend`).

## Archivos y subcarpetas
- **`jest-e2e.json`**: Configuración de Jest para las suites `*.e2e-spec.ts`.
- **`setup-env.ts`**: Se ejecuta antes de cargar NestJS; apunta `DATABASE_URL` a la base local de pruebas y evita tocar `.env.local` o producción.
- **`support/`**: Helpers para levantar la app de pruebas (`test-app.ts`) y gestionar datos/tablas en PostgreSQL (`real-db.ts`).
- **`app.e2e-spec.ts`**: Pruebas de salud (`GET /api/time`) y manejo uniforme de rutas `404`.
- **`auth.e2e-spec.ts`**: Registro, login, cookies `httpOnly`, refresh rotatorio, `/me` y logout.
- **`recuperacion.e2e-spec.ts`**: Recuperación y reseteo de contraseña y subida de archivos.
- **`usuarios.e2e-spec.ts`**: Listado de usuarios y cambio de roles por `admin`.
- **`eventos.e2e-spec.ts`**: CRUD de eventos, estados (`borrador`, `publicado`, `cancelado`), visibilidad e imágenes.
- **`entradas.e2e-spec.ts`**: Emisión respetando aforo, consulta pública, validación idempotente en puerta y expiración.
- **`catering.e2e-spec.ts`**: Gestión del menú por evento, catálogo maestro y permisos por propietario.
- **`estacionamientos.e2e-spec.ts`**: Playas, filtros, cupos e ingreso/egreso por QR.
- **`billetera.e2e-spec.ts`**: Consulta unificada de entradas y servicios pagados del usuario.
- **`qr.e2e-spec.ts`**: Generación de imágenes QR y lector unificado en puerta.
- **`qr-login.e2e-spec.ts`**: Flujo completo de inicio de sesión escaneando QR.
- **`migraciones.e2e-spec.ts` / `migraciones-base-existente.e2e-spec.ts`**: Idempotencia y recuperación de esquema con `runAutoMigrations`.
