# Guía de la carpeta `backend/src/common/decorators/` (Decoradores Personalizados)

## ¿Qué hace esta carpeta?
Provee decoradores de NestJS para simplificar la lectura del usuario autenticado y la declaración de permisos por rol en los controladores.

## Archivos dentro de esta carpeta
- **`current-user.decorator.ts`**: Define `@CurrentUser()`, que extrae `request.user` (cargado por `JwtStrategy`) o un campo puntual del usuario en los parámetros de un endpoint.
- **`roles.decorator.ts`**: Define `@Roles(...roles)` y la clave `ROLES_KEY`, adjuntando a cada ruta los roles autorizados (`admin`, `organizer`, `staff`, `participant`) que luego evalúa `RolesGuard`.
