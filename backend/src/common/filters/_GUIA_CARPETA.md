# Guía de la carpeta `backend/src/common/filters/` (Filtros Globales de Excepciones)

## ¿Qué hace esta carpeta?
Contiene los filtros de excepciones (`ExceptionFilter`) registrados globalmente en `setup-app.ts` para unificar el formato de errores de toda la API REST.

## Archivos dentro de esta carpeta
- **`http-exception.filter.ts`**: Intercepta cualquier `HttpException`, `ApiError` o error inesperado y devuelve una respuesta JSON consistente de la forma `{ "error": "mensaje legible" }` con su código HTTP correspondiente.
