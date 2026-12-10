# Guía de la carpeta `backend/src/common/exceptions/` (Excepciones de Dominio)

## ¿Qué hace esta carpeta?
Define clases de error personalizadas para representar fallos controlados con código de estado HTTP.

## Archivos dentro de esta carpeta
- **`api.error.ts`**: Declara `ApiError(message, status)`, capturada por `HttpExceptionFilter` para responder con el código HTTP exacto y el cuerpo `{ "error": message }`.
