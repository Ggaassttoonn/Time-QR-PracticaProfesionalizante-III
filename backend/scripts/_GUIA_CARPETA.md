# Guía de la carpeta `backend/scripts/` (Scripts de Consola y Mantenimiento)

## ¿Qué hace esta carpeta?
Contiene utilidades en Node.js (`.mjs`) que se ejecutan desde la terminal para tareas operativas fuera del ciclo de vida del servidor HTTP.

## Archivos dentro de esta carpeta
- **`migrate.mjs`**: Lee la variable `DATABASE_URL` desde `.env.local`, recorre en orden alfabético todos los archivos `.sql` de `backend/db/migrations/` y los aplica sobre PostgreSQL. Se invoca mediante `npm run db:migrate -w backend` o `npm run db:seed -w backend`.
