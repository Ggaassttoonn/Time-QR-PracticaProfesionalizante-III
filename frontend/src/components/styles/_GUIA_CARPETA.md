# Guía de la carpeta `frontend/src/components/styles/` (Hojas de Estilo CSS)

## ¿Qué hace esta carpeta?
Organiza los estilos visuales de cada pantalla, modal y efecto interactivo apoyándose en las variables de tema definidas en `src/index.css`.

## Archivos
- **`shared.css`**: Estilos reutilizables entre vistas (logotipo `.brand`, botones primarios/secundarios y contenedor de QR).
- **`login.css`**: Diseño de la tarjeta de autenticación (inicio de sesión, registro, recupero de clave, botón de Google y acceso por QR).
- **`dashboard.css`**: Hoja principal del panel (`/dashboard`), barra de navegación, catálogo de eventos, calendario, gestión de servicios, tablas y formularios.
- **`bento.css`**: Grilla modular Bento para métricas animadas, tarjeta destacada de QR, estados skeleton y accesos rápidos.
- **`wallet.css`**: Estilos de la vista Mis Tickets (`/billetera`), tarjetas de entradas/servicios activos e historial.
- **`entrance.css`**: Estilos de la pantalla de exhibición y validación de entrada individual (`/entrada/:token`).
- **`repeating.css`**: Estilos de la grilla y panel de vista previa con transición animada de imágenes (*Shane Weber effect* con GSAP).
- **`modal-bass.css`**: Estilos de ventana modal para previsualización de tickets con estética tipo entrada impresa.
- **`premium.css`**: Efectos de *glassmorphism*, resplandor (*glow*) en códigos QR, confeti y micro-interacciones.
- **`god.css`**: Efectos de parallax 3D, paleta de comandos, transiciones suaves de tema (*View Transitions*) y ajustes para modo claro (`[data-theme="light"]`).
