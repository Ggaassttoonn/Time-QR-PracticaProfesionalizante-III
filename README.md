# Time QR - Practica Profesionalizante III

Monorepo (npm workspaces) con:

- `frontend/` - React + Vite (frontend SPA)
- `backend/` - Next.js (backend / API con Route Handlers)

## Requisitos

- Node.js >= 18.18

## Instalacion

```bash
npm install
```

## Desarrollo

Levanta ambos servidores a la vez (frontend en `http://localhost:5173`, backend en `http://localhost:3000`):

```bash
npm run dev
```

O por separado:

```bash
npm run dev:frontend
npm run dev:backend
```

El frontend usa un proxy de Vite para llamar al backend a traves de `/api`, evitando problemas de CORS en desarrollo.

## Build y produccion

```bash
npm run build
npm run start
```

## Estructura

```
.
├── frontend/            # React + Vite
│   └── src/
├── backend/             # Next.js (API)
│   └── app/api/         # Route Handlers
└── package.json         # npm workspaces
```

Ejemplo de endpoint de prueba: `GET http://localhost:3000/api/time`

## Documentación del proyecto

Ver la carpeta [`docs/`](docs/README.md) (fundamentación, requerimientos, modelo de datos, diseño de API e interfaz, stack, instalación y pruebas).
