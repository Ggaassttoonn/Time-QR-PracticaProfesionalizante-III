# Guía de la carpeta `backend/src/database/` (Persistencia, TypeORM y Auto-migraciones)

## ¿Qué hace esta carpeta?
Conecta toda la aplicación con **PostgreSQL 16**, registra globalmente los repositorios **TypeORM** para todas las entidades del modelo de datos y ejecuta las migraciones SQL pendientes al arrancar el servidor.

## Archivos y subcarpetas
- **`database.module.ts`**: Módulo `@Global()` que expone `DATABASE_POOL` (`pg`), configura `TypeOrmModule` con `ALL_ENTITIES` y dispara `runAutoMigrations()` en `onModuleInit()`.
- **`auto-migrate.ts`**: Lee `backend/db/migrations/*.sql`, crea la tabla de control `schema_migrations` y aplica en orden únicamente los archivos SQL nuevos.
- **`raw-rows.ts`**: Funciones auxiliares tipadas (`primeraFila`, `filaDevuelta`) para leer cláusulas `RETURNING` del `QueryBuilder` de TypeORM.
- **`entities/`**: Clases `@Entity()` de TypeORM que mapean las tablas de PostgreSQL y encapsulan comportamiento del dominio.
