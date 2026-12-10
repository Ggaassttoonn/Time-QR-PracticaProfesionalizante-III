# Guía de la carpeta `backend/db/migrations/` (Migraciones y Semillas SQL)

## ¿Qué hace esta carpeta?
Reúne los **scripts SQL numerados** (`001_...` en adelante) que crean y evolucionan de manera incremental e idempotente el esquema de **PostgreSQL 16**, además de cargar los usuarios de prueba iniciales.

## Archivos principales
- **`001_schema.sql`**: Esquema base inicial. Habilita `pgcrypto`, define los tipos `ENUM` (`rol`, `evento_estado`, `entrada_status`, `acceso_resultado`) y crea las tablas troncales (`usuarios`, `eventos`, `entradas`, `accesos`, `sesiones_qr`, `tokens_recuperacion`).
- **`002_seed.sql`**: Seeder principal con los 4 usuarios de demostración (`admin@timeqr.app`, `organizer@timeqr.app`, `staff@timeqr.app`, `participant@timeqr.app`) usando `ON CONFLICT (email) DO NOTHING`.
- **`003_*.sql` en adelante**: Migraciones evolutivas que incorporan `refresh_tokens`, `catering`, `estacionamientos`, `pagos` (Mercado Pago), `webhook_notificaciones`, índices y columnas adicionales. Todas usan `IF NOT EXISTS` o bloques `DO $$` condicionales para poder re-ejecutarse de forma segura.

## ¿Quién ejecuta estos archivos?
- **`backend/src/database/auto-migrate.ts`**: Los aplica automáticamente al arrancar NestJS y registra cada archivo ejecutado en la tabla `schema_migrations`.
- **`backend/scripts/migrate.mjs`**: Permite correrlos manualmente con `npm run db:migrate -w backend`.
- **Docker (`docker-compose.yml`)**: Monta esta carpeta en `/docker-entrypoint-initdb.d` al inicializar el contenedor `time-qr-db`.
