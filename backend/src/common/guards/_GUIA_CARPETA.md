# Guía de la carpeta `backend/src/common/guards/` (Guards de Autenticación y Roles)

## ¿Qué hace esta carpeta?
Implementa los **Guards de seguridad** de NestJS que protegen los endpoints verificando sesión JWT válida y rol autorizado en el servidor.

## Archivos dentro de esta carpeta
- **`jwt-auth.guard.ts`**: Extiende `AuthGuard('jwt')` de Passport para exigir un token JWT válido (en cookie `httpOnly` o header `Bearer`) antes de ejecutar el controlador, respondiendo `401` si falta o expiró.
- **`roles.guard.ts`**: Lee los roles requeridos declarados con `@Roles(...)` y comprueba que `request.user.rol` esté incluido, lanzando `403 Forbidden` en caso contrario.
- **`roles.guard.spec.ts`**: Pruebas unitarias de `RolesGuard` para rutas públicas, protegidas y denegadas.
