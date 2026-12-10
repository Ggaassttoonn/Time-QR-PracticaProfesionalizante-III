# Guía de la carpeta `backend/src/common/` (Componentes Transversales Compartidos)

## ¿Qué hace esta carpeta?
Agrupa las piezas reutilizables por todos los módulos del backend: tipos de dominio, decoradores HTTP, guards de seguridad, filtros globales de errores, excepciones personalizadas y funciones auxiliares (`helpers`).

## Contenido
- **`domain.types.ts`**: Re-exporta en un solo punto las entidades y tipos centrales (`Usuario`, `Evento`, `Entrada`, `Rol`, estados, `JwtPayload`, etc.).
- **`decorators/`**: Decoradores `@CurrentUser()` y `@Roles(...)` para controladores NestJS.
- **`guards/`**: Guards de autenticación JWT (`JwtAuthGuard`) y autorización por rol (`RolesGuard`).
- **`filters/`**: Filtro global `HttpExceptionFilter` que estandariza las respuestas de error `{ "error": "..." }`.
- **`exceptions/`**: Excepción de dominio `ApiError` para errores HTTP tipados.
- **`helpers/`**: Utilidades puras de cookies `httpOnly`, roles, normalización de texto, UUIDs, serialización pública de usuario y resolución de URL pública.
