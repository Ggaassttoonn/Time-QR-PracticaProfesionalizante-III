# Guía de la carpeta `frontend/` (Workspace de Interfaz Web — React + Vite)

## ¿Qué hace esta carpeta?
Contiene el paquete `frontend` del monorepo: una Single Page Application (SPA) y Progressive Web App (PWA) construida con **React 19** y **Vite 8** que se comunica con el backend NestJS mediante `/api`.

## Archivos en la raíz de `frontend/`
- **`package.json`**: Scripts del workspace (`dev`, `build`, `lint` con `oxlint`, `test` con `vitest`) y dependencias (React, Leaflet, GSAP, `qrcode`, `jsqr`).
- **`index.html`**: Plantilla HTML raíz donde se monta React (`#root`), con metadatos PWA, fuentes e íconos.
- **`vite.config.js`**: Configuración de desarrollo y build de Vite; lee variables `.env*` desde la raíz del monorepo (`envDir: '..'`) y redirige `/api` a `http://localhost:3000`.
- **`vitest.config.js`**: Configuración del corredor de pruebas Vitest con entorno `jsdom` y `src/test/setup.js`.

## Subcarpetas
- **`public/`**: Archivos estáticos servidos directamente desde `/` (manifiesto PWA, Service Worker `sw.js`, favicons, íconos `pwa/`, SVGs de `catering/` e imágenes de respaldo `Diseños/`).
- **`src/`**: Código fuente de la aplicación React (`api/`, `assets/`, `components/`, `hooks/`, `test/` y `utils/`).
