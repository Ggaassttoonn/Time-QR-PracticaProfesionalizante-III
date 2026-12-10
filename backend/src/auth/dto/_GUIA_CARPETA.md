# Guía de la carpeta `backend/src/auth/dto/` (DTOs de Autenticación)

## ¿Qué hace esta carpeta?
Contiene los **Data Transfer Objects (DTOs)** validados automáticamente por `ValidationPipe` (`class-validator` + `class-transformer`) en las rutas de `/api/auth/*`.

## Archivos dentro de esta carpeta
- **`login.dto.ts`**: Valida `email` (aplicando `trimValue` antes de comprobar formato) y `password` al iniciar sesión.
- **`register.dto.ts`**: Valida `email`, `password` (mínimo 8 caracteres) y `nombre` opcional al crear una cuenta.
- **`google-login.dto.ts`**: Recibe `credential` (ID Token) o `accessToken` enviados por el botón de Google Identity Services.
- **`forgot-password.dto.ts`**: Valida y normaliza el `email` para solicitar el enlace de recuperación de clave.
- **`reset-password.dto.ts`**: Valida el `token` de recuperación y la nueva `password` (mínimo 8 caracteres).
