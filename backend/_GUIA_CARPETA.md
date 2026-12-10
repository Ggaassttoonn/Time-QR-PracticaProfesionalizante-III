# Guía de la carpeta `backend/` (API REST Modular en NestJS)

## ¿Qué hace esta carpeta?
Contiene el servidor **backend** del proyecto Time QR, construido con **NestJS 11 + TypeScript + TypeORM + PostgreSQL 16**. Expone la API REST bajo `/api/*`, ejecuta las migraciones SQL automáticamente al iniciar y, en producción, sirve también el frontend compilado (`frontend/dist`).

## Subcarpetas principales
- **`src/`**: Código fuente modular de NestJS (controladores, servicios, repositorios TypeORM, DTOs, entidades, guards y configuración).
- **`db/`**: Scripts SQL de migraciones incrementales y datos semilla (`db/migrations/`).
- **`scripts/`**: Scripts auxiliares ejecutables por consola (`migrate.mjs` para migraciones manuales).
- **`test/`**: Suite de pruebas de integración / extremo a extremo (`*.e2e-spec.ts`) contra PostgreSQL real.
- **`uploads/`**: Directorio donde se almacenan las imágenes subidas para eventos y tickets.

## Archivos de configuración en la raíz de `backend/`
- **`package.json`**: Dependencias del servidor y scripts npm (`dev`, `build`, `test`, `test:e2e`, `db:migrate`, `lint`).
- **`eslint.config.mjs`**: Reglas de análisis estático (ESLint + `typescript-eslint` + Prettier).
- **`tsconfig.json` / `tsconfig.build.json` / `tsconfig.spec.json`**: Configuraciones del compilador TypeScript para desarrollo, build de producción y pruebas Jest.
- **`nest-cli.json`**: Configuración del CLI de NestJS.
