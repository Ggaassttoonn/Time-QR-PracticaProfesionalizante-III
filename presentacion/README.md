# Carpeta de Presentación y Defensa · Time QR

> **Práctica Profesionalizante III** — Material organizado para exponer, recorrer el código en vivo en VS Code y defender las decisiones técnicas ante el tribunal.

---

## Contenido de esta carpeta

| Orden | Archivo | Para qué sirve |
|---|---|---|
| **1** | [01-estructura-del-codigo.md](./01-estructura-del-codigo.md) | **Mapa visual y técnico de la arquitectura:** cómo se divide el monorepo, capas del backend (NestJS + TypeORM), capas del frontend (React + Vite PWA), diagramas de flujo y despliegue en Docker. |
| **2** | [02-discurso-exposicion.md](./02-discurso-exposicion.md) | **Guion / discurso oral listo para decir:** dividido en 7 bloques con tiempos estimados e indicaciones exactas de **qué archivo abrir en VS Code** mientras hablás. |
| **3** | [03-preguntas-frecuentes-tribunal.md](./03-preguntas-frecuentes-tribunal.md) | **Defensa técnica (Q&A):** respuestas cortas, sólidas y respaldadas por archivos reales para las preguntas típicas de examen (seguridad JWT, rol del frontend, concurrencia de aforo, doble escaneo QR, ORM y migraciones). |

---

## Resumen Ejecutivo en 30 segundos (Ficha de Bolsillo)

* **¿Qué es Time QR?** Plataforma integral web/PWA para gestión de eventos, venta/emisión de entradas digitales, servicios adicionales (catering y estacionamientos) y control de acceso mediante códigos QR en tiempo real.
* **¿Cómo está organizado el repositorio?** Es un **Monorepo con `npm workspaces`** ([package.json](../package.json)) dividido en dos paquetes desacoplados:
  * **`frontend/`**: SPA/PWA en **React 19 + Vite 8** (cámara con `jsQR`, generación QR en `<canvas>`, mapas `Leaflet`, SDK de Mercado Pago Bricks, Google Identity Services y Service Worker offline).
  * **`backend/`**: API REST modular en **NestJS 11 + TypeScript + TypeORM + PostgreSQL 16** organizada en **15 módulos** con arquitectura estricta en capas (`Controller → Guard/Pipe/DTO → Service → Repository → Entity`).
* **¿Cómo se despliega?** Con **Docker Compose** ([docker-compose.yml](../docker-compose.yml) y [Dockerfile](../Dockerfile)) en dos contenedores (`time-qr-db` con PostgreSQL 16 y `time-qr-backend` donde NestJS sirve tanto `/api/*` como el build estático `frontend/dist`), validado automáticamente en cada push por **GitHub Actions CI**.

---

## Orden de pestañas sugerido para tener abiertas en VS Code antes de empezar

1. [package.json](../package.json) *(mostrar el monorepo y los scripts unificados)*
2. [backend/src/main.ts](../backend/src/main.ts) y [backend/src/config/setup-app.ts](../backend/src/config/setup-app.ts) *(arranque del servidor, `/api`, `ValidationPipe`, cookies y estáticos)*
3. [backend/src/app.module.ts](../backend/src/app.module.ts) *(los 15 módulos del dominio)*
4. [backend/src/entradas/entradas.controller.ts](../backend/src/entradas/entradas.controller.ts) → [entradas.service.ts](../backend/src/entradas/entradas.service.ts) → [entradas.repository.ts](../backend/src/entradas/entradas.repository.ts) *(ejemplo estrella de las 3 capas + bloqueo `FOR UPDATE`)*
5. [frontend/src/App.jsx](../frontend/src/App.jsx) y [frontend/src/routes.js](../frontend/src/routes.js) *(enrutador SPA, sesión y vistas por rol)*
6. [frontend/src/api/client.js](../frontend/src/api/client.js) *(comunicación con cookies `httpOnly` y renovación silenciosa ante `401`)*
7. [frontend/src/components/BilleteraView.jsx](../frontend/src/components/BilleteraView.jsx) y [CheckoutModal.jsx](../frontend/src/components/CheckoutModal.jsx) *(escáner QR por cámara y pasarela Mercado Pago)*
8. [docker-compose.yml](../docker-compose.yml) *(cierre con infraestructura y auto-migraciones)*
