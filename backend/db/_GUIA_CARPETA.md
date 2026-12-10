# Guía de la carpeta `backend/db/` (Base de Datos, Migraciones y Seeders)

## ¿Qué hace esta carpeta?
Almacena todos los scripts SQL que construyen y actualizan la base de datos **PostgreSQL 16** del sistema.

## Contenido de `migrations/`
- **`001_schema.sql`**: Migración inicial. Crea tipos `ENUM` (`rol`, `evento_estado`, `entrada_status`, etc.) y las tablas base del modelo de datos.
- **`002_seed.sql`** *(Seeder principal)*: Inserta los 4 usuarios de prueba por rol (`admin@timeqr.app`, `organizer@timeqr.app`, `staff@timeqr.app`, `participant@timeqr.app`) con `ON CONFLICT DO NOTHING`.
- **`003_...` en adelante**: Evolución incremental del esquema (eventos, pagos, refresh tokens, catering, estacionamientos, tarjetas, etc.).

## ¿Cómo se ejecutan?
1. **Automáticamente al arrancar el backend**: `backend/src/database/auto-migrate.ts` registra cada archivo aplicado en la tabla `schema_migrations` y corre solo los nuevos.
2. **Manualmente por consola**: `npm run db:migrate -w backend` o `npm run db:seed -w backend` (ejecuta `backend/scripts/migrate.mjs`).
