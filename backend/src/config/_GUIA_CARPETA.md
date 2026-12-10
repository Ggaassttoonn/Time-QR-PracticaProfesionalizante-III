# Guía de la carpeta `backend/src/config/` (Configuración Global del Servidor y BD)

## ¿Qué hace esta carpeta?
Centraliza la configuración global de la aplicación Express/NestJS (usada tanto por `main.ts` como por las pruebas e2e) y la creación del pool de conexión a PostgreSQL.

## Archivos dentro de esta carpeta
- **`setup-app.ts`**: Aplica el prefijo `/api`, configura CORS, `cookie-parser`, `ValidationPipe` global, `HttpExceptionFilter`, subida estática de `/uploads` y, en producción, sirve el frontend compilado (`frontend/dist`) con fallback SPA.
- **`database.ts`**: Convierte columnas `NUMERIC` de PostgreSQL a `number` en JavaScript, adapta `DATABASE_URL` cuando corre dentro de Docker Compose y construye instancias `Pool` de `pg`.
