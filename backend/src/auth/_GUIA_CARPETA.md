# Guía de la carpeta `backend/src/auth/` (Autenticación, Sesiones JWT y Google OAuth)

## ¿Qué hace esta carpeta?
Gestiona todo el ciclo de autenticación del sistema bajo `/api/auth/*`: registro, inicio y cierre de sesión con cookies `httpOnly`, rotación de `refresh_token`, inicio de sesión con Google OAuth 2.0 y recuperación de contraseña.

## Archivos dentro de esta carpeta
- **`auth.module.ts`**: Configura `PassportModule` (`jwt`), importa `UsersModule` y registra controladores, servicios y repositorios de tokens.
- **`auth.controller.ts`**: Define los endpoints HTTP (`/login`, `/register`, `/logout`, `/me`, `/refresh`, `/forgot-password`, `/reset-password` y `/google/*`) y emite las cookies `httpOnly`.
- **`auth.service.ts`**: Implementa la lógica de negocio: hash y verificación de contraseñas (`bcryptjs`), firma de JWT, rotación de refresh tokens, validación con Google y reseteo de clave.
- **`jwt.strategy.ts`**: Estrategia Passport que extrae el JWT desde la cookie `token` (o header `Authorization: Bearer`) y verifica que el usuario exista y esté activo.
- **`refresh-token.repository.ts`**: Persistencia TypeORM en `refresh_tokens` para emitir, consultar y revocar sesiones.
- **`password-reset.repository.ts`**: Persistencia TypeORM en `tokens_recuperacion` para tokens temporales de recuperación de clave.
- **`dto/`**: Clases DTO con validaciones de entrada (`login`, `register`, `google-login`, `forgot-password`, `reset-password`).
- **`auth.controller.spec.ts` / `auth.service.spec.ts`**: Pruebas unitarias con Jest para controlador y servicio.
