# Historia del proyecto

> Cómo se construyó Time QR entre el 8 de septiembre y el 10 de diciembre de 2026: qué se hizo en cada etapa, qué decisiones se tomaron y cómo evolucionó la forma de trabajar.

Este documento complementa el [backlog](backlog.md) y los [ADR](decisiones.md) con la dimensión temporal: el repositorio no creció de forma lineal, sino por capas. Primero se exploró la identidad visual; después se documentó el problema; luego se construyó el backend, se sumaron los módulos de negocio y, por último, se invirtió en calidad, despliegue y documentación.

## Resumen en números

| Métrica | Valor |
|---|---|
| Commits de desarrollo | 156 (8/9 – 10/12) |
| Días con actividad | 37, entre el 8/9/2026 y el 10/12/2026 |
| Sprints planificados y cerrados | 6 |
| Issues de GitHub | 50 (43 de planificación y cierre, 7 defectos) |
| Pull requests mergeados | 2 (`#48` y `#69`) |
| Decisiones de arquitectura (ADR) | 14 |
| Pruebas automatizadas | 511 (227 unitarias de backend, 47 de frontend, 237 e2e) |
| Releases | 5 (`v0.1.0` a `v1.2.0`) |

## Metodología de trabajo

### Scrum liviano, adaptado a un proyecto individual

El proyecto se organizó en seis sprints de dos semanas, documentados en [backlog.md](backlog.md) con épicas, historias de usuario, riesgos y trazabilidad entre requerimientos y sprints. Cada sprint tuvo un milestone en GitHub y cada historia o defecto se registró como issue con plantilla y etiqueta de épica.

El tablero de GitHub Projects usó cinco columnas: **Backlog → Sprint actual → En curso → En revisión → Hecho**. El cierre de cada etapa se apoyó en tres artefactos:

- una **definición de terminado** ([definicion-de-terminado.md](definicion-de-terminado.md)) con criterios por historia, sprint y entrega;
- una **retrospectiva** ([retrospectiva.md](retrospectiva.md)) con acciones concretas;
- un **análisis de causa raíz** ([analisis-causa-raiz.md](analisis-causa-raiz.md)) para los defectos relevantes, aplicando la técnica de los cinco porqués.

### Git y GitHub

