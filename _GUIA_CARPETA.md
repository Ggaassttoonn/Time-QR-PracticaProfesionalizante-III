# Guía de la Raíz del Proyecto (`Time-QR-PracticaProfesionalizante-III/`)

## ¿Qué hace cada carpeta principal?
- **`backend/`**: Servidor API REST en **NestJS + TypeScript + TypeORM + PostgreSQL**. Contiene migraciones SQL, seeders, módulos de negocio y pruebas unitarias/e2e.
- **`frontend/`**: Aplicación web SPA/PWA en **React 19 + Vite**. Contiene las rutas de pantalla, vistas, botones, modales, hooks, cliente HTTP y estilos CSS.
- **`docs/`**: Documentación completa de ingeniería de software, guía visual para Word/PDF (`guia-visual-examen.html`) y mapa del proyecto (`mapa-del-proyecto.md`).
- **`.github/workflows/`**: Pipeline de integración continua (`ci.yml`) que ejecuta tests, linters y builds en GitHub Actions.
- **`.vscode/`**: Configuración del editor (`settings.json`) para mantener limpio el árbol de archivos.

## ¿Qué hace cada archivo de la raíz?
- **`package.json`**: Define el monorepo (`npm workspaces`: `frontend` y `backend`) y los scripts globales (`npm run dev`, `npm run build`, `npm test`).
- **`Dockerfile`**: Empaqueta en una sola imagen liviana de producción el backend compilado (`backend/dist`), las migraciones (`backend/db`) y el frontend estático (`frontend/dist`).
- **`docker-compose.yml`**: Levanta los contenedores `time-qr-db` (PostgreSQL 16) y `time-qr-backend` exponiendo el puerto `8087`.
- **`.env.example`**: Plantilla de variables de entorno (base de datos, JWT, Google OAuth, Mercado Pago y URLs públicas).
- **`README.md`**: Instrucciones generales de instalación, desarrollo local y configuración de Google OAuth.
