# Guía de la carpeta `frontend/src/hooks/` (Custom Hooks de React)

## ¿Qué hace esta carpeta?
Separa la lógica de estado y efectos secundarios de los componentes visuales para mantener las vistas limpias.

## Archivos
- **`useAuth.js`**: Estado de sesión del usuario (login, Google login, `/api/auth/me`, logout, recordar email y errores).
- **`useTheme.js`**: Tema visual `dark` / `light` guardado en `localStorage` con transición animada.
- **`useEntradaQr.js`**: Carga eventos publicados, emite entradas y genera el código QR hacia `/entrada/:token`.
- **`useQrLogin.js`**: Inicia una sesión QR en pantalla y consulta periódicamente (polling) hasta que otro dispositivo la aprueba.
- **`useParallax.js`**: Efecto visual de movimiento suave con el cursor en tarjetas y pantallas de acceso.
