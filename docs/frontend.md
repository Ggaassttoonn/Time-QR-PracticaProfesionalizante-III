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
    │   ├── BilleteraView.jsx
    │   ├── EstacionamientosView.jsx
    │   ├── CalendarioView.jsx
    │   ├── UsuariosView.jsx
    │   ├── EntranceView.jsx
    │   ├── QrApproveView.jsx
    │   ├── CheckoutModal.jsx
    │   ├── EventPreviewPanel.jsx
    │   ├── BentoGrid.jsx
    │   └── styles/        # CSS por feature
    └── (sin carpeta data: los datos vienen de la API)
```

## Enrutamiento

El enrutamiento es **manual** (sin react-router). `App.jsx` llama a `getRoute()` (en `src/routes.js`, función pura sobre `window.location`) y renderiza la vista correspondiente. La navegación se hace con `history.pushState` mediante `navigate(path)`.

Rutas disponibles:

| Ruta | Vista | Requiere sesión |
|---|---|---|
| `/` | LoginView | No |
| `/dashboard` | DashboardView | Sí |
| `/catering` | CateringView | Sí |
| `/billetera` (alias `/entradas`) | BilleteraView | Sí |
| `/estacionamientos` | EstacionamientosView | Sí |
| `/estacionamientos/:id` | EstacionamientosView (destino del QR de la playa) | Sí |
| `/calendario` | CalendarioView | Sí |
| `/usuarios` | UsuariosView (solo admin) | Sí (admin) |
| `/entrada/:token` | EntranceView | No |
| `/qr-login/:id?token=` | QrApproveView | No (aprueba con sesión) |
| `/checkout/{success,failure,pending}` | CheckoutResultView | No |

Las carpetas de assets del build (`catering/`, `estacionamientos/`, etc.) no deben capturar rutas de la SPA: el servidor desactiva la redirección de directorios (`redirect: false` en `setup-app.ts`).

Se soporta `popstate` para back/forward del navegador. No hay atajo de teclado global.

## Autenticación

- Hook `useAuth` gestiona login, logout y restauración de sesión.
- La sesión real vive en cookies httpOnly emitidas por el backend. El cliente usa `credentials: 'include'`; no hay token en JavaScript ni cabecera `Authorization`.
- En `localStorage` solo se guarda la proyección pública del usuario para hidratar la UI, bajo la clave `timeqr_session` (`{ user, savedAt }`).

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
