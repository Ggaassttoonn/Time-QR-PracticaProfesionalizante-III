# Frontend — TimeQR

Aplicación web del proyecto TimeQR, construida con **React 19** y **Vite 8**. Se sirve como SPA (Single Page Application) y consume la API REST del backend a través del proxy `/api`.

## Stack

| Tecnología | Versión | Uso |
|---|---|---|
| React | 19.2 | UI declarativa, hooks |
| React DOM | 19.2 | Renderizado en navegador |
| Vite | 8.2 | Bundler y dev server (HMR) |
| GSAP | 3.15 | Animaciones (scroll, parallax) |
| Lenis | 1.3 | Smooth scroll |
| imagesloaded | 5.0 | Carga de imágenes |
| qrcode | 1.5 | Generación de QR (entradas) |
| oxlint | 1.79 | Linting |

## Estructura de carpetas

```
frontend/
├── index.html              # Entry HTML
├── vite.config.js          # Config de Vite (proxy /api)
├── package.json
├── public/                 # Assets estáticos
└── src/
    ├── main.jsx            # Punto de entrada React
    ├── App.jsx             # Router manual + layout global
    ├── index.css           # Estilos globales
    ├── api/
    │   └── client.js       # Cliente HTTP y endpoints
    ├── hooks/              # Hooks reutilizables
    │   ├── useAuth.js
    │   ├── useTheme.js
    │   ├── useCountUp.js
    │   ├── useEntradaQr.js
    │   ├── useParallax.js
    │   └── ...
    ├── components/         # Vistas y componentes
    │   ├── AdminNav.jsx
    │   ├── LoginView.jsx
    │   ├── DashboardView.jsx
    │   ├── CateringView.jsx
    │   ├── EntradasView.jsx
    │   ├── EstacionamientosView.jsx
    │   ├── CalendarioView.jsx
    │   ├── UsuariosView.jsx
    │   ├── EntranceView.jsx
    │   ├── CommandPalette.jsx
    │   ├── EventPreviewPanel.jsx
    │   ├── EventoCard.jsx
    │   ├── BentoGrid.jsx
    │   └── styles/        # CSS por feature
    └── data/
        └── eventos.js      # Datos mock/auxiliares
```

## Enrutamiento

El enrutamiento es **manual** (sin react-router). `App.jsx` lee `window.location.pathname` con `getRoute()` y renderiza la vista correspondiente. La navegación se hace con `history.pushState` mediante `navigate(path)`.

Rutas disponibles:

| Ruta | Vista | Requiere sesión |
|---|---|---|
| `/` | LoginView | No |
| `/dashboard` | DashboardView | Sí |
| `/catering` | CateringView | Sí |
| `/entradas` | EntradasView | Sí |
| `/estacionamientos` | EstacionamientosView | Sí |
| `/calendario` | CalendarioView | Sí |
| `/usuarios` | UsuariosView (solo admin) | Sí (admin) |
| `/prub` | DashboardPrub (banco de diseño) | No |
| `/entrada/:token` | EntranceView | No |

También se soporta `popstate` para back/forward del navegador y `Ctrl+K` para abrir la paleta de comandos global.

## Autenticación

- Hook `useAuth` gestiona login, logout y restauración de sesión.
- Sesión persistida en `localStorage` bajo la clave `timeqr_session` (`{ token, user, savedAt }`).
- El cliente HTTP adjunta `Authorization: Bearer <token>` automáticamente.

## Cliente API (`src/api/client.js`)

Base URL: `/api`. Funciones principales:

- Auth: `login`, `fetchMe`, `logoutBackend`
- Usuarios: `fetchUsers`, `updateUserRol`
- Eventos: `listEventos`, `fetchEvento`, `createEvento`, `deleteEvento`, `publicarEvento`, `uploadEventoImagen`
- Entradas: `listEntradas`, `createEntrada`
- Catering: `listCatering`, `listCateringByEvento`, `createCatering`, `updateCatering`, `deleteCatering`

Todas usan `apiRequest`, que normaliza errores (`error.status`) y maneja `FormData` (sin `Content-Type` manual).

## Vistas principales

- **DashboardView**: panel principal con bento grid, stats y cards.
- **CalendarioView**: agenda inmersiva con scroll storytelling (capas superpuestas, acordeón visual, stacked cards). La grilla mensual interactiva fue removida.
- **CateringView**: gestión de opciones de catering por evento.
- **EntradasView**: listado de entradas y QR.
- **EstacionamientosView**: playas y cupos.
- **UsuariosView**: gestión de roles (admin).
- **EntranceView**: validación de entrada por QR en puerta.
- **LoginView**: acceso con email/contraseña.

## Hooks

- `useAuth`: estado de usuario y sesión.
- `useTheme`: modo claro/oscuro, persistido.
- `useCountUp`: animación de contadores.
- `useEntradaQr`: lógica de QR para entradas.
- `useParallax`: efectos parallax.

## Estilos

CSS organizado por feature en `src/components/styles/`. Se importan por vista. Clases utilitarias tipo `btn-glass`, `catering__card`, etc. Tema claro/oscuro manejado por `useTheme`.

## Scripts

```bash
npm run dev      # Dev server (Vite)
npm run build    # Build de producción
npm run lint     # oxlint
npm run preview  # Preview del build
```

## Convenciones

- Componentes en PascalCase, un archivo por componente.
- Estado local con `useState`/`useMemo`/`useEffect`; sin store global.
- Llamadas a API centralizadas en `src/api/client.js`.
- Evitar lógica de negocio en JSX; extraer a hooks cuando crezca.
