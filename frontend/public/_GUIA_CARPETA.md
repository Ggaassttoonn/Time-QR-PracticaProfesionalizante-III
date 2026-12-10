# Guía de la carpeta `frontend/public/` (Archivos Estáticos y PWA)

## ¿Qué hace esta carpeta?
Aloja los recursos estáticos que Vite copia sin transformar a la raíz pública (`/`) del servidor de desarrollo y de `frontend/dist`.

## Archivos y subcarpetas
- **`manifest.webmanifest`**: Manifiesto Web App (PWA) con nombre, colores de tema, orientación, íconos instalables y atajos rápidos.
- **`sw.js`**: Service Worker de la PWA; precachea el shell offline (`index.html`, íconos y manifiesto) y sirve assets estáticos sin interceptar ni cachear peticiones `/api/*`.
- **`favicon.svg` / `favicon-32.png`**: Íconos de pestaña del navegador.
- **`pwa/`**: Íconos PNG para instalación en Android, iOS y escritorio (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`).
- **`catering/`**: Ilustraciones SVG de referencia por categoría de menú (`platos.svg`, `postres.svg`, `bebidas.svg`, `entradas.svg`, `transporte.svg`, `otro.svg`).
- **`Diseños/`**: Fotografías y piezas gráficas de respaldo utilizadas por el carrusel y las tarjetas cuando un evento no posee imagen propia.
