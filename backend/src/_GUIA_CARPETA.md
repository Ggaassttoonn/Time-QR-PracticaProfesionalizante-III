# Guía de la carpeta `backend/src/` (Servidor API en NestJS)

## ¿Qué hace esta carpeta?
Contiene todo el código fuente del backend en **NestJS + TypeScript**. Expone la API REST bajo `/api/*` y en producción también sirve el frontend compilado (`frontend/dist`).

## Archivos raíz
- **`main.ts`**: Punto de arranque del servidor HTTP (puerto `3000` por defecto).
- **`app.module.ts`**: Módulo raíz donde se conectan todos los módulos del sistema.

## Patrón dentro de cada carpeta de módulo (`auth/`, `eventos/`, `entradas/`, etc.)
- **`*.module.ts`**: Declara qué controladores, servicios y repositorios pertenecen al módulo.
- **`*.controller.ts`**: Define las **rutas HTTP** (`@Get`, `@Post`, `@Patch`, `@Delete`) y recibe las peticiones.
- **`*.service.ts`**: Contiene las **reglas de negocio** y validaciones del dominio.
- **`*.repository.ts`**: Ejecuta las **consultas a PostgreSQL / TypeORM**.
- **`dto/`**: Clases con validaciones (`class-validator`) para los datos que envía el cliente.
- **`*.spec.ts`**: Pruebas unitarias automatizadas con Jest.

## Carpetas transversales
- **`config/`**: Configuración global de Express/CORS/cookies/SPA (`setup-app.ts`) y conexión a Postgres.
- **`database/`**: `DatabaseModule`, entidades TypeORM y auto-migrador SQL (`auto-migrate.ts`).
- **`common/`**: Guards de seguridad (`jwt-auth.guard.ts`, `roles.guard.ts`), decoradores (`@Roles`, `@CurrentUser`), filtros de errores y helpers.