`main` fue la rama base. Los cambios grandes se hicieron en ramas temáticas con pull request: `diseño` ([PR #48](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/pull/48)) para el rediseño visual y `feat/sprint6-docker-migration` ([PR #69](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/pull/69)) para el pasaje a Docker. El resto de los cambios se integró directamente sobre `main`, un patrón razonable para un desarrollo individual con iteración diaria.

### Convenciones de commit

Los mensajes evolucionaron junto con el proyecto:

| Período | Estilo predominante | Ejemplos |
|---|---|---|
| Septiembre | Informal, descriptivo | `login intento 2`, `primer dasboard`, `mejorando la estetica` |
| Octubre | Transición | `feat: modulo estacionamientos con backend, frontend y tests` |
| Noviembre | Conventional Commits con alcance | `feat(pagos): ...`, `fix(qr): ...`, `refactor(dominio): ...`, `chore(ci): ...` |
| Diciembre | Conventional Commits constante | `docs: ...` |

En números: en septiembre solo el **19 %** de los commits seguía una convención; en octubre, el **11 %**; en noviembre subió al **67 %** y en diciembre al **100 %**. En total, 75 de los 156 commits usan prefijo convencional y 37 incluyen alcance por módulo.

El cambio no fue cosmético: permitió agrupar cambios por dominio (auth, pagos, eventos, QR, CI), leer el historial como un registro de cambios y sostener releases con notas comprensibles.

## Cronología

### 1. Prototipo visual y primer dashboard — 8 al 10 de septiembre

**23 commits.** La primera etapa fue exploratoria: no había backend ni modelo de datos, solo una idea y ganas de verla en pantalla.

- `Initial commit` y primer dashboard con datos de prueba.
- Login de prueba y ajustes de botones.
- Esqueleto de `docs/` para la Entrega 1.
- Dashboard con tema oscuro estilo glassmorphism.
- Carga de referencias visuales en `Diseños/`: logotipo animado, video y capturas.
- Login con QR y GIF integrado al dashboard.
- Creación de la rama `diseño` y merge del PR #48.
- Branding del login alineado con el dashboard y zoom al pasar el cursor sobre las tarjetas.

**Hito:** [`b833323`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/b833323) — `Initial commit`.

Esta etapa dejó una identidad visual reconocible (verde neón, fondo oscuro, vidrio) que se mantuvo hasta el final.

### 2. Sprints 1 y 2: documentación y cierre de la Entrega 1 — 13 al 20 de septiembre

**11 commits.** El proyecto pasó de prototipo a propuesta formal.

- Fundamentación, requerimientos y roles del Sprint 1.
- Relevamiento de requerimientos con entrevistas simuladas.
- Retoques al dashboard y efecto 3D de imágenes.
- Dashboard de pruebas para validar la navegación.
- Ajustes pendientes del Sprint 1, estética y footer.
- Cierre del Sprint 2 y de la Entrega 1: anteproyecto, stack, instalación, modelo de datos, API e interfaz.

**Hito:** [`4a67146`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/4a67146) — cierre del Sprint 2 y la Entrega 1.

Al finalizar la etapa existía un anteproyecto completo y coherente con lo que después se implementó. Esa correspondencia entre documento y código se sostuvo durante todo el proyecto.

### 3. Sprint 3: arranque del backend — 23 al 30 de septiembre

**9 commits.** El frontend dejó de ser una maqueta.

- `empezando el back`: creación del proyecto NestJS.
- Ajustes de TypeScript 6 (`moduleResolution: node16`, `rootDir`).
- Conexión del panel de administración con el backend.
- Corrección de errores de login y CORS.
- Persistencia en PostgreSQL y mejoras para organizadores.
- Primeras pruebas automatizadas.

**Hito:** [`3b1e7bf`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/3b1e7bf) — `empezando el back`.

La deuda técnica más importante de esta etapa fue haber empezado con acceso a datos en SQL directo; se resolvió dos meses después con la migración a TypeORM.

### 4. Sprints 4 y 5: módulos de negocio — 2 al 22 de octubre

**11 commits.** Se construyeron los dominios que definen el producto.

- Módulo de catering y scroll de eventos.
- Limpieza de UI y ajuste de dependencias.
- Módulo de estacionamientos completo: backend, frontend y pruebas.
- Mejoras de backend y testeos.
- Documentación y mejoras del calendario.
- Implementación de la generación y lectura de QR.

**Hito:** [`8e8816d`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/8e8816d) — módulo de estacionamientos con backend, frontend y tests.

Esta etapa consolidó el patrón de trabajo: un módulo por vez, con su capa de datos, su API, su vista y sus pruebas. El calendario y los mapas agregaron la dimensión geográfica.

### 5. Pagos, estacionamientos y eventos editables — 25 de octubre

**6 commits.** Una jornada intensiva de integración.

- Mejoras de estacionamientos y pago de estacionamiento.
- Corrección de una pantalla negra.
- Eventos editables por organizadores, con imagen.
- Ticket editable.
- Mejoras generales de eventos.

**Hito:** [`bbd4e05`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/bbd4e05) — eventos editables para organizadores.

### 6. Cierre de entrega y despliegue — 31 de octubre al 4 de noviembre

**8 commits.** La aplicación tuvo que salir del `localhost`.

- Ajustes finales de la Entrega 2.
- Integración con Mercado Pago y migraciones SQL.
- Dockerización de backend y frontend.
- Billetera digital, reembolsos, cancelación de entradas y dirección de eventos.
- Configuración de Neon como PostgreSQL gestionado.

**Hito:** [`1411d33`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/1411d33) — dockerización de backend y frontend.

Los mensajes de esta etapa todavía eran coloquiales (`push casi final`, `ya casi`), pero el contenido ya era de producción.

### 7. Sprint 6: pagos reales, billetera y estabilización — 6 al 15 de noviembre

**46 commits.** La etapa más intensa del proyecto: se pasó de una demo a un sistema usable de punta a punta.

- Flags de catering y estacionamiento por evento.
- Corrección del error 502 en mapas y endurecimiento del cliente API.
- Vista previa de evento con pago, catering y estacionamiento.
- Pagos reales de eventos con Mercado Pago.
- Limpieza del modal de vista previa, eliminación de código muerto y entradas gratuitas.
- Emisión de entradas por staff y documento de despliegue con systemd + Neon.

**El día de los bugs (11 de noviembre, 12 commits):** `auto_return` de Mercado Pago, `referencia_id` migrado a `VARCHAR`, pantalla negra del escáner por un TDZ, entradas usadas ocultas, service worker v2, precio de estacionamiento persistido, error 500 al crear estacionamientos, QR de estacionamiento en la billetera, identidad por pago, checkout siempre de pago y saldo que ignora tickets usados.

- Asistente con IA y mejoras de checkout, billetera y QR.
- Despliegue Docker en el puerto 8087 detrás de Nginx y merge del PR #69.
- Build en una sola capa para entrar en 1.5 GB, seguridad de webhooks y backups automáticos.
- Renombre de **Billetera** a **Mis Tickets**.
- Exigencia de ticket del evento para pagar catering o estacionamiento.
- Google OAuth, refresh tokens con rotación y rediseño de tickets activos e historial.
- Docker con auto-migraciones, videos y GIF en eventos, tema claro/oscuro y acceso gratuito del administrador.

**Hito:** [`68f2572`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/68f2572) — merge del PR #69 (Docker en producción).

### 8. Calidad, CI y refactor grande — 18 y 19 de noviembre

**39 commits en dos días.** Con la funcionalidad cerrada, el esfuerzo se puso en la mantenibilidad.

- Migración completa a TypeORM: usuarios, tokens, eventos, catering, estacionamientos, entradas, pagos y estadísticas.
- Entidades con comportamiento, resolución de N+1 y claves foráneas en pagos.
- Cookies `httpOnly`, Vitest para el frontend y pipeline de CI.
- Corrección de bindings nativos de Linux (rolldown, oxlint, lightningcss).
- Documentación del pipeline y cierre de gestión: backlog S4–S6, 12 ADR (luego ampliados a 14), DoD, retrospectiva, RCA e issues.
- Eliminación de la ruta `/prub` y de la clave de Gemini.
- Tipado de `qrcode`, generación de QR en paralelo y tokens fuera del query string.
- Lint con tipos reales, e2e contra PostgreSQL real y retiro del `FakePool`.
- Registro de migraciones aplicadas y e2e de billetera y migraciones.
- Fixes de lint y TTL del QR-login, saldo de tickets activos y reglas de ocupación en la entidad.
- CI con `dist` actualizado, lint estricto y e2e estable; `checkout` y `setup-node` v5.
- Rutas SPA `/catering` y `/estacionamientos`, eliminación de `EventoCard` y ruta `/estacionamientos/<id>`.
- Cookie `Secure` solo con HTTPS, tokens con vigencia y uso propio.
- Imagen Docker de 465 MB a 302 MB.
- Correcciones de documentación: Docker, Next.js en el Sprint 1 y conteos de tests.

**Hito:** [`3334b79`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/3334b79) — migración de los módulos de negocio a TypeORM.

El resultado fue un repositorio con historial legible, pruebas confiables y un pipeline que frenaba regresiones.

### 9. Documentación final y presentación — 10 de diciembre

**3 commits.** El cierre puso el foco en quien lee el repositorio por primera vez.

- Guías por carpeta y encabezados explicativos en todo el proyecto.
- Guías en todas las subcarpetas.
- Carpeta `presentacion/` con la estructura del código, el discurso de exposición y las preguntas frecuentes del tribunal.

**Hito:** [`368d12b`](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/commit/368d12b) — presentación de defensa.

## Decisiones que marcaron el rumbo

| ADR | Decisión | Por qué importó |
|---|---|---|
| [ADR-001](decisiones.md) | Monorepo con npm workspaces | Un solo `install`, scripts coordinados y despliegue simple. |
| [ADR-002](decisiones.md) | PostgreSQL con TypeORM y SQL solo en migraciones | Reemplazó el acceso directo inicial y habilitó entidades con comportamiento. |
| [ADR-003](decisiones.md) | JWT en cookies `httpOnly` + roles como enum | Seguridad de sesión sin exponer tokens al JavaScript del cliente. |
| [ADR-004](decisiones.md) | Token de entrada = UUID v4 en la URL | QR no predecible, verificable y fácil de escanear. |
| [ADR-005](decisiones.md) | e2e contra PostgreSQL real | Detectó defectos que el `FakePool` ocultaba. |
| [ADR-006](decisiones.md) | CI con GitHub Actions | Cada push valida tests, lint y build. |
| [ADR-007](decisiones.md) | Docker y Compose con build versionado | Permitió desplegar en el cupo de 1.5 GB del servidor. |
| [ADR-009](decisiones.md) | Refresh rotatorio, QR-login y Google OAuth | Tres formas de autenticarse sin sacrificar seguridad. |
| [ADR-010](decisiones.md) | Pagos con webhook HMAC y QR unificado | Un solo escáner para entrada, catering y estacionamiento. |
| [ADR-014](decisiones.md) | Migraciones reejecutables con registro | El deploy puede actualizar bases existentes sin intervención manual. |

## Lecciones aprendidas

1. **Documentar antes de codificar ahorra retrabajo.** El anteproyecto definió el modelo, la API y los roles; casi todo lo planificado se implementó sin cambios estructurales.
2. **El prototipo visual también es ingeniería.** La etapa de diseño fijó la identidad y evitó rediseños costosos más adelante.
3. **Un módulo por vez, con pruebas.** Catering y estacionamientos se construyeron completos (datos, API, vista, tests) antes de pasar al siguiente.
4. **La deuda técnica se paga.** El acceso a datos con SQL directo funcionó para arrancar, pero la migración a TypeORM eliminó duplicación y errores.
5. **Los bugs difíciles dejan documentación.** El día de los bugs y el RCA posterior produjeron correcciones que hoy están cubiertas por pruebas.
6. **El historial también se comunica.** Pasar a Conventional Commits y agregar releases convirtió el log en una fuente de información para cualquier lector.

## Cómo recorrer este repositorio

1. Empezar por el [README principal](../README.md) para entender qué hace el sistema.
2. Leer la [fundamentación](fundamentacion.md) y los [requerimientos](requerimientos.md) para conocer el problema y el alcance.
3. Consultar el [backlog](backlog.md) y los [ADR](decisiones.md) para ver cómo se planificó y decidió.
4. Revisar [pruebas.md](pruebas.md) y [gestion-configuracion.md](gestion-configuracion.md) para la estrategia de calidad.
5. Usar [mapa-del-proyecto.md](mapa-del-proyecto.md) para ubicarse en el código.
6. Ver la [presentación](../presentacion/README.md) para el resumen de defensa.
