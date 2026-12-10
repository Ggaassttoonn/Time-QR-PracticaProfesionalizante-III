# Time QR - Practica Profesionalizante III

Monorepo (npm workspaces) con:

- `frontend/` - React + Vite (frontend SPA)
- `backend/` - NestJS + TypeScript + TypeORM + PostgreSQL (API REST modular)

## Requisitos

- Node.js >= 18.18

## Instalacion

```bash
npm install
```

Copiar variables de entorno:

```bash
cp .env.example .env.local
cp .env.example backend/.env.local
```

## Desarrollo

Levantar PostgreSQL:

```bash
docker-compose up -d
```

Correr migraciones y semilla:

```bash
npm run db:migrate -w backend
```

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

## Inicio de sesion con Google

El boton de Google usa Google Identity Services (popup) y, si el script no esta
disponible, el flujo OAuth por redireccion del backend. Para que funcione:

1. En Google Cloud Console > APIs y servicios > Credenciales, agregar en
   **Origenes autorizados de JavaScript** cada origen exacto (sin barra final):
   `http://localhost:5173`, `http://localhost:8087` y el dominio de produccion.
2. En **URIs de redireccionamiento autorizados** agregar
   `<origen>/api/auth/google/callback` para cada uno de esos origenes, por
   ejemplo `http://localhost:5173/api/auth/google/callback`.
3. Completar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `backend/.env.local`
   (y en `.env` si se levanta con Docker Compose) y `VITE_GOOGLE_CLIENT_ID` en
   el `.env.local` de la raiz. Vite lee ese archivo gracias a `envDir: '..'`.
4. Si la pantalla de consentimiento esta en modo *Testing*, agregar el correo
   que se va a usar en **Usuarios de prueba**.

En desarrollo no hace falta cambiar `PUBLIC_BASE_URL`/`FRONTEND_URL` a
`localhost`: el flujo OAuth detecta que la peticion llega por localhost y usa
ese origen para el `redirect_uri`. Las URLs configuradas se siguen usando para
los enlaces publicos (QR, checkout, etc.).

### Despliegue en el servidor con HTTPS

Google no acepta `http://IP:PUERTO` para OAuth: fuera de localhost el flujo
necesita una URL `https://` (el backend responde con un error visible si se
intenta por HTTP). Opciones:

- Usar el subdominio HTTPS que la catedra ya tenga apuntando al puerto de la
  app (proxy inverso del servidor).
- Si no hay dominio ni certificado, levantar un tunel HTTPS temporal en el
  servidor:
  `cloudflared tunnel --url http://127.0.0.1:8087`. La URL
  `https://....trycloudflare.com` cambia cada vez que se reinicia el tunel, por
  lo que hay que actualizarla en Google Cloud Console y en el `.env`.

En el `.env` del servidor (el que lee `docker-compose.yml`) las tres URLs tienen
que ser el mismo origen HTTPS, sin barra final:

```bash
PUBLIC_BASE_URL=https://TU-DOMINIO
FRONTEND_URL=https://TU-DOMINIO
BACKEND_URL=https://TU-DOMINIO
```

`GOOGLE_CALLBACK_URL` es opcional: si no se define, el callback es
`${PUBLIC_BASE_URL}/api/auth/google/callback`, que es el que hay que autorizar
en Google Cloud Console.

El contenedor no compila el frontend (copia `frontend/dist` ya construido), asi
que si se cambia codigo del frontend o `VITE_GOOGLE_CLIENT_ID` hay que correr
`npm run build` en el servidor y despues `docker compose up -d --build`. Si solo
cambian las URLs o el client ID/secret del backend alcanza con
`docker compose up -d` para que el contenedor se recree con el nuevo `.env`.

El client ID para el popup lo entrega el backend en `/api/auth/google/config`,
por lo que `GOOGLE_CLIENT_ID` es suficiente; `VITE_GOOGLE_CLIENT_ID` solo evita
un pedido extra y se hornea en el build.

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
├── backend/             # NestJS + TypeORM + PostgreSQL
│   ├── src/             # Módulos, controllers, services, repositories y entidades
│   └── db/migrations/   # Migraciones SQL PostgreSQL
└── package.json         # npm workspaces
```

Ejemplo de endpoint de prueba: `GET http://localhost:3000/api/time`

## Documentación del proyecto

Ver la carpeta [`docs/`](docs/README.md) (fundamentación, requerimientos, modelo de datos, diseño de API e interfaz, stack, instalación y pruebas).
