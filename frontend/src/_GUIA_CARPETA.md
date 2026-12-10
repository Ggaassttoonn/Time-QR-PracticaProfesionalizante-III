# Guía de la carpeta `frontend/src/` (Aplicación React + Vite)

## ¿Qué hace esta carpeta?
Contiene toda la interfaz de usuario (SPA en **React 19 + Vite**) que consume la API del backend a través de `/api`.

## Archivos principales
- **`main.jsx`**: Punto de entrada que monta `<App />` en `#root` y registra el Service Worker (PWA).
- **`routes.js`**: **Rutas del frontend**. Traduce la URL del navegador (`/dashboard`, `/billetera`, `/catering`, `/estacionamientos`, `/calendario`, `/usuarios`, `/entrada/:token`, `/qr-login/:id`, `/checkout/*`) al nombre de la vista.
- **`App.jsx`**: Controlador principal de la interfaz. Maneja sesión, tema claro/oscuro, expiración de token y decide qué vista renderizar.

## Subcarpetas
- **`api/`**: `client.js` centraliza todas las llamadas `fetch` al backend, cookies `httpOnly` y refresh automático ante `401`.
- **`components/`**: Todas las pantallas (`*View.jsx`), botones de navegación (`AdminNav.jsx`), modales (`*Modal.jsx`) y hojas de estilo (`styles/`).
- **`hooks/`**: Lógica reutilizable de estado en React (`useAuth`, `useTheme`, `useEntradaQr`, `useQrLogin`, `useParallax`).
- **`utils/`**: Funciones auxiliares (mapas, imágenes/videos, mensajes de error OAuth).
