# Guía de la carpeta `frontend/src/api/` (Comunicación HTTP con el Backend)

## ¿Qué hace esta carpeta?
Centraliza las peticiones HTTP hacia la API REST (`/api/*`), el manejo de cookies de sesión y la recuperación automática ante vencimiento del token de acceso.

## Archivos
- **`client.js`**: Cliente HTTP basado en `fetch` con `credentials: 'include'` (cookies `httpOnly`). Si recibe un `401`, intenta renovar la sesión vía `POST /api/auth/refresh` una única vez y reintenta la petición original; si falla, emite `AUTH_EXPIRED_EVENT` para volver al login. Expone las funciones de API de autenticación, eventos, entradas, pagos, billetera, catering, estacionamientos, usuarios, geocodificación y asistente IA.
- **`client.test.js`**: Pruebas unitarias con Vitest que verifican el almacenamiento local de la proyección del usuario, el refresh automático ante `401` y el evento de sesión expirada.
