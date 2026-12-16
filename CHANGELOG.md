# Changelog

Todos los cambios relevantes de Time QR, ordenados por versión.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado semántico ([SemVer](https://semver.org/lang/es/)). Las versiones anteriores a `1.0.0` corresponden a los entregables académicos del proyecto.

## [1.2.0] - 2026-12-10

### Agregado

- README principal reescrito: propósito, funcionalidades por rol, arquitectura, stack, puesta en marcha, pruebas, despliegue y limitaciones.
- `docs/historia-del-proyecto.md` con la cronología completa del desarrollo, la metodología y las decisiones.
- `CHANGELOG.md` y licencia MIT.
- Guías por carpeta y encabezados explicativos en todo el repositorio.
- Carpeta `presentacion/` con la estructura del código, el discurso de exposición y las preguntas frecuentes del tribunal.

### Cambiado

- La verificación de CI del frontend ahora valida que el build genere el artefacto, en lugar de comparar `frontend/dist` byte a byte: el bundle incorpora variables públicas del entorno y no es reproducible entre máquinas.
- El repositorio de GitHub se presenta con descripción, temas, releases y milestones cerrados.

### Corregido

- Aclaración del stack real del Sprint 1 (Next.js) en la fundamentación.

## [1.1.0] - 2026-11-19

### Agregado

- Migración de pruebas e2e a PostgreSQL 16 real, con eliminación del `FakePool`.
- Cobertura e2e de billetera, pagos y migraciones.
- Suite de frontend con Vitest + Testing Library (47 pruebas).
- Pipeline de integración continua en GitHub Actions: tests unitarios y e2e, lint, build y verificación de artefactos.
- Ciclo de vida de defectos con issues `#71`–`#76`, plantillas de issue y de pull request.
- Documentación de gestión: cierre del backlog S4–S6, 14 ADR, definición de terminado, retrospectiva y análisis de causa raíz.

### Cambiado

- Migración completa del acceso a datos a TypeORM, con entidades con comportamiento y relaciones navegables.
- Resolución de consultas N+1 y claves foráneas explícitas en pagos.
- Imagen Docker de runtime reducida de 465 MB a 302 MB, en una sola capa.
- Rutas SPA `/catering` y `/estacionamientos` (incluida `/estacionamientos/<id>`) que ya no caen en el login al recargar.

### Corregido

- Lint estricto en backend y frontend, incluidos los archivos de prueba.
- TTL del QR-login y cálculo del saldo de tickets activos.
- Reglas de ocupación de estacionamientos movidas a la entidad de dominio.

### Seguridad

- Tokens del QR-login fuera del query string.
- Cookie de sesión `Secure` solo cuando el origen es HTTPS.
- Eliminación de la ruta de pruebas `/prub` y de la clave de Gemini del repositorio.

## [1.0.0] - 2026-11-15

### Agregado

- Pagos reales con Mercado Pago: preferencias de checkout, webhooks firmados con HMAC y reembolsos.
- Billetera **Mis Tickets**: tickets activos e historial, entradas gratuitas y servicios contratados.
- Inicio de sesión con Google OAuth 2.0 y refresh tokens con rotación y renovación automática.
- Catering y estacionamientos configurables por evento, con cupos, precios y QR propio.
- Vista previa de evento con pago, catering y estacionamiento.
- Asistente con IA (Gemini) y respuestas de respaldo con preguntas frecuentes locales.
- Despliegue con Docker Compose en el puerto 8087, detrás de Nginx, con migraciones automáticas y backups.
- Acceso gratuito del administrador a tickets y servicios.

### Cambiado

- Renombre de **Billetera** a **Mis Tickets** en la navegación y las vistas.
- Selector de tema claro/oscuro en calendario y tickets.
- Imágenes de eventos con soporte de video, GIF y enlaces externos.
- Service worker actualizado a la versión 7.

### Corregido

- `auto_return` de Mercado Pago enviado solo con URLs HTTPS.
- `referencia_id` de pagos migrado a `VARCHAR`.
- Pantalla negra del escáner QR por un TDZ en `App`.
- Entradas usadas ocultas en la billetera y saldo que las ignora.
- Precio de estacionamiento persistido en el backend.
- Error 500 al crear un estacionamiento por el cast del enum `estado`.
- QR de estacionamiento ausente en la billetera y checkout que omitía el pago.

### Seguridad

- Validación de webhooks y montos en modo `live`.
- Backups automáticos y secretos fuera del repositorio.

## [0.2.0] - 2026-11-02

### Agregado

- Módulo de catering y scroll del catálogo de eventos.
- Módulo de estacionamientos completo: backend, frontend y pruebas.
- Generación y lectura de códigos QR.
- Integración inicial con Mercado Pago y migraciones SQL.
- Dockerización de backend y frontend.
- Billetera digital, reembolsos, cancelación de entradas y dirección de eventos.
- Configuración de Neon como PostgreSQL gestionado.

### Cambiado

- Eventos editables por el organizador, con imagen.
- Ticket editable y mejoras generales de eventos y layout.

### Corregido

- Error que dejaba la página en negro.
- Dependencias desalineadas y errores de login por CORS.

## [0.1.0] - 2026-09-20

### Agregado

- Documentación inicial: relevamiento, fundamentación, requerimientos funcionales y no funcionales, roles y permisos.
- Modelo de datos, diseño de API, wireframes, backlog y justificación del stack.
- Dashboard con tema oscuro estilo glassmorphism y tarjetas de eventos.
- Login de prueba y acceso con QR.
- Logotipo animado, video y capturas de referencia en `Diseños/`.

### Cambiado

- Branding del login alineado con el dashboard.
- Efecto 3D de imágenes y zoom al pasar el cursor.
- Estética general y footer.

### Corregido

- Ajustes pendientes del Sprint 1 y errores del login inicial.

[1.2.0]: https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/compare/v0.2.0...v1.0.0
[0.2.0]: https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/releases/tag/v0.1.0
