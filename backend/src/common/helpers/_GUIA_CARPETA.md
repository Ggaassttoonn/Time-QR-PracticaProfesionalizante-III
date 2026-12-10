# Guía de la carpeta `backend/src/common/helpers/` (Funciones Auxiliares)

## ¿Qué hace esta carpeta?
Reúne funciones puras y reutilizables de seguridad, permisos, formato de datos y construcción de URLs que evitan duplicar lógica entre módulos.

## Archivos dentro de esta carpeta
- **`cookie.helper.ts` / `cookie.helper.spec.ts`**: Genera las opciones de cookies de sesión (`httpOnly`, `sameSite: 'lax'` y `secure` según HTTPS en producción).
- **`public-origin.helper.ts` / `public-origin.helper.spec.ts`**: Determina el origen público canónico (`PUBLIC_BASE_URL`, `FRONTEND_URL` o host de la petición) para enlaces de QR, Google OAuth y retornos de checkout.
- **`roles.helper.ts` / `roles.helper.spec.ts`**: Funciones `isAdmin`, `isOrganizer`, `canManageEvent` y `hasRole` para validar permisos de negocio.
- **`text.helper.ts`**: Transformador `trimValue` usado con `@Transform` en DTOs para limpiar espacios antes de validar emails o textos.
- **`user.helper.ts`**: Función `toPublicUser` que serializa un `Usuario` sin exponer nunca `password_hash`.
- **`uuid.helper.ts`**: Función `isUuid` que verifica cadenas UUID válidas antes de consultar columnas `uuid` en PostgreSQL.
