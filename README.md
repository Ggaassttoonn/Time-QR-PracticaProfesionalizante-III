<div align="center">

# Time QR

**Plataforma de gestión de eventos y control de acceso con códigos QR**

De la venta de la entrada a la validación en la puerta: entradas, pagos, billetera, catering y estacionamientos en un solo sistema.

[![CI](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/actions/workflows/ci.yml/badge.svg)](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-22c55e.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e?logo=nestjs&logoColor=white)](https://nestjs.com)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white)](https://www.postgresql.org)

[**Demo académica**](http://149.34.224.89:8087) · [**Documentación**](docs/README.md) · [**Historia del proyecto**](docs/historia-del-proyecto.md)

</div>

---

## Índice

1. [Qué es Time QR](#qué-es-time-qr)
2. [Funcionalidades](#funcionalidades)
3. [Stack tecnológico](#stack-tecnológico)
4. [Arquitectura](#arquitectura)
5. [Estructura del repositorio](#estructura-del-repositorio)
6. [Puesta en marcha](#puesta-en-marcha)
7. [Variables de entorno](#variables-de-entorno)
8. [Scripts](#scripts)
9. [Pruebas y CI](#pruebas-y-ci)
10. [Despliegue](#despliegue)
11. [Documentación](#documentación)
12. [Evolución del proyecto](#evolución-del-proyecto)
13. [Limitaciones conocidas](#limitaciones-conocidas)
14. [Licencia](#licencia)

## Qué es Time QR

Time QR es una aplicación web para organizar eventos y controlar el acceso con códigos QR. Cubre el ciclo completo de un evento: publicación, venta de entradas, cobro con Mercado Pago, acreditación en la puerta y servicios adicionales como catering y estacionamiento.

> Proyecto Integrador Final de la **Práctica Profesionalizante III** de la Tecnicatura Superior en Desarrollo de Software. Desarrollado de forma individual entre agosto y diciembre de 2026, con seis sprints, integración continua y despliegue real en el servidor de la cátedra.

### El problema

Organizar un evento obliga a coordinar la venta de entradas, los cobros, la acreditación y los servicios adicionales con herramientas dispersas: planillas, listas en papel y mensajes. En la puerta, verificar quién pagó se vuelve lento y propenso a errores: entradas duplicadas, ingresos sin control y colas.

### La solución

Una SPA conectada a una API REST propia que centraliza el proceso:

- **El participante** obtiene su entrada, la recibe como QR único y administra sus compras desde una billetera.
- **El organizador** publica el evento, define aforo, precios y servicios, y sigue las métricas en el panel.
- **El staff** valida cualquier QR desde un escáner unificado, con validación idempotente en el servidor.
- **El administrador** gestiona usuarios y roles, con permisos verificados en cada endpoint.

## Funcionalidades

| Rol | Qué puede hacer |
|---|---|
| **Participante** | Registrarse e iniciar sesión (email, Google o QR desde el celular); explorar eventos en catálogo y calendario; obtener entradas gratuitas o comprarlas con Mercado Pago; ver sus tickets activos e historial; contratar catering y estacionamiento; elegir tema claro u oscuro. |
| **Organizador** | Crear, editar, publicar y cancelar eventos; definir aforo, imágenes, videos o GIFs, dirección y geolocalización; configurar catering y estacionamientos con cupos y precios; ver vista previa del evento; consultar métricas de ventas, escaneos y asistencia. |
| **Staff / controlador** | Escanear el QR de una entrada, de un ítem de catering o de un estacionamiento desde una única pantalla; validar el ingreso una sola vez; consultar el historial de accesos. |
| **Administrador** | Gestionar usuarios y roles; acceder a todos los eventos y tickets; operar el panel completo. |

### Módulos

| Módulo | Backend | Frontend |
|---|---|---|
| Autenticación y cuentas | `auth`, `users`, `qr-login` | `LoginView`, `QrApproveView` |
| Eventos y calendario | `eventos`, `geo` | `DashboardView`, `CalendarioView`, `EventPreviewPanel` |
| Entradas y QR | `entradas`, `qr` | `EntranceView`, `BilleteraView` |
| Pagos y billetera | `pagos`, `billetera` | `CheckoutResultView`, `BilleteraView` |
| Catering y estacionamientos | `catering`, `estacionamientos` | `CateringView`, `EstacionamientosView` |
| Métricas y administración | `stats`, `users` | `DashboardView`, `UsuariosView` |
| Asistente con IA | `ai` (Gemini + FAQ locales) | Chat del dashboard |

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| **Backend** | NestJS 11 · TypeScript en modo estricto · TypeORM · PostgreSQL 16 · Passport + JWT en cookies `httpOnly` con refresh rotatorio · bcrypt · class-validator |
| **Frontend** | React 19 · Vite 8 · JavaScript (JSX) · CSS propio con temas claro/oscuro · `qrcode` / `jsqr` · Leaflet · GSAP + Lenis · PWA con service worker |
| **Pagos** | Mercado Pago (Checkout Pro, webhooks firmados con HMAC y reembolsos) |
| **Asistente** | Google Gemini con fallback a preguntas frecuentes locales |
| **Infraestructura** | Docker + Docker Compose · Nginx del servidor (proxy inverso) · Neon (PostgreSQL gestionado, opcional) |
| **Calidad** | Jest + Supertest + PostgreSQL real para e2e · Vitest + Testing Library · ESLint + Prettier + oxlint · GitHub Actions |

## Arquitectura

![Arquitectura de Time QR: del navegador a PostgreSQL](docs/mapa-visual/07-arquitectura.png)

- **Monorepo** con npm workspaces (`frontend/` y `backend/`), un solo `npm install` y scripts coordinados desde la raíz.
- **Backend por capas**: controladores → servicios → repositorios → entidades con comportamiento. Los guards `JwtAuthGuard` y `RolesGuard` validan sesión y rol en el servidor, nunca solo en el cliente.
- **Frontend SPA** con ruteo propio sobre `window.location`, un cliente HTTP centralizado (`api/client.js`) y estado por dominio en hooks.
- **Producción**: un único contenedor NestJS sirve `/api` y el build estático de `frontend/dist`; PostgreSQL corre en su propio contenedor. Es una decisión deliberada para entrar en el cupo de 1.5 GB del servidor de la cátedra ([ADR-007](docs/decisiones.md)).

## Estructura del repositorio

```text
.
├── backend/
│   ├── src/                # módulos NestJS (auth, eventos, entradas, pagos, ...)
│   ├── db/migrations/      # migraciones SQL versionadas
│   └── test/               # pruebas e2e (Jest + Supertest + PostgreSQL)
├── frontend/
│   ├── src/                # vistas, hooks, cliente API y estilos
│   └── public/             # assets, iconos y service worker
├── docs/                   # documentación técnica, de gestión y mapa visual
├── presentacion/           # material de defensa (estructura, discurso, preguntas)
├── scripts/                # utilidades de soporte
├── .github/                # CI, plantillas de issues y de pull request
├── Dockerfile
├── docker-compose.yml
├── DEPLOY.md
└── README.md
```

## Puesta en marcha

### Requisitos

- **Node.js 22** (versión usada en CI) y npm 10+
- **Docker** (recomendado para PostgreSQL 16) o una instancia de PostgreSQL propia

### 1. Clonar e instalar

```bash
git clone https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III.git
cd Time-QR-PracticaProfesionalizante-III
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env.local
cp .env.example backend/.env.local
```

Completar al menos la conexión a PostgreSQL y `JWT_SECRET`. Las integraciones externas (Google, Mercado Pago, Gemini) son opcionales: la aplicación funciona sin ellas. Ver [Variables de entorno](#variables-de-entorno).

### 3. Levantar la base de datos y migrar

```bash
docker compose up -d db
npm run db:migrate -w backend
```

El script aplica las migraciones pendientes y los datos de semilla. Los usuarios de prueba por rol están en [docs/instalacion.md](docs/instalacion.md).

### 4. Desarrollo

```bash
npm run dev
```

| Servicio | URL |
|---|---|
| Frontend (Vite) | http://localhost:5173 |
| API (NestJS) | http://localhost:3000/api |
| Diagnóstico | http://localhost:3000/api/time |

El frontend llama al backend por `/api` usando el proxy de Vite, así que en desarrollo no hace falta configurar CORS.

### 5. Build de producción

```bash
npm run build
npm run start
```

### Inicio de sesión con Google (opcional)

1. En Google Cloud Console → **Credenciales**, crear un ID de cliente OAuth 2.0.
2. En **Orígenes autorizados de JavaScript** agregar cada origen exacto, sin barra final: `http://localhost:5173`, `http://localhost:8087` y el dominio de producción.
3. En **URIs de redireccionamiento autorizados** agregar `<origen>/api/auth/google/callback`.
4. Completar `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `VITE_GOOGLE_CLIENT_ID` en los archivos de entorno.

Fuera de `localhost`, Google exige HTTPS para el flujo OAuth: el servidor debe servirse por un dominio con TLS o por un túnel HTTPS temporal. El backend entrega el client ID en `/api/auth/google/config`, por lo que `VITE_GOOGLE_CLIENT_ID` solo evita un pedido extra.

## Variables de entorno

Plantilla completa y comentada: [`.env.example`](.env.example).

| Variable | Uso | Valor por defecto |
|---|---|---|
| `DATABASE_URL` | Cadena de conexión a PostgreSQL | `postgresql://timeqr:timeqr@localhost:5433/timeqr` |
| `POSTGRES_*` | Credenciales del contenedor `db` de Docker Compose | `timeqr` / `timeqr` / `timeqr` |
| `JWT_SECRET` | Firma de los tokens JWT | cambiar en producción |
| `JWT_EXPIRES_IN` | Vigencia del access token | `12h` |
| `APP_PORT` | Puerto público del contenedor en producción | `8087` |
| `PUBLIC_BASE_URL` | URL canónica usada en QR, checkouts y enlaces públicos | se infiere del proxy |
| `CORS_ORIGIN` | Orígenes permitidos, separados por coma | localhost en desarrollo |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth 2.0 con Google | opcional |
| `MP_MODE` | Entorno de Mercado Pago | `sandbox` |
| `MP_ACCESS_TOKEN` / `MP_PUBLIC_KEY` | Credenciales de Mercado Pago | opcional |
| `MP_WEBHOOK_SECRET` | Firma HMAC de webhooks | opcional |
| `GEMINI_API_KEY` | Asistente con IA | opcional (usa FAQ locales) |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta frontend y backend en paralelo |
| `npm run dev:frontend` / `npm run dev:backend` | Levanta un solo servicio |
| `npm run build` | Compila frontend y backend |
| `npm start` | Sirve la API y el frontend compilado |
| `npm test` | Pruebas unitarias de backend y frontend |
| `npm run test:e2e -w backend` | Pruebas e2e contra PostgreSQL real |
| `npm run lint -w frontend` | oxlint con warnings como errores |
| `npm run lint:check -w backend` | ESLint + Prettier (solo verificación) |
| `npm run db:migrate -w backend` | Aplica migraciones y semilla |

## Pruebas y CI

| Suite | Herramienta | Cantidad |
|---|---|---|
| Backend — unitarias | Jest | 227 pruebas en 16 suites |
| Backend — e2e | Jest + Supertest + PostgreSQL 16 real | 237 pruebas |
| Frontend | Vitest + Testing Library | 47 pruebas en 10 archivos |

```bash
npm test                          # unitarias backend + frontend
npm run test:e2e -w backend       # requiere E2E_DATABASE_URL
npm run lint:check -w backend
npm run lint -w frontend
```

El pipeline de GitHub Actions corre en cada push y pull request a `main`:

- tests unitarios y e2e contra un servicio PostgreSQL 16 real;
- ESLint, Prettier y oxlint;
- build de ambos paquetes y verificación de los artefactos;
- consistencia de `backend/dist` con el código fuente.

Detalle del plan de pruebas, criterios y defectos encontrados: [docs/pruebas.md](docs/pruebas.md). Configuración del pipeline y de los tableros: [docs/gestion-configuracion.md](docs/gestion-configuracion.md).

## Despliegue

La aplicación se despliega con Docker Compose en el servidor de la cátedra:

```bash
npm run build               # compila frontend y backend (dist/ se versiona)
docker compose up -d --build
```

- Un contenedor `backend` publica la API y el frontend en el puerto **8087**, detrás del Nginx compartido del servidor.
- Un contenedor `db` ejecuta PostgreSQL 16 con límites de memoria y rotación de logs.
- Las migraciones se aplican automáticamente al iniciar el backend.
- El build estático se versiona en el repositorio para no compilar el frontend dentro del contenedor y respetar el cupo de disco disponible.

Procedimiento completo, checklist y consideraciones de HTTPS: [DEPLOY.md](DEPLOY.md) y [docs/instalacion.md](docs/instalacion.md).

## Documentación

| Documento | Contenido |
|---|---|
| [docs/README.md](docs/README.md) | Índice completo de la documentación |
| [docs/historia-del-proyecto.md](docs/historia-del-proyecto.md) | Cronología del desarrollo, decisiones y evolución del repositorio |
| [docs/fundamentacion.md](docs/fundamentacion.md) | Problema, usuarios, alcance y valor esperado |
| [docs/requerimientos.md](docs/requerimientos.md) | Requerimientos funcionales y no funcionales |
| [docs/backlog.md](docs/backlog.md) | Product backlog, sprints e incidencias |
| [docs/decisiones.md](docs/decisiones.md) | 14 registros de decisiones de arquitectura (ADR) |
| [docs/pruebas.md](docs/pruebas.md) | Plan de pruebas, suites y resultados |
| [docs/instalacion.md](docs/instalacion.md) | Instalación local y despliegue |
| [docs/mapa-del-proyecto.md](docs/mapa-del-proyecto.md) | Mapa rápido del código para navegar el repositorio |
| [presentacion/](presentacion/README.md) | Estructura del código, discurso de exposición y preguntas del tribunal |

## Evolución del proyecto

El repositorio refleja un proceso incremental: prototipo visual, backend, módulos de negocio, pagos, calidad y documentación final.

| Etapa | Período | Entregable | Release |
|---|---|---|---|
| Sprint 1 | 24/08 – 07/09 | Relevamiento, fundamentación, requerimientos y roles | — |
| Sprint 2 | 07/09 – 21/09 | Anteproyecto completo, modelo de datos, API, interfaz y backlog | [v0.1.0](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/releases/tag/v0.1.0) |
| Sprint 3 | 21/09 – 05/10 | Backend NestJS, PostgreSQL, autenticación y guards por rol | — |
| Sprint 4 | 05/10 – 19/10 | Eventos, entradas con QR, calendario y temas | — |
| Sprint 5 | 19/10 – 02/11 | Validación en puerta, panel, catering, estacionamientos y mapas | [v0.2.0](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/releases/tag/v0.2.0) |
| Sprint 6 | 02/11 – 16/11 | Pagos, billetera, Google OAuth, Docker y despliegue | [v1.0.0](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/releases/tag/v1.0.0) |
| Calidad y CI | 18/11 – 19/11 | Migración a TypeORM, e2e contra PostgreSQL real, CI y cierre de gestión | [v1.1.0](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/releases/tag/v1.1.0) |
| Cierre | 10/12 – 16/12 | README, historia del proyecto, guías y presentación de defensa | [v1.2.0](https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III/releases/tag/v1.2.0) |

La narrativa completa —qué se construyó cada semana, qué decisiones se tomaron y cómo evolucionaron las convenciones de trabajo— está en [docs/historia-del-proyecto.md](docs/historia-del-proyecto.md).

## Limitaciones conocidas

- **Pagos**: por defecto la integración corre en `sandbox`. El modo `live` requiere credenciales productivas y el secreto de webhooks configurado.
- **Correo transaccional**: el flujo de recuperación de contraseña genera y persiste un token de un solo uso, pero todavía no hay proveedor SMTP que lo envíe; queda listo para integrarse.
- **Frontend en JavaScript**: se eligió JSX sin TypeScript para priorizar la entrega ([ADR-008](docs/decisiones.md)); el backend sí usa TypeScript estricto.
- **Build versionado**: `frontend/dist` y `backend/dist` se commitean por la restricción de disco del servidor. Por eso el CI no compara byte a byte el bundle del frontend: el build inyecta variables públicas del entorno.
- **Instancia única**: no hay colas ni escalado horizontal; el volumen de la cátedra no lo requiere.

## Licencia

Distribuido bajo licencia **MIT**. Ver [LICENSE](LICENSE).

© 2026 Gastón Azula
